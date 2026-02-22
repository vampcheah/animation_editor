// Bone System - Forward and Inverse Kinematics calculations
import type { Bone, BoneTransform } from '$lib/types/bone.js';
import { degToRad, radToDeg, distance, angleBetween } from '$lib/utils/math.js';

/**
 * 骨骼系统类
 * 处理骨骼的正向动力学(FK)和逆向动力学(IK)计算
 */
export class BoneSystem {
    private bones: Bone[] = [];
    private transformCache: Map<string, BoneTransform> = new Map();
    private dirty: boolean = true;

    /**
     * 更新骨骼数据
     */
    setBones(bones: Bone[]): void {
        this.bones = bones;
        this.dirty = true;
    }

    /**
     * 标记变换缓存为脏
     */
    invalidate(): void {
        this.dirty = true;
    }

    /**
     * 获取骨骼通过 ID
     */
    getBone(id: string): Bone | undefined {
        return this.bones.find(b => b.id === id);
    }

    /**
     * 获取根骨骼列表
     */
    getRootBones(): Bone[] {
        return this.bones.filter(b => b.parentId === null);
    }

    /**
     * 获取子骨骼
     */
    getChildren(parentId: string): Bone[] {
        return this.bones.filter(b => b.parentId === parentId);
    }

    /**
     * 获取从根节点到指定骨骼的路径
     */
    getBoneChain(boneId: string): Bone[] {
        const chain: Bone[] = [];
        let current = this.getBone(boneId);
        
        while (current) {
            chain.unshift(current);
            current = current.parentId ? this.getBone(current.parentId) : undefined;
        }
        
        return chain;
    }

    /**
     * 计算所有骨骼的世界变换 (Forward Kinematics)
     */
    calculateWorldTransforms(): Map<string, BoneTransform> {
        if (!this.dirty && this.transformCache.size === this.bones.length) {
            return this.transformCache;
        }

        this.transformCache.clear();

        // 从根节点开始递归计算
        const rootBones = this.getRootBones();
        for (const root of rootBones) {
            this.calculateBoneTransform(root, null);
        }

        this.dirty = false;
        return this.transformCache;
    }

    /**
     * 递归计算单个骨骼的世界变换
     */
    private calculateBoneTransform(bone: Bone, parentTransform: BoneTransform | null): void {
        let worldX: number;
        let worldY: number;
        let worldRotation: number;
        let worldScaleX: number;
        let worldScaleY: number;

        if (parentTransform) {
            // 应用父变换
            const rad = degToRad(parentTransform.worldRotation);
            const cos = Math.cos(rad);
            const sin = Math.sin(rad);
            
            const tx = bone.x * parentTransform.worldScaleX;
            const ty = bone.y * parentTransform.worldScaleY;
            
            worldX = parentTransform.worldX + (cos * tx - sin * ty);
            worldY = parentTransform.worldY + (sin * tx + cos * ty);
            worldRotation = parentTransform.worldRotation + bone.rotation;
            worldScaleX = parentTransform.worldScaleX * bone.scaleX;
            worldScaleY = parentTransform.worldScaleY * bone.scaleY;
        } else {
            // 根骨骼
            worldX = bone.x;
            worldY = bone.y;
            worldRotation = bone.rotation;
            worldScaleX = bone.scaleX;
            worldScaleY = bone.scaleY;
        }

        const transform: BoneTransform = {
            worldX,
            worldY,
            worldRotation,
            worldScaleX,
            worldScaleY
        };

        this.transformCache.set(bone.id, transform);

        // 递归处理子骨骼
        const children = this.getChildren(bone.id);
        for (const child of children) {
            this.calculateBoneTransform(child, transform);
        }
    }

    /**
     * 获取单个骨骼的世界变换
     */
    getWorldTransform(boneId: string): BoneTransform | null {
        this.calculateWorldTransforms();
        return this.transformCache.get(boneId) ?? null;
    }

