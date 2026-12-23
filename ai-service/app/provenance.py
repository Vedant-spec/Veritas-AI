"""Where a file says it came from. These are facts recorded inside the file, not a detector:
metadata is easy to remove or forge, and its absence means nothing."""
from __future__ import annotations

import io
import json
import re

from PIL import ExifTags, Image

try:
    import c2pa
except ImportError:  # pragma: no cover - reported to the user as "not checked"
    c2pa = None

AI_TOOLS = re.compile(r"midjourney|dall[\W_]?e|stable[\W_]?diffusion|firefly|imagen|comfyui|automatic1111|novelai|leonardo\.ai|sora|runway|synthesia|heygen|faceswap|deepfacelab", re.I)
EDITORS = re.compile(r"photoshop|lightroom|gimp|snapseed|pixlr|canva|picsart|facetune|after effects|premiere|capcut|davinci", re.I)
AI_SOURCE = (b"trainedAlgorithmicMedia", b"compositeWithTrainedAlgorithmicMedia")


def _clip(value: object) -> str:
    return re.sub(r"[^\x20-\x7e]", "?", str(value))[:200]


def _content_credentials(data: bytes, mime: str) -> dict:
    if c2pa is None:
        return {"status": "not_checked", "detail": "The Content Credentials library is not installed."}
    try:
        # Never follow a manifest URL taken from an uploaded file.
        context = c2pa.Context(c2pa.Settings.from_dict({"verify": {"remote_manifest_fetch": False}}))
        with c2pa.Reader(mime, io.BytesIO(data), context=context) as reader:
            store = json.loads(reader.json())
            state = str(reader.get_validation_state() or "Unknown")
    except Exception as exc:  # the library raises its own family of errors
        if "ManifestNotFound" in f"{type(exc).__name__} {exc}":
            return {"status": "absent", "detail": "No Content Credentials in this file. Most files have none."}
        return {"status": "unreadable", "detail": "Content Credentials could not be read."}
    active = store.get("manifests", {}).get(store.get("active_manifest", ""), {})
    signer = active.get("signature_info", {}).get("issuer", "unknown signer")
    tool = active.get("claim_generator") or ", ".join(g.get("name", "") for g in active.get("claim_generator_info", []))
    actions = [a.get("action", "") for x in active.get("assertions", []) if x.get("label", "").startswith("c2pa.actions") for a in x.get("data", {}).get("actions", [])]
    detail = {
        "Trusted": "Signed, intact, and the signer is on a trust list.",
        "Valid": "Signed and intact, but the signer's identity has not been checked against a trust list.",
        "Invalid": "Credentials are present but FAIL validation: the file or the record was changed after signing.",
    }.get(state, "Credentials are present.")
    return {
        "status": {"Trusted": "trusted", "Valid": "valid", "Invalid": "invalid"}.get(state, "unreadable"),
        "detail": detail,
        "signer": _clip(signer),
        "tool": _clip(tool or "not stated"),
        "actions": [_clip(a) for a in actions][:10],
        "declares_ai": any(marker.decode() in json.dumps(store) for marker in AI_SOURCE),
    }


def _image_metadata(data: bytes) -> list[dict]:
    found: list[dict] = []
    with Image.open(io.BytesIO(data)) as img:
        exif = img.getexif()
        tags = {ExifTags.TAGS.get(k, str(k)): v for k, v in exif.items()}
        for key, label in (("Make", "Camera make"), ("Model", "Camera model"), ("Software", "Software"), ("DateTime", "Modified")):
            if tags.get(key):
                found.append({"name": label, "value": _clip(tags[key])})
        # PNG text chunks: image generators commonly store their prompt here.
        for key, value in (getattr(img, "text", None) or {}).items():
            if key.lower() in {"parameters", "prompt", "workflow", "software", "comment", "description"}:
                found.append({"name": f"Embedded text: {_clip(key)}", "value": _clip(value)})
    return found


def inspect(data: bytes, mime: str, kind: str) -> dict:
    credentials = _content_credentials(data, mime)
    metadata = _image_metadata(data) if kind == "image" else []
    text = " ".join(m["value"] for m in metadata)
    hints: list[dict] = []

    def hint(title: str, detail: str, severity: str) -> None:
        hints.append({"title": title, "detail": detail, "severity": severity})

    if credentials.get("status") == "invalid":
        hint("Content Credentials do not validate", credentials["detail"], "critical")
    generator_chunk = any(m["name"] in ("Embedded text: parameters", "Embedded text: workflow") for m in metadata)
    if credentials.get("declares_ai") or any(marker in data for marker in AI_SOURCE):
        hint("File declares itself AI-generated", "Its own metadata says it was made wholly or partly by a generative model.", "critical")
    elif generator_chunk or AI_TOOLS.search(text) or AI_TOOLS.search(credentials.get("tool", "")):
        hint("Signs of an AI generation tool", "Metadata names, or is laid out like that of, an image or video generator.", "warning")
    if EDITORS.search(text):
        hint("Saved by editing software", "Editing is common and legitimate; it does not show what was changed.", "info")
    if not hints:
        hint("No origin clues found", "This is not evidence that the file is genuine: metadata is often removed on upload.", "info")
    return {"credentials": credentials, "metadata": metadata[:20], "hints": hints}
