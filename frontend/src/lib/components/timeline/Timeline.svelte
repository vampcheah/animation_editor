<script lang="ts">
    import {
        getCurrentClip,
        getPlaybackState,
        play,
        pause,
        stop,
        setCurrentTime,
        createClip,
        getGeneratedFrames,
        getCurrentPhase,
        getSpriteFrames,
        getCurrentSpriteFrameIndex,
        setSpriteFrameIndex,
        hasSpriteFrames,
        getCanvasSettings,
    } from '$lib/stores';

    let currentClip = $derived(getCurrentClip());
    let playbackState = $derived(getPlaybackState());
    let generatedFrames = $derived(getGeneratedFrames());
    let phase = $derived(getCurrentPhase());
    let spriteFrames = $derived(getSpriteFrames());
    let currentSpriteFrame = $derived(getCurrentSpriteFrameIndex());
    let hasSpriteFrameData = $derived(hasSpriteFrames());
    let settings = $derived(getCanvasSettings());

    let timelineWidth = $state(600);
    let isDraggingPlayhead = $state(false);

    // Are we showing AI-generated frame thumbnails?
    let showFrameThumbs = $derived(
        generatedFrames.length > 0 && (phase === 'preview' || phase === 'animation')
    );

    // Are we showing sprite sheet frame thumbnails?
    let showSpriteFrames = $derived(
        hasSpriteFrameData && !showFrameThumbs
    );

    // Current frame index for highlighting (AI-generated frames)
    let currentFrameIndex = $derived(() => {
        if (generatedFrames.length === 0 || !currentClip) return 0;
        const frameTime = currentClip.duration / generatedFrames.length;
        if (frameTime <= 0) return 0;
        return Math.floor(playbackState.currentTime / frameTime) % generatedFrames.length;
    });

    let playheadPosition = $derived(
        currentClip
            ? (playbackState.currentTime / currentClip.duration) * timelineWidth
            : 0
    );

    let timeMarkers = $derived(() => {
        if (!currentClip) return [];
        const markers: { time: number; label: string; x: number }[] = [];
        const duration = currentClip.duration;

        let interval = 100;
        if (duration > 5000) interval = 500;
        if (duration > 10000) interval = 1000;

        for (let t = 0; t <= duration; t += interval) {
            markers.push({
                time: t,
                label: `${(t / 1000).toFixed(1)}s`,
                x: (t / duration) * timelineWidth
            });
        }
        return markers;
    });

    function handlePlayPause() {
        if (playbackState.isPlaying) {
            pause();
        } else {
            play();
        }
    }

    function handleTimelineClick(event: MouseEvent) {
        if (!currentClip) return;
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
        const x = event.clientX - rect.left;
        const time = (x / timelineWidth) * currentClip.duration;
        setCurrentTime(Math.max(0, Math.min(time, currentClip.duration)));
    }

    function handleCreateClip() {
        createClip('New Animation');
    }

    function handleFrameClick(frameIndex: number) {
        if (!currentClip || generatedFrames.length === 0) return;
        const frameTime = currentClip.duration / generatedFrames.length;
        setCurrentTime(frameIndex * frameTime);
    }

    function handleSpriteFrameClick(index: number) {
        setSpriteFrameIndex(index);
    }

    function formatTime(ms: number): string {
        const seconds = Math.floor(ms / 1000);
        const frames = Math.floor((ms % 1000) / (1000 / (currentClip?.fps || 24)));
        return `${seconds}:${frames.toString().padStart(2, '0')}`;
    }
</script>

