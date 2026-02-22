import os
import uuid
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import FileResponse

from app.config import settings

router = APIRouter()


def get_storage_path() -> Path:
    path = Path(settings.image_storage_path)
    path.mkdir(parents=True, exist_ok=True)
    return path


@router.post("/images/upload")
async def upload_image(file: UploadFile = File(...)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    content = await file.read()
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Max {settings.max_upload_size_mb}MB",
        )

    # Determine extension
    ext = ".png"
    if file.content_type == "image/jpeg":
        ext = ".jpg"
    elif file.content_type == "image/webp":
        ext = ".webp"

    image_id = str(uuid.uuid4())
    filename = f"{image_id}{ext}"
    filepath = get_storage_path() / filename

    with open(filepath, "wb") as f:
        f.write(content)

    return {
        "image_id": image_id,
        "url": f"/api/v1/images/{image_id}",
        "filename": filename,
    }


@router.get("/images/{image_id}")
async def get_image(image_id: str):
    storage = get_storage_path()

    # Try common extensions
    for ext in [".png", ".jpg", ".webp"]:
        filepath = storage / f"{image_id}{ext}"
        if filepath.exists():
            media_type = {
                ".png": "image/png",
                ".jpg": "image/jpeg",
                ".webp": "image/webp",
            }[ext]
            return FileResponse(filepath, media_type=media_type)

    raise HTTPException(status_code=404, detail="Image not found")


@router.delete("/images/{image_id}")
async def delete_image(image_id: str):
    storage = get_storage_path()

    for ext in [".png", ".jpg", ".webp"]:
        filepath = storage / f"{image_id}{ext}"
        if filepath.exists():
            filepath.unlink()
            return {"status": "deleted"}

    raise HTTPException(status_code=404, detail="Image not found")
