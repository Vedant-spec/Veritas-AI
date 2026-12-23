# Requirement audit

Sources: `AI_Deepfake_Identity_Fraud_Detection.pptx` (group CSE_136), `VERITAS_AI_Exact_Reference_Theme_43_Screens.pdf`, and the project brief.

## Roles
User (submits media, runs identity checks), Reviewer (decides flagged cases), Admin (accounts, settings, audit; no access to user media).

## Business rules
1. Results are risk indications (Low / Needs review / High), never a true/false verdict.
2. Media-manipulation findings and identity-mismatch findings are kept separate.
3. No analysis or identity processing without recorded consent.
4. A model result alone never verifies or rejects a person.
5. Data has a limited retention period and can be deleted by its owner.

## User stories and acceptance criteria
| Story | Accepted when |
|---|---|
| As a user I sign in securely | Argon2id, lockout, TOTP MFA with recovery codes; reset links expire and work once |
| I check an image or video | Permission required; type verified from content; progress and cancel; result explains limits |
| I keep and share evidence | Search history; PDF export always includes limitations |
| I ask for a second opinion | Flagged items open a case; one appeal, decided by a different reviewer |
| I verify identity | Consent first; live photo then reference; withdraw deletes images; ends in human review |
| As a reviewer I decide cases | Claim, written rationale, permanent audited decision; cannot review own content |
| As an admin I run the platform | Manage accounts and roles, settings, audit integrity, model versions |
| As a browser user I check a web image | Right-click, preview, confirm, result, open full report; no automatic scanning |

## Gaps in the sources (decisions taken, please confirm)
| Gap | Assumption |
|---|---|
| Retention periods not given | Media 30 days, identity images 7 days; admin can change |
| Upload limits not given | Image 10 MB, video 50 MB |
| Risk thresholds not given | Needs review from 35, High from 70 |
| PPT names TensorFlow and Streamlit; brief names PyTorch and Next.js | Followed the brief (newer and more specific) |
| PPT mentions audio deepfakes | Listed there as future work; not built |
| No target volume, latency or legal jurisdiction | No performance or compliance claim is made |
| Blueprint mock-up shows "GDPR compliant" | Not claimed; needs legal review |
