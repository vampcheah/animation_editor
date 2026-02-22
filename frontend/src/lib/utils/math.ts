// Math utilities for animation editor

/**
 * 将角度转换为弧度
 */
export function degToRad(degrees: number): number {
    return degrees * (Math.PI / 180);
}

/**
 * 将弧度转换为角度
 */
export function radToDeg(radians: number): number {
    return radians * (180 / Math.PI);
}

/**
 * 线性插值
 */
export function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

/**
 * 限制值在指定范围内
 */
export function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

/**
 * 缓动函数
 */
export const easingFunctions = {
    linear: (t: number) => t,
    easeIn: (t: number) => t * t,
    easeOut: (t: number) => t * (2 - t),
    easeInOut: (t: number) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
    bezier: (t: number, p1: number = 0.25, p2: number = 0.1, p3: number = 0.25, p4: number = 1) => {
        // Simplified cubic bezier
        const cx = 3 * p1;
        const bx = 3 * (p3 - p1) - cx;
        const ax = 1 - cx - bx;
        return ((ax * t + bx) * t + cx) * t;
    }
};

/**
 * 计算两点之间的距离
 */
export function distance(x1: number, y1: number, x2: number, y2: number): number {
    return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

/**
 * 计算两点之间的角度（度）
 */
export function angleBetween(x1: number, y1: number, x2: number, y2: number): number {
    return radToDeg(Math.atan2(y2 - y1, x2 - x1));
}

/**
 * 2D 变换矩阵
 */
export function createTransformMatrix(
    x: number,
    y: number,
    rotation: number,
    scaleX: number,
    scaleY: number
): { a: number; b: number; c: number; d: number; tx: number; ty: number } {
    const rad = degToRad(rotation);
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    
    return {
        a: cos * scaleX,
        b: sin * scaleX,
        c: -sin * scaleY,
        d: cos * scaleY,
        tx: x,
        ty: y
    };
}

/**
 * 应用变换矩阵到点
 */
export function applyTransform(
    px: number,
    py: number,
    matrix: { a: number; b: number; c: number; d: number; tx: number; ty: number }
): { x: number; y: number } {
    return {
        x: matrix.a * px + matrix.c * py + matrix.tx,
        y: matrix.b * px + matrix.d * py + matrix.ty
    };
}
