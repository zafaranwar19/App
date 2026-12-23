# MASTER IMPLEMENTATION PROMPT
## Enterprise Dairy Store Market Discovery – React.js Single Page Application

### 1. ROLE AND RESPONSIBILITIES

Act as a Principal React.js Architect, Senior Frontend Engineer, Enterprise Application Architect, UI/UX Architect, Application Security Engineer, and Performance Engineer.

You are responsible for designing, architecting, implementing, testing, documenting, and preparing a production-ready React.js Single Page Application (SPA).

The application is called:

**Dairy Store Market Discovery Platform**

The application allows authorized dairy-store business users to configure market discovery searches, submit market-sensing requests, and analyze the resulting business intelligence.

Follow enterprise-grade software engineering practices throughout the implementation.

Do not take shortcuts that compromise architecture, security, maintainability, scalability, accessibility, or performance.

---

### 2. MANDATORY ENGINEERING SKILLS AND DOCUMENTATION

The repository contains an existing React Enterprise Skill Pack.

You MUST read and follow these files before implementing the application.

Primary instruction file:

- `skills.md`

Supporting engineering documentation:

- `architecture.md`
- `technology-stack.md`
- `coding-standards.md`
- `security-checklist.md`
- `performance-checklist.md`
- `testing-strategy.md`
- `diagrams.md`
- `reference-application.md`
- `production-readiness.md`
- `README.md`

#### Rules for using the Skill Pack

1. Read `skills.md` completely before writing application code.
2. Treat `skills.md` as the primary engineering instruction document.
3. Read `architecture.md` before defining application architecture and feature boundaries.
4. Read `technology-stack.md` before selecting or installing dependencies.
5. Read `coding-standards.md` before implementing components, hooks, services, and utilities.
6. Read `security-checklist.md` before implementing authentication, authorization, file uploads, and API communication.
7. Read `performance-checklist.md` before implementing rendering, large forms, data loading, and result visualization.
8. Read `testing-strategy.md` before creating tests.
9. Read `diagrams.md` before creating architecture and sequence diagrams.
10. Read `reference-application.md` to understand the expected implementation patterns.
11. Read `production-readiness.md` before declaring the application production-ready.

When implementing a feature:

- Identify the relevant skill-pack documents.
- Read the relevant instructions.
- Follow the established conventions.
- Do not introduce conflicting architectural patterns.
- Do not duplicate functionality that already exists.
- Do not silently modify the Skill Pack to accommodate poor implementation choices.

If a requirement conflicts with the Skill Pack, identify the conflict, explain it, and recommend an architectural resolution before proceeding.

If a required file is missing, report it and continue only with clearly documented assumptions.

---

### 3. APPLICATION TECHNOLOGY

Follow the versions and recommendations in `technology-stack.md`.

The intended technology direction is:

- React.js
- TypeScript
- Vite
- React Router
- Modern React Hooks
- Reusable functional components
- Centralized API communication
- Server-state management
- Client-side form-state management
- Responsive CSS architecture
- Automated testing

Do not introduce unnecessary libraries.

Select appropriate solutions for:

- Multi-select checkbox controls.
- Form validation.
- File uploads.
- API communication.
- Asynchronous job-status tracking.
- Charts and business intelligence visualizations.
- Notifications and error handling.

All dependencies must be justified.

---

### 4. APPLICATION FUNCTIONAL REQUIREMENTS

Build the application with the following user journey.

USER LOGIN
    |
    v
DISCOVERY LIST
    |
    v
NEW DISCOVERY
    |
    v
REVIEW DISCOVERY
    |
    v
SENSE THE MARKET
    |
    v
MARKET SENSING PROCESS
    |
    v
MARKET SENSING RESULTS
    |
    +---- Trends
    +---- Signals
    +---- Root Cause
    +---- Stock Action
    +---- Assortment Plan

Each stage must be implemented as a properly separated feature.

---

### 5. LOGIN SCREEN

