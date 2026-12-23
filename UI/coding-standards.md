# React and TypeScript Coding Standards

## 1. General conventions

- Use TypeScript for application code.
- Enable strict type checking.
- Use functional components and hooks.
- Prefer named exports for reusable modules; use default exports only where the framework or repository convention benefits.
- Use `PascalCase` for React components and types; `camelCase` for variables/functions; `UPPER_SNAKE_CASE` only for true constants.
- Use descriptive file names such as `UserDetailsPage.tsx`, `useUsers.ts`, and `user-api.ts`.
- Keep files cohesive. Split by responsibility, not by arbitrary line count.
- Avoid abbreviations unless they are standard in the domain.
- Keep import order consistent through lint tooling.

## 2. TypeScript

Recommended baseline:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitOverride": true,
    "verbatimModuleSyntax": true
  },
  "include": ["src"]
}
```

Evaluate stricter options against the project's dependencies and migration effort. `skipLibCheck` skips checking declaration files; it does not disable checking application code.

Rules:
- Prefer `unknown` over `any`.
- Use discriminated unions for state machines.
- Use `type` for unions/intersections and `interface` for extendable object contracts where that improves clarity; do not enforce dogma.
- Avoid non-null assertions unless the invariant is proven nearby.
- Use runtime schemas for untrusted network data.
- Do not assume TypeScript types validate JSON received at runtime.

## 3. Component and props rules

- Props should express the component's public contract.
- Avoid passing entire global objects where only a few fields are needed.
- Avoid boolean-prop explosions; use variants or discriminated unions.
- Keep components pure where practical.
- Do not mutate props, state, or arrays/objects received from callers.
- Render stable list keys from persistent identity, not array indexes when ordering can change.
- Avoid defining component types inside frequently rendered parent components unless there is a specific reason.

Example:

```tsx
type UserStatus = "active" | "disabled" | "pending";

interface UserStatusBadgeProps {
  status: UserStatus;
}

export function UserStatusBadge({ status }: UserStatusBadgeProps) {
  const label: Record<UserStatus, string> = {
    active: "Active",
    disabled: "Disabled",
    pending: "Pending",
  };

  return <span aria-label={`User status: ${label[status]}`}>{label[status]}</span>;
}
```

## 4. Hooks

- Call hooks only at the top level of React components or custom hooks.
- Do not call hooks conditionally or inside loops.
- Keep effect dependencies correct; do not suppress lint warnings to hide stale-closure bugs.
- Use `useEffect` to synchronize with external systems, not to calculate values that can be derived during render.
- Use `useMemo` and `useCallback` only when there is a measured or clear referential-stability need.
- Use refs for mutable values that should not trigger rendering or for DOM access.
- Clean up subscriptions, timers, observers, and event listeners.
- Do not use effects to mirror props into state unless there is a specific state transition requirement.

## 5. Rendering and performance

- Do not optimize based on intuition alone.
- Avoid unstable object/function props when they cause measured expensive renders.
- Use list virtualization for genuinely large lists.
- Use route-level code splitting for large applications.
- Use semantic HTML and stable keys.
- Avoid rendering hidden but expensive trees unnecessarily.

## 6. Error handling

- Represent expected failures as typed outcomes or handled errors.
- Provide user-safe messages; do not show raw stack traces or internal service messages.
- Log diagnostic metadata without credentials or sensitive payloads.
- Add error boundaries for render-time failures.
- Handle network, validation, authorization, and unexpected errors distinctly.

## 7. API boundary example

```ts
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function requestJson<T>(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      Accept: "application/json",
      ...init.headers,
    },
  });

  if (!response.ok) {
    const requestId = response.headers.get("x-request-id") ?? undefined;
    throw new ApiError(
      `Request failed with status ${response.status}`,
      response.status,
      requestId,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
```

The generic cast above does not validate the response. For untrusted or evolving APIs, parse the result using a runtime schema (for example Zod) before returning it.

## 8. Avoid these anti-patterns

| Anti-pattern | Better approach |
|---|---|
| One giant component for a full page | Compose focused components and feature hooks |
| `useEffect` for every calculation | Derive values during render or use memoization when measured |
| Copy server data into global state | Keep server state in query cache |
| `any` everywhere | Model types and narrow `unknown` |
| Index as key for reorderable rows | Use stable domain IDs |
| Catch and ignore errors | Handle, surface, or report intentionally |
| API calls directly scattered through JSX | Feature API/query modules |
| Permission checks only in UI | Enforce on backend; UI checks are presentation only |
| Store access/refresh tokens in localStorage | Prefer secure server-managed session/BFF pattern |
| Add a library for a trivial helper | Use platform APIs unless a real need exists |

## 9. Documentation and reviews

Document why, not every obvious line. Add JSDoc for public reusable APIs, complex invariants, non-obvious algorithms, and security-sensitive behavior. Keep README and ADRs current. Pull requests should include intent, test evidence, risk, and screenshots or recordings for material UI changes.
