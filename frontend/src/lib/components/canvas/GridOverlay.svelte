<script lang="ts">
    import { getCanvasSettings, updateCanvasSettings } from '$lib/stores';

    let canvasSettings = $derived(getCanvasSettings());
</script>

<div class="grid-overlay">
    {#if canvasSettings.showGrid}
        {#each {length: canvasSettings.frameCount} as _, i}
            <div class="grid-cell" 
                 style="width: {canvasSettings.frameWidth}px; height: {canvasSettings.frameHeight}px; left: {i * canvasSettings.frameWidth}px;">
                <span class="grid-label">{i + 1}</span>
            </div>
        {/each}
    {/if}
</div>

<style>
    .grid-overlay {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 100;
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.15);
    }

    .grid-cell {
        position: absolute;
        top: 0;
        border-left: 1px dashed rgba(255, 255, 255, 0.2);
        box-sizing: border-box;
        display: flex;
        justify-content: center;
        align-items: flex-end;
        padding-bottom: 4px;
    }
    .grid-cell:first-child { border-left: none; }

    .grid-label {
        font-size: 10px;
        color: rgba(255, 255, 255, 0.3);
    }
</style>
