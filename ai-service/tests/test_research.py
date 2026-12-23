"""Runs only where the model weights and enough memory are present."""
import numpy as np
import pytest

from app import faces, research

pytestmark = pytest.mark.skipif(
    not (research.MODELS / research.GEND).exists() or not faces.available(), reason="model weights not downloaded"
)


def test_checksum_mismatch_is_refused(tmp_path, monkeypatch):
    (tmp_path / "x.safetensors").write_bytes(b"tampered")
    (tmp_path / "SHA256SUMS").write_text("0" * 64 + " *x.safetensors\n")
    monkeypatch.setattr(research, "MODELS", tmp_path)
    with pytest.raises(RuntimeError):
        research.verify("x.safetensors")


def test_genuine_photo_scores_low_and_matches_itself():
    photo = pytest.importorskip("skimage.data").astronaut()
    verdict = research.ResearchDetector().analyze(b"", [photo])
    assert verdict.score < 35
    brighter = np.clip(photo.astype(int) + 30, 0, 255).astype(np.uint8)
    assert research.similarity(photo, brighter) > 80
    assert research.similarity(photo, np.zeros_like(photo)) is None
