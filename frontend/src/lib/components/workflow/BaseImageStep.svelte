<script lang="ts">
    import { uploadBaseImage, generateBaseImage } from '$lib/services/aiService.js';
    import {
        getImageGenPrompt,
        setImageGenPrompt,
        getImageGenNegativePrompt,
        setImageGenNegativePrompt,
        getImageGenWidth,
        setImageGenWidth,
        getImageGenHeight,
        setImageGenHeight,
        getImageGenSteps,
        setImageGenSteps,
        getImageGenCfg,
        setImageGenCfg,
        getActiveProvider,
        setActiveProvider,
    } from '$lib/stores/workflowStore.svelte.js';
    import type { ProviderType } from '$lib/types/ai.js';

    let prompt = $derived(getImageGenPrompt());
    let negPrompt = $derived(getImageGenNegativePrompt());
    let width = $derived(getImageGenWidth());
    let height = $derived(getImageGenHeight());
    let steps = $derived(getImageGenSteps());
    let cfg = $derived(getImageGenCfg());
    let provider = $derived(getActiveProvider());

    let mode = $state<'upload' | 'generate'>('upload');
    let fileInput: HTMLInputElement;
    let errorMsg = $state<string | null>(null);

    function handleFileSelect(event: Event) {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];
        if (file) doUpload(file);
    }

    function handleFileDrop(event: DragEvent) {
        event.preventDefault();
        const file = event.dataTransfer?.files?.[0];
        if (file && file.type.startsWith('image/')) doUpload(file);
    }

    async function doUpload(file: File) {
        errorMsg = null;
        try {
            await uploadBaseImage(file);
        } catch (e) {
            errorMsg = e instanceof Error ? e.message : 'Upload failed';
        }
    }

    async function handleGenerate() {
        errorMsg = null;
        try {
            await generateBaseImage();
        } catch (e) {
            errorMsg = e instanceof Error ? e.message : 'Generation failed';
        }
    }
</script>

<input
    type="file"
    accept="image/*"
    bind:this={fileInput}
    onchange={handleFileSelect}
    style="display: none;"
/>

<div class="section">
    <span class="section-label">Base Image</span>

    <div class="mode-tabs">
        <button
            class="mode-tab"
            class:active={mode === 'upload'}
            onclick={() => (mode = 'upload')}
        >
            Upload
        </button>
        <button
            class="mode-tab"
            class:active={mode === 'generate'}
            onclick={() => (mode = 'generate')}
        >
            Generate (SD)
        </button>
    </div>
</div>

