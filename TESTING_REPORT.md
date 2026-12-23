# Testing report (23 December 2026, local Windows machine)

| Suite | Result |
|---|---|
| Web unit and integration tests (Vitest), including SMTP delivery, S3 driver, OpenAPI coverage | 10 passed |
| End-to-end over HTTP (production build, worker, AI service, PostgreSQL) | 24 passed |
| AI service (pytest), including Content Credentials, face finding and the research models | 13 passed |
| Extension build checks | 2 passed |
| Real Chrome (headless) scripted run | 10 of 10 steps passed; no axe WCAG A/AA violations, console errors or sideways page scroll on the screens visited |
| TypeScript check, production build | passed |
| `npm audit` (web, extension) | 0 findings |
| `pip-audit` (ai-service) | 1 finding: Pillow CVE-2026-137940 |

## Research models
End-to-end (24) and real Chrome (10) runs were repeated with the research models loaded; all passed.

| Input (CPU only, models already loaded) | Time |
|---|---|
| One photo | 1.7 s |
| Video, 12 sampled frames with a face | 20.3 s |
| First analysis after start-up (models load) | about 19 s |

A genuine sample photograph scored 7 and 10 out of 100 (two encodings). The same photo brightened or mirrored matched at 98/100.
This shows the models are wired up and do not flag that one picture. **It is not an accuracy measurement:** no known fake and no second person were tested.

## Load check
25 concurrent connections for 10 seconds each, everything on one laptop. No errors.

| Page | Requests/s | Median | 99th percentile |
|---|---|---|---|
| Sign-in | 293 | 80 ms | 139 ms |
| Health | 527 | 44 ms | 75 ms |
| Dashboard (signed in) | 153 | 158 ms | 247 ms |
| History (signed in) | 162 | 150 ms | 192 ms |

These compare pages on this machine; they are not a production capacity figure. Analysis throughput was not load tested.

## Defects found by testing and fixed
Job-claim query failed on a parameter type; a link relied on colour alone; scrolling tables were not keyboard reachable.

## Not tested
- A real webcam and a real head turn. The camera test fed Chrome a still photograph, so only the failing path ran in the browser; the passing rule is unit tested with synthetic landmarks.
- The extension's right-click menu and site-permission prompt (the script placed the image directly).
- A real mail account or S3 bucket.
- Docker images, docker-compose, GitHub Actions, the backup script.
- Screen readers, other browsers, penetration testing.
- Detection accuracy: no labelled test set.
- Face matching between two different people.
