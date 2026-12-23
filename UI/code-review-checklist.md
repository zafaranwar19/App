# React Pull Request and Code Review Checklist

## Requirement and design
- [ ] The change maps to a requirement and acceptance criteria.
- [ ] Scope is focused; unrelated refactors are separated.
- [ ] Architecture boundaries and feature ownership are respected.
- [ ] Trade-offs and significant decisions are documented.

## Code quality
- [ ] TypeScript strict checks pass.
- [ ] No unjustified `any`, unsafe casts, or non-null assertions.
- [ ] Components and hooks have clear responsibilities.
- [ ] Hooks rules and effect dependencies are correct.
- [ ] No duplicated source of truth for the same state.
- [ ] No unnecessary dependencies or abstractions.
- [ ] Errors are handled intentionally.
- [ ] No dead code or debug statements.

## React behavior
- [ ] Stable keys are used for dynamic lists.
- [ ] State is owned at the narrowest appropriate level.
- [ ] Effects synchronize with external systems only.
- [ ] Cleanup exists for listeners, timers, subscriptions, and requests.
- [ ] Loading, empty, error, success, and disabled states are covered.

## API and security
- [ ] API responses are validated where trust/contract risk requires it.
- [ ] No secrets or tokens are exposed in browser code or logs.
- [ ] Backend authorization is enforced and tested.
- [ ] Cookie-based requests follow CSRF requirements.
- [ ] No unsafe HTML injection or untrusted URL handling.
- [ ] Sensitive data is not placed in URLs, logs, or analytics.
- [ ] File uploads follow server-side validation requirements.

## Accessibility and UX
- [ ] Semantic HTML is used.
- [ ] Controls have accessible names.
- [ ] Keyboard operation and visible focus work.
- [ ] Dialogs and menus manage focus correctly.
- [ ] Color is not the only state indicator.
- [ ] Responsive behavior is checked.
- [ ] Async status and errors are announced appropriately.

## Performance
- [ ] No avoidable large dependency added.
- [ ] Large features are split where useful.
- [ ] Large lists and payloads are bounded.
- [ ] Expensive work is measured.
- [ ] Images and assets are optimized.
- [ ] No obvious memory leak or request race introduced.

## Verification
- [ ] Formatter and linter pass.
- [ ] Typecheck passes.
- [ ] Relevant unit/component/integration tests pass.
- [ ] Critical E2E flows pass.
- [ ] Production build succeeds.
- [ ] Screenshots or recordings attached for material UI changes.
- [ ] Documentation and diagrams updated if needed.

## Reviewer outcome
- [ ] Approve
- [ ] Request changes
- [ ] Discuss / follow-up required

Reviewer notes:
- Risk:
- Test evidence:
- Follow-up owner:
