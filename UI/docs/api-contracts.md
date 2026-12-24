# Proposed Backend API Contracts & Sequence Diagrams

> **Status:** Proposed contracts pending confirmation with the backend team (`c:\Zafar\App\BE` is currently empty).  
> Every response is validated at runtime in the frontend using Zod schemas.  
> Base path configurable via `VITE_API_BASE_URL` (default `/api/v1`).

## 1. Common Conventions

- **Auth:** `HttpOnly`, `Secure`, `SameSite=Lax` session cookie (`credentials: "include"`).
- **CSRF:** State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) include `X-CSRF-Token` read from the session endpoint or `XSRF-TOKEN` cookie when present.
- **Correlation:** Backend returns `X-Request-Id` on responses and error payloads.
- **Standard Error Shape:**
  ```json
  {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid.",
    "requestId": "req-9f2c8b1a",
    "details": [
      { "field": "markets", "message": "Select at least one market." }
    ]
  }
  ```

## 2. Authentication Endpoints

- `POST /auth/login` — Body: `{ username, password }` → `200 OK` `{ user: { id, username, displayName, role, permissions }, expiresAt, csrfToken? }` (sets `HttpOnly` cookie). `401` on invalid credentials.
- `GET /auth/session` — Returns active session profile `{ user, expiresAt, csrfToken? }` or `401`.
- `POST /auth/logout` — Invalidates server session, clears cookie → `204 No Content`.
- `POST /auth/forgot-password` — Optional (only invoked if `VITE_ENABLE_FORGOT_PASSWORD=true`).

```mermaid
sequenceDiagram
    actor User
    participant Login as LoginPage
    participant Auth as AuthProvider
    participant API as HTTP Client
    participant BFF as Auth API

    User->>Login: Enter username & password, submit
    Login->>Login: Client validation (Zod)
    Login->>Auth: login({ username, password })
    Auth->>API: POST /api/v1/auth/login (credentials: include)
    API->>BFF: HTTPS POST
    alt Valid credentials
        BFF-->>API: 200 OK + Set-Cookie (HttpOnly, Secure, SameSite)
        API-->>Auth: Validated SessionResponse (user, expiresAt, csrfToken)
        Auth-->>Login: Authenticated
        Login-->>User: Redirect to /discoveries (or safe returnTo)
    else Invalid credentials
        BFF-->>API: 401 Unauthorized
        API-->>Auth: ApiError (user-safe message)
        Auth-->>Login: Display inline error
    end
```

## 3. Discovery List Endpoints

- `GET /discoveries?page=1&pageSize=10&search=&status=&market=&sortBy=updatedAt&sortDir=desc`
  - Response:
    ```json
    {
      "items": [
        {
          "discoveryId": "DISC-1001",
          "name": "Q4 Fresh Milk Growth — Northeast",
          "createdBy": "Priya Nair",
          "createdAt": "2026-12-10T09:15:00Z",
          "updatedAt": "2026-12-20T14:32:00Z",
          "status": "COMPLETED",
          "markets": ["Northeast US"],
          "businessObjectives": ["Grow Category Share"],
          "latestJobId": "JOB-9001"
        }
      ],
      "page": 1,
      "pageSize": 10,
      "totalItems": 12,
      "totalPages": 2
    }
    ```
  - Status enum: `DRAFT | QUEUED | ACCEPTED | RUNNING | COMPLETED | FAILED | CANCELLED`.

## 4. Discovery Options & Reference Data Endpoints

- `GET /discovery-options` — Returns selectable backend options:
  - `markets: OptionItem[]`
  - `categories: OptionItem[]`
  - `subCategories: SubCategoryOption[]` (each includes `parentCategoryId`)
  - `storeNetworks: OptionItem[]`
  - `timeFrames: OptionItem[]` (canonical IDs: `LAST_30_DAYS`, `LAST_26_WEEKS`, `LAST_52_WEEKS`)
  - `businessObjectives: OptionItem[]`
  - `brands: OptionItem[]`
  - `keywords: OptionItem[]`
  - `dataSources: OptionItem[]`
  - `searchLocations: OptionItem[]`
  - `constraints: { allowCustomKeywords: boolean; maxFileSizeBytes: number; maxFiles: number; allowedExtensions: string[] }`
