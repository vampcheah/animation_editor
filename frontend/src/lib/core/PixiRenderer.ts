// PixiJS Renderer - Core rendering engine using PixiJS v8
import * as PIXI from 'pixi.js';
import type { Layer } from '$lib/types/layer.js';
import type { Bone, BoneTransform } from '$lib/types/bone.js';
import { degToRad } from '$lib/utils/math.js';

/**
 * PixiJS 渲染器类
 * 支持两种显示模式：
 * - edit: 单帧编辑模式（显示一个 grid cell 用于编辑基础图片/图层）
 * - preview: 动画预览模式（循环播放生成的动画帧序列）
 */
export class PixiRenderer {
    private app: PIXI.Application | null = null;
    private container: HTMLElement | null = null;
    private mainContainer: PIXI.Container = new PIXI.Container();
    private layerSprites: Map<string, PIXI.Sprite> = new Map();
    private boneGraphics: PIXI.Graphics = new PIXI.Graphics();
    private gridGraphics: PIXI.Graphics = new PIXI.Graphics();
    private textureCache: Map<string, PIXI.Texture> = new Map();

    private width: number = 800;
    private height: number = 600;
    private showGrid: boolean = true;
    private showBones: boolean = true;
    private gridCellWidth: number = 64;
    private gridCellHeight: number = 64;
    private frameCount: number = 1;

    // Preview mode state
    private displayMode: 'edit' | 'preview' = 'edit';
    private previewTextures: PIXI.Texture[] = [];
    private previewSprite: PIXI.Sprite | null = null;
    private currentPreviewFrame: number = 0;
    private zoom: number = 1;

    /**
     * 初始化 PixiJS Application
     */
    async init(container: HTMLElement, width: number, height: number): Promise<void> {
        this.container = container;
        this.width = width;
        this.height = height;

        // Create PixiJS v8 Application
        this.app = new PIXI.Application();

        await this.app.init({
            width,
            height,
            backgroundAlpha: 0,
            antialias: true,
            resolution: window.devicePixelRatio || 1,
            autoDensity: true
        });

        container.appendChild(this.app.canvas);

        // Setup containers
        this.app.stage.addChild(this.gridGraphics);
        this.app.stage.addChild(this.mainContainer);
        this.app.stage.addChild(this.boneGraphics);

        this.drawGrid();
    }

    /**
     * 销毁渲染器
     */
    destroy(): void {
        this.layerSprites.forEach(sprite => sprite.destroy());
        this.layerSprites.clear();

        this.textureCache.forEach(texture => texture.destroy());
        this.textureCache.clear();

        this.clearPreviewFrames();

        if (this.app) {
            this.app.destroy(true, { children: true, texture: true });
            this.app = null;
        }
    }

    /**
     * 调整画布大小
     */
    resize(width: number, height: number): void {
        this.width = width;
        this.height = height;
        if (this.app) {
            this.app.renderer.resize(width, height);
            this.drawGrid();
            this.updatePreviewSpritePosition();
        }
    }

    /**
     * 设置网格参数
     */
    setGridParams(cellWidth: number, cellHeight: number, frameCount: number): void {
        this.gridCellWidth = cellWidth;
        this.gridCellHeight = cellHeight;
        this.frameCount = frameCount;
        this.drawGrid();
    }

    /**
     * 切换网格显示
     */
    setShowGrid(show: boolean): void {
        this.showGrid = show;
        this.gridGraphics.visible = show && this.displayMode === 'edit';
    }

    /**
     * 切换骨骼显示
     */
    setShowBones(show: boolean): void {
        this.showBones = show;
        this.boneGraphics.visible = show && this.displayMode === 'edit';
    }

    // ============ Display Mode ============

    /**
     * 切换显示模式
     */
    setDisplayMode(mode: 'edit' | 'preview'): void {
        if (this.displayMode === mode) return;
        this.displayMode = mode;

        if (mode === 'edit') {
            // Show edit elements, hide preview
            this.gridGraphics.visible = this.showGrid;
            this.mainContainer.visible = true;
            this.boneGraphics.visible = this.showBones;
            if (this.previewSprite) {
                this.previewSprite.visible = false;
            }
            this.drawGrid();
        } else {
            // Hide edit elements, show preview
            this.gridGraphics.visible = false;
            this.mainContainer.visible = false;
            this.boneGraphics.visible = false;
            if (this.previewSprite) {
                this.previewSprite.visible = true;
                this.updatePreviewSpritePosition();
            }
        }
    }

    getDisplayMode(): 'edit' | 'preview' {
        return this.displayMode;
    }

    /**
     * 设置缩放级别
     */
    setZoom(zoom: number): void {
        this.zoom = zoom;
        if (this.displayMode === 'preview') {
            this.updatePreviewSpritePosition();
        } else if (this.app) {
            // Edit mode: scale the stage and re-center
            this.app.stage.scale.set(zoom);
            this.app.stage.position.set(
                (this.width * (1 - zoom)) / 2,
                (this.height * (1 - zoom)) / 2
            );
        }
    }

