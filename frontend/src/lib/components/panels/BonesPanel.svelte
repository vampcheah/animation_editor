<script lang="ts">
    import { 
        getBones,
        getSelectedBoneId,
        getBoneEditMode,
        getShowBones,
        getBoneHierarchy,
        createBone,
        removeBone,
        selectBone,
        updateBone,
        setEditMode,
        setShowBones,
        renameBone
    } from '$lib/stores';
    import type { BoneEditMode } from '$lib/types';

    let bones = $derived(getBones());
    let selectedBoneId = $derived(getSelectedBoneId());
    let editMode = $derived(getBoneEditMode());
    let showBones = $derived(getShowBones());
    let boneHierarchy = $derived(getBoneHierarchy());

    let renamingBoneId = $state<string | null>(null);
    let renameValue = $state('');

    const editModes: { mode: BoneEditMode; icon: string; label: string }[] = [
        { mode: 'select', icon: '🖱️', label: 'Select' },
        { mode: 'create', icon: '✏️', label: 'Create' },
        { mode: 'pose', icon: '🎭', label: 'Pose' },
        { mode: 'bind', icon: '🔗', label: 'Bind' }
    ];

    function handleAddBone() {
        const parentId = selectedBoneId;
        createBone(parentId);
    }

    function startRename(boneId: string, currentName: string) {
        renamingBoneId = boneId;
        renameValue = currentName;
    }

    function confirmRename() {
        if (renamingBoneId && renameValue.trim()) {
            renameBone(renamingBoneId, renameValue.trim());
        }
        renamingBoneId = null;
        renameValue = '';
    }

    function handleRenameKeydown(e: KeyboardEvent) {
        if (e.key === 'Enter') {
            confirmRename();
        } else if (e.key === 'Escape') {
            renamingBoneId = null;
            renameValue = '';
        }
    }
</script>

