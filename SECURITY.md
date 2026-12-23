# Security

This system has **not** had an independent security review or penetration test.

## Controls in place
- Argon2id; 12+ character policy; lockout after 8 failures; TOTP with replay protection; hashed recovery codes.
- Hashed, revocable server sessions with idle and absolute expiry; HttpOnly SameSite cookies (Secure over HTTPS); sessions revoked on password, role or status change.
- Authorisation on the server for every route and page; ownership checks return 404; admins cannot open user media; biometrics only for the owner or assigned reviewer.
- CSRF origin check (in GitHub Codespaces, whose proxy rewrites Origin, the browser-set `Sec-Fetch-Site: same-origin` is also accepted, via `TRUST_FETCH_SITE=true`); nonce-based CSP; frame, sniffing and referrer headers; HSTS in production; no CORS grants.
- Zod validation; Prisma parameterised queries; React escaping.
- Uploads: magic-byte type detection, size and pixel limits, full image decode, server-generated storage keys. The server never fetches user-supplied URLs, including remote manifest URLs inside uploaded files.
- Files and MFA secrets encrypted with AES-256-GCM, bound to their record.
- API keys and share links are random, stored only as hashes, revocable; share links expire and expose no media or identity.
- Rate limits in PostgreSQL; hash-chained audit log; retention purge; consent withdrawal and account deletion.

## Residual risks
| Risk | Action needed |
|---|---|
| Client IP comes from `X-Forwarded-For`, which is spoofable without a proxy (per-account limits still apply) | Run behind a proxy that overwrites the header |
| Sign-up reveals whether an email is registered; verification is optional by default | Set `SMTP_URL` and `REQUIRE_VERIFIED_EMAIL=true` |
| `npm audit` is clean after pinning `effect` and `deepmerge-ts` through overrides; `pip-audit` reports Pillow CVE-2026-137940 | Upgrade Pillow when a fix is listed |
| Audit chain detects edits and middle deletions, not removal of the newest entries or a full rewrite by a database administrator | Ship logs to append-only external storage |
| Single encryption key, no rotation; database fields not encrypted by the app | Use a KMS and encrypted database volumes |
| No malware scanning of uploads | Add a scanner before reviewers open files |
| Large uploads are buffered in memory | Stream to storage, enforce proxy limits |
| Extension token is in `chrome.storage.local` | Revocable under Security settings; expires when idle |
| Local development runs with staff MFA off (`REQUIRE_STAFF_MFA=false`) | Keep `true` outside development |
| Model weights are third-party files | Checksums verified at load; safetensors only; no downloaded code is run |
| A share link shows the file name to anyone holding it | Share only when the name is not sensitive; revoke or delete |
| Face-detector weights are loaded with PyTorch's unrestricted loader | They come from the installed package only; pin and review upgrades |
| Biometric processing has legal duties that vary by country | Legal review and a data protection assessment before real use |

Report vulnerabilities privately to the project owner.
