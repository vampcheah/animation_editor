<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import { PixiRenderer, BoneSystem } from '$lib/core';
    import {
        getLayers,
        getSelectedLayerId,
        getCanvasSettings,
        getAssetUrl,
        handleFileUpload,
        updateLayer,
        selectLayer,
        getBones,
        getSelectedBoneId,
        getBoneWorldTransform,
        getShowBones,
        getPlaybackState,
        getCurrentClip,
        getCurrentPhase,
        getGeneratedFrames,
        getSpriteFrames,
        getCurrentSpriteFrameIndex,
        hasSpriteFrames,
    } from '$lib/stores';

    let containerEl: HTMLDivElement;
    let renderer = $state<PixiRenderer | null>(null);
    let boneSystem = new BoneSystem();

    let layers = $derived(getLayers());
    let canvasSettings = $derived(getCanvasSettings());
    let bones = $derived(getBones());
    let selectedBoneId = $derived(getSelectedBoneId());
    let showBones = $derived(getShowBones());

    // Workflow state
    let phase = $derived(getCurrentPhase());
    let generatedFrames = $derived(getGeneratedFrames());
    let playbackState = $derived(getPlaybackState());
    let currentClip = $derived(getCurrentClip());

    // Sprite frame state
    let spriteFrames = $derived(getSpriteFrames());
    let currentSpriteFrameIdx = $derived(getCurrentSpriteFrameIndex());
    let hasSpriteFrameData = $derived(hasSpriteFrames());

    // Should we be in preview mode?
    let isPreviewMode = $derived(
        (generatedFrames.length > 0 && (phase === 'preview' || phase === 'animation')) ||
        hasSpriteFrameData
    );

    // Current frame index based on playback time (for AI-generated frames)
    let currentFrameIndex = $derived(() => {
        if (generatedFrames.length === 0) return 0;
        if (!currentClip) return 0;
        const frameTime = currentClip.duration / generatedFrames.length;
        if (frameTime <= 0) return 0;
        return Math.floor(playbackState.currentTime / frameTime) % generatedFrames.length;
    });

    // Drag state
    let isDragging = $state(false);
    let dragLayerId = $state<string | null>(null);
    let dragStartX = $state(0);
    let dragStartY = $state(0);
    let dragStartLayerX = $state(0);
    let dragStartLayerY = $state(0);

    onMount(async () => {
        if (!containerEl) return;

        renderer = new PixiRenderer();
        await renderer.init(containerEl, 800, 600);
        renderer.setGridParams(canvasSettings.frameWidth, canvasSettings.frameHeight, canvasSettings.frameCount);

        if (layers.length > 0) {
            renderer.updateLayers(layers, getAssetUrl);
        }
    });

    onDestroy(() => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        renderer?.destroy();
    });

    // Switch display mode based on workflow phase
    $effect(() => {
        if (!renderer) return;
        renderer.setDisplayMode(isPreviewMode ? 'preview' : 'edit');
    });

    // Load preview frames when generatedFrames change
    $effect(() => {
        if (!renderer) return;
        if (generatedFrames.length > 0) {
            const urls = generatedFrames
                .sort((a, b) => a.frame_index - b.frame_index)
                .map(f => f.url);
            renderer.setPreviewFrames(urls);
        } else if (!hasSpriteFrameData) {
            renderer.clearPreviewFrames();
        }
    });

    // Load sprite frames into preview pipeline
    $effect(() => {
        if (!renderer) return;
        if (spriteFrames.length > 0 && generatedFrames.length === 0) {
            const urls = spriteFrames.map(f => f.dataUrl);
            renderer.setPreviewFrames(urls);
        }
    });

    // Update displayed frame based on playback time or sprite frame index
    $effect(() => {
        if (!renderer || !isPreviewMode) return;
        if (hasSpriteFrameData && generatedFrames.length === 0) {
            renderer.setPreviewFrame(currentSpriteFrameIdx);
        } else {
            renderer.setPreviewFrame(currentFrameIndex());
        }
    });

    // Respond to canvas settings changes
    $effect(() => {
        if (renderer) {
            renderer.setGridParams(canvasSettings.frameWidth, canvasSettings.frameHeight, canvasSettings.frameCount);
            renderer.setShowGrid(canvasSettings.showGrid);
        }
    });

    // Respond to layer changes
    $effect(() => {
        if (renderer && layers) {
            renderer.updateLayers(layers, getAssetUrl);
        }
    });

    // Respond to bone changes
    $effect(() => {
        if (renderer && bones) {
            boneSystem.setBones([...bones]);
            renderer.setShowBones(showBones);
            renderer.renderBones(bones, (id) => boneSystem.getWorldTransform(id), selectedBoneId);
        }
    });

    // Apply zoom
    $effect(() => {
        if (renderer) {
            renderer.setZoom(canvasSettings.zoom);
        }
    });

    // Background is always transparent (CSS checkerboard shows through)

    function handleDragOver(event: DragEvent) {
        event.preventDefault();
    }

    function handleDrop(event: DragEvent) {
        event.preventDefault();
        if (event.dataTransfer && event.dataTransfer.files.length > 0) {
            handleFileUpload(event.dataTransfer.files);
        }
    }

    function handleMouseDown(event: MouseEvent) {
        if (!renderer || isPreviewMode) return;

        const pos = renderer.getStagePosition(event.clientX, event.clientY);
        if (!pos) return;

        if (showBones) {
            const boneId = boneSystem.findBoneAtPosition(pos.x, pos.y);
            if (boneId) return;
        }

        for (let i = layers.length - 1; i >= 0; i--) {
            const layer = layers[i];
            if (!layer.visible || !layer.assetId || layer.locked) continue;

            const bounds = renderer.getLayerBounds(layer.id);
            const layerW = (bounds?.width ?? 100) * layer.scale;
            const layerH = (bounds?.height ?? 100) * layer.scale;
            if (pos.x >= layer.x && pos.x <= layer.x + layerW &&
                pos.y >= layer.y && pos.y <= layer.y + layerH) {
                selectLayer(layer.id);
                isDragging = true;
                dragLayerId = layer.id;
                dragStartX = event.clientX;
                dragStartY = event.clientY;
                dragStartLayerX = layer.x;
                dragStartLayerY = layer.y;

                document.addEventListener('mousemove', handleMouseMove);
                document.addEventListener('mouseup', handleMouseUp);
                break;
            }
        }
    }

    function handleMouseMove(event: MouseEvent) {
        if (!isDragging || !dragLayerId) return;
        const deltaX = (event.clientX - dragStartX) / canvasSettings.zoom;
        const deltaY = (event.clientY - dragStartY) / canvasSettings.zoom;
        updateLayer(dragLayerId, {
            x: Math.round(dragStartLayerX + deltaX),
            y: Math.round(dragStartLayerY + deltaY)
        });
    }

    function handleMouseUp() {
        isDragging = false;
        dragLayerId = null;
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
    }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section class="canvas-area"
      class:preview-mode={isPreviewMode}
      aria-label="Animation canvas"
      ondragover={handleDragOver}
      ondrop={handleDrop}
      onmousedown={handleMouseDown}>
    <div class="canvas-container" bind:this={containerEl}>
        <!-- PixiJS will render here -->
    </div>

    <div class="canvas-info">
        {#if hasSpriteFrameData && generatedFrames.length === 0}
            <span>Frame {currentSpriteFrameIdx + 1} / {spriteFrames.length}</span>
        {:else if generatedFrames.length > 0 && (phase === 'preview' || phase === 'animation')}
            <span>Frame {currentFrameIndex() + 1} / {generatedFrames.length}</span>
        {:else}
            <span>{canvasSettings.frameWidth} x {canvasSettings.frameHeight}</span>
        {/if}
        <span>Zoom: {Math.round(canvasSettings.zoom * 100)}%</span>
    </div>
</section>

<style>
    .canvas-area {
        flex: 1;
        background: #0f172a;
        position: relative;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .canvas-container {
        position: relative;
    }

    .canvas-container :global(canvas) {
        display: block;
        border-radius: 4px;
        box-shadow: 0 0 20px rgba(0,0,0,0.5);
        /* Classic transparency checkerboard */
        background-color: #c0c0c0;
        background-image:
            linear-gradient(45deg, #909090 25%, transparent 25%),
            linear-gradient(-45deg, #909090 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, #909090 75%),
            linear-gradient(-45deg, transparent 75%, #909090 75%);
        background-size: 16px 16px;
        background-position: 0 0, 0 8px, 8px -8px, -8px 0px;
    }

    .canvas-area.preview-mode {
        background-color: #0f172a;
    }

    .canvas-info {
        position: absolute;
        bottom: 8px;
        right: 8px;
        display: flex;
        gap: 12px;
        font-size: 11px;
        color: #64748b;
        background: rgba(15, 23, 42, 0.8);
        padding: 4px 8px;
        border-radius: 4px;
    }
</style>
