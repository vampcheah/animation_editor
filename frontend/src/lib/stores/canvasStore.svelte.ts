// Canvas Store - Canvas settings and interaction state
import type { CanvasSettings, DragState, ResizeState } from '$lib/types/layer.js';

// ============ State ============

let canvasSettings = $state<CanvasSettings>({
    frameWidth: 64,
    frameHeight: 64,
    frameCount: 6,
    showGrid: true,
    zoom: 1
});

let dragState = $state<DragState>({
    isDragging: false,
    layerId: null,
    startX: 0,
    startY: 0,
    startLayerX: 0,
    startLayerY: 0
});

let resizeState = $state<ResizeState>({
    resizeMode: false,
    isResizing: false,
    keepRatio: true,
    startX: 0,
    startY: 0,
    startScale: 1
});

// ============ Getters ============

export function getCanvasSettings(): CanvasSettings {
    return canvasSettings;
}

export function getDragState(): DragState {
    return dragState;
}

export function getResizeState(): ResizeState {
    return resizeState;
}

export function getTotalWidth(): number {
    return canvasSettings.frameWidth * canvasSettings.frameCount;
}

export function getTotalHeight(): number {
    return canvasSettings.frameHeight;
}

// ============ Actions ============

export function updateCanvasSettings(settings: Partial<CanvasSettings>): void {
    canvasSettings = { ...canvasSettings, ...settings };
}

export function setDragState(state: Partial<DragState>): void {
    dragState = { ...dragState, ...state };
}

export function startDragFromCanvas(layerId: string, clientX: number, clientY: number, layerX: number, layerY: number): void {
    dragState = {
        isDragging: true,
        layerId,
        startX: clientX,
        startY: clientY,
        startLayerX: layerX,
        startLayerY: layerY
    };
}

export function updateDragPosition(clientX: number, clientY: number): { deltaX: number; deltaY: number } | null {
    if (!dragState.isDragging || !dragState.layerId) return null;

    const deltaX = (clientX - dragState.startX) / canvasSettings.zoom;
    const deltaY = (clientY - dragState.startY) / canvasSettings.zoom;

    return {
        deltaX: Math.round(dragState.startLayerX + deltaX),
        deltaY: Math.round(dragState.startLayerY + deltaY)
    };
}

export function endDrag(): void {
    dragState = {
        isDragging: false,
        layerId: null,
        startX: 0,
        startY: 0,
        startLayerX: 0,
        startLayerY: 0
    };
}

export function setResizeMode(mode: boolean): void {
    resizeState = { ...resizeState, resizeMode: mode };
}

export function setKeepRatio(keepRatio: boolean): void {
    resizeState = { ...resizeState, keepRatio };
}

export function startResizeFromCanvas(clientX: number, clientY: number, startScale: number): void {
    resizeState = {
        ...resizeState,
        isResizing: true,
        startX: clientX,
        startY: clientY,
        startScale
    };
}

export function updateResizeScale(clientX: number, clientY: number): number | null {
    if (!resizeState.isResizing) return null;

    const deltaX = (clientX - resizeState.startX) / canvasSettings.zoom;
    const deltaY = (clientY - resizeState.startY) / canvasSettings.zoom;
    const delta = (deltaX + deltaY) / 100;

    return Math.max(0.01, Math.min(5, resizeState.startScale + delta));
}

export function canSplitWithSettings(naturalWidth: number, naturalHeight: number): boolean {
    const { frameWidth, frameHeight } = canvasSettings;
    return (
        naturalWidth >= frameWidth &&
        naturalHeight >= frameHeight &&
        naturalWidth % frameWidth === 0 &&
        naturalHeight % frameHeight === 0 &&
        (naturalWidth / frameWidth) * (naturalHeight / frameHeight) > 1
    );
}

export function endResize(): void {
    resizeState = {
        ...resizeState,
        isResizing: false,
        startX: 0,
        startY: 0,
        startScale: 1
    };
}
