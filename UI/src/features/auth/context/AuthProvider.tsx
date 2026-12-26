import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import {
  registerUnauthorizedHandler,
  setCsrfToken,
} from "../../../infrastructure/api/api-client";
import { isApiError } from "../../../infrastructure/api/api-error";
import { clearAllCachedFilesFromBrowser } from "../../admin/infrastructure/admin-browser-cache";
import { getSessionRequest, loginRequest, logoutRequest } from "../api/auth-api";
import type { LoginCredentials, SessionResponse, UserProfile } from "../schemas/auth-schemas";

export type AuthStatus = "initializing" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  status: AuthStatus;
  user: UserProfile | null;
  expiresAt: string | null;
  sessionExpiredNotice: boolean;
  login: (credentials: LoginCredentials) => Promise<SessionResponse>;
  logout: () => Promise<void>;
  clearSessionExpiredNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthStatus>("initializing");
  const [user, setUser] = useState<UserProfile | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);

  const clearClientSession = useCallback(
    (markExpired: boolean) => {
      setUser(null);
      setExpiresAt(null);
      setCsrfToken(undefined);
      setStatus("unauthenticated");
      if (markExpired) {
        setSessionExpiredNotice(true);
      }
      queryClient.clear();
    },
    [queryClient],
  );

  // Check active server-managed HttpOnly cookie session on initial load
  useEffect(() => {
    const controller = new AbortController();

    async function hydrateSession(): Promise<void> {
      try {
        const session = await getSessionRequest(controller.signal);
        setUser(session.user);
        setExpiresAt(session.expiresAt);
        setCsrfToken(session.csrfToken);
        setStatus("authenticated");
      } catch (error) {
        if (isApiError(error) && error.code === "ABORTED") return;
        setUser(null);
        setExpiresAt(null);
        setCsrfToken(undefined);
        setStatus("unauthenticated");
      }
    }

    void hydrateSession();
    return () => controller.abort();
  }, []);

  // Register global 401 handler so any expired session transitions cleanly to Login
  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearClientSession(true);
    });
    return () => registerUnauthorizedHandler(undefined);
  }, [clearClientSession]);

  // Schedule expiration transition if backend supplies expiresAt
  useEffect(() => {
    if (status !== "authenticated" || !expiresAt) return;
    const expiryMs = new Date(expiresAt).getTime() - Date.now();
    if (Number.isNaN(expiryMs)) return;

    const cappedDelay = Math.min(Math.max(0, expiryMs), 2_147_483_647);
    const timer = window.setTimeout(() => {
      clearClientSession(true);
    }, cappedDelay);
    return () => window.clearTimeout(timer);
  }, [status, expiresAt, clearClientSession]);

  const login = useCallback(async (credentials: LoginCredentials): Promise<SessionResponse> => {
    const session = await loginRequest(credentials);
    setUser(session.user);
    setExpiresAt(session.expiresAt);
    setCsrfToken(session.csrfToken);
    setSessionExpiredNotice(false);
    setStatus("authenticated");
    return session;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutRequest();
    } catch {
      // Clear local state even if backend session was already invalidated
    } finally {
      clearClientSession(false);
      setSessionExpiredNotice(false);
      try {
        sessionStorage.removeItem("dairy-discovery-draft-v1");
        sessionStorage.removeItem("dairy-admin-cache-v1");
        void clearAllCachedFilesFromBrowser();
      } catch {
        // Ignore storage access errors
      }
    }
  }, [clearClientSession]);

  const clearSessionExpiredNotice = useCallback(() => {
    setSessionExpiredNotice(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      expiresAt,
      sessionExpiredNotice,
      login,
      logout,
      clearSessionExpiredNotice,
    }),
    [status, user, expiresAt, sessionExpiredNotice, login, logout, clearSessionExpiredNotice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
