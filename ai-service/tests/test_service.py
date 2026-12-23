import io
import os

os.environ["AI_SERVICE_TOKEN"] = "t" * 40

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app import detectors
from app.main import app

client = TestClient(app)
AUTH = {"Authorization": "Bearer " + "t" * 40}


def jpeg(color=(10, 120, 200)) -> bytes:
    out = io.BytesIO()
    Image.new("RGB", (64, 48), color).save(out, "JPEG")
    return out.getvalue()


def analyze(data: bytes, kind="image", headers=AUTH):
    return client.post("/v1/analyze", files={"file": ("x", data)}, data={"kind": kind}, headers=headers)


def test_requires_token():
    assert analyze(jpeg(), headers={}).status_code == 401
    assert analyze(jpeg(), headers={"Authorization": "Bearer wrong"}).status_code == 401


def test_image_result_is_deterministic_and_labelled_demo():
    first, second = analyze(jpeg()).json(), analyze(jpeg()).json()
    assert first == second
    assert first["model"]["mode"] == "demo"
    assert first["confidence"] is None
    assert "DEMO MODE" in first["limitations"][0]
    assert 0 <= first["score"] <= 100


def test_rejects_undecodable_data():
    assert analyze(b"not an image").status_code == 422
    assert analyze(b"not a video", "video").status_code == 422


def test_video_frames_are_really_extracted(tmp_path):
    path = str(tmp_path / "v.mp4")
    writer = cv2.VideoWriter(path, cv2.VideoWriter_fourcc(*"mp4v"), 10, (64, 48))
    for i in range(30):
        writer.write(np.full((48, 64, 3), i * 8, dtype=np.uint8))
    writer.release()
    body = analyze(open(path, "rb").read(), "video").json()
    assert 2 <= len(body["frames"]) <= 12
    assert body["frames"][1]["timestamp_ms"] > 0


def test_compare_never_claims_liveness():
    r = client.post("/v1/compare", files={"capture": ("a", jpeg()), "reference": ("b", jpeg())}, headers=AUTH)
    assert r.json()["liveness"] == "not_performed"


def test_production_mode_fails_closed(monkeypatch):
    monkeypatch.setenv("MODEL_MODE", "production")
    with pytest.raises(RuntimeError):
        detectors.load_detector()
