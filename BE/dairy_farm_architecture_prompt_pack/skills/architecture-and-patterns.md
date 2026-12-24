# Skill: Architecture Styles, SOLID and Design Patterns

## Architecture selection
Compare modular monolith, service-oriented, microservices and hybrid designs against:
- Team topology and independent ownership
- Deployment independence actually needed
- Scaling differences between workloads
- Data consistency and transaction boundaries
- Operational maturity and on-call capacity
- Failure isolation
- Delivery speed and total cost of ownership

A modular monolith can provide strong internal modularity without distributed-systems overhead. A hybrid design—modular transactional core plus separately scalable asynchronous workers—is a strong candidate to test, not a foregone conclusion.

## SOLID application
- **Single Responsibility:** modules/components have one cohesive reason to change.
- **Open/Closed:** add a new policy/adapter/strategy without editing stable orchestration unnecessarily.
- **Liskov Substitution:** implementations preserve the behavioural contract of their interface.
- **Interface Segregation:** consumers depend on small capability-specific interfaces.
- **Dependency Inversion:** policy/domain code does not depend directly on cloud SDKs, databases or transport frameworks.

Use ports-and-adapters (hexagonal architecture) to isolate domain logic from infrastructure. Keep interfaces meaningful; avoid interface-per-class ceremony.

## GoF pattern selection guide
- Strategy: variable validation, routing, pricing/objective evaluation or import policies.
- Factory/Abstract Factory: construct adapters based on validated configuration.
- Adapter: wrap external systems and cloud-specific APIs.
- Facade: expose a cohesive application capability.
- Decorator: add cross-cutting behaviour such as metrics or authorization where composition is clear.
- Command: represent a business request with explicit validation and idempotency.
- Observer: in-process notifications only when lifecycle and failure semantics are clear.
- State: model governed workflow transitions.
- Chain of Responsibility: ordered validation pipeline with explicit error aggregation.
- Specification: reusable domain eligibility rules.
- Builder: complex immutable request/value construction.
- Template Method: stable workflow skeleton with controlled variation.
- Composite: hierarchical category/store group structures when behaviour is uniform.

Do not use patterns simply to demonstrate pattern knowledge. For every pattern, state the variation it isolates and the complexity it introduces.

## Distributed systems patterns
Evaluate:
- Transactional Outbox + idempotent consumers
- Inbox/deduplication
- Saga only for multi-step business transactions requiring compensation
- CQRS only when read/write models or scale differ materially
- Event sourcing only when event history is the source of truth and replay/audit value justifies it
- API Gateway/BFF based on client and API needs
- Anti-Corruption Layer for external systems
- Strangler Fig for incremental migration
- Bulkhead, circuit breaker, timeout, bounded retry and rate limiter
- DLQ with inspection, replay controls and ownership
- Cache-aside for proven read pressure and tolerable staleness
- CDC for integration/analytics when appropriate

## Coupling and contracts
- Depend on stable domain contracts, not vendor SDK types.
- Keep transport DTOs separate from domain objects.
- Define API and event compatibility rules.
- Use schema validation and contract tests.
- Do not expose internal database schemas as public contracts.
- Avoid synchronous calls across many services in the user save path.
- Prefer local transaction + durable event publication over dual writes.
- Avoid shared database writes and cross-service joins.

## Plug-and-play boundaries
A component is replaceable when its contract is stable, its data ownership is clear, its configuration is validated, and consumers do not depend on implementation details. Provide a replacement checklist and compatibility tests. Do not build a universal plugin runtime unless there is a real ecosystem of third-party extensions.
