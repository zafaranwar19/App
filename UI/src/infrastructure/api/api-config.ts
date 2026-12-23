import { env } from "../../app/config/env";

export const apiConfig = {
  baseUrl: env.apiBaseUrl,
  defaultTimeoutMs: env.apiTimeoutMs,
  csrfHeaderName: "X-CSRF-Token",
  requestIdHeaderName: "x-request-id",
  csrfCookieName: "XSRF-TOKEN",
} as const;

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${apiConfig.baseUrl}${normalizedPath}`;
}
