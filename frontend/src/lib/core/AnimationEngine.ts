// Animation Engine - Playback and interpolation
import type { AnimationClip } from '$lib/types/keyframe.js';
import type { Bone, BoneTransform } from '$lib/types/bone.js';
import { easingFunctions, lerp } from '$lib/utils/math.js';
import { BoneSystem } from './BoneSystem';

export type AnimationCallback = (time: number, transforms: Map<string, BoneTransform>) => void;

/**
 * 动画引擎类
 * 处理动画播放、关键帧插值和回调
 */
export class AnimationEngine {
    private boneSystem: BoneSystem;
    private currentClip: AnimationClip | null = null;
    private isPlaying: boolean = false;
    private currentTime: number = 0;
    private playbackRate: number = 1;
    private animationFrameId: number | null = null;
    private lastFrameTime: number = 0;
    private onUpdateCallbacks: AnimationCallback[] = [];

    constructor(boneSystem: BoneSystem) {
        this.boneSystem = boneSystem;
    }

    /**
     * 设置当前动画片段
     */
    setClip(clip: AnimationClip | null): void {
        this.currentClip = clip;
        this.currentTime = 0;
    }

    /**
     * 播放动画
     */
    play(): void {
        if (this.isPlaying || !this.currentClip) return;
        
        this.isPlaying = true;
        this.lastFrameTime = performance.now();
        this.animationFrameId = requestAnimationFrame(this.update.bind(this));
    }

    /**
     * 暂停动画
     */
    pause(): void {
        this.isPlaying = false;
        if (this.animationFrameId !== null) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }

    /**
     * 停止动画并重置时间
     */
    stop(): void {
        this.pause();
        this.currentTime = 0;
        this.notifyUpdate();
    }

    /**
     * 跳转到指定时间
     */
    seek(time: number): void {
        if (!this.currentClip) return;
        this.currentTime = Math.max(0, Math.min(time, this.currentClip.duration));
        this.notifyUpdate();
    }

    /**
     * 设置播放速率
     */
    setPlaybackRate(rate: number): void {
        this.playbackRate = rate;
    }

    /**
     * 获取当前时间
     */
    getCurrentTime(): number {
        return this.currentTime;
    }

    /**
     * 获取是否正在播放
     */
    getIsPlaying(): boolean {
        return this.isPlaying;
    }

    /**
     * 注册更新回调
     */
    onUpdate(callback: AnimationCallback): () => void {
        this.onUpdateCallbacks.push(callback);
        return () => {
            const index = this.onUpdateCallbacks.indexOf(callback);
            if (index > -1) {
                this.onUpdateCallbacks.splice(index, 1);
            }
        };
    }

    /**
     * 动画循环
     */
    private update(timestamp: number): void {
        if (!this.isPlaying || !this.currentClip) return;

        const deltaTime = timestamp - this.lastFrameTime;
        this.lastFrameTime = timestamp;

        // 更新时间
        this.currentTime += deltaTime * this.playbackRate;

        // 处理循环或结束
        if (this.currentTime >= this.currentClip.duration) {
            if (this.currentClip.loop) {
                this.currentTime = this.currentTime % this.currentClip.duration;
            } else {
                this.currentTime = this.currentClip.duration;
                this.pause();
            }
        }

        // 通知更新
        this.notifyUpdate();

        // 继续循环
        if (this.isPlaying) {
            this.animationFrameId = requestAnimationFrame(this.update.bind(this));
        }
    }

    /**
     * 应用动画并通知回调
     */
    private notifyUpdate(): void {
        if (!this.currentClip) return;

        // 应用关键帧插值到骨骼
        this.applyAnimation(this.currentTime);

        // 获取世界变换
        const transforms = this.boneSystem.calculateWorldTransforms();

        // 通知所有回调
        for (const callback of this.onUpdateCallbacks) {
            callback(this.currentTime, transforms);
        }
    }

    /**
     * 应用动画到骨骼
     */
    private applyAnimation(time: number): void {
        if (!this.currentClip) return;

        for (const track of this.currentClip.tracks) {
            if (track.keyframes.length === 0) continue;

            const interpolated = this.interpolateTrack(track.keyframes, time);
            if (!interpolated) continue;

            // 获取骨骼并应用变换
            const bone = this.boneSystem.getBone(track.boneId);
            if (bone) {
                bone.rotation = interpolated.rotation;
                bone.x = interpolated.x;
                bone.y = interpolated.y;
                bone.scaleX = interpolated.scaleX;
                bone.scaleY = interpolated.scaleY;
            }
        }

        this.boneSystem.invalidate();
    }

    /**
     * 对轨道进行关键帧插值
     */
    private interpolateTrack(
        keyframes: { 
            time: number; 
            rotation: number; 
            x: number; 
            y: number; 
            scaleX: number; 
            scaleY: number;
            easing: string;
        }[],
        time: number
    ): { rotation: number; x: number; y: number; scaleX: number; scaleY: number } | null {
        if (keyframes.length === 0) return null;

        // 找到前后关键帧
        let prevKf = keyframes[0];
        let nextKf = keyframes[keyframes.length - 1];

        for (let i = 0; i < keyframes.length; i++) {
            if (keyframes[i].time <= time) {
                prevKf = keyframes[i];
            }
            if (keyframes[i].time >= time && (i === 0 || keyframes[i - 1]?.time < time)) {
                nextKf = keyframes[i];
                break;
            }
        }

        // 完全匹配或只有一帧
        if (prevKf === nextKf || prevKf.time === nextKf.time) {
            return {
                rotation: prevKf.rotation,
                x: prevKf.x,
                y: prevKf.y,
                scaleX: prevKf.scaleX,
                scaleY: prevKf.scaleY
            };
        }

        // 计算插值 t
        const duration = nextKf.time - prevKf.time;
        const elapsed = time - prevKf.time;
        const t = duration > 0 ? elapsed / duration : 0;

        // 应用缓动
        const easingFn = easingFunctions[prevKf.easing as keyof typeof easingFunctions] || easingFunctions.linear;
        const easedT = easingFn(t);

        return {
            rotation: lerp(prevKf.rotation, nextKf.rotation, easedT),
            x: lerp(prevKf.x, nextKf.x, easedT),
            y: lerp(prevKf.y, nextKf.y, easedT),
            scaleX: lerp(prevKf.scaleX, nextKf.scaleX, easedT),
            scaleY: lerp(prevKf.scaleY, nextKf.scaleY, easedT)
        };
    }

    /**
     * 销毁
     */
    destroy(): void {
        this.pause();
        this.onUpdateCallbacks = [];
    }
}