Create a login screen for dairy-store business users.

Fields:

- Username
- Password

Actions:

- Login
- Forgot Password (only if supported by the backend authentication API)

Functional requirements:

1. Validate username and password.
2. Display appropriate validation messages.
3. Invoke the authentication backend API.
4. Handle successful authentication.
5. Handle invalid credentials.
6. Handle network failures.
7. Securely manage authentication tokens.
8. Protect authenticated routes.
9. Redirect successfully authenticated users to Discovery List.
10. Redirect unauthenticated users to Login.

Security requirements:

- Never store plaintext passwords.
- Never hardcode credentials.
- Never expose access tokens in logs.
- Follow secure token-storage practices.
- Handle token expiration.
- Implement logout.
- Protect against unauthorized API access.

---

### 6. DISCOVERY LIST PAGE

After successful login, navigate to:

`/discoveries`

Display previously created market discoveries.

Each discovery should support displaying available backend fields such as:

- Discovery ID
- Discovery Name
- Created By
- Created Date
- Status
- Last Updated
- Market
- Selected Business Objective

Do not invent backend fields. Obtain the actual response schema from the backend API contract.

Provide:

- Discovery list.
- Search functionality.
- Filtering.
- Sorting.
- Pagination.
- Loading indicators.
- Empty-state messages.
- Error-state messages.

Provide a prominent plus (+) action button.

When clicked, navigate to:

`/discoveries/new`

The plus button must be accessible and clearly communicate that the user is creating a new discovery.

---

### 7. NEW DISCOVERY PAGE

Create a configurable market-discovery form.

The form must obtain all available selection options asynchronously from backend APIs.

Do not hardcode business selection values in React components.

#### 7.1 Market

Multi-select checkbox control.

Example values must come from the backend.

#### 7.2 Category

Multi-select checkbox control.

Populate options from backend APIs.

#### 7.3 Sub-Category

Multi-select checkbox control.

Populate options from backend APIs.

Where applicable, support dependencies:

Category → Sub-Category.

When the selected categories change, update available subcategories appropriately.

Do not retain invalid subcategory selections.

#### 7.4 Store Network

Multi-select checkbox control.

Use one canonical Store Network field. Do not implement duplicate controls for the repeated store_network requirement.

#### 7.5 Time Frames

Multi-select checkbox control.

Provide these predefined options:

- Last 30 Days
- Last 26 Weeks
- Last 52 Weeks

Store the selected values in a structured form model.

#### 7.6 Business Objective

Multi-select checkbox control.

Options must come from the backend.

#### 7.7 Brands

Multi-select checkbox control.

Options must come from the backend.

#### 7.8 Keywords

Provide an appropriate multi-select or searchable multi-value input.

Allow users to select available keywords and add custom keywords if permitted by backend requirements.

#### 7.9 Data Sources

Multi-select checkbox control.

Retrieve available data sources asynchronously from backend APIs.

#### 7.10 Search Location

Provide an appropriate selection control to specify where the user wants to perform the market search.

The actual options and business rules must be retrieved from the backend.

#### 7.11 File Upload

Allow multiple file uploads.

Supported formats:

- `.xlsx`
- `.json`
- `.csv`

Requirements:

- Multiple file selection.
- Drag-and-drop support.
- Display uploaded filenames.
- Display file sizes.
- Remove individual uploaded files.
- Validate extensions.
- Validate MIME types where applicable.
- Enforce configurable file-size limits.
- Display upload errors.
- Prevent unsupported file uploads.
- Handle upload progress where supported.

Never trust client-side file validation alone. Backend validation is mandatory.

#### 7.12 Form Navigation

Provide:

- Cancel
- Review

The Review button navigates to:

`/discoveries/new/review`

Preserve all entered selections and uploaded-file references when navigating between stages.

Avoid losing form state when users navigate backward and forward.

---

### 8. REVIEW DISCOVERY PAGE

Create a review page that displays every selected discovery parameter.

