import { apiConfig, buildApiUrl } from "./api-config";
import { getCsrfToken } from "./api-client";
import { normalizeHttpError, normalizeNetworkError } from "./api-error";

export interface StreamUploadProgress {
  readonly uploadedBytes: number;
  readonly totalBytes: number;
  readonly percent: number;
  readonly chunkIndex: number;
  readonly totalChunks: number;
  readonly status: "hashing" | "streaming" | "completing" | "completed";
  readonly checksumSha256?: string;
}

export interface StreamUploadInitResponse {
  readonly uploadId: string;
}

export interface StreamUploadOptions<TComplete> {
  file: File;
  initPath: string;
  chunkPath: (uploadId: string, chunkIndex: number) => string;
  completePath: (uploadId: string) => string;
  chunkSizeBytes?: number;
  maxChunkRetries?: number;
  signal?: AbortSignal | undefined;
  onProgress?: ((progress: StreamUploadProgress) => void) | undefined;
  parseComplete: (raw: unknown) => TComplete;
}

const DEFAULT_CHUNK_SIZE_BYTES = 256 * 1024; // 256 KB chunks for responsive progress & resilient retries

async function computeFileSha256(file: File): Promise<string> {
  if (
    typeof crypto === "undefined" ||
    !crypto.subtle ||
    typeof file.arrayBuffer !== "function"
  ) {
    return "unavailable";
  }

  try {
    const buffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return "unavailable";
  }
}

async function readChunkBytes(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === "function") {
    return new Uint8Array(await blob.arrayBuffer());
  }
  return new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(new Uint8Array(reader.result));
      } else {
        reject(new Error("Could not read file chunk."));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error("Could not read file chunk."));
    reader.readAsArrayBuffer(blob);
  });
}

function createAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...extra,
  };
  const csrf = getCsrfToken();
  if (csrf) {
    headers[apiConfig.csrfHeaderName] = csrf;
  }
  return headers;
}

function delayMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/**
 * Advanced chunked streaming uploader:
 * 1. Computes SHA-256 integrity digest before transfer (Web Crypto API)
 * 2. Initializes a resumable upload session (POST init)
 * 3. Streams fixed-size binary chunks sequentially via Content-Range + X-Chunk-Index
 *    with bounded exponential backoff retries per chunk
 * 4. Finalizes upload with checksum verification (POST complete)
 * 5. Supports AbortSignal cancellation at any stage
 */
export async function streamUploadFile<TComplete>(
  options: StreamUploadOptions<TComplete>,
): Promise<{ result: TComplete; checksumSha256: string; totalChunks: number }> {
  const {
    file,
    initPath,
    chunkPath,
    completePath,
    chunkSizeBytes = DEFAULT_CHUNK_SIZE_BYTES,
    maxChunkRetries = 3,
    signal,
    onProgress,
    parseComplete,
  } = options;

  const totalBytes = file.size;
  const totalChunks = Math.max(1, Math.ceil(totalBytes / chunkSizeBytes));

  // Stage 1: Compute SHA-256 checksum
  onProgress?.({
    uploadedBytes: 0,
    totalBytes,
    percent: 0,
    chunkIndex: 0,
    totalChunks,
    status: "hashing",
  });
  const checksumSha256 = await computeFileSha256(file);

  // Stage 2: Init streaming session
  const initInit: RequestInit = {
    method: "POST",
    credentials: "include",
    headers: createAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      fileName: file.name,
      sizeBytes: totalBytes,
      contentType: file.type || "application/octet-stream",
      totalChunks,
      chunkSizeBytes,
      checksumSha256,
    }),
  };
  if (signal) initInit.signal = signal;

  let initResponse: Response;
  try {
    initResponse = await fetch(buildApiUrl(initPath), initInit);
  } catch (error) {
    throw normalizeNetworkError(error, false);
  }
  if (!initResponse.ok) {
    throw await normalizeHttpError(initResponse);
  }
  const initJson = (await initResponse.json()) as StreamUploadInitResponse;
  const { uploadId } = initJson;

  // Stage 3: Stream chunks sequentially with bounded retry & backoff
  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex += 1) {
    const start = chunkIndex * chunkSizeBytes;
    const end = Math.min(totalBytes, start + chunkSizeBytes);
    const slice = file.slice(start, end);
    const chunkBytes = await readChunkBytes(slice);
    const contentRangeEnd = Math.max(start, end - 1);

    let attempt = 0;
    let chunkSucceeded = false;

    while (!chunkSucceeded) {
      try {
        const chunkInit: RequestInit = {
          method: "PUT",
          credentials: "include",
          headers: createAuthHeaders({
            "Content-Type": "application/octet-stream",
            "Content-Range": `bytes ${start}-${contentRangeEnd}/${totalBytes}`,
            "X-Upload-Id": uploadId,
            "X-Chunk-Index": String(chunkIndex),
            "X-Total-Chunks": String(totalChunks),
          }),
          body: chunkBytes.slice().buffer as ArrayBuffer,
        };
        if (signal) chunkInit.signal = signal;

        const chunkResponse = await fetch(buildApiUrl(chunkPath(uploadId, chunkIndex)), chunkInit);
        if (!chunkResponse.ok) {
          const apiErr = await normalizeHttpError(chunkResponse);
          if (!apiErr.isRetryable || attempt >= maxChunkRetries) {
            throw apiErr;
          }
          attempt += 1;
          await delayMs(Math.min(4_000, 300 * Math.pow(2, attempt)));
          continue;
        }
        chunkSucceeded = true;
      } catch (error) {
        const normalized = normalizeNetworkError(error, false);
        if (!normalized.isRetryable || attempt >= maxChunkRetries) {
          throw normalized;
        }
        attempt += 1;
        await delayMs(Math.min(4_000, 300 * Math.pow(2, attempt)));
      }
    }

    const uploadedBytes = end;
    const percent = totalBytes > 0 ? Math.min(99, Math.round((uploadedBytes / totalBytes) * 100)) : 99;
    onProgress?.({
      uploadedBytes,
      totalBytes,
      percent,
      chunkIndex: chunkIndex + 1,
      totalChunks,
      status: "streaming",
      checksumSha256,
    });
  }

  // Stage 4: Finalize upload session
  onProgress?.({
    uploadedBytes: totalBytes,
    totalBytes,
    percent: 99,
    chunkIndex: totalChunks,
    totalChunks,
    status: "completing",
    checksumSha256,
  });

  const completeInit: RequestInit = {
    method: "POST",
    credentials: "include",
    headers: createAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      uploadId,
      fileName: file.name,
      sizeBytes: totalBytes,
      contentType: file.type || "application/octet-stream",
      totalChunks,
      checksumSha256,
    }),
  };
  if (signal) completeInit.signal = signal;

  let completeResponse: Response;
  try {
    completeResponse = await fetch(buildApiUrl(completePath(uploadId)), completeInit);
  } catch (error) {
    throw normalizeNetworkError(error, false);
  }
  if (!completeResponse.ok) {
    throw await normalizeHttpError(completeResponse);
  }

  const rawResult: unknown = await completeResponse.json();
  const parsedResult = parseComplete(rawResult);

  onProgress?.({
    uploadedBytes: totalBytes,
    totalBytes,
    percent: 100,
    chunkIndex: totalChunks,
    totalChunks,
    status: "completed",
    checksumSha256,
  });

  return { result: parsedResult, checksumSha256, totalChunks };
}
