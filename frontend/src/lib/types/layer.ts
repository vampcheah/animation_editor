// Layer Types - migrated from types.ts

export type Asset = {
    id: string;
    name: string;
    url: string;
    naturalWidth?: number;
    naturalHeight?: number;
};

export type SpriteFrame = {
    frameIndex: number;
    dataUrl: string;
    sourceAssetId: string;
};

export type Layer = {
    id: string;
    name: string;
    visible: boolean;
    locked: boolean;
    assetId: string | null;
    x: number;
    y: number;
    rotation: number;
    scale: number;
    opacity: number;
    zIndex: number;
    // NEW: Bone binding
    boneId: string | null;
};

export type CanvasSettings = {
    frameWidth: number;
    frameHeight: number;
    frameCount: number;
    showGrid: boolean;
    zoom: number;
};

export type DragState = {
    isDragging: boolean;
    layerId: string | null;
    startX: number;
    startY: number;
    startLayerX: number;
    startLayerY: number;
};

export type ResizeState = {
    resizeMode: boolean;
    isResizing: boolean;
    keepRatio: boolean;
    startX: number;
    startY: number;
    startScale: number;
};
