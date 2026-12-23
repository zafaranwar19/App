# Enterprise React Production Readiness Checklist

## Product and architecture
- [ ] Business requirements and acceptance criteria are traceable.
- [ ] Architecture and data-flow diagrams are current.
- [ ] API contracts and compatibility expectations are documented.
- [ ] Feature ownership and support ownership are known.
- [ ] Major decisions and trade-offs are recorded.

## Reliability
- [ ] Loading, empty, error, retry, and offline behavior are defined.
- [ ] Timeouts and cancellation are configured.
- [ ] Retry policy is bounded and safe for operation semantics.
- [ ] Backend outages do not create infinite retry loops.
- [ ] Rollback path is tested.
- [ ] Browser support matrix is documented.

## Security
- [ ] Authentication and logout are tested.
- [ ] Backend authorization is verified for protected operations.
- [ ] CSRF/CORS policy reviewed for cookie-based sessions.
- [ ] CSP and security headers configured.
- [ ] No secrets are embedded in frontend assets.
- [ ] Dependency and container scans reviewed.
- [ ] Sensitive logging and telemetry reviewed.
- [ ] Upload controls validated on the server.
- [ ] Security exceptions are documented and time-bound.

## Performance
- [ ] Core Web Vitals targets measured.
- [ ] Initial bundle and route chunks reviewed.
- [ ] Images and fonts optimized.
- [ ] Large tables/lists are bounded or virtualized.
- [ ] API payloads and request counts reviewed.
- [ ] Memory and navigation behavior checked.
- [ ] Performance regression monitoring enabled.

## Accessibility and UX
- [ ] WCAG 2.2 AA target assessed.
- [ ] Keyboard-only critical journeys pass.
- [ ] Focus management verified.
- [ ] Screen-reader checks completed for key flows.
- [ ] Responsive layouts verified.
- [ ] Form labels, validation, and error summaries are accessible.
- [ ] Loading and status changes are announced.

## Testing and quality
- [ ] Lint and format checks pass.
- [ ] Typecheck passes.
- [ ] Unit and component tests pass.
- [ ] Integration tests cover API boundaries.
- [ ] E2E critical journeys pass.
- [ ] Accessibility automation passes.
- [ ] Test data and credentials are isolated.
- [ ] Flaky tests have owners and remediation plans.

## Deployment and operations
- [ ] Build artifact is reproducible.
- [ ] Environment configuration is validated.
- [ ] CDN and cache headers are correct.
- [ ] SPA fallback and deep links work.
- [ ] HTTPS is enforced.
- [ ] Source maps are handled securely.
- [ ] Monitoring, alerting, and dashboards are ready.
- [ ] Correlation IDs connect browser and backend diagnostics.
- [ ] Runbook and incident contacts exist.
- [ ] Release and rollback owners are assigned.

## Go-live decision
- Release owner:
- Product owner:
- Security reviewer:
- Operations reviewer:
- Known risks:
- Approved exceptions:
- Decision: GO / NO-GO
- Date:
