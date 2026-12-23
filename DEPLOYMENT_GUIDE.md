# Deployment

**Do not expose demo mode to real users.** The Docker files and CI workflow are written but have not been run.

## Environment
| Variable | Meaning |
|---|---|
| DATABASE_URL, POSTGRES_PASSWORD | PostgreSQL |
| APP_URL | Public https origin (used for CSRF checks and links) |
| DATA_ENCRYPTION_KEY | 32 random bytes, base64. Back it up separately; losing it loses all files and MFA secrets |
| AI_SERVICE_TOKEN | 32+ random characters |
| STORAGE_DIR | Shared by web and worker |
| REQUIRE_STAFF_MFA | keep `true` |

Use a separate set of values and volumes for staging and production.

```powershell
docker compose up -d --build
```

Then: put a TLS reverse proxy in front of port 3000 that **overwrites** `X-Forwarded-For` and caps body size at 110 MB. Keep the database and AI service private.

## First administrator
The seed script refuses to run in production. Register normally, then set that user's role to `ADMIN` in the database, sign in and enable MFA.

## Email
Implement `web/src/lib/server/mailer.ts` with your provider. Until then production sends no mail, so password reset does not work.

## Browser extension
Build with `VERITAS_URL` set to the public https origin, then package `extension/dist` for the Chrome Web Store (developer account and privacy policy required).

## Monitoring, backup, recovery
- Collect container logs; alert on failed jobs, `/health` of the AI service and failed sign-ins. No error tracker is wired in yet.
- Daily `pg_dump` plus a snapshot of the media volume, taken together; store the encryption key elsewhere. Note that backups keep files past their retention date until they rotate out.
- Restore: database, then media volume, then the same key; run `prisma migrate deploy`; check the audit page integrity banner. Rehearse this before launch.

## Optional services
| Setting | Purpose |
|---|---|
| `SMTP_URL`, `MAIL_FROM` | Send real email |
| `REQUIRE_VERIFIED_EMAIL=true` | Block uploads and identity checks until the address is confirmed |
| `STORAGE_DRIVER=s3`, `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT` | S3-compatible storage (files are encrypted before upload) |
| `ERROR_WEBHOOK_URL` | Receive a JSON record for unexpected request errors |

Monitor `GET /api/health`. Schedule `web/scripts/backup.sh` where PostgreSQL client tools are available, and test a restore.