<div class="timeline-container">
    <div class="timeline-header">
        <div class="playback-controls">
            <button class="control-btn" onclick={stop} title="Stop">&#9632;</button>
            <button class="control-btn play-btn" onclick={handlePlayPause} title={playbackState.isPlaying ? 'Pause' : 'Play'}>
                {playbackState.isPlaying ? '\u275A\u275A' : '\u25B6'}
            </button>
        </div>

        <div class="time-display">
            {#if showSpriteFrames}
                <span class="current-time">Frame {currentSpriteFrame + 1}</span>
                <span class="separator">/</span>
                <span class="total-time">{spriteFrames.length}</span>
            {:else}
                <span class="current-time">{formatTime(playbackState.currentTime)}</span>
                <span class="separator">/</span>
                <span class="total-time">{formatTime(currentClip?.duration || 0)}</span>
            {/if}
        </div>

        <div class="clip-info">
            {#if showSpriteFrames}
                <span class="clip-name">Sprite Sheet</span>
            {:else if currentClip}
                <span class="clip-name">{currentClip.name}</span>
                <span class="clip-fps">{currentClip.fps} FPS</span>
            {:else}
                <button class="create-clip-btn" onclick={handleCreateClip}>
                    + New Animation
                </button>
            {/if}
        </div>
    </div>

    <!-- AI-generated frame thumbnails -->
    {#if showFrameThumbs}
        <div class="frame-thumbs-strip">
            {#each generatedFrames.sort((a, b) => a.frame_index - b.frame_index) as frame (frame.frame_index)}
                <button
                    class="frame-thumb"
                    class:active={currentFrameIndex() === frame.frame_index}
                    onclick={() => handleFrameClick(frame.frame_index)}
                    title="Frame {frame.frame_index + 1}"
                >
                    <img src={frame.url} alt="Frame {frame.frame_index + 1}" draggable="false" />
                    <span class="frame-num">{frame.frame_index + 1}</span>
                </button>
            {/each}
        </div>

    <!-- Sprite sheet frame thumbnails -->
    {:else if showSpriteFrames}
        <div class="frame-thumbs-strip">
            {#each { length: settings.frameCount } as _, i}
                {#if i < spriteFrames.length}
                    <button
                        class="frame-thumb"
                        class:active={currentSpriteFrame === i}
                        onclick={() => handleSpriteFrameClick(i)}
                        title="Frame {i + 1}"
                    >
                        <img src={spriteFrames[i].dataUrl} alt="Frame {i + 1}" draggable="false" />
                        <span class="frame-num">{i + 1}</span>
                    </button>
                {:else}
                    <div class="frame-thumb empty" title="Empty frame {i + 1}">
                        <span class="frame-num">{i + 1}</span>
                    </div>
                {/if}
            {/each}
        </div>

    {:else if currentClip}
        <div class="timeline-ruler">
            {#each timeMarkers() as marker}
                <div class="time-marker" style="left: {marker.x}px">
                    <span class="marker-label">{marker.label}</span>
                </div>
            {/each}
        </div>

        <div class="timeline-tracks"
             onclick={handleTimelineClick}
             onkeydown={(e) => {
                 if (!currentClip) return;
                 if (e.key === 'ArrowLeft') setCurrentTime(Math.max(0, playbackState.currentTime - 100));
                 if (e.key === 'ArrowRight') setCurrentTime(Math.min(currentClip.duration, playbackState.currentTime + 100));
             }}
             role="slider"
             tabindex="0"
             aria-label="Timeline"
             aria-valuenow={Math.round(playbackState.currentTime)}
             aria-valuemin={0}
             aria-valuemax={currentClip?.duration || 0}>

            <!-- Playhead -->
            <div class="playhead" style="left: {playheadPosition}px">
                <div class="playhead-head"></div>
                <div class="playhead-line"></div>
            </div>

            {#each currentClip.tracks as track}
                <div class="track">
                    <div class="track-header">
                        <span class="track-name">{track.boneName}</span>
                    </div>
                    <div class="track-keyframes">
                        {#each track.keyframes as keyframe}
                            <div
                                class="keyframe"
                                style="left: {(keyframe.time / currentClip.duration) * timelineWidth}px"
                                title="Time: {formatTime(keyframe.time)}"
                            >
                                &#9670;
                            </div>
                        {/each}
                    </div>
                </div>
            {/each}

            {#if currentClip.tracks.length === 0}
                <div class="empty-tracks">
                    <p>No animation tracks</p>
                    <p class="hint">Add bones and create keyframes to animate</p>
                </div>
            {/if}
        </div>
    {:else}
        <div class="no-clip">
            <p>No animation clip selected</p>
            <button class="create-clip-btn" onclick={handleCreateClip}>
                Create New Animation
            </button>
        </div>
    {/if}
</div>

<style>
    .timeline-container {
        background: #1e293b;
        border-top: 1px solid #334155;
        display: flex;
        flex-direction: column;
        height: 200px;
    }

    .timeline-header {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 8px 12px;
        border-bottom: 1px solid #334155;
        background: #0f172a;
    }

    .playback-controls {
        display: flex;
        gap: 4px;
    }

    .control-btn {
        background: #334155;
        border: 1px solid #475569;
        color: #e2e8f0;
        width: 32px;
        height: 32px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s;
    }
    .control-btn:hover {
        background: #475569;
        border-color: #3b82f6;
    }
    .play-btn {
        background: #2563eb;
        border-color: #3b82f6;
    }
    .play-btn:hover {
        background: #1d4ed8;
    }

    .time-display {
        font-family: monospace;
        font-size: 13px;
        color: #94a3b8;
    }
    .current-time { color: #fff; }
    .separator { margin: 0 4px; }

    .clip-info {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 12px;
    }
    .clip-name {
        font-size: 12px;
        color: #e2e8f0;
    }
    .clip-fps {
        font-size: 11px;
        color: #64748b;
    }

    .create-clip-btn {
        background: #2563eb;
        border: none;
        color: white;
        padding: 6px 12px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
    }
    .create-clip-btn:hover {
        background: #1d4ed8;
    }

    /* Frame thumbnails strip */
    .frame-thumbs-strip {
        flex: 1;
        display: flex;
        gap: 4px;
        padding: 8px 12px;
        overflow-x: auto;
        align-items: center;
    }

    .frame-thumb {
        position: relative;
        flex-shrink: 0;
        width: 64px;
        height: 64px;
        background: #0f172a;
        border: 2px solid #334155;
        border-radius: 6px;
        overflow: hidden;
        cursor: pointer;
        padding: 0;
        transition: all 0.15s;
    }

    .frame-thumb:hover {
        border-color: #8b5cf6;
        transform: scale(1.05);
    }

    .frame-thumb.active {
        border-color: #3b82f6;
        box-shadow: 0 0 8px rgba(59, 130, 246, 0.5);
    }

    .frame-thumb img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        image-rendering: pixelated;
        display: block;
    }

    .frame-thumb.empty {
        background: #1e293b;
        border: 2px dashed #334155;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: default;
    }

    .frame-thumb.empty:hover {
        border-color: #334155;
        transform: none;
    }

    .frame-num {
        position: absolute;
        bottom: 2px;
        right: 2px;
        font-size: 9px;
        color: #94a3b8;
        background: rgba(0, 0, 0, 0.7);
        padding: 0 3px;
        border-radius: 2px;
    }

    /* Timeline ruler & tracks (bone keyframe mode) */
    .timeline-ruler {
        position: relative;
        height: 24px;
        background: #0f172a;
        border-bottom: 1px solid #334155;
    }

    .time-marker {
        position: absolute;
        top: 0;
        height: 100%;
        border-left: 1px solid #334155;
    }
    .marker-label {
        position: absolute;
        top: 4px;
        left: 4px;
        font-size: 10px;
        color: #64748b;
    }

    .timeline-tracks {
        flex: 1;
        position: relative;
        overflow-y: auto;
        cursor: pointer;
    }

    .playhead {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 2px;
        z-index: 100;
        pointer-events: none;
    }
    .playhead-head {
        width: 12px;
        height: 12px;
        background: #f87171;
        transform: translateX(-5px) rotate(45deg);
        margin-top: -6px;
    }
    .playhead-line {
        width: 2px;
        height: 100%;
        background: #f87171;
        margin-left: 0px;
    }

    .track {
        display: flex;
        border-bottom: 1px solid #334155;
        height: 32px;
    }

    .track-header {
        width: 120px;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        padding: 0 8px;
        background: #0f172a;
        border-right: 1px solid #334155;
    }
    .track-name {
        font-size: 11px;
        color: #94a3b8;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .track-keyframes {
        flex: 1;
        position: relative;
        background: #1e293b;
    }

    .keyframe {
        position: absolute;
        top: 50%;
        transform: translate(-50%, -50%);
        font-size: 12px;
        color: #fbbf24;
        cursor: pointer;
        transition: all 0.1s;
    }
    .keyframe:hover {
        color: #fff;
        transform: translate(-50%, -50%) scale(1.3);
    }

    .empty-tracks, .no-clip {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        color: #64748b;
        gap: 8px;
    }
    .empty-tracks p, .no-clip p {
        margin: 0;
    }
    .hint {
        font-size: 11px;
        color: #475569;
    }
</style>
