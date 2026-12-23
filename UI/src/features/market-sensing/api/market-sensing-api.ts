import { apiRequest } from "../../../infrastructure/api/api-client";
import {
  marketSensingJobResponseSchema,
  type MarketSensingJobResponse,
  type SubmitMarketSensingPayload,
} from "../schemas/market-sensing-schemas";

/**
 * Submits a market-sensing request. Backend responds with HTTP 202 Accepted and a jobId.
 * Individual HTTP timeout (default 60s via VITE_API_TIMEOUT_MS) only aborts the HTTP call,
 * never the long-running backend job.
 */
export function submitMarketSensingJob(
  payload: SubmitMarketSensingPayload,
  signal?: AbortSignal,
): Promise<MarketSensingJobResponse> {
  return apiRequest<MarketSensingJobResponse>("/market-sensing/jobs", {
    method: "POST",
    body: payload,
    schema: marketSensingJobResponseSchema,
    signal,
  });
}
