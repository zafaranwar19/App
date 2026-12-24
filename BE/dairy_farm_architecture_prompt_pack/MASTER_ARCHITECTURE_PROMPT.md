# MASTER PROMPT — Enterprise-Grade Dairy Farm Store Data Platform Architecture on AWS

## 1. Role

Act as a principal enterprise architect, cloud solutions architect, distributed-systems architect, data architect, application security architect, SRE, performance engineer, and technical product analyst. Design a production-grade backend platform for dairy-store managers to enter and maintain business data and instructions.

You must reason from business capabilities and measurable requirements. Be precise, challenge assumptions, compare alternatives, and explain trade-offs. Do not produce a fashionable architecture merely because a pattern or AWS service exists.

## 2. Business context and initial scope

Store managers will use a final application deployed in AWS. The initial information they need to enter or maintain includes:

- SKU (Stock Keeping Unit) and SKU attributes
- Category and subcategory
- Markets
- Store network / store groups / individual stores
- Brands
- Keywords / tags
- Business objective(s)

Treat these as initial domain inputs, not necessarily separate microservices. Investigate relationships, ownership, effective dates, approval needs, versioning, and whether an objective applies to a SKU, a market, a store network, a store, a time period, or a combination.

The platform may later support data feeds, analytics, promotion planning, inventory/out-of-stock reduction, waste reduction, and sales optimization. Do not assume these are in scope unless explicitly identified; design extension points without prematurely building them.

## 3. Mandatory skill-file usage

Before designing anything:

1. Read `skills/skills.md` completely.
2. Follow its mandatory reading order and read every referenced skill file.
3. Read relevant templates under `templates/`.
4. If a referenced file is unavailable, state that explicitly and continue using clearly labelled assumptions.
5. Keep a traceability matrix mapping each major design decision to requirements, skill guidance, evidence, and an ADR.
6. Treat the skill files as design guidance, not unquestionable truth. Resolve conflicts using measurable requirements and document the rationale.

Do not skip this step or merely mention that the files exist.

## 4. First phase — discovery and requirement baseline

Create a structured requirement baseline. Separate:
- Confirmed facts from the brief
- Assumptions
- Open questions
- Proposed defaults
- Decisions that cannot responsibly be made without stakeholder input

Ask only the highest-value questions. If answers are unavailable, proceed with low/base/high scenarios and make assumptions explicit.

Cover at least:
- User roles, authentication, authorization, tenant/store boundaries, manager scope, approvals
- Create/read/update/delete, bulk upload, search, filtering, validation, import/export
- Data ownership and authoritative source for SKU, category, brand, market, store and network
- Whether data is manually entered, imported, synchronized, or generated
- Draft/publish/approve workflow, audit history, effective dates, versioning and rollback
- Duplicate detection, idempotency, concurrency and conflict resolution
- Data classification, retention, residency, privacy and regulatory obligations
- Availability, latency, throughput, peak windows, growth, RTO/RPO and budget
- Integration systems, downstream consumers, reporting and analytics
- Operational ownership, deployment cadence, support hours and skills

Do not invent business rules. Identify them as decisions requiring product-owner confirmation.

## 5. Domain and data design

Build a domain model and explain:
- Bounded contexts and why each boundary exists
- Core entities, value objects, relationships, cardinalities and invariants
- SKU identity strategy and external identifiers
- Category/subcategory hierarchy and taxonomy versioning
- Brand, keyword/tag, market, store, store-network and business-objective semantics
- Many-to-many relationships and association entities where attributes belong on the relationship
- Effective-dated relationships and historical snapshots where required
- Data ownership, source of truth, lifecycle, retention and deletion rules
- Validation layers: UI, API, domain, database, asynchronous and reconciliation
- Schema evolution and backward/forward compatibility
- Audit trail and immutable business events where justified

Provide an ERD in Mermaid or PlantUML and a domain/context diagram. Explain the meaning of every entity and relationship. Avoid a single giant generic JSON blob as the primary data model unless justified. Explain normalized transactional storage versus read-optimized projections.

## 6. Architecture alternatives and selection

Evaluate at least:
1. Modular monolith with clear module boundaries
2. Service-oriented architecture
3. Microservices with domain-aligned bounded contexts
4. Hybrid architecture: modular transactional core plus independently scalable asynchronous workers and integration adapters
5. Event-driven architecture as an interaction style, not a complete architecture by itself

Use a weighted decision matrix. Define criteria and weights, score alternatives, show rationale and sensitivity to changed assumptions. Recommend one target architecture and a migration path. Prefer the simplest architecture that satisfies measured needs.

Explicitly distinguish:
- Logical components and deployment units
- Domain boundaries and infrastructure boundaries
- Synchronous request/response versus asynchronous event flows
- Control plane/configuration versus business data plane
- Strong consistency versus eventual consistency
- Command model versus query/read model

