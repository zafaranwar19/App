# 04 — Stress Testing & Failure Mode Analysis (FMEA)

## Required Analysis
For **each component**, document: *Trigger → How it breaks → Blast Radius → Detection → Mitigation/Degradation*.

| Component | Stress Scenario | Failure Mode | Mitigation |
| :--- | :--- | :--- | :--- |
| **API Gateway / Spring Boot 4** | 10× traffic burst | Connection pool / DB pool exhaustion | Rate limiting, async job submission (`202 Accepted` + SQS/Kafka), Virtual Threads bulkhead |
| **Google Gemini API** | Quota / 429 / 503 / high latency | Cascading timeout across 5 sequential stages | Resilience4j Circuit Breaker, token-bucket rate limiter, exponential backoff + jitter, graceful fallback to FastAPI ML |
| **Prompt Engine / JSON Parser** | Malformed LLM output / hallucinated schema | Stage N+1 fails parsing | Strict JSON schema validation, 1-shot repair retry, fallback to deterministic ML model |
| **FastAPI ETL-Pipeline + ML** | Large SKU batch + concurrent fallbacks | Worker OOM, CPU starvation, queue buildup | Horizontal Pod Autoscaling (KEDA on queue depth), chunked batching, separate CPU/GPU worker pools |
| **PostgreSQL / Storage** | Heavy concurrent JSONB writes + reads | Lock contention, replication lag, disk IOPS ceiling | CQRS read replicas, time-based partitioning, S3 offloading for large trend/assortment payloads |

## Graceful Degradation Strategy
Define degraded modes: e.g., serve cached trend summaries, return partial stages (`TREND_SUMMARY` + `SIGNAL_DERIVATION`) while queuing remaining stages, or bypass LLM entirely to deterministic ML baselines during prolonged Gemini outages.
