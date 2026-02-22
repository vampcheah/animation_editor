<script lang="ts">
    import {
        getSelectedLayer,
        getAssets,
        getCanvasSettings,
        getResizeState,
        updateLayer,
        updateCanvasSettings,
        setResizeMode,
        getAssetById,
        getSpriteFrames,
        hasSpriteFrames,
        splitAssetAsSpriteSheet,
        clearSpriteFrames,
    } from '$lib/stores';
    import { canSplitWithSettings } from '$lib/stores/canvasStore.svelte.js';

    let selectedLayer = $derived(getSelectedLayer());
    let assets = $derived(getAssets());
    let canvasSettings = $derived(getCanvasSettings());
    let resizeState = $derived(getResizeState());
    let spriteFrames = $derived(getSpriteFrames());
    let hasSpriteFrameData = $derived(hasSpriteFrames());

    let canSplit = $derived(() => {
        if (!selectedLayer?.assetId) return false;
        const asset = getAssetById(selectedLayer.assetId);
        if (!asset?.naturalWidth || !asset?.naturalHeight) return false;
        return canSplitWithSettings(asset.naturalWidth, asset.naturalHeight);
    });

    function getAssetName(assetId: string | null): string {
        if (!assetId) return 'None';
        const asset = assets.find(a => a.id === assetId);
        return asset?.name || 'None';
    }

    function handleSplit() {
        if (selectedLayer?.assetId) {
            splitAssetAsSpriteSheet(selectedLayer.assetId);
        }
    }
</script>

