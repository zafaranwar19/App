import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "../../test/setup-server-export";
import { streamUploadFile, type StreamUploadProgress } from "./stream-upload";

describe("streamUploadFile", () => {
  it("streams a file in multiple chunks with Content-Range headers and completes cleanly", async () => {
    const receivedChunks: { index: string | null; range: string | null }[] = [];
    const progressEvents: StreamUploadProgress[] = [];

    server.use(
      http.post("/api/v1/test-stream/init", () =>
        HttpResponse.json({ uploadId: "UPL-1" }, { status: 201 }),
      ),
      http.put("/api/v1/test-stream/UPL-1/chunks/:chunkIndex", ({ request }) => {
        receivedChunks.push({
          index: request.headers.get("x-chunk-index"),
          range: request.headers.get("content-range"),
        });
        return HttpResponse.json({ received: true });
      }),
      http.post("/api/v1/test-stream/UPL-1/complete", () =>
        HttpResponse.json({ ok: true, id: "FINAL-1" }, { status: 201 }),
      ),
    );

    const payload = "A".repeat(1200);
    const file = new File([payload], "stores.csv", { type: "text/csv" });

    const { result, totalChunks } = await streamUploadFile<{ ok: boolean; id: string }>({
      file,
      initPath: "/test-stream/init",
      chunkPath: (id, idx) => `/test-stream/${id}/chunks/${idx}`,
      completePath: (id) => `/test-stream/${id}/complete`,
      chunkSizeBytes: 500,
      onProgress: (p) => progressEvents.push(p),
      parseComplete: (raw) => raw as { ok: boolean; id: string },
    });

    expect(result).toEqual({ ok: true, id: "FINAL-1" });
    expect(totalChunks).toBe(3);
    expect(receivedChunks).toEqual([
      { index: "0", range: "bytes 0-499/1200" },
      { index: "1", range: "bytes 500-999/1200" },
      { index: "2", range: "bytes 1000-1199/1200" },
    ]);
    expect(progressEvents.some((e) => e.status === "hashing")).toBe(true);
    expect(progressEvents.some((e) => e.status === "completed" && e.percent === 100)).toBe(true);
  });
});
