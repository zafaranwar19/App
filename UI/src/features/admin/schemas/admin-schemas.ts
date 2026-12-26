import { z } from "zod";

export const adminUploadTypeSchema = z.enum([
  "STORE_LIST",
  "SKU_MASTER",
  "DATA_SOURCES",
  "SIGNAL_SOURCE_MAPPINGS",
  "USE_CASE_SIGNAL_MAPPINGS",
]);

export type AdminUploadType = z.infer<typeof adminUploadTypeSchema>;

export const storeRecordSchema = z.object({
  storeNumber: z.string().min(1),
  storeName: z.string().min(1),
  storeMarketNetwork: z.string().min(1),
});

export type StoreRecord = z.infer<typeof storeRecordSchema>;

export const signalSourceMappingSchema = z.object({
  siNo: z.number().int().positive(),
  storeNumber: z.string().optional(),
  storeName: z.string().optional(),
  storeMarketNetwork: z.string().optional(),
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
  checksumSha256: z.string().optional(),
  totalChunks: z.number().int().positive().optional(),
  cachedInBrowser: z.boolean().optional(),
  stores: z.array(storeRecordSchema).optional(),
  signalSourceMappings: z.array(signalSourceMappingSchema).optional(),
  dataSourceNames: z.array(z.string()).optional(),
});

export type AdminUploadedFile = z.infer<typeof adminUploadedFileSchema>;

export const adminCacheSchema = z.object({
  files: z.object({
    STORE_LIST: z.array(adminUploadedFileSchema),
    SKU_MASTER: z.array(adminUploadedFileSchema),
    DATA_SOURCES: z.array(adminUploadedFileSchema),
    SIGNAL_SOURCE_MAPPINGS: z.array(adminUploadedFileSchema),
    USE_CASE_SIGNAL_MAPPINGS: z.array(adminUploadedFileSchema),
  }),
  stores: z.array(storeRecordSchema),
  selectedStoreNumbers: z.array(z.string()),
  signalSourceMappings: z.array(signalSourceMappingSchema),
  uploadedDataSourceNames: z.array(z.string()),
});

export type AdminCacheState = z.infer<typeof adminCacheSchema>;

export const EMPTY_ADMIN_CACHE: AdminCacheState = {
  files: {
    STORE_LIST: [],
    SKU_MASTER: [],
    DATA_SOURCES: [],
    SIGNAL_SOURCE_MAPPINGS: [],
    USE_CASE_SIGNAL_MAPPINGS: [],
  },
  stores: [],
  selectedStoreNumbers: [],
  signalSourceMappings: [],
  uploadedDataSourceNames: [],
};
