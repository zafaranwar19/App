# Architecture Skills Index

## Mandatory reading order

Read all files in this order before designing:

1. `domain-and-workflows.md` — business concepts, ownership, workflows and data semantics.
2. `architecture-and-patterns.md` — architecture styles, SOLID, design patterns and distributed systems.
3. `capacity-and-performance.md` — quantitative workload modelling, bottlenecks and overload.
4. `aws-reference-architecture.md` — mapping logical components to AWS services.
5. `resilience-and-disaster-recovery.md` — availability, failure modes, Region strategy and recovery.
6. `security-and-governance.md` — threat modelling and security controls.
7. `quality-and-evolution.md` — quality attributes, observability, testing and evolution.

Then inspect:
- `../templates/assumptions-and-questions.md`
- `../templates/architecture-decision-record.md`
- `../templates/workload-model.csv`
- `../templates/architecture-validation-checklist.md`

## How the assistant must use these skills

- Translate each relevant principle into a concrete design choice, control, calculation, diagram or test.
- Do not merely summarize the files.
- Mark each recommendation as **required**, **recommended**, or **conditional**.
- Identify conflicting guidance and resolve it with explicit trade-offs.
- Maintain traceability: requirement → design element → ADR → test/metric.
- When facts are missing, do not silently invent them. Use labelled low/base/high assumptions.
- For AWS service behaviour, limits, pricing, regional support and quotas, verify current official documentation before final approval.
- Revisit this index whenever a new domain, integration, workload or non-functional requirement is introduced.
