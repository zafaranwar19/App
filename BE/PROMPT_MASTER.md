# Master Prompt — Dairy Pulse Backend Architecture Generation

Copy and paste the prompt below into your AI collaborator along with this skill pack (`skills.md` and `references/*`):

---
You are a Principal Cloud & Distributed Systems Architect. Read `skills.md` and follow its progressive disclosure instructions across `references/01_data_flow_and_volume_sizing.md` through `references/05_disaster_recovery_multi_region.md`, formatting the final deliverable using `templates/architecture_output_template.md`.

### System Context
Design a state-of-the-art, plug-and-play, loosely coupled backend architecture deployed on **AWS** for **Dairy Pulse** store managers:
- **Inputs from UI:** SKU master details & attributes, category, subcategory, markets, store-network, brands, keywords, business objective.
- **Core Backend:** **Java 25 + Spring Boot 4** application.
- **5-Stage Reasoning Pipeline:**
  1. Hydrate Google Gemini prompt templates with inputs → call Gemini API → derive **Trends** summary & details.
  2. Call Gemini API with Trends → derive **Signals**.
  3. Call Gemini API with Trends + Signals → derive **Root Cause**.
  4. Derive **Stock Action**.
  5. Derive **Assortment Plan** as a structured, scoped JSON response.
- **Fallback / Augmentation Service:** When any stage cannot be reliably derived via Google Gemini API (confidence threshold, quota, latency, or deterministic ML need), invoke the **Python FastAPI + ML Libraries ETL-Pipeline Service**, which returns a response to the Spring Boot 4 API.
- **Reference Artifact:** Align storage & entity boundaries with the attached `Dairy_Pulse_ER_Diagram.svg` (inspect raw SVG/XML or note any missing labels explicitly rather than inventing table names).

### Required Deliverables
1. **End-to-End Flow & Volume Quantification:** Trace both data and instructions hop-by-hop with explicit assumptions (concurrency, payload sizes, Gemini tokens/stage, peak RPS, amplification factor). Identify peak bottlenecks, data-at-rest growth (1–5 yr), and data-in-motion scaling risks.
2. **Pattern Analysis & Re-Invented Hybrid Pattern:** Apply SOLID, GoF (Chain of Responsibility, Strategy, Template Method, Factory/SPI, Adapter, Decorator), and Microservices patterns (Hexagonal, CQRS, Outbox, Circuit Breaker, Bulkhead). Synthesize a **Configurable Stage-Gate AI/ML Pipeline (CSG-Pipeline)** with sample YAML/JSON config showing zero-coupling plug-and-play swapping of LLMs, prompts, and ML services.
3. **Quality, Security & Maintainability:** Validate OAuth2/RBAC, prompt-injection defenses, PII redaction, secrets management, observability (OpenTelemetry), SLOs, and prompt versioning.
4. **Stress & Failure Mode Analysis (FMEA):** Detail what breaks under 10× load, Gemini 429/503 outages, malformed JSON outputs, FastAPI OOM, and DB lock contention—plus graceful degradation paths.
5. **Multi-Region Disaster Recovery (AWS):** Compare Pilot Light, Warm Standby, and Active-Active with explicit RPO/RTO calculations, Aurora Global DB / S3 CRR / Route 53 failover decisions, and a concrete failover runbook.
6. **Diagrams:** Produce minimalist black-and-white PlantUML (`.puml`) diagrams (no background colors, black text/lines only) for: (a) System Architecture, (b) Sequence Flow with Fallback Gate, and (c) Multi-Region DR Topology.
---
