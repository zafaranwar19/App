# Skill: Enterprise AI/ML Backend Architecture Designer (`dairy-pulse-architect`)

## Purpose
Guide an AI architect or engineering team in designing a **state-of-the-art, plug-and-play, SOLID-compliant backend architecture** for the **Dairy Pulse** retail analytics platform on AWS—combining a **Java 25 + Spring Boot 4** orchestration backend, multi-step **Google Gemini API** reasoning pipelines, and a **Python FastAPI + ML** ETL-Pipeline fallback/augmentation service.

## How to Use This Skill Pack
1. **Start with `PROMPT_MASTER.md`** as your primary system/user prompt when invoking an AI model to produce the architecture.
2. **Load reference modules on demand** (progressive disclosure) for each phase of the design:
   - **Phase 1 — Flow & Capacity:** Read `references/01_data_flow_and_volume_sizing.md`
   - **Phase 2 — Patterns & Decoupling:** Read `references/02_design_patterns_and_plug_and_play.md`
   - **Phase 3 — Quality & Security:** Read `references/03_security_quality_maintainability.md`
   - **Phase 4 — Stress & Failure Modes:** Read `references/04_stress_testing_and_failure_modes.md`
   - **Phase 5 — Disaster Recovery:** Read `references/05_disaster_recovery_multi_region.md`
3. **Format the final output** using `templates/architecture_output_template.md`.
4. **Diagram Style Rule:** Generate all PlantUML (`.puml`) / ER / C4 diagrams in minimalist black-and-white styling (no background fills, black text and borders only) so they remain crisp and export-ready for Word/Markdown documentation.
5. **ER Diagram Grounding:** Before naming database tables, inspect the raw XML/source of `Dairy_Pulse_ER_Diagram.svg` (or its source Mermaid/SQL DDL) to map every stage's input/output artifacts accurately.

## Core Non-Negotiable Constraints
- **Tech Stack:** UI App on AWS → Java 25 (Virtual Threads / Structured Concurrency) + Spring Boot 4 → Google Gemini API (5-stage reasoning chain) ↔ Python FastAPI + ML Libraries (ETL-Pipeline Service).
- **Pipeline Stages:**
  1. `TREND_SUMMARY` (Gemini Prompt Template + SKU/Market/Objective inputs)
  2. `SIGNAL_DERIVATION` (Derived from Trends via Gemini)
  3. `ROOT_CAUSE_ANALYSIS` (Derived from Trends + Signals via Gemini)
  4. `STOCK_ACTION` (Derived from Root Cause + Signals)
  5. `ASSORTMENT_PLAN` (Final structured, scoped JSON response)
  - **Fallback / Augmentation Rule:** If any stage fails confidence threshold, hits token/capability limits, or lacks deterministic precision from Gemini, dynamically route to the **Python FastAPI ETL-Pipeline + ML Service**.
- **Design Principles:** Strict SOLID, Hexagonal/Ports & Adapters, Strategy + Chain of Responsibility + Factory/SPI for plug-and-play stage providers, zero tight coupling between LLM providers, ML services, and core domain logic.
