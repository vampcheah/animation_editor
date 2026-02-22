// Export utilities for animation editor

import type { Layer, Asset } from '$lib/types/layer.js';
import type { Bone } from '$lib/types/bone.js';
import type { AnimationClip } from '$lib/types/keyframe.js';

/**
 * 导出画布为 PNG
 */
export async function exportCanvasToPng(
    layers: Layer[],
    assets: Asset[],
    width: number,
    height: number,
    filename: string = 'animation.png'
): Promise<void> {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);

    for (const layer of sortedLayers) {
        if (!layer.visible || !layer.assetId) continue;
        const asset = assets.find(a => a.id === layer.assetId);
        if (!asset) continue;

        const img = new Image();
        img.src = asset.url;

        await new Promise((resolve) => {
            if (img.complete && img.naturalWidth > 0) {
                resolve(null);
            } else {
                img.onload = () => resolve(null);
                img.onerror = () => resolve(null);
            }
        });

        ctx.save();
        ctx.translate(layer.x, layer.y);
        ctx.rotate((layer.rotation * Math.PI) / 180);
        ctx.scale(layer.scale, layer.scale);
        ctx.globalAlpha = layer.opacity;
        ctx.drawImage(img, 0, 0);
        ctx.restore();
    }

    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    link.click();
}

/**
 * 导出动画数据为 JSON
 */
export function exportAnimationToJson(
    armature: { bones: Bone[] },
    clips: AnimationClip[],
    filename: string = 'animation.json'
): void {
    const data = {
        version: '1.0',
        armature,
        clips
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.download = filename;
    link.href = URL.createObjectURL(blob);
    link.click();
    URL.revokeObjectURL(link.href);
}

/**
 * 导入动画数据
 */
export function importAnimationFromJson(
    file: File
): Promise<{ bones: Bone[]; clips: AnimationClip[] }> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target?.result as string);
                resolve({
                    bones: data.armature?.bones || [],
                    clips: data.clips || []
                });
            } catch (err) {
                reject(new Error('Invalid animation file'));
            }
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsText(file);
    });
}
