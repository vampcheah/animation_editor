// API Client for backend communication
import type {
    ImageGenerateRequest,
    AnimationGenerateRequest,
    GenerationJob,
    AISettings,
    MotionPreset,
    ProviderStatus,
} from '$lib/types/ai.js';

const API_BASE = '/api/v1';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers,
        },
    });
    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
        throw new Error(error.detail || `HTTP ${response.status}`);
    }
    return response.json();
}

export const api = {
    // Health
    health: () =>
        request<{ status: string; providers: Record<string, ProviderStatus> }>('/health'),

    // Image Generation (Phase 1)
    generateImage: (data: ImageGenerateRequest) =>
        request<{ job_id: string; status: string; created_at: string }>('/generate/image', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    // Animation Generation (Phase 2)
    generateAnimation: (data: AnimationGenerateRequest) =>
        request<{ job_id: string; status: string; created_at: string }>(
            '/generate/animation',
            {
                method: 'POST',
                body: JSON.stringify(data),
            },
        ),

    // Job status (shared for both image and animation)
    getJobStatus: (jobId: string) => request<GenerationJob>(`/generate/${jobId}`),

    cancelJob: (jobId: string) =>
        request<{ status: string }>(`/generate/${jobId}`, { method: 'DELETE' }),

    // Images
    uploadImage: async (file: File): Promise<{ image_id: string; url: string }> => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await fetch(`${API_BASE}/images/upload`, {
            method: 'POST',
            body: formData,
        });
        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Upload failed' }));
            throw new Error(error.detail || `HTTP ${response.status}`);
        }
        return response.json();
    },

    getImageUrl: (imageId: string): string => `${API_BASE}/images/${imageId}`,

    // Motion presets (replaces animation-types)
    getMotionPresets: () => request<MotionPreset[]>('/motion-presets'),

    // Settings
    getSettings: () => request<AISettings>('/settings'),

    updateSettings: (data: Partial<AISettings>) =>
        request<{ status: string }>('/settings', {
            method: 'PUT',
            body: JSON.stringify(data),
        }),

    // Providers
    getProviders: () => request<ProviderStatus[]>('/providers'),
};
