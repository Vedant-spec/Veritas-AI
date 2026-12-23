"""Measures the research models on your own labelled files.

    python -m app.evaluate                 # reads evaluation/real and evaluation/fake
    python -m app.evaluate --tune          # picks the threshold on half, reports on the other half

Put genuine photos or videos in `real`, manipulated or generated ones in `fake`. Use a set you can
name the source of. Results are written to evaluation/report.md and evaluation/scores.csv.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "evaluation"
IMAGES, VIDEOS = {".jpg", ".jpeg", ".png", ".webp"}, {".mp4", ".webm", ".mov", ".avi"}


def auc(labels: list[int], scores: list[float]) -> float | None:
    """Chance that a random fake scores higher than a random real file; ties count half."""
    fake = [s for y, s in zip(labels, scores) if y == 1]
    real = [s for y, s in zip(labels, scores) if y == 0]
    if not fake or not real:
        return None
    return sum((f > r) + 0.5 * (f == r) for f in fake for r in real) / (len(fake) * len(real))


def metrics(labels: list[int], scores: list[float], threshold: float) -> dict:
    tp = sum(y == 1 and s >= threshold for y, s in zip(labels, scores))
    fn = sum(y == 1 and s < threshold for y, s in zip(labels, scores))
    fp = sum(y == 0 and s >= threshold for y, s in zip(labels, scores))
    tn = sum(y == 0 and s < threshold for y, s in zip(labels, scores))
    ratio = lambda a, b: a / b if b else None
    precision, recall, specificity = ratio(tp, tp + fp), ratio(tp, tp + fn), ratio(tn, tn + fp)
    return {
        "tp": tp, "fn": fn, "fp": fp, "tn": tn,
        "accuracy": ratio(tp + tn, len(labels)),
        # Accuracy alone misleads when one folder is much larger than the other.
        "balanced_accuracy": None if recall is None or specificity is None else (recall + specificity) / 2,
        "precision": precision, "recall": recall, "specificity": specificity,
        "f1": ratio(2 * tp, 2 * tp + fp + fn),
        "auc": auc(labels, scores),
    }


def best_threshold(labels: list[int], scores: list[float]) -> float:
    """Highest balanced accuracy; among equals, the one nearest the middle."""
    return max(range(1, 100), key=lambda t: (metrics(labels, scores, t)["balanced_accuracy"] or 0, -abs(t - 50)))


def split(names: list[str], labels: list[int]) -> list[bool]:
    """True for the tuning half. Decided by file name, per class, so reruns give the same halves."""
    tune = [False] * len(names)
    for label in (0, 1):
        group = sorted((i for i, y in enumerate(labels) if y == label), key=lambda i: hashlib.sha256(names[i].encode()).digest())
        for i in group[::2]:
            tune[i] = True
    return tune


def report(rows: list[tuple[str, int, float]], tune: bool, model: str, skipped: list[str]) -> str:
    names, labels, scores = [r[0] for r in rows], [r[1] for r in rows], [r[2] for r in rows]
    threshold, note = 50.0, "Threshold fixed at 50 before looking at the results."
    used_labels, used_scores = labels, scores
    if tune:
        mask = split(names, labels)
        threshold = best_threshold([y for y, m in zip(labels, mask) if m], [s for s, m in zip(scores, mask) if m])
        used_labels = [y for y, m in zip(labels, mask) if not m]
        used_scores = [s for s, m in zip(scores, mask) if not m]
        note = f"Threshold {threshold} chosen on {sum(mask)} files; figures below are from the other {len(used_labels)} files only."
    m = metrics(used_labels, used_scores, threshold)
    pct = lambda v: "n/a" if v is None else f"{v * 100:.1f}%"
    lines = [
        "# Accuracy on our test set", "",
        f"Date: {date.today().isoformat()}. Model: {model}.",
        f"Files: {labels.count(0)} real, {labels.count(1)} fake. Skipped (could not be read): {len(skipped)}.",
        note, "",
        "| Measure | Value |", "|---|---|",
        f"| Accuracy | {pct(m['accuracy'])} |",
        f"| Balanced accuracy | {pct(m['balanced_accuracy'])} |",
        f"| Precision (flagged files that were fake) | {pct(m['precision'])} |",
        f"| Recall (fakes that were caught) | {pct(m['recall'])} |",
        f"| Specificity (real files passed) | {pct(m['specificity'])} |",
        f"| F1 | {pct(m['f1'])} |",
        f"| AUC | {pct(m['auc'])} |", "",
        "| | Called fake | Called real |", "|---|---|---|",
        f"| **Actually fake** | {m['tp']} | {m['fn']} |",
        f"| **Actually real** | {m['fp']} | {m['tn']} |", "",
    ]
    if len(used_labels) < 100:
        lines.append(f"Only {len(used_labels)} files were measured, so each figure can easily be off by 10 points or more.")
    lines.append("These figures describe this test set only. State where its files came from.")
    return "\n".join(lines) + "\n"


def collect(root: Path) -> list[tuple[Path, int]]:
    return [(p, label) for label, folder in enumerate(("real", "fake")) for p in sorted((root / folder).rglob("*")) if p.suffix.lower() in IMAGES | VIDEOS]


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("folder", nargs="?", type=Path, default=ROOT)
    parser.add_argument("--tune", action="store_true", help="choose the threshold on one half, report on the other")
    args = parser.parse_args(argv)
    files = collect(args.folder)
    counts = [sum(label == c for _, label in files) for c in (0, 1)]
    if min(counts) < (2 if args.tune else 1):
        raise SystemExit(f"Need files in both {args.folder / 'real'} and {args.folder / 'fake'} (found {counts[0]} real, {counts[1]} fake).")

    from .media import DecodeError, decode_image, decode_video
    from .research import ResearchDetector

    detector = ResearchDetector()
    rows, skipped = [], []
    for i, (path, label) in enumerate(files, 1):
        data = path.read_bytes()
        try:
            frames = decode_video(data)[0] if path.suffix.lower() in VIDEOS else decode_image(data)[0]
            score = detector.analyze(data, frames).score
        except DecodeError:
            skipped.append(path.name)
            continue
        rows.append((path.relative_to(args.folder).as_posix(), label, score))
        print(f"{i}/{len(files)} {rows[-1][0]}: {score}")

    with (args.folder / "scores.csv").open("w", newline="", encoding="utf8") as f:
        writer = csv.writer(f)
        writer.writerow(["file", "is_fake", "score"])
        writer.writerows(rows)
    text = report(rows, args.tune, f"{detector.name} {detector.version}", skipped)
    (args.folder / "report.md").write_text(text, encoding="utf8")
    print("\n" + text)


if __name__ == "__main__":
    main()
