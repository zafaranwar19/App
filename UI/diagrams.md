# Enterprise React Architecture Diagrams

These Mermaid diagrams are illustrative starting points. Replace example actors, services, and boundaries with the actual system context.

## 1. C4 System Context

Shows the product, users, and external systems. It answers: who uses the system and what external systems does it depend on?

```mermaid
flowchart LR
    Admin[Administrator]
    Staff[Operations User]
    System[Enterprise Web Portal]
    IdP[Identity Provider]
    API[Backend API Platform]
    Telemetry[Monitoring Platform]

    Admin -->|Manage users and roles| System
    Staff -->|Use operational dashboard| System
    System -->|OIDC sign-in| IdP
    System -->|HTTPS API requests| API
    System -->|Client telemetry| Telemetry
```

## 2. C4 Container / frontend deployment view

Shows the major runtime containers and communication paths.

```mermaid
flowchart TB
    Browser[Browser]
    CDN[CDN / Static Asset Host]
    SPA[React SPA: UI + Router + Feature Modules]
    BFF[Backend-for-Frontend / API Gateway]
    Services[Backend Microservices]
    DB[(Databases)]
    IdP[Identity Provider]
    Obs[Observability Platform]

    Browser --> CDN
    CDN --> SPA
    SPA -->|HTTPS, session cookie| BFF
    BFF --> Services
    Services --> DB
    Browser -->|Sign-in redirect| IdP
    BFF -->|OIDC token exchange| IdP
    SPA -->|Sanitized telemetry| Obs
    BFF --> Obs
```

## 3. Frontend component architecture

```mermaid
flowchart TB
    Main[main.tsx]
    Providers[App Providers]
    Router[Router]
    Layout[Authenticated Layout]
    Pages[Feature Pages]
    Components[Feature Components]
    Hooks[Feature Hooks]
    Query[Server State / Query Cache]
    API[API Client / Adapters]
    Backend[Backend APIs]
    Shared[Shared UI and Utilities]

    Main --> Providers --> Router --> Layout --> Pages
    Pages --> Components
    Pages --> Hooks
    Components --> Shared
    Hooks --> Query
    Hooks --> API --> Backend
```

## 4. API request sequence

```mermaid
sequenceDiagram
    actor User
    participant Page as React Page
    participant Hook as Feature Query Hook
    participant Cache as Query Cache
    participant Client as API Client
    participant API as Backend API

    User->>Page: Open users page
    Page->>Hook: Request users
    Hook->>Cache: Read cached query
    alt Fresh cached data
        Cache-->>Hook: Cached users
    else Cache miss or stale
        Hook->>Client: GET /api/users
        Client->>API: HTTPS request
        API-->>Client: JSON + status + request ID
        Client-->>Hook: Parsed/validated result
        Hook->>Cache: Store result
    end
    Hook-->>Page: Data / loading / error state
    Page-->>User: Render UI
```

## 5. Authentication sequence — BFF pattern

```mermaid
sequenceDiagram
    actor User
    participant Browser
    participant BFF
    participant IdP as Identity Provider

    User->>Browser: Select Sign in
    Browser->>BFF: Start authorization
    BFF->>IdP: Authorization request
    IdP-->>Browser: Redirect to sign-in
    User->>IdP: Authenticate
    IdP-->>BFF: Authorization code callback
    BFF->>IdP: Exchange code + PKCE verifier
    IdP-->>BFF: Tokens
    BFF-->>Browser: Set Secure HttpOnly session cookie
    Browser->>BFF: API request + session cookie
    BFF->>BFF: Validate session and authorize
    BFF-->>Browser: API response
```

The exact protocol flow depends on the identity architecture. Use a reviewed OIDC implementation; do not hand-roll protocol validation.

## 6. State ownership

```mermaid
flowchart TB
    UI[React UI]
    Local[Local UI State]
    URL[URL State]
    Form[Form State]
    Server[Server State / Query Cache]
    Global[Shared Client State, only if justified]
    API[API Layer]
    Backend[Backend]

    UI --> Local
    UI --> URL
    UI --> Form
    UI --> Server
    UI --> Global
    Server --> API --> Backend
```

## 7. Deployment architecture

```mermaid
flowchart LR
    Dev[Developer]
    Git[Git Repository]
    CI[CI Quality Pipeline]
    Artifact[Immutable Build Artifact]
    Stage[Staging CDN / Static Host]
    Tests[Smoke + E2E Tests]
    Prod[Production CDN / Static Host]
    Users[Users]

    Dev --> Git --> CI --> Artifact --> Stage --> Tests
    Tests -->|Approved| Prod --> Users
```

## 8. CI/CD pipeline

```mermaid
flowchart TD
    Commit[Commit / Pull Request]
    Install[Install from lockfile]
    Lint[Format + Lint]
    Types[Type Check]
    Tests[Unit + Component Tests]
    Security[Dependency + Secret Scan]
    Build[Production Build]
    E2E[E2E / Smoke Tests]
    Deploy[Deploy]
    Verify[Monitor and Verify]
    Rollback[Rollback]

    Commit --> Install --> Lint --> Types --> Tests --> Security --> Build --> E2E --> Deploy --> Verify
    Verify -->|Healthy| Done[Release Complete]
    Verify -->|Unhealthy| Rollback
```
