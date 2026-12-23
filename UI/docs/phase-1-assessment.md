# Phase 1 — Repository Assessment & Architecture Plan

**Application:** Dairy Store Market Discovery Platform  
**Date:** 2026-12-24  
**Status:** Complete

## 1. Observed Repository State

| Path | Contents | Observation |
| --- | --- | --- |
| `c:\Zafar\App\UI` | 15 Skill Pack Markdown documents + `master_prompt.md` | No `package.json`, source code, tests, or build configs exist yet. All Skill Pack files will remain unmodified. |
| `c:\Zafar\App\BE` | Empty directory | No backend service, OpenAPI specification, or mock server exists in this workspace. |
| Runtime tooling | Node `v24.14.1`, npm `11.11.0`, Git `2.52.0` | `pnpm` is not installed; standardized on `npm` with `package-lock.json`. |

## 2. Skill Pack Documents Reviewed

All mandatory Skill Pack documents were read in full prior to writing application code:

- `skills.md` (primary instruction document)
- `architecture.md`
- `technology-stack.md`
- `coding-standards.md`
- `security-checklist.md`
- `performance-checklist.md`
- `testing-strategy.md`
- `diagrams.md`
- `reference-application.md`
- `production-readiness.md`
- `ui-accessibility.md`
- `deployment-devops.md`
- `code-review-checklist.md`
- `best-practices-matrix.md`
- `README.md`

No mandatory Skill Pack files are missing.

## 3. Identified Conflicts & Architectural Resolutions

| # | Requirement in `master_prompt.md` | Skill Pack Standard | Resolution |
| --- | --- | --- | --- |
| 1 | §13 suggests flat `services/` folders (`services/api`, `services/authentication`, `services/discovery`, `services/market-sensing`) | `architecture.md` §3 prescribes a feature-oriented modular monolith (`src/app/`, `src/features/<feature>/`, `src/infrastructure/`, `src/shared/`, `src/domain/`) | Adopt the feature-oriented modular monolith: centralized HTTP client/config/error handler live in `src/infrastructure/api/`, while domain API adapters live inside each feature (`src/features/{auth,discovery,market-sensing,results}/api/`). Document the exact mapping in `docs/architecture.md`. |
| 2 | §5 asks for Username/Password login and "securely manage authentication tokens" | `security-checklist.md` §2 and `skills.md` §9 forbid storing long-lived access/refresh tokens in `localStorage`/`sessionStorage` and recommend BFF + `HttpOnly`, `Secure`, `SameSite` cookies | Implement Username/Password login posting to `POST /api/v1/auth/login` with `credentials: "include"` and optional CSRF header (`X-CSRF-Token`). Keep only non-sensitive user display metadata and session status in React state (never store passwords or tokens in web storage). Backend/BFF owns token issuance, refresh, rotation, and revocation. |
| 3 | §7 forbids hardcoding selection options, while §7.5 specifies predefined Time Frames (`Last 30 Days`, `Last 26 Weeks`, `Last 52 Weeks`) | Distinguish domain constants from backend-driven reference data | Load all dynamic options (Markets, Categories, Sub-Categories, Store Networks, Business Objectives, Brands, Keywords, Data Sources, Search Locations) from backend APIs. Define the three predefined Time Frames as canonical domain constants in `src/features/discovery/domain/` while supporting backend overrides via the options endpoint. |
| 4 | `BE/` is empty, yet real backend API integration and end-to-end verification are required | `testing-strategy.md` §5 recommends MSW at the network boundary for integration testing; `skills.md` rule 2 forbids inventing backend facts | Propose explicit versioned REST API contracts in `docs/api-contracts.md`. Implement a strictly opt-in MSW mock layer (`VITE_ENABLE_MOCK_API=true`, default `false` in production builds) that intercepts at the network boundary so zero fake data or hardcoded credentials exist in UI components or production code. |
| 5 | `technology-stack.md` snapshot lists TypeScript `7.1.2` | `skills.md` rule 3 requires verifying peer compatibility before installing | Checked npm peer dependencies: `typescript-eslint@8.77.0` requires `typescript >=4.8.4 <6.1.0`. Pin `typescript@6.0.3` for full compatibility across TypeScript, ESLint, Vite 8, and MSW 3. Re-evaluate TS 7 once `typescript-eslint` adds support. |

## 4. Verified Dependencies & Justifications

