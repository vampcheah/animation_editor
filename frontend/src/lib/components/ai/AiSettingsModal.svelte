<script lang="ts">
    import { getAiSettings, updateAiSettings } from '$lib/stores/aiStore.svelte.js';
    import { api } from '$lib/utils/apiClient.js';
    import type { ProviderType } from '$lib/types/ai.js';

    type Props = {
        open: boolean;
        onclose: () => void;
    };

    let { open, onclose }: Props = $props();

    let settings = $derived(getAiSettings());
    let activeTab = $state<ProviderType>('comfyui');
    let testStatus = $state<string | null>(null);

    function handleSave() {
        onclose();
    }

    async function testConnection() {
        testStatus = 'Testing...';
        try {
            const result = await api.health();
            testStatus = 'Connected';
            setTimeout(() => (testStatus = null), 2000);
        } catch {
            testStatus = 'Failed';
            setTimeout(() => (testStatus = null), 3000);
        }
    }
</script>

{#if open}
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions a11y_click_events_have_key_events -->
    <div
        class="modal-overlay"
        onclick={onclose}
        onkeydown={(e) => e.key === 'Escape' && onclose()}
        role="dialog"
        aria-modal="true"
        tabindex="-1"
    >
        <!-- svelte-ignore a11y_no_static_element_interactions a11y_click_events_have_key_events -->
        <div
            class="modal-content"
            onclick={(e) => e.stopPropagation()}
            onkeydown={(e) => e.stopPropagation()}
            role="document"
        >
            <div class="modal-header">
                <h3>Provider Settings</h3>
                <button class="close-btn" onclick={onclose}>&#10005;</button>
            </div>

            <div class="provider-tabs">
                <button
                    class="provider-tab"
                    class:active={activeTab === 'comfyui'}
                    onclick={() => (activeTab = 'comfyui')}
                >ComfyUI</button>
                <button
                    class="provider-tab"
                    class:active={activeTab === 'replicate'}
                    onclick={() => (activeTab = 'replicate')}
                >Replicate</button>
                <button
                    class="provider-tab"
                    class:active={activeTab === 'runpod'}
                    onclick={() => (activeTab = 'runpod')}
                >RunPod</button>
            </div>

            <div class="settings-body">
                {#if activeTab === 'comfyui'}
                    <label class="field">
                        <span>ComfyUI URL</span>
                        <input
                            type="text"
                            value={settings.comfyui_url}
                            oninput={(e) =>
                                updateAiSettings({
                                    comfyui_url: (e.target as HTMLInputElement).value,
                                })}
                            placeholder="http://localhost:8188"
                        />
                    </label>
                    <p class="hint">
                        Connect to a local ComfyUI instance. Requires AnimateDiff and
                        ControlNet custom nodes.
                    </p>
                {:else if activeTab === 'replicate'}
                    <label class="field">
                        <span>API Token</span>
                        <input
                            type="password"
                            value={settings.replicate_token}
                            oninput={(e) =>
                                updateAiSettings({
                                    replicate_token: (e.target as HTMLInputElement).value,
                                })}
                            placeholder="r8_..."
                        />
                    </label>
                    <p class="hint">
                        Cloud-based generation via Replicate API. Supports SDXL and
                        AnimateDiff models.
                    </p>
                {:else}
                    <label class="field">
                        <span>API Key</span>
                        <input
                            type="password"
                            value={settings.runpod_api_key}
                            oninput={(e) =>
                                updateAiSettings({
                                    runpod_api_key: (e.target as HTMLInputElement).value,
                                })}
                            placeholder="rpa_..."
                        />
                    </label>
                    <label class="field">
                        <span>Endpoint ID</span>
                        <input
                            type="text"
                            value={settings.runpod_endpoint_id}
                            oninput={(e) =>
                                updateAiSettings({
                                    runpod_endpoint_id: (e.target as HTMLInputElement).value,
                                })}
                            placeholder="abc123def..."
                        />
                    </label>
                    <p class="hint">
                        Run ComfyUI workflows on RunPod serverless GPU endpoints.
                    </p>
                {/if}
            </div>

            <div class="modal-footer">
                <button class="test-btn" onclick={testConnection}>
                    {testStatus || 'Test Connection'}
                </button>
                <div class="footer-actions">
                    <button class="cancel-btn" onclick={onclose}>Cancel</button>
                    <button class="save-btn" onclick={handleSave}>Save</button>
                </div>
            </div>
        </div>
    </div>
{/if}

<style>
    .modal-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.6);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
    }
    .modal-content {
        background: #1e293b;
        border: 1px solid #334155;
        border-radius: 8px;
        width: 420px;
        max-height: 80vh;
        overflow-y: auto;
    }
    .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 16px;
        border-bottom: 1px solid #334155;
    }
    .modal-header h3 {
        margin: 0;
        font-size: 14px;
        color: #f1f5f9;
    }
    .close-btn {
        background: transparent;
        border: none;
        color: #94a3b8;
        cursor: pointer;
        font-size: 16px;
        padding: 4px;
    }
    .close-btn:hover { color: #fff; }
    .provider-tabs {
        display: flex;
        border-bottom: 1px solid #334155;
    }
    .provider-tab {
        flex: 1;
        padding: 10px;
        background: transparent;
        border: none;
        color: #64748b;
        cursor: pointer;
        font-size: 12px;
        transition: all 0.15s;
    }
    .provider-tab:hover { color: #94a3b8; }
    .provider-tab.active {
        color: #8b5cf6;
        border-bottom: 2px solid #8b5cf6;
    }
    .settings-body {
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
    }
    .field {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }
    .field span {
        font-size: 11px;
        color: #94a3b8;
        text-transform: uppercase;
        letter-spacing: 0.05em;
    }
    .field input {
        background: #0f172a;
        border: 1px solid #334155;
        color: #e2e8f0;
        padding: 8px 10px;
        border-radius: 4px;
        font-size: 13px;
    }
    .field input:focus {
        outline: none;
        border-color: #8b5cf6;
    }
    .hint {
        font-size: 11px;
        color: #64748b;
        margin: 0;
        line-height: 1.4;
    }
    .modal-footer {
        padding: 12px 16px;
        border-top: 1px solid #334155;
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    .test-btn {
        background: transparent;
        border: 1px solid #475569;
        color: #94a3b8;
        padding: 6px 12px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
    }
    .test-btn:hover { background: #334155; }
    .footer-actions {
        display: flex;
        gap: 8px;
    }
    .cancel-btn {
        background: #334155;
        border: 1px solid #475569;
        color: #94a3b8;
        padding: 6px 12px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
    }
    .save-btn {
        background: #8b5cf6;
        border: none;
        color: white;
        padding: 6px 16px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
    }
    .save-btn:hover { background: #7c3aed; }
</style>
