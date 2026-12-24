# Skill: Capacity, Performance and Overload Engineering

## Workload model
Build low/base/high scenarios and explicitly distinguish:
- Registered users, active users and concurrent in-flight requests
- Average traffic and peak/burst traffic
- Read/write mix and operation mix
- Payload bytes, record count and batch size
- Fan-out and retries
- Retention and physical storage overhead
- Normal capacity and post-failure capacity

Use measured arrival distributions where possible. Avoid assuming evenly distributed traffic.

## Core equations
Let:
- U = active users
- a = actions per user per second
- r = API requests per action
- e = events emitted per action
- f = average consumer fan-out
- s = average payload bytes
- λ = arrival rate (items/second)
- μ = service rate (items/second)

Then:
- Approximate API RPS = U × a × r
- Event messages/sec = command rate × e × f
- Ingress bytes/sec = messages/sec × average payload bytes
- Daily bytes = records/day × average physical bytes/record
- Queue growth/sec = λ − μ
- Drain time = backlog / (μ − λ), only if μ > λ
- Approximate concurrency by Little's Law: L = λ × W, where W is average time in system
- Replicated connection demand = application replicas × pool size per replica; ensure aggregate pools fit database capacity

For storage, separately account for logical row size, indexes, transaction logs, replicas, backups, snapshots, object versions and retention. Do not multiply all factors blindly; document each component.

## Capacity dimensions
- Compute: CPU, memory, GC, threads, event loops, task queues
- Database: CPU, memory, IOPS, storage, locks, query plans, connections, write amplification
- Cache: memory, key cardinality, eviction, hot keys, network throughput
- Broker/queue: message rate, message size, partitions/queues, consumer concurrency, retention, age
- Network: ingress/egress, cross-AZ/Region traffic, TLS overhead
- Object store: request rates, multipart upload, large file processing, lifecycle
- External dependencies: quotas, latency and failure rate

## Queue stability
A queue is stable over time only when sustainable processing capacity exceeds average arrival rate. Capacity must also absorb bursts and recover after outages. Define:
- Maximum backlog and age
- Maximum message size
- Visibility/lease timeout
- Retry budget and exponential backoff with jitter
- DLQ threshold and operator workflow
- Consumer scaling signal
- Poison-message handling
- Replay rate limits
- Priority/fairness across stores or tenants

## Overload behaviour
Bound every queue, pool, concurrency limit, payload and retry. Define admission control, rate limits, backpressure and load shedding. Prioritize essential writes over optional downstream work. Return explicit retryable errors when capacity is exhausted; never silently discard accepted business changes.

## Required tests
- Load test: expected sustained workload
- Stress test: ramp until first saturation and failure boundary
- Spike test: sudden peak
- Soak test: memory leaks, queue drift, connection leaks
- Recovery test: catch up after outage/backlog
- Failover test: reduced capacity and duplicated delivery
- Large-import test: realistic file sizes and row-level validation errors

Report throughput, p50/p95/p99 latency, error rate, saturation, queue age, data correctness and recovery time.
