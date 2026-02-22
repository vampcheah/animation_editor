// Sprite Sheet generation utility

export type SpriteSheetOptions = {
    columns: number;
    padding: number;
    scale: number;
    backgroundColor: string | null; // null = transparent
};

export async function generateSpriteSheet(
    imageUrls: string[],
    frameWidth: number,
    frameHeight: number,
    options: SpriteSheetOptions
): Promise<string> {
    const { columns, padding, scale, backgroundColor } = options;
    const rows = Math.ceil(imageUrls.length / columns);

    const scaledW = frameWidth * scale;
    const scaledH = frameHeight * scale;
    const totalW = columns * scaledW + (columns - 1) * padding;
    const totalH = rows * scaledH + (rows - 1) * padding;

    const canvas = document.createElement('canvas');
    canvas.width = totalW;
    canvas.height = totalH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Cannot create canvas context');

    if (backgroundColor) {
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, totalW, totalH);
    }

    // Load and draw each frame
    for (let i = 0; i < imageUrls.length; i++) {
        const col = i % columns;
        const row = Math.floor(i / columns);
        const x = col * (scaledW + padding);
        const y = row * (scaledH + padding);

        const img = await loadImage(imageUrls[i]);
        ctx.drawImage(img, x, y, scaledW, scaledH);
    }

    return canvas.toDataURL('image/png');
}

function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load: ${url}`));
        img.src = url;
    });
}

export async function splitSpriteSheet(
    imageUrl: string,
    frameWidth: number,
    frameHeight: number,
    maxFrames?: number
): Promise<{ frameIndex: number; dataUrl: string }[]> {
    const img = await loadImage(imageUrl);
    const columns = Math.floor(img.naturalWidth / frameWidth);
    const rows = Math.floor(img.naturalHeight / frameHeight);
    if (columns === 0 || rows === 0) return [];

    const totalFrames = maxFrames
        ? Math.min(columns * rows, maxFrames)
        : columns * rows;

    const frames: { frameIndex: number; dataUrl: string }[] = [];
    for (let i = 0; i < totalFrames; i++) {
        const col = i % columns;
        const row = Math.floor(i / columns);
        const canvas = document.createElement('canvas');
        canvas.width = frameWidth;
        canvas.height = frameHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        ctx.drawImage(
            img,
            col * frameWidth, row * frameHeight, frameWidth, frameHeight,
            0, 0, frameWidth, frameHeight
        );
        frames.push({ frameIndex: i, dataUrl: canvas.toDataURL('image/png') });
    }
    return frames;
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
}
