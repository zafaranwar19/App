# Dairy Store Market Discovery Platform — Application Guide

Enterprise React.js Single Page Application (SPA) for configuring dairy-retail market discoveries, submitting asynchronous market-sensing jobs, and analyzing resulting intelligence across **Trends**, **Signals**, **Root Cause**, **Stock Action**, and **Assortment Plan**.

> The Skill Pack's original `README.md` and all Skill Pack standards documents are preserved unmodified in this directory.

## Quick Start

### Prerequisites

- Node.js `>= 22` (verified on `v24.14.1`)
- npm `>= 10` (verified on `11.11.0`)

### Install

```bash
npm install
```

### Local Development

```bash
npm run dev
```

Runs at `http://localhost:5173`.

By default, `.env.development` enables the opt-in **MSW network-boundary mock layer** (`VITE_ENABLE_MOCK_API=true`) because `c:\Zafar\App\BE` does not yet contain a backend service.

**Local mock login credentials (dev/test MSW handler only — never bundled in production components):**
- Username: `dairy.analyst`
- Password: `MarketPulse!2026`

To connect to a real backend API, set in `.env.local`:

```dotenv
VITE_ENABLE_MOCK_API=false
VITE_API_BASE_URL=https://your-bff-host/api/v1
VITE_API_TIMEOUT_MS=60000
VITE_JOB_POLL_INTERVAL_MS=2500
VITE_JOB_MAX_POLL_RETRIES=5
```

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on port `5173` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run strict TypeScript checking (`tsc -b --noEmit`) |
| `npm run lint` | Run ESLint static analysis |
| `npm run format:check` | Check Prettier formatting |
| `npm run test` | Run Vitest unit & integration test suite |
| `npm run test:e2e` | Run Playwright E2E test suite |

## Application Routes

| Route | Purpose |
| --- | --- |
| `/login` | Business user login (server-managed `HttpOnly` cookie session model) |
| `/discoveries` | Discovery list with search, filters, sorting, pagination, and `+ New Discovery` action |
| `/discoveries/new` | Backend-driven discovery configuration form with Category → Sub-Category dependency & multi-file upload |
| `/discoveries/new/review` | Full configuration review with per-section Edit links and `SENSE THE MARKET` submission |
| `/discoveries/jobs/:jobId` | Asynchronous job tracker with polling, exponential backoff, refresh recovery, and terminal states |
| `/discoveries/:discoveryId/results` | Five lazy-loaded, independently fetched result tabs (`?tab=trends\|signals\|root-cause\|stock-action\|assortment-plan`) |

## Architecture & Documentation

- [Phase 1 Assessment & Conflict Resolutions](docs/phase-1-assessment.md)
- [Application Architecture & Diagrams](docs/architecture.md)
- [Proposed Backend API Contracts & Sequence Diagrams](docs/api-contracts.md)
- [Production Readiness Checklist](docs/production-readiness.md)

## Production Build & Container Deployment

```bash
npm run typecheck && npm run lint && npm run test && npm run build
docker build -t dairy-market-discovery-ui:1.0.0 .
docker run -p 8080:8080 dairy-market-discovery-ui:1.0.0
```
