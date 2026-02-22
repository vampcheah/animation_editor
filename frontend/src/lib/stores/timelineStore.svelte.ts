// Timeline Store - Animation timeline and keyframe management
import type { Keyframe, AnimationClip, AnimationTrack, PlaybackState, EasingType } from '$lib/types/keyframe.js';
import { easingFunctions, lerp } from '$lib/utils/math.js';

// ============ State ============

let currentClip = $state<AnimationClip | null>(null);
let clips = $state<AnimationClip[]>([]);
let playbackState = $state<PlaybackState>({
    isPlaying: false,
    currentTime: 0,
    playbackRate: 1
});
let selectedKeyframeIds = $state<Set<string>>(new Set());

// Animation frame request ID
let animationFrameId: number | null = null;
let lastFrameTime: number = 0;

// ============ Getters ============

export function getCurrentClip(): AnimationClip | null {
    return currentClip;
}

export function getClips(): AnimationClip[] {
    return clips;
}

export function getPlaybackState(): PlaybackState {
    return playbackState;
}

export function getSelectedKeyframeIds(): Set<string> {
    return selectedKeyframeIds;
}

export function isPlaying(): boolean {
    return playbackState.isPlaying;
}

export function getCurrentTime(): number {
    return playbackState.currentTime;
}

// ============ Clip Actions ============

export function createClip(name: string = 'New Animation'): AnimationClip {
    const newClip: AnimationClip = {
        id: crypto.randomUUID(),
        name,
        duration: 1000, // 1 second default
        fps: 24,
        tracks: [],
        loop: true
    };
    clips = [...clips, newClip];
    currentClip = newClip;
    return newClip;
}

export function selectClip(clipId: string): void {
    const clip = clips.find(c => c.id === clipId);
    if (clip) {
        currentClip = clip;
        playbackState = { ...playbackState, currentTime: 0 };
    }
}

export function updateClip(clipId: string, props: Partial<AnimationClip>): void {
    clips = clips.map(c => c.id === clipId ? { ...c, ...props } : c);
    if (currentClip?.id === clipId) {
        currentClip = { ...currentClip, ...props };
    }
}

export function removeClip(clipId: string): void {
    clips = clips.filter(c => c.id !== clipId);
    if (currentClip?.id === clipId) {
        currentClip = clips[0] || null;
    }
}

// ============ Track Actions ============

export function addTrack(boneId: string, boneName: string): AnimationTrack | null {
    if (!currentClip) return null;
    
    // Check if track already exists
    if (currentClip.tracks.some(t => t.boneId === boneId)) {
        return null;
    }
    
    const newTrack: AnimationTrack = {
        boneId,
        boneName,
        keyframes: [],
        expanded: true
    };
    
    currentClip = {
        ...currentClip,
        tracks: [...currentClip.tracks, newTrack]
    };
    
    updateClip(currentClip.id, { tracks: currentClip.tracks });
    return newTrack;
}

export function removeTrack(boneId: string): void {
    if (!currentClip) return;
    
    currentClip = {
        ...currentClip,
        tracks: currentClip.tracks.filter(t => t.boneId !== boneId)
    };
    
    updateClip(currentClip.id, { tracks: currentClip.tracks });
}

// ============ Keyframe Actions ============

export function addKeyframe(
    boneId: string,
    time: number,
    rotation: number,
    x: number,
    y: number,
    scaleX: number = 1,
    scaleY: number = 1,
    easing: EasingType = 'linear'
): Keyframe | null {
    if (!currentClip) return null;
    
    const trackIndex = currentClip.tracks.findIndex(t => t.boneId === boneId);
    if (trackIndex === -1) return null;
    
    const newKeyframe: Keyframe = {
        id: crypto.randomUUID(),
        time,
        boneId,
        rotation,
        x,
        y,
        scaleX,
        scaleY,
        easing
    };
    
    const track = currentClip.tracks[trackIndex];
    const keyframes = [...track.keyframes, newKeyframe].sort((a, b) => a.time - b.time);
    
    currentClip = {
        ...currentClip,
        tracks: currentClip.tracks.map((t, i) =>
            i === trackIndex ? { ...t, keyframes } : t
        )
    };
    
    updateClip(currentClip.id, { tracks: currentClip.tracks });
    return newKeyframe;
}

export function updateKeyframe(keyframeId: string, props: Partial<Keyframe>): void {
    if (!currentClip) return;
    
    currentClip = {
        ...currentClip,
        tracks: currentClip.tracks.map(track => ({
            ...track,
            keyframes: track.keyframes.map(kf =>
                kf.id === keyframeId ? { ...kf, ...props } : kf
            ).sort((a, b) => a.time - b.time)
        }))
    };
    
    updateClip(currentClip.id, { tracks: currentClip.tracks });
}

