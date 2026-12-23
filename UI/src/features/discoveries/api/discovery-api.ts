import { apiRequest } from "../../../infrastructure/api/api-client";
import {
  discoveryListResponseSchema,
  type DiscoveryListParams,
  type DiscoveryListResponse,
} from "../schemas/discovery-schemas";

export function fetchDiscoveries(
  params: DiscoveryListParams,
  signal?: AbortSignal,
): Promise<DiscoveryListResponse> {
  const query = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
    sortBy: params.sortBy,
    sortDir: params.sortDir,
  });

  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.status) query.set("status", params.status);
  if (params.market?.trim()) query.set("market", params.market.trim());

  return apiRequest<DiscoveryListResponse>(`/discoveries?${query.toString()}`, {
    method: "GET",
    schema: discoveryListResponseSchema,
    signal,
  });
}
