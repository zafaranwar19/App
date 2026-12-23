import { apiRequest } from "../../../infrastructure/api/api-client";
import {
  marketSensingJobResponseSchema,
  type MarketSensingJobResponse,
} from "../schemas/market-sensing-schemas";

export function fetchMarketSensingJobStatus(
  jobId: string,
  signal?: AbortSignal,
): Promise<MarketSensingJobResponse> {
  return apiRequest<MarketSensingJobResponse>(
    `/market-sensing/jobs/${encodeURIComponent(jobId)}`,
    {
      method: "GET",
      schema: marketSensingJobResponseSchema,
      signal,
    },
  );
}
