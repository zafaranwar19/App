import { useQuery } from "@tanstack/react-query";
import { fetchDiscoveryOptions } from "../api/discovery-options-api";

export const discoveryOptionsKeys = {
  all: ["discovery-options"] as const,
};

export function useDiscoveryOptions() {
  return useQuery({
    queryKey: discoveryOptionsKeys.all,
    queryFn: ({ signal }) => fetchDiscoveryOptions(signal),
    staleTime: 5 * 60_000,
  });
}
