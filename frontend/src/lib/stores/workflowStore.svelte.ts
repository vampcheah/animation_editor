// Workflow Store - manages the two-phase generation workflow
import type { MotionPreset, GenerationJob, ProviderType, GeneratedFrame } from '$lib/types/ai.js';

// ============ Types ============

export type WorkflowPhase = 'idle' | 'base_image' | 'editing' | 'animation' | 'preview';
export type BaseImageSource = 'upload' | 'generated';

// ============ State ============

// Phase tracking
let currentPhase = $state<WorkflowPhase>('idle');

// Base image state
let baseImageId = $state<string | null>(null);
let baseImageUrl = $state<string | null>(null);
let baseImageSource = $state<BaseImageSource | null>(null);

// Image generation state (Phase 1: txt2img/img2img)
let imageGenJob = $state<GenerationJob | null>(null);
let imageGenPrompt = $state('');
let imageGenNegativePrompt = $state('bad quality, blurry, low resolution');
let imageGenWidth = $state(512);
let imageGenHeight = $state(512);
let imageGenSteps = $state(20);
let imageGenCfg = $state(7.0);
let imageGenSeed = $state<number | null>(null);
let imageGenDenoise = $state(0.75);

// Animation generation state (Phase 2: AnimateDiff)
let animationJob = $state<GenerationJob | null>(null);
let selectedMotionPreset = $state<string | null>(null);
let animFrameCount = $state(16);
let animPrompt = $state('');
let animNegativePrompt = $state('bad quality, blurry');
let animControlnetStrength = $state(0.8);
let animSteps = $state(20);
let animCfg = $state(7.0);
let animSeed = $state<number | null>(null);

// Provider
let activeProvider = $state<ProviderType>('comfyui');

// Available motion presets (fetched from backend)
let motionPresets = $state<MotionPreset[]>([]);

// Generated animation frames
let generatedFrames = $state<GeneratedFrame[]>([]);

// ============ Getters ============

export function getCurrentPhase(): WorkflowPhase {
    return currentPhase;
}

export function getBaseImageId(): string | null {
    return baseImageId;
}

export function getBaseImageUrl(): string | null {
    return baseImageUrl;
}

export function getBaseImageSource(): BaseImageSource | null {
    return baseImageSource;
}

export function getImageGenJob(): GenerationJob | null {
    return imageGenJob;
}

export function getImageGenPrompt(): string {
    return imageGenPrompt;
}

export function getImageGenNegativePrompt(): string {
    return imageGenNegativePrompt;
}

export function getImageGenWidth(): number {
    return imageGenWidth;
}

export function getImageGenHeight(): number {
    return imageGenHeight;
}

export function getImageGenSteps(): number {
    return imageGenSteps;
}

export function getImageGenCfg(): number {
    return imageGenCfg;
}

export function getImageGenSeed(): number | null {
    return imageGenSeed;
}

export function getImageGenDenoise(): number {
    return imageGenDenoise;
}

export function getAnimationJob(): GenerationJob | null {
    return animationJob;
}

export function getSelectedMotionPreset(): string | null {
    return selectedMotionPreset;
}

export function getAnimFrameCount(): number {
    return animFrameCount;
}

export function getAnimPrompt(): string {
    return animPrompt;
}

export function getAnimNegativePrompt(): string {
    return animNegativePrompt;
}

export function getAnimControlnetStrength(): number {
    return animControlnetStrength;
}

export function getAnimSteps(): number {
    return animSteps;
}

export function getAnimCfg(): number {
    return animCfg;
}

export function getAnimSeed(): number | null {
    return animSeed;
}

export function getActiveProvider(): ProviderType {
    return activeProvider;
}

export function getMotionPresets(): MotionPreset[] {
    return motionPresets;
}

export function getGeneratedFrames(): GeneratedFrame[] {
    return generatedFrames;
}

export function getIsGenerating(): boolean {
    return (
        (imageGenJob?.status === 'pending' || imageGenJob?.status === 'processing') ||
        (animationJob?.status === 'pending' || animationJob?.status === 'processing')
    );
}

// ============ Actions ============

export function setCurrentPhase(phase: WorkflowPhase): void {
    currentPhase = phase;
}

export function setBaseImage(id: string, url: string, source: BaseImageSource): void {
    baseImageId = id;
    baseImageUrl = url;
    baseImageSource = source;
}

export function clearBaseImage(): void {
    baseImageId = null;
    baseImageUrl = null;
    baseImageSource = null;
}

export function setImageGenJob(job: GenerationJob | null): void {
    imageGenJob = job;
}

export function setImageGenPrompt(value: string): void {
    imageGenPrompt = value;
}

export function setImageGenNegativePrompt(value: string): void {
    imageGenNegativePrompt = value;
}

export function setImageGenWidth(value: number): void {
    imageGenWidth = value;
}

export function setImageGenHeight(value: number): void {
    imageGenHeight = value;
}

export function setImageGenSteps(value: number): void {
    imageGenSteps = value;
}

export function setImageGenCfg(value: number): void {
    imageGenCfg = value;
}

export function setImageGenSeed(value: number | null): void {
    imageGenSeed = value;
}

export function setImageGenDenoise(value: number): void {
    imageGenDenoise = value;
}

export function setAnimationJob(job: GenerationJob | null): void {
    animationJob = job;
}

export function setSelectedMotionPreset(presetId: string | null): void {
    selectedMotionPreset = presetId;
    // Update frame count to preset default
    if (presetId) {
        const preset = motionPresets.find((p) => p.id === presetId);
        if (preset) {
            animFrameCount = preset.default_frame_count;
        }
    }
}

export function setAnimFrameCount(value: number): void {
    animFrameCount = value;
}

export function setAnimPrompt(value: string): void {
    animPrompt = value;
}

export function setAnimNegativePrompt(value: string): void {
    animNegativePrompt = value;
}

export function setAnimControlnetStrength(value: number): void {
    animControlnetStrength = value;
}

export function setAnimSteps(value: number): void {
    animSteps = value;
}

export function setAnimCfg(value: number): void {
    animCfg = value;
}

export function setAnimSeed(value: number | null): void {
    animSeed = value;
}

export function setActiveProvider(provider: ProviderType): void {
    activeProvider = provider;
}

export function setMotionPresets(presets: MotionPreset[]): void {
    motionPresets = presets;
}

export function setGeneratedFrames(frames: GeneratedFrame[]): void {
    generatedFrames = frames;
}

export function resetWorkflow(): void {
    currentPhase = 'idle';
    baseImageId = null;
    baseImageUrl = null;
    baseImageSource = null;
    imageGenJob = null;
    animationJob = null;
    generatedFrames = [];
}
