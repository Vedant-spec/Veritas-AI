"""Decoding and measurable file checks. These are real measurements, not manipulation detection."""
from __future__ import annotations

import io
import tempfile
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError

Image.MAX_IMAGE_PIXELS = 40_000_000
MAX_FRAMES = 12


class DecodeError(ValueError):
    pass


def check(name: str, value: object) -> dict:
    return {"name": name, "value": str(value)}


def _sharpness(rgb: np.ndarray) -> float:
    return float(cv2.Laplacian(cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY), cv2.CV_64F).var())


def decode_image(data: bytes) -> tuple[list[np.ndarray], list[dict]]:
    try:
        with Image.open(io.BytesIO(data)) as img:
            fmt, size, has_exif = img.format, img.size, bool(img.getexif())
            rgb = np.asarray(img.convert("RGB"))
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as exc:
        raise DecodeError("cannot decode image") from exc
    return [rgb], [
        check("Format", fmt),
        check("Dimensions", f"{size[0]} x {size[1]}"),
        check("Camera metadata (EXIF)", "present" if has_exif else "absent (common for web images; not evidence of manipulation)"),
        check("Sharpness (Laplacian variance)", f"{_sharpness(rgb):.1f}"),
    ]


def decode_video(data: bytes) -> tuple[list[np.ndarray], list[int], list[dict]]:
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "input"
        path.write_bytes(data)
        cap = cv2.VideoCapture(str(path))
        try:
            total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            fps = cap.get(cv2.CAP_PROP_FPS)
            fps = fps if 0 < fps < 1000 else 25.0
            # Browser-recorded WEBM often reports no frame count; sample every half second instead.
            step = max(1, total // MAX_FRAMES) if total > 0 else max(1, int(fps // 2))
            frames, stamps, index = [], [], 0
            while len(frames) < MAX_FRAMES and index < 100_000 and cap.grab():
                if index % step == 0:
                    ok, bgr = cap.retrieve()
                    if ok:
                        if bgr.shape[0] * bgr.shape[1] > 40_000_000:
                            raise DecodeError("video frame too large")
                        frames.append(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB))
                        stamps.append(int(index / fps * 1000))
                index += 1
        finally:
            cap.release()
    if not frames:
        raise DecodeError("cannot decode video")
    height, width = frames[0].shape[:2]
    return frames, stamps, [
        check("Dimensions", f"{width} x {height}"),
        check("Frame rate", f"{fps:.2f} fps"),
        check("Reported frame count", total if total > 0 else "not reported"),
        check("Frames sampled", len(frames)),
    ]


def thumbnail_jpeg(rgb: np.ndarray, width: int = 480) -> bytes:
    img = Image.fromarray(rgb)
    img.thumbnail((width, width))
    out = io.BytesIO()
    img.save(out, "JPEG", quality=80)
    return out.getvalue()
