# Enterprise React Technology Stack

## 1. Recommended baseline

The stack should solve the product's actual requirements. The following is a practical default for a long-lived API-driven enterprise SPA.

| Area | Baseline | Priority | Choose an alternative when |
|---|---|---|---|
| UI | React + React DOM | Mandatory for React app | Product requires another rendering platform |
| Language | TypeScript, strict mode | Strongly recommended | Small throwaway prototype only |
| Build | Vite | Strongly recommended | SSR/framework requirements favor a React framework |
| Routing | React Router | Situational | App has no meaningful client-side routes or another framework owns routing |
| Remote state | TanStack Query | Situational | App has only a few simple requests |
| Local state | React `useState` / `useReducer` | Mandatory capability | — |
| Global client state | Redux Toolkit or Zustand | Situational | Avoid if state can remain local, in URL, or server-owned |
| HTTP | `fetch` | Strong default | Axios where interceptors, established conventions, or adapter features are valuable |
| Styling | CSS Modules, CSS, or Tailwind | Choose one primary approach | Existing design system dictates another |
| UI library | MUI or another accessible design system | Optional | Product needs custom visual language or minimal dependencies |
| Forms | React Hook Form | Situational | Native forms suffice |
| Validation | Zod | Strongly recommended for complex boundaries/forms | Yup or another schema tool already standardized |
| Unit/component tests | Vitest + React Testing Library | Strongly recommended for Vite | Jest where existing ecosystem/configuration requires it |
| E2E | Playwright | Strongly recommended | Cypress if team workflow and ecosystem favor it |
| Lint | ESLint | Strongly recommended | — |
| Formatting | Prettier | Strongly recommended | — |
| Documentation | Storybook | Optional | Component catalog/documentation is valuable |
| Package manager | npm or pnpm | Choose and standardize | Existing repository standard |
| Container | Docker | Situational | Static hosting platform handles deployment |
| Web server | Nginx | Situational | CDN/static host serves assets and routes |
| Monitoring | Sentry or equivalent + browser telemetry | Strongly recommended for production | Existing observability platform |

## 2. Version snapshot

**Snapshot date: 2026-12-23.** These are observed current stable versions in the sources checked for this pack, not a promise that every plugin or integration has been tested together.

| Package | Observed stable version | Notes |
|---|---:|---|
| React | 19.3.1 | React documentation identifies 19.3 as latest; release listing shows 19.3.1 |
| React DOM | 19.3.1 | Keep aligned with React |
| TypeScript | 7.1.2 | Confirm compatibility with ESLint parser, build tooling, and editor extensions |
| Vite | 8.4.5 | Verify Node.js engine requirement and plugin compatibility |
| React Router | 8.5.5 | Major-version adoption requires migration and compatibility review |
| TanStack Query | 5.108.9 | v5 line |

For packages not listed above, do not invent a version. Resolve the current stable release from the official package registry at implementation time. Verify peer dependencies, release notes, security advisories, Node.js support, and browser targets. Use exact lockfile-resolved versions in CI.

Sources:
- React versions: https://react.dev/versions
- React releases: https://github.com/facebook/react/releases
- TypeScript release announcement: https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/
- Vite releases: https://vite.dev/releases
- React Router changelog: https://reactrouter.com/changelog
- TanStack Query package: https://www.npmjs.com/package/@tanstack/react-query

## 3. Selection guidance

### React and React DOM
Use matching versions. Avoid mixing experimental/canary packages into production without an explicit adoption plan.

### TypeScript
Enable `strict`, `noUncheckedIndexedAccess` where practical, and `exactOptionalPropertyTypes` after evaluating migration impact. Avoid broad `any`. Runtime validation is still needed because TypeScript types do not validate network data.

### Vite versus framework
Use Vite for a client-rendered SPA when the backend provides APIs and SEO/server rendering is not a central requirement. Evaluate a React framework when server rendering, server components, route-level data loading, SEO, or integrated server features are product requirements. Do not add SSR solely because it is fashionable.

### React Router
Use for route matching, nested layouts, route parameters, navigation, and route-level loading/error patterns. Keep query/filter state in URL parameters when links should be shareable or browser navigation should preserve it.

### State libraries
- `useState`: component-local state.
- `useReducer`: related state transitions with explicit actions.
- Context: low-frequency cross-tree values such as theme or dependency injection; avoid turning it into a high-churn global store.
- TanStack Query: remote data lifecycle, cache, refetching, mutations, invalidation, and cancellation.
- Redux Toolkit: complex, cross-feature client state with traceable event/reducer workflows.
- Zustand: small-to-medium shared client state with a lightweight store.
Do not use multiple global stores without clear ownership boundaries.

### Fetch versus Axios
Native `fetch` is sufficient for most applications. Add a thin typed API client for base URL, credentials, timeout/cancellation, response parsing, and consistent errors. Axios may be useful for established interceptors, upload progress, or existing platform conventions. Avoid creating a generic abstraction that hides HTTP semantics.

### Styling
Choose a consistent styling strategy. CSS Modules provide local scoping without a runtime styling library. Tailwind provides utility composition and design-token conventions. MUI can accelerate accessible enterprise UI but needs theme governance and bundle review. Avoid mixing several styling systems without a migration or interoperability reason.

### Forms
React Hook Form is useful for large forms, field arrays, and minimizing re-renders. Zod provides runtime schema parsing and inferred TypeScript types. Validate on the client for usability; validate again on the server for trust.

### Testing
Vitest integrates naturally with Vite. React Testing Library focuses on user-observable behavior. Playwright provides browser-level cross-browser automation. Jest remains valid where an existing ecosystem requires it.

## 4. Compatibility and dependency governance

Before adopting or upgrading a package:
1. Check latest stable version and maintenance status.
2. Check peer dependencies and React compatibility.
3. Check Node.js engine requirements and supported browsers.
4. Review breaking changes and migration guides.
5. Review known vulnerabilities and transitive dependency exposure.
6. Run install, typecheck, lint, tests, and production build.
7. Commit lockfile changes and document why the dependency exists.
8. Define an owner and update cadence for critical dependencies.

Never use floating production versions without a committed lockfile and reproducible CI installation.