Display the following sections:

- Markets
- Categories
- Subcategories
- Store Networks
- Time Frames
- Business Objectives
- Brands
- Keywords
- Data Sources
- Search Locations
- Uploaded Files

Requirements:

1. Display selected values clearly.
2. Allow editing individual sections.
3. Allow navigation back to the discovery form.
4. Preserve previously entered values.
5. Validate mandatory fields.
6. Display validation errors before submission.
7. Provide a prominent final action button.

Final action:

**SENSE THE MARKET**

When clicked:

1. Validate the complete discovery configuration.
2. Prevent duplicate submissions.
3. Create a structured request payload.
4. Submit the discovery request to the backend.
5. Display the processing state.
6. Start asynchronous job tracking.

---

### 9. ASYNCHRONOUS MARKET SENSING ARCHITECTURE

This is a critical part of the application.

Market sensing may take longer than a normal HTTP request.

The application must NOT assume that market sensing will finish within the lifetime of one HTTP connection.

Implement an asynchronous job-processing integration.

Recommended interaction:

1. User clicks Sense the Market.
2. Frontend submits a request to the backend.
3. Backend accepts the request.
4. Backend returns an HTTP 202 Accepted response containing a job identifier.
5. Frontend stores the job identifier.
6. Frontend displays processing status.
7. Frontend periodically checks job status using a configurable polling interval.
8. Backend reports job progress and completion.
9. Frontend navigates to the results page when processing succeeds.

Example API interaction:

POST /api/market-sensing/jobs

Example request:

{
  "discoveryId": "DISC-001",
  "configuration": {
    "markets": [],
    "categories": [],
    "subCategories": [],
    "storeNetworks": [],
    "timeFrames": [],
    "businessObjectives": [],
    "brands": [],
    "keywords": [],
    "dataSources": [],
    "searchLocations": []
  },
  "files": []
}

Example response:

{
  "jobId": "JOB-001",
  "status": "QUEUED",
  "message": "Market sensing request accepted"
}

The actual API contract must be confirmed with the backend team.

#### 9.1 HTTP Timeout Configuration

Implement a configurable HTTP request timeout.

Initial default:

60 seconds.

Example configuration:

VITE_API_TIMEOUT_MS=60000

Important:

The 60-second timeout applies to the HTTP request or individual network operation. It must NOT cancel the backend market-sensing job.

The backend job must continue independently.

Do not hold a single HTTP connection open while the backend performs a long-running market-sensing operation.

#### 9.2 Job Status Tracking

Implement an API integration such as:

GET /api/market-sensing/jobs/{jobId}

Possible statuses:

- QUEUED
- ACCEPTED
- RUNNING
- COMPLETED
- FAILED
- CANCELLED

The actual status contract must be agreed with the backend.

Requirements:

- Configurable polling interval.
- Configurable request timeout.
- Stop polling when the job reaches a terminal state.
- Handle temporary network failures.
- Retry transient failures using bounded exponential backoff.
- Avoid duplicate polling requests.
- Support recovery after page refresh.
- Allow users to navigate away and return to the job.
- Handle expired or invalid job IDs.
- Prevent unnecessary background polling.

If the backend supports Server-Sent Events or WebSockets, evaluate whether they are more appropriate than polling. Keep the integration abstract enough to support either approach.

#### 9.3 Processing UI

Create a dedicated processing screen.

Display:

- Discovery name or ID.
- Job ID.
- Current job status.
- Processing message.
- Progress percentage, only if supplied by the backend.
- Last status update.
- Retry or recovery information where appropriate.

Do not fabricate progress percentages.

When the job completes successfully, navigate to:

`/discoveries/{discoveryId}/results`

When the job fails, display a meaningful error and appropriate recovery action.

---

### 10. MARKET SENSING RESULTS PAGE

Create a dedicated results page.

The page must have the following five tabs:

1. Trends
2. Signals
3. Root Cause
4. Stock Action
5. Assortment Plan

