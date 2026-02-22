"""Load and manage motion presets for animation generation."""

import json
from pathlib import Path

from app.motion_presets.renderer import render_pose_sequence

PRESETS_DIR = Path(__file__).parent / "presets"


def list_presets() -> list[dict]:
    """Return metadata for all available motion presets."""
    presets = []
    for preset_dir in sorted(PRESETS_DIR.iterdir()):
        meta_path = preset_dir / "metadata.json"
        if meta_path.exists():
            meta = json.loads(meta_path.read_text())
            meta["id"] = preset_dir.name
            presets.append(meta)
    return presets


def get_preset(preset_id: str) -> dict | None:
    """Get metadata for a single preset."""
    meta_path = PRESETS_DIR / preset_id / "metadata.json"
    if not meta_path.exists():
        return None
    meta = json.loads(meta_path.read_text())
    meta["id"] = preset_id
    return meta


def get_preset_keypoints(preset_id: str) -> list[list[list[float]]] | None:
    """Load raw keypoint frames for a preset.

    Returns list of frames, each frame is 18 [x, y] normalized pairs.
    """
    kp_path = PRESETS_DIR / preset_id / "keypoints.json"
    if not kp_path.exists():
        return None
    return json.loads(kp_path.read_text())


def get_preset_poses_dir(preset_id: str) -> Path:
    """Get the directory where rendered pose images are stored."""
    return PRESETS_DIR / preset_id / "poses"


def interpolate_keypoints(
    frames: list[list[list[float]]], target_count: int
) -> list[list[list[float]]]:
    """Interpolate keypoint frames to match a target frame count.

    Uses linear interpolation between existing frames.
    """
    if len(frames) == target_count:
        return frames
    if len(frames) == 0:
        return []
    if target_count <= 1:
        return [frames[0]]

    result = []
    for i in range(target_count):
        t = i / (target_count - 1) * (len(frames) - 1)
        idx = int(t)
        frac = t - idx

        if idx >= len(frames) - 1:
            result.append(frames[-1])
        else:
            frame_a = frames[idx]
            frame_b = frames[idx + 1]
            interpolated = []
            for kp_a, kp_b in zip(frame_a, frame_b):
                if kp_a[0] < 0 or kp_b[0] < 0:
                    interpolated.append([-1.0, -1.0])
                else:
                    x = kp_a[0] + (kp_b[0] - kp_a[0]) * frac
                    y = kp_a[1] + (kp_b[1] - kp_a[1]) * frac
                    interpolated.append([x, y])
            result.append(interpolated)

    return result


def ensure_pose_images(
    preset_id: str, width: int = 512, height: int = 512, frame_count: int | None = None
) -> Path:
    """Ensure rendered pose images exist for a preset.

    Renders them on-demand if missing. Returns the poses directory.
    """
    keypoints = get_preset_keypoints(preset_id)
    if keypoints is None:
        raise ValueError(f"Unknown motion preset: {preset_id}")

    if frame_count and frame_count != len(keypoints):
        keypoints = interpolate_keypoints(keypoints, frame_count)

    poses_dir = get_preset_poses_dir(preset_id)

    # Check if we need to re-render
    size_tag = poses_dir / f".rendered_{width}x{height}_{len(keypoints)}f"
    if size_tag.exists():
        return poses_dir

    # Clean old renders
    if poses_dir.exists():
        for f in poses_dir.glob("*.png"):
            f.unlink()

    render_pose_sequence(keypoints, width, height, output_dir=poses_dir)

    # Write size tag
    size_tag.write_text("")

    return poses_dir
