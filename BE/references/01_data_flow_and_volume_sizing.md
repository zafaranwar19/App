# 01 — Data Flow, Instruction Flow & Volume Sizing Guide

## Objectives
Trace **both** the *data payload* (SKU attributes, trends, ML feature vectors, structured JSON) and the *instruction payload* (system prompts, template placeholders, routing metadata, confidence thresholds) through every hop.

## Required Sizing Calculations (Fill with explicit assumptions & ranges)
1. **Concurrency & Peak Request Profile**
   - Store managers count (e.g., 500 / 5,000 / 50,000 active managers)
   - Peak arrival rate (requests/sec during Monday morning planning windows or end-of-month assortment cycles)
   - Concurrent in-flight 5-stage pipelines

2. **Hop-by-Hop Data & Instruction Volume Matrix**
   For every hop (`UI -> API Gateway -> Spring Boot 4 -> Prompt Engine -> Gemini API -> Confidence Gate -> FastAPI ETL/ML -> DB/Cache`), quantify:
   - Avg & P95 payload size (KB/MB)
   - Estimated prompt tokens + completion tokens per stage (5 stages total)
   - Expected latency (ms/s) and throughput (RPS / TPM)
   - Amplification factor (e.g., 1 user request → 5 Gemini calls + 0–N ML calls + DB audit writes)

3. **Bottleneck Identification at Peak Time**
   - **LLM API Quotas:** Tokens Per Minute (TPM) and Requests Per Minute (RPM) exhaustion on Google Gemini API.
   - **Thread/Connection Exhaustion:** Blocking HTTP vs Java 25 Virtual Threads + WebClient/RestClient connection pool limits.
   - **ETL/ML Compute Saturation:** CPU/GPU saturation in Python FastAPI workers, Pandas/Scikit-learn memory spikes, GIL contention.
   - **Database Write Contention:** Storing full prompt/response audit trails, JSONB blobs, and multi-stage intermediate states.

4. **Long-Term Growth Risks (Data at Rest vs Data in Motion)**
   - **Data at Rest (1–5 years):** Audit logs, prompt/response history, trend snapshots, ML artifacts. Define hot (PostgreSQL/Aurora), warm (S3 Parquet/Iceberg), and cold (S3 Glacier) tiering + partitioning strategies.
   - **Data in Motion:** Event bus (Kafka/MSK or SQS/SNS) throughput, consumer lag, backpressure, dead-letter queues (DLQ).
