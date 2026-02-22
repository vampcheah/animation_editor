<script lang="ts">
    import { 
        getAssets, 
        addAsset, 
        removeAsset,
        assignAssetToLayer,
        handleFileUpload
    } from '$lib/stores';
    import type { Asset } from '$lib/types';

    let assets = $derived(getAssets());
    let fileInput: HTMLInputElement;

    function handleFileDrop(event: DragEvent) {
        event.preventDefault();
        if (event.dataTransfer?.files) {
            handleFileUpload(event.dataTransfer.files);
        }
    }

    function handleFileSelect(event: Event) {
        const input = event.target as HTMLInputElement;
        if (input.files) {
            handleFileUpload(input.files);
        }
    }

    function handleAssetClick(asset: Asset) {
        assignAssetToLayer(asset);
    }
</script>

<div class="panel assets-panel">
    <div class="panel-header">
        <h3>Assets</h3>
        <button class="icon-btn" onclick={() => fileInput.click()} title="Upload Image">+</button>
    </div>
    
    <input 
        type="file" 
        accept="image/*" 
        multiple 
        bind:this={fileInput}
        onchange={handleFileSelect}
        style="display: none;"
    />

    <div 
        class="drop-zone"
        ondragover={(e) => e.preventDefault()}
        ondrop={handleFileDrop}
        role="button"
        tabindex="0"
    >
        {#if assets.length === 0}
            <div class="drop-hint">
                <span class="drop-icon">📁</span>
                <span>Drop images here or click +</span>
            </div>
        {:else}
            <div class="asset-grid">
                {#each assets as asset (asset.id)}
                    <div 
                        class="asset-item"
                        role="button"
                        tabindex="0"
                        onclick={() => handleAssetClick(asset)}
                        onkeydown={(e) => e.key === 'Enter' && handleAssetClick(asset)}
                        title={asset.name}
                    >
                        <img src={asset.url} alt={asset.name} />
                        <button 
                            class="remove-btn"
                            onclick={(e) => { e.stopPropagation(); removeAsset(asset.id); }}
                            title="Remove"
                        >×</button>
                    </div>
                {/each}
            </div>
        {/if}
    </div>
</div>

<style>
    .assets-panel {
        flex: 0 0 auto;
        max-height: 250px;
        padding: 12px;
        display: flex;
        flex-direction: column;
    }

    .panel-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 10px;
    }

    .panel-header h3 {
        margin: 0;
        font-size: 12px;
        text-transform: uppercase;
        color: #94a3b8;
        letter-spacing: 0.05em;
    }

    .icon-btn {
        background: transparent;
        border: none;
        color: #94a3b8;
        cursor: pointer;
        padding: 4px;
        border-radius: 4px;
        font-size: 14px;
    }
    .icon-btn:hover { background: #334155; color: #fff; }

    .drop-zone {
        flex: 1;
        min-height: 80px;
        border: 2px dashed #334155;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
        overflow-y: auto;
    }

    .drop-zone:hover {
        border-color: #3b82f6;
        background: rgba(59, 130, 246, 0.05);
    }

    .drop-hint {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        color: #64748b;
        font-size: 12px;
    }

    .drop-icon {
        font-size: 24px;
    }

    .asset-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
        padding: 8px;
        width: 100%;
    }

    .asset-item {
        position: relative;
        aspect-ratio: 1;
        background: #0f172a;
        border: 1px solid #334155;
        border-radius: 4px;
        overflow: hidden;
        cursor: pointer;
        padding: 0;
    }

    .asset-item:hover {
        border-color: #3b82f6;
    }

    .asset-item img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        image-rendering: pixelated;
    }

    .remove-btn {
        position: absolute;
        top: 2px;
        right: 2px;
        width: 16px;
        height: 16px;
        background: rgba(239, 68, 68, 0.8);
        border: none;
        border-radius: 50%;
        color: white;
        font-size: 12px;
        cursor: pointer;
        opacity: 0;
        transition: opacity 0.15s;
        padding: 0;
        line-height: 1;
    }

    .asset-item:hover .remove-btn {
        opacity: 1;
    }
</style>
