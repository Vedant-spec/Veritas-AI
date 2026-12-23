# VERITAS AI

**Detect. Verify. Stay Secure.** Deepfake and identity-fraud screening with human review.

> **Research models, not a validated detector.** Scores come from pretrained research models that have not been
> evaluated on this project's own data. Do not use them as the sole basis for judging content or people.
>
> Without the model files the service runs in **demo mode** (`MODEL_MODE="demo"`), where scores are synthetic and labelled so.

| Folder | What it is |
|---|---|
| `web/` | Next.js web app, REST API, background worker, PostgreSQL schema |
| `ai-service/` | FastAPI inference service (research or demo models, decoding, frame extraction, file origin) |
| `extension/` | Chrome extension (Manifest V3) |

## Run locally (Windows PowerShell)

Needs Node 24+ and Python 3.11. No Docker or PostgreSQL install is needed.

First time, from the project folder:

```powershell
cd web; npm install; npm run setup
```
```powershell
cd ..\ai-service; python -m venv .venv; .\.venv\Scripts\pip install -r requirements-dev.txt; .\.venv\Scripts\pip install --no-deps -r requirements-nodeps.txt; cd ..\web
```

Then run each of these in its own terminal, inside `web/`:

```powershell
npm run db:start
```
```powershell
npm run db:migrate; npm run db:seed; npm run dev
```
```powershell
npm run ai
```
```powershell
npm run worker
```

Open http://localhost:3000. Development accounts and their generated password are in `web/.data/dev-accounts.txt`.
Without `SMTP_URL` in `web/.env`, emails are written to `web/.data/outbox.log`. Set it to send real mail.
`pip` may warn that facenet-pytorch wants an older torch; that is expected and the tests cover it.

## Email (free with Gmail)

1. Turn on 2-Step Verification for the Gmail account.
2. Create an app password at https://myaccount.google.com/apppasswords.
3. In `web/.env` set `SMTP_USER` to the address and `SMTP_PASS` to the 16-character app password.
4. In `web/`, run `npm run mail:test -- you@example.com`, then restart the web app.

A mail is sent for account confirmation, password reset and every sign-in. Free Gmail accounts are commonly reported to allow about 500 recipients a day. Addresses ending in
`.test` (the seeded accounts) are never sent to; their messages stay in `web/.data/outbox.log`.

## Detection models

The weights are not in the repository. Place them in `ai-service/models/` as listed in
[ai-service/models/README.md](ai-service/models/README.md), then set `MODEL_MODE="research"` in `web/.env`.
The service checks each file against `SHA256SUMS` at start-up. It needs about 3 GB of free memory;
close other heavy programs on an 8 GB laptop. The first analysis takes longer while models load.

## Chrome extension

```powershell
cd extension; npm install; npm run build
```

In Chrome open `chrome://extensions`, enable Developer mode, choose **Load unpacked** and select `extension/dist`.
Generate a connect code in the web app under Settings, Security.

## Tests

| Command (in folder) | Covers |
|---|---|
| `npm test` (web) | TOTP, encryption, password hashing, upload sniffing, thresholds |
| `npm run test:e2e` (web, stack running) | Workflows and access control over HTTP |
| `.venv\Scripts\python -m pytest` (ai-service) | Inference service |
| `npm test` (extension, after build) | Permissions and unsafe-code checks |
| `npm run test:browser` (web, stack running, extension built) | Real Chrome: accessibility, camera flow, extension |
| `npm run test:load` (web, stack running) | Short local load check |
| `.venv\Scripts\python -m app.evaluate` (ai-service) | Accuracy on your own real and fake files ([how](ai-service/evaluation/README.md)) |

See also: [hosting](HOSTING.md), [project report](PROJECT_REPORT.md), [status](PROJECT_STATUS.md), [requirements](REQUIREMENTS.md), [architecture](ARCHITECTURE.md), [database](DATABASE_SCHEMA.md), [API](API_DOCUMENTATION.md), [security](SECURITY.md), [testing](TESTING_REPORT.md), [deployment](DEPLOYMENT_GUIDE.md), [roadmap](DEVELOPMENT_ROADMAP.md).
