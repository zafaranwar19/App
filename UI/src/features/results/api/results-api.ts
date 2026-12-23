import { apiRequest } from "../../../infrastructure/api/api-client";
import {
  assortmentPlanResponseSchema,
  rootCauseResponseSchema,
  signalsResponseSchema,
  stockActionResponseSchema,
  trendsResponseSchema,
  type AssortmentPlanResponse,
  type RootCauseResponse,
  type SignalsResponse,
  type StockActionResponse,
  type TrendsResponse,
} from "../schemas/results-schemas";

function base(discoveryId: string): string {
  return `/discoveries/${encodeURIComponent(discoveryId)}/results`;
}

export function fetchTrends(discoveryId: string, signal?: AbortSignal): Promise<TrendsResponse> {
  return apiRequest<TrendsResponse>(`${base(discoveryId)}/trends`, {
    schema: trendsResponseSchema,
    signal,
  });
}

export function fetchSignals(discoveryId: string, signal?: AbortSignal): Promise<SignalsResponse> {
  return apiRequest<SignalsResponse>(`${base(discoveryId)}/signals`, {
    schema: signalsResponseSchema,
    signal,
  });
}

export function fetchRootCauses(
  discoveryId: string,
  signal?: AbortSignal,
): Promise<RootCauseResponse> {
  return apiRequest<RootCauseResponse>(`${base(discoveryId)}/root-cause`, {
    schema: rootCauseResponseSchema,
    signal,
  });
}

export function fetchStockActions(
  discoveryId: string,
  signal?: AbortSignal,
): Promise<StockActionResponse> {
  return apiRequest<StockActionResponse>(`${base(discoveryId)}/stock-action`, {
    schema: stockActionResponseSchema,
    signal,
  });
}

export function fetchAssortmentPlan(
  discoveryId: string,
  signal?: AbortSignal,
): Promise<AssortmentPlanResponse> {
  return apiRequest<AssortmentPlanResponse>(`${base(discoveryId)}/assortment-plan`, {
    schema: assortmentPlanResponseSchema,
    signal,
  });
}
