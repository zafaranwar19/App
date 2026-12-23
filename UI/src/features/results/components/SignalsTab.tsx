import { Radio } from "lucide-react";
import { useMemo, useState } from "react";
import { getUserErrorMessage, isApiError } from "../../../infrastructure/api/api-error";
import { cn } from "../../../shared/lib/cn";
import { Badge, Button, Card, CardBody, EmptyState, ErrorAlert, Spinner } from "../../../shared/ui";
import { useSignalsResult } from "../hooks/useResults";
import styles from "./ResultsTab.module.css";

export default function SignalsTab({ discoveryId }: { discoveryId: string }) {
  const query = useSignalsResult(discoveryId);
  const [strengthFilter, setStrengthFilter] = useState<"ALL" | "HIGH" | "MEDIUM" | "LOW">("ALL");

  const filtered = useMemo(() => {
    const all = query.data?.signals ?? [];
    if (strengthFilter === "ALL") return all;
    return all.filter((sig) => sig.strength === strengthFilter);
  }, [query.data?.signals, strengthFilter]);

  if (query.isPending) {
    return (
      <Card>
        <div className={styles.loadingWrap} role="status">
          <Spinner size="md" />
          <span>Loading market signals…</span>
        </div>
      </Card>
    );
  }

  if (query.isError) {
    return (
      <Card>
        <CardBody>
          <ErrorAlert
            title="Signals data unavailable"
            message={getUserErrorMessage(query.error)}
            requestId={isApiError(query.error) ? query.error.requestId : undefined}
            action={
              <Button variant="secondary" size="sm" onClick={() => void query.refetch()}>
                Retry
              </Button>
            }
          />
        </CardBody>
      </Card>
    );
  }

  if (!query.data || query.data.signals.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<Radio size={24} />}
          title="No market signals detected"
          description="No significant signals met the backend detection threshold for this discovery."
        />
      </Card>
    );
  }

  return (
    <div className={styles.stack}>
      <div className={styles.filterRow} role="group" aria-label="Filter signals by strength">
        {(["ALL", "HIGH", "MEDIUM", "LOW"] as const).map((level) => (
          <button
            key={level}
            type="button"
            className={cn(styles.filterBtn, strengthFilter === level && styles.filterBtnActive)}
            aria-pressed={strengthFilter === level}
            onClick={() => setStrengthFilter(level)}
          >
            {level === "ALL" ? "All strengths" : `${level} strength`}
          </button>
        ))}
      </div>

      <div className={styles.itemGrid}>
        {filtered.map((signal) => (
          <Card key={signal.signalId} padding="default">
            <div className={styles.itemHeader}>
              <div>
                <span className={styles.mono}>{signal.signalId} · {signal.classification}</span>
                <h3 className={styles.itemTitle}>{signal.title}</h3>
              </div>
              <Badge
                tone={
                  signal.strength === "HIGH"
                    ? "danger"
                    : signal.strength === "MEDIUM"
                      ? "warning"
                      : "info"
                }
              >
                {signal.strength} ({Math.round(signal.confidenceScore * 100)}%)
              </Badge>
            </div>
            <p style={{ color: "var(--color-text-secondary)" }}>{signal.description}</p>
            <div className={styles.chipRow}>
              <span className={styles.chip}>{signal.timePeriod}</span>
              {signal.relatedCategories.map((cat) => (
                <span key={cat} className={styles.chip}>{cat}</span>
              ))}
              {signal.relatedBrands.map((brand) => (
                <span key={brand} className={styles.chip}>{brand}</span>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
