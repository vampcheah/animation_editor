<script lang="ts">
    import { onDestroy } from 'svelte';
    import {
        getCanvasSettings,
        updateCanvasSettings,
        getResizeState,
        setResizeMode,
        getCurrentPhase,
        getGeneratedFrames,
        getPlaybackState,
        getCurrentClip,
        play,
        pause,
        stop,
        createClip,
        getSpriteFrames,
        getCurrentSpriteFrameIndex,
        setSpriteFrameIndex,
        hasSpriteFrames,
    } from '$lib/stores';

    let canvasSettings = $derived(getCanvasSettings());
    let resizeState = $derived(getResizeState());
    let phase = $derived(getCurrentPhase());
    let generatedFrames = $derived(getGeneratedFrames());
    let playbackState = $derived(getPlaybackState());
    let currentClip = $derived(getCurrentClip());
    let spriteFrames = $derived(getSpriteFrames());
    let currentSpriteFrame = $derived(getCurrentSpriteFrameIndex());
    let hasSpriteFrameData = $derived(hasSpriteFrames());

    let isAiPreviewMode = $derived(
        generatedFrames.length > 0 && (phase === 'preview' || phase === 'animation')
    );

    let isPreviewMode = $derived(isAiPreviewMode || hasSpriteFrameData);

    let currentFrameIndex = $derived(() => {
        if (generatedFrames.length === 0 || !currentClip) return 0;
        const frameTime = currentClip.duration / generatedFrames.length;
        if (frameTime <= 0) return 0;
        return Math.floor(playbackState.currentTime / frameTime) % generatedFrames.length;
    });

    // Sprite frame auto-playback
    let isSpritePlayback = $state(false);
    let spritePlayInterval: number | null = null;

    function handleZoomChange(delta: number) {
        const newZoom = Math.max(0.25, Math.min(4, canvasSettings.zoom + delta));
        updateCanvasSettings({ zoom: newZoom });
    }

    function handlePlayPause() {
        // Auto-create clip for preview playback
        if (!currentClip && generatedFrames.length > 0) {
            createClip('Animation Preview');
        }
        if (playbackState.isPlaying) {
            pause();
        } else {
            play();
        }
    }

    function handleSpritePlayPause() {
        if (isSpritePlayback) {
            stopSpritePlayback();
        } else {
            startSpritePlayback();
        }
    }

    function startSpritePlayback() {
        if (spriteFrames.length < 2) return;
        isSpritePlayback = true;
        const fps = currentClip?.fps || 12;
        spritePlayInterval = window.setInterval(() => {
            const next = (getCurrentSpriteFrameIndex() + 1) % getSpriteFrames().length;
            setSpriteFrameIndex(next);
        }, 1000 / fps);
    }

    function stopSpritePlayback() {
        isSpritePlayback = false;
        if (spritePlayInterval !== null) {
            clearInterval(spritePlayInterval);
            spritePlayInterval = null;
        }
    }

    function handlePrevFrame() {
        stopSpritePlayback();
        setSpriteFrameIndex(Math.max(0, currentSpriteFrame - 1));
    }

    function handleNextFrame() {
        stopSpritePlayback();
        setSpriteFrameIndex(Math.min(spriteFrames.length - 1, currentSpriteFrame + 1));
    }

    onDestroy(() => {
        stopSpritePlayback();
    });
</script>

