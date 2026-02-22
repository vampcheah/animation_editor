<script lang="ts">
    import { 
        getLayers, 
        getSelectedLayerId,
        addLayer,
        removeLayer,
        copyLayer,
        selectLayer,
        toggleLayerVisibility,
        reorderLayers,
        updateLayer
    } from '$lib/stores';

    let layers = $derived(getLayers());
    let selectedLayerId = $derived(getSelectedLayerId());
    
    let sortedLayers = $derived([...layers].sort((a, b) => b.zIndex - a.zIndex));
    
    let draggedLayerId: string | null = $state(null);
    let dragOverLayerId: string | null = $state(null);
    let renamingLayerId: string | null = $state(null);
    let renameValue: string = $state('');
    
    function handleDragStart(e: DragEvent, layerId: string) {
        draggedLayerId = layerId;
        if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', layerId);
        }
    }
    
    function handleDragEnd() {
        draggedLayerId = null;
        dragOverLayerId = null;
    }
    
    function handleDragOver(e: DragEvent, layerId: string) {
        e.preventDefault();
        if (e.dataTransfer) {
            e.dataTransfer.dropEffect = 'move';
        }
        dragOverLayerId = layerId;
    }
    
    function handleDragLeave() {
        dragOverLayerId = null;
    }
    
    function handleDrop(e: DragEvent, targetLayerId: string) {
        e.preventDefault();
        
        if (!draggedLayerId || draggedLayerId === targetLayerId) {
            draggedLayerId = null;
            dragOverLayerId = null;
            return;
        }
        
        const fromIndex = layers.findIndex(l => l.id === draggedLayerId);
        const toIndex = layers.findIndex(l => l.id === targetLayerId);
        
        if (fromIndex !== -1 && toIndex !== -1) {
            reorderLayers(fromIndex, toIndex);
        }
        
        draggedLayerId = null;
        dragOverLayerId = null;
    }
    
    function startRename(layerId: string, currentName: string) {
        renamingLayerId = layerId;
        renameValue = currentName;
    }
    
    function confirmRename() {
        if (renamingLayerId && renameValue.trim()) {
            updateLayer(renamingLayerId, { name: renameValue.trim() });
        }
        renamingLayerId = null;
        renameValue = '';
    }
    
    function handleRenameKeydown(e: KeyboardEvent) {
        if (e.key === 'Enter') {
            confirmRename();
        } else if (e.key === 'Escape') {
            renamingLayerId = null;
            renameValue = '';
        }
    }
</script>

<div class="panel layers-panel">
    <div class="panel-header">
        <h3>Layers</h3>
        <button class="icon-btn" onclick={addLayer} title="Add Layer">+</button>
    </div>
    <div class="layer-list">
        {#each sortedLayers as layer (layer.id)}
            <div 
                class="layer-item" 
                class:selected={layer.id === selectedLayerId}
                class:hidden={!layer.visible}
                class:dragging={layer.id === draggedLayerId}
                class:drag-over={layer.id === dragOverLayerId && layer.id !== draggedLayerId}
                draggable={renamingLayerId !== layer.id}
                onclick={() => selectLayer(layer.id)}
                onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectLayer(layer.id); } }}
                ondragstart={(e) => handleDragStart(e, layer.id)}
                ondragend={handleDragEnd}
                ondragover={(e) => handleDragOver(e, layer.id)}
                ondragleave={handleDragLeave}
                ondrop={(e) => handleDrop(e, layer.id)}
                role="option"
                aria-selected={layer.id === selectedLayerId}
                tabindex="0"
            >
                <span class="drag-handle" title="Drag to reorder">⋮⋮</span>
                {#if renamingLayerId === layer.id}
                    <input 
                        type="text" 
                        class="rename-input"
                        bind:value={renameValue}
                        onblur={confirmRename}
                        onkeydown={handleRenameKeydown}
                        onclick={(e) => e.stopPropagation()}
                    />
                {:else}
                    <span class="layer-name" role="button" tabindex="0" ondblclick={(e) => { e.stopPropagation(); startRename(layer.id, layer.name); }} onkeydown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); startRename(layer.id, layer.name); } }}>{layer.name}</span>
                {/if}
                <span class="layer-actions">
                    <button class="action-btn" 
                        onclick={(e) => { e.stopPropagation(); toggleLayerVisibility(layer.id); }}
                        title={layer.visible ? 'Hide' : 'Show'}>
                        {layer.visible ? '👁️' : '🚫'}
                    </button>
                    <button class="action-btn" 
                        onclick={(e) => { e.stopPropagation(); copyLayer(layer.id); }}
                        title="Copy">
                        📋
                    </button>
                    <button class="action-btn delete-btn"
                        onclick={(e) => { e.stopPropagation(); removeLayer(layer.id); }}
                        title="Delete">
                        🗑️
                    </button>
                </span>
            </div>
        {/each}
        {#if layers.length === 0}
            <div class="empty-state">No layers</div>
        {/if}
    </div>
</div>

<style>
    .layers-panel { 
        flex: 1; 
        padding: 12px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
    }

    .panel-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 10px;
    }
    .panel-header h3 { margin: 0; }

    h3 {
        font-size: 12px;
        text-transform: uppercase;
        color: #94a3b8;
        margin: 0 0 10px 0;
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

    .layer-list {
        display: flex;
        flex-direction: column;
        gap: 2px;
    }

    .layer-item {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 8px;
        background: #334155;
        border: 1px solid transparent;
        color: #e2e8f0;
        font-size: 12px;
        text-align: left;
        cursor: pointer;
        border-radius: 4px;
    }
    .layer-item.selected {
        background: #2563eb;
        border-color: #3b82f6;
    }

    .layer-name { 
        flex: 1; 
        white-space: nowrap; 
        overflow: hidden; 
        text-overflow: ellipsis;
        cursor: text;
    }

    .rename-input {
        flex: 1;
        background: #0f172a;
        border: 1px solid #3b82f6;
        color: #fff;
        padding: 2px 6px;
        border-radius: 3px;
        font-size: 12px;
        outline: none;
        min-width: 0;
    }

    .layer-item.hidden { opacity: 0.5; }
    .layer-item.hidden .layer-name { font-style: italic; color: #64748b; }

    .drag-handle {
        cursor: grab;
        opacity: 0.4;
        font-size: 10px;
        user-select: none;
        color: #94a3b8;
        letter-spacing: -2px;
    }
    .layer-item:hover .drag-handle { opacity: 0.8; }
    .drag-handle:active { cursor: grabbing; }

    .layer-item.dragging {
        opacity: 0.5;
        background: #475569;
    }

    .layer-item.drag-over {
        border-color: #3b82f6;
        background: #1e3a5f;
    }

    .layer-actions {
        display: flex;
        gap: 2px;
        opacity: 0;
        transition: opacity 0.15s;
    }
    .layer-item:hover .layer-actions { opacity: 1; }
    .layer-item.selected .layer-actions { opacity: 1; }

    .action-btn {
        background: transparent;
        border: none;
        color: inherit;
        cursor: pointer;
        font-size: 11px;
        padding: 2px 3px;
        border-radius: 3px;
        transition: background 0.15s;
    }
    .action-btn:hover { background: rgba(255,255,255,0.1); }
    .delete-btn:hover { background: rgba(248, 113, 113, 0.2); }

    .empty-state {
        padding: 20px;
        text-align: center;
        color: #64748b;
        font-size: 12px;
        font-style: italic;
    }
</style>
