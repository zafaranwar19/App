import { http, HttpResponse, delay } from "msw";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { server } from "../../test/setup-server-export";
import { apiRequest, registerUnauthorizedHandler } from "./api-client";
import { ApiError } from "./api-error";

describe("apiRequest", () => {
  it("aborts and returns TIMEOUT ApiError when exceeding configured timeoutMs", async () => {
    server.use(
      http.get("/api/v1/slow-test", async () => {
        await delay(400);
        return HttpResponse.json({ ok: true });
      }),
    );

    await expect(apiRequest("/slow-test", { timeoutMs: 40 })).rejects.toMatchObject({
      name: "ApiError",
      code: "TIMEOUT",
      status: 408,
      isRetryable: true,
    });
  });

  it("rejects with INVALID_RESPONSE when JSON fails Zod runtime validation", async () => {
    server.use(
      http.get("/api/v1/bad-schema", () => HttpResponse.json({ wrongField: 123 })),
    );

    const schema = z.object({ expected: z.string() });
    await expect(apiRequest("/bad-schema", { schema })).rejects.toMatchObject({
      code: "INVALID_RESPONSE",
    });
  });

  it("invokes registered unauthorized handler on 401 when not skipped", async () => {
    const onUnauthorized = vi.fn();
    registerUnauthorizedHandler(onUnauthorized);

    server.use(
      http.get("/api/v1/protected-test", () =>
        HttpResponse.json({ message: "Expired" }, { status: 401 }),
      ),
    );

    try {
      await apiRequest("/protected-test");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).code).toBe("UNAUTHORIZED");
    } finally {
      registerUnauthorizedHandler(undefined);
    }

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});
