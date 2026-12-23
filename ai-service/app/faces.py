"""Face finding with MTCNN (weights ship inside the facenet-pytorch package).

This locates faces and estimates how far a head is turned. It does not recognise people and
does not judge whether an image is manipulated."""
from __future__ import annotations

from functools import lru_cache

import numpy as np
from PIL import Image

FRONTAL = 0.18  # |yaw| below this counts as facing the camera
TURNED = 0.30  # |yaw| above this counts as a deliberate turn


@lru_cache(maxsize=1)
def _model():
    try:
        import torch
        from facenet_pytorch import MTCNN
    except ImportError:  # optional dependency: callers report "not performed"
        return None
    original = torch.load
    # The bundled weights predate torch's zip format, which the safe loader rejects. They come from
    # the installed package, never from user input; the relaxed loader is restored immediately.
    torch.load = lambda *a, **k: original(*a, **{**k, "weights_only": False})
    try:
        return MTCNN(keep_all=True, device="cpu")
    finally:
        torch.load = original


def available() -> bool:
    return _model() is not None


def find(rgb: np.ndarray) -> list[np.ndarray]:
    """Five landmarks per confident face: left eye, right eye, nose, mouth corners (image coordinates)."""
    img = Image.fromarray(rgb)
    img.thumbnail((960, 960))
    _, probabilities, landmarks = _model().detect(img, landmarks=True)
    if landmarks is None:
        return []
    return [points for p, points in zip(probabilities, landmarks) if p is not None and p >= 0.95]


def yaw(points: np.ndarray) -> float:
    """Nose offset from the midpoint between the eyes, in eye-distances. Positive: toward image right,
    which in an unmirrored photo means the person turned to their own left."""
    left, right, nose = points[0], points[1], points[2]
    span = float(np.linalg.norm(right - left))
    return float((nose[0] - (left[0] + right[0]) / 2) / span) if span else 0.0


def head_turn(straight: list[np.ndarray], turned: list[np.ndarray], direction: str) -> tuple[bool, str]:
    if len(straight) != 1 or len(turned) != 1:
        return False, "Exactly one face must be visible in both photos."
    if abs(yaw(straight[0])) > FRONTAL:
        return False, "The first photo was not facing the camera."
    offset = yaw(turned[0]) * (1 if direction == "left" else -1)
    if offset < TURNED:
        return False, f"The head was not turned far enough to the {direction}."
    return True, f"The head was turned to the {direction} as asked."
