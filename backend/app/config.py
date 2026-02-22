from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Default generation provider
    default_provider: str = "comfyui"

    # ComfyUI (local)
    comfyui_base_url: str = "http://localhost:8188"

    # Replicate (cloud)
    replicate_api_token: str = ""

    # RunPod (cloud)
    runpod_api_key: str = ""
    runpod_endpoint_id: str = ""

    # Storage
    image_storage_path: str = "/app/data/images"
    max_upload_size_mb: int = 10

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
