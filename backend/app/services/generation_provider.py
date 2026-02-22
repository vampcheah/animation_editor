from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Optional


@dataclass
class ImageGenerationRequest:
    """Request for generating or editing a single image (txt2img or img2img)."""
    prompt: str
    negative_prompt: str = ""
    width: int = 512
    height: int = 512
    seed: Optional[int] = None
    base_image_b64: Optional[str] = None  # None = txt2img, provided = img2img
    denoise_strength: float = 0.75
    steps: int = 20
    cfg_scale: float = 7.0
    checkpoint: Optional[str] = None


@dataclass
class AnimationGenerationRequest:
    """Request for generating animation frames via AnimateDiff + ControlNet."""
    base_image_b64: str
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
    motion_module: Optional[str] = None
    checkpoint: Optional[str] = None


class GenerationProvider(ABC):
    """Abstract base class for SD-based generation providers."""

    @abstractmethod
    async def generate_image(self, request: ImageGenerationRequest) -> bytes:
        """Generate or edit a single image. Returns PNG bytes."""
        pass

    @abstractmethod
    async def generate_animation(
        self, request: AnimationGenerationRequest, on_progress=None
    ) -> list[bytes]:
        """Generate animation frames. Returns list of PNG bytes.

        on_progress: Optional async callback(current: int, total: int)
        """
        pass

    @abstractmethod
    async def check_health(self) -> dict:
        """Check provider availability. Returns status dict."""
        pass

    @abstractmethod
    async def get_capabilities(self) -> list[str]:
        """Return list of capabilities: 'txt2img', 'img2img', 'animation'."""
        pass

    @abstractmethod
    async def get_available_models(self) -> list[str]:
        """Return list of available model/checkpoint names."""
        pass
