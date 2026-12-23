import { z } from "zod";

export type ApiErrorCode =
  | "NETWORK_ERROR"
  | "TIMEOUT"
  | "ABORTED"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "UNSUPPORTED_MEDIA_TYPE"
  | "RATE_LIMITED"
  | "INVALID_RESPONSE"
  | "SERVER_ERROR"
  | "UNKNOWN";

export interface FieldErrorDetail {
  readonly field: string;
  readonly message: string;
}

const errorPayloadSchema = z.object({
  code: z.string().optional(),
  message: z.string().optional(),
  requestId: z.string().optional(),
  details: z
    .array(
      z.object({
        field: z.string(),
        message: z.string(),
      }),
    )
    .optional(),
});

export class ApiError extends Error {
  public readonly code: ApiErrorCode;
  public readonly status: number;
  public readonly userMessage: string;
  public readonly requestId: string | undefined;
  public readonly details: readonly FieldErrorDetail[];
  public readonly isRetryable: boolean;

  constructor(params: {
    code: ApiErrorCode;
    status: number;
    userMessage: string;
    message?: string;
    requestId?: string | undefined;
    details?: readonly FieldErrorDetail[];
    isRetryable?: boolean;
  }) {
    super(params.message ?? params.userMessage);
    this.name = "ApiError";
    this.code = params.code;
    this.status = params.status;
    this.userMessage = params.userMessage;
    this.requestId = params.requestId;
    this.details = params.details ?? [];
    this.isRetryable = params.isRetryable ?? false;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getUserErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (isApiError(error)) {
    return error.userMessage;
  }
  return fallback;
}

function mapStatusToCode(status: number): ApiErrorCode {
  if (status === 400 || status === 422) return "VALIDATION_ERROR";
  if (status === 401) return "UNAUTHORIZED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 408) return "TIMEOUT";
  if (status === 409) return "CONFLICT";
  if (status === 413) return "PAYLOAD_TOO_LARGE";
  if (status === 415) return "UNSUPPORTED_MEDIA_TYPE";
  if (status === 429) return "RATE_LIMITED";
  if (status >= 500) return "SERVER_ERROR";
  return "UNKNOWN";
}

function defaultMessageForCode(code: ApiErrorCode): string {
  switch (code) {
    case "NETWORK_ERROR":
      return "Unable to reach the server. Please check your connection and try again.";
    case "TIMEOUT":
      return "The request timed out before receiving a response. Any submitted market-sensing job will continue running on the server.";
    case "ABORTED":
      return "The request was cancelled.";
    case "VALIDATION_ERROR":
      return "Please review the highlighted fields and try again.";
    case "UNAUTHORIZED":
      return "Your session has expired or your credentials are invalid. Please sign in again.";
    case "FORBIDDEN":
      return "You do not have permission to perform this action.";
    case "NOT_FOUND":
      return "The requested resource could not be found.";
    case "CONFLICT":
      return "This request conflicts with the current state. Please refresh and try again.";
    case "PAYLOAD_TOO_LARGE":
      return "The uploaded file exceeds the maximum allowed size.";
    case "UNSUPPORTED_MEDIA_TYPE":
      return "This file format is not supported. Allowed formats are .xlsx, .json, and .csv.";
    case "RATE_LIMITED":
      return "Too many requests were sent. Please wait a moment and try again.";
    case "INVALID_RESPONSE":
      return "The server returned an unexpected response format. Please contact support.";
    case "SERVER_ERROR":
      return "A server error occurred while processing your request. Please try again.";
    default:
      return "An unexpected error occurred. Please try again.";
  }
}

export async function normalizeHttpError(response: Response): Promise<ApiError> {
  const code = mapStatusToCode(response.status);
  const headerRequestId = response.headers.get("x-request-id") ?? undefined;
  let userMessage = defaultMessageForCode(code);
  let requestId = headerRequestId;
  let details: FieldErrorDetail[] = [];

  try {
    const raw: unknown = await response.json();
    const parsed = errorPayloadSchema.safeParse(raw);
    if (parsed.success) {
      if (parsed.data.message && response.status < 500) {
        userMessage = parsed.data.message;
      }
      if (parsed.data.requestId) {
        requestId = parsed.data.requestId;
      }
      if (parsed.data.details) {
        details = parsed.data.details;
      }
    }
  } catch {
    // Non-JSON error response; fall back to safe default message.
  }

  return new ApiError({
    code,
    status: response.status,
    userMessage,
    requestId,
    details,
    isRetryable: code === "RATE_LIMITED" || code === "TIMEOUT" || response.status === 502 || response.status === 503 || response.status === 504,
  });
}

export function normalizeNetworkError(error: unknown, timedOut: boolean): ApiError {
  if (isApiError(error)) return error;

  if (timedOut) {
    return new ApiError({
      code: "TIMEOUT",
      status: 408,
      userMessage: defaultMessageForCode("TIMEOUT"),
      isRetryable: true,
    });
  }

  if (error instanceof DOMException && error.name === "AbortError") {
    return new ApiError({
      code: "ABORTED",
      status: 0,
      userMessage: defaultMessageForCode("ABORTED"),
      isRetryable: false,
    });
  }

  return new ApiError({
    code: "NETWORK_ERROR",
    status: 0,
    userMessage: defaultMessageForCode("NETWORK_ERROR"),
    isRetryable: true,
  });
}

export function createInvalidResponseError(requestId?: string): ApiError {
  return new ApiError({
    code: "INVALID_RESPONSE",
    status: 502,
    userMessage: defaultMessageForCode("INVALID_RESPONSE"),
    requestId,
    isRetryable: false,
  });
}
