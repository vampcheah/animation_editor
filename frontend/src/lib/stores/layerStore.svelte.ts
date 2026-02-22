// Layer Store - Layer and asset management
import type { Layer, Asset, SpriteFrame } from '$lib/types/layer.js';
import { splitSpriteSheet } from '$lib/utils/spriteSheet.js';
import { getCanvasSettings, canSplitWithSettings } from './canvasStore.svelte.js';

// ============ State ============

let layers = $state<Layer[]>([]);
let selectedLayerId = $state<string | null>(null);
let assets = $state<Asset[]>([]);
let spriteFrames = $state<SpriteFrame[]>([]);
let currentSpriteFrameIndex = $state<number>(0);

// ============ Getters ============

export function getLayers(): Layer[] {
    return layers;
}

export function getSelectedLayerId(): string | null {
    return selectedLayerId;
}

export function getSelectedLayer(): Layer | undefined {
    return layers.find(l => l.id === selectedLayerId);
}

export function getAssets(): Asset[] {
    return assets;
}

export function getAssetUrl(assetId: string | null): string {
    if (!assetId) return '';
    const asset = assets.find(a => a.id === assetId);
    return asset ? asset.url : '';
}

export function getAssetById(assetId: string): Asset | undefined {
    return assets.find(a => a.id === assetId);
}

export function getSpriteFrames(): SpriteFrame[] {
    return spriteFrames;
}

export function getCurrentSpriteFrameIndex(): number {
    return currentSpriteFrameIndex;
}

export function hasSpriteFrames(): boolean {
    return spriteFrames.length > 0;
}

// ============ Layer Actions ============

export function addLayer(): Layer {
    const newLayer: Layer = {
        id: crypto.randomUUID(),
        name: `Layer ${layers.length + 1}`,
        visible: true,
        locked: false,
        assetId: null,
        x: 0,
        y: 0,
        rotation: 0,
        scale: 1,
        opacity: 1,
        zIndex: layers.length,
        boneId: null
    };
    layers = [...layers, newLayer];
    selectedLayerId = newLayer.id;
    return newLayer;
}

export function removeLayer(id: string): void {
    layers = layers.filter(l => l.id !== id);
    if (selectedLayerId === id) {
        selectedLayerId = null;
    }
}

export function copyLayer(id: string): Layer | null {
    const layer = layers.find(l => l.id === id);
    if (!layer) return null;

    const baseName = layer.name.replace(/\s*\d+$/, '').trim();
    let maxNum = 0;
    layers.forEach(l => {
        if (l.name.startsWith(baseName)) {
            const match = l.name.match(/(\d+)$/);
            if (match) {
                maxNum = Math.max(maxNum, parseInt(match[1]));
            }
        }
    });

    const newLayer: Layer = {
        ...layer,
        id: crypto.randomUUID(),
        name: `${baseName} ${maxNum + 1}`,
        zIndex: layers.length,
        boneId: null
    };
    layers = [...layers, newLayer];
    selectedLayerId = newLayer.id;
    return newLayer;
}

export function selectLayer(id: string): void {
    selectedLayerId = id;
}

export function updateLayer(id: string, props: Partial<Layer>): void {
    layers = layers.map(l => l.id === id ? { ...l, ...props } : l);
}

export function toggleLayerVisibility(id: string): void {
    const layer = layers.find(l => l.id === id);
    if (layer) {
        updateLayer(id, { visible: !layer.visible });
    }
}

export function reorderLayers(fromIndex: number, toIndex: number): void {
    if (fromIndex === toIndex) return;

    const newLayers = [...layers];
    const [movedLayer] = newLayers.splice(fromIndex, 1);
    newLayers.splice(toIndex, 0, movedLayer);

    layers = newLayers.map((layer, index) => ({
        ...layer,
        zIndex: index
    }));
}

export function bindLayerToBone(layerId: string, boneId: string | null): void {
    updateLayer(layerId, { boneId });
}

// ============ Asset Actions ============

export function addAsset(asset: Asset): void {
    assets = [...assets, asset];
}

export function removeAsset(assetId: string): void {
    assets = assets.filter(a => a.id !== assetId);
    layers = layers.map(layer => {
        if (layer.assetId === assetId) {
            return { ...layer, assetId: null };
        }
        return layer;
    });
    if (spriteFrames.length > 0 && spriteFrames[0]?.sourceAssetId === assetId) {
        clearSpriteFrames();
    }
}

export function assignAssetToLayer(asset: Asset): void {
    if (!selectedLayerId) {
        addLayer();
    }
    if (selectedLayerId) {
        updateLayer(selectedLayerId, {
            assetId: asset.id,
            name: asset.name
        });
    }
}

// ============ Sprite Frame Actions ============

export async function splitAssetAsSpriteSheet(assetId: string): Promise<void> {
    const asset = assets.find(a => a.id === assetId);
    if (!asset) return;

    const settings = getCanvasSettings();
    const result = await splitSpriteSheet(
        asset.url,
        settings.frameWidth,
        settings.frameHeight,
        settings.frameCount
    );

    spriteFrames = result.map(f => ({
        frameIndex: f.frameIndex,
        dataUrl: f.dataUrl,
        sourceAssetId: assetId
    }));
    currentSpriteFrameIndex = 0;
}

export function setSpriteFrameIndex(index: number): void {
    if (index >= 0 && index < spriteFrames.length) {
        currentSpriteFrameIndex = index;
    }
}

export function clearSpriteFrames(): void {
    spriteFrames = [];
    currentSpriteFrameIndex = 0;
}

// ============ File Upload ============

export function handleFileUpload(files: FileList): void {
    Array.from(files).forEach(file => {
        const url = URL.createObjectURL(file);
        const newAsset: Asset = {
            id: crypto.randomUUID(),
            name: file.name,
            url: url
        };
        addAsset(newAsset);

        // Probe image dimensions and auto-split if sprite sheet
        const img = new Image();
        img.onload = () => {
            assets = assets.map(a => a.id === newAsset.id
                ? { ...a, naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight }
                : a
            );
            if (canSplitWithSettings(img.naturalWidth, img.naturalHeight)) {
                splitAssetAsSpriteSheet(newAsset.id);
            }
        };
        img.src = url;

        const newLayer: Layer = {
            id: crypto.randomUUID(),
            name: file.name.split('.')[0],
            visible: true,
            locked: false,
            assetId: newAsset.id,
            x: 0,
            y: 0,
            rotation: 0,
            scale: 1,
            opacity: 1,
            zIndex: layers.length,
            boneId: null
        };
        layers = [...layers, newLayer];
        selectedLayerId = newLayer.id;
    });
}