<div class="panel bones-panel">
    <div class="panel-header">
        <h3>Bones</h3>
        <div class="header-actions">
            <button 
                class="icon-btn" 
                class:active={showBones}
                onclick={() => setShowBones(!showBones)} 
                title={showBones ? 'Hide Bones' : 'Show Bones'}
            >
                {showBones ? '👁️' : '🚫'}
            </button>
            <button class="icon-btn" onclick={handleAddBone} title="Add Bone">+</button>
        </div>
    </div>

    <div class="edit-modes">
        {#each editModes as { mode, icon, label }}
            <button 
                class="mode-btn" 
                class:active={editMode === mode}
                onclick={() => setEditMode(mode)}
                title={label}
            >
                <span class="mode-icon">{icon}</span>
                <span class="mode-label">{label}</span>
            </button>
        {/each}
    </div>

    <div class="bone-list">
        {#each boneHierarchy as { bone, depth } (bone.id)}
            <div 
                class="bone-item" 
                class:selected={bone.id === selectedBoneId}
                style="padding-left: {12 + depth * 16}px"
                onclick={() => selectBone(bone.id)}
                onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectBone(bone.id); } }}
                role="option"
                aria-selected={bone.id === selectedBoneId}
                tabindex="0"
            >
                <span class="bone-color" style="background: {bone.color}"></span>
                {#if renamingBoneId === bone.id}
                    <input 
                        type="text" 
                        class="rename-input"
                        bind:value={renameValue}
                        onblur={confirmRename}
                        onkeydown={handleRenameKeydown}
                        onclick={(e) => e.stopPropagation()}
                    />
                {:else}
                    <span class="bone-name" role="button" tabindex="0" ondblclick={() => startRename(bone.id, bone.name)} onkeydown={(e) => { if (e.key === 'Enter') startRename(bone.id, bone.name); }}>
                        {bone.name}
                    </span>
                {/if}
                <span class="bone-actions">
                    <button class="action-btn delete-btn"
                        onclick={(e) => { e.stopPropagation(); removeBone(bone.id); }}
                        title="Delete">
                        🗑️
                    </button>
                </span>
            </div>
        {/each}
        {#if bones.length === 0}
            <div class="empty-state">
                <p>No bones yet</p>
                <p class="hint">Click + to create a root bone</p>
            </div>
        {/if}
    </div>

    {#if selectedBoneId}
        {@const selectedBone = bones.find(b => b.id === selectedBoneId)}
        {#if selectedBone}
            <div class="bone-properties">
                <h4>Properties</h4>
                <div class="prop-row">
                    <span class="prop-label">Length</span>
                    <input type="number" value={selectedBone.length} min="1"
                           onchange={(e) => updateBone(selectedBoneId!, { length: parseFloat(e.currentTarget.value) })} />
                </div>
                <div class="prop-row">
                    <span class="prop-label">Rotation</span>
                    <input type="number" value={selectedBone.rotation} step="1"
                           onchange={(e) => updateBone(selectedBoneId!, { rotation: parseFloat(e.currentTarget.value) })} />
                </div>
                <div class="prop-row">
                    <span class="prop-label">Position</span>
                    <input type="number" value={selectedBone.x} title="X"
                           onchange={(e) => updateBone(selectedBoneId!, { x: parseFloat(e.currentTarget.value) })} />
                    <input type="number" value={selectedBone.y} title="Y"
                           onchange={(e) => updateBone(selectedBoneId!, { y: parseFloat(e.currentTarget.value) })} />
                </div>
            </div>
        {/if}
    {/if}
</div>

<style>
    .bones-panel {
        padding: 12px;
        display: flex;
        flex-direction: column;
        height: 100%;
        overflow: hidden;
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

    .header-actions {
        display: flex;
        gap: 4px;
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
    .icon-btn.active { color: #fbbf24; }

    .edit-modes {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 4px;
        margin-bottom: 12px;
    }

    .mode-btn {
        background: #334155;
        border: 1px solid transparent;
        color: #94a3b8;
        padding: 6px 4px;
        border-radius: 4px;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        font-size: 10px;
    }
    .mode-btn:hover { background: #475569; color: #fff; }
    .mode-btn.active { 
        background: #2563eb; 
        border-color: #3b82f6;
        color: #fff;
    }

    .mode-icon { font-size: 14px; }
    .mode-label { font-size: 9px; }

    .bone-list {
        flex: 1;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 2px;
    }

    .bone-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 8px;
        background: #334155;
        border: 1px solid transparent;
        color: #e2e8f0;
        font-size: 12px;
        text-align: left;
        cursor: pointer;
        border-radius: 4px;
    }
    .bone-item.selected {
        background: #2563eb;
        border-color: #3b82f6;
    }

    .bone-color {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex-shrink: 0;
    }

    .bone-name {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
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
    }

    .bone-actions {
        display: flex;
        gap: 2px;
        opacity: 0;
    }
    .bone-item:hover .bone-actions { opacity: 1; }

    .action-btn {
        background: transparent;
        border: none;
        color: inherit;
        cursor: pointer;
        font-size: 11px;
        padding: 2px 3px;
        border-radius: 3px;
    }
    .delete-btn:hover { background: rgba(248, 113, 113, 0.2); }

    .empty-state {
        padding: 20px;
        text-align: center;
        color: #64748b;
    }
    .empty-state p { margin: 4px 0; }
    .empty-state .hint { font-size: 11px; color: #475569; }

    .bone-properties {
        border-top: 1px solid #334155;
        padding-top: 12px;
        margin-top: 12px;
    }

    .bone-properties h4 {
        font-size: 11px;
        text-transform: uppercase;
        color: #64748b;
        margin: 0 0 8px 0;
    }

    .prop-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 6px;
    }

    .prop-label {
        font-size: 11px;
        color: #94a3b8;
        min-width: 55px;
    }

    .prop-row input {
        flex: 1;
        min-width: 0;
        background: #0f172a;
        border: 1px solid #334155;
        color: #fff;
        padding: 4px 6px;
        border-radius: 4px;
        font-size: 11px;
    }
</style>
