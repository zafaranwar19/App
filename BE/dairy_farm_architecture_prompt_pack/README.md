# Dairy Farm Store Data Platform — Architecture Prompt Pack

This pack is designed to guide an AI architecture assistant through discovery, architecture design, quantitative capacity modelling, AWS deployment planning, resilience engineering, security review, and long-term maintainability.

## Contents

- `MASTER_ARCHITECTURE_PROMPT.md` — copy this into your AI coding/architecture assistant as the main instruction.
- `skills/skills.md` — skill index and mandatory reading order.
- `skills/domain-and-workflows.md` — domain model, workflows, data ownership and validation.
- `skills/architecture-and-patterns.md` — architecture styles, SOLID, GoF, distributed systems and integration patterns.
- `skills/capacity-and-performance.md` — workload modelling, sizing equations, queueing, bottlenecks and stress behaviour.
- `skills/aws-reference-architecture.md` — AWS service selection guidance and deployment topology.
- `skills/resilience-and-disaster-recovery.md` — failure modes, graceful degradation, multi-AZ/Region, RTO/RPO.
- `skills/security-and-governance.md` — threat modelling, identity, data protection, audit and governance.
- `skills/quality-and-evolution.md` — quality attributes, observability, testing, evolution and cost.
- `templates/assumptions-and-questions.md` — assumptions register and discovery questions.
- `templates/architecture-decision-record.md` — ADR template.
- `templates/workload-model.csv` — workload sizing worksheet.
- `templates/architecture-validation-checklist.md` — review gates and acceptance checklist.

## How to use

1. Put this folder in the root of the architecture workspace or repository.
2. Ask the AI assistant to read `skills/skills.md` first, then follow its reading order.
3. Paste `MASTER_ARCHITECTURE_PROMPT.md` as the task prompt.
4. Provide real workload numbers when available. If not available, require low/base/high scenarios and clearly label every assumption.
5. Require all important design decisions to be recorded as ADRs. Do not accept invented AWS limits, prices, quotas, or performance claims; verify current values against official AWS documentation before final approval.

## Important design principle

Do not assume microservices are automatically best. The prompt requires the assistant to compare a modular monolith, service-oriented decomposition, and microservices, then select the least complex architecture that meets measurable business and non-functional requirements. A modular core with independently scalable workers and event-driven integration may be a better starting point than splitting every domain concept into a service.

This pack is a design aid, not a substitute for workload testing, security review, AWS quota checks, or production readiness approval.
