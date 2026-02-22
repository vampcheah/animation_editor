// Bone Store - Bone/Armature management for skeletal animation
import type { Bone, BoneTransform, BoneEditMode } from '$lib/types/bone.js';
import { degToRad } from '$lib/utils/math.js';

// ============ State ============

let bones = $state<Bone[]>([]);
let selectedBoneId = $state<string | null>(null);
let editMode = $state<BoneEditMode>('select');
let showBones = $state<boolean>(true);

// ============ Getters ============

export function getBones(): Bone[] {
    return bones;
}

export function getSelectedBoneId(): string | null {
    return selectedBoneId;
}

export function getSelectedBone(): Bone | undefined {
    return bones.find(b => b.id === selectedBoneId);
}

export function getBoneEditMode(): BoneEditMode {
    return editMode;
}

export function getShowBones(): boolean {
    return showBones;
}

export function getRootBones(): Bone[] {
    return bones.filter(b => b.parentId === null);
}

export function getChildBones(parentId: string): Bone[] {
    return bones.filter(b => b.parentId === parentId);
}

// ============ Bone Actions ============

/**
 * 创建新骨骼
 */
export function createBone(parentId: string | null = null, x: number = 0, y: number = 0): Bone {
    const parentBone = parentId ? bones.find(b => b.id === parentId) : null;
    
    const newBone: Bone = {
        id: crypto.randomUUID(),
        name: `Bone ${bones.length + 1}`,
        parentId,
        length: 50,
        rotation: 0,
        x: parentBone ? 0 : x,
        y: parentBone ? 0 : y,
        scaleX: 1,
        scaleY: 1,
        color: getRandomBoneColor()
    };
    
    bones = [...bones, newBone];
    selectedBoneId = newBone.id;
    return newBone;
}

/**
 * 删除骨骼及其所有子骨骼
 */
export function removeBone(id: string): void {
    const toRemove = new Set<string>([id]);
    
    // 递归获取所有子骨骼
    function collectChildren(parentId: string) {
        bones.forEach(b => {
            if (b.parentId === parentId) {
                toRemove.add(b.id);
                collectChildren(b.id);
            }
        });
    }
    collectChildren(id);
    
    bones = bones.filter(b => !toRemove.has(b.id));
    
    if (selectedBoneId && toRemove.has(selectedBoneId)) {
        selectedBoneId = null;
    }
}

export function selectBone(id: string | null): void {
    selectedBoneId = id;
}

export function updateBone(id: string, props: Partial<Bone>): void {
    bones = bones.map(b => b.id === id ? { ...b, ...props } : b);
}

export function setEditMode(mode: BoneEditMode): void {
    editMode = mode;
}

export function setShowBones(show: boolean): void {
    showBones = show;
}

export function renameBone(id: string, name: string): void {
    updateBone(id, { name });
}

export function reparentBone(id: string, newParentId: string | null): void {
    // 防止循环引用
    if (newParentId) {
        let current: string | null = newParentId;
        while (current) {
            if (current === id) return; // 不能设置自己的子骨骼为父
            const parent = bones.find(b => b.id === current);
            current = parent?.parentId ?? null;
        }
    }
    updateBone(id, { parentId: newParentId });
}

// ============ Transform Calculations ============

/**
 * 计算骨骼的世界变换
 */
export function getBoneWorldTransform(boneId: string): BoneTransform | null {
    const bone = bones.find(b => b.id === boneId);
    if (!bone) return null;
    
    // 构建从根到该骨骼的路径
    const chain: Bone[] = [];
    let current: Bone | undefined = bone;
    while (current) {
        chain.unshift(current);
        current = current.parentId ? bones.find(b => b.id === current!.parentId) : undefined;
    }
    
    // 累积变换
    let worldX = 0;
    let worldY = 0;
    let worldRotation = 0;
    let worldScaleX = 1;
    let worldScaleY = 1;
    
    for (const b of chain) {
        const rad = degToRad(worldRotation);
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        
        // 应用父变换
        const tx = b.x * worldScaleX;
        const ty = b.y * worldScaleY;
        worldX += cos * tx - sin * ty;
        worldY += sin * tx + cos * ty;
        
        worldRotation += b.rotation;
        worldScaleX *= b.scaleX;
        worldScaleY *= b.scaleY;
    }
    
    return { worldX, worldY, worldRotation, worldScaleX, worldScaleY };
}

/**
 * 获取骨骼末端的世界位置
 */
export function getBoneEndPosition(boneId: string): { x: number; y: number } | null {
    const bone = bones.find(b => b.id === boneId);
    const transform = getBoneWorldTransform(boneId);
    if (!bone || !transform) return null;
    
    const rad = degToRad(transform.worldRotation);
    return {
        x: transform.worldX + Math.cos(rad) * bone.length * transform.worldScaleX,
        y: transform.worldY + Math.sin(rad) * bone.length * transform.worldScaleY
    };
}

// ============ Helpers ============

function getRandomBoneColor(): string {
    const colors = [
        '#f87171', '#fb923c', '#fbbf24', '#a3e635',
        '#34d399', '#22d3d8', '#60a5fa', '#a78bfa', '#f472b6'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
}

/**
 * 获取按层级排序的骨骼（用于显示）
 */
export function getBoneHierarchy(): { bone: Bone; depth: number }[] {
    const result: { bone: Bone; depth: number }[] = [];
    
    function traverse(parentId: string | null, depth: number) {
        const children = bones.filter(b => b.parentId === parentId);
        for (const child of children) {
            result.push({ bone: child, depth });
            traverse(child.id, depth + 1);
        }
    }
    
    traverse(null, 0);
    return result;
}