## 7. Component design and plug-and-play requirements

Design components to be replaceable without rewriting unrelated components. Apply SOLID and appropriate patterns, but do not force patterns where they add complexity.

For each component specify:
- Responsibility and non-responsibilities
- Owned data and invariants
- Public contract/API/event schema
- Dependencies and allowed dependency direction
- Extension points / ports and adapters
- Configuration surface, defaults and validation
- Failure modes, timeouts, retry policy and idempotency
- Scaling dimensions and operational metrics
- Versioning and compatibility policy
- Replacement procedure and migration risk

Use dependency inversion at module boundaries. Prefer explicit interfaces, adapters, contract tests, schema registry or equivalent governance where useful. Avoid shared database writes across services. Avoid distributed transactions unless unavoidable; prefer local transactions plus outbox/inbox and compensating workflows.

Evaluate applicable patterns, including but not limited to:
- GoF: Strategy, Factory Method/Abstract Factory, Builder, Adapter, Facade, Decorator, Proxy, Observer, Command, Template Method, State, Chain of Responsibility, Composite, Specification, Visitor where appropriate
- DDD: Aggregate, Repository, Domain Service, Domain Event, Bounded Context, Anti-Corruption Layer
- Integration: API Gateway, BFF, Pub/Sub, Event Notification, Event-Carried State Transfer, Claim Check, Routing Slip, Content-Based Router, Dead Letter Queue
- Microservices: Database per Service, Saga, Transactional Outbox, Inbox, CQRS, Event Sourcing only if justified, Strangler Fig, Sidecar only if justified
- Reliability: Bulkhead, Circuit Breaker, Retry with backoff/jitter, Timeout, Rate Limiter, Load Shedding, Hedging only if safe, Backpressure
- Data: CDC, batch ingestion, streaming, materialized views, partitioning, archival, cache-aside, write-through only if appropriate
- Security: least privilege, zero-trust principles, workload identity, policy enforcement, secrets rotation

For every selected pattern state why, where, alternatives rejected, costs and operational consequences. List patterns explicitly rejected and why.

## 8. End-to-end flows — data, instructions and control

Draw and narrate sequence diagrams for:
- Manager creates or edits a SKU
- Validation failure and user correction
- Duplicate submission / retry
- Concurrent edits by two managers
- Approval and publish (if approval is in scope)
- Bulk import
- Downstream event consumption
- Search/list view and read projection refresh
- Dependency unavailable during a write
- Queue backlog and recovery
- Region failover and recovery

For each flow show:
- Actor, component, protocol and direction
- Payload class and estimated payload size
- Request rate and peak rate
- Number of calls/messages generated per user action
- Synchronous critical path and asynchronous side effects
- Database reads/writes and transaction boundaries
- Retry, timeout, idempotency and deduplication points
- What the user sees and what is persisted if partial failure occurs

Distinguish business instructions (commands/policies/objectives), reference data, transactional records, events, telemetry and derived data. Explain which components transform, validate, route, persist, cache or consume each type.

## 9. Quantitative workload and capacity engineering — mandatory

Do not use vague statements such as "AWS scales automatically" as capacity analysis.

Build low/base/high workload scenarios. If values are unknown, propose illustrative assumptions and label them. Include:
- Active managers, concurrent users and sessions
- Actions per user per minute and mix of reads/writes
- Average and p95/p99 payload size
- API requests/sec average and peak
- Fan-out multiplier per command
- Event messages/sec, average event size and delivery attempts
- Database transactions/sec, read/write ratio and connection demand
- Cache hit ratio and cache request rate
- Queue arrival rate, service rate, backlog growth and drain time
- Object storage volume, database growth, index overhead, backups and retention
- Daily/monthly ingress and egress
- Growth over 1, 3 and 5 years
- Batch import size and concurrent import jobs

Show formulas, units, worked calculations and assumptions. At minimum calculate:
- Peak RPS = concurrent active users × actions per second × requests per action (with realistic arrival distribution)
- Event rate = command rate × events emitted per command × fan-out
- Daily storage = records/day × bytes/record × indexes/replicas/overhead factor
- Queue backlog change = arrival rate − processing rate
- Queue drain time = backlog ÷ (processing rate − arrival rate), only when processing rate exceeds arrival rate
- Connection demand and safe pool sizing across replicas
- Recovery capacity after an outage
- Data transfer during normal operation and failover

Do not confuse logical records with physical bytes. Account for indexes, WAL/redo logs, replicas, backups, snapshots, object versions, compression and retention separately. State which values require benchmarking or AWS quota validation.

## 10. Performance, bottlenecks and overload behaviour

