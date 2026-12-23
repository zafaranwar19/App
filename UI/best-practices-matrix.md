# Enterprise React Best-Practices Evaluation Matrix

Priority definitions:
- **Mandatory:** Required for a secure, maintainable production baseline.
- **Strongly recommended:** Adopt by default unless a documented reason argues otherwise.
- **Optional:** Useful when the product/team benefits from it.
- **Situational:** Adopt only when the requirement is demonstrated.

| Area | Best practice | Why | Recommended technology | Priority | Common anti-pattern |
|---|---|---|---|---|---|
| Language | Type-safe application code | Earlier defect detection and refactoring safety | TypeScript strict | Strongly recommended | `any` as default |
| Build | Fast reproducible build | Developer feedback and consistent artifacts | Vite | Strongly recommended | Unmaintained custom bundler config |
| Architecture | Feature-oriented modular monolith | Clear ownership without distributed runtime complexity | Feature folders | Strongly recommended | Layer-only folders mixing all features |
| Components | Cohesive composition | Reuse and testability | React components | Mandatory | Giant page components |
| Hooks | Follow Rules of Hooks | Predictable React behavior | React hooks + lint rules | Mandatory | Conditional hook calls |
| Effects | Synchronize external systems only | Avoid derived-state bugs | `useEffect` when needed | Mandatory | Effect for every calculation |
| State | Keep state near its owner | Reduce coupling and synchronization | Local state, URL state | Mandatory | Everything in global store |
| Server state | Cache and invalidate remote data deliberately | Consistency and network efficiency | TanStack Query or route loaders | Situational | Copying API data into multiple stores |
| Global state | Add only for shared client workflows | Avoid accidental global coupling | Redux Toolkit / Zustand | Situational | Global store for modal visibility |
| Routing | Model routes and URL state intentionally | Deep links, navigation, history | React Router | Situational | Hidden route state not reflected in URL |
| API | Centralize transport policy | Consistent errors, credentials, cancellation | Fetch wrapper / Axios | Strongly recommended | Scattered raw fetch calls |
| Runtime validation | Validate untrusted payloads | TypeScript does not validate runtime JSON | Zod or equivalent | Strongly recommended | Blind type assertion |
| Auth | Prefer secure server-managed sessions/BFF where feasible | Reduces browser token exposure | OIDC + BFF + HttpOnly cookie | Strongly recommended | Long-lived tokens in localStorage |
| Authorization | Enforce every protected action server-side | Browser is untrusted | Backend policy engine/API | Mandatory | Hiding buttons as access control |
| XSS | Avoid unsafe HTML sinks | Prevent script injection | React escaping, sanitizer, CSP | Mandatory | Unsanitized `dangerouslySetInnerHTML` |
| CSRF | Protect cookie-authenticated mutations | Cookies are automatically attached | Anti-CSRF token + SameSite + origin checks | Mandatory when cookie auth is used | Assuming CORS prevents CSRF |
| Secrets | Keep private secrets server-side | Bundled client values are public | Server secret manager | Mandatory | API secret in `VITE_*` |
| Performance | Measure Core Web Vitals | Focus on user experience | RUM, Lighthouse | Strongly recommended | Premature memoization |
| Lists | Bound/virtualize large lists | Reduce DOM and rendering cost | TanStack Virtual or equivalent | Situational | Rendering tens of thousands of rows |
| Testing | Test user-visible behavior | Resilient tests | RTL + Vitest | Strongly recommended | Testing private component state |
| E2E | Cover critical journeys | Verify integrated behavior | Playwright | Strongly recommended | Only unit tests |
| Accessibility | Target WCAG 2.2 AA | Inclusive and usable product | Semantic HTML + axe + manual tests | Mandatory target | ARIA added instead of semantic HTML |
| Styling | Standardize design tokens and patterns | Consistency and maintainability | CSS Modules / Tailwind / MUI | Strongly recommended | Several competing styling systems |
| Docs | Maintain architecture and ADRs | Preserve decisions and context | Markdown + Mermaid | Strongly recommended | Undocumented architectural changes |
| Monitoring | Capture errors and performance | Diagnose production failures | Sentry / RUM / OpenTelemetry integration | Strongly recommended | Console-only diagnostics |
| Deployment | Immutable, reproducible artifacts | Rollback and consistency | CI/CD + container/static hosting | Strongly recommended | Manual production builds |
| Caching | Cache immutable assets, revalidate HTML | Fast delivery and safe releases | CDN + HTTP cache headers | Strongly recommended | Long-cache stale HTML |
| Microfrontends | Introduce only for independent ownership/deployment | Avoid unnecessary distributed complexity | Module Federation or framework-specific approach | Situational | Microfrontends for small teams |
| Storybook | Document shared component library | Isolated development and visual review | Storybook | Optional | Building a design-system platform without consumers |
