import { apiRequest } from "../../../infrastructure/api/api-client";
import {
  sessionResponseSchema,
  type LoginCredentials,
  type SessionResponse,
} from "../schemas/auth-schemas";

export function loginRequest(
  credentials: LoginCredentials,
  signal?: AbortSignal,
): Promise<SessionResponse> {
  return apiRequest<SessionResponse>("/auth/login", {
    method: "POST",
    body: credentials,
    schema: sessionResponseSchema,
    signal,
    skipAuthRedirect: true,
  });
}

export function getSessionRequest(signal?: AbortSignal): Promise<SessionResponse> {
  return apiRequest<SessionResponse>("/auth/session", {
    method: "GET",
    schema: sessionResponseSchema,
    signal,
    skipAuthRedirect: true,
  });
}

export function logoutRequest(): Promise<void> {
  return apiRequest<void>("/auth/logout", {
    method: "POST",
    skipAuthRedirect: true,
  });
}

export function forgotPasswordRequest(username: string): Promise<void> {
  return apiRequest<void>("/auth/forgot-password", {
    method: "POST",
    body: { username },
    skipAuthRedirect: true,
  });
}