    /**
     * 获取骨骼末端的世界位置
     */
    getBoneEndPosition(boneId: string): { x: number; y: number } | null {
        const bone = this.getBone(boneId);
        const transform = this.getWorldTransform(boneId);
        
        if (!bone || !transform) return null;

        const rad = degToRad(transform.worldRotation);
        return {
            x: transform.worldX + Math.cos(rad) * bone.length * transform.worldScaleX,
            y: transform.worldY + Math.sin(rad) * bone.length * transform.worldScaleY
        };
    }

    /**
     * 简单两骨骼 IK 求解器
     * 用于让骨骼链的末端到达目标位置
     */
    solveIK(
        endBoneId: string,
        targetX: number,
        targetY: number,
        iterations: number = 10
    ): Map<string, number> | null {
        const rotations = new Map<string, number>();
        const chain = this.getBoneChain(endBoneId);
        
        if (chain.length < 2) return null;

        // CCD (Cyclic Coordinate Descent) IK
        for (let iter = 0; iter < iterations; iter++) {
            // 从末端向根节点迭代
            for (let i = chain.length - 2; i >= 0; i--) {
                const bone = chain[i];
                const transform = this.getWorldTransform(bone.id);
                const endPos = this.getBoneEndPosition(endBoneId);
                
                if (!transform || !endPos) continue;

                // 计算当前末端到目标的角度差
                const toEnd = angleBetween(transform.worldX, transform.worldY, endPos.x, endPos.y);
                const toTarget = angleBetween(transform.worldX, transform.worldY, targetX, targetY);
                
                let deltaRotation = toTarget - toEnd;
                
                // 归一化角度到 -180 到 180
                while (deltaRotation > 180) deltaRotation -= 360;
                while (deltaRotation < -180) deltaRotation += 360;
                
                // 应用旋转
                const newRotation = bone.rotation + deltaRotation;
                rotations.set(bone.id, newRotation);
                
                // 临时更新以便下一次迭代
                bone.rotation = newRotation;
                this.invalidate();
            }

            // 检查是否足够接近目标
            const endPos = this.getBoneEndPosition(endBoneId);
            if (endPos && distance(endPos.x, endPos.y, targetX, targetY) < 1) {
                break;
            }
        }

        return rotations;
    }

    /**
     * 查找离点击位置最近的骨骼
     */
    findBoneAtPosition(x: number, y: number, threshold: number = 10): string | null {
        this.calculateWorldTransforms();
        
        let closestBone: string | null = null;
        let closestDistance = threshold;

        for (const bone of this.bones) {
            const transform = this.transformCache.get(bone.id);
            if (!transform) continue;

            // 检查起点
            const startDist = distance(x, y, transform.worldX, transform.worldY);
            if (startDist < closestDistance) {
                closestDistance = startDist;
                closestBone = bone.id;
            }

            // 检查末端
            const endPos = this.getBoneEndPosition(bone.id);
            if (endPos) {
                const endDist = distance(x, y, endPos.x, endPos.y);
                if (endDist < closestDistance) {
                    closestDistance = endDist;
                    closestBone = bone.id;
                }
            }

            // 检查骨骼线段上的点
            const lineDist = this.pointToLineDistance(
                x, y,
                transform.worldX, transform.worldY,
                endPos?.x ?? transform.worldX,
                endPos?.y ?? transform.worldY
            );
            if (lineDist < closestDistance) {
                closestDistance = lineDist;
                closestBone = bone.id;
            }
        }

        return closestBone;
    }

    /**
     * 点到线段的距离
     */
    private pointToLineDistance(
        px: number, py: number,
        x1: number, y1: number,
        x2: number, y2: number
    ): number {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lengthSquared = dx * dx + dy * dy;
        
        if (lengthSquared === 0) {
            return distance(px, py, x1, y1);
        }

        let t = ((px - x1) * dx + (py - y1) * dy) / lengthSquared;
        t = Math.max(0, Math.min(1, t));

        const nearestX = x1 + t * dx;
        const nearestY = y1 + t * dy;

        return distance(px, py, nearestX, nearestY);
    }
}