    /**
     * 设置画布背景颜色
     */
    setBackgroundColor(color: number): void {
        if (this.app) {
            this.app.renderer.background.color = color;
        }
    }

    /**
     * 加载预览帧纹理
     */
    async setPreviewFrames(urls: string[]): Promise<void> {
        this.clearPreviewFrames();

        for (const url of urls) {
            try {
                const texture = await this.loadTextureFromUrl(url);
                this.previewTextures.push(texture);
            } catch (e) {
                console.error('Failed to load preview frame:', e);
            }
        }

        if (this.previewTextures.length > 0 && this.app) {
            // Create preview sprite if needed
            if (!this.previewSprite) {
                this.previewSprite = new PIXI.Sprite();
                this.app.stage.addChild(this.previewSprite);
            }
            this.previewSprite.texture = this.previewTextures[0];
            this.previewSprite.texture.source.scaleMode = 'nearest';
            this.previewSprite.visible = this.displayMode === 'preview';
            this.currentPreviewFrame = 0;
            this.updatePreviewSpritePosition();
        }
    }

    /**
     * 设置当前预览帧
     */
    setPreviewFrame(index: number): void {
        if (this.previewTextures.length === 0) return;
        const clampedIndex = Math.max(0, Math.min(index, this.previewTextures.length - 1));
        if (clampedIndex === this.currentPreviewFrame && this.previewSprite?.texture === this.previewTextures[clampedIndex]) return;

        this.currentPreviewFrame = clampedIndex;
        if (this.previewSprite) {
            this.previewSprite.texture = this.previewTextures[clampedIndex];
        }
    }

    getCurrentPreviewFrame(): number {
        return this.currentPreviewFrame;
    }

    getPreviewFrameCount(): number {
        return this.previewTextures.length;
    }

    /**
     * 清理预览纹理
     */
    clearPreviewFrames(): void {
        for (const texture of this.previewTextures) {
            texture.destroy();
        }
        this.previewTextures = [];
        if (this.previewSprite) {
            this.previewSprite.visible = false;
        }
        this.currentPreviewFrame = 0;
    }

    /**
     * 更新预览精灵位置（居中 + 适配缩放 + 用户zoom）
     */
    private updatePreviewSpritePosition(): void {
        if (!this.previewSprite || this.previewTextures.length === 0) return;

        const tex = this.previewSprite.texture;
        const texW = tex.width;
        const texH = tex.height;

        // Fit the preview inside the canvas with some padding
        const padding = 40;
        const maxW = this.width - padding * 2;
        const maxH = this.height - padding * 2;
        const fitScale = Math.min(maxW / texW, maxH / texH, 1);
        const scale = fitScale * this.zoom;

        this.previewSprite.scale.set(scale);
        this.previewSprite.x = (this.width - texW * scale) / 2;
        this.previewSprite.y = (this.height - texH * scale) / 2;
    }

    /**
     * 从 URL 加载纹理（适用于预览帧）
     */
    private loadTextureFromUrl(url: string): Promise<PIXI.Texture> {
        if (url.startsWith('blob:') || url.startsWith('data:')) {
            return this.loadTextureFromBlob(url);
        }
        return PIXI.Assets.load(url);
    }

    /**
     * 绘制背景网格 — edit 模式下只画 1 格
     */
    private drawGrid(): void {
        this.gridGraphics.clear();

        if (!this.showGrid || this.displayMode === 'preview') return;

        // Edit mode: always show a single cell
        const totalWidth = this.gridCellWidth;
        const totalHeight = this.gridCellHeight;

        // Center the single cell
        const offsetX = (this.width - totalWidth) / 2;
        const offsetY = (this.height - totalHeight) / 2;

        // Draw border (no fill — CSS checkerboard shows through)
        this.gridGraphics.rect(offsetX, offsetY, totalWidth, totalHeight);
        this.gridGraphics.stroke({ width: 1, color: 0x475569, alpha: 0.5 });
    }

    /**
     * 加载纹理
     * 支持 blob URL 和普通 URL
     */
    async loadTexture(assetId: string, url: string): Promise<PIXI.Texture> {
        if (this.textureCache.has(assetId)) {
            return this.textureCache.get(assetId)!;
        }

        // 对于 blob URL，需要先加载图片再创建纹理
        if (url.startsWith('blob:')) {
            const texture = await this.loadTextureFromBlob(url);
            this.textureCache.set(assetId, texture);
            return texture;
        }

        const texture = await PIXI.Assets.load(url);
        this.textureCache.set(assetId, texture);
        return texture;
    }