- `GET /discovery-options/sub-categories?categoryIds=CAT1,CAT2` — Optional dynamic filter endpoint (frontend also enforces strict category → sub-category consistency when categories change).

```mermaid
sequenceDiagram
    actor User
    participant Form as NewDiscoveryPage
    participant Query as TanStack Query
    participant API as Backend API

    User->>Form: Navigate to /discoveries/new
    Form->>Query: useDiscoveryOptions()
    Query->>API: GET /api/v1/discovery-options
    API-->>Query: Validated options payload
    Query-->>Form: Render checkboxes & controls
    User->>Form: Select/deselect Categories
    Form->>Form: Filter available Sub-Categories & prune invalid selections
    User->>Form: Click Review
    Form->>Form: Validate with Zod + persist draft metadata
    Form-->>User: Navigate to /discoveries/new/review
```

## 5. File Upload Endpoints

- `POST /discoveries/files` — `multipart/form-data` with field `file`.
  - Allowed formats: `.xlsx`, `.json`, `.csv`.
  - Returns `201 Created`:
    ```json
    {
      "fileId": "FILE-8821",
      "fileName": "store-pos-q4.xlsx",
      "sizeBytes": 245812,
      "contentType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "uploadedAt": "2026-12-23T18:30:00Z"
    }
    ```
  - Server enforces extension allowlist, MIME & magic-byte inspection, size limits, and malware scanning.
- `DELETE /discoveries/files/{fileId}` — Removes an uploaded draft file → `204 No Content`.

```mermaid
sequenceDiagram
    actor User
    participant Drop as FileUploadField
    participant XHR as Upload Service (progress + abort)
    participant API as File Upload API

    User->>Drop: Drop or select .xlsx / .json / .csv files
    Drop->>Drop: Validate extension, MIME hint & size limit
    Drop->>XHR: POST /api/v1/discoveries/files (multipart/form-data)
    XHR->>API: Stream bytes with credentials & CSRF header
    API-->>XHR: Progress events (0-100%)
    XHR-->>Drop: Update progress bar
    alt Accepted by server
        API-->>XHR: 201 Created { fileId, fileName, sizeBytes, contentType, uploadedAt }
        XHR-->>Drop: Store file metadata reference in draft
    else Rejected (413 / 415 / 400)
        API-->>XHR: Error JSON
        XHR-->>Drop: Display user-friendly validation error
    end
```

## 6. Market Sensing Asynchronous Job Endpoints

- `POST /market-sensing/jobs`
  - **Note:** `businessObjectives`, `brands`, and `keywords` accept open-ended user-entered text lists (stored in the UI draft cache as separate arrays and sent together in this single request).
  - Request:
    ```json
    {
      "discoveryId": "DISC-1024",
      "discoveryName": "Q1 Organic Yogurt Launch",
      "configuration": {
        "markets": ["MKT-NE"],
        "categories": ["CAT-YOGURT"],
        "subCategories": ["SUB-GREEK"],
        "storeNetworks": ["NET-FLAGSHIP"],
        "timeFrames": ["LAST_26_WEEKS"],
        "businessObjectives": ["OBJ-ASSORTMENT"],
        "brands": ["BRD-ALPINE"],
        "keywords": ["high-protein", "low-sugar"],
        "dataSources": ["DS-POS", "DS-SOCIAL"],
        "searchLocations": ["LOC-BOSTON"]
      },
      "files": [
        { "fileId": "FILE-8821", "fileName": "store-pos-q4.xlsx", "sizeBytes": 245812, "contentType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "uploadedAt": "2026-12-23T18:30:00Z" }
      ]
    }
    ```
  - Response: `202 Accepted`
    ```json
    {
      "jobId": "JOB-9042",
      "discoveryId": "DISC-1024",
      "discoveryName": "Q1 Organic Yogurt Launch",
      "status": "QUEUED",
      "message": "Market sensing request accepted and queued for processing.",
      "progressPercent": null,
      "createdAt": "2026-12-23T18:35:00Z",
      "updatedAt": "2026-12-23T18:35:00Z"
    }
    ```