<div class="canvas-controls">
    {#if hasSpriteFrameData && !isAiPreviewMode}
        <div class="playback-controls">
            <button class="control-btn" onclick={() => { stopSpritePlayback(); setSpriteFrameIndex(0); }} title="Stop">
                <span class="btn-icon">&#9632;</span>
            </button>
            <button class="control-btn" onclick={handlePrevFrame}
                    disabled={currentSpriteFrame === 0} title="Previous Frame">
                <span class="btn-icon">&#9664;</span>
            </button>
            <button
                class="control-btn play-btn"
                onclick={handleSpritePlayPause}
                title={isSpritePlayback ? 'Pause' : 'Play'}
            >
                <span class="btn-icon">{isSpritePlayback ? '\u275A\u275A' : '\u25B6'}</span>
            </button>
            <button class="control-btn" onclick={handleNextFrame}
                    disabled={currentSpriteFrame === spriteFrames.length - 1} title="Next Frame">
                <span class="btn-icon">&#9654;</span>
            </button>
            <span class="frame-indicator">
                Frame {currentSpriteFrame + 1} / {spriteFrames.length}
            </span>
        </div>
    {:else if isAiPreviewMode}
        <div class="playback-controls">
            <button class="control-btn" onclick={() => stop()} title="Stop">
                <span class="btn-icon">&#9632;</span>
            </button>
            <button
                class="control-btn play-btn"
                onclick={handlePlayPause}
                title={playbackState.isPlaying ? 'Pause' : 'Play'}
            >
                <span class="btn-icon">{playbackState.isPlaying ? '\u275A\u275A' : '\u25B6'}</span>
            </button>
            <span class="frame-indicator">
                Frame {currentFrameIndex() + 1} / {generatedFrames.length}
            </span>
        </div>
    {/if}

    <div class="zoom-controls">
        <button class="control-btn" onclick={() => handleZoomChange(-0.25)} title="Zoom Out">-</button>
        <span class="zoom-value">{Math.round(canvasSettings.zoom * 100)}%</span>
        <button class="control-btn" onclick={() => handleZoomChange(0.25)} title="Zoom In">+</button>
        <button class="control-btn" onclick={() => updateCanvasSettings({ zoom: 1 })} title="Reset Zoom">1:1</button>
    </div>

    {#if !isPreviewMode}
        <div class="mode-controls">
            <button
                class="control-btn"
                class:active={resizeState.resizeMode}
                onclick={() => setResizeMode(!resizeState.resizeMode)}
                title="Resize Mode"
            >
                &#x2921;
            </button>
            <button
                class="control-btn"
                class:active={canvasSettings.showGrid}
                onclick={() => updateCanvasSettings({ showGrid: !canvasSettings.showGrid })}
                title="Toggle Grid"
            >
                &#x229E;
            </button>
        </div>
    {/if}
</div>

<style>
    .canvas-controls {
        position: absolute;
        bottom: 16px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        gap: 16px;
        background: rgba(30, 41, 59, 0.95);
        padding: 8px 12px;
        border-radius: 8px;
        border: 1px solid #334155;
        backdrop-filter: blur(8px);
        z-index: 100;
    }

    .playback-controls {
        display: flex;
        align-items: center;
        gap: 6px;
    }

    .zoom-controls, .mode-controls {
        display: flex;
        align-items: center;
        gap: 4px;
    }

    .control-btn {
        background: transparent;
        border: 1px solid #475569;
        color: #94a3b8;
        width: 28px;
        height: 28px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s;
    }

    .control-btn:hover {
        background: #334155;
        color: #fff;
        border-color: #3b82f6;
    }

    .control-btn:disabled {
        opacity: 0.4;
        cursor: not-allowed;
    }

    .control-btn:disabled:hover {
        background: transparent;
        color: #94a3b8;
        border-color: #475569;
    }

    .control-btn.active {
        background: #2563eb;
        border-color: #3b82f6;
        color: #fff;
    }

    .play-btn {
        background: #2563eb;
        border-color: #3b82f6;
        color: #fff;
    }

    .play-btn:hover {
        background: #1d4ed8;
    }

    .btn-icon {
        font-size: 12px;
        line-height: 1;
    }

    .frame-indicator {
        font-size: 11px;
        color: #94a3b8;
        font-family: monospace;
        white-space: nowrap;
        padding: 0 4px;
    }

    .zoom-value {
        font-size: 11px;
        color: #94a3b8;
        min-width: 40px;
        text-align: center;
        font-family: monospace;
    }
</style>
