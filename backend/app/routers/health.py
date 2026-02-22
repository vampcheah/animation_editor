from fastapi import APIRouter

from app.config import settings
from app.models.schemas import AISettingsRequest
from app.services.provider_factory import create_provider

router = APIRouter()

PROVIDER_NAMES = ["comfyui", "replicate", "runpod"]


@router.get("/health")
async def health_check():
    providers = {}
    for name in PROVIDER_NAMES:
        try:
            provider = create_provider(name)
            status = await provider.check_health()
            capabilities = await provider.get_capabilities()
            providers[name] = {
                "available": status.get("available", False),
                "capabilities": capabilities,
                **{k: v for k, v in status.items() if k != "available"},
            }
        except Exception:
            providers[name] = {"available": False, "capabilities": []}

    return {"status": "ok", "providers": providers}


@router.get("/providers")
async def list_providers():
    results = []
    for name in PROVIDER_NAMES:
        try:
            provider = create_provider(name)
            health = await provider.check_health()
            capabilities = await provider.get_capabilities()
            models = await provider.get_available_models()
            results.append({
                "name": name,
                "available": health.get("available", False),
                "capabilities": capabilities,
                "models": models,
            })
        except Exception:
            results.append({
                "name": name,
                "available": False,
                "capabilities": [],
                "models": [],
            })
    return results


@router.get("/settings")
async def get_settings():
    return {
        "provider": settings.default_provider,
        "comfyui_url": settings.comfyui_base_url,
        "replicate_token": "***" if settings.replicate_api_token else "",
        "runpod_api_key": "***" if settings.runpod_api_key else "",
        "runpod_endpoint_id": settings.runpod_endpoint_id,
    }


@router.put("/settings")
async def update_settings(data: AISettingsRequest):
    if data.provider is not None:
        settings.default_provider = data.provider
    if data.comfyui_url is not None:
        settings.comfyui_base_url = data.comfyui_url
    if data.replicate_token is not None and data.replicate_token != "***":
        settings.replicate_api_token = data.replicate_token
    if data.runpod_api_key is not None and data.runpod_api_key != "***":
        settings.runpod_api_key = data.runpod_api_key
    if data.runpod_endpoint_id is not None:
        settings.runpod_endpoint_id = data.runpod_endpoint_id
    return {"status": "updated"}