    /**
     * 从 blob URL 加载纹理
     */
    private loadTextureFromBlob(url: string): Promise<PIXI.Texture> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                const texture = PIXI.Texture.from(img);
                resolve(texture);
            };
            img.onerror = (err) => {
                reject(new Error(`Failed to load image from blob: ${err}`));
            };
            img.src = url;
        });
    }

    /**
     * 更新图层 — edit 模式下基于单格居中
     */
    async updateLayers(layers: Layer[], getAssetUrl: (assetId: string | null) => string): Promise<void> {
        // 移除不再存在的精灵
        const layerIds = new Set(layers.map(l => l.id));
        this.layerSprites.forEach((sprite, id) => {
            if (!layerIds.has(id)) {
                this.mainContainer.removeChild(sprite);
                sprite.destroy();
                this.layerSprites.delete(id);
            }
        });

        // 更新或创建精灵
        for (const layer of layers) {
            let sprite = this.layerSprites.get(layer.id);

            if (!layer.visible || !layer.assetId) {
                if (sprite) {
                    sprite.visible = false;
                }
                continue;
            }

            const url = getAssetUrl(layer.assetId);
            if (!url) continue;

            // 创建新精灵
            if (!sprite) {
                try {
                    const texture = await this.loadTexture(layer.assetId, url);
                    sprite = new PIXI.Sprite(texture);
                    this.mainContainer.addChild(sprite);
                    this.layerSprites.set(layer.id, sprite);
                } catch (e) {
                    console.error('Failed to load texture:', e);
                    continue;
                }
            }

            // Edit mode: center on single cell (not frameCount * cellWidth)
            const offsetX = (this.width - this.gridCellWidth) / 2;
            const offsetY = (this.height - this.gridCellHeight) / 2;

            sprite.visible = true;
            sprite.x = offsetX + layer.x;
            sprite.y = offsetY + layer.y;
            sprite.rotation = degToRad(layer.rotation);
            sprite.scale.set(layer.scale);
            sprite.alpha = layer.opacity;
            sprite.zIndex = layer.zIndex;
        }

        // 排序
        this.mainContainer.sortChildren();
    }

    /**
     * 渲染骨骼
     */
    renderBones(
        bones: Bone[],
        getWorldTransform: (boneId: string) => BoneTransform | null,
        selectedBoneId: string | null
    ): void {
        this.boneGraphics.clear();

        if (!this.showBones || bones.length === 0) return;

        const offsetX = (this.width - this.gridCellWidth) / 2;
        const offsetY = (this.height - this.gridCellHeight) / 2;

        for (const bone of bones) {
            const transform = getWorldTransform(bone.id);
            if (!transform) continue;

            const startX = offsetX + transform.worldX;
            const startY = offsetY + transform.worldY;
            const rad = degToRad(transform.worldRotation);
            const endX = startX + Math.cos(rad) * bone.length * transform.worldScaleX;
            const endY = startY + Math.sin(rad) * bone.length * transform.worldScaleY;

            const isSelected = bone.id === selectedBoneId;
            const color = isSelected ? 0xfbbf24 : parseInt(bone.color.replace('#', ''), 16);
            const lineWidth = isSelected ? 3 : 2;

            // 绘制骨骼主体
            this.boneGraphics.moveTo(startX, startY);
            this.boneGraphics.lineTo(endX, endY);
            this.boneGraphics.stroke({ width: lineWidth, color });

            // 绘制起点圆
            this.boneGraphics.circle(startX, startY, isSelected ? 6 : 4);
            this.boneGraphics.fill({ color });

            // 绘制末端三角形
            const tipLength = 8;
            const tipAngle = Math.PI / 6;
            this.boneGraphics.moveTo(endX, endY);
            this.boneGraphics.lineTo(
                endX - Math.cos(rad - tipAngle) * tipLength,
                endY - Math.sin(rad - tipAngle) * tipLength
            );
            this.boneGraphics.moveTo(endX, endY);
            this.boneGraphics.lineTo(
                endX - Math.cos(rad + tipAngle) * tipLength,
                endY - Math.sin(rad + tipAngle) * tipLength
            );
            this.boneGraphics.stroke({ width: lineWidth, color });
        }
    }

    /**
     * 获取图层的实际纹理尺寸
     */
    getLayerBounds(layerId: string): { width: number; height: number } | null {
        const sprite = this.layerSprites.get(layerId);
        if (!sprite || !sprite.texture) return null;
        return { width: sprite.texture.width, height: sprite.texture.height };
    }

    /**
     * 获取舞台坐标 — 基于单格，考虑zoom
     */
    getStagePosition(clientX: number, clientY: number): { x: number; y: number } | null {
        if (!this.container) return null;

        const rect = this.container.getBoundingClientRect();
        const offsetX = (this.width - this.gridCellWidth) / 2;
        const offsetY = (this.height - this.gridCellHeight) / 2;

        // Account for zoom: stage is scaled and repositioned
        const stageOffsetX = (this.width * (1 - this.zoom)) / 2;
        const stageOffsetY = (this.height * (1 - this.zoom)) / 2;

        return {
            x: (clientX - rect.left - stageOffsetX) / this.zoom - offsetX,
            y: (clientY - rect.top - stageOffsetY) / this.zoom - offsetY
        };
    }

    /**
     * 获取 canvas 元素
     */
    getCanvas(): HTMLCanvasElement | null {
        return this.app?.canvas ?? null;
    }
}
