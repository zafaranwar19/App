# Architecture Validation Checklist

## Requirements and domain
- [ ] Confirmed facts separated from assumptions.
- [ ] Business rules and data ownership confirmed.
- [ ] SKU identity and relationship cardinalities defined.
- [ ] Manager/store/market authorization scope defined.
- [ ] Workflow states, audit and concurrency behaviour defined.

## Architecture and coupling
- [ ] Architecture alternatives compared quantitatively.
- [ ] Module boundaries and dependency direction documented.
- [ ] Each component has clear ownership and contract.
- [ ] Replaceability and extension points are real, not generic framework abstractions.
- [ ] No unintended shared database writes.
- [ ] Sync critical path does not depend on optional downstream consumers.

## Capacity and performance
- [ ] Low/base/high workload model completed.
- [ ] Peak and burst traffic calculated.
- [ ] Payload sizes and fan-out measured/estimated.
- [ ] Database connection budget checked across all replicas.
- [ ] Queue stability, backlog and drain time calculated.
- [ ] Storage, indexes, logs, backups and retention modelled.
- [ ] Stress, spike, soak and recovery tests planned.
- [ ] Safe operating limits and overload behaviour defined.

## AWS and cost
- [ ] AWS services mapped after logical design.
- [ ] Current quotas, regional availability and pricing verified.
- [ ] Multi-AZ topology and subnet capacity checked.
- [ ] Network egress and cross-AZ/Region charges considered.
- [ ] IaC, deployment and rollback strategy documented.
- [ ] Cost model includes logs, data transfer, backups and support.

## Security
- [ ] Threat model completed.
- [ ] Object-level authorization enforced server-side.
- [ ] Store/market boundaries tested.
- [ ] Secrets and encryption key lifecycle documented.
- [ ] File import protections and size limits defined.
- [ ] Audit, retention and deletion controls defined.
- [ ] Supply-chain and vulnerability controls defined.

## Resilience and DR
- [ ] RTO/RPO approved by business.
- [ ] AZ and Region failure scenarios documented.
- [ ] Replication lag and consistency implications documented.
- [ ] Single-writer/fencing strategy defined.
- [ ] Duplicate delivery and replay are safe.
- [ ] Backup restore and failover drills scheduled.
- [ ] Failback and reconciliation procedure documented.

## Operability and maintainability
- [ ] SLIs/SLOs and alerts defined.
- [ ] Correlation and tracing across async flows.
- [ ] Runbooks and component ownership defined.
- [ ] API/event compatibility and database migration policies defined.
- [ ] Architecture fitness tests and ADRs maintained.
- [ ] No unbounded queues, retries, pools or payloads.
