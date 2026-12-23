import type { OptionItem } from "../schemas/discovery-options-schemas";

/**
 * Canonical time-frame options required by the product specification.
 * Used as domain fallback if the backend omits timeFrames from /discovery-options.
 */
export const CANONICAL_TIME_FRAMES: readonly OptionItem[] = [
  { id: "LAST_30_DAYS", label: "Last 30 Days", description: "Short-term demand pulse" },
  { id: "LAST_26_WEEKS", label: "Last 26 Weeks", description: "Semi-annual seasonal trend" },
  { id: "LAST_52_WEEKS", label: "Last 52 Weeks", description: "Full annual baseline" },
];

export const ALLOWED_UPLOAD_EXTENSIONS = [".xlsx", ".json", ".csv"] as const;

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "application/json",
  "text/json",
  "text/csv",
  "application/csv",
  "text/plain",
  "", // Browsers occasionally omit MIME for .xlsx/.csv on drag-and-drop; extension + server validation still apply
]);

export function validateUploadFile(
  file: Pick<File, "name" | "size" | "type">,
  options: {
    allowedExtensions: readonly string[];
    maxFileSizeBytes: number;
    currentCount: number;
    maxFiles: number;
  },
): string | null {
  if (options.currentCount >= options.maxFiles) {
    return `Maximum of ${options.maxFiles} files can be attached to a discovery.`;
  }

  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = options.allowedExtensions.some((ext) => lowerName.endsWith(ext.toLowerCase()));
  if (!hasAllowedExt) {
    return `"${file.name}" is not supported. Allowed formats: ${options.allowedExtensions.join(", ")}.`;
  }

  if (file.type && !ALLOWED_UPLOAD_MIME_TYPES.has(file.type.toLowerCase())) {
    return `"${file.name}" has an unsupported file type (${file.type}).`;
  }

  if (file.size <= 0) {
    return `"${file.name}" is empty and cannot be uploaded.`;
  }

  if (file.size > options.maxFileSizeBytes) {
    const maxMb = (options.maxFileSizeBytes / (1024 * 1024)).toFixed(0);
    return `"${file.name}" exceeds the ${maxMb} MB file size limit.`;
  }

  return null;
}

/**
 * Pure helper enforcing the Category -> Sub-Category dependency invariant.
 * Returns only sub-category IDs whose parentCategoryId is currently selected.
 */
export function pruneInvalidSubCategories(
  selectedSubCategoryIds: readonly string[],
  selectedCategoryIds: readonly string[],
  allSubCategories: readonly { id: string; parentCategoryId: string }[],
): string[] {
  const categorySet = new Set(selectedCategoryIds);
  const validSubIds = new Set(
    allSubCategories
      .filter((sub) => categorySet.has(sub.parentCategoryId))
      .map((sub) => sub.id),
  );
  return selectedSubCategoryIds.filter((id) => validSubIds.has(id));
}
