# 05 — Disaster Recovery & Multi-Region AWS Architecture

## Key Decisions & Trade-off Calculations
Evaluate and recommend across:
1. **DR Topology Options:**
   - **Backup & Restore** (Lowest cost, RTO hours, RPO hours)
   - **Pilot Light** (Core DB replicated, compute scaled on failover, RTO 15–30 min, RPO <5 min)
   - **Warm Standby** (Scaled-down full stack in Region B, RTO 5–15 min, RPO <1 min)
   - **Multi-Region Active-Active** (Highest cost/complexity, RTO <1 min, RPO ~0)

2. **Component-by-Component Failover Plan (Region A → Region B)**
   - **DNS & Traffic Routing:** AWS Route 53 health checks + failover/latency routing.
   - **State & Data Replication:** Amazon Aurora PostgreSQL Global Database (sub-second lag), S3 Cross-Region Replication (CRR) for ML artifacts, prompt templates, and archived payloads, ElastiCache Global Datastore.
   - **Messaging / Async Pipelines:** Event replay / Outbox pattern so in-flight 5-stage jobs are idempotent and resume cleanly in Region B.
   - **Stateless Compute:** EKS / ECS deployments synced via GitOps (ArgoCD/Flux) + Terraform/OpenTofu.
   - **External AI Dependency (Gemini API):** Multi-region endpoint configuration and/or secondary model provider failover.

3. **RTO/RPO Calculation Table**
   Provide explicit cost-vs-risk trade-offs to justify the recommended tier for Dairy Pulse store managers.