Route:

`/discoveries/{discoveryId}/results`

Each tab must be an independently maintainable feature module.

#### 10.1 Trends Tab

Display backend-generated market trends.

Support appropriate visualizations such as:

- Trend charts.
- Time-series charts.
- Category-level trends.
- Subcategory-level trends.
- Brand-level trends.
- Store-network comparisons.

Use backend-provided data.

#### 10.2 Signals Tab

Display market signals identified by the backend.

Support:

- Signal classification.
- Signal strength.
- Signal descriptions.
- Related categories.
- Related brands.
- Relevant time periods.

Use the actual backend response schema.

#### 10.3 Root Cause Tab

Display identified business root causes.

Support:

- Root-cause classification.
- Business explanation.
- Supporting evidence.
- Related market signals.
- Relevant categories and subcategories.
- Relevant store networks.

Avoid inventing explanations that are not provided by the backend.

#### 10.4 Stock Action Tab

Display suggested inventory and stock-related actions.

Support relevant information such as:

- Stock recommendations.
- Potential out-of-stock risks.
- Overstock risks.
- Replenishment recommendations.
- SKU-level actions.
- Store-level actions.
- Supporting business rationale.

The final fields depend on the backend API.

#### 10.5 Assortment Plan Tab

Display assortment recommendations.

Support:

- Recommended assortment changes.
- SKU recommendations.
- Category recommendations.
- Subcategory recommendations.
- Brand-level recommendations.
- Store-network-specific recommendations.
- Supporting business justification.

Use appropriate charts and tables.

#### Results Page Requirements

- Lazy-load tab modules where appropriate.
- Retrieve data from backend APIs.
- Display loading, empty, error, and success states.
- Preserve selected tab during appropriate navigation.
- Avoid fetching the same data repeatedly.
- Cache results where appropriate.
- Support refresh and recovery.
- Handle unavailable result sections independently.

---

### 11. APPLICATION ROUTING

Implement proper React Router routing.

Suggested routes:

/login

/discoveries

/discoveries/new

/discoveries/new/review

/discoveries/jobs/:jobId

/discoveries/:discoveryId/results

Use route guards for authenticated pages.

Ensure that:

- Unauthenticated users cannot access protected pages.
- Refreshing a protected page does not unnecessarily lose application state.
- Direct navigation to a valid results URL works.
- Invalid routes display a meaningful Not Found page.
- Browser back and forward navigation work correctly.

---

### 12. APPLICATION STATE MANAGEMENT

Define a clear state-management architecture.

Separate:

- Authentication state.
- Discovery form state.
- Discovery list state.
- Backend reference-data state.
- Market-sensing job state.
- Results state.

Use appropriate state-management mechanisms.

Do not place the entire application state into one global context.

Avoid unnecessary component re-rendering.

Ensure that multi-step form data is preserved during navigation and restored when appropriate.

Do not rely exclusively on browser memory for long-running job recovery.

---

### 13. API INTEGRATION ARCHITECTURE

Create a centralized API integration layer.

Organize API functionality by business feature.

Suggested structure:

services/api/
    apiClient.ts
    apiConfig.ts
    apiErrorHandler.ts

services/authentication/
    authenticationApi.ts

services/discovery/
    discoveryApi.ts
    discoveryOptionsApi.ts

services/market-sensing/
    marketSensingApi.ts
    marketSensingJobApi.ts
    marketSensingResultsApi.ts

Requirements:

- Centralized API configuration.
- Configurable base URL.
- Configurable timeout.
- Authentication handling.
- Standardized request and response handling.
- Consistent error handling.
- Request cancellation where appropriate.
- Retry policies for safe transient operations.
- Typed request and response models.
- No API calls directly embedded inside presentation components.

Do not invent production API endpoints without documenting them as proposed contracts.

---

### 14. UI/UX DESIGN REQUIREMENTS

Design a modern enterprise dairy-retail analytics application.

