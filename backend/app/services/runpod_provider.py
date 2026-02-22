"""Cloud provider using RunPod Serverless API for ComfyUI workflows."""

import asyncio
import base64
import json
import random

import httpx

from app.services.generation_provider import (
    AnimationGenerationRequest,
    GenerationProvider,
    ImageGenerationRequest,
)


class RunPodProvider(GenerationProvider):
    """Cloud provider that runs ComfyUI workflows on RunPod serverless GPUs.

    Requires a RunPod serverless endpoint running the worker-comfyui Docker image.
    The same ComfyUI workflow JSON templates work for both local and RunPod.
    """

    def __init__(self, api_key: str = "", endpoint_id: str = ""):
        self.api_key = api_key
        self.endpoint_id = endpoint_id

    @property
    def _base_url(self) -> str:
        return f"https://api.runpod.ai/v2/{self.endpoint_id}"

    @property
    def _headers(self) -> dict:
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    async def _submit_job(self, workflow: dict, images: dict | None = None) -> str:
        """Submit a ComfyUI workflow to RunPod. Returns job ID."""
        payload: dict = {"input": {"workflow": workflow}}
        if images:
            payload["input"]["images"] = images

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{self._base_url}/run",
                headers=self._headers,
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
            return data["id"]

    async def _poll_job(
        self, job_id: str, interval: float = 2.0, on_progress=None
    ) -> dict:
        """Poll a RunPod job until completion."""
        async with httpx.AsyncClient(timeout=10.0) as client:
            while True:
                response = await client.get(
                    f"{self._base_url}/status/{job_id}",
                    headers=self._headers,
                )
                response.raise_for_status()
                data = response.json()
                status = data["status"]

                if on_progress and status == "IN_PROGRESS":
                    # RunPod doesn't provide granular progress, estimate
                    await on_progress(50, 100)

                if status == "COMPLETED":
                    return data
                elif status in ("FAILED", "CANCELLED", "TIMED_OUT"):
                    error = data.get("error", status)
                    raise RuntimeError(f"RunPod job {status}: {error}")

                await asyncio.sleep(interval)

    def _decode_output_images(self, output: dict) -> list[bytes]:
        """Extract image bytes from RunPod output.

        RunPod ComfyUI worker returns images as base64 in the output.
        """
        images = []
        if isinstance(output, dict):
            for key, value in output.items():
                if isinstance(value, list):
                    for item in value:
                        if isinstance(item, dict) and "image" in item:
                            img_b64 = item["image"]
                            images.append(base64.b64decode(img_b64))
                        elif isinstance(item, str):
                            # Try decoding as base64
                            try:
                                images.append(base64.b64decode(item))
                            except Exception:
                                pass
        elif isinstance(output, list):
            for item in output:
                if isinstance(item, str):
                    try:
                        images.append(base64.b64decode(item))
                    except Exception:
                        pass

        return images

    async def generate_image(self, request: ImageGenerationRequest) -> bytes:
        """Generate or edit an image via RunPod ComfyUI endpoint."""
        from app.workflows.workflow_builder import (
            build_txt2img_workflow,
            build_img2img_workflow,
        )

        seed = request.seed if request.seed is not None else random.randint(0, 2**32 - 1)
        images = {}

        if request.base_image_b64:
            input_name = "input_image.png"
            images[input_name] = request.base_image_b64
            workflow = build_img2img_workflow(
                prompt=request.prompt,
                negative_prompt=request.negative_prompt,
                input_image_name=input_name,
                denoise_strength=request.denoise_strength,
                width=request.width,
                height=request.height,
                seed=seed,
                steps=request.steps,
                cfg_scale=request.cfg_scale,
                checkpoint=request.checkpoint,
            )
        else:
            workflow = build_txt2img_workflow(
                prompt=request.prompt,
                negative_prompt=request.negative_prompt,
                width=request.width,
                height=request.height,
                seed=seed,
                steps=request.steps,
                cfg_scale=request.cfg_scale,
                checkpoint=request.checkpoint,
            )

        job_id = await self._submit_job(workflow, images or None)
        result = await self._poll_job(job_id)

        output_images = self._decode_output_images(result.get("output", {}))
        if not output_images:
            raise RuntimeError("RunPod returned no output images")

        return output_images[0]

    async def generate_animation(
        self, request: AnimationGenerationRequest, on_progress=None
    ) -> list[bytes]:
        """Generate animation frames via RunPod ComfyUI endpoint."""
        from app.workflows.workflow_builder import build_animatediff_workflow
        from app.motion_presets.preset_manager import ensure_pose_images

        seed = request.seed if request.seed is not None else random.randint(0, 2**32 - 1)

        # Ensure pose images exist
        poses_dir = ensure_pose_images(request.motion_preset, request.width, request.height)

        # Prepare images dict for RunPod (base64-encoded)
        images = {"base_image.png": request.base_image_b64}

        # Add pose images
        pose_files = sorted(poses_dir.glob("*.png"))
        for pf in pose_files:
            images[f"poses/{pf.name}"] = base64.b64encode(pf.read_bytes()).decode()

        workflow = build_animatediff_workflow(
            prompt=request.prompt,
            negative_prompt=request.negative_prompt,
            base_image_name="base_image.png",
            pose_images_path="poses",
            frame_count=request.frame_count,
            controlnet_strength=request.controlnet_strength,
            seed=seed,
            steps=request.steps,
            cfg_scale=request.cfg_scale,
            motion_module=request.motion_module,
            checkpoint=request.checkpoint,
        )

        job_id = await self._submit_job(workflow, images)
        result = await self._poll_job(job_id, on_progress=on_progress)

        frames = self._decode_output_images(result.get("output", {}))
        if not frames:
            raise RuntimeError("RunPod returned no animation frames")

        return frames

    async def check_health(self) -> dict:
        """Check if RunPod endpoint is accessible."""
        if not self.api_key or not self.endpoint_id:
            return {"available": False, "error": "API key or endpoint ID not configured"}

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(
                    f"{self._base_url}/health",
                    headers=self._headers,
                )
                response.raise_for_status()
                data = response.json()
                workers = data.get("workers", {})
                ready = workers.get("ready", 0)
                return {
                    "available": True,
                    "workers_ready": ready,
                    "workers_total": workers.get("total", 0),
                }
        except Exception as e:
            return {"available": False, "error": str(e)}

    async def get_capabilities(self) -> list[str]:
        return ["txt2img", "img2img", "animation"]

    async def get_available_models(self) -> list[str]:
        return []
