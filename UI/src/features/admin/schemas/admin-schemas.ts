import { z } from "zod";

export const adminUploadTypeSchema = z.enum([
  "SKU_MASTER",
  "DATA_SOURCES",
  "SIGNAL_SOURCE_MAPPINGS",
  "USE_CASE_SIGNAL_MAPPINGS",
]);

export type AdminUploadType = z.infer<typeof adminUploadTypeSchema>;

export const signalSourceMappingSchema = z.object({
  siNo: z.number().int().positive(),
  signalName: z.string().min(1),
  dataSourceName: z.string().min(1),
  dataUploaded: z.boolean().default(false),
});

export type SignalSourceMapping = z.infer<typeof signalSourceMappingSchema>;

export const adminUploadedFileSchema = z.object({
  fileId: z.string(),
  uploadType: adminUploadTypeSchema,
  fileName: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  contentType: z.string(),
  uploadedAt: z.string(),
  recordCount: z.number().int().nonnegative().optional(),
  signalSourceMappings: z.array(signalSourceMappingSchema).optional(),
  dataSourceNames: z.array(z.string()).optional(),
});

export type AdminUploadedFile = z.infer<typeof adminUploadedFileSchema>;

export const adminCacheSchema = z.object({
  files: z.object({
    SKU_MASTER: z.array(adminUploadedFileSchema),
    DATA_SOURCES: z.array(adminUploadedFileSchema),
    SIGNAL_SOURCE_MAPPINGS: z.array(adminUploadedFileSchema),
    USE_CASE_SIGNAL_MAPPINGS: z.array(adminUploadedFileSchema),
  }),
  signalSourceMappings: z.array(signalSourceMappingSchema),
  uploadedDataSourceNames: z.array(z.string()),
});

export type AdminCacheState = z.infer<typeof adminCacheSchema>;

export const EMPTY_ADMIN_CACHE: AdminCacheState = {
  files: {
    SKU_MASTER: [],
    DATA_SOURCES: [],
    SIGNAL_SOURCE_MAPPINGS: [],
    USE_CASE_SIGNAL_MAPPINGS: [],
  },
  signalSourceMappings: [],
  uploadedDataSourceNames: [],
};
