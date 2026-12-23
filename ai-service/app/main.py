from __future__ import annotations

import base64
import hashlib
import os
import secrets

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile

from . import faces
from .detectors import load_detector
from .provenance import inspect
from .media import DecodeError, check, decode_image, decode_video, thumbnail_jpeg

MAX_BYTES = 110 * 1024 * 1024

detector = load_detector()
app = FastAPI(title="VERITAS AI inference service", version="0.1.0")


def authorize(authorization: str = Header(default="")) -> None:
    token = os.environ.get("AI_SERVICE_TOKEN", "")
    if len(token) < 32 or not secrets.compare_digest(authorization.encode(), f"Bearer {token}".encode()):
        raise HTTPException(401, "unauthorized")


def read(upload: UploadFile) -> bytes:
    data = upload.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "file too large")
    return data


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "mode": detector.mode}


# Plain `def` endpoints run in a thread pool, so decoding does not block the event loop.
@app.post("/v1/analyze", dependencies=[Depends(authorize)])
def analyze(file: UploadFile = File(...), kind: str = Form(...), mime: str = Form("")) -> dict:
    data = read(file)
    try:
        if kind == "image":
            frames, checks = decode_image(data)
            stamps: list[int] = []
        elif kind == "video":
            frames, stamps, checks = decode_video(data)
        else:
            raise HTTPException(400, "kind must be image or video")
    except DecodeError as exc:
        raise HTTPException(422, str(exc)) from exc
    result = detector.analyze(data, frames)
    provenance = inspect(data, mime or file.content_type or "", kind)
    if faces.available():
        counts = [len(faces.find(f)) for f in frames]
        checks = checks + [check("Faces found", max(counts))]
    return {
        "model": detector.info,
        "score": result.score,
        "confidence": result.confidence,
        "findings": [s.__dict__ for s in result.signals],
        "provenance": provenance,
        "file_checks": checks + [check("Size", f"{len(data)} bytes")],
        "limitations": detector.limitations,
        "frames": [
            {"index": i, "timestamp_ms": stamps[i], "score": result.frame_scores[i], "image_b64": base64.b64encode(thumbnail_jpeg(f)).decode()}
            for i, f in enumerate(frames if kind == "video" else [])
        ],
    }


@app.post("/v1/compare", dependencies=[Depends(authorize)])
def compare(capture: UploadFile = File(...), reference: UploadFile = File(...), turn: UploadFile | None = File(None), direction: str = Form("")) -> dict:
    a, b = read(capture), read(reference)
    c = read(turn) if turn else None
    try:
        first = decode_image(a)[0][0]
        second = decode_image(b)[0][0]
        third = decode_image(c)[0][0] if c else None
    except DecodeError as exc:
        raise HTTPException(422, str(exc)) from exc
    def signal(title: str, detail: str, severity: str = "warning") -> dict:
        return {"title": title, "detail": detail, "severity": severity}

    signals = []
    if detector.mode == "demo":
        score: int | None = int.from_bytes(hashlib.sha256(a + b).digest()[:2], "big") % 101
        signals.append(signal("Face comparison not performed", "The similarity value is synthetic. Compare the two images by eye."))
        limits = ["DEMO MODE: no face recognition model compared these images."]
    else:
        from . import research

        score = research.similarity(first, second)
        signals.append(
            signal("Faces compared by model", "Higher means more alike. No pass mark has been validated, so compare the images yourself.", "info")
            if score is not None else signal("Faces could not be compared", "A face was not found in both images.", "critical")
        )
        limits = [
            "The comparison model has not been evaluated on selfie-to-ID-photo matching or across demographic groups.",
        ]
    liveness = "not_performed"
    if faces.available():
        straight, document = faces.find(first), faces.find(second)
        for label, found in (("live photo", straight), ("reference image", document)):
            signals.append(signal(f"Faces in the {label}: {len(found)}", "Found by face detection.", "info" if len(found) == 1 else "critical"))
        if third is not None and direction in ("left", "right"):
            passed, reason = faces.head_turn(straight, faces.find(third), direction)
            liveness = "passed" if passed else "failed"
            signals.append(signal(f"Head-turn check {liveness}", reason, "info" if passed else "critical"))
    if liveness == "not_performed":
        signals.append(signal("Head-turn check not performed", "No liveness evidence was gathered."))
    # Whether each photo itself looks manipulated. Placeholder scores are never reported here.
    photo_checks = None
    if detector.mode != "demo":
        photo_checks = {"capture": detector.analyze(a, [first]).score, "reference": detector.analyze(b, [second]).score}
    return {
        "model": detector.info,
        "photo_checks": photo_checks,
        "similarity": score,
        "liveness": liveness,
        "signals": signals,
        "limitations": [
            *limits,
            "The head-turn check is basic. A replayed video, a mask or a real-time deepfake can pass it.",
        ],
    }