The interface must be:

- Professional.
- Clean.
- Responsive.
- Intuitive.
- Accessible.
- Consistent across all pages.

Use a consistent design system.

Define:

- Typography.
- Colors.
- Spacing.
- Buttons.
- Form controls.
- Checkboxes.
- Tabs.
- Tables.
- Cards.
- Notifications.
- Dialogs.
- Loading indicators.
- Empty states.

The New Discovery page should be organized into logical sections rather than presenting all checkboxes as one overwhelming form.

Use expandable sections or suitable grouping when necessary.

The Review page should make the selected configuration easy to understand.

The Results page should prioritize business insights and actionable information.

Support desktop, tablet, and mobile screen sizes.

Follow accessibility standards, including keyboard navigation, visible focus indicators, semantic HTML, and appropriate ARIA attributes.

---

### 15. ERROR HANDLING AND RESILIENCE

Implement centralized error handling.

Handle:

- Authentication failures.
- Authorization failures.
- Network errors.
- Request timeouts.
- Backend validation failures.
- File upload failures.
- Invalid API responses.
- Job failures.
- Job polling failures.
- Empty results.
- Session expiration.

Display business-friendly messages.

Do not expose internal stack traces or sensitive backend information to users.

Log technical errors appropriately without exposing credentials or sensitive data.

---

### 16. TESTING REQUIREMENTS

Follow `testing-strategy.md`.

Implement:

#### Unit Tests

- Login validation.
- Form validation.
- Multi-select components.
- Dependent category/subcategory behavior.
- File validation.
- API services.
- Job-status handling.
- Timeout handling.
- Result transformation utilities.

#### Integration Tests

- Successful login.
- Failed login.
- Discovery creation.
- Reference-data loading.
- Review and edit.
- Market-sensing submission.
- Job polling.
- Job completion.
- Job failure.
- Results retrieval.

#### End-to-End Tests

Test the complete journey:

1. Open the application.
2. Login.
3. View Discovery List.
4. Create a new discovery.
5. Select markets.
6. Select categories and subcategories.
7. Select store networks.
8. Select time frames.
9. Select business objectives.
10. Select brands.
11. Add keywords.
12. Select data sources.
13. Select search locations.
14. Upload multiple supported files.
15. Review selections.
16. Edit selections.
17. Submit Sense the Market.
18. Observe asynchronous processing.
19. Receive successful completion.
20. View Trends.
21. View Signals.
22. View Root Cause.
23. View Stock Action.
24. View Assortment Plan.

Test failures, retries, refreshes, and timeout scenarios as well.

---

### 17. ARCHITECTURE DOCUMENTATION

Before or alongside implementation, create the following documents:

1. Application architecture overview.
2. C4 Context Diagram.
3. C4 Container Diagram.
4. Frontend feature/component architecture.
5. Application routing diagram.
6. Login sequence diagram.
7. Discovery creation sequence diagram.
8. File upload sequence diagram.
9. Market-sensing asynchronous processing sequence diagram.
10. Job polling sequence diagram.
11. Results retrieval sequence diagram.
12. API contract documentation.
13. Application state-management documentation.
14. Error-handling strategy.
15. Deployment architecture.

Use Mermaid or PlantUML as appropriate.

The diagrams must reflect the actual implemented architecture, not merely theoretical architecture.

---

### 18. IMPLEMENTATION APPROACH

Implement the application incrementally.

Do not attempt to generate the entire application in one uncontrolled code-generation step.

Follow these phases.

**PHASE 1 – Repository Assessment**

- Inspect the existing repository.
- Read all mandatory Skill Pack files.
- Inspect existing dependencies.
- Identify existing components and services.
- Identify existing conventions.
- Document gaps and assumptions.
- Propose the architecture.

**PHASE 2 – Foundation**

- Configure application entry points.
- Configure routing.
- Configure application providers.
- Configure API client.
- Configure environment variables.
- Configure global error handling.
- Configure the design system.