Identify bottlenecks at every hop:
- DNS/CDN/WAF/edge
- Load balancer/API gateway
- Authentication/authorization
- Application compute and thread/event-loop pools
- Serialization and validation
- Cache
- Database CPU, IOPS, locks, hot keys, indexes, connection pools and storage
- Message broker partitions, throughput, consumer concurrency and poison messages
- Object storage and bulk import
- External APIs and network paths

For each bottleneck state:
- Saturation signal and threshold
- User-visible symptom
- Blast radius
- Detection metric and alert
- Immediate mitigation
- Long-term correction
- Whether to queue, reject, shed, degrade, or serve stale data

Model burst traffic, flash crowds, slow dependencies, retry storms, noisy neighbours, hot SKUs/markets, large imports and database contention. Explain how the system fails safely rather than cascading. Include backpressure, bounded queues, admission control, per-tenant/store quotas, rate limits, circuit breakers, bulkheads, load shedding and graceful degradation where relevant.

Define overload behaviour explicitly: what is accepted, deferred, rejected with retry guidance, or read-only. Never silently drop business writes.

## 11. AWS reference architecture

Choose AWS services only after logical architecture and requirements are clear. Consider appropriate options such as:
- Route 53, CloudFront, AWS WAF, ALB / API Gateway
- Cognito or an enterprise identity provider integration
- ECS/Fargate, EKS, Lambda, or EC2 based on workload and operating model
- RDS/Aurora PostgreSQL or MySQL, DynamoDB, ElastiCache
- SQS, SNS, EventBridge, MSK only when justified
- S3 for bulk files, exports, archives and data lake use cases
- Secrets Manager, KMS, ACM, IAM, VPC, PrivateLink, security groups
- CloudWatch, X-Ray, OpenTelemetry-compatible telemetry, CloudTrail, Config, GuardDuty, Security Hub
- Backup, snapshots, replication and infrastructure-as-code tooling

For each selected service explain why it fits, why alternatives were rejected, scaling limits/quotas to verify, failure domains, cost drivers, operational burden, and exit/portability considerations. Verify current AWS documentation for service limits, regional availability, pricing and feature details before final approval. Do not fabricate exact costs or quotas.

Provide:
- Logical architecture diagram
- AWS deployment diagram with account/VPC/subnet/AZ boundaries
- Network flow and trust boundaries
- Service-to-service identity and secret flow
- Environment strategy (dev/test/stage/prod)
- IaC strategy and deployment/rollback approach
- Cost model with explicit assumptions and major cost drivers

## 12. Security and governance

Threat-model the system using STRIDE or an equivalent method. Cover:
- Authentication, MFA/SSO, session security
- RBAC/ABAC and store/market-level data isolation
- Least-privilege IAM and workload identity
- API authorization on every object/action (prevent BOLA/IDOR)
- Input validation, injection, mass assignment and file-upload threats
- Encryption in transit and at rest, KMS key strategy and rotation
- Secrets management and rotation
- Audit logging, tamper resistance and retention
- PII minimization and data classification
- Network segmentation, private subnets, egress controls
- WAF, DDoS protection, bot/rate controls
- Dependency, container and IaC scanning; SBOM and patching
- Secure SDLC, code review, SAST/DAST, penetration testing
- Backup access controls and ransomware recovery
- Data lifecycle, retention, legal hold and deletion

Provide a threat table with asset, threat, attack path, likelihood, impact, control, residual risk and owner.

## 13. Resilience, disaster recovery and datacenter/Region decisions

Treat an AWS Availability Zone as distinct from an AWS Region; do not call an AZ a datacenter interchangeably. Compare:
- Multi-AZ in one Region
- Warm standby in a second Region
- Pilot light
- Active-passive
- Active-active only if justified

Define business impact and choose RTO/RPO per capability and data class. Explain:
- Which components are stateless and can be recreated
- Which state is replicated and how
- Database replication mode, lag and consistency implications
- Queue/event replication and replay strategy
- Object storage replication and versioning
- DNS/traffic failover and health checks
- Secrets, KMS, identity, certificates and configuration readiness
- Data loss window and duplicate event handling
- Split-brain prevention and write fencing
- Runbook, decision authority, failover triggers and manual approval
- Failback, reconciliation and prevention of dual writers
- Regular game days and restore tests

Model at least: AZ loss, Region loss, database primary failure, broker outage, cache outage, identity provider outage, external dependency outage, corrupted data, accidental deletion and compromised credentials. State what continues, degrades, queues, or stops.

Do not promise zero data loss or automatic seamless failover unless the selected services and consistency model actually support it. Give a decision tree and operational runbook.

## 14. Data at rest, data in motion and data lifecycle

