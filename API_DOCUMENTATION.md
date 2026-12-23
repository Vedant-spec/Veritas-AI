# API

JSON over HTTPS. Errors are `{ "error": "message", "field"?: "name" }`. Web routes use the session cookie and require a matching `Origin` on changes. Extension routes use `Authorization: Bearer <token>`. An OpenAPI/Swagger file has not been written yet.

| Method and path | Who | Body / purpose |
|---|---|---|
| POST /api/auth/register | public | name, email, password, consent |
| POST /api/auth/login | public | email, password; returns `mfaRequired` |
| POST /api/auth/mfa | challenge cookie | code (TOTP or recovery) |
| POST /api/auth/logout | signed in | |
| POST /api/auth/forgot, /reset | public | email; token + password |
| POST /api/auth/recovery | public | method `recovery_code` (email, password, code) or `admin` (email) |
| PATCH /api/account/profile | signed in | name, notifyScans, notifyReviews |
| POST /api/account/password, /mfa, /delete | signed in | password change; `start`/`confirm`/`disable`; delete account |
| DELETE /api/account/sessions | signed in | `{id}` or `{}` for all others |
| POST /api/account/extension-code | signed in | one-time pairing code |
| GET /api/account/export | signed in | data as JSON |
| POST /api/notifications | signed in | mark all read |
| POST /api/analyses | signed in | multipart: file, kind, consent, purpose |
| GET, PATCH, DELETE /api/analyses/{id} | owner | status; cancel; delete |
| GET /api/analyses/{id}/media, /frames/{n} | owner or reviewer | file bytes |
| GET /api/analyses/{id}/report?sections= | owner | PDF |
| POST /api/analyses/{id}/review | owner | note; request or appeal |
| POST /api/identity | signed in | label, purpose, agree |
| GET, PUT, DELETE /api/identity/{id} | owner | status; multipart step + file; withdraw |
| GET /api/identity/{id}/image/{capture or reference} | owner or assigned reviewer | |
| POST /api/review/{caseId} | reviewer | `claim`, or `decide` with verdict + rationale |
| POST /api/admin/users, PATCH /api/admin/users/{id} | admin | create; role, status, resetMfa |
| PUT /api/admin/settings | admin | retention, limits, thresholds, registration |
| POST /api/extension/connect | pairing code | returns token |
| GET, DELETE /api/extension/me | extension | account; disconnect |
| GET, POST /api/extension/scans, GET /scans/{id} | extension | history; multipart file + consent; result |

## Inference service (private)
Bearer `AI_SERVICE_TOKEN`. `GET /health`; `POST /v1/analyze` (file, kind) returns model, score 0-100, confidence, findings, file_checks, limitations, frames; `POST /v1/compare` (capture, reference) returns similarity, liveness, signals, limitations.

## Full reference
The complete OpenAPI 3.1 file is `web/public/openapi.json`, served at `/openapi.json`. Regenerate with `npm run openapi`; a test fails if a route is missing.

## Programmatic use
Create a key under Settings, API keys. Send `Authorization: Bearer vk_...` to `POST /api/v1/analyses` (multipart `file`, `consent=true`), then poll `GET /api/v1/analyses/{id}`.