{#if mode === 'upload'}
    <div
        class="drop-zone"
        ondragover={(e) => e.preventDefault()}
        ondrop={handleFileDrop}
        onclick={() => fileInput.click()}
        role="button"
        tabindex="0"
        onkeydown={(e) => e.key === 'Enter' && fileInput.click()}
    >
        <span class="drop-icon">+</span>
        <span class="drop-text">Drop or click to upload character image</span>
    </div>
{:else}
    <div class="gen-form">
        <label class="field">
            <span>Prompt</span>
            <textarea
                value={prompt}
                oninput={(e) => setImageGenPrompt((e.target as HTMLTextAreaElement).value)}
                rows="3"
                placeholder="2D game character, side view, pixel art..."
            ></textarea>
        </label>
        <label class="field">
            <span>Negative Prompt</span>
            <textarea
                value={negPrompt}
                oninput={(e) => setImageGenNegativePrompt((e.target as HTMLTextAreaElement).value)}
                rows="2"
                placeholder="bad quality, blurry..."
            ></textarea>
        </label>
        <div class="field-row">
            <label class="field">
                <span>Width</span>
                <input
                    type="number"
                    value={width}
                    oninput={(e) => setImageGenWidth(+(e.target as HTMLInputElement).value)}
                    min="256"
                    max="1024"
                    step="64"
                />
            </label>
            <label class="field">
                <span>Height</span>
                <input
                    type="number"
                    value={height}
                    oninput={(e) => setImageGenHeight(+(e.target as HTMLInputElement).value)}
                    min="256"
                    max="1024"
                    step="64"
                />
            </label>
        </div>
        <div class="field-row">
            <label class="field">
                <span>Steps</span>
                <input
                    type="number"
                    value={steps}
                    oninput={(e) => setImageGenSteps(+(e.target as HTMLInputElement).value)}
                    min="1"
                    max="100"
                />
            </label>
            <label class="field">
                <span>CFG Scale</span>
                <input
                    type="number"
                    value={cfg}
                    oninput={(e) => setImageGenCfg(+(e.target as HTMLInputElement).value)}
                    min="1"
                    max="30"
                    step="0.5"
                />
            </label>
        </div>
        <label class="field">
            <span>Provider</span>
            <select
                value={provider}
                onchange={(e) => setActiveProvider((e.target as HTMLSelectElement).value as ProviderType)}
            >
                <option value="comfyui">ComfyUI (Local)</option>
                <option value="replicate">Replicate (Cloud)</option>
                <option value="runpod">RunPod (Cloud)</option>
            </select>
        </label>
        <button class="generate-btn" onclick={handleGenerate}>
            Generate Base Image
        </button>
    </div>
{/if}

{#if errorMsg}
    <div class="error-msg">{errorMsg}</div>
{/if}

<style>
    .section {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }
    .section-label {
        font-size: 10px;
        text-transform: uppercase;
        color: #64748b;
        letter-spacing: 0.05em;
    }
    .mode-tabs {
        display: flex;
        gap: 0;
        border-radius: 6px;
        overflow: hidden;
        border: 1px solid #334155;
    }
    .mode-tab {
        flex: 1;
        padding: 6px;
        background: #0f172a;
        border: none;
        color: #64748b;
        cursor: pointer;
        font-size: 11px;
        transition: all 0.15s;
    }
    .mode-tab:hover { color: #94a3b8; }
    .mode-tab.active {
        background: #334155;
        color: #a78bfa;
    }

    .drop-zone {
        height: 120px;
        border: 2px dashed #334155;
        border-radius: 8px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        cursor: pointer;
        transition: all 0.15s;
        color: #64748b;
    }
    .drop-zone:hover {
        border-color: #8b5cf6;
        background: rgba(139, 92, 246, 0.05);
        color: #a78bfa;
    }
    .drop-icon { font-size: 24px; font-weight: 300; }
    .drop-text { font-size: 11px; }

    .gen-form {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
    .field {
        display: flex;
        flex-direction: column;
        gap: 3px;
    }
    .field span {
        font-size: 11px;
        color: #94a3b8;
    }
    .field input,
    .field select,
    .field textarea {
        background: #0f172a;
        border: 1px solid #334155;
        color: #e2e8f0;
        padding: 6px 8px;
        border-radius: 4px;
        font-size: 12px;
        font-family: inherit;
        resize: vertical;
    }
    .field input:focus,
    .field select:focus,
    .field textarea:focus {
        outline: none;
        border-color: #8b5cf6;
    }
    .field-row {
        display: flex;
        gap: 8px;
    }
    .field-row .field { flex: 1; }

    .generate-btn {
        width: 100%;
        padding: 10px;
        background: linear-gradient(135deg, #8b5cf6, #6366f1);
        border: none;
        color: white;
        border-radius: 6px;
        cursor: pointer;
        font-size: 13px;
        font-weight: 500;
        transition: all 0.15s;
    }
    .generate-btn:hover {
        background: linear-gradient(135deg, #7c3aed, #4f46e5);
    }

    .error-msg {
        font-size: 11px;
        color: #ef4444;
        padding: 6px 8px;
        background: rgba(239, 68, 68, 0.1);
        border-radius: 4px;
    }
</style>
