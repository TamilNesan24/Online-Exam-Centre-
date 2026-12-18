# Versatile Ants Unified Multi-Tenant Assessment Engine (Starter Repository)

Supports four exam delivery modes from a single architecture:
- `COACHING_OPEN`: Open test series with negative marking, sectional timers, and AIR percentiles.
- `CORPORATE_PROCTORED`: Remote screening with fullscreen lock, `visibilitychange`/`blur` strike logging, webcam proctoring, and coding sandbox hooks.
- `GOVT_SEB_LOCKDOWN`: Strict Safe Exam Browser (`X-SafeExamBrowser-RequestHash` / `ConfigKeyHash`) SHA-256 verification.
- `GOVT_PXE_LAN`: Air-gapped Dockerized LAN center node (`Postgres 16` + `Redis 7` + `Java 21` + `Next.js 14`).

## Quick Start (Local Exam Center Node)
```bash
cd starter-repo
docker compose up --build -d
```
- Next.js Candidate UI: `http://localhost:3000`
- Spring Boot 3.x API: `http://localhost:8080`
- PostgreSQL 16: `localhost:5432`
- Redis 7: `localhost:6379`
