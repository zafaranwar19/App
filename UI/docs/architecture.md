# Application Architecture — Dairy Store Market Discovery Platform

## 1. Architecture Overview

The **Dairy Store Market Discovery Platform** is built as a **feature-oriented modular monolith** React Single Page Application (SPA) with TypeScript strict mode and Vite.

### Logical Layers & Dependency Direction

- **Composition (`src/app/`)**: App startup, global providers (`QueryClientProvider`, `AuthProvider`, `ToastProvider`, `ErrorBoundary`), route table, route guards, and validated environment configuration (`env.ts`).
- **Presentation & Feature Modules (`src/features/`)**: Cohesive business capabilities owning their pages, components, hooks, schemas, types, domain helpers, and API adapters. Each feature exposes its public surface through `index.ts`.
  - `auth` — Login, session management, logout, forgot-password toggle, auth context.
  - `discoveries` — Discovery list, search/filter/sort/pagination, status badges, `+` New Discovery action.
  - `discovery-wizard` — New Discovery configuration form (all backend-driven multi-selects, Category → Sub-Category dependency, keywords, drag-and-drop multi-file upload, draft persistence) and Review Discovery screen (`SENSE THE MARKET`).
  - `market-sensing` — Async job submission, configurable HTTP timeout, polling with bounded exponential backoff & jitter, refresh recovery, and dedicated Processing screen.
  - `results` — Five independently lazy-loaded, independently fetched tab modules: Trends, Signals, Root Cause, Stock Action, and Assortment Plan.
- **Shared (`src/shared/`)**: Business-agnostic design-system UI primitives (`Button`, `Input`, `CheckboxGroup`, `TagInput`, `FileDropzone`, `Card`, `Badge`, `DataTable`, `Tabs`, `Skeleton`, `EmptyState`, `ErrorAlert`, `Modal`, `Toast`, `Spinner`), hooks (`useDebounce`), and pure utilities.
- **Infrastructure (`src/infrastructure/`)**: Centralized HTTP client (`api-client.ts`), API config (`api-config.ts`), error normalization (`api-error.ts`), CSRF helper, and safe redacted diagnostic logger (`logger.ts`).
- **Network-Boundary Mock Layer (`src/mocks/`)**: Opt-in MSW handlers active only in tests or when `VITE_ENABLE_MOCK_API=true` in local development. Excluded from production runtime when disabled.

### Mapping to `master_prompt.md` §13 Suggested Services

| `master_prompt.md` Path | Implemented Location |
| --- | --- |
| `services/api/apiClient.ts` | `src/infrastructure/api/api-client.ts` |
| `services/api/apiConfig.ts` | `src/infrastructure/api/api-config.ts` |
| `services/api/apiErrorHandler.ts` | `src/infrastructure/api/api-error.ts` |
| `services/authentication/authenticationApi.ts` | `src/features/auth/api/auth-api.ts` |
| `services/discovery/discoveryApi.ts` | `src/features/discoveries/api/discovery-api.ts` |
| `services/discovery/discoveryOptionsApi.ts` | `src/features/discovery-wizard/api/discovery-options-api.ts` |
| `services/market-sensing/marketSensingApi.ts` | `src/features/market-sensing/api/market-sensing-api.ts` |
| `services/market-sensing/marketSensingJobApi.ts` | `src/features/market-sensing/api/market-sensing-job-api.ts` |
| `services/market-sensing/marketSensingResultsApi.ts` | `src/features/results/api/results-api.ts` |

## 2. C4 System Context Diagram

```mermaid
flowchart LR
    User[Dairy Store Business User]
    SPA[Dairy Store Market Discovery Platform]
    BFF[API Gateway / Backend-for-Frontend]
    MS[Market Sensing Engine]
    Storage[(Uploaded Files & Object Storage)]
    Obs[Observability Platform]

    User -->|Configure discoveries, upload files, analyze BI| SPA
    SPA -->|HTTPS + session cookie + CSRF| BFF
    BFF -->|Dispatch async jobs & read results| MS
    BFF -->|Store validated xlsx/json/csv| Storage
    SPA -->|Redacted telemetry & request IDs| Obs
    BFF -->|Logs, metrics, traces| Obs
```

## 3. C4 Container Diagram

```mermaid
flowchart TB
    Browser[Web Browser]
    CDN[CDN / Static Hosting or Nginx]
    SPA["React 19 SPA (Vite + TypeScript + React Router)"]
    Query["TanStack Query Cache (Server State)"]
    API["Backend API / BFF"]
    JobWorker["Async Market Sensing Worker"]
    DB[(Discovery & Analytics DB)]
    Files[(File Storage & Scanner)]

    Browser -->|Loads HTML/JS/CSS| CDN
    CDN --> SPA
    SPA --> Query
    Query -->|HTTPS fetch + 60s timeout + AbortSignal| API
    API --> DB
    API --> Files
    API -->|202 Accepted + Job ID| JobWorker
    JobWorker --> DB
```

## 4. Frontend Feature & Component Architecture

