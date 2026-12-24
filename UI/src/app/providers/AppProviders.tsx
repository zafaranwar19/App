import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { PropsWithChildren } from "react";
import { AdminCacheProvider } from "../../features/admin";
import { AuthProvider } from "../../features/auth";
import { DiscoveryDraftProvider } from "../../features/discovery-wizard";
import { isApiError } from "../../infrastructure/api/api-error";
import { ErrorBoundary, ToastProvider } from "../../shared/ui";

// eslint-disable-next-line react-refresh/only-export-components
export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => {
          if (isApiError(error) && !error.isRetryable) return false;
          return failureCount < 2;
        },
        retryDelay: (attempt) => Math.min(10_000, 1_000 * Math.pow(2, attempt)),
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

const defaultQueryClient = createAppQueryClient();

export function AppProviders({
  children,
  queryClient = defaultQueryClient,
}: PropsWithChildren<{ queryClient?: QueryClient }>) {
  return (
    <ErrorBoundary fallbackTitle="Application error">
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <DiscoveryDraftProvider>
              <AdminCacheProvider>{children}</AdminCacheProvider>
            </DiscoveryDraftProvider>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