- `GET /market-sensing/jobs/{jobId}`
  - Returns job status: `QUEUED | ACCEPTED | RUNNING | COMPLETED | FAILED | CANCELLED`, optional `progressPercent` (number `0..100` or `null` — never fabricated by the frontend), `message`, `errorCode?`, `errorMessage?`, `createdAt`, `updatedAt`, `completedAt?`.
  - Returns `404` for expired/invalid job IDs.

```mermaid
sequenceDiagram
    actor User
    participant Review as ReviewDiscoveryPage
    participant Client as API Client (60s HTTP timeout)
    participant API as Market Sensing API
    participant Worker as Async Sensing Worker
    participant JobPage as MarketSensingJobPage

    User->>Review: Click SENSE THE MARKET
    Review->>Review: Validate complete configuration & lock button
    Review->>Client: POST /api/v1/market-sensing/jobs
    Client->>API: HTTPS POST (timeout = VITE_API_TIMEOUT_MS)
    API->>Worker: Enqueue long-running sensing job
    API-->>Client: 202 Accepted { jobId, discoveryId, status: "QUEUED" }
    Client-->>Review: Return accepted job
    Review-->>User: Navigate to /discoveries/jobs/{jobId}
    Note over Client,Worker: An HTTP timeout only aborts the HTTP call, never the backend job.
    JobPage->>JobPage: Start job status tracker
```

```mermaid
sequenceDiagram
    participant Tracker as useMarketSensingJobPolling
    participant Client as API Client
    participant API as Jobs API

    loop Until terminal status (COMPLETED / FAILED / CANCELLED)
        Tracker->>Client: GET /api/v1/market-sensing/jobs/{jobId} (no overlap)
        Client->>API: HTTPS GET
        alt Network / 5xx transient error
            API--xClient: Error / Timeout
            Client-->>Tracker: ApiError
            Tracker->>Tracker: Bounded exponential backoff + jitter (max retries)
        else 200 OK
            API-->>Client: { status, message, progressPercent?, updatedAt }
            Client-->>Tracker: Validated JobStatus
            alt status == COMPLETED
                Tracker->>Tracker: Stop polling & navigate to /discoveries/{id}/results
            else status == FAILED or CANCELLED
                Tracker->>Tracker: Stop polling & show recovery actions
            else Active status
                Tracker->>Tracker: Schedule next poll (VITE_JOB_POLL_INTERVAL_MS)
            end
        end
    end
```

## 7. Market Sensing Results Endpoints

Each results tab loads independently so one slow or unavailable section does not block the rest of the workspace:

- `GET /discoveries/{discoveryId}/results/trends`
- `GET /discoveries/{discoveryId}/results/signals`
- `GET /discoveries/{discoveryId}/results/root-cause`
- `GET /discoveries/{discoveryId}/results/stock-action`
- `GET /discoveries/{discoveryId}/results/assortment-plan`

```mermaid
sequenceDiagram
    actor User
    participant Results as ResultsPage
    participant Tab as Lazy Tab Module
    participant Query as TanStack Query
    participant API as Results API

    User->>Results: Open /discoveries/{id}/results?tab=trends
    Results->>Tab: Dynamic import(TrendsTab)
    Tab->>Query: useResultsSection(discoveryId, "trends")
    alt Cached & fresh
        Query-->>Tab: Return cached data
    else Cache miss
        Query->>API: GET /api/v1/discoveries/{id}/results/trends
        API-->>Query: Validated JSON payload
        Query-->>Tab: Render charts & tables
    end
    User->>Results: Switch to Signals tab
    Results->>Results: Update URL ?tab=signals
    Results->>Tab: Dynamic import(SignalsTab)
    Tab->>Query: useResultsSection(discoveryId, "signals")
    Query->>API: GET /api/v1/discoveries/{id}/results/signals
```
