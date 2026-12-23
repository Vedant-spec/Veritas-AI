# Architecture

```mermaid
flowchart LR
  B[Browser] --> W[Next.js web and API]
  E[Chrome extension] -->|bearer token| W
  W --> P[(PostgreSQL)]
  W --> S[(Encrypted file storage)]
  K[Worker] --> P
  K --> S
  K -->|shared secret, private network| A[FastAPI inference]
```

Flow: upload, consent and content checks, encrypt and store, queue, worker calls inference, score categorised, flagged items open a review case, user notified.

## Decisions and trade-offs
| Decision | Why | Cost |
|---|---|---|
| One Next.js app for UI and API, not NestJS | One deployable, same-origin cookies, shared types | Split the API out if third parties need it |
| Job queue in PostgreSQL (`FOR UPDATE SKIP LOCKED`), not Redis/BullMQ | One less service; survives restarts | Polling; revisit at high volume |
| Database-backed sessions, not JWT | Immediate revocation | A query per request |
| Local AES-256-GCM storage behind three functions | Works offline | Web and worker must share a volume; add an S3 driver to scale out |
| Authenticated streaming instead of signed URLs | Access is re-checked on every read | Traffic passes through the app; no HTTP range requests for video |
| Roles as an enum, permissions in code | Three fixed roles | Tables needed for custom roles |
| Inference as a separate service | Python ML stack, independent scaling | Network hop |
| Plain DOM in the extension, not React | Tiny bundle, no HTML sinks | More verbose views |

## Code map (`web/src`)
`app/(auth)`, `app/(app)` screens · `app/api` routes, all wrapped by `lib/server/api.ts` · `lib/server/services` business logic · `components` design system (tokens in `app/globals.css`) · `worker` job loop.

## Screen map
1-6 `(auth)`: login, register, forgot-password, reset-password, mfa, recovery.
7-11 dashboard, detect, detect/image, detect/video, analyses/[id]/progress.
12-16 analyses/[id] (+report, evidence, export), history.
17-21 identity, identity/new, identity/[id] capture, reference, result.
22-25 notifications, settings profile, security, privacy.
26-29 review, review/[id], review/[id]/decide, review/history.
30-35 admin, users, reviewers, audit, models, settings.
36-43 `extension/src/popup.ts` (welcome, connect, quick scan, selected image, result, open report, history, settings).

## Adding a real model
Subclass `Detector` in `ai-service/app/detectors.py`, set `mode = "production"`, register it in `load_detector`. Production mode fails to start without one; it never falls back to demo output. Before use, evaluate on relevant data across lighting, skin tones, devices and compression, and publish false positive and false negative rates.

## Additions
- The inference service also validates Content Credentials, reads metadata and finds faces (MTCNN). These run whichever detector is installed.
- Storage has two drivers, local disk and S3-compatible; encryption happens in the application before either.
- With `MODEL_MODE=research` the service loads GenD, Community Forensics and FaceNet weights from `ai-service/models/` (checksummed safetensors), lazily and one inference at a time.
