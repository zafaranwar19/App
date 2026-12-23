# Production Readiness Checklist — Dairy Store Market Discovery Platform

Mapped to `production-readiness.md`, `security-checklist.md`, `performance-checklist.md`, and `ui-accessibility.md`.

## Product & Architecture
- [x] Full user journey implemented: Login → Discovery List → New Discovery → Review → Sense the Market → Async Job Tracker → 5-Tab Results.
- [x] Feature-oriented modular monolith (`src/app/`, `src/features/`, `src/shared/`, `src/infrastructure/`).
- [x] Architecture overview, C4 Context & Container diagrams, routing diagram, and sequence diagrams documented in `docs/architecture.md` and `docs/api-contracts.md`.
- [x] All Skill Pack documents preserved untouched.
- [ ] **Pending backend:** Confirm final REST endpoint paths, payload fields, pagination, and CSRF header name once `BE/` is built.

## Reliability & Async Processing
- [x] Configurable HTTP timeout (`VITE_API_TIMEOUT_MS=60000`) aborts only the single HTTP request, never backend market-sensing jobs.
- [x] Async job submission uses HTTP `202 Accepted` + job ID + polling (`VITE_JOB_POLL_INTERVAL_MS`).
- [x] Bounded exponential backoff + jitter on transient polling failures; stops polling on terminal statuses (`COMPLETED`, `FAILED`, `CANCELLED`).
- [x] Page refresh recovery via URL `:jobId` and `sessionStorage` draft metadata.
- [x] Loading, empty, error+retry, and success states implemented on every page and every results tab independently.
- [x] Render-time `ErrorBoundary` wrapping app root, route shell, and results tab panels.

## Security
- [x] Zero tokens or passwords stored in `localStorage` or `sessionStorage`; session uses `credentials: "include"` (`HttpOnly`, `Secure`, `SameSite` cookie model) + CSRF header forwarding.
- [x] Open-redirect validation via `getSafeRedirectPath` on post-login `returnTo`.
- [x] Strict runtime validation of untrusted API payloads using Zod schemas.
- [x] Safe error normalization with correlation/request IDs; no stack traces or internal errors rendered to users.
- [x] Redacted diagnostic logger strips passwords, tokens, cookies, and authorization headers.
- [x] No `dangerouslySetInnerHTML`, no `any`, no secrets in `VITE_*` variables.
- [x] `VITE_ENABLE_MOCK_API` defaults to `false` for production builds.
- [x] Security headers configured in `nginx.conf` (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`).
- [ ] **Pending backend:** Server-side authorization, IDOR checks, authoritative file scanning (magic-byte + malware), CSRF validation, CORS allowlist, and rate limiting.

## Performance
- [x] Route-level code splitting (`React.lazy`) for all authenticated pages.
- [x] Tab-level code splitting for all 5 Results tabs; `recharts` isolated in its own `vendor-charts` chunk so Login and List pages never download charting code.
- [x] Debounced search input and `AbortSignal` request cancellation via TanStack Query.
- [x] Immutable 1-year caching for hashed `/assets/` and `no-cache` for `/index.html` in `nginx.conf`.

## Accessibility (WCAG 2.2 AA Target)
- [x] Semantic HTML (`header`, `nav`, `main`, `table`, `caption`, `fieldset`/`legend`, native `button`/`a`).
- [x] Skip-to-content link, visible focus rings, and `prefers-reduced-motion` support.
- [x] Full keyboard-operable tab bar (`ArrowLeft`, `ArrowRight`, `Home`, `End`, `role="tablist"`/`tab`/`tabpanel`).
- [x] Status badges pair color with text and icons (never color alone).
- [x] Async loading, job progress, validation errors, and toasts announce via `role="status"`, `role="alert"`, and `aria-live`.
- [ ] **Recommended pre-launch:** Manual screen-reader pass (NVDA/VoiceOver) and automated `@axe-core/playwright` check against staging.
