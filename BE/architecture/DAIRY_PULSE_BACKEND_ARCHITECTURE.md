# Dairy Pulse — Backend Architecture Specification

**Version:** 1.0  
**Date:** 2026-12-27  
**Target Platform:** AWS (EKS, Aurora Global DB, ElastiCache Redis, S3, SQS/MSK, Cognito, Route 53)  
**Core Runtime:** Java 25 (Virtual Threads / Structured Concurrency) + Spring Boot 4 ↔ Google Gemini API ↔ Python FastAPI + ML ETL-Pipeline Service  
**Reference Artifacts Inspected:**
- `c:\Zafar\App\BE\skills.md` & `references/01`–`05` + `templates/architecture_output_template.md`
- `c:\Zafar\App\Good Food Holdings - Southern California\Dairy_Pulse_ER_Diagram.svg` (raw XML inspected — 72,837 bytes, 81 unique `<text>` labels, verified against `New_ER_Diagram_V2.puml`)
- `c:\Zafar\App\BE\Input_Screens_from_which_data_is_persisted.docx` (3 pages of actual UI screenshots: `/discoveries` and `/discoveries/new` Sections 1–3)

---

## 1. Executive Summary & Architectural Thesis

Dairy Pulse store managers configure dairy-retail market discoveries via a React 19 SPA and trigger a **5-stage sequential AI/ML reasoning pipeline** (`TREND_SUMMARY → SIGNAL_DERIVATION → ROOT_CAUSE_ANALYSIS → STOCK_ACTION → ASSORTMENT_PLAN`). Because external LLM APIs introduce **non-deterministic latency, token quotas, schema drift, and probabilistic errors**, a naive synchronous `Controller → Gemini×5` design collapses under peak planning bursts.

**Chosen Architectural Pattern: Configurable Stage-Gate AI/ML Pipeline (CSG-Pipeline)** deployed on a **Hexagonal (Ports & Adapters) + CQRS + Transactional Outbox** event-driven backbone on AWS.

### Core Architectural Guarantees
1. **Zero-Blocking Request Path:** `POST /api/v1/market-sensing/jobs` persists the `discovery` configuration + `outbox_event` in one ACID transaction and returns `202 Accepted` within `< 180 ms P95`. The React client's configurable `60s` HTTP timeout **never cancels** the backend pipeline.
2. **Plug-and-Play Stage Providers:** Every stage executes through an abstract `StageExecutorPort` driven by externalized DAG YAML/AppConfig (`csg-pipeline.yaml`). Swapping Google Gemini models, adding a secondary LLM (e.g., AWS Bedrock Claude), tuning confidence thresholds, or routing a category directly to the Python FastAPI ML solver requires **zero code changes or redeployments**.
3. **Deterministic Safety Net:** Every Gemini response passes a **Confidence & JSON Schema Gate** (with optional 1-shot repair retry). Any failure (`QUOTA_EXCEEDED`, `TIMEOUT`, `CIRCUIT_OPEN`, `SCHEMA_INVALID`, `LOW_CONFIDENCE`, `DETERMINISTIC_DRIFT`) dynamically falls back to the **Python FastAPI + ML ETL-Pipeline Service** over private mTLS.
4. **Database Efficiency (97% Bloat Avoided):** Indexed relational metadata, lifecycle states, and cryptographic hashes stay in Aurora; heavy rendered prompts, raw LLM responses, ML feature vectors, and Parquet datasets are offloaded to KMS-encrypted Amazon S3.
5. **Regional Resilience:** **AWS Warm Standby** (`us-east-1` Primary → `us-west-2` Standby) achieves **RPO < 60 s** and **RTO 5–12 min** at ~35–40% lower run-rate than Multi-Region Active-Active.

---

## 2. End-to-End Data & Instruction Flow

### 2.1 Grounding Against `Dairy_Pulse_ER_Diagram.svg` & `Input_Screens_from_which_data_is_persisted.docx`

Inspection of the raw SVG XML (`Dairy_Pulse_ER_Diagram.svg`, identical to `New_ER_Diagram_V2.puml`) verifies **22 existing entities** covering the exact fields captured on `/discoveries` and `/discoveries/new` (pages 1–3 of `Input_Screens_from_which_data_is_persisted.docx`):

