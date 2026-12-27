# 02 — Design Patterns & Plug-and-Play Architecture Guide

## Goal
Evaluate standard patterns and synthesize a **custom hybrid architectural pattern** that eliminates tight coupling while supporting seamless swapping of LLM providers, prompt templates, ML models, and pipeline stages.

## Mandatory Pattern Evaluation Matrix
Compare and justify:
1. **SOLID Principles Mapping**
   - **SRP:** Separate orchestration, prompt rendering, LLM invocation, confidence evaluation, and ETL/ML fallback.
   - **OCP:** Adding Stage 6 or swapping Gemini for another LLM/ML model requires configuration + a new adapter class, zero edits to core orchestrator.
   - **LSP / ISP / DIP:** Core pipeline depends strictly on `StageExecutorPort`, `PromptTemplatePort`, `ConfidenceEvaluatorPort`, and `MlFallbackPort`.
2. **GoF Design Patterns**
   - **Chain of Responsibility:** 5-stage reasoning pipeline (`Trends → Signals → Root Cause → Stock Action → Assortment Plan`).
   - **Strategy:** Swappable execution engines per stage (`GeminiStrategy`, `FastApiMlStrategy`, `HybridEnsembleStrategy`).
   - **Template Method:** Standardize pre-validation → prompt hydration → invoke → schema validation → confidence scoring → persistence.
   - **Abstract Factory / Registry (SPI):** Config-driven bean loading via YAML/DB feature flags.
   - **Adapter & Facade:** Wrap Google Gemini SDK/REST and FastAPI OpenAPI clients behind domain ports.
   - **Decorator:** Layer caching, token metering, circuit breaking, retry, and OpenTelemetry tracing cleanly around executors.
3. **Microservices & Cloud Patterns**
   - Hexagonal (Ports & Adapters), Event-Driven Choreography/Orchestration (Saga / Outbox Pattern), CQRS (separate write-heavy pipeline runs from read-heavy dashboard queries), Bulkhead, Circuit Breaker, Retry with Exponential Backoff + Jitter, Rate Limiter, API Gateway / BFF.
4. **Re-Invented Hybrid Pattern: Configurable Stage-Gate AI/ML Pipeline (CSG-Pipeline)**
   - Define the pipeline as a **data-driven DAG (YAML/JSON/DB config)**.
   - Each node defines: `inputSchema`, `outputSchema`, `primaryProvider`, `fallbackProvider`, `confidenceGateRule`, `timeoutMs`, `retryPolicy`, `cacheTtl`.
   - Allows hot-reloading stage configs, A/B testing prompts/models, and per-market/per-category routing rules without redeploying Java 25 or FastAPI.
