<script lang="ts">
    import MotionPresetSelector from './MotionPresetSelector.svelte';
    import { generateAnimation, loadMotionPresets } from '$lib/services/aiService.js';
    import {
        getBaseImageUrl,
        getMotionPresets,
        getSelectedMotionPreset,
        setSelectedMotionPreset,
        getAnimFrameCount,
        setAnimFrameCount,
        getAnimPrompt,
        setAnimPrompt,
        getAnimNegativePrompt,
        setAnimNegativePrompt,
        getAnimControlnetStrength,
        setAnimControlnetStrength,
        getAnimSteps,
        setAnimSteps,
        getAnimCfg,
        setAnimCfg,
        getGeneratedFrames,
        setCurrentPhase,
    } from '$lib/stores/workflowStore.svelte.js';

    let baseImageUrl = $derived(getBaseImageUrl());
    let presets = $derived(getMotionPresets());
    let selected = $derived(getSelectedMotionPreset());
    let frameCount = $derived(getAnimFrameCount());
    let prompt = $derived(getAnimPrompt());
    let negPrompt = $derived(getAnimNegativePrompt());
    let cnStrength = $derived(getAnimControlnetStrength());
    let steps = $derived(getAnimSteps());
    let cfg = $derived(getAnimCfg());
    let frames = $derived(getGeneratedFrames());

    let errorMsg = $state<string | null>(null);

    // Load presets on mount
    $effect(() => {
        if (presets.length === 0) {
            loadMotionPresets();
        }
    });

    async function handleGenerate() {
        if (!selected) return;
        errorMsg = null;
        try {
            await generateAnimation(selected);
        } catch (e) {
            errorMsg = e instanceof Error ? e.message : 'Generation failed';
        }
    }

    function handleBackToEdit() {
        setCurrentPhase('editing');
    }
</script>

<div class="section">
    <span class="section-label">Reference</span>
    {#if baseImageUrl}
        <div class="thumb-preview">
            <img src={baseImageUrl} alt="Base" />
            <button class="back-btn" onclick={handleBackToEdit}>Back</button>
        </div>
    {/if}
</div>

<div class="section">
    <span class="section-label">Motion Preset</span>
    <MotionPresetSelector
        {presets}
        {selected}
        onselect={(id) => setSelectedMotionPreset(id)}
    />
</div>

<div class="section">
    <span class="section-label">Animation Settings</span>
    <div class="field-row">
        <label class="field">
            <span>Frames</span>
            <input
                type="number"
                value={frameCount}
                oninput={(e) => setAnimFrameCount(+(e.target as HTMLInputElement).value)}
                min="2"
                max="32"
            />
        </label>
        <label class="field">
            <span>Steps</span>
            <input
                type="number"
                value={steps}
                oninput={(e) => setAnimSteps(+(e.target as HTMLInputElement).value)}
                min="1"
                max="100"
            />
        </label>
    </div>
    <label class="field">
        <span>ControlNet Strength ({cnStrength.toFixed(2)})</span>
        <input
            type="range"
            value={cnStrength}
            oninput={(e) => setAnimControlnetStrength(+(e.target as HTMLInputElement).value)}
            min="0.1"
            max="1.5"
            step="0.05"
        />
    </label>
    <label class="field">
        <span>CFG Scale</span>
        <input
            type="number"
            value={cfg}
            oninput={(e) => setAnimCfg(+(e.target as HTMLInputElement).value)}
            min="1"
            max="30"
            step="0.5"
        />
    </label>
    <label class="field">
        <span>Prompt (optional)</span>
        <textarea
            value={prompt}
            oninput={(e) => setAnimPrompt((e.target as HTMLTextAreaElement).value)}
            rows="2"
            placeholder="Additional style hints..."
        ></textarea>
    </label>
    <label class="field">
        <span>Negative Prompt</span>
        <textarea
            value={negPrompt}
            oninput={(e) => setAnimNegativePrompt((e.target as HTMLTextAreaElement).value)}
            rows="2"
        ></textarea>
    </label>
</div>

<button
    class="generate-btn"
    disabled={!selected}
    onclick={handleGenerate}
>
    Generate Animation
</button>

{#if errorMsg}
    <div class="error-msg">{errorMsg}</div>
{/if}

{#if frames.length > 0}
    <div class="section">
        <span class="section-label">Generated Frames ({frames.length})</span>
        <div class="frames-grid">
            {#each frames as frame (frame.frame_index)}
                <div class="frame-thumb">
                    <img src={frame.url} alt="Frame {frame.frame_index + 1}" />
                    <span class="frame-num">{frame.frame_index + 1}</span>
                </div>
            {/each}
        </div>
    </div>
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
    .thumb-preview {
        position: relative;
        height: 60px;
        background: #0f172a;
        border: 1px solid #334155;
        border-radius: 6px;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .thumb-preview img {
        max-height: 100%;
        max-width: 100%;
        object-fit: contain;
        image-rendering: pixelated;
    }
    .back-btn {
        position: absolute;
        top: 4px;
        left: 4px;
        background: rgba(15, 23, 42, 0.8);
        border: 1px solid #475569;
        color: #94a3b8;
        padding: 2px 8px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 10px;
    }
    .back-btn:hover { color: #fff; }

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
    .field input[type="range"] {
        padding: 4px 0;
        border: none;
        background: transparent;
        accent-color: #8b5cf6;
    }
    .field input:focus,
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
    .generate-btn:hover:not(:disabled) {
        background: linear-gradient(135deg, #7c3aed, #4f46e5);
    }
    .generate-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }

    .error-msg {
        font-size: 11px;
        color: #ef4444;
        padding: 6px 8px;
        background: rgba(239, 68, 68, 0.1);
        border-radius: 4px;
    }

    .frames-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 4px;
    }
    .frame-thumb {
        position: relative;
        aspect-ratio: 1;
        background: #0f172a;
        border: 1px solid #334155;
        border-radius: 4px;
        overflow: hidden;
    }
    .frame-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        image-rendering: pixelated;
    }
    .frame-num {
        position: absolute;
        bottom: 2px;
        right: 2px;
        font-size: 9px;
        color: #64748b;
        background: rgba(0, 0, 0, 0.6);
        padding: 0 3px;
        border-radius: 2px;
    }
</style>
