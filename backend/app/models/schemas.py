from pydantic import BaseModel
from typing import Optional


# --- Image Generation (Phase 1) ---

class ImageGenerateRequest(BaseModel):
    """Phase 1: Generate or edit a base image via Stable Diffusion."""
    prompt: str
    negative_prompt: str = ""
    width: int = 512
    height: int = 512
    seed: Optional[int] = None
    base_image_id: Optional[str] = None  # None = txt2img, provided = img2img
    denoise_strength: float = 0.75
    steps: int = 20
    cfg_scale: float = 7.0
    provider: str = "comfyui"
    checkpoint: Optional[str] = None


# --- Animation Generation (Phase 2) ---

class AnimationGenerateRequest(BaseModel):
    """Phase 2: Generate animation frames via AnimateDiff + ControlNet."""
    base_image_id: str
    motion_preset: str  # "walk_cycle", "idle", "attack", etc.
    frame_count: int = 16
    prompt: str = ""
    negative_prompt: str = ""
    width: int = 512
    height: int = 512
    seed: Optional[int] = None
    controlnet_strength: float = 0.8
    steps: int = 20
    cfg_scale: float = 7.0
    provider: str = "comfyui"
    motion_module: Optional[str] = None
    checkpoint: Optional[str] = None


# --- Job Tracking ---

class JobResponse(BaseModel):
    job_id: str
    status: str
    created_at: str


class FrameResult(BaseModel):
    frame_index: int
    image_id: str
    url: str


class JobStatus(BaseModel):
    job_id: str
    job_type: str  # "image" or "animation"
    status: str  # pending, processing, completed, failed
    progress: int = 0
    result_image_id: Optional[str] = None  # For image generation
    result_image_url: Optional[str] = None  # For image generation
    frames: list[FrameResult] = []  # For animation generation
    error: Optional[str] = None


# --- Motion Presets ---

class MotionPreset(BaseModel):
    id: str
    name: str
    description: str
    default_frame_count: int
    icon: str
    category: str  # "locomotion", "combat", "utility"
    loopable: bool = False


# --- Provider Info ---

class ProviderInfo(BaseModel):
    name: str
    available: bool
    capabilities: list[str] = []  # ["txt2img", "img2img", "animation"]
    models: list[str] = []


# --- Settings ---

class AISettingsRequest(BaseModel):
    provider: Optional[str] = None
    comfyui_url: Optional[str] = None
    replicate_token: Optional[str] = None
    runpod_api_key: Optional[str] = None
    runpod_endpoint_id: Optional[str] = None


class AISettingsResponse(BaseModel):
    provider: str
    comfyui_url: str
    replicate_token: str  # masked
    runpod_api_key: str  # masked
    runpod_endpoint_id: str
