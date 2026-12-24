# Skill: Quality Attributes, Observability and Evolution

## Quality attributes
Define measurable targets for:
- Availability
- Latency
- Throughput
- Scalability
- Data integrity and consistency
- Security and privacy
- Recoverability
- Operability
- Modifiability
- Testability
- Accessibility (where user-facing)
- Cost efficiency

Use scenario-based quality attribute scenarios: stimulus, environment, response and measurable response measure.

## Observability
Instrument:
- API request rate, latency percentiles and error rate
- CPU, memory, GC, thread/event-loop saturation
- Database connections, lock waits, slow queries, IOPS and replica lag
- Queue depth, oldest-message age, consumer lag, retries and DLQ
- Cache hit ratio, evictions and hot keys
- Import volume, validation errors and completion duration
- Business outcomes such as accepted updates and failed submissions

Use correlation IDs across requests and events. Use trace context propagation. Keep metric labels bounded and redact sensitive data.

## SLOs and operations
Define SLIs, SLOs, error budgets, alert thresholds, runbooks, on-call ownership and incident severity. Alert on user-impacting symptoms and actionable saturation, not every transient metric fluctuation.

## Test pyramid and production validation
Include unit, domain, component, integration, API contract, consumer contract, migration, security, load, stress, spike, soak, fault-injection, recovery and restore tests.

A stress report must identify:
- First saturated resource
- Maximum sustainable throughput
- Latency/error curve
- Data integrity under retry/failure
- Queue growth and drain
- Recovery time
- Safe operating limit with headroom

## Evolution
- Enforce module dependency rules with architecture tests.
- Version APIs/events and define deprecation windows.
- Use expand/migrate/contract database changes.
- Keep configuration typed, validated and documented.
- Feature flags must have owners and expiry/review dates.
- Add a service boundary only when independent scaling, ownership, release cadence or isolation justifies it.
- Review capacity, security, cost and architecture decisions periodically.
- Maintain ADRs and a record of why decisions were made.
