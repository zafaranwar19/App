# Dairy Pulse — Core Backend Service (`BE/service`)

Phase 1 implementation of the simplified localhost architecture:
- **Runtime:** Java 25 + Spring Boot `4.1.4` + **Reactive Spring (`Spring WebFlux` on Netty + `Spring Data R2DBC` + `r2dbc-postgresql`)** + Gradle `9.4.1`
- **Database:** Local PostgreSQL 18 (NO Docker) — database `dairy_pulse`, schema `dairy_farm`. **100% non-blocking R2DBC I/O at runtime** (JDBC is included strictly for startup-only Liquibase migrations; CPU-heavy BCrypt matching runs on `Schedulers.boundedElastic()`).
- **Migrations:** Liquibase (`db/changelog/db.changelog-master.yaml`, idempotent `MARK_RAN` preconditions)
- **Logging:** Structured JSON (Logstash format) to console + `./logs/dairy-pulse.log`

## Implemented Endpoints (Phases 1–2)
- `GET /actuator/health` — Public health check (confirms PostgreSQL connectivity)
- `POST /api/v1/auth/login` — BCrypt verification; sets `HttpOnly` `DP_SESSION` cookie + `XSRF-TOKEN` cookie
- `GET /api/v1/auth/session` — Validates active server-side session
- `POST /api/v1/auth/logout` — Revokes session and clears cookies (`204 No Content`)
- `GET /api/v1/discovery-options` — Active master reference options across all 10 tables (incl. `parentCategoryId`)
- `GET /api/v1/discoveries` — Paginated, filtered, allowlisted-sort discovery list (org-scoped)
- `POST /api/v1/discoveries` — Atomic draft creation across `discovery` + all 10 junctions (open-ended normalization + composite FK parent-category gate)
- `GET /api/v1/discoveries/{discoveryId}` — Full discovery detail (org-scoped)
- `PUT /api/v1/discoveries/{discoveryId}` — Optimistic-locked draft update (`409 VERSION_CONFLICT` on stale version)

## Environment Setup (No Secrets in Git)
```powershell
$env:SPRING_PROFILES_ACTIVE = "dev"
$env:DB_URL = "jdbc:postgresql://localhost:5432/dairy_pulse?currentSchema=dairy_farm"
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "<your-local-postgres-password>"

# Optional dev user seed (BCrypt-hashed at startup; never stored plaintext in SQL)
$env:DEV_SEED_ENABLED = "true"
$env:DEV_SEED_USERNAME = "dairy.analyst"
$env:DEV_SEED_PASSWORD = "<your-dev-login-password>"
```

## Run & Test
```powershell
cd C:\Zafar\App\BE\service
gradle test
gradle bootRun
```

## Connect React UI (`localhost:5173` → `localhost:8081`)
`UI/vite.config.ts` proxies `/api/v1` to `http://localhost:8081`. Create gitignored `UI/.env.development.local` with (note: `.env.local` is overridden by `.env.development` in Vite):
```env
VITE_ENABLE_MOCK_API=false
```
Then restart `npm run dev` in `UI/`.
