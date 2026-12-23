"""Detector interface and the demo implementation.

To integrate a trained model, subclass `Detector`, set mode = "production", and register it in
`load_detector`. Nothing else in the service or the web application needs to change.
"""
from __future__ import annotations

import hashlib
import os
from abc import ABC, abstractmethod
from dataclasses import dataclass

import numpy as np


@dataclass(frozen=True)
class Signal:
    title: str
    detail: str
    severity: str = "info"  # info | warning | critical


@dataclass(frozen=True)
class Verdict:
    score: int
    confidence: float | None
    signals: list[Signal]
    frame_scores: list[int]


class Detector(ABC):
    name: str
    version: str
    mode: str
    limitations: list[str]

    @abstractmethod
    def analyze(self, digest_source: bytes, frames: list[np.ndarray]) -> Verdict: ...

    @property
    def info(self) -> dict:
        return {"name": self.name, "version": self.version, "mode": self.mode}


def _number(seed: bytes, salt: str, modulo: int) -> int:
    return int.from_bytes(hashlib.sha256(seed + salt.encode()).digest()[:4], "big") % modulo


class DemoDetector(Detector):
    """Deterministic placeholder. It does NOT inspect content for manipulation."""

    name = "veritas-demo"
    version = "0.1.0"
    mode = "demo"
    limitations = [
        "DEMO MODE: the score is derived from a hash of the file, not from its visual content.",
        "No deepfake classifier is installed, so this result has no detection value.",
        "Real detectors also produce false positives and false negatives, especially on compressed, "
        "small or poorly lit media and on manipulation methods absent from their training data.",
    ]

    def analyze(self, digest_source: bytes, frames: list[np.ndarray]) -> Verdict:
        score = _number(digest_source, "score", 101)
        frame_scores = [max(0, min(100, score + _number(digest_source, f"f{i}", 21) - 10)) for i in range(len(frames))]
        severity = "critical" if score >= 70 else "warning" if score >= 35 else "info"
        signals = [
            Signal("Synthetic demo score", "This value demonstrates the workflow only. It says nothing about the file.", severity),
            Signal("Manipulation analysis not performed", "No model examined facial detail, blending or temporal consistency."),
        ]
        return Verdict(score, None, signals, frame_scores)


def load_detector() -> Detector:
    mode = os.environ.get("MODEL_MODE", "demo")
    if mode == "demo":
        return DemoDetector()
    if mode == "research":
        from .research import ResearchDetector

        return ResearchDetector()
    # Fail closed: never fall back to demo output while claiming to be in production.
    raise RuntimeError(f"MODEL_MODE={mode!r} is not implemented; use demo or research")