| Layer | Verified Existing Entities (from `Dairy_Pulse_ER_Diagram.svg`) | Persisted UI Source (`Input_Screens_*.docx` / React SPA) |
| --- | --- | --- |
| **Core & Identity (2)** | `app_user` (`external_auth_sub`, `display_name`, `job_title`), `discovery` (`organization_id`, `name`, `lifecycle_status`, `is_draft`, `row_version`, `created_by_user_id`, `updated_by_user_id`, `deleted_at`) | Login/Cognito user + Discovery Name & `/discoveries` list header |
| **Master / Reference (10)** | `market`, `store_network`, `search_location`, `product_category`, `product_subcategory` (contains `category_id` FK), `brand` (`is_suggested`), `time_frame` (`duration_days`), `business_objective` (`title`, `is_suggested`), `keyword` (`normalized_term`, `display_term`, `is_suggested`), `data_source` (`source_summary`) | Backend-driven checkboxes & suggested chips on `/discoveries/new` |
| **Discovery Junctions (10)** | `discovery_market`, `discovery_store_network`, `discovery_search_location`, `discovery_category`, `discovery_subcategory` (composite FK gated by `discovery_category`!), `discovery_brand` (`brand_id` nullable + `custom_brand_name` + `source_type`), `discovery_time_frame`, `discovery_business_objective` (`business_objective_id` nullable + `custom_objective_text` + `source_type`), `discovery_keyword` (`keyword_id` nullable + `custom_keyword_text` + `source_type`), `discovery_data_source` | Selected checkboxes + open-ended cached text lists (`Brands`, `Business Objectives`, `Keywords` support both suggested FK and custom text via nullable FK + `source_type`!) |

> **Explicit ER Gaps Identified (NOT present in `Dairy_Pulse_ER_Diagram.svg`):**  
> The attached SVG models **Discovery configuration & master reference entities only**. To implement the full 5-stage reasoning pipeline and the newer `/admin` upload features, **proposed extension tables** (marked explicitly as *proposed*, NOT claimed as existing in the SVG) must be added in Flyway migrations:
> - *Proposed — Pipeline Execution & Audit:* `pipeline_run`, `pipeline_stage_execution`, `outbox_event`, `prompt_template_version`
> - *Proposed — Admin Master & Mappings:* `store` (`store_number`, `store_name`, `store_market_network`), `sku_master`, `signal_data_source_mapping`, `admin_upload_session`
> - *Proposed — Dialects Note:* The SVG uses MySQL DDL types (`BIGINT UNSIGNED`, `TINYINT(1)`, `DATETIME(6)`). See **ADR-005** for the Aurora PostgreSQL type mapping (`BIGINT GENERATED BY DEFAULT AS IDENTITY`, `BOOLEAN`, `TIMESTAMPTZ`, `JSONB`).

### 2.2 Minimalist Black-and-White Diagrams (`.puml`)

Generated as standalone, export-ready black-and-white PlantUML files (no background colors, black text and borders only):

1. **System Architecture:** [01_system_architecture.puml](diagrams/01_system_architecture.puml)
2. **Sequence Flow with Fallback Gate:** [02_sequence_fallback_gate.puml](diagrams/02_sequence_fallback_gate.puml)
3. **Multi-Region DR Topology:** [03_multi_region_dr_topology.puml](diagrams/03_multi_region_dr_topology.puml)

