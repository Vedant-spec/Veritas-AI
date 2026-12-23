# Database schema

Source of truth: `web/prisma/schema.prisma`; migrations in `web/prisma/migrations`.

```mermaid
erDiagram
  User ||--o{ Session : has
  User ||--o{ AuthToken : has
  User ||--o{ RecoveryCode : has
  User ||--o{ MediaFile : owns
  User ||--o{ Analysis : submits
  User ||--o{ IdentitySession : runs
  User ||--o{ Notification : receives
  MediaFile ||--o{ Analysis : "analysed in"
  AiModel ||--o{ Analysis : produced
  Analysis ||--o{ EvidenceFrame : has
  Analysis ||--o| ReviewCase : escalates
  IdentitySession ||--|| Consent : requires
  IdentitySession ||--o| ReviewCase : escalates
  ReviewCase ||--o{ ReviewDecision : records
  User ||--o{ ReviewDecision : authors
```

`AuditEvent` (hash chain), `RateLimit` and `SystemSetting` stand alone. Roles are an enum on `User`. A review case is the reviewer assignment (`assigneeId`). Reports are generated on demand and not stored.

Key constraints: unique email, token hashes and storage keys; one case per analysis or identity session; one frame per analysis and index. Indexes cover history, queue and retention queries. Only hashes of session, reset and recovery tokens are stored.

## Added 23 December 2026
- `ShareLink`: hashed token, expiry, revocation, view count.
- `ReportIssue`: SHA-256 of each exported PDF.
- `ApiKey`: hashed key, prefix, last use, revocation.
- `Analysis.provenance`, `User.emailVerifiedAt`, `IdentitySession.challenge` and `turnKey`.
