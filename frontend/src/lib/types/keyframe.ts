// Keyframe and Animation Types

/**
 * 缓动类型
 */
export type EasingType = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'bezier';

/**
 * 关键帧定义
 * 存储骨骼在特定时间点的变换状态
 */
export type Keyframe = {
    id: string;
    time: number;           // 帧时间（毫秒）
    boneId: string;         // 目标骨骼
    rotation: number;       // 旋转角度
    x: number;              // X 偏移
    y: number;              // Y 偏移
    scaleX: number;         // X 缩放
    scaleY: number;         // Y 缩放
    easing: EasingType;     // 缓动类型
};

/**
 * 动画轨道 - 对应一个骨骼的所有关键帧
 */
export type AnimationTrack = {
    boneId: string;
    boneName: string;
    keyframes: Keyframe[];
    expanded: boolean;      // UI 状态：是否展开
};

/**
 * 动画片段
 */
export type AnimationClip = {
    id: string;
    name: string;
    duration: number;       // 总时长（毫秒）
    fps: number;            // 帧率
    tracks: AnimationTrack[];
    loop: boolean;
};

/**
 * 播放状态
 */
export type PlaybackState = {
    isPlaying: boolean;
    currentTime: number;    // 当前时间（毫秒）
    playbackRate: number;   // 播放速率
};
