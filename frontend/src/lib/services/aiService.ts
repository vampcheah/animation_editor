// AI Service - orchestrates the two-phase generation workflow
import { api } from '$lib/utils/apiClient.js';
import {
    setBaseImage,
    setCurrentPhase,
    setImageGenJob,
    setAnimationJob,
    setGeneratedFrames,
    getActiveProvider,
    getImageGenPrompt,
    getImageGenNegativePrompt,
    getImageGenWidth,
    getImageGenHeight,
    getImageGenSteps,
    getImageGenCfg,
    getImageGenSeed,
    getImageGenDenoise,
    getBaseImageId,
    getAnimPrompt,
    getAnimNegativePrompt,
    getAnimSteps,
    getAnimCfg,
    getAnimSeed,
    getAnimControlnetStrength,
    getAnimFrameCount,
    setMotionPresets,
} from '$lib/stores/workflowStore.svelte.js';
import { addAsset } from '$lib/stores/layerStore.svelte.js';
import { updateCanvasSettings } from '$lib/stores/canvasStore.svelte.js';
import type { GenerationJob, ProviderType } from '$lib/types/ai.js';

let pollTimer: ReturnType<typeof setTimeout> | null = null;

// --- Phase 1: Base Image ---

export async function uploadBaseImage(file: File): Promise<void> {
    const { image_id, url } = await api.uploadImage(file);
    setBaseImage(image_id, url, 'upload');
    setCurrentPhase('editing');
}

export async function generateBaseImage(baseImageId?: string): Promise<void> {
    setCurrentPhase('base_image');

    const response = await api.generateImage({
        prompt: getImageGenPrompt(),
        negative_prompt: getImageGenNegativePrompt(),
        width: getImageGenWidth(),
        height: getImageGenHeight(),
        seed: getImageGenSeed() ?? undefined,
        base_image_id: baseImageId,
        denoise_strength: getImageGenDenoise(),
        steps: getImageGenSteps(),
        cfg_scale: getImageGenCfg(),
        provider: getActiveProvider(),
    });

    const job: GenerationJob = {
        job_id: response.job_id,
        job_type: 'image',
        status: 'pending',
        progress: 0,
        frames: [],
        error: null,
    };
    setImageGenJob(job);

    await pollJob(response.job_id, 'image');
}

// --- Phase 2: Animation ---

export async function generateAnimation(motionPreset: string): Promise<void> {
    const baseImageId = getBaseImageId();
    if (!baseImageId) {
        throw new Error('No base image set');
    }

    setCurrentPhase('animation');

    const response = await api.generateAnimation({
        base_image_id: baseImageId,
        motion_preset: motionPreset,
        frame_count: getAnimFrameCount(),
        prompt: getAnimPrompt(),
        negative_prompt: getAnimNegativePrompt(),
        width: getImageGenWidth(),
        height: getImageGenHeight(),
        seed: getAnimSeed() ?? undefined,
        controlnet_strength: getAnimControlnetStrength(),
        steps: getAnimSteps(),
        cfg_scale: getAnimCfg(),
        provider: getActiveProvider(),
    });

    const job: GenerationJob = {
        job_id: response.job_id,
        job_type: 'animation',
        status: 'pending',
        progress: 0,
        frames: [],
        error: null,
    };
    setAnimationJob(job);

    await pollJob(response.job_id, 'animation');
}

// --- Polling ---

async function pollJob(jobId: string, jobType: 'image' | 'animation'): Promise<void> {
    const poll = async () => {
        try {
            const status = await api.getJobStatus(jobId);

            if (jobType === 'image') {
                setImageGenJob(status);
            } else {
                setAnimationJob(status);
            }

            if (status.status === 'completed') {
                if (jobType === 'image' && status.result_image_id && status.result_image_url) {
                    setBaseImage(status.result_image_id, status.result_image_url, 'generated');
                    setCurrentPhase('editing');
                } else if (jobType === 'animation') {
                    importAnimationFrames(status.frames);
                    setCurrentPhase('preview');
                }
                return;
            }

            if (status.status === 'failed') {
                return;
            }

            // Continue polling
            pollTimer = setTimeout(poll, 2000);
        } catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Polling failed';
            if (jobType === 'image') {
                setImageGenJob({
                    job_id: jobId,
                    job_type: 'image',
                    status: 'failed',
                    progress: 0,
                    frames: [],
                    error: errorMsg,
                });
            } else {
                setAnimationJob({
                    job_id: jobId,
                    job_type: 'animation',
                    status: 'failed',
                    progress: 0,
                    frames: [],
                    error: errorMsg,
                });
            }
        }
    };

    await poll();
}

function importAnimationFrames(
    frames: { frame_index: number; image_id: string; url: string }[],
): void {
    updateCanvasSettings({ frameCount: frames.length });
    setGeneratedFrames(frames);

    for (const frame of frames) {
        addAsset({
            id: crypto.randomUUID(),
            name: `frame_${frame.frame_index + 1}`,
            url: frame.url,
        });
    }
}

// --- Utility ---

export async function loadMotionPresets(): Promise<void> {
    try {
        const presets = await api.getMotionPresets();
        setMotionPresets(presets);
    } catch {
        // Backend may not be available
    }
}

export function cancelGeneration(): void {
    if (pollTimer) {
        clearTimeout(pollTimer);
        pollTimer = null;
    }
}
