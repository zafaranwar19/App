import { z } from "zod";

export const discoveryStatusSchema = z.enum([
  "DRAFT",
  "QUEUED",
  "ACCEPTED",
  "RUNNING",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
]);

export type DiscoveryStatus = z.infer<typeof discoveryStatusSchema>;

export const discoverySummarySchema = z.object({
  discoveryId: z.string(),
  name: z.string(),
  createdBy: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  status: discoveryStatusSchema,
  markets: z.array(z.string()),
  businessObjectives: z.array(z.string()),
  latestJobId: z.string().optional(),
});

export type DiscoverySummary = z.infer<typeof discoverySummarySchema>;

export const discoveryListResponseSchema = z.object({
  items: z.array(discoverySummarySchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().positive(),
});

export type DiscoveryListResponse = z.infer<typeof discoveryListResponseSchema>;

export interface DiscoveryListParams {
  page: number;
  pageSize: number;
  search?: string | undefined;
  status?: DiscoveryStatus | "" | undefined;
  market?: string | undefined;
  sortBy: "updatedAt" | "createdAt" | "name" | "status";
  sortDir: "asc" | "desc";
}
