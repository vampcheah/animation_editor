"""Render OpenPose keypoints to pose images for ControlNet conditioning."""

from pathlib import Path

from PIL import Image, ImageDraw

# COCO-18 keypoint indices
KEYPOINT_NAMES = [
    "nose", "neck",
    "r_shoulder", "r_elbow", "r_wrist",
    "l_shoulder", "l_elbow", "l_wrist",
    "r_hip", "r_knee", "r_ankle",
    "l_hip", "l_knee", "l_ankle",
    "r_eye", "l_eye", "r_ear", "l_ear",
]

# Limb connections as (start_idx, end_idx) pairs
LIMB_PAIRS = [
    (0, 1),    # nose → neck
    (1, 2),    # neck → r_shoulder
    (2, 3),    # r_shoulder → r_elbow
    (3, 4),    # r_elbow → r_wrist
    (1, 5),    # neck → l_shoulder
    (5, 6),    # l_shoulder → l_elbow
    (6, 7),    # l_elbow → l_wrist
    (1, 8),    # neck → r_hip
    (8, 9),    # r_hip → r_knee
    (9, 10),   # r_knee → r_ankle
    (1, 11),   # neck → l_hip
    (11, 12),  # l_hip → l_knee
    (12, 13),  # l_knee → l_ankle
    (0, 14),   # nose → r_eye
    (0, 15),   # nose → l_eye
    (14, 16),  # r_eye → r_ear
    (15, 17),  # l_eye → l_ear
]

# Colors for each limb (RGB)
LIMB_COLORS = [
    (255, 0, 0),      # nose-neck: red
    (255, 85, 0),     # neck-r_shoulder
    (255, 170, 0),    # r_shoulder-r_elbow
    (255, 255, 0),    # r_elbow-r_wrist
    (170, 255, 0),    # neck-l_shoulder
    (85, 255, 0),     # l_shoulder-l_elbow
    (0, 255, 0),      # l_elbow-l_wrist
    (0, 255, 85),     # neck-r_hip
    (0, 255, 170),    # r_hip-r_knee
    (0, 255, 255),    # r_knee-r_ankle
    (0, 170, 255),    # neck-l_hip
    (0, 85, 255),     # l_hip-l_knee
    (0, 0, 255),      # l_knee-l_ankle
    (170, 0, 255),    # nose-r_eye
    (255, 0, 255),    # nose-l_eye
    (255, 0, 170),    # r_eye-r_ear
    (255, 0, 85),     # l_eye-l_ear
]

JOINT_COLOR = (255, 255, 255)


def render_pose_image(
    keypoints: list[list[float]],
    width: int = 512,
    height: int = 512,
    line_width: int = 4,
    joint_radius: int = 4,
) -> Image.Image:
    """Render a single pose frame from normalized keypoints.

    Args:
        keypoints: List of 18 [x, y] pairs, normalized 0-1.
                   Use [-1, -1] to mark invisible joints.
        width: Output image width.
        height: Output image height.
        line_width: Limb line thickness.
        joint_radius: Joint circle radius.

    Returns:
        PIL Image with black background and colored skeleton.
    """
    img = Image.new("RGB", (width, height), (0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Convert normalized coords to pixel coords
    pts = []
    for kp in keypoints:
        if len(kp) >= 2 and kp[0] >= 0 and kp[1] >= 0:
            pts.append((int(kp[0] * width), int(kp[1] * height)))
        else:
            pts.append(None)

    # Draw limbs
    for i, (start, end) in enumerate(LIMB_PAIRS):
        if pts[start] is not None and pts[end] is not None:
            color = LIMB_COLORS[i % len(LIMB_COLORS)]
            draw.line([pts[start], pts[end]], fill=color, width=line_width)

    # Draw joints
    for pt in pts:
        if pt is not None:
            x, y = pt
            draw.ellipse(
                [x - joint_radius, y - joint_radius,
                 x + joint_radius, y + joint_radius],
                fill=JOINT_COLOR,
            )

    return img


def render_pose_sequence(
    frames: list[list[list[float]]],
    width: int = 512,
    height: int = 512,
    output_dir: Path | None = None,
) -> list[Image.Image]:
    """Render a sequence of pose frames.

    Args:
        frames: List of keypoint frames, each with 18 [x, y] pairs.
        width: Output image width.
        height: Output image height.
        output_dir: If provided, save PNGs to this directory.

    Returns:
        List of PIL Images.
    """
    images = []
    for i, keypoints in enumerate(frames):
        img = render_pose_image(keypoints, width, height)
        images.append(img)
        if output_dir:
            output_dir.mkdir(parents=True, exist_ok=True)
            img.save(output_dir / f"pose_{i:04d}.png")
    return images
