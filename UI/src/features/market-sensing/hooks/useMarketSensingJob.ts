import { useQuery } from "@tanstack/react-query";
import { env } from "../../../app/config/env";
import { isApiError } from "../../../infrastructure/api/api-error";
import { fetchMarketSensingJobStatus } from "../api/market-sensing-job-api";
import {
  isTerminalJobStatus,
  type MarketSensingJobResponse,
} from "../schemas/market-sensing-schemas";

export const marketSensingJobKeys = {
  detail: (jobId: string) => ["market-sensing", "job", jobId] as const,
};

/**
 * Computes bounded exponential backoff with jitter for transient poll failures.
 */
export function computeBackoffDelayMs(attempt: number, baseMs = 1_500, maxMs = 20_000): number {
  const exp = Math.min(maxMs, baseMs * Math.pow(2, attempt));
  const jitter = Math.floor(Math.random() * 400);
  return Math.min(maxMs, exp + jitter);
}

/**
 * Polls async market-sensing job status without overlapping requests.
 * Abstracted behind a single hook so SSE/WebSockets can replace polling later
 * without changing UI components.
 */
export function useMarketSensingJob(jobId: string) {
  return useQuery<MarketSensingJobResponse>({
    queryKey: marketSensingJobKeys.detail(jobId),
    queryFn: ({ signal }) => fetchMarketSensingJobStatus(jobId, signal),
    enabled: Boolean(jobId),
    refetchIntervalInBackground: false,
    retry: (failureCount, error) => {
      if (isApiError(error) && (error.code === "NOT_FOUND" || error.code === "UNAUTHORIZED" || error.code === "FORBIDDEN")) {
        return false;
      }
      return failureCount < env.jobMaxPollRetries;
    },
    retryDelay: (attempt) => computeBackoffDelayMs(attempt),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (query.state.status === "error") {
        // Stop background interval polling once retries are exhausted
        return false;
      }
      if (data && isTerminalJobStatus(data.status)) {
        return false;
      }
      return env.jobPollIntervalMs;
    },
  });
}
