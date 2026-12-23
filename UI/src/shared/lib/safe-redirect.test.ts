import { describe, expect, it } from "vitest";
import { getSafeRedirectPath } from "./safe-redirect";

describe("getSafeRedirectPath", () => {
  it("allows valid relative in-app paths", () => {
    expect(getSafeRedirectPath("/discoveries/new")).toBe("/discoveries/new");
    expect(getSafeRedirectPath("/discoveries/DISC-1001/results?tab=signals")).toBe(
      "/discoveries/DISC-1001/results?tab=signals",
    );
  });

  it("blocks external, protocol-relative, backslash, and login redirect targets", () => {
    expect(getSafeRedirectPath("https://evil.example")).toBe("/discoveries");
    expect(getSafeRedirectPath("//evil.example/path")).toBe("/discoveries");
    expect(getSafeRedirectPath("/\\evil.example")).toBe("/discoveries");
    expect(getSafeRedirectPath("/login")).toBe("/discoveries");
    expect(getSafeRedirectPath(null)).toBe("/discoveries");
    expect(getSafeRedirectPath("")).toBe("/discoveries");
  });
});