*(All three `.puml` files reside in `c:\Zafar\App\BE\architecture\diagrams\`.)*

### 2.3 Hop-by-Hop Data & Instruction Volume Matrix (Per Discovery Run)

| Hop | Data Payload (Avg / P95) | Instruction Payload | Tokens (In / Out) | Avg / P95 Latency | Amplification (per 1 UI run) |
| --- | --- | --- | --- | --- | --- |
| `UI -> CloudFront -> APIGW` | `4 KB / 18 KB` JSON | JWT, CSRF, `Idempotency-Key` | — | `35 ms / 80 ms` | `1` POST |
| `APIGW -> Spring Boot 4` | `4 KB / 18 KB` DTO | RBAC scope (`market`, `store_network`, `org_id`) | — | `10 ms / 25 ms` | `1` request |
| `Spring Boot 4 -> Aurora DB` | `3 KB / 12 KB` normalized rows | ACID TX (`discovery` + 10 junctions + `outbox_event`) | — | `18 ms / 55 ms` | `1` TX (~`12` row writes) |
| `Outbox Relay -> SQS` | `1.5 KB / 2 KB` event envelope | `runId`, `configVersion`, traceparent | — | `15 ms / 40 ms` | `1` msg |
| `Stage 1: TREND_SUMMARY -> Gemini` | `10 KB / 28 KB` hydrated context | System prompt v1.8 + `<user_*>` delimiters + JSON Schema | `3,200 / 900` | `3.2 s / 6.5 s` | `1` LLM call |
| `Stage 2: SIGNAL_DERIVATION -> Gemini` | `8 KB / 22 KB` (Trends JSON) | System prompt v1.5 + signal taxonomy + JSON Schema | `2,600 / 750` | `2.6 s / 5.4 s` | `1` LLM call |
| `Stage 3: ROOT_CAUSE_ANALYSIS -> Gemini` | `12 KB / 32 KB` (Trends + Signals) | System prompt v2.0 + causal rules + JSON Schema | `3,400 / 950` | `4.1 s / 8.8 s` | `1` LLM call |
| `Stage 4: STOCK_ACTION -> Gemini` | `11 KB / 30 KB` (Signals + RC + SKU attrs) | System prompt v1.4 + stock policy + JSON Schema | `2,900 / 800` | `3.5 s / 7.2 s` | `1` LLM call (+25% ML verify) |
| `Stage 5: ASSORTMENT_PLAN -> Gemini` | `16 KB / 44 KB` (Full context) | System prompt v2.1 + store scoping + JSON Schema | `3,600 / 1,200` | `5.0 s / 10.5 s` | `1` LLM call (+15% ILP opt) |
| `Gate -> FastAPI + ML (Fallback)` | `18 KB / 140 KB` feature JSON / ref | `stageId`, `modelPolicy`, `storeNumbers`, `skuIds` | — | `2.8 s / 9.5 s` | `0.55` avg calls/run |
| `Orchestrator -> S3 (Artifacts)` | `52 KB / 130 KB` gzipped/stage | KMS SSE-KMS, `runId/stage/promptVer` key | — | `40 ms / 120 ms` | `5` PUTs (~`260 KB` raw) |
| `Orchestrator -> Aurora DB (Audit)` | `1.2 KB / 2 KB` stage row + hashes | `provider_used`, `confidence`, `fallback_reason` | — | `12 ms / 35 ms` | `5` UPSERTs |
| `UI Polling -> Read API / Redis` | `0.8 KB / 32 KB` (status / tab JSON) | `?tab=trends\|signals\|...` | — | `25 ms / 75 ms` | `10–18` GETs |
| **Total per User Submission** | **~260 KB raw (~65 KB gzip)** | **5 versioned templates + DAG policy** | **15,700 / 4,600 (20,300 total)** | **~22 s avg / ~39 s P95** | **1 : ~28 ops** (`1:12` W, `1:16` R) |

---

## 3. Component & Plug-and-Play Design (SOLID + GoF + Microservices)

### 3.1 SOLID Principles Mapping

| Principle | Architectural Realization in Dairy Pulse |
| --- | --- |
| **S — Single Responsibility** | Orchestration (`CsgPipelineOrchestrator`), prompt hygiene (`PromptTemplateEngine`), external invocation (`GeminiRestStageAdapter` / `FastApiMlFallbackAdapter`), validation/gating (`ConfidenceGateEvaluator`), and persistence (`PipelineRunRepository`) live in isolated classes. |
| **O — Open/Closed** | Adding **Stage 6** (e.g., `PROMO_ELASTICITY`) or plugging in AWS Bedrock Claude requires **one new adapter bean + YAML entry** — zero edits to the orchestrator loop. |
| **L — Liskov Substitution** | Any `StageExecutorPort` implementation (`GeminiStrategy`, `BedrockStrategy`, `FastApiMlStrategy`, `HybridEnsembleStrategy`) returns the same normalized `StageExecutionResult` contract (`payload`, `confidence`, `provider`, `usage`, `warnings`). |
| **I — Interface Segregation** | Focused ports prevent fat abstractions: `StageExecutorPort`, `PromptTemplatePort`, `ConfidenceEvaluatorPort`, `ArtifactStorePort`, `OutboxPublisherPort`. |
| **D — Dependency Inversion** | Core domain & pipeline orchestration depend strictly on Java interfaces (`ports.out`); Spring Boot 4 wires concrete adapters (`adapters.out`) via configuration & `@ConditionalOnProperty`. |

### 3.2 GoF & Microservices Pattern Evaluation Matrix

| Pattern | Application in Dairy Pulse | Why Chosen Over Alternative |
| --- | --- | --- |
| **Chain of Responsibility (GoF)** | Executes `TREND_SUMMARY → SIGNAL_DERIVATION → ROOT_CAUSE_ANALYSIS → STOCK_ACTION → ASSORTMENT_PLAN` passing immutable `PipelineContext`. | Cleanly isolates each stage's gating & short-circuit/degradation behavior vs monolithic method. |
| **Strategy (GoF)** | Swappable stage engine (`GeminiStrategy`, `BedrockStrategy`, `FastApiMlStrategy`, `HybridAugmentStrategy`). | Allows runtime per-stage & per-category switching without conditionals. |
| **Template Method (GoF)** | `AbstractStageRunner`: `validateInput() → renderPrompt() → invokePrimary() → validateSchema() → scoreConfidence() → maybeFallback() → persistAudit()`. | Guarantees security redaction, tracing, and audit logging can never be accidentally skipped. |
| **Abstract Factory / Registry (SPI)** | `StageProviderRegistry` maps `provider.type` + `adapterBean` from `csg-pipeline.yaml` (Spring `Map<String, StageExecutorPort>` injection). | Eliminates switch statements; supports hot-reload via AWS AppConfig. |
| **Adapter & Facade (GoF)** | `GeminiRestStageAdapter` isolates Google SDK/REST wire format; `FastApiMlFallbackAdapter` wraps Python OpenAPI contract. | Prevents vendor lock-in and shields domain from breaking API upgrades. |
| **Decorator (GoF)** | Layered around `StageExecutorPort`: `TracingDecorator → MetricsDecorator → CachingDecorator → RateLimiterDecorator → CircuitBreakerDecorator`. | Cross-cutting concerns composed declaratively with zero boilerplate in adapters. |
| **Hexagonal (Ports & Adapters)** | Pure Java 25 domain core; zero AWS/Gemini/JPA annotations inside domain classes. | Fast unit testing, clean contract evolution. |
| **CQRS** | Write path (`POST /market-sensing/jobs`) targets Aurora Writer + Outbox; read path (`/discoveries`, `/results/{tab}`) reads Aurora Read Replica + Redis projections + S3. | Prevents heavy pipeline audit writes from blocking UI list/tab reads. |
| **Transactional Outbox** | `discovery` + `pipeline_run` + `outbox_event` commit atomically before SQS publishing (`SELECT ... FOR UPDATE SKIP LOCKED`). | Guarantees zero lost jobs even if SQS is momentarily unreachable. |
| **Circuit Breaker + Bulkhead** | Resilience4j isolates Gemini vs FastAPI pools on Java 25 Virtual Threads (`Semaphore`-bounded concurrency, never unbounded). | Stops slow Gemini calls from starving Discovery List / Admin APIs. |

### 3.3 Core Java 25 + Spring Boot 4 Hexagonal Ports (Illustrative Contract)

```java
package com.dairypulse.pipeline.domain.port;

public interface StageExecutorPort {
    String providerId();
    StageExecutionResult execute(StageExecutionCommand command);
}

public interface PromptTemplatePort {
    RenderedPrompt render(String registryKey, String version, Map<String, Object> sanitizedInputs);
}

public interface ConfidenceEvaluatorPort {
    GateDecision evaluate(StageDefinition stage, StageExecutionResult result);
}

public sealed interface GateDecision permits GateDecision.Pass, GateDecision.Repair, GateDecision.Fallback {
    record Pass(double score, String source) implements GateDecision {}
    record Repair(List<String> schemaErrors) implements GateDecision {}
    record Fallback(FallbackReason reason, String detail) implements GateDecision {}
}
```

### 3.4 Python FastAPI + ML ETL-Pipeline Service Contract

- **Internal URL:** `http://ml-etl-service.dairy-pulse.svc.cluster.local:8000` (VPC PrivateLink + mTLS only — zero public ingress).
- **Endpoints:**
  - `POST /ml/v1/stages/{stage_id}` (where `stage_id` ∈ `trend-summary`, `signal-derivation`, `root-cause`, `stock-action-optimizer`, `assortment-ilp-optimizer`)
  - `POST /ml/v1/etl/ingest` (consumes streamed Admin files from S3 — `store_list`, `sku_master`, `signal_source_mappings` — converts to partitioned Parquet)
- **Contract Guarantee:** OpenAPI 3.1 schema checked in CI via **Pact / Schemathesis** contract tests against Spring Boot 4's `FastApiMlFallbackAdapter`.

### 3.5 Re-Invented Hybrid Pattern: Configurable Stage-Gate AI/ML Pipeline (CSG-Pipeline)

Full hot-reloadable configuration saved at [config/csg-pipeline.yaml](config/csg-pipeline.yaml):
- Defines every stage as a **DAG node** with `dependsOn`, `promptTemplate` (`registryKey` + semver `version`), `inputSchema`, `outputSchema`, `primaryProvider`, `fallbackProvider`, `confidenceGate` thresholds, `deterministicVerification`, `timeoutMs`, `retryPolicy`, and `cacheTtlSeconds`.
- Includes `routingOverrides` so product managers can route specific `(marketCode, categoryCode)` pairs (e.g., `MKT-NE` + `CAT-YOGURT`) directly to the deterministic ILP solver or A/B test a secondary LLM (`bedrock-claude-fallback`) on 10% of traffic with **zero redeployment**.

---

## 4. Capacity, Bottleneck & Growth Analysis

### 4.1 Concurrency & Peak Request Sizing (3 Tiers + 10× Stress)

Assumptions: 20% of active store managers launch a discovery during the **Monday 08:00–10:00** planning window (`7,200 s`), micro-burst multiplier = `10×` during top-of-hour syncs, avg pipeline wall time = `22 s` (`30 s` at 10× stress with elevated fallback rate).

| Tier | Active Store Managers | Peak Window Runs (2 hr) | Peak Burst RPS / RPM | Concurrent Pipelines ($L = \lambda W$) | Gemini RPM (×5 stages) | Gemini TPM (avg 4,060 tok/call) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **Small** | `500` | `100` | `0.14 / 8.3` | `~3` | `42` | `~0.17M TPM` |
| **Baseline Target** | **`5,000`** | **`1,000`** | **`1.4 / 84`** | **`~31` (P95 ~50)** | **`420`** | **`~1.71M TPM`** |
| **Enterprise** | `50,000` | `10,000` | `13.9 / 833` | `~306` | `4,167` | `~16.9M TPM` |
| **10× Stress Burst** | `5,000` (10× spike) | `10,000` | **`14.0 / 840`** | **`~420`** | **`4,200`** | **`~17.1M TPM`** |

### 4.2 Peak Bottlenecks Identified

1. **Google Gemini API Quotas (Primary Bottleneck):** At Baseline peak (`1.71M TPM`, `420 RPM`), a standard single-project quota is near saturation; at 10× Stress (`17.1M TPM`, `4,200 RPM`), **immediate HTTP `429` throttling occurs**. **Fix:** Redis distributed token-bucket rate limiter, SQS backpressure smoothing, provisioned throughput / multi-region endpoint sharding, and automatic CSG-Pipeline fallback to FastAPI ML / secondary LLM.
2. **Thread & Connection Pool Exhaustion:** Classic platform threads block during 3–10 s LLM calls. **Fix:** Java 25 **Virtual Threads** (`spring.threads.virtual.enabled=true`) + bounded `Semaphore` bulkheads (max 200 concurrent Gemini calls/pod, max 40 FastAPI calls/pod) + tuned HikariCP (`maximum-pool-size: 20` per pod — DB connections are held for `< 25 ms`, never across LLM calls!).
3. **Python FastAPI Worker CPU/RAM Spikes:** Pandas/Scikit-learn/OR-Tools ILP workloads cause **Python GIL contention** and OOM kills during concurrent fallbacks. **Fix:** Separate Uvicorn/Gunicorn CPU-bound worker pods (`KEDA` scaling on SQS fallback queue depth) from lightweight API pods; enforce **chunked batching** (`≤ 5,000 SKUs/chunk`) and read Parquet lazily via Polars/DuckDB instead of loading full Excel files into RAM.
4. **Database Write Contention:** Inline storage of `~260 KB` raw prompt/response JSONB per run creates WAL spikes, TOAST bloat, and autovacuum thrashing. **Fix:** Store only compact metadata + SHA-256 hashes in Aurora (`~6 KB/run`); offload full blobs to S3; partition `pipeline_stage_execution` monthly by `created_at`.

### 4.3 Long-Term Growth — Data at Rest (1–5 Years) & Data in Motion

Assume **1.2M completed runs/year** (weekday heavy ~4,000/day + lighter weekends) at Baseline (5,000 managers):

| Storage Tier | Payload Type | Year 1 | Year 3 | Year 5 | Lifecycle / Retention Policy |
| --- | --- | ---: | ---: | ---: | --- |
| **Hot — Aurora PostgreSQL** | 22 ER tables + `pipeline_run` + `pipeline_stage_execution` metadata + hashes (~`6 KB/run` + 20% index) + master tables | `~11 GB` | `~33 GB` | `~58 GB` | Monthly partitions; detach & archive > 12 mo to S3 Iceberg |
| **Warm — S3 Standard / Intelligent-Tiering** | Compressed raw prompts, outputs, Parquet trends/assortment (~`65 KB/run` gz) + Admin uploads/models (~`120 GB/yr`) | `~198 GB` | `~594 GB` | `~990 GB` | Intelligent-Tiering after 30 days; Parquet for Athena/BI |
| **Cold — S3 Glacier Instant / Deep Archive** | Immutable compliance audit archives (> 1 yr) | — | `~396 GB` | `~792 GB` | Object Lock (Governance/Compliance) 7-yr retention |
| *Avoided Inline JSONB Bloat* | *(If raw LLM blobs stored inside Aurora instead of S3)* | *`~312 GB`* | *`~936 GB`* | *`~1.56 TB`* | **~97% relational DB growth eliminated** |

**Data-in-Motion Scaling:**
- At Baseline peak (`1.4 RPS`), SQS Standard/FIFO handles throughput effortlessly (1,000s msg/s). If enterprise scale exceeds `100+ RPS` or requires multi-consumer fan-out (analytics, real-time alerts, audit lake), swap `OutboxPublisherPort` from **SQS** to **Amazon MSK (Kafka)** with partition key `organization_id` — zero orchestrator change!
- Backpressure: SQS Visibility Timeout (`180 s`, extended by heartbeat) + DLQ (`maxReceiveCount = 3`) + CloudWatch alarm on `ApproximateAgeOfOldestMessage > 120 s`.

---

## 5. Security, Quality & Maintainability Validation

### 5.1 Security Controls

- **Authentication & Authorization:** **Amazon Cognito (OAuth2/OIDC + PKCE)** issuing short-lived JWTs; Spring Security Resource Server enforces **RBAC + ABAC** claims (`organization_id`, `market_codes`, `store_network_codes`, `roles`) on **every** API call and DB query (preventing IDOR). Frontend checks are UX only.
- **Prompt-Injection Defense:** User-entered open-ended fields (`keywords`, `business_objective`, `custom_brand_name`) are:
  1. Length-capped & normalized (matches React Zod limits: `120 / 80 / 60` chars).
  2. Wrapped in explicit untrusted XML delimiters (`<untrusted_user_keywords>...</untrusted_user_keywords>`) with system instructions prohibiting instruction overrides.
  3. Screened by a fast regex/classifier guard rejecting role-hijack patterns before Gemini invocation.
- **PII Redaction:** Presidio/regex redaction strips emails, phone numbers, employee IDs, and internal customer names from free-text inputs and uploaded CSV/Excel descriptions **before** external Gemini API calls.
- **Structured Output Safety:** Gemini `responseSchema` + strict JSON Schema validator in Java guarantees downstream stages never execute unvalidated strings. Zero raw HTML rendered in UI.
- **Secrets & Transport:** Gemini API keys live in **AWS Secrets Manager** encrypted with KMS CMK (auto-rotated). TLS 1.3 externally; **AWS PrivateLink + mTLS** between Spring Boot 4 and FastAPI.
- **Immutable Audit Trail:** Every stage logs `run_id`, `stage_id`, `provider_used`, `prompt_version`, `model_version`, `input_sha256`, `output_sha256`, `confidence_score`, `fallback_reason`, `actor_user_id`, and `created_at`.

### 5.2 SLIs, SLOs & Observability

| SLI Metric | Target SLO | Measurement Source |
| --- | --- | --- |
| `POST /market-sensing/jobs` P95 latency | `<= 250 ms` | Micrometer / API GW |
| Async 5-stage pipeline completion (Baseline) | `95% <= 45 s` (`99% <= 90 s`) | OpenTelemetry trace duration |
| Structured JSON validity rate (post-repair) | `>= 99.5%` | `ConfidenceGateEvaluator` metric |
| Fallback invocation rate (normal ops) | `<= 15%` (alarm `> 30%`) | `csg_stage_fallback_total{stage,reason}` |
| API Availability (`GET /discoveries`, `/results`) | `99.95%` monthly | Synthetic probes + ALB 5xx rate |
| Cost per completed Assortment Plan | `<= $0.08` avg LLM + compute | `usageMetadata` token counter |

- **Observability Stack:** **OpenTelemetry Collector** exporting unified W3C `traceparent` traces across `React SPA → API GW → Spring Boot 4 → SQS → Gemini / FastAPI → Aurora/S3`, Micrometer/Prometheus metrics (per-stage token burn, CB state, queue lag), and redacted structured JSON logs (never logging tokens, passwords, or raw PII).

### 5.3 Maintainability & Evolution

- **Versioned Prompt Registry:** Git-backed (reviewed via PR + eval suite) synced to S3/DB with strict semantic versioning (`MAJOR.MINOR.PATCH`). Every `pipeline_stage_execution` pins the exact `prompt_version` for reproducibility.
- **Contract Testing:** OpenAPI 3.1 + Pact/Schemathesis in CI between React SPA ↔ Spring Boot 4 and Spring Boot 4 ↔ Python FastAPI.
- **Golden Eval Suite:** Automated nightly regression suite of 50 representative dairy scenarios asserting JSON validity, store-network scoping, and numerical sanity before promoting prompt updates.

---

## 6. Stress Testing & Failure Mode Analysis (FMEA)

| Component | Trigger / Stress Scenario | Failure Mode | Blast Radius | Detection | Mitigation & Graceful Degradation |
| --- | --- | --- | --- | --- | --- |
| **API Gateway / Spring Boot 4** | 10× traffic burst (`14 RPS` / `840 RPM`) | Thread/DB pool exhaustion, elevated 5xx | All store managers delayed | ALB P95 > 500 ms, Hikari pending > 5 | API GW throttling, `202 Accepted` async SQS buffering, Java 25 Virtual Threads + bounded `Semaphore` bulkheads; CQRS keeps reads healthy |
| **Google Gemini API** | Quota `429`, `503` outage, or `> 12s` tail latency | Cascading timeout across 5 sequential stages | Active pipelines stall; cost spikes on retries | CB `OPEN` event, `429` rate > 5% | Resilience4j Circuit Breaker + Redis token bucket + exponential backoff w/ jitter + **automatic fallback to FastAPI ML** (or secondary Bedrock LLM via config) |
| **Prompt Engine / JSON Parser** | Malformed JSON, truncated tokens, hallucinated fields | Stage N+1 fails deserialization | Single run fails at Stage N | `schema_invalid_total` spike | Strict JSON Schema validator → **1-shot repair prompt** with exact errors → fallback to deterministic FastAPI ML model |
| **FastAPI ETL + ML Workers** | Large SKU batch + concurrent storm of Gemini fallbacks | Worker OOM kill (`Exit 137`), CPU starvation | Delayed fallback stages & Admin ETL | Pod restart count, K8s memory > 85%, queue age > 120 s | **KEDA autoscaling** on queue depth, chunked SKU batching (`≤ 5,000 SKUs`), isolated CPU-heavy worker node pool, Polars lazy Parquet scans |
| **Aurora PostgreSQL** | Heavy concurrent JSONB writes + Dashboard reads | Lock contention, WAL spikes, IOPS ceiling | Slow job updates & Discovery List | `BufferIO` waits, replica lag > 2 s | S3 offloading for blobs, CQRS Read Replicas, `SKIP LOCKED` in Outbox relay, monthly table partitioning, PgBouncer/RDS Proxy |
| **SQS / Outbox Relay** | Poison message or downstream crash loop | Unbounded retries / stalled partition | Affected `runId` stuck `RUNNING` | DLQ depth > 0 alert | `maxReceiveCount = 3` → DLQ; ops replay runbook after root fix; idempotent stage UPSERTs prevent duplicate side effects |

**Graceful Degradation Ladder:**
1. **Tier 0 (Normal):** Gemini primary + deterministic ML verification where configured.
2. **Tier 1 (Partial LLM Impairment):** Serve cached `TREND_SUMMARY` (6-hr TTL) + fallback impaired stages to FastAPI ML; tag UI result badge with `"Generated via ML Baseline"`.
3. **Tier 2 (Total Gemini Outage):** Flip AppConfig flag `globalFallbackMode=ML_ONLY` — full pipeline executes deterministically on FastAPI ML so store managers still receive Trends, Signals, Stock Actions, and Assortment Plans.
4. **Tier 3 (Read-Only Survival):** Serve historical completed discoveries from Aurora Read Replicas + Redis while queuing new submissions in SQS.

---

## 7. Multi-Region Disaster Recovery Plan (AWS)

### 7.1 DR Topology Comparison & Cost-Risk Trade-Off

| Option | Region B Footprint | Estimated RPO | Estimated RTO | Approx. Infra Cost vs Primary | Fit for Dairy Pulse |
| --- | --- | --- | --- | --- | --- |
| **Backup & Restore** | Automated backups & S3 CRR only; no running compute | `15 min – 24 hr` | `4 – 12 hr` | `+5–10%` | Too slow for Monday morning planning SLO |
| **Pilot Light** | Aurora Global DB replica + S3 CRR; EKS/API idle (0 pods) | `< 5 min` | `20 – 35 min` | `+20–30%` | Acceptable budget fallback, slower cold start |
| **Warm Standby (RECOMMENDED)** | Aurora Global DB + ElastiCache Global + S3 CRR + **scaled-down EKS (~25% pods pre-warmed)** | **`< 60 s`** (DB `< 1 s`) | **`5 – 12 min`** | **`+45–60%`** | **Best balance** for enterprise retail SLAs without Active-Active complexity |
| **Multi-Region Active-Active** | 100% dual-region live compute + global write routing | `~0 s` | `< 60 s` | `+110–140%` | Unnecessary cost/conflict complexity for async retail analytics |

### 7.2 Component-by-Component Failover Decisions (`us-east-1` → `us-west-2`)

- **DNS & Edge:** **Route 53** health checks (`10 s` interval, `3` failures threshold, DNS TTL `30 s`) + **CloudFront** multi-origin failover to Region B API Gateway (`~1–2 min` propagation).
- **Database:** **Amazon Aurora PostgreSQL Global Database** — async storage-level replication `< 1 s` lag; managed failover/detach & promote in `us-west-2` completes in **< 60 s** with zero full backup restore.
- **Cache:** **ElastiCache Redis Global Datastore** (`< 1 s` lag); promoted seamlessly for rate limits, session metadata, and hot projections.
- **Object Storage:** **S3 Cross-Region Replication (CRR) + Replication Time Control (RTC)** guarantees 99.99% of objects replicated within `15 min` (typically `< 30 s` for KB-scale artifacts). All prompt templates, model artifacts, and raw run archives are immediately readable in Region B.
- **Async In-Flight Jobs (Idempotent Replay):** Any `pipeline_run` stuck in `QUEUED`/`RUNNING` with `updated_at < NOW() - 3 min` is safely re-enqueued into Region B SQS by a failover reconciler; **stage-level idempotency keys (`run_id + stage_id`)** ensure already-completed stages are skipped instead of re-billed!
- **Compute & Config:** EKS clusters synced continuously via **ArgoCD + Terraform**; Karpenter/HPA scales Spring Boot 4 (`2 → 20`) and FastAPI (`1 → 16`) automatically upon traffic shift.
- **External AI:** CSG-Pipeline swaps `PRIMARY_GEMINI_REGION` to `us-west` endpoint (or fails over to `bedrock-claude-fallback`).

### 7.3 Concrete Failover Runbook (Target RTO: ~8–12 min)

1. **T+0 min — Confirm Regional Incident:** Automated CloudWatch composite alarm verifies Region A `API 5xx > 25%` across 3 AZs for `≥ 2 min` (eliminates transient blips); Incident Commander declares failover.
2. **T+1 min — Freeze Region A Writers:** Set Route 53 weight to `0%` for Region A (or confirm hard outage) so split-brain writes cannot occur.
3. **T+2 min — Promote Data Plane in `us-west-2`:**
   - Execute `aws rds failover-global-cluster --global-cluster-identifier dairy-pulse-global --target-db-cluster-identifier ...us-west-2` (or `remove-from-global-cluster` if Region A is totally unreachable). **Verify writer endpoint active (`< 60 s`).**
   - Promote ElastiCache Global Datastore secondary to primary.
4. **T+4 min — Scale Region B Compute:** Update desired replicas (or trigger Karpenter warm scale-up profile): Spring Boot 4 `2 → 8` pods immediately, FastAPI ML `1 → 6` pods; verify readiness probes & Secrets Manager connectivity.
5. **T+6 min — Verify External AI & Config:** Confirm `csg-pipeline.yaml` in Region B AppConfig points to healthy Gemini secondary endpoint (or toggle `ML_ONLY` if regional AI outage coincides).
6. **T+7 min — Shift Traffic:** Route 53 health check / manual record flips 100% traffic to Region B CloudFront/APIGW origin.
7. **T+8 min — Reconcile In-Flight Jobs:** Trigger `POST /internal/admin/dr/reconcile-runs` to re-enqueue incomplete `QUEUED`/`RUNNING` discoveries from Aurora into Region B SQS (completed stages skipped via idempotency).
8. **T+10–12 min — Smoke Test & Post-Incident:** Execute automated synthetic 5-stage discovery probe; monitor P95 latency, DLQ depth, and error rate; schedule planned failback once Region A stabilizes.

---

## 8. Architecture Decision Records (ADRs)

| ADR | Title | Status | Decision & Core Trade-Off |
| --- | --- | --- | --- |
| **ADR-001** | Adopt Configurable Stage-Gate AI/ML Pipeline (CSG-Pipeline) | Accepted | DAG YAML/AppConfig orchestrating Strategy + Chain of Responsibility + Template Method + Decorator. *Trade-off:* modest initial framework complexity in exchange for zero-downtime swapping of LLMs, prompts, and ML models. |
| **ADR-002** | Asynchronous `202 Accepted` + Transactional Outbox vs Sync HTTP | Accepted | Decouples `60s` client timeout from 22–45 s multi-stage AI execution and eliminates lost jobs. *Trade-off:* eventual consistency requiring polling/SSE UI state (already implemented in React SPA). |
| **ADR-003** | Offload Raw LLM Prompts/Responses to S3 (Metadata + Hashes in DB) | Accepted | Eliminates ~97% Aurora bloat (`~58 GB` vs `~1.56 TB` over 5 yr) and cuts WAL contention. *Trade-off:* one extra S3 GET when inspecting full raw prompt history for audits. |
| **ADR-004** | Warm Standby (`us-east-1` / `us-west-2`) vs Active-Active DR | Accepted | Meets **RPO < 60 s / RTO 5–12 min** at less than half the cost and operational complexity of dual-writer Active-Active. *Trade-off:* brief ~5–12 min cutover window during catastrophic regional loss. |
| **ADR-005** | Reconcile ER Diagram Dialect (`MySQL` SVG vs `Aurora PostgreSQL`) | Proposed | `Dairy_Pulse_ER_Diagram.svg` uses MySQL DDL types (`BIGINT UNSIGNED`, `TINYINT(1)`, `DATETIME(6)`), while `API Prompt Generation.txt` and `references/04–05` target **PostgreSQL**. Standardize on **Aurora PostgreSQL 16 Global DB** mapping types to `BIGINT` (`IDENTITY`), `BOOLEAN`, `TIMESTAMPTZ`, and `JSONB` (keeping exact table & column names from the SVG), plus add Flyway migrations for the missing `pipeline_*`, `outbox_event`, `store`, `sku_master`, and `signal_data_source_mapping` tables. |
| **ADR-006** | Java 25 Virtual Threads + Bounded Bulkheads over Reactive-Only Stack | Accepted | Achieves massive I/O concurrency for Gemini/FastAPI calls with readable imperative/structured-concurrency code and lower debugging overhead than nested reactive chains. *Trade-off:* still require explicit `Semaphore` bulkheads so external APIs aren't overwhelmed. |
