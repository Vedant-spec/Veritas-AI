"""Downloads the research model weights into models/ and checks every file against a pinned checksum.

    python -m app.fetch_models          # about 1.5 GB; licences are listed in MODEL_OPTIONS.md
"""
from __future__ import annotations

import hashlib
import urllib.request
from pathlib import Path

from .research import COMMFOR, FACENET, GEND, MODELS

HF = "https://huggingface.co"
SOURCES = {
    GEND: (f"{HF}/yermandy/GenD_PE_L/resolve/4fd5a38cf071af2640d314110826ed5cd25cab88/model.safetensors", "e2367f8db3a6b76f8d5cc5857f1ed0ea0993b33c9e1f428d3b06e5ca95de2213"),
    COMMFOR: (f"{HF}/OwensLab/commfor-model-384/resolve/6076002bf0d9dd37537f965ee2f06f826c333b61/model.safetensors", "b89f36275f3bf5e2b040eee36597a8f19db051bff9a473a9cf7b2466284fb387"),
}
FACENET_URL = "https://github.com/timesler/facenet-pytorch/releases/download/v2.2.9/20180402-114759-vggface2.pt"
FACENET_PT_SHA = "281cebca8662831adb987a874bdcb36e73f5b1c6dc5ee5878f305e985625d99b"


def digest(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        while block := f.read(1 << 20):
            h.update(block)
    return h.hexdigest()


def download(url: str, path: Path, want: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_suffix(".part")
    print("downloading", url)
    urllib.request.urlretrieve(url, part)
    if digest(part) != want:
        part.unlink()
        raise SystemExit(f"checksum mismatch for {url}: nothing was installed")
    part.replace(path)


def recorded() -> dict[str, str]:
    sums = MODELS / "SHA256SUMS"
    lines = sums.read_text().splitlines() if sums.exists() else []
    return {name.lstrip("*"): value for value, name in (line.split(maxsplit=1) for line in lines if line)}


def main() -> None:
    sums = recorded()
    for name, (url, want) in SOURCES.items():
        path = MODELS / name
        if not (path.exists() and digest(path) == want):
            download(url, path, want)
        sums[name] = want
    face = MODELS / FACENET
    if not (face.exists() and sums.get(FACENET) == digest(face)):
        import torch
        from safetensors.torch import save_file

        original = face.with_suffix(".pt")
        download(FACENET_URL, original, FACENET_PT_SHA)
        # An old pickle format. Loading it is safe only because the checksum above pins the exact
        # file, whose contents were inspected: it references tensor types and nothing else.
        weights = torch.load(original, map_location="cpu", weights_only=False)
        save_file({k: v.contiguous() for k, v in weights.items()}, str(face))
        original.unlink()
        sums[FACENET] = digest(face)
    (MODELS / "SHA256SUMS").write_text("".join(f"{v} *{k}\n" for k, v in sorted(sums.items())), newline="\n")
    print("models ready in", MODELS)


if __name__ == "__main__":
    main()
