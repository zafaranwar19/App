import { describe, expect, it } from "vitest";
import { pruneInvalidSubCategories, validateUploadFile } from "./discovery-rules";

describe("validateUploadFile", () => {
  const baseOptions = {
    allowedExtensions: [".xlsx", ".json", ".csv"],
    maxFileSizeBytes: 5 * 1024 * 1024,
    currentCount: 0,
    maxFiles: 5,
  };

  it("accepts valid .xlsx, .json, and .csv files within limits", () => {
    expect(
      validateUploadFile(
        {
          name: "pos.xlsx",
          size: 2048,
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
        baseOptions,
      ),
    ).toBeNull();
    expect(
      validateUploadFile({ name: "signals.json", size: 1024, type: "application/json" }, baseOptions),
    ).toBeNull();
    expect(
      validateUploadFile({ name: "stores.csv", size: 512, type: "text/csv" }, baseOptions),
    ).toBeNull();
  });

  it("rejects unsupported extensions, empty files, oversized files, and excess count", () => {
    expect(
      validateUploadFile({ name: "malware.exe", size: 500, type: "application/octet-stream" }, baseOptions),
    ).toMatch(/not supported/i);
    expect(validateUploadFile({ name: "empty.csv", size: 0, type: "text/csv" }, baseOptions)).toMatch(
      /empty/i,
    );
    expect(
      validateUploadFile({ name: "huge.csv", size: 6 * 1024 * 1024, type: "text/csv" }, baseOptions),
    ).toMatch(/exceeds/i);
    expect(
      validateUploadFile(
        { name: "sixth.csv", size: 500, type: "text/csv" },
        { ...baseOptions, currentCount: 5 },
      ),
    ).toMatch(/maximum/i);
  });
});

describe("pruneInvalidSubCategories", () => {
  const subCategories = [
    { id: "SUB-WHOLE", parentCategoryId: "CAT-MILK" },
    { id: "SUB-GREEK", parentCategoryId: "CAT-YOGURT" },
    { id: "SUB-SKYR", parentCategoryId: "CAT-YOGURT" },
  ];

  it("removes sub-categories whose parent category is deselected", () => {
    expect(
      pruneInvalidSubCategories(["SUB-WHOLE", "SUB-GREEK"], ["CAT-MILK"], subCategories),
    ).toEqual(["SUB-WHOLE"]);
  });

  it("returns empty array when all categories are deselected", () => {
    expect(pruneInvalidSubCategories(["SUB-WHOLE", "SUB-GREEK"], [], subCategories)).toEqual([]);
  });
});
