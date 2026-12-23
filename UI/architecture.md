# Enterprise React Frontend Architecture

## 1. Architectural goals

The architecture should support independent feature development, understandable dependencies, testability, secure API communication, predictable state ownership, and gradual change.

Use a **feature-oriented modular monolith** as the default. A modular monolith is one deployable frontend divided into well-defined modules. It avoids the operational complexity of microfrontends while preserving code ownership boundaries.

## 2. Logical layers

1. **Presentation:** pages, layouts, reusable UI, accessibility behavior.
2. **Feature/application:** user journeys, feature workflows, orchestration, feature hooks.
3. **Domain:** business concepts, invariants, pure calculations, domain types.
4. **Infrastructure:** HTTP transport, API adapters, telemetry, browser integrations.
5. **Composition/bootstrap:** app providers, route table, dependency wiring, startup.

These are dependency guidelines, not a requirement to create five folders for every feature.

### Dependency direction

- Presentation may call feature/application hooks.
- Feature/application may use domain types and infrastructure ports/adapters.
- Domain logic should not import React, browser APIs, or transport libraries.
- Infrastructure implements the external communication required by application features.
- Shared UI should not import feature-specific modules.

Use dependency inversion when it prevents business logic from depending directly on a volatile external system. Do not create interfaces for every function by default.

## 3. Suggested folder structure

```text
src/
├── app/
│   ├── App.tsx
│   ├── main.tsx
│   ├── router/
│   │   ├── index.tsx
│   │   └── route-guards.tsx
│   ├── providers/
│   │   ├── AppProviders.tsx
│   │   └── QueryProvider.tsx
│   └── config/
│       └── env.ts
├── features/
│   ├── auth/
│   │   ├── api/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── schemas/
│   │   ├── types/
│   │   └── index.ts
│   ├── dashboard/
│   │   ├── api/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   └── index.ts
│   └── users/
│       ├── api/
│       ├── components/
│       ├── hooks/
│       ├── pages/
│       ├── schemas/
│       ├── types/
│       └── index.ts
├── shared/
│   ├── ui/
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   └── constants/
├── domain/
│   └── access/
├── infrastructure/
│   ├── api/
│   │   ├── http-client.ts
│   │   └── api-error.ts
│   ├── auth/
│   └── telemetry/
├── assets/
└── styles/
```

### Folder responsibilities

- `app/`: application startup, global providers, route composition, environment parsing.
- `features/`: business capabilities. A feature owns its pages, components, hooks, schemas, types, and API adapters.
- `shared/ui/`: generic design-system components with no business-specific knowledge.
- `shared/hooks/`: genuinely reusable hooks, not a dumping ground.
- `shared/lib/`: pure utility functions and small technical helpers.
- `domain/`: cross-feature business concepts and pure business rules that are genuinely shared.
- `infrastructure/`: HTTP, telemetry, browser storage adapters, and external integrations.
- `assets/`: images, fonts, and static assets.
- `styles/`: global styles, tokens, and reset.

Keep feature internals private. Expose only intentional public APIs from `index.ts`. Avoid circular imports and broad `shared` modules.

## 4. Component design

- Prefer small cohesive components with clear responsibilities.
- Use composition and slots rather than inheritance.
- Keep domain decisions out of generic UI primitives.
- Use controlled inputs when React must own the value; uncontrolled inputs can be simpler for native forms or form libraries.
- Keep page components focused on composing the user journey.
- Extract a custom hook when it expresses reusable behavior or clarifies component logic—not merely to move lines elsewhere.
- Use error boundaries around meaningful UI failure domains.
- Use lazy loading for route or feature boundaries where it reduces initial work.

### Container/presentation distinction
A presentation component renders props and emits events. A container or page coordinates data and behavior. This distinction is useful for complex features but does not need to be enforced as a rigid two-file pattern for every component.

## 5. State ownership

| State type | Example | Owner |
|---|---|---|
| Local UI | Dropdown open, selected tab | Component state |
| Cross-feature client state | Complex multi-step client workflow | Redux Toolkit/Zustand only if justified |
| Server state | User list, dashboard metrics | TanStack Query or route data APIs |
| URL state | Search term, sort, page, selected tab when shareable | Query/path parameters |
| Form state | Dirty fields, validation errors | Form library or component |
| Authentication/session | Signed-in status and session lifecycle | Server-backed session/BFF; frontend stores only necessary display state |

Avoid duplicating server state in Redux/Zustand. Avoid mirroring URL state into local state without a synchronization reason.

## 6. Routing and access

- Keep route definitions discoverable.
- Use nested layouts for shared navigation.
- Lazy-load large route modules.
- Show/hide controls based on permissions for usability, but enforce permissions on every protected backend operation.
- Treat route guards as navigation UX, not a security boundary.
- Preserve intended destination safely after sign-in; validate redirect targets to prevent open redirects.

## 7. Microfrontend decision

Use microfrontends only when there is a demonstrated need for independent deployment, independent team ownership, separate release cadence, or strong isolation. They introduce runtime integration, duplicated dependencies, design consistency, authentication coordination, observability, and cross-app navigation costs.

Prefer a modular monolith when teams can coordinate releases and share a common platform.

## 8. Architecture decision record (ADR)

For significant decisions, record:
- Title and date.
- Status (proposed/accepted/superseded).
- Context and constraints.
- Decision.
- Alternatives considered.
- Consequences and trade-offs.
- Owner and review trigger.

## 9. Architecture quality checks

- No feature imports another feature's private internals.
- No domain module imports React or HTTP libraries.
- No circular dependencies.
- No secrets in browser bundles.
- API contracts and error semantics are consistent.
- State has one clear source of truth.
- Routes and permission display logic are auditable.
- Shared components remain business-agnostic.
