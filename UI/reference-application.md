# Reference Application Blueprint

## 1. Scope

A reference enterprise portal with:
- Login/logout and session-aware navigation.
- Dashboard.
- User management.
- Search, filtering, sorting, and pagination.
- Forms with schema validation.
- Role/permission-aware UI.
- API integration, error handling, and monitoring.

This is a blueprint, not a claim that one sample can safely implement every organization's identity, authorization, and operational requirements.

## 2. Example API contract

```text
GET    /api/v1/users?page=0&size=25&search=asha&sort=name,asc
GET    /api/v1/users/{id}
POST   /api/v1/users
PATCH  /api/v1/users/{id}
DELETE /api/v1/users/{id}
GET    /api/v1/dashboard/summary
GET    /api/v1/session
POST   /api/v1/logout
```

Use a consistent response/error contract. Include a request/correlation ID. The backend must enforce permissions and validate all input.

## 3. Environment validation

`src/app/config/env.ts`

```ts
function required(name: string): string {
  const value = import.meta.env[name];

  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Missing required public configuration: ${name}`);
  }

  return value;
}

export const env = {
  apiBaseUrl: required("VITE_API_BASE_URL"),
  appName: import.meta.env.VITE_APP_NAME ?? "Enterprise Portal",
} as const;
```

Only put public configuration in Vite environment variables. `VITE_*` values are included in browser assets.

## 4. HTTP client with cancellation and safe errors

`src/infrastructure/api/http-client.ts`

```ts
import { env } from "../../app/config/env";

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

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const url = new URL(path, env.apiBaseUrl);

  const response = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...init.headers,
    },
  });

  if (!response.ok) {
    throw new ApiError(
      `API request failed (${response.status})`,
      response.status,
      response.headers.get("x-request-id") ?? undefined,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
```

For production, validate response JSON with runtime schemas and centralize safe error parsing. Cookie-based authentication requires server-side CSRF defenses for state-changing requests. Add the required CSRF header/token according to the backend contract.

## 5. Feature API module

`src/features/users/api/users-api.ts`

```ts
import { apiRequest } from "../../../infrastructure/api/http-client";

export interface User {
  id: string;
  name: string;
  email: string;
  status: "active" | "disabled" | "pending";
}

export interface UserPage {
  items: User[];
  page: number;
  size: number;
  total: number;
}

export interface UserSearch {
  page: number;
  size: number;
  search?: string;
  sort?: string;
}

export function getUsers(
  params: UserSearch,
  signal?: AbortSignal,
): Promise<UserPage> {
  const query = new URLSearchParams({
    page: String(params.page),
    size: String(params.size),
  });

  if (params.search) query.set("search", params.search);
  if (params.sort) query.set("sort", params.sort);

  return apiRequest<UserPage>(`/api/v1/users?${query}`, { signal });
}
```

The example assumes the backend contract matches these types. Add Zod parsing at the API boundary if runtime validation is required.

## 6. Query hook

`src/features/users/hooks/use-users.ts`

```ts
import { useQuery } from "@tanstack/react-query";
import { getUsers, type UserSearch } from "../api/users-api";

export function useUsers(params: UserSearch) {
  return useQuery({
    queryKey: ["users", params],
    queryFn: ({ signal }) => getUsers(params, signal),
    staleTime: 30_000,
  });
}
```

Keep query keys deterministic and include every parameter that changes the result. Avoid putting secrets or sensitive personal data into query keys.

## 7. Example page

`src/features/users/pages/UsersPage.tsx`

```tsx
import { useState } from "react";
import { useUsers } from "../hooks/use-users";

export function UsersPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const usersQuery = useUsers({
    page: 0,
    size: 25,
    search,
    sort: "name,asc",
  });

  return (
    <main>
      <h1>Users</h1>

      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(searchInput.trim());
        }}
      >
        <label htmlFor="users-search">Search users</label>
        <input
          id="users-search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <button type="submit">Search</button>
      </form>

      {usersQuery.isPending && <p role="status">Loading users…</p>}

      {usersQuery.isError && (
        <div role="alert">
          <p>Users could not be loaded.</p>
          <button type="button" onClick={() => void usersQuery.refetch()}>
            Retry
          </button>
        </div>
      )}

      {usersQuery.isSuccess && usersQuery.data.items.length === 0 && (
        <p>No users found.</p>
      )}

      {usersQuery.isSuccess && usersQuery.data.items.length > 0 && (
        <table>
          <caption>User directory</caption>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Email</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {usersQuery.data.items.map((user) => (
              <tr key={user.id}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{user.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
```

For a production page, add pagination controls, sort controls, debounced search if required, permission-aware actions, and runtime response validation. Do not treat UI permission checks as backend authorization.

## 8. Provider setup

`src/app/providers/AppProviders.tsx`

```tsx
import type { PropsWithChildren } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
});

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
```

Create the client once at module scope or through a stable initializer. Configure retries by error type and endpoint criticality in a mature application.

## 9. Authentication architecture recommendation

For a high-value enterprise application, prefer an identity provider + BFF/session-cookie pattern when feasible:
- Browser receives a secure HttpOnly session cookie.
- BFF manages OAuth tokens and refresh lifecycle.
- Backend validates session and enforces permissions.
- React requests session status and renders appropriate navigation.
- Logout invalidates the server session and clears client query/user state.

Do not copy a generic JWT refresh interceptor from a tutorial without analyzing XSS, CSRF, rotation, replay, concurrency, and token storage risks.

## 10. Backend integration

For Java Spring Boot or .NET microservices:
- Put a gateway/BFF in front of browser-facing APIs where aggregation, session management, or policy enforcement is needed.
- Publish versioned API contracts (OpenAPI/GraphQL schema).
- Standardize errors, pagination, sorting, and correlation IDs.
- Enforce authorization and input validation in every backend service or trusted gateway boundary.
- Keep service-to-service credentials out of the browser.
- Use contract tests to detect frontend/backend drift.
