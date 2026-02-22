// AI Store - provider availability and settings
import type { AISettings, ProviderStatus, ProviderType } from '$lib/types/ai.js';

// ============ State ============

let aiAvailable = $state(false);
let providerStatuses = $state<Record<string, ProviderStatus>>({});

let aiSettings = $state<AISettings>({
    provider: 'comfyui',
    comfyui_url: 'http://localhost:8188',
    replicate_token: '',
    runpod_api_key: '',
    runpod_endpoint_id: '',
});

// ============ Getters ============

export function getAiAvailable(): boolean {
    return aiAvailable;
}

export function getProviderStatuses(): Record<string, ProviderStatus> {
    return providerStatuses;
}

export function getAiSettings(): AISettings {
    return aiSettings;
}

// ============ Actions ============

export function updateAiSettings(settings: Partial<AISettings>): void {
    aiSettings = { ...aiSettings, ...settings };
}

export async function checkAiAvailability(): Promise<void> {
    try {
        const response = await fetch('/api/v1/health');
        if (response.ok) {
            const data = await response.json();
            providerStatuses = data.providers || {};
            // AI is available if any provider is reachable
            aiAvailable = Object.values(data.providers || {}).some(
                (p: any) => p.available,
            );
        } else {
            aiAvailable = false;
        }
    } catch {
        aiAvailable = false;
    }
}
