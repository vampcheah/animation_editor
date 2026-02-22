// Bone Types for 2D Skeletal Animation

/**
 * 骨骼节点定义
 * 每个骨骼可以有一个父骨骼，形成树形层级结构
 */
export type Bone = {
    id: string;
    name: string;
    parentId: string | null;    // 父骨骼ID，根骨骼为null
    length: number;             // 骨骼长度（像素）
    rotation: number;           // 相对父骨骼的旋转角度（度）
    x: number;                  // 相对父骨骼的偏移X
    y: number;                  // 相对父骨骼的偏移Y
    scaleX: number;             // X轴缩放
    scaleY: number;             // Y轴缩放
    color: string;              // 骨骼颜色（用于可视化）
};

/**
 * 骨骼世界变换（计算后的绝对位置）
 */
export type BoneTransform = {
    worldX: number;
    worldY: number;
    worldRotation: number;
    worldScaleX: number;
    worldScaleY: number;
};

/**
 * 骨架定义 - 包含完整的骨骼层级
 */
export type Armature = {
    id: string;
    name: string;
    bones: Bone[];
    rootBoneId: string | null;
};

/**
 * 骨骼编辑模式
 */
export type BoneEditMode = 'select' | 'create' | 'pose' | 'bind';
