import type { z } from "zod";
import { logger } from "../telemetry/logger";
import { apiConfig, buildApiUrl } from "./api-config";
import {
  ApiError,
  createInvalidResponseError,
  normalizeHttpError,
  normalizeNetworkError,
} from "./api-error";

type UnauthorizedHandler = () => void;

let inMemoryCsrfToken: string | undefined;
let unauthorizedHandler: UnauthorizedHandler | undefined;

export function setCsrfToken(token: string | undefined): void {
  inMemoryCsrfToken = token;
}

export function getCsrfToken(): string | undefined {
  if (inMemoryCsrfToken) return inMemoryCsrfToken;
  if (typeof document === "undefined") return undefined;

  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${apiConfig.csrfCookieName}=`));

  if (!match) return undefined;
  return decodeURIComponent(match.slice(apiConfig.csrfCookieName.length + 1));
}

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | undefined): void {
  unauthorizedHandler = handler;
}

export interface ApiRequestOptions<TSchema extends z.ZodTypeAny | undefined = undefined> {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal | undefined;
  timeoutMs?: number;
  schema?: TSchema;
  /** Skip triggering the global session-expiry redirect (used by /auth/login & /auth/session). */
  skipAuthRedirect?: boolean;
}

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Centralized fetch wrapper with:
 * - Configurable HTTP timeout (does NOT cancel server-side async jobs)
 * - External AbortSignal composition
 * - HttpOnly session cookie credentials
 * - CSRF header forwarding on mutations
 * - Normalized safe ApiError responses
 * - Optional Zod runtime response validation
 */
export async function apiRequest<T = void>(
  path: string,
  options: ApiRequestOptions<z.ZodType<T> | undefined> = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    headers = {},
    signal: externalSignal,
    timeoutMs = apiConfig.defaultTimeoutMs,
    schema,
    skipAuthRedirect = false,
  } = options;

  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = (): void => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      window.clearTimeout(timeoutId);
      throw normalizeNetworkError(new DOMException("Aborted", "AbortError"), false);
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const requestHeaders: Record<string, string> = {
    Accept: "application/json",
    ...headers,
  };

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders["Content-Type"] = "application/json";
  }

  if (MUTATION_METHODS.has(method)) {
    const csrfToken = getCsrfToken();
    if (csrfToken) {
      requestHeaders[apiConfig.csrfHeaderName] = csrfToken;
    }
  }

  const fetchInit: RequestInit = {
    method,
    credentials: "include",
    headers: requestHeaders,
    signal: controller.signal,
  };
  if (body !== undefined) {
    fetchInit.body = body instanceof FormData ? body : JSON.stringify(body);
  }

  try {
    const response = await fetch(buildApiUrl(path), fetchInit);

    if (!response.ok) {
      const normalized = await normalizeHttpError(response);
      if (normalized.code === "UNAUTHORIZED" && !skipAuthRedirect && unauthorizedHandler) {
        unauthorizedHandler();
      }
      logger.warn("API request returned error status", {
        method,
        path,
        status: response.status,
        code: normalized.code,
        requestId: normalized.requestId,
      });
      throw normalized;
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const requestId = response.headers.get(apiConfig.requestIdHeaderName) ?? undefined;
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw createInvalidResponseError(requestId);
    }

    if (schema) {
      const parsed = schema.safeParse(payload);
      if (!parsed.success) {
        logger.error("API response failed runtime schema validation", {
          method,
          path,
          requestId,
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        });
        throw createInvalidResponseError(requestId);
      }
      return parsed.data;
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    const normalized = normalizeNetworkError(error, timedOut);
    if (normalized.code !== "ABORTED") {
      logger.warn("API network failure", {
        method,
        path,
        code: normalized.code,
        timedOut,
      });
    }
    throw normalized;
  } finally {
    window.clearTimeout(timeoutId);
    externalSignal?.removeEventListener("abort", onExternalAbort);
  }
}

export interface UploadRequestOptions<T> {
  file: File;
  fieldName?: string;
  schema: z.ZodType<T>;
  onProgress?: ((percent: number) => void) | undefined;
  signal?: AbortSignal | undefined;
  timeoutMs?: number;
}

/**
 * Multipart file upload with real progress events using XMLHttpRequest.
 * Falls back cleanly on abort/timeout/network errors and validates response with Zod.
 */
export function apiUploadFile<T>(path: string, options: UploadRequestOptions<T>): Promise<T> {
  const {
    file,
    fieldName = "file",
    schema,
    onProgress,
    signal,
    timeoutMs = apiConfig.defaultTimeoutMs,
  } = options;

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", buildApiUrl(path), true);
    xhr.withCredentials = true;
    xhr.timeout = timeoutMs;
    xhr.setRequestHeader("Accept", "application/json");

    const csrfToken = getCsrfToken();
    if (csrfToken) {
      xhr.setRequestHeader(apiConfig.csrfHeaderName, csrfToken);
    }

    const cleanup = (): void => {
      signal?.removeEventListener("abort", handleAbort);
    };

    const handleAbort = (): void => {
      xhr.abort();
    };

    if (signal) {
      if (signal.aborted) {
        reject(normalizeNetworkError(new DOMException("Aborted", "AbortError"), false));
        return;
      }
      signal.addEventListener("abort", handleAbort, { once: true });
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress(percent);
      }
    };

    xhr.onload = async () => {
      cleanup();
      const requestId = xhr.getResponseHeader(apiConfig.requestIdHeaderName) ?? undefined;
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const json: unknown = JSON.parse(xhr.responseText);
          const parsed = schema.safeParse(json);
          if (!parsed.success) {
            reject(createInvalidResponseError(requestId));
            return;
          }
          onProgress?.(100);
          resolve(parsed.data);
        } catch {
          reject(createInvalidResponseError(requestId));
        }
        return;
      }

      const syntheticInit: ResponseInit = requestId
        ? { status: xhr.status, headers: { "x-request-id": requestId } }
        : { status: xhr.status };
      const syntheticResponse = new Response(xhr.responseText || null, syntheticInit);
      const apiError = await normalizeHttpError(syntheticResponse);
      if (apiError.code === "UNAUTHORIZED" && unauthorizedHandler) {
        unauthorizedHandler();
      }
      reject(apiError);
    };

    xhr.onerror = () => {
      cleanup();
      reject(normalizeNetworkError(new TypeError("Network error"), false));
    };

    xhr.ontimeout = () => {
      cleanup();
      reject(normalizeNetworkError(new Error("Timeout"), true));
    };

    xhr.onabort = () => {
      cleanup();
      reject(normalizeNetworkError(new DOMException("Aborted", "AbortError"), false));
    };

    const formData = new FormData();
    formData.append(fieldName, file, file.name);
    xhr.send(formData);
  });
}
