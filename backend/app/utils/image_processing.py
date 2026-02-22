"""Image processing utilities for the animation editor backend."""

import base64
from pathlib import Path
from PIL import Image
import io


def image_to_base64(image_path: str) -> str:
    """Read an image file and return its base64 encoding."""
    with open(image_path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


def base64_to_image(b64_data: str) -> Image.Image:
    """Convert base64 string to PIL Image."""
    img_bytes = base64.b64decode(b64_data)
    return Image.open(io.BytesIO(img_bytes))


def resize_image(img: Image.Image, max_size: int = 512) -> Image.Image:
    """Resize image to fit within max_size while maintaining aspect ratio."""
    w, h = img.size
    if w <= max_size and h <= max_size:
        return img

    ratio = min(max_size / w, max_size / h)
    new_w = int(w * ratio)
    new_h = int(h * ratio)
    return img.resize((new_w, new_h), Image.Resampling.LANCZOS)


def save_image_bytes(data: bytes, path: Path) -> None:
    """Save raw image bytes to a file."""
    with open(path, "wb") as f:
        f.write(data)
