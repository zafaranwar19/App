import { Boxes } from "lucide-react";
import { getUserErrorMessage, isApiError } from "../../../infrastructure/api/api-error";
import { formatNumber } from "../../../shared/lib/format";
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorAlert, Spinner } from "../../../shared/ui";
import { useStockActionResult } from "../hooks/useResults";
import styles from "./ResultsTab.module.css";

const RISK_LABEL = {
  OUT_OF_STOCK_RISK: { label: "Out-of-Stock Risk", tone: "danger" as const },
  OVERSTOCK_RISK: { label: "Overstock Risk", tone: "warning" as const },
  REPLENISHMENT: { label: "Replenishment", tone: "info" as const },
};

export default function StockActionTab({ discoveryId }: { discoveryId: string }) {
  const query = useStockActionResult(discoveryId);

  if (query.isPending) {
    return (
      <Card>
        <div className={styles.loadingWrap} role="status">
          <Spinner size="md" />
          <span>Loading stock action recommendations…</span>
        </div>
      </Card>
    );
  }

  if (query.isError) {
    return (
      <Card>
        <CardBody>
          <ErrorAlert
            title="Stock action data unavailable"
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

  if (!query.data || query.data.actions.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<Boxes size={24} />}
          title="No stock actions recommended"
          description="Inventory levels currently align with projected demand for this discovery."
        />
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader
        title="Inventory & Replenishment Actions"
        subtitle="SKU-level and store-network recommendations prioritized by risk."
      />
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <caption className="sr-only">Stock action recommendations</caption>
          <thead>
            <tr>
              <th scope="col">SKU</th>
              <th scope="col">Store Network</th>
              <th scope="col">Risk / Priority</th>
              <th scope="col">Days of Cover</th>
              <th scope="col">Unit Delta</th>
              <th scope="col">Recommended Action & Rationale</th>
            </tr>
          </thead>
          <tbody>
            {query.data.actions.map((action) => {
              const risk = RISK_LABEL[action.riskType];
              return (
                <tr key={action.actionId}>
                  <td>
                    <strong>{action.skuName}</strong>
                    <div className={styles.mono}>{action.skuCode}</div>
                  </td>
                  <td>{action.storeNetwork}</td>
                  <td>
                    <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                      <Badge tone={risk.tone}>{risk.label}</Badge>
                      <span className={styles.mono}>Priority: {action.priority}</span>
                    </div>
                  </td>
                  <td className="tabular-nums">
                    {action.currentDaysOfCover.toFixed(1)} → {action.targetDaysOfCover.toFixed(1)} d
                  </td>
                  <td className="tabular-nums">
                    <strong>
                      {action.suggestedUnitsDelta > 0 ? "+" : ""}
                      {formatNumber(action.suggestedUnitsDelta)}
                    </strong>
                  </td>
                  <td>
                    <div>
                      <strong>{action.recommendedAction}</strong>
                    </div>
                    <div style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)", marginTop: 2 }}>
                      {action.rationale}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