```mermaid
flowchart TB
    Main["main.tsx"]
    Providers["AppProviders (ErrorBoundary, QueryClient, Auth, Toast, Draft)"]
    Router["AppRouter (Route Guards + Lazy Routes)"]
    Shell["AppShell (Header, User Menu, Skip Link, Main)"]

    Login["LoginPage"]
    List["DiscoveriesListPage"]
    NewDisc["NewDiscoveryPage"]
    Review["ReviewDiscoveryPage"]
    Job["MarketSensingJobPage"]
    Results["ResultsPage"]

    T1["TrendsTab (lazy)"]
    T2["SignalsTab (lazy)"]
    T3["RootCauseTab (lazy)"]
    T4["StockActionTab (lazy)"]
    T5["AssortmentPlanTab (lazy)"]

    Shared["src/shared/ui (Design System)"]
    Infra["src/infrastructure/api (HTTP Client, Errors, Logger)"]

    Main --> Providers --> Router
    Router --> Login
    Router --> Shell
    Shell --> List
    Shell --> NewDisc
    Shell --> Review
    Shell --> Job
    Shell --> Results
    Results --> T1
    Results --> T2
    Results --> T3
    Results --> T4
    Results --> T5
    List & NewDisc & Review & Job & Results --> Shared
    List & NewDisc & Review & Job & Results --> Infra
```

## 5. Application Routing Diagram

```mermaid
flowchart LR
    Root["/"] -->|redirect| List["/discoveries"]
    Login["/login"] -->|authenticated| List
    List -->|"+ New Discovery"| NewDisc["/discoveries/new"]
    NewDisc -->|Review| Review["/discoveries/new/review"]
    Review -->|"Edit section"| NewDisc
    Review -->|"SENSE THE MARKET (202)"| Job["/discoveries/jobs/:jobId"]
    Job -->|"Status: COMPLETED"| Results["/discoveries/:discoveryId/results?tab=trends"]
    List -->|"Open completed"| Results
    List -->|"Open active job"| Job
    Any["/*"] --> NotFound["NotFoundPage"]
```

## 6. State Management Ownership

| State Domain | Owner | Persistence | Rationale |
| --- | --- | --- | --- |
| Authentication session | `AuthProvider` (React Context + `/auth/session` query) | Server `HttpOnly` cookie; display profile in memory only | Zero tokens in `localStorage`/`sessionStorage`; low-churn updates |
| Discovery list filters/search/sort/page | URL Search Params (`useSearchParams`) | URL | Shareable links, browser back/forward support |
| Discovery list & reference data | TanStack Query | Memory cache (explicit `staleTime`) | Deduplication, cancellation, loading/error states, invalidation |
| Multi-step New Discovery / Review draft | `DiscoveryDraftProvider` (`useReducer` + `sessionStorage` for non-sensitive draft metadata only) | `sessionStorage` (cleared on submit or logout) | Survives step navigation & refresh without storing credentials or raw files |
| File upload progress & validation | Local state inside `FileUploadField` + uploaded refs in draft | File refs only (`fileId`, `fileName`, `sizeBytes`, `contentType`) | Never store binary blobs in browser storage |
| Async market-sensing job status | TanStack Query polling (`refetchInterval`) + URL `:jobId` | Backend authoritative; URL holds `jobId` | Survives page refresh and navigating away/back |
| Results active tab | URL Search Param `?tab=` | URL | Deep-linkable and survives refresh |
| Results tab payloads | TanStack Query per tab (`["results", discoveryId, tab]`) | Memory cache (`staleTime: 5 min`) | Independent loading, caching, error handling, and retry per tab |
| Toast notifications | `ToastProvider` | Memory | Ephemeral UI feedback with `aria-live` |

## 7. Error Handling Strategy

- **Centralized Normalization (`api-error.ts`)**: All transport, timeout (`TimeoutError`), abort, HTTP status (`400`, `401`, `403`, `404`, `408`, `409`, `413`, `422`, `429`, `5xx`), and Zod response-validation failures normalize into typed `ApiError` objects with `code`, `status`, `userMessage`, `requestId`, and optional field-level `details`.
- **No Raw Internals Exposed**: End users only see sanitized business-friendly messages plus a correlation/request ID for support. Stack traces and internal hostnames are never rendered.
- **Session Expiry (`401`)**: Triggers a centralized auth-expiry callback that clears client session state and redirects to `/login` with a validated safe `returnTo` path (preventing open redirects).
- **HTTP Timeouts**: Configurable via `VITE_API_TIMEOUT_MS` (default `60000` ms). Aborting a timed-out HTTP request NEVER cancels a backend market-sensing job.
- **Bounded Retries**: Idempotent GET queries retry transient failures (`network`, `429`, `502`, `503`, `504`) with bounded exponential backoff + jitter. Mutations (`POST`, `DELETE`) never auto-retry to prevent duplicate submissions.
- **Render Failures**: Route-level and app-level `ErrorBoundary` components catch unexpected rendering errors and offer safe recovery.

## 8. Deployment Architecture

```mermaid
flowchart LR
    Dev[Developer Push / PR] --> CI["CI: npm ci → lint → format:check → typecheck → vitest → build"]
    CI --> Artifact["Immutable dist/ Bundle (Content-Hashed Assets)"]
    Artifact --> Container["Docker Image (nginx non-root, port 8080)"]
    Container --> Stage[Staging Environment]
    Stage --> E2E["Playwright E2E + Smoke Checks"]
    E2E -->|Approved| Prod[Production CDN / Static Host / Kubernetes]
    Prod --> Users[Dairy Store Users]
```

Static assets under `/assets/` are served with `Cache-Control: public, immutable` (1 year). `index.html` is served with `Cache-Control: no-cache` so deployments propagate immediately. All SPA routes fall back to `/index.html`.
