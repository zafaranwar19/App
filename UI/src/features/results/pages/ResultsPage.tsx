import {
  ArrowLeft,
  Boxes,
  GitBranch,
  LayoutGrid,
  Radio,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { Suspense, lazy, useRef, type KeyboardEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "../../../shared/lib/cn";
import { Button, Card, ErrorBoundary, Spinner } from "../../../shared/ui";
import { WorkflowStepper } from "../../discovery-wizard";
import { resultsKeys } from "../hooks/useResults";
import type { ResultsTabKey } from "../schemas/results-schemas";
import styles from "./ResultsPage.module.css";

const TrendsTab = lazy(() => import("../components/TrendsTab"));
const SignalsTab = lazy(() => import("../components/SignalsTab"));
const RootCauseTab = lazy(() => import("../components/RootCauseTab"));
const StockActionTab = lazy(() => import("../components/StockActionTab"));
const AssortmentPlanTab = lazy(() => import("../components/AssortmentPlanTab"));

const TABS: readonly { key: ResultsTabKey; label: string; icon: typeof TrendingUp }[] = [
  { key: "trends", label: "Trends", icon: TrendingUp },
  { key: "signals", label: "Signals", icon: Radio },
  { key: "root-cause", label: "Root Cause", icon: GitBranch },
  { key: "stock-action", label: "Stock Action", icon: Boxes },
  { key: "assortment-plan", label: "Assortment Plan", icon: LayoutGrid },
];

function isValidTab(value: string | null): value is ResultsTabKey {
  return TABS.some((tab) => tab.key === value);
}

export function ResultsPage() {
  const { discoveryId = "" } = useParams<{ discoveryId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const rawTab = searchParams.get("tab");
  const activeTab: ResultsTabKey = isValidTab(rawTab) ? rawTab : "trends";

  const selectTab = (key: ResultsTabKey): void => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", key);
        return next;
      },
      { replace: true },
    );
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    let nextIndex: number;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = TABS.length - 1;
    else return;

    event.preventDefault();
    const target = TABS[nextIndex];
    if (target) {
      selectTab(target.key);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const handleRefreshActive = (): void => {
    void queryClient.invalidateQueries({
      queryKey: resultsKeys.section(discoveryId, activeTab),
    });
  };

  return (
    <div className={styles.page}>
      <WorkflowStepper current="results" />

      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <Link to="/discoveries" className={styles.backLink}>
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to Discoveries</span>
          </Link>
          <h1 className={styles.title}>Market Sensing Results</h1>
          <span className={styles.subtitle}>Discovery ID: {discoveryId}</span>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleRefreshActive}
          leftIcon={<RefreshCw size={15} aria-hidden="true" />}
        >
          Refresh tab
        </Button>
      </div>

      <div className={styles.tabBar} role="tablist" aria-label="Market sensing result views">
        {TABS.map((tab, index) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`tab-${tab.key}`}
              role="tab"
              type="button"
              aria-selected={isSelected}
              aria-controls={`panel-${tab.key}`}
              tabIndex={isSelected ? 0 : -1}
              className={cn(styles.tabBtn, isSelected && styles.tabBtnActive)}
              onClick={() => selectTab(tab.key)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div
        id={`panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        tabIndex={0}
      >
        <ErrorBoundary fallbackTitle="Could not render this results section">
          <Suspense
            fallback={
              <Card>
                <div className={styles.loadingPanel} role="status">
                  <Spinner size="md" />
                  <span>Loading section…</span>
                </div>
              </Card>
            }
          >
            {activeTab === "trends" && <TrendsTab discoveryId={discoveryId} />}
            {activeTab === "signals" && <SignalsTab discoveryId={discoveryId} />}
            {activeTab === "root-cause" && <RootCauseTab discoveryId={discoveryId} />}
            {activeTab === "stock-action" && <StockActionTab discoveryId={discoveryId} />}
            {activeTab === "assortment-plan" && <AssortmentPlanTab discoveryId={discoveryId} />}
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}
