<script lang="ts">
    import { getLayers, getAssets, getBones, getCurrentClip, getTotalWidth, getTotalHeight } from '$lib/stores';
    import { getCanvasSettings } from '$lib/stores/canvasStore.svelte.js';
    import { exportCanvasToPng, exportAnimationToJson } from '$lib/utils/export.js';
    import { generateSpriteSheet, downloadDataUrl } from '$lib/utils/spriteSheet.js';

    let columns = $state(4);
    let padding = $state(0);
    let scale = $state(1);
    let bgColor = $state('transparent');
    let isExporting = $state(false);

    function handleExportPng() {
        const layers = getLayers();
        const assets = getAssets();
        const width = getTotalWidth();
        const height = getTotalHeight();
        exportCanvasToPng(layers, assets, width, height, 'animation.png');
    }

    function handleExportJson() {
        const bones = getBones();
        const clip = getCurrentClip();
        exportAnimationToJson({ bones }, clip ? [clip] : [], 'animation.json');
    }

    async function handleExportSpriteSheet() {
        const assets = getAssets();
        const settings = getCanvasSettings();
        if (assets.length === 0) return;

        isExporting = true;
        try {
            const urls = assets.map(a => a.url);
            const dataUrl = await generateSpriteSheet(
                urls,
                settings.frameWidth,
                settings.frameHeight,
                {
                    columns,
                    padding,
                    scale,
                    backgroundColor: bgColor === 'transparent' ? null : bgColor
                }
            );
            downloadDataUrl(dataUrl, 'spritesheet.png');
        } finally {
            isExporting = false;
        }
    }
</script>

<div class="export-panel">
    <div class="export-section">
        <span class="label">Quick Export</span>
        <div class="quick-actions">
            <button class="export-btn" onclick={handleExportPng}>PNG</button>
            <button class="export-btn" onclick={handleExportJson}>JSON</button>
        </div>
    </div>

    <div class="export-section">
        <span class="label">Sprite Sheet</span>
        <div class="config-row">
            <label>
                <span>Columns</span>
                <input type="number" bind:value={columns} min="1" max="16" />
            </label>
            <label>
                <span>Padding</span>
                <input type="number" bind:value={padding} min="0" max="32" />
            </label>
        </div>
        <div class="config-row">
            <label>
                <span>Scale</span>
                <input type="number" bind:value={scale} min="0.5" max="4" step="0.5" />
            </label>
            <label>
                <span>Background</span>
                <select bind:value={bgColor}>
                    <option value="transparent">Transparent</option>
                    <option value="#000000">Black</option>
                    <option value="#ffffff">White</option>
                    <option value="#ff00ff">Magenta</option>
                </select>
            </label>
        </div>
        <button
            class="export-btn sprite-btn"
            onclick={handleExportSpriteSheet}
            disabled={isExporting}
        >
            {isExporting ? 'Exporting...' : 'Export Sprite Sheet'}
        </button>
    </div>
</div>

<style>
    .export-panel {
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .export-section {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .label {
        font-size: 10px;
        text-transform: uppercase;
        color: #64748b;
        letter-spacing: 0.05em;
    }

    .quick-actions {
        display: flex;
        gap: 6px;
    }

    .export-btn {
        flex: 1;
        padding: 6px 12px;
        background: #334155;
        border: 1px solid #475569;
        color: #e2e8f0;
        border-radius: 4px;
        cursor: pointer;
        font-size: 11px;
        transition: all 0.15s;
    }
    .export-btn:hover { background: #475569; }
    .export-btn:disabled { opacity: 0.5; cursor: not-allowed; }

    .sprite-btn {
        background: #2563eb;
        border-color: #3b82f6;
    }
    .sprite-btn:hover:not(:disabled) { background: #1d4ed8; }

    .config-row {
        display: flex;
        gap: 8px;
    }

    .config-row label {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
    }

    .config-row label span {
        font-size: 10px;
        color: #94a3b8;
    }

    .config-row input,
    .config-row select {
        background: #0f172a;
        border: 1px solid #334155;
        color: #e2e8f0;
        padding: 4px 6px;
        border-radius: 4px;
        font-size: 11px;
    }

    .config-row input:focus,
    .config-row select:focus {
        outline: none;
        border-color: #3b82f6;
    }
</style>