All versions verified directly from the npm registry on 2026-12-24:

| Package | Version | Category | Justification |
| --- | --- | --- | --- |
| `react` / `react-dom` | `19.3.1` | Runtime | Core UI framework (`technology-stack.md`) |
| `react-router` | `8.5.5` | Runtime | Client-side routing, nested layouts, URL state, route guards |
| `@tanstack/react-query` | `5.108.9` | Runtime | Server-state caching, cancellation, retries, polling lifecycle for async jobs |
| `react-hook-form` | `7.94.0` | Runtime | Multi-section discovery form state with minimal re-renders |
| `@hookform/resolvers` | `7.0.26` | Runtime | Bridges Zod validation schemas into React Hook Form |
| `zod` | `4.6.7` | Runtime | Runtime schema validation for API responses, env config, and form rules |
| `recharts` | `3.11.3` | Runtime | Composable SVG charts for Trends & Assortment Plan (lazy-loaded with Results route) |
| `lucide-react` | `1.96.0` | Runtime | Tree-shakeable, accessible UI icons |
| `typescript` | `6.0.3` | Dev | Strict type checking; pinned to `<6.1.0` for `typescript-eslint` compatibility |
| `vite` / `@vitejs/plugin-react` | `8.4.5` / `6.4.0` | Dev | Fast build tool and HMR (`technology-stack.md`) |
| `vitest` | `5.1.2` | Dev | Vite-native unit/component/integration test runner |
| `@testing-library/react` | `16.3.3` | Dev | User-behavior component testing |
| `@testing-library/user-event` | `14.6.15` | Dev | Realistic async user interactions in tests |
| `@testing-library/jest-dom` | `8.0.0` | Dev | Accessible DOM assertion matchers |
| `jsdom` | `31.3.0` | Dev | DOM environment for Vitest |
| `msw` | `3.0.13` | Dev | Network-boundary mocking for tests and opt-in local dev preview |
| `@playwright/test` | `1.66.1` | Dev | End-to-end browser testing across critical journeys |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` | `10.17.0` / `10.0.1` / `8.77.0` / `7.1.1` / `0.5.8` | Dev | Static analysis and React Hooks enforcement |
| `prettier` | `3.10.3` | Dev | Consistent formatting |

## 5. Styling Strategy

Use **CSS Custom Properties (design tokens) + CSS Modules** as the single primary styling approach (per `technology-stack.md` §3). Zero runtime styling overhead, full type-safe class scoping, crisp enterprise light-mode visual language tailored for dairy-retail analytics, responsive desktop/tablet/mobile grids, and WCAG 2.2 AA contrast.

## 6. Assumptions & Open Backend Questions

1. **Auth/Session Endpoint:** Proposed `POST /api/v1/auth/login`, `GET /api/v1/auth/session`, `POST /api/v1/auth/logout`, returning an `HttpOnly`, `Secure`, `SameSite=Lax` cookie plus optional CSRF header (`X-CSRF-Token`). Forgot-password link is gated behind `VITE_ENABLE_FORGOT_PASSWORD` feature flag (disabled by default until backend supports it).
2. **File Upload Strategy:** Proposed `POST /api/v1/discoveries/files` (`multipart/form-data` returning `{ fileId, fileName, sizeBytes, contentType, uploadedAt }`) with server-side extension, MIME, magic-byte, size-limit, and malware validation. Frontend keeps only uploaded file metadata references in draft state (never raw binary in storage).
3. **Async Market Sensing:** Proposed `POST /api/v1/market-sensing/jobs` returning HTTP `202 Accepted` with `{ jobId, discoveryId, status, message, createdAt }`, polled via `GET /api/v1/market-sensing/jobs/:jobId`. Individual HTTP requests default to `VITE_API_TIMEOUT_MS=60000` (60 s); timeouts abort only the single HTTP call, never the backend job.
4. **Transport Abstraction:** Polling is implemented behind a `JobStatusSubscriber` abstraction so SSE or WebSockets can be swapped in without modifying UI components if the backend adds streaming support.
5. **No Duplicate Store Network Field:** Uses one canonical `storeNetworks: string[]` field throughout forms, payloads, and review screens.
6. **Backend API Confirmation Needed:** Final field names, pagination style (page/size vs cursor), CSRF header name, forgot-password support, max upload size/count, and job retention TTL must be confirmed with the backend team once `BE/` is populated.
