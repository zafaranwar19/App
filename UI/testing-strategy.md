# Enterprise React Testing Strategy

## 1. Testing principles

- Test behavior and business risk, not implementation details.
- Keep the test suite deterministic and fast.
- Prefer accessible queries and realistic user interactions.
- Use unit tests for pure logic, component tests for UI behavior, integration tests for boundaries, and E2E tests for critical journeys.
- Code coverage is a diagnostic, not the definition of quality.

## 2. Testing pyramid

| Level | Purpose | Typical tool |
|---|---|---|
| Unit | Pure functions, reducers, formatters, domain rules | Vitest |
| Component | Rendered UI and user interactions | React Testing Library + Vitest |
| Integration | Feature + API boundary + state behavior | Vitest, MSW |
| End-to-end | Full critical browser journeys | Playwright |
| Accessibility | Automated checks plus manual keyboard/screen-reader checks | axe integration + manual |
| Performance | Load and browser performance | Lighthouse CI, browser tooling |
| Security | Dependency, static, dynamic, and manual security checks | SCA/SAST/DAST tools |

## 3. Example pure function and unit test

`src/features/users/domain/filter-users.ts`

```ts
export interface User {
  id: string;
  name: string;
  email: string;
  active: boolean;
}

export function filterUsers(users: User[], search: string): User[] {
  const normalized = search.trim().toLocaleLowerCase();

  if (!normalized) return users;

  return users.filter((user) =>
    `${user.name} ${user.email}`.toLocaleLowerCase().includes(normalized),
  );
}
```

`src/features/users/domain/filter-users.test.ts`

```ts
import { describe, expect, it } from "vitest";
import { filterUsers, type User } from "./filter-users";

const users: User[] = [
  { id: "1", name: "Asha Rao", email: "asha@example.com", active: true },
  { id: "2", name: "Ravi Shah", email: "ravi@example.com", active: false },
];

describe("filterUsers", () => {
  it("returns all users for a blank query", () => {
    expect(filterUsers(users, "  ")).toEqual(users);
  });

  it("matches names without case sensitivity", () => {
    expect(filterUsers(users, "ASHA")).toEqual([users[0]]);
  });

  it("matches email addresses", () => {
    expect(filterUsers(users, "ravi@example.com")).toEqual([users[1]]);
  });
});
```

## 4. Example component test

`UserSearch.tsx`

```tsx
import { useState } from "react";

interface UserSearchProps {
  onSearch: (value: string) => void;
}

export function UserSearch({ onSearch }: UserSearchProps) {
  const [value, setValue] = useState("");

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(value.trim());
      }}
    >
      <label htmlFor="user-search">Search users</label>
      <input
        id="user-search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="submit">Search</button>
    </form>
  );
}
```

`UserSearch.test.tsx`

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UserSearch } from "./UserSearch";

describe("UserSearch", () => {
  it("submits the trimmed search term", () => {
    const onSearch = vi.fn();
    render(<UserSearch onSearch={onSearch} />);

    fireEvent.change(screen.getByRole("textbox", { name: /search users/i }), {
      target: { value: "  Asha  " },
    });
    fireEvent.click(screen.getByRole("button", { name: /search/i }));

    expect(onSearch).toHaveBeenCalledWith("Asha");
  });
});
```

For more realistic asynchronous interactions, prefer `userEvent` from `@testing-library/user-event` and await its interactions.

## 5. API mocking

Use Mock Service Worker (MSW) or an equivalent network-boundary mock for integration tests. Mock HTTP at the network boundary rather than replacing every internal hook. Test success, empty, validation failure, unauthorized, forbidden, rate-limited, server error, timeout, and offline behavior as appropriate.

## 6. E2E example

```ts
import { expect, test } from "@playwright/test";

test("administrator can search users", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("admin@example.test");
  await page.getByLabel("Password").fill(process.env.E2E_TEST_PASSWORD ?? "");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL(/dashboard/);
  await page.getByRole("link", { name: "Users" }).click();
  await page.getByRole("searchbox", { name: "Search users" }).fill("Asha");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page.getByRole("row", { name: /Asha Rao/ })).toBeVisible();
});
```

Use dedicated test identities and isolated test data. Never put production credentials in CI.

## 7. Quality gates

- Unit/component tests run on every pull request.
- Typecheck, lint, and production build run on every pull request.
- Critical E2E journeys run on pull requests or a required pre-release pipeline.
- Flaky tests are triaged, not silently retried forever.
- Security and dependency scanning run continuously.
- Accessibility automation is supplemented by manual checks.
- Coverage thresholds should focus on critical domain logic and changed code; do not optimize solely for a global percentage.

## 8. Test case design

For each user journey, cover:
- Happy path.
- Empty state.
- Loading state.
- Validation errors.
- Permission denied.
- Expired session.
- Network interruption.
- Duplicate submission.
- Boundary values.
- Keyboard-only operation.
- Recovery and retry behavior.

## 9. Tool choice

- **Vitest:** fast unit/component runner aligned with Vite.
- **Jest:** mature alternative, especially in established Jest repositories.
- **React Testing Library:** tests UI from the user's perspective.
- **Playwright:** browser automation, multi-browser support, trace/video tooling.
- **Cypress:** viable E2E option when its developer experience and ecosystem fit the team.
- **MSW:** realistic API mocking at the network boundary.
