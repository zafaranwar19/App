import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../../features/auth";
import { Spinner } from "../../shared/ui";

export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "initializing") {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.75rem",
        }}
      >
        <Spinner size="lg" label="Verifying session" />
        <p style={{ color: "var(--color-text-muted)" }}>Verifying your session…</p>
      </div>
    );
  }

  if (status === "unauthenticated") {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?returnTo=${encodeURIComponent(returnTo)}`} replace />;
  }

  return <Outlet />;
}
