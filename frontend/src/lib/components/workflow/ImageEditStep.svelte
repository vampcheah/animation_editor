<script lang="ts">
    import { generateBaseImage } from '$lib/services/aiService.js';
    import {
        getBaseImageUrl,
        getBaseImageId,
        clearBaseImage,
        setCurrentPhase,
        getImageGenPrompt,
        setImageGenPrompt,
        getImageGenDenoise,
        setImageGenDenoise,
    } from '$lib/stores/workflowStore.svelte.js';

    let baseImageUrl = $derived(getBaseImageUrl());
    let baseImageId = $derived(getBaseImageId());
    let prompt = $derived(getImageGenPrompt());
    let denoise = $derived(getImageGenDenoise());
    let errorMsg = $state<string | null>(null);

    function handleChangeImage() {
        clearBaseImage();
        setCurrentPhase('idle');
    }

    function handleProceedToAnimate() {
        setCurrentPhase('animation');
    }

    async function handleEditWithSD() {
        if (!baseImageId) return;
        errorMsg = null;
        try {
            await generateBaseImage(baseImageId);
        } catch (e) {
            errorMsg = e instanceof Error ? e.message : 'Edit failed';
        }
    }
</script>

<div class="section">
    <span class="section-label">Base Image</span>
    {#if baseImageUrl}
        <div class="base-image-preview">
            <img src={baseImageUrl} alt="Base character" />
            <button class="change-btn" onclick={handleChangeImage}>
                Change
            </button>
        </div>
    {/if}
</div>

<div class="section">
    <span class="section-label">Edit with Stable Diffusion (optional)</span>
    <label class="field">
        <span>Edit Prompt</span>
        <textarea
            value={prompt}
            oninput={(e) => setImageGenPrompt((e.target as HTMLTextAreaElement).value)}
            rows="2"
            placeholder="Describe modifications..."
        ></textarea>
    </label>
    <label class="field">
        <span>Denoise Strength ({denoise.toFixed(2)})</span>
        <input
            type="range"
            value={denoise}
            oninput={(e) => setImageGenDenoise(+(e.target as HTMLInputElement).value)}
            min="0.1"
            max="1.0"
            step="0.05"
        />
    </label>
    <button class="edit-btn" onclick={handleEditWithSD}>
        Edit with SD (img2img)
    </button>
</div>

{#if errorMsg}
    <div class="error-msg">{errorMsg}</div>
{/if}

<button class="proceed-btn" onclick={handleProceedToAnimate}>
    Proceed to Animation &#10140;
</button>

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
    .base-image-preview {
        position: relative;
        height: 120px;
        background: #0f172a;
        border: 1px solid #334155;
        border-radius: 8px;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .base-image-preview img {
        max-height: 100%;
        max-width: 100%;
        object-fit: contain;
        image-rendering: pixelated;
    }
    .change-btn {
        position: absolute;
        bottom: 4px;
        right: 4px;
        background: rgba(15, 23, 42, 0.8);
        border: 1px solid #475569;
        color: #94a3b8;
        padding: 2px 8px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 10px;
    }
    .change-btn:hover { color: #fff; }

    .field {
        display: flex;
        flex-direction: column;
        gap: 3px;
    }
    .field span {
        font-size: 11px;
        color: #94a3b8;
    }
    .field textarea,
    .field input[type="range"] {
        background: #0f172a;
        border: 1px solid #334155;
        color: #e2e8f0;
        padding: 6px 8px;
        border-radius: 4px;
        font-size: 12px;
        font-family: inherit;
        resize: vertical;
    }
    .field input[type="range"] {
        padding: 4px 0;
        border: none;
        background: transparent;
        accent-color: #8b5cf6;
    }
    .field textarea:focus {
        outline: none;
        border-color: #8b5cf6;
    }

    .edit-btn {
        width: 100%;
        padding: 8px;
        background: #334155;
        border: 1px solid #475569;
        color: #e2e8f0;
        border-radius: 6px;
        cursor: pointer;
        font-size: 12px;
        transition: all 0.15s;
    }
    .edit-btn:hover { background: #475569; }

    .proceed-btn {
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
        margin-top: 8px;
    }
    .proceed-btn:hover {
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