export function removeKeyframe(keyframeId: string): void {
    if (!currentClip) return;
    
    currentClip = {
        ...currentClip,
        tracks: currentClip.tracks.map(track => ({
            ...track,
            keyframes: track.keyframes.filter(kf => kf.id !== keyframeId)
        }))
    };
    
    selectedKeyframeIds = new Set([...selectedKeyframeIds].filter(id => id !== keyframeId));
    updateClip(currentClip.id, { tracks: currentClip.tracks });
}

export function selectKeyframe(keyframeId: string, addToSelection: boolean = false): void {
    if (addToSelection) {
        selectedKeyframeIds = new Set([...selectedKeyframeIds, keyframeId]);
    } else {
        selectedKeyframeIds = new Set([keyframeId]);
    }
}

export function clearKeyframeSelection(): void {
    selectedKeyframeIds = new Set();
}

// ============ Interpolation ============

/**
 * 获取指定时间点的骨骼变换值
 */
export function getInterpolatedTransform(
    boneId: string,
    time: number
): { rotation: number; x: number; y: number; scaleX: number; scaleY: number } | null {
    if (!currentClip) return null;
    
    const track = currentClip.tracks.find(t => t.boneId === boneId);
    if (!track || track.keyframes.length === 0) return null;
    
    const keyframes = track.keyframes;
    
    // 找到时间点前后的关键帧
    let prevKf: Keyframe | null = null;
    let nextKf: Keyframe | null = null;
    
    for (let i = 0; i < keyframes.length; i++) {
        if (keyframes[i].time <= time) {
            prevKf = keyframes[i];
        }
        if (keyframes[i].time >= time && !nextKf) {
            nextKf = keyframes[i];
        }
    }
    
    // 只有一个关键帧或时间在第一帧之前
    if (!prevKf) {
        return nextKf ? {
            rotation: nextKf.rotation,
            x: nextKf.x,
            y: nextKf.y,
            scaleX: nextKf.scaleX,
            scaleY: nextKf.scaleY
        } : null;
    }
    
    // 时间在最后一帧之后
    if (!nextKf || prevKf === nextKf) {
        return {
            rotation: prevKf.rotation,
            x: prevKf.x,
            y: prevKf.y,
            scaleX: prevKf.scaleX,
            scaleY: prevKf.scaleY
        };
    }
    
    // 插值计算
    const duration = nextKf.time - prevKf.time;
    const elapsed = time - prevKf.time;
    const t = duration > 0 ? elapsed / duration : 0;
    
    // 应用缓动
    const easingFn = easingFunctions[prevKf.easing] || easingFunctions.linear;
    const easedT = easingFn(t);
    
    return {
        rotation: lerp(prevKf.rotation, nextKf.rotation, easedT),
        x: lerp(prevKf.x, nextKf.x, easedT),
        y: lerp(prevKf.y, nextKf.y, easedT),
        scaleX: lerp(prevKf.scaleX, nextKf.scaleX, easedT),
        scaleY: lerp(prevKf.scaleY, nextKf.scaleY, easedT)
    };
}

// ============ Playback Controls ============

export function play(): void {
    if (playbackState.isPlaying) return;
    
    playbackState = { ...playbackState, isPlaying: true };
    lastFrameTime = performance.now();
    animationFrameId = requestAnimationFrame(animationLoop);
}

export function pause(): void {
    playbackState = { ...playbackState, isPlaying: false };
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
}

export function stop(): void {
    pause();
    playbackState = { ...playbackState, currentTime: 0 };
}

export function setCurrentTime(time: number): void {
    if (!currentClip) return;
    playbackState = {
        ...playbackState,
        currentTime: Math.max(0, Math.min(time, currentClip.duration))
    };
}

export function setPlaybackRate(rate: number): void {
    playbackState = { ...playbackState, playbackRate: rate };
}

function animationLoop(timestamp: number): void {
    if (!playbackState.isPlaying || !currentClip) return;
    
    const deltaTime = timestamp - lastFrameTime;
    lastFrameTime = timestamp;
    
    let newTime = playbackState.currentTime + deltaTime * playbackState.playbackRate;
    
    if (newTime >= currentClip.duration) {
        if (currentClip.loop) {
            newTime = newTime % currentClip.duration;
        } else {
            newTime = currentClip.duration;
            pause();
        }
    }
    
    playbackState = { ...playbackState, currentTime: newTime };
    
    if (playbackState.isPlaying) {
        animationFrameId = requestAnimationFrame(animationLoop);
    }
}

// ============ Cleanup ============

export function cleanup(): void {
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
}
