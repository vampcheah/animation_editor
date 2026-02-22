"""Load ComfyUI workflow templates and inject parameters."""

import copy
import json
from pathlib import Path
from typing import Optional

WORKFLOW_DIR = Path(__file__).parent


def _load_template(name: str) -> dict:
    """Load a workflow template JSON file."""
    path = WORKFLOW_DIR / f"{name}.json"
    with open(path) as f:
        return json.load(f)


def build_txt2img_workflow(
    prompt: str,
    negative_prompt: str = "",
    width: int = 512,
    height: int = 512,
    seed: int = 0,
    steps: int = 20,
    cfg_scale: float = 7.0,
    checkpoint: Optional[str] = None,
) -> dict:
    """Build a txt2img workflow with injected parameters."""
    wf = copy.deepcopy(_load_template("txt2img"))

    # Checkpoint
    if checkpoint:
        wf["1"]["inputs"]["ckpt_name"] = checkpoint

    # Prompts
    wf["2"]["inputs"]["text"] = prompt
    wf["3"]["inputs"]["text"] = negative_prompt

    # Latent image dimensions
    wf["4"]["inputs"]["width"] = width
    wf["4"]["inputs"]["height"] = height

    # Sampler
    wf["5"]["inputs"]["seed"] = seed
    wf["5"]["inputs"]["steps"] = steps
    wf["5"]["inputs"]["cfg"] = cfg_scale

    return wf


def build_img2img_workflow(
    prompt: str,
    negative_prompt: str = "",
    input_image_name: str = "",
    denoise_strength: float = 0.75,
    width: int = 512,
    height: int = 512,
    seed: int = 0,
    steps: int = 20,
    cfg_scale: float = 7.0,
    checkpoint: Optional[str] = None,
) -> dict:
    """Build an img2img workflow with injected parameters."""
    wf = copy.deepcopy(_load_template("img2img"))

    # Checkpoint
    if checkpoint:
        wf["1"]["inputs"]["ckpt_name"] = checkpoint

    # Prompts
    wf["2"]["inputs"]["text"] = prompt
    wf["3"]["inputs"]["text"] = negative_prompt

    # Input image (filename in ComfyUI's input directory)
    wf["4"]["inputs"]["image"] = input_image_name

    # Sampler
    wf["6"]["inputs"]["seed"] = seed
    wf["6"]["inputs"]["steps"] = steps
    wf["6"]["inputs"]["cfg"] = cfg_scale
    wf["6"]["inputs"]["denoise"] = denoise_strength

    return wf


def build_animatediff_workflow(
    prompt: str,
    negative_prompt: str = "",
    base_image_name: str = "",
    pose_images_path: str = "",
    frame_count: int = 16,
    controlnet_strength: float = 0.8,
    seed: int = 0,
    steps: int = 20,
    cfg_scale: float = 7.0,
    motion_module: Optional[str] = None,
    checkpoint: Optional[str] = None,
) -> dict:
    """Build an AnimateDiff + ControlNet workflow with injected parameters."""
    wf = copy.deepcopy(_load_template("animatediff_controlnet"))

    # Checkpoint
    if checkpoint:
        wf["1"]["inputs"]["ckpt_name"] = checkpoint

    # Motion module
    if motion_module:
        wf["2"]["inputs"]["model_name"] = motion_module

    # Context options
    wf["3"]["inputs"]["context_length"] = frame_count

    # Prompts
    wf["4"]["inputs"]["text"] = prompt
    wf["5"]["inputs"]["text"] = negative_prompt

    # Base/reference image
    wf["7"]["inputs"]["image"] = base_image_name

    # Pose image sequence directory
    wf["8"]["inputs"]["directory"] = pose_images_path

    # ControlNet strength
    wf["9"]["inputs"]["strength"] = controlnet_strength

    # Latent dimensions and batch size (= frame count)
    wf["10"]["inputs"]["batch_size"] = frame_count

    # Sampler
    wf["11"]["inputs"]["seed"] = seed
    wf["11"]["inputs"]["steps"] = steps
    wf["11"]["inputs"]["cfg"] = cfg_scale

    return wf
