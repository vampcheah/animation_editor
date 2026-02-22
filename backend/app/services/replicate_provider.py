"""Cloud provider using Replicate API for SD image/animation generation."""

import asyncio
import base64

import httpx

from app.services.generation_provider import (
    AnimationGenerationRequest,
    GenerationProvider,
    ImageGenerationRequest,
)


class ReplicateProvider(GenerationProvider):
    """Cloud provider using Replicate API.

    Uses stability-ai/sdxl for image generation and
    fofr/any-comfyui-workflow for animation generation.
    """

    SDXL_MODEL = "stability-ai/sdxl"
    COMFYUI_MODEL = "fofr/any-comfyui-workflow"

    def __init__(self, api_token: str = ""):
        self.api_token = api_token
        self.base_url = "https://api.replicate.com/v1"

    @property
    def _headers(self) -> dict:
        return {
            "Authorization": f"Bearer {self.api_token}",
            "Content-Type": "application/json",
        }

    async def _create_prediction(self, model: str, input_data: dict) -> dict:
        """Create a prediction (async job) on Replicate."""
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{self.base_url}/models/{model}/predictions",
                headers=self._headers,
                json={"input": input_data},
            )
            response.raise_for_status()
            return response.json()

    async def _poll_prediction(
        self, prediction_id: str, interval: float = 2.0, on_progress=None
    ) -> dict:
        """Poll a prediction until it reaches a terminal state."""
        async with httpx.AsyncClient(timeout=10.0) as client:
            while True:
                response = await client.get(
                    f"{self.base_url}/predictions/{prediction_id}",
                    headers=self._headers,
                )
                response.raise_for_status()
                data = response.json()
                status = data["status"]

                if on_progress and "logs" in data:
                    # Try to extract progress from logs
                    logs = data.get("logs", "")
                    if "%" in logs:
                        try:
                            lines = logs.strip().split("\n")
                            for line in reversed(lines):
                                if "%" in line:
                                    pct = int(line.split("%")[0].split()[-1])
                                    await on_progress(pct, 100)
                                    break
                        except (ValueError, IndexError):
                            pass

                if status in ("succeeded", "failed", "canceled"):
                    if status != "succeeded":
                        raise RuntimeError(
                            f"Replicate prediction {status}: {data.get('error')}"
                        )
                    return data

                await asyncio.sleep(interval)

    async def _download_url(self, url: str) -> bytes:
        """Download content from a URL."""
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.get(url)
            response.raise_for_status()
            return response.content

    async def generate_image(self, request: ImageGenerationRequest) -> bytes:
        """Generate or edit an image via Replicate SDXL model."""
        input_data: dict = {
            "prompt": request.prompt,
            "negative_prompt": request.negative_prompt,
            "width": request.width,
            "height": request.height,
            "num_inference_steps": request.steps,
            "guidance_scale": request.cfg_scale,
        }

        if request.seed is not None:
            input_data["seed"] = request.seed

        if request.base_image_b64:
            input_data["image"] = f"data:image/png;base64,{request.base_image_b64}"
            input_data["prompt_strength"] = request.denoise_strength

        prediction = await self._create_prediction(self.SDXL_MODEL, input_data)
        result = await self._poll_prediction(prediction["id"])

        output = result.get("output")
        if not output:
            raise RuntimeError("Replicate returned no output")

        # Output is a list of URLs for SDXL
        image_url = output[0] if isinstance(output, list) else output
        return await self._download_url(image_url)

    async def generate_animation(
        self, request: AnimationGenerationRequest, on_progress=None
    ) -> list[bytes]:
        """Generate animation frames via Replicate.

        Uses fofr/any-comfyui-workflow to run a ComfyUI AnimateDiff workflow.
        """
        import json
        from app.workflows.workflow_builder import build_animatediff_workflow
        from app.motion_presets.preset_manager import ensure_pose_images
        import random

        seed = request.seed if request.seed is not None else random.randint(0, 2**32 - 1)

        # Build the ComfyUI workflow JSON
        workflow = build_animatediff_workflow(
            prompt=request.prompt,
            negative_prompt=request.negative_prompt,
            base_image_name="base_image.png",
            pose_images_path="pose_images",
            frame_count=request.frame_count,
            controlnet_strength=request.controlnet_strength,
            seed=seed,
            steps=request.steps,
            cfg_scale=request.cfg_scale,
            motion_module=request.motion_module,
            checkpoint=request.checkpoint,
        )

        input_data = {
            "workflow_json": json.dumps(workflow),
            "return_temp_files": True,
        }

        # Add base image as input file
        input_data["input_file"] = (
            f"data:image/png;base64,{request.base_image_b64}"
        )

        prediction = await self._create_prediction(self.COMFYUI_MODEL, input_data)
        result = await self._poll_prediction(prediction["id"], on_progress=on_progress)

        output = result.get("output")
        if not output:
            raise RuntimeError("Replicate returned no animation output")

        # Output is a list of image URLs
        urls = output if isinstance(output, list) else [output]
        frames = []
        for url in urls:
            frame_bytes = await self._download_url(url)
            frames.append(frame_bytes)

        return frames

    async def check_health(self) -> dict:
        """Check if Replicate API is accessible."""
        if not self.api_token:
            return {"available": False, "error": "No API token configured"}

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(
                    f"{self.base_url}/models/stability-ai/sdxl",
                    headers=self._headers,
                )
                response.raise_for_status()
                return {"available": True}
        except Exception as e:
            return {"available": False, "error": str(e)}

    async def get_capabilities(self) -> list[str]:
        return ["txt2img", "img2img", "animation"]

    async def get_available_models(self) -> list[str]:
        return ["stability-ai/sdxl", "stability-ai/stable-diffusion"]