<div class="panel properties-panel">
    <!-- Canvas Settings -->
    <div class="settings-section">
        <h3>Canvas</h3>
        <div class="field-row">
            <span class="field-label">Width</span>
            <input type="number" class="single-input" value={canvasSettings.frameWidth}
                   onchange={(e) => updateCanvasSettings({ frameWidth: parseInt(e.currentTarget.value) })}
                   min="1" />
        </div>
        <div class="field-row">
            <span class="field-label">Height</span>
            <input type="number" class="single-input" value={canvasSettings.frameHeight}
                   onchange={(e) => updateCanvasSettings({ frameHeight: parseInt(e.currentTarget.value) })}
                   min="1" />
        </div>
        <div class="field-row">
            <span class="field-label">Frames</span>
            <input type="number" class="single-input" value={canvasSettings.frameCount}
                   onchange={(e) => updateCanvasSettings({ frameCount: parseInt(e.currentTarget.value) })}
                   min="1" />
        </div>

        {#if hasSpriteFrameData}
            <div class="split-info">
                <span class="split-label">Split: {spriteFrames.length} frames</span>
                <div class="split-actions">
                    <button class="split-btn secondary" onclick={handleSplit}>Re-split</button>
                    <button class="split-btn secondary" onclick={clearSpriteFrames}>Clear</button>
                </div>
            </div>
        {:else if canSplit()}
            <button class="split-btn" onclick={handleSplit}>
                Split Sprite Sheet
            </button>
        {/if}

        <div class="mode-box" class:active={canvasSettings.showGrid}>
            <label class="checkbox-label">
                <input type="checkbox" checked={canvasSettings.showGrid}
                       onchange={(e) => updateCanvasSettings({ showGrid: e.currentTarget.checked })} />
                <span>Show Grid</span>
            </label>
        </div>
    </div>

    <div class="separator-line"></div>

    <!-- Layer Properties -->
    <div class="settings-section flex-grow">
        <h3>Properties</h3>
        {#if selectedLayer}
            <div class="field-row">
                <span class="field-label">Asset</span>
                <span class="readonly-value">{getAssetName(selectedLayer.assetId)}</span>
            </div>
            <div class="field-row">
                <span class="field-label">Name</span>
                <input type="text" class="single-input" value={selectedLayer.name}
                       onchange={(e) => updateLayer(selectedLayer.id, { name: e.currentTarget.value })} />
            </div>
            <div class="field-row">
                <span class="field-label">Position</span>
                <div class="field-inputs">
                    <input type="number" value={selectedLayer.x}
                           onchange={(e) => updateLayer(selectedLayer.id, { x: parseInt(e.currentTarget.value) })}
                           title="X" />
                    <span class="sep">,</span>
                    <input type="number" value={selectedLayer.y}
                           onchange={(e) => updateLayer(selectedLayer.id, { y: parseInt(e.currentTarget.value) })}
                           title="Y" />
                </div>
            </div>
            <div class="field-row slider">
                <span class="field-label">Rotation</span>
                <input type="range" min="-180" max="180" value={selectedLayer.rotation}
                       oninput={(e) => updateLayer(selectedLayer.id, { rotation: parseInt(e.currentTarget.value) })} />
                <input type="number" class="num-input" value={selectedLayer.rotation}
                       onchange={(e) => updateLayer(selectedLayer.id, { rotation: parseInt(e.currentTarget.value) })} />
            </div>
            <div class="field-row slider">
                <span class="field-label">Scale</span>
                <input type="range" min="0.01" max="3" step="0.01" value={selectedLayer.scale}
                       oninput={(e) => updateLayer(selectedLayer.id, { scale: parseFloat(e.currentTarget.value) })} />
                <input type="number" class="num-input" step="0.01" min="0.01" value={selectedLayer.scale}
                       onchange={(e) => updateLayer(selectedLayer.id, { scale: parseFloat(e.currentTarget.value) })} />
            </div>
            <div class="field-row slider">
                <span class="field-label">Opacity</span>
                <input type="range" min="0" max="1" step="0.05" value={selectedLayer.opacity}
                       oninput={(e) => updateLayer(selectedLayer.id, { opacity: parseFloat(e.currentTarget.value) })} />
                <input type="number" class="num-input" step="0.05" max="1" value={selectedLayer.opacity}
                       onchange={(e) => updateLayer(selectedLayer.id, { opacity: parseFloat(e.currentTarget.value) })} />
            </div>

            <div class="mode-box" class:active={resizeState.resizeMode}>
                <label class="checkbox-label">
                    <input type="checkbox" checked={resizeState.resizeMode}
                           onchange={(e) => setResizeMode(e.currentTarget.checked)} />
                    <span>Resize Mode</span>
                </label>
            </div>
        {:else}
            <div class="empty-state">Select a layer to edit</div>
        {/if}
    </div>
</div>

<style>
    .properties-panel {
        padding: 12px;
        flex: 1;
        display: flex;
        flex-direction: column;
        overflow: hidden;
    }

    .settings-section {
        display: flex;
        flex-direction: column;
    }

    .flex-grow {
        flex: 1;
        min-height: 0;
    }

    h3 {
        font-size: 11px;
        text-transform: uppercase;
        color: #64748b;
        margin: 0 0 10px 0;
        letter-spacing: 0.05em;
    }

    .separator-line {
        height: 1px;
        background: #334155;
        margin: 12px 0;
        flex-shrink: 0;
    }

    .field-row {
        display: flex;
        align-items: center;
        margin-bottom: 8px;
        gap: 8px;
    }

    .field-label {
        font-size: 11px;
        color: #94a3b8;
        min-width: 50px;
        flex-shrink: 0;
    }

    .field-inputs {
        display: flex;
        align-items: center;
        gap: 4px;
        flex: 1;
    }

    .field-inputs input[type="number"] {
        flex: 1;
        min-width: 0;
    }

    .sep {
        color: #64748b;
        font-size: 11px;
    }

    input[type="text"],
    input[type="number"] {
        background: #0f172a;
        border: 1px solid #334155;
        color: #fff;
        padding: 5px 8px;
        border-radius: 4px;
        font-size: 12px;
    }

    .single-input {
        flex: 1;
    }

    .readonly-value {
        font-size: 12px;
        color: #cbd5e1;
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .field-row.slider {
        gap: 6px;
    }

    .field-row.slider input[type="range"] {
        flex: 1;
        min-width: 0;
        height: 4px;
    }

    .field-row.slider .num-input {
        width: 45px;
        flex-shrink: 0;
        text-align: center;
        padding: 4px;
    }

    .split-btn {
        width: 100%;
        padding: 6px 12px;
        margin-top: 8px;
        background: #2563eb;
        border: none;
        color: white;
        border-radius: 4px;
        cursor: pointer;
        font-size: 11px;
        transition: all 0.15s;
    }

    .split-btn:hover {
        background: #1d4ed8;
    }

    .split-btn.secondary {
        background: #334155;
        flex: 1;
        margin-top: 0;
    }

    .split-btn.secondary:hover {
        background: #475569;
    }

    .split-info {
        margin-top: 8px;
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .split-label {
        font-size: 11px;
        color: #10b981;
    }

    .split-actions {
        display: flex;
        gap: 4px;
    }

    .checkbox-label {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 11px;
        color: #94a3b8;
        cursor: pointer;
    }

    .checkbox-label input {
        cursor: pointer;
    }

    .mode-box {
        margin-top: 8px;
        padding: 8px;
        border-radius: 4px;
        border: 1px solid #334155;
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .mode-box.active {
        background: rgba(245, 158, 11, 0.1);
        border-color: rgba(245, 158, 11, 0.3);
    }

    .empty-state {
        padding: 20px;
        text-align: center;
        color: #475569;
        font-size: 12px;
        font-style: italic;
    }
</style>
