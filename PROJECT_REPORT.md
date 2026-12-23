# VERITAS AI: project report

B.Tech major project, group CSE_136.

## Abstract
VERITAS AI is a web platform and browser extension for screening images and videos that may be manipulated, and for running consent-based identity checks. It treats every automated output as a risk signal and routes uncertain cases to a human reviewer. The platform integrates two pretrained research detectors, one for manipulated faces and one for generated images, and a face-comparison model. Their accuracy has not been measured by this project.

## Problem
Manipulated media and impersonation are used for fraud. People need a place to check a file, understand how far to trust the answer, and escalate to a person.

## Objectives
1. Secure upload and analysis of images and video.
2. Explain results and their limits.
3. Consent-based identity verification with human decision.
4. Roles for user, reviewer and administrator with an audit trail.
5. Checking images from the browser without silent scanning.

## Architecture
Next.js web app and API, a background worker, a FastAPI inference service, PostgreSQL, encrypted file storage and a Manifest V3 extension. See ARCHITECTURE.md and DATABASE_SCHEMA.md.

## Modules
| Module | Technique |
|---|---|
| Authentication | Argon2id, TOTP, server-side sessions |
| Media pipeline | Type sniffing, decode validation, database job queue, frame sampling with OpenCV |
| File origin | C2PA signature validation, EXIF and embedded generator text |
| Face manipulation | GenD (PE-L): pretrained vision transformer with a two-class head, on an aligned face crop |
| Generated images | Community Forensics ViT-S on the whole image |
| Identity | Consent record, MTCNN face detection, FaceNet (VGGFace2) similarity, head-turn estimate |
| Review | Case queue, claim, written decision, appeal |
| Integrity | Hash-chained audit log, PDF fingerprint verification |
| Data protection | AES-256-GCM, retention purge, export and deletion |

## Detection method
Images are analysed directly; videos by up to 12 sampled frames. The largest face is aligned with five landmarks and classified by GenD. The whole frame is classified by Community Forensics. Scores are averaged over frames and the higher of the two is shown. This combination rule is our own choice and favours catching fakes over avoiding false alarms. The 35 and 70 review thresholds are not calibrated. The models are used as published; we did not train them.

Published figures (by the authors, not reproduced here): GenD reports a mean video AUC of 91.4 over 14 research datasets (arXiv 2508.06248). An independent 2025 benchmark of earlier open-source detectors found performance close to chance on fakes circulating online (arXiv 2503.02857).

## Head-turn method
The server picks a direction at random. From two photos, the offset of the nose from the midpoint between the eyes, divided by the eye distance, estimates head yaw. The first photo must be near zero and the second must exceed a threshold in the requested direction. The thresholds (0.18 and 0.30) are chosen by hand and have not been evaluated on a dataset. This is not anti-spoofing.

## Results
The platform works end to end; figures are in TESTING_REPORT.md. A photo takes about 1.7 s and a 12-frame video about 20 s on a laptop CPU. **No detection accuracy is reported, because we have not yet evaluated the models on a labelled test set.**

## Limitations
Detector accuracy unmeasured; no validated face-match threshold; no validated liveness; no audio analysis; not deployed; no legal or independent security review.

## Future work
1. Evaluate the integrated models and report accuracy, precision, recall, AUC and confusion matrix on a held-out dataset, including files from generators not seen in training.
2. Localise suspicious regions for the evidence viewer.
3. Measure false-accept and false-reject rates for face comparison.
4. Audio deepfake analysis.

## Questions an examiner may ask
- **Does it detect deepfakes?** It runs a published detector. How well it does on real internet fakes is not measured by us, and research suggests performance drops sharply.
- **Did you train the model?** No. We integrated pretrained models and built the system around them.
- **What is your own contribution?** The platform: security, workflows, human review, model integration, origin checks and the browser extension.
- **Why human review?** Detectors make errors, and a wrong accusation harms a person.
- **How is another model added?** Implement `Detector.analyze`, as `ai-service/app/research.py` does, and register it in `load_detector`.
- **Can the head-turn check be fooled?** Yes, by replayed video or a real-time deepfake.
