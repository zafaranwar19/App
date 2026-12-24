# Skill: Resilience, Failure Modes and Disaster Recovery

## Availability concepts
- Multi-AZ improves resilience to an Availability Zone failure within a Region.
- Multi-Region addresses a broader Region-level failure but introduces replication, consistency, cost and operational complexity.
- An AZ is not synonymous with a physical datacenter in architectural communication.

## Recovery objectives
Set RTO (maximum acceptable recovery time) and RPO (maximum acceptable data loss window) by business capability and data class. Obtain business-owner approval. Do not assume one RTO/RPO fits all.

## Architecture options
Compare:
- Backup and restore
- Pilot light
- Warm standby
- Active-passive
- Active-active

For each, quantify standby cost, recovery steps, replication lag, data loss exposure, operational complexity and testability.

## Failure analysis
At minimum examine:
- AZ loss
- Region loss
- Compute/task crash
- Database primary failure and replica lag
- Database connection exhaustion
- Queue/broker outage and consumer lag
- Cache outage or stale cache
- Identity provider outage
- DNS/certificate/KMS/secret issue
- External API unavailable or slow
- Bad deployment/schema migration
- Corrupt or malicious data
- Accidental deletion
- Credential compromise

For each failure state detection, blast radius, immediate behaviour, durable data state, recovery action, owner and validation test.

## Distributed write safety
- Use idempotency keys for client retries.
- Use outbox/inbox or equivalent to avoid database/message dual-write loss.
- Make consumers idempotent; assume at-least-once delivery unless proven otherwise.
- Define ordering scope and partition key.
- Use write fencing or a single-writer authority during failover.
- Prevent two Regions from accepting conflicting writes unless conflict resolution is explicitly designed.
- Reconcile after failback and replay without duplicating business effects.

## Runbooks
Include trigger thresholds, decision authority, communication plan, failover steps, validation queries, queue replay controls, failback conditions and post-incident review. Test restores and failovers regularly; an untested backup is not a recovery plan.
