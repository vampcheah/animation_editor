import uuid
import base64
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, HTTPException

from app.config import settings
from app.models.schemas import (
    ImageGenerateRequest,
    AnimationGenerateRequest,
    JobResponse,
    JobStatus,
    FrameResult,
)
from app.services.provider_factory import create_provider
from app.services.generation_provider import ImageGenerationRequest, AnimationGenerationRequest

router = APIRouter()

# In-memory job store (suitable for single-user Docker deployment)
jobs: dict[str, dict] = {}


@router.get("/motion-presets")
async def list_motion_presets():
    """List available motion presets for animation generation."""
    from app.motion_presets.preset_manager import list_presets
    return list_presets()


@router.get("/motion-presets/{preset_id}")
async def get_motion_preset(preset_id: str):
    """Get detailed info about a motion preset."""
    from app.motion_presets.preset_manager import get_preset
    try:
        return get_preset(preset_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.post("/generate/image")
async def start_image_generation(
    request: ImageGenerateRequest, background_tasks: BackgroundTasks
):
    """Phase 1: Generate or edit a base image via Stable Diffusion."""
    # If img2img, validate base image exists
    base_image_b64 = None
    if request.base_image_id:
        base_image_b64 = _load_image_as_b64(request.base_image_id)
        if base_image_b64 is None:
            raise HTTPException(status_code=404, detail="Base image not found")

    job_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()

    jobs[job_id] = {
        "job_id": job_id,
        "job_type": "image",
        "status": "pending",
        "progress": 0,
        "result_image_id": None,
        "result_image_url": None,
        "frames": [],
        "error": None,
        "created_at": now,
    }

    background_tasks.add_task(
        _run_image_generation,
        job_id=job_id,
        request=request,
        base_image_b64=base_image_b64,
    )

    return JobResponse(job_id=job_id, status="pending", created_at=now)


@router.post("/generate/animation")
async def start_animation_generation(
    request: AnimationGenerateRequest, background_tasks: BackgroundTasks
):
    """Phase 2: Generate animation frames via AnimateDiff + ControlNet."""
    # Validate base image exists
    base_image_b64 = _load_image_as_b64(request.base_image_id)
    if base_image_b64 is None:
        raise HTTPException(status_code=404, detail="Base image not found")

    # Validate motion preset exists
    from app.motion_presets.preset_manager import list_presets
    preset_ids = [p["id"] for p in list_presets()]
    if request.motion_preset not in preset_ids:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown motion preset: {request.motion_preset}. "
                   f"Available: {', '.join(preset_ids)}",
        )

    job_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()

    jobs[job_id] = {
        "job_id": job_id,
        "job_type": "animation",
        "status": "pending",
        "progress": 0,
        "result_image_id": None,
        "result_image_url": None,
        "frames": [],
        "error": None,
        "created_at": now,
    }

    background_tasks.add_task(
        _run_animation_generation,
        job_id=job_id,
        request=request,
        base_image_b64=base_image_b64,
    )

    return JobResponse(job_id=job_id, status="pending", created_at=now)


@router.get("/generate/{job_id}")
async def get_job_status(job_id: str):
    """Poll job status for image or animation generation."""
    job = jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return JobStatus(**{k: v for k, v in job.items() if k != "created_at"})


@router.delete("/generate/{job_id}")
async def cancel_job(job_id: str):
    """Cancel a running generation job."""
    job = jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    job["status"] = "failed"
    job["error"] = "Cancelled by user"
    return {"status": "cancelled"}


# --- Background Tasks ---

async def _run_image_generation(
    job_id: str,
    request: ImageGenerateRequest,
    base_image_b64: str | None,
):
    """Background task: generate or edit a single image."""
    job = jobs.get(job_id)
    if not job:
        return

    job["status"] = "processing"
    job["progress"] = 10

    try:
        provider = create_provider(request.provider)

        gen_request = ImageGenerationRequest(
            prompt=request.prompt,
            negative_prompt=request.negative_prompt,
            width=request.width,
            height=request.height,
            seed=request.seed,
            base_image_b64=base_image_b64,
            denoise_strength=request.denoise_strength,
            steps=request.steps,
            cfg_scale=request.cfg_scale,
            checkpoint=request.checkpoint,
        )

        job["progress"] = 30
        image_bytes = await provider.generate_image(gen_request)

        # Save result image
        image_id = str(uuid.uuid4())
        storage = Path(settings.image_storage_path)
        storage.mkdir(parents=True, exist_ok=True)
        image_path = storage / f"{image_id}.png"
        with open(image_path, "wb") as f:
            f.write(image_bytes)

        job["result_image_id"] = image_id
        job["result_image_url"] = f"/api/v1/images/{image_id}"
        job["status"] = "completed"
        job["progress"] = 100

    except Exception as e:
        job["status"] = "failed"
        job["error"] = str(e)


async def _run_animation_generation(
    job_id: str,
    request: AnimationGenerateRequest,
    base_image_b64: str,
):
    """Background task: generate animation frames."""
    job = jobs.get(job_id)
    if not job:
        return

    job["status"] = "processing"

    try:
        # Ensure pose images are rendered for this preset
        from app.motion_presets.preset_manager import ensure_pose_images
        ensure_pose_images(request.motion_preset, request.width, request.height)

        provider = create_provider(request.provider)

        async def on_progress(current: int, total: int):
            if job.get("status") != "failed":  # Not cancelled
                job["progress"] = int(current / total * 100)

        gen_request = AnimationGenerationRequest(
            base_image_b64=base_image_b64,
            motion_preset=request.motion_preset,
            frame_count=request.frame_count,
            prompt=request.prompt,
            negative_prompt=request.negative_prompt,
            width=request.width,
            height=request.height,
            seed=request.seed,
            controlnet_strength=request.controlnet_strength,
            steps=request.steps,
            cfg_scale=request.cfg_scale,
            motion_module=request.motion_module,
            checkpoint=request.checkpoint,
        )

        frame_bytes_list = await provider.generate_animation(gen_request, on_progress)

        if job.get("status") == "failed":
            return  # Job was cancelled

        # Save each frame
        storage = Path(settings.image_storage_path)
        storage.mkdir(parents=True, exist_ok=True)

        for i, frame_bytes in enumerate(frame_bytes_list):
            frame_id = str(uuid.uuid4())
            frame_path = storage / f"{frame_id}.png"
            with open(frame_path, "wb") as f:
                f.write(frame_bytes)

            job["frames"].append({
                "frame_index": i,
                "image_id": frame_id,
                "url": f"/api/v1/images/{frame_id}",
            })

        job["status"] = "completed"
        job["progress"] = 100

    except Exception as e:
        job["status"] = "failed"
        job["error"] = str(e)


# --- Helpers ---

def _load_image_as_b64(image_id: str) -> str | None:
    """Load an image from storage and return as base64 string."""
    storage = Path(settings.image_storage_path)
    for ext in [".png", ".jpg", ".jpeg", ".webp"]:
        candidate = storage / f"{image_id}{ext}"
        if candidate.exists():
            with open(candidate, "rb") as f:
                return base64.b64encode(f.read()).decode("utf-8")
    return None
