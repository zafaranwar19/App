import {
  Activity,
  ArrowUpDown,
  BarChart2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { getUserErrorMessage, isApiError } from "../../../infrastructure/api/api-error";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { formatDate } from "../../../shared/lib/format";
import { Button, Card, EmptyState, ErrorAlert, Spinner } from "../../../shared/ui";
import { DiscoveryStatusBadge } from "../components/DiscoveryStatusBadge";
import { useDiscoveries } from "../hooks/useDiscoveries";
import type { DiscoveryStatus } from "../schemas/discovery-schemas";
import styles from "./DiscoveriesListPage.module.css";

const PAGE_SIZE = 10;

type SortBy = "updatedAt" | "createdAt" | "name" | "status";

export function DiscoveriesListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get("search") ?? "";
  const urlStatus = (searchParams.get("status") ?? "") as DiscoveryStatus | "";
  const urlMarket = searchParams.get("market") ?? "";
  const urlSortBy = (searchParams.get("sortBy") ?? "updatedAt") as SortBy;
  const urlSortDir = (searchParams.get("sortDir") ?? "desc") as "asc" | "desc";
  const urlPage = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebounce(searchInput, 250);

  useEffect(() => {
    if (debouncedSearch !== urlSearch) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (debouncedSearch.trim()) {
            next.set("search", debouncedSearch.trim());
          } else {
            next.delete("search");
          }
          next.set("page", "1");
          return next;
        },
        { replace: true },
      );
    }
  }, [debouncedSearch, urlSearch, setSearchParams]);

  const query = useDiscoveries({
    page: urlPage,
    pageSize: PAGE_SIZE,
    search: urlSearch,
    status: urlStatus,
    market: urlMarket,
    sortBy: urlSortBy,
    sortDir: urlSortDir,
  });

  const updateParam = (key: string, value: string): void => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) {
        next.set(key, value);
      } else {
        next.delete(key);
      }
      if (key !== "page") {
        next.set("page", "1");
      }
      return next;
    });
  };

  const toggleSort = (column: SortBy): void => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      const nextDir = urlSortBy === column && urlSortDir === "asc" ? "desc" : "asc";
      next.set("sortBy", column);
      next.set("sortDir", nextDir);
      next.set("page", "1");
      return next;
    });
  };

  const items = query.data?.items ?? [];
  const completedCount = items.filter((item) => item.status === "COMPLETED").length;
  const activeCount = items.filter(
    (item) => item.status === "QUEUED" || item.status === "ACCEPTED" || item.status === "RUNNING",
  ).length;
  const failedCount = items.filter((item) => item.status === "FAILED").length;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headingGroup}>
          <h1 className={styles.title}>Market Discoveries</h1>
          <p className={styles.subtitle}>
            Review historical market-sensing runs, monitor active jobs, or launch a new discovery.
          </p>
        </div>

        <Button
          variant="primary"
          size="lg"
          className={styles.newBtn}
          onClick={() => navigate("/discoveries/new")}
          aria-label="Create new market discovery"
          leftIcon={<Plus size={20} strokeWidth={2.5} aria-hidden="true" />}
        >
          New Discovery
        </Button>
      </div>

      {query.isSuccess && (
        <div className={styles.statsRow} aria-label="Discovery summary metrics">
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Matching Discoveries</span>
            <span className={`${styles.statValue} tabular-nums`}>{query.data.totalItems}</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Completed (This Page)</span>
            <span className={`${styles.statValue} tabular-nums`}>{completedCount}</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Active Jobs</span>
            <span className={`${styles.statValue} tabular-nums`}>{activeCount}</span>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Needs Attention</span>
            <span className={`${styles.statValue} tabular-nums`}>{failedCount}</span>
          </div>
        </div>
      )}

      <Card>
        <div className={styles.controls} role="search" aria-label="Filter discoveries">
          <div className={styles.searchWrap}>
            <Search size={16} className={styles.searchIcon} aria-hidden="true" />
            <label htmlFor="discovery-search" className="sr-only">
              Search discoveries
            </label>
            <input
              id="discovery-search"
              type="search"
              className={styles.searchInput}
              placeholder="Search by ID, name, creator, or market…"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>

          <div className={styles.filterGroup}>
            <label htmlFor="status-filter" className={styles.filterLabel}>
              Status
            </label>
            <select
              id="status-filter"
              className={styles.select}
              value={urlStatus}
              onChange={(event) => updateParam("status", event.target.value)}
            >
              <option value="">All statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="RUNNING">Running</option>
              <option value="QUEUED">Queued</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="FAILED">Failed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>

          <div className={styles.filterGroup}>
            <label htmlFor="market-filter" className={styles.filterLabel}>
              Market
            </label>
            <input
              id="market-filter"
              type="text"
              className={styles.select}
              placeholder="All markets"
              value={urlMarket}
              onChange={(event) => updateParam("market", event.target.value)}
            />
          </div>
        </div>

        {query.isPending && (
          <div className={styles.loadingWrap} role="status">
            <Spinner size="md" />
            <span>Loading market discoveries…</span>
          </div>
        )}

        {query.isError && (
          <div className={styles.errorWrap}>
            <ErrorAlert
              title="Could not load discoveries"
              message={getUserErrorMessage(query.error)}
              requestId={isApiError(query.error) ? query.error.requestId : undefined}
              action={
                <Button variant="secondary" size="sm" onClick={() => void query.refetch()}>
                  Retry
                </Button>
              }
            />
          </div>
        )}

        {query.isSuccess && items.length === 0 && (
          <EmptyState
            icon={<Sparkles size={24} />}
            title="No discoveries found"
            description={
              urlSearch || urlStatus || urlMarket
                ? "Try adjusting your search or filter criteria to see more discoveries."
                : "Create your first market discovery to start sensing dairy retail trends and stock actions."
            }
            action={
              urlSearch || urlStatus || urlMarket ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearchInput("");
                    setSearchParams({});
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Button
                  onClick={() => navigate("/discoveries/new")}
                  leftIcon={<Plus size={16} aria-hidden="true" />}
                >
                  Create New Discovery
                </Button>
              )
            }
          />
        )}

        {query.isSuccess && items.length > 0 && (
          <>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <caption className="sr-only">Saved market discoveries</caption>
                <thead>
                  <tr>
                    <th scope="col">
                      <button
                        type="button"
                        className={styles.sortBtn}
                        onClick={() => toggleSort("name")}
                      >
                        Discovery
                        <ArrowUpDown size={13} aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col">Market</th>
                    <th scope="col">Business Objective</th>
                    <th scope="col">Created By</th>
                    <th scope="col">
                      <button
                        type="button"
                        className={styles.sortBtn}
                        onClick={() => toggleSort("createdAt")}
                      >
                        Created
                        <ArrowUpDown size={13} aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col">
                      <button
                        type="button"
                        className={styles.sortBtn}
                        onClick={() => toggleSort("updatedAt")}
                      >
                        Last Updated
                        <ArrowUpDown size={13} aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col">
                      <button
                        type="button"
                        className={styles.sortBtn}
                        onClick={() => toggleSort("status")}
                      >
                        Status
                        <ArrowUpDown size={13} aria-hidden="true" />
                      </button>
                    </th>
                    <th scope="col" className={styles.actionsCell}>
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.discoveryId}>
                      <td>
                        <span className={styles.discoveryName}>{item.name}</span>
                        <span className={styles.discoveryId}>{item.discoveryId}</span>
                      </td>
                      <td>
                        <div className={styles.chipList}>
                          {item.markets.map((market) => (
                            <span key={market} className={styles.chip}>
                              {market}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div className={styles.chipList}>
                          {item.businessObjectives.map((objective) => (
                            <span key={objective} className={styles.chip}>
                              {objective}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>{item.createdBy}</td>
                      <td className="tabular-nums">{formatDate(item.createdAt)}</td>
                      <td className="tabular-nums">{formatDate(item.updatedAt)}</td>
                      <td>
                        <DiscoveryStatusBadge status={item.status} />
                      </td>
                      <td className={styles.actionsCell}>
                        {item.status === "COMPLETED" ? (
                          <Link
                            to={`/discoveries/${encodeURIComponent(item.discoveryId)}/results`}
                            className={styles.actionLink}
                          >
                            <BarChart2 size={14} aria-hidden="true" />
                            <span>Results</span>
                          </Link>
                        ) : item.latestJobId ? (
                          <Link
                            to={`/discoveries/jobs/${encodeURIComponent(item.latestJobId)}`}
                            className={styles.actionLink}
                          >
                            <Activity size={14} aria-hidden="true" />
                            <span>Track job</span>
                          </Link>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={styles.pagination}>
              <span className={styles.pageInfo}>
                Page {query.data.page} of {query.data.totalPages} ({query.data.totalItems} total)
              </span>
              <div className={styles.pageBtns}>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={query.data.page <= 1}
                  onClick={() => updateParam("page", String(query.data.page - 1))}
                  leftIcon={<ChevronLeft size={15} aria-hidden="true" />}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={query.data.page >= query.data.totalPages}
                  onClick={() => updateParam("page", String(query.data.page + 1))}
                  rightIcon={<ChevronRight size={15} aria-hidden="true" />}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