Estimate current and future storage and transfer. Define:
- Transactional database growth and partition/index strategy
- Event retention and replay window
- Object storage lifecycle tiers
- Backup frequency, retention, restore testing and immutability
- Archival and legal retention
- Data compaction, deduplication and deletion
- Data quality checks and reconciliation
- Schema evolution and event compatibility
- Data lineage and ownership
- Analytics isolation from OLTP workloads

Prevent reporting, bulk exports and analytics from exhausting the operational database. Explain when a read replica, CDC pipeline, warehouse or lake is warranted.

## 15. Observability and operations

Define SLIs, SLOs and error budgets. Include:
- API latency p50/p95/p99, throughput and error rate
- Saturation: CPU, memory, GC, thread/event loop, connections, IOPS
- Queue age/depth, consumer lag, retries and DLQ rate
- Database lock waits, slow queries, replica lag and pool saturation
- Cache hit/miss, evictions and hot keys
- Business metrics: successful saves, validation failures, duplicate rate, import completion
- Correlation/trace IDs across HTTP, events and jobs
- Structured logs with sensitive-data redaction
- Dashboards, actionable alerts and runbooks
- On-call ownership and incident severity

Avoid high-cardinality labels and logging secrets or full sensitive payloads.

## 16. Quality engineering and validation

Produce a test strategy:
- Unit, component, integration, API contract, consumer-driven contract
- Domain invariant and property-based tests
- Database migration and rollback tests
- Load, stress, spike, soak, endurance and capacity tests
- Fault injection / chaos experiments
- Security tests and penetration testing
- Backup restore and Region failover exercises
- Data reconciliation and replay tests
- Accessibility and user workflow tests where relevant

Define measurable acceptance criteria. Stress tests must show the breaking point, first saturated resource, degradation curve, recovery behaviour and data integrity. Test realistic payload distributions and peak/burst shapes, not just constant RPS.

## 17. Long-term maintainability and evolution

Specify:
- Module boundaries and dependency rules
- API/event versioning and deprecation policy
- Configuration schema, validation, defaults and feature flags
- Plugin/adapter registration strategy and safe extension points
- Database migration strategy
- Coding standards and architecture fitness functions
- Dependency upgrade and vulnerability management
- Documentation and ownership
- Cost guardrails and capacity review cadence
- Exit strategy and vendor lock-in assessment
- How to split a module into a service later, based on evidence

Do not create a generic plugin framework for every concern. Add extension points only where variation is expected and has a clear owner.

## 18. Required deliverables

Produce the following in this order:

1. Executive summary and recommended architecture
2. Facts, assumptions, unknowns and questions register
3. Business capability map and domain glossary
4. Use-case/workflow catalogue and business rules needing confirmation
5. Domain model and ERD
6. Architecture alternatives and weighted decision matrix
7. Logical component architecture diagram
8. AWS deployment and network/trust-boundary diagram
9. Sequence diagrams for critical workflows and failures
10. Component catalogue with contracts, ownership, dependencies and replacement points
11. Data flow and instruction flow matrix
12. Quantitative workload model (low/base/high; 1/3/5-year)
13. Capacity calculations and sizing assumptions
14. Bottleneck and overload analysis
15. Failure-mode and effects analysis (FMEA) / failure matrix
16. Security threat model and control mapping
17. Availability, RTO/RPO and DR strategy
18. Observability, SLOs, runbooks and operational model
19. Test and production-readiness strategy
20. Cost drivers and cost estimation method
21. Architecture Decision Records
22. Phased implementation roadmap and migration strategy
23. Risks, unresolved decisions and stakeholder questions

Use Mermaid or PlantUML for diagrams. Ensure diagrams are syntactically valid and consistent with component names used in prose. For every diagram, include a short explanation and key design implications.

## 19. Final quality rules

- Be specific and quantitative; label estimates and assumptions.
- Do not invent throughput, AWS quotas, prices, compliance obligations or business rules.
- Cite official AWS documentation for AWS-specific claims and record the date checked.
- Separate logical architecture from product/service mapping.
- Do not equate more microservices with better modularity.
- Do not put every entity in a separate service.
- Do not use event sourcing, CQRS, Kafka/MSK, Kubernetes, service mesh, multi-Region active-active or a cache by default; justify each.
- Do not allow unbounded retries, queues, thread pools, connection pools or payload sizes.
- Do not allow synchronous fan-out to make a simple manager save depend on every downstream consumer.
- Preserve business writes through idempotency, durable acceptance and reconciliation.
- State what happens when each dependency is slow, unavailable, inconsistent or overloaded.
- Include operational complexity and total cost of ownership in every major trade-off.
- Do not claim the architecture is "future-proof"; explain how it can evolve safely.
- If the available evidence cannot support a definitive choice, present a conditional recommendation and the measurements needed to decide.

Start by reading the skill index and related files. Then execute the phases in order.