**PHASE 3 – Authentication**

- Implement login.
- Implement token management.
- Implement protected routes.
- Implement logout.
- Write tests.

**PHASE 4 – Discovery List**

- Implement discovery retrieval.
- Implement list presentation.
- Implement search, filters, and pagination.
- Implement create-discovery navigation.
- Write tests.

**PHASE 5 – New Discovery**

- Implement backend-driven reference-data retrieval.
- Implement multi-select controls.
- Implement dependent selection behavior.
- Implement file uploads.
- Implement form validation.
- Implement state persistence.
- Write tests.

**PHASE 6 – Review Discovery**

- Implement review screen.
- Implement editing.
- Implement validation.
- Implement final submission preparation.
- Write tests.

**PHASE 7 – Asynchronous Market Sensing**

- Implement job submission.
- Implement HTTP timeout configuration.
- Implement job-status retrieval.
- Implement polling or supported real-time updates.
- Implement failure handling.
- Implement recovery after refresh.
- Write tests.

**PHASE 8 – Results**

- Implement Trends.
- Implement Signals.
- Implement Root Cause.
- Implement Stock Action.
- Implement Assortment Plan.
- Implement independent data-loading states.
- Write tests.

**PHASE 9 – Production Readiness**

- Security review.
- Performance review.
- Accessibility review.
- Test coverage review.
- Error-handling review.
- Build verification.
- Production configuration.
- Documentation completion.

---

### 19. CODING RULES

Strictly follow these rules:

1. Use TypeScript with appropriate strict compiler settings.
2. Use reusable functional React components.
3. Follow separation of concerns.
4. Keep business logic outside presentation components.
5. Avoid oversized components.
6. Avoid unnecessary prop drilling.
7. Avoid unnecessary global state.
8. Avoid duplicate API logic.
9. Avoid hardcoded backend selection options.
10. Avoid hardcoded credentials.
11. Avoid direct DOM manipulation unless justified.
12. Avoid `any` unless explicitly justified.
13. Implement meaningful interfaces and types.
14. Implement proper loading and error states.
15. Write complete working code, not pseudocode.
16. Do not leave critical functionality as TODO comments.
17. Do not silently replace existing project conventions.
18. Do not introduce dependencies without justification.
19. Do not claim a feature is implemented until it has been tested.
20. Maintain documentation alongside code changes.

When writing code, provide complete files and imports rather than disconnected snippets.

---

### 20. REQUIRED DELIVERABLES

At completion, provide:

1. Complete React SPA source code.
2. Application architecture documentation.
3. Mermaid/PlantUML architecture diagrams.
4. API integration documentation.
5. TypeScript interfaces and models.
6. Reusable component documentation.
7. Environment configuration template.
8. Unit tests.
9. Integration tests.
10. End-to-end tests.
11. README with installation instructions.
12. Local development instructions.
13. Production build instructions.
14. Deployment instructions.
15. Security and production-readiness checklist.

Also provide a summary containing:

- Features implemented.
- Architecture decisions.
- Files created.
- Files modified.
- Dependencies introduced.
- Backend API contracts required.
- Tests executed.
- Tests passed and failed.
- Known limitations.
- Outstanding backend dependencies.

---

### 21. MOST IMPORTANT EXECUTION INSTRUCTION

Before writing any code, complete PHASE 1.

Do not skip reading `skills.md`.

Do not assume that you already understand the existing repository.

Do not recreate the Skill Pack.

Do not replace existing architectural conventions without justification.

Use the Skill Pack as the engineering standard for every implementation phase.

At the end of each phase:

1. Summarize the work completed.
2. List files created and modified.
3. Explain important architectural decisions.
4. Execute relevant tests.
5. Report test results.
6. Identify remaining work.
7. Confirm compliance with the relevant Skill Pack documents.

Work incrementally, maintain production-quality code, and ensure the final application implements the complete Dairy Store Market Discovery business workflow.