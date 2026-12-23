"""Pretrained research models. They give a signal, not proof: none has been evaluated on this
project's own data, and published results fall sharply on media circulating online.

Weights are read from safetensors files, checked against models/SHA256SUMS. No downloaded code is run.
"""
from __future__ import annotations

import hashlib
import os
import threading
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from . import faces
from .detectors import Detector, Signal, Verdict

MODELS = Path(os.environ.get("MODEL_DIR", Path(__file__).resolve().parents[1] / "models"))
GEND, COMMFOR, FACENET = "gend/model.safetensors", "commfor/model.safetensors", "facenet/vggface2.safetensors"

# One inference at a time: the models are large and this is memory-bound, not I/O-bound.
_lock = threading.Lock()


def verify(name: str) -> Path:
    path = MODELS / name
    expected = dict(reversed(line.split(maxsplit=1)) for line in (MODELS / "SHA256SUMS").read_text().splitlines() if line)
    want = expected.get("*" + name) or expected.get(name)
    digest = hashlib.sha256()
    with path.open("rb") as f:
        while block := f.read(1 << 20):
            digest.update(block)
    if want != digest.hexdigest():
        raise RuntimeError(f"model file {name} is missing from SHA256SUMS or does not match it")
    return path


def _weights(name: str) -> dict:
    from safetensors.torch import load_file

    return load_file(verify(name))


@lru_cache(maxsize=1)
def _face_model():
    """GenD (PE-L): a ViT with a two-class linear head on the normalised features."""
    import timm
    import torch

    weights = _weights(GEND)
    backbone = timm.create_model("vit_pe_core_large_patch14_336", pretrained=False, dynamic_img_size=True)
    config = timm.data.resolve_model_data_config(backbone)
    config["input_size"] = (3, 224, 224)  # as the authors run it
    transform = timm.data.create_transform(**config, is_training=False)
    backbone.head = torch.nn.Identity()
    prefix = "feature_extractor.backbone."
    backbone.load_state_dict({k[len(prefix):]: v for k, v in weights.items() if k.startswith(prefix)}, assign=True)
    weight, bias = weights["model.linear.weight"], weights["model.linear.bias"]
    backbone.eval()

    def run(face: np.ndarray) -> float:
        with torch.inference_mode():
            features = torch.nn.functional.normalize(backbone(transform(Image.fromarray(face))[None]), dim=1)
            return float(torch.nn.functional.linear(features, weight, bias).softmax(1)[0, 1])  # class 1: fake

    return run


@lru_cache(maxsize=1)
def _generated_model():
    """Community Forensics ViT-S: one logit, higher means generated."""
    import timm
    import torch
    from torchvision import transforms

    model = timm.create_model("vit_small_patch16_384", pretrained=False, num_classes=1)
    model.load_state_dict({k.removeprefix("vit."): v for k, v in _weights(COMMFOR).items()}, assign=True)
    model.eval()
    transform = transforms.Compose([
        transforms.Resize(440), transforms.CenterCrop(384), transforms.ToTensor(),
        transforms.Normalize((0.485, 0.456, 0.406), (0.229, 0.224, 0.225)),
    ])

    def run(rgb: np.ndarray) -> float:
        with torch.inference_mode():
            return float(torch.sigmoid(model(transform(Image.fromarray(rgb))[None]))[0, 0])

    return run


@lru_cache(maxsize=1)
def _identity_model():
    import torch
    from facenet_pytorch import InceptionResnetV1

    model = InceptionResnetV1()
    model.load_state_dict({k: v for k, v in _weights(FACENET).items() if not k.startswith("logits.")})
    model.eval()

    def run(crop: np.ndarray):
        with torch.inference_mode():
            tensor = (torch.from_numpy(crop.copy()).permute(2, 0, 1).float() - 127.5) / 128.0
            return model(tensor[None])[0]

    return run


# Five-point template used by the GenD authors to align a face before classification.
_TEMPLATE = np.array([[0.34, 0.46], [0.66, 0.46], [0.5, 0.64], [0.37, 0.82], [0.63, 0.82]], dtype=np.float32)


def align(rgb: np.ndarray, landmarks: np.ndarray, size: int = 256, scale: float = 1.3) -> np.ndarray:
    target = (_TEMPLATE * size + size * (scale - 1) / 2) / scale
    matrix = cv2.estimateAffinePartial2D(landmarks.astype(np.float32), target.astype(np.float32), method=cv2.LMEDS)[0]
    return cv2.warpAffine(rgb, matrix, (size, size), flags=cv2.INTER_LINEAR)


def largest_face(rgb: np.ndarray):
    """Landmarks in full-image coordinates, and how many faces were found."""
    found = faces.find(rgb)
    if not found:
        return None, 0
    shrink = min(1.0, 960 / max(rgb.shape[:2]))  # faces.find works on a copy capped at 960 px
    best = max(found, key=lambda p: float(np.ptp(p[:, 0]) * np.ptp(p[:, 1])))
    return best / shrink, len(found)


def similarity(first: np.ndarray, second: np.ndarray) -> int | None:
    """Cosine similarity of face embeddings as 0-100, or None unless both images show a face."""
    crops = []
    for rgb in (first, second):
        with _lock:
            points, _ = largest_face(rgb)
        if points is None:
            return None
        crops.append(align(rgb, points, size=160, scale=1.15))
    with _lock:
        run = _identity_model()
        cosine = float(run(crops[0]) @ run(crops[1]))
    return round(max(0.0, min(1.0, cosine)) * 100)


class ResearchDetector(Detector):
    name = "gend-pe-l+community-forensics"
    version = "2026.12"
    mode = "research"
    limitations = [
        "Research models that have not been evaluated on this project's own data.",
        "The scores are model outputs, not calibrated probabilities that the file is fake.",
        "Published tests show such detectors miss many fakes found online and can flag genuine files.",
        "The face model looks for swapped or reenacted faces; the other for wholly generated pictures. "
        "Neither covers audio, and edits of other kinds may be missed.",
    ]

    def __init__(self) -> None:
        for name in (GEND, COMMFOR, FACENET):
            verify(name)  # fail at start-up, not on the first upload
        if not faces.available():
            raise RuntimeError("face detection is required for MODEL_MODE=research")

    def analyze(self, digest_source: bytes, frames: list[np.ndarray]) -> Verdict:
        face_scores: list[float | None] = []
        generated: list[float] = []
        most_faces = 0
        for rgb in frames:
            with _lock:
                points, count = largest_face(rgb)
                face_scores.append(_face_model()(align(rgb, points)) if points is not None else None)
                generated.append(_generated_model()(rgb))
            most_faces = max(most_faces, count)
        seen = [s for s in face_scores if s is not None]
        face = float(np.mean(seen)) if seen else None
        whole = float(np.mean(generated))
        overall = max(face or 0.0, whole)

        def level(p: float) -> str:
            return "critical" if p >= 0.7 else "warning" if p >= 0.35 else "info"

        signals = []
        if face is None:
            signals.append(Signal("Face manipulation not assessed", "No face was found, so the face model was not used."))
        else:
            where = f" across {len(seen)} frames" if len(frames) > 1 else ""
            signals.append(Signal(f"Face manipulation model: {round(face * 100)}/100", f"Looks for swapped or reenacted faces. Applied to the largest face{where}.", level(face)))
            if most_faces > 1:
                signals.append(Signal("Several faces present", "Only the largest face in each image was assessed.", "warning"))
        signals.append(Signal(f"Generated-image model: {round(whole * 100)}/100", "Looks for pictures made wholly by an image generator.", level(whole)))
        signals.append(Signal("How the overall score is formed", "It is the higher of the two model scores."))
        frame_scores = [round(max(f or 0.0, g) * 100) for f, g in zip(face_scores, generated)]
        return Verdict(round(overall * 100), None, signals, frame_scores)
