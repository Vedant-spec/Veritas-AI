# Project status (23 December 2026)

**Stage: working local prototype. Not production ready.**

| Area | State |
|---|---|
| Web screens, sign-in, roles, audit | Working and tested |
| Image and video analysis | Working with research models (GenD, Community Forensics); **not evaluated by us** |
| File origin (C2PA and metadata) | Real; reads what the file records, not a detector |
| Identity verification | Face similarity model (no validated pass mark) and basic head-turn check |
| Reviewer and admin | Working and tested |
| Extension | Tested automatically in headless Chrome; right-click menu and permission prompt not tried |
| Batch upload, share links, report verification, API keys | Working and tested |
| Email | SMTP sending works against a test server; **no real mail account configured** |
| Cloud storage | S3 driver tested against a stand-in; not against a real bucket |
| Docker, CI, backup script | Written, never run |

## Needs the project owner
A labelled test set to measure accuracy, SMTP account, hosting and domain, legal review.

## Known issues
- Evidence viewer highlights no image regions (the detector localises nothing).
- Model monitoring shows no accuracy or drift figures (no labelled data).
- Neither model has been tried on a known fake here.
- The models need about 3 GB of free memory.
- Head-turn check can be passed by a replayed video or real-time deepfake.
- Pillow 13.0.0 has one reported advisory (CVE-2026-137940) with no fixed version listed by the scanner.
