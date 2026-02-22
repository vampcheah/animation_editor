// AI Types for SD/ComfyUI/AnimateDiff generation pipeline

export type ProviderType = 'comfyui' | 'replicate' | 'runpod';

// Image generation request (Phase 1: txt2img / img2img)
export type ImageGenerateRequest = {
    prompt: string;
    negative_prompt: string;
    width: number;
    height: number;
    seed?: number;
    base_image_id?: string; // provided = img2img, absent = txt2img
    denoise_strength: number;
    steps: number;
    cfg_scale: number;
    provider: ProviderType;
    checkpoint?: string;
};

// Animation generation request (Phase 2: AnimateDiff + ControlNet)
export type AnimationGenerateRequest = {
    base_image_id: string;
    motion_preset: string;
    frame_count: number;
    prompt: string;
    negative_prompt: string;
    width: number;
    height: number;
    seed?: number;
    controlnet_strength: number;
    steps: number;
    cfg_scale: number;
    provider: ProviderType;
    motion_module?: string;
    checkpoint?: string;
};

// Motion preset (replaces old AnimationType)
export type MotionPreset = {
    id: string;
    name: string;
    description: string;
    default_frame_count: number;
    icon: string;
    category: string;
    loopable: boolean;
};

// Generation job (supports both image and animation)
export type GenerationJob = {
    job_id: string;
    job_type: 'image' | 'animation';
    status: 'pending' | 'processing' | 'completed' | 'failed';
    progress: number;
    result_image_id?: string;
    result_image_url?: string;
    frames: GeneratedFrame[];
    error: string | null;
};

export type GeneratedFrame = {
    frame_index: number;
    image_id: string;
    url: string;
};

// Settings
export type AISettings = {
    provider: ProviderType;
    comfyui_url: string;
    replicate_token: string;
    runpod_api_key: string;
    runpod_endpoint_id: string;
};

// Provider status
export type ProviderStatus = {
    name: string;
    available: boolean;
    capabilities: string[];
    models: string[];
};
