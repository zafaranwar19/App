import { z } from "zod";

export const marketSensingJobStatusSchema = z.enum([
  "QUEUED",
  "ACCEPTED",
  "RUNNING",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
]);

export type MarketSensingJobStatus = z.infer<typeof marketSensingJobStatusSchema>;

export const TERMINAL_JOB_STATUSES = new Set<MarketSensingJobStatus>([
  "COMPLETED",
  "FAILED",
  "CANCELLED",
]);

export function isTerminalJobStatus(status: MarketSensingJobStatus): boolean {
  return TERMINAL_JOB_STATUSES.has(status);
}

export const marketSensingJobResponseSchema = z.object({
  jobId: z.string(),
  discoveryId: z.string(),
  discoveryName: z.string(),
  status: marketSensingJobStatusSchema,
  message: z.string(),
  progressPercent: z.number().min(0).max(100).nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  completedAt: z.string().optional(),
  errorCode: z.string().optional(),
  errorMessage: z.string().optional(),
});

export type MarketSensingJobResponse = z.infer<typeof marketSensingJobResponseSchema>;

export interface SubmitMarketSensingPayload {
  discoveryId?: string;
  discoveryName: string;
  configuration: {
    markets: string[];
    categories: string[];
    subCategories: string[];
    storeNetworks: string[];
    timeFrames: string[];
    businessObjectives: string[];
    brands: string[];
    keywords: string[];
    dataSources: string[];
    searchLocations: string[];
  };
  files: {
    fileId: string;
    fileName: string;
    sizeBytes: number;
    contentType: string;
    uploadedAt: string;
  }[];
}
