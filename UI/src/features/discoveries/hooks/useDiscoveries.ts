import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchDiscoveries } from "../api/discovery-api";
import type { DiscoveryListParams } from "../schemas/discovery-schemas";

export const discoveryKeys = {
  all: ["discoveries"] as const,
  list: (params: DiscoveryListParams) => ["discoveries", "list", params] as const,
};

export function useDiscoveries(params: DiscoveryListParams) {
  return useQuery({
    queryKey: discoveryKeys.list(params),
    queryFn: ({ signal }) => fetchDiscoveries(params, signal),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}
