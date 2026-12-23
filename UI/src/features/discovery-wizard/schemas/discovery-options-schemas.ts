import { z } from "zod";

export const optionItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  description: z.string().optional(),
});

export type OptionItem = z.infer<typeof optionItemSchema>;

export const subCategoryOptionSchema = optionItemSchema.extend({
  parentCategoryId: z.string(),
});

export type SubCategoryOption = z.infer<typeof subCategoryOptionSchema>;

export const discoveryOptionsResponseSchema = z.object({
  markets: z.array(optionItemSchema),
  categories: z.array(optionItemSchema),
  subCategories: z.array(subCategoryOptionSchema),
  storeNetworks: z.array(optionItemSchema),
  timeFrames: z.array(optionItemSchema),
  businessObjectives: z.array(optionItemSchema),
  brands: z.array(optionItemSchema),
  keywords: z.array(optionItemSchema),
  dataSources: z.array(optionItemSchema),
  searchLocations: z.array(optionItemSchema),
  constraints: z.object({
    allowCustomKeywords: z.boolean(),
    maxFileSizeBytes: z.number().int().positive(),
    maxFiles: z.number().int().positive(),
    allowedExtensions: z.array(z.string()),
  }),
});

export type DiscoveryOptionsResponse = z.infer<typeof discoveryOptionsResponseSchema>;

export const uploadedFileRefSchema = z.object({
  fileId: z.string(),
  fileName: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  contentType: z.string(),
  uploadedAt: z.string(),
});

export type UploadedFileRef = z.infer<typeof uploadedFileRefSchema>;

export const discoveryDraftSchema = z.object({
  discoveryName: z
    .string()
    .trim()
    .min(3, "Enter a discovery name (at least 3 characters).")
    .max(120, "Discovery name must be 120 characters or fewer."),
  markets: z.array(z.string()).min(1, "Select at least one market."),
  categories: z.array(z.string()).min(1, "Select at least one category."),
  subCategories: z.array(z.string()),
  storeNetworks: z.array(z.string()).min(1, "Select at least one store network."),
  timeFrames: z.array(z.string()).min(1, "Select at least one time frame."),
  businessObjectives: z.array(z.string()).min(1, "Select at least one business objective."),
  brands: z.array(z.string()),
  keywords: z.array(z.string()),
  dataSources: z.array(z.string()).min(1, "Select at least one data source."),
  searchLocations: z.array(z.string()).min(1, "Select at least one search location."),
  files: z.array(uploadedFileRefSchema),
});

export type DiscoveryDraft = z.infer<typeof discoveryDraftSchema>;

export const EMPTY_DISCOVERY_DRAFT: DiscoveryDraft = {
  discoveryName: "",
  markets: [],
  categories: [],
  subCategories: [],
  storeNetworks: [],
  timeFrames: [],
  businessObjectives: [],
  brands: [],
  keywords: [],
  dataSources: [],
  searchLocations: [],
  files: [],
};
