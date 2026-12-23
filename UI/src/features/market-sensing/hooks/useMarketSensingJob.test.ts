import { describe, expect, it } from "vitest";
import { isTerminalJobStatus } from "../schemas/market-sensing-schemas";
import { computeBackoffDelayMs } from "./useMarketSensingJob";

describe("market sensing job helpers", () => {
  it("correctly classifies terminal vs active statuses", () => {
    expect(isTerminalJobStatus("COMPLETED")).toBe(true);
    expect(isTerminalJobStatus("FAILED")).toBe(true);
    expect(isTerminalJobStatus("CANCELLED")).toBe(true);
    expect(isTerminalJobStatus("QUEUED")).toBe(false);
    expect(isTerminalJobStatus("ACCEPTED")).toBe(false);
    expect(isTerminalJobStatus("RUNNING")).toBe(false);
  });

  it("bounds exponential backoff delays", () => {
    expect(computeBackoffDelayMs(0, 1000, 10000)).toBeGreaterThanOrEqual(1000);
    expect(computeBackoffDelayMs(0, 1000, 10000)).toBeLessThan(1500);
    expect(computeBackoffDelayMs(10, 1000, 10000)).toBeLessThanOrEqual(10000);
  });
});
