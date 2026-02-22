import base64
import json
import uuid
from typing import Optional

import httpx
import websockets

from app.services.generation_provider import (
    AnimationGenerationRequest,
    GenerationProvider,
    ImageGenerationRequest,
)


class ComfyUIProvider(GenerationProvider):
    """Provider that connects to a local or remote ComfyUI instance."""

    def __init__(self, base_url: str = "http://localhost:8188"):
        self.base_url = base_url.rstrip("/")
        self.ws_url = self.base_url.replace("http://", "ws://").replace("https://", "wss://")

    async def _upload_image(self, image_b64: str, filename: str) -> str:
        """Upload a base64 image to ComfyUI's input folder."""
        image_bytes = base64.b64decode(image_b64)
        async with httpx.AsyncClient(timeout=30.0) as client:
            files = {"image": (filename, image_bytes, "image/png")}
            response = await client.post(
                f"{self.base_url}/upload/image",
                files=files,
                data={"overwrite": "true"},
            )
            response.raise_for_status()
            data = response.json()
            return data["name"]

    async def _queue_prompt(self, workflow: dict) -> tuple[str, str]:
        """Queue a workflow for execution. Returns (prompt_id, client_id)."""
        client_id = str(uuid.uuid4())
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{self.base_url}/prompt",
                json={"prompt": workflow, "client_id": client_id},
            )
            response.raise_for_status()
            data = response.json()
            return data["prompt_id"], client_id

    async def _wait_for_completion(
        self, prompt_id: str, client_id: str, on_progress=None
    ) -> dict:
        """Connect via WebSocket and wait for prompt execution to complete."""
        async with websockets.connect(
            f"{self.ws_url}/ws?clientId={client_id}"
        ) as ws:
            while True:
                message = json.loads(await ws.recv())
                msg_type = message.get("type")

                if msg_type == "progress":
                    if on_progress:
                        value = message["data"]["value"]
                        max_val = message["data"]["max"]
                        await on_progress(value, max_val)

                elif msg_type == "executing":
                    data = message.get("data", {})
                    if data.get("node") is None and data.get("prompt_id") == prompt_id:
                        break

        # Fetch results from history
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(f"{self.base_url}/history/{prompt_id}")
            response.raise_for_status()
            return response.json().get(prompt_id, {})

    async def _download_image(
        self, filename: str, subfolder: str = "", folder_type: str = "output"
    ) -> bytes:
        """Download a generated image from ComfyUI."""
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(
                f"{self.base_url}/view",
                params={
                    "filename": filename,
                    "subfolder": subfolder,
                    "type": folder_type,
                },
            )
            response.raise_for_status()
            return response.content

    def _extract_output_images(self, history: dict) -> list[dict]:
        """Extract output image info from ComfyUI history result."""
        images = []
        outputs = history.get("outputs", {})
        for node_id, node_output in outputs.items():
            if "images" in node_output:
                for img in node_output["images"]:
                    images.append(img)
        return images

    async def generate_image(self, request: ImageGenerationRequest) -> bytes:
        """Generate or edit a single image via ComfyUI txt2img/img2img workflow."""
        from app.workflows.workflow_builder import build_txt2img_workflow, build_img2img_workflow

        seed = request.seed if request.seed is not None else self._random_seed()

        if request.base_image_b64:
            # img2img: upload base image first
            input_name = await self._upload_image(
                request.base_image_b64, f"input_{uuid.uuid4().hex[:8]}.png"
            )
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
            # txt2img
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

        prompt_id, client_id = await self._queue_prompt(workflow)
        history = await self._wait_for_completion(prompt_id, client_id)

        output_images = self._extract_output_images(history)
        if not output_images:
            raise RuntimeError("ComfyUI returned no output images")

        img_info = output_images[0]
        return await self._download_image(
            img_info["filename"],
            img_info.get("subfolder", ""),
            img_info.get("type", "output"),
        )

    async def generate_animation(
        self, request: AnimationGenerationRequest, on_progress=None
    ) -> list[bytes]:
        """Generate animation frames via ComfyUI AnimateDiff + ControlNet workflow."""
        from app.workflows.workflow_builder import build_animatediff_workflow
        from app.motion_presets.preset_manager import get_preset_poses_dir

        seed = request.seed if request.seed is not None else self._random_seed()

        # Upload base image to ComfyUI
        base_name = await self._upload_image(
            request.base_image_b64, f"base_{uuid.uuid4().hex[:8]}.png"
        )

        # Get pose images directory for the motion preset
        poses_dir = get_preset_poses_dir(request.motion_preset)

        # Upload pose images to ComfyUI input
        pose_folder = f"poses_{uuid.uuid4().hex[:8]}"
        pose_files = sorted(poses_dir.glob("*.png"))
        for pose_file in pose_files:
            pose_b64 = base64.b64encode(pose_file.read_bytes()).decode()
            await self._upload_image(pose_b64, f"{pose_folder}/{pose_file.name}")

        workflow = build_animatediff_workflow(
            prompt=request.prompt,
            negative_prompt=request.negative_prompt,
            base_image_name=base_name,
            pose_images_path=pose_folder,
            frame_count=request.frame_count,
            controlnet_strength=request.controlnet_strength,
            seed=seed,
            steps=request.steps,
            cfg_scale=request.cfg_scale,
            motion_module=request.motion_module,
            checkpoint=request.checkpoint,
        )

        prompt_id, client_id = await self._queue_prompt(workflow)
        history = await self._wait_for_completion(prompt_id, client_id, on_progress)

        output_images = self._extract_output_images(history)
        if not output_images:
            raise RuntimeError("ComfyUI returned no animation frames")

        # Download all output frames
        frames = []
        for img_info in sorted(output_images, key=lambda x: x["filename"]):
            frame_bytes = await self._download_image(
                img_info["filename"],
                img_info.get("subfolder", ""),
                img_info.get("type", "output"),
            )
            frames.append(frame_bytes)

        return frames

    async def check_health(self) -> dict:
        """Check if ComfyUI is reachable."""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(f"{self.base_url}/system_stats")
                response.raise_for_status()
                data = response.json()
                return {"available": True, "system_stats": data}
        except Exception as e:
            return {"available": False, "error": str(e)}

    async def get_capabilities(self) -> list[str]:
        return ["txt2img", "img2img", "animation"]

    async def get_available_models(self) -> list[str]:
        """Get available checkpoints from ComfyUI."""
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(f"{self.base_url}/object_info/CheckpointLoaderSimple")
                response.raise_for_status()
                data = response.json()
                ckpt_info = data.get("CheckpointLoaderSimple", {})
                inputs = ckpt_info.get("input", {}).get("required", {})
                ckpt_names = inputs.get("ckpt_name", [[]])[0]
                return list(ckpt_names) if isinstance(ckpt_names, (list, tuple)) else []
        except Exception:
            return []

    @staticmethod
    def _random_seed() -> int:
        import random
        return random.randint(0, 2**32 - 1)
