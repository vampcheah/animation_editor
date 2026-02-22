from app.services.generation_provider import GenerationProvider
from app.config import settings


def create_provider(provider_name: str | None = None) -> GenerationProvider:
    """Create a generation provider instance by name."""
    name = provider_name or settings.default_provider

    if name == "comfyui":
        from app.services.comfyui_provider import ComfyUIProvider
        return ComfyUIProvider(base_url=settings.comfyui_base_url)
    elif name == "replicate":
        from app.services.replicate_provider import ReplicateProvider
        return ReplicateProvider(api_token=settings.replicate_api_token)
    elif name == "runpod":
        from app.services.runpod_provider import RunPodProvider
        return RunPodProvider(
            api_key=settings.runpod_api_key,
            endpoint_id=settings.runpod_endpoint_id,
        )
    else:
        raise ValueError(f"Unknown provider: {name}. Available: comfyui, replicate, runpod")
