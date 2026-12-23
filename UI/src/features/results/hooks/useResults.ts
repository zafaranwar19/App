import { useQuery } from "@tanstack/react-query";
import {
  fetchAssortmentPlan,
  fetchRootCauses,
  fetchSignals,
  fetchStockActions,
  fetchTrends,
} from "../api/results-api";

export const resultsKeys = {
  section: (discoveryId: string, section: string) =>
    ["results", discoveryId, section] as const,
};

const RESULTS_STALE_MS = 5 * 60_000;

export function useTrendsResult(discoveryId: string) {
  return useQuery({
    queryKey: resultsKeys.section(discoveryId, "trends"),
    queryFn: ({ signal }) => fetchTrends(discoveryId, signal),
    enabled: Boolean(discoveryId),
    staleTime: RESULTS_STALE_MS,
  });
}

export function useSignalsResult(discoveryId: string) {
  return useQuery({
    queryKey: resultsKeys.section(discoveryId, "signals"),
    queryFn: ({ signal }) => fetchSignals(discoveryId, signal),
    enabled: Boolean(discoveryId),
    staleTime: RESULTS_STALE_MS,
  });
}

export function useRootCauseResult(discoveryId: string) {
  return useQuery({
    queryKey: resultsKeys.section(discoveryId, "root-cause"),
    queryFn: ({ signal }) => fetchRootCauses(discoveryId, signal),
    enabled: Boolean(discoveryId),
    staleTime: RESULTS_STALE_MS,
  });
}

export function useStockActionResult(discoveryId: string) {
  return useQuery({
    queryKey: resultsKeys.section(discoveryId, "stock-action"),
    queryFn: ({ signal }) => fetchStockActions(discoveryId, signal),
    enabled: Boolean(discoveryId),
    staleTime: RESULTS_STALE_MS,
  });
}

export function useAssortmentPlanResult(discoveryId: string) {
  return useQuery({
    queryKey: resultsKeys.section(discoveryId, "assortment-plan"),
    queryFn: ({ signal }) => fetchAssortmentPlan(discoveryId, signal),
    enabled: Boolean(discoveryId),
    staleTime: RESULTS_STALE_MS,
  });
}
