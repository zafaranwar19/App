import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router";
import { LoginPage } from "../../features/auth";
import { Spinner } from "../../shared/ui";
import { AppShell } from "../layout/AppShell";
import { NotFoundPage } from "../pages/NotFoundPage";
import { RequireAuth } from "./route-guards";

// Route-level code splitting for leaner initial JS bundle
const DiscoveriesListPage = lazy(() =>
  import("../../features/discoveries/pages/DiscoveriesListPage").then((m) => ({
    default: m.DiscoveriesListPage,
  })),
);
const NewDiscoveryPage = lazy(() =>
  import("../../features/discovery-wizard/pages/NewDiscoveryPage").then((m) => ({
    default: m.NewDiscoveryPage,
  })),
);
const ReviewDiscoveryPage = lazy(() =>
  import("../../features/discovery-wizard/pages/ReviewDiscoveryPage").then((m) => ({
    default: m.ReviewDiscoveryPage,
  })),
);
const MarketSensingJobPage = lazy(() =>
  import("../../features/market-sensing/pages/MarketSensingJobPage").then((m) => ({
    default: m.MarketSensingJobPage,
  })),
);
const ResultsPage = lazy(() =>
  import("../../features/results/pages/ResultsPage").then((m) => ({
    default: m.ResultsPage,
  })),
);
const AdminPage = lazy(() =>
  import("../../features/admin/pages/AdminPage").then((m) => ({
    default: m.AdminPage,
  })),
);

function RouteFallback() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.75rem",
        padding: "4rem 1rem",
        color: "var(--color-text-muted)",
      }}
      role="status"
    >
      <Spinner size="md" />
      <span>Loading page…</span>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/discoveries" replace />} />
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route
            path="/discoveries"
            element={
              <Suspense fallback={<RouteFallback />}>
                <DiscoveriesListPage />
              </Suspense>
            }
          />
          <Route
            path="/discoveries/new"
            element={
              <Suspense fallback={<RouteFallback />}>
                <NewDiscoveryPage />
              </Suspense>
            }
          />
          <Route
            path="/discoveries/new/review"
            element={
              <Suspense fallback={<RouteFallback />}>
                <ReviewDiscoveryPage />
              </Suspense>
            }
          />
          <Route
            path="/discoveries/jobs/:jobId"
            element={
              <Suspense fallback={<RouteFallback />}>
                <MarketSensingJobPage />
              </Suspense>
            }
          />
          <Route
            path="/discoveries/:discoveryId/results"
            element={
              <Suspense fallback={<RouteFallback />}>
                <ResultsPage />
              </Suspense>
            }
          />
          <Route
            path="/admin"
            element={
              <Suspense fallback={<RouteFallback />}>
                <AdminPage />
              </Suspense>
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
