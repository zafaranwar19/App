import { LayoutGrid } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getUserErrorMessage, isApiError } from "../../../infrastructure/api/api-error";
import { formatCurrency } from "../../../shared/lib/format";
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorAlert, Spinner } from "../../../shared/ui";
import { useAssortmentPlanResult } from "../hooks/useResults";
import styles from "./ResultsTab.module.css";

const ACTION_TONE = {
  ADD: "success" as const,
  EXPAND: "info" as const,
  RATIONALIZE: "warning" as const,
  HOLD: "neutral" as const,
};

export default function AssortmentPlanTab({ discoveryId }: { discoveryId: string }) {
  const query = useAssortmentPlanResult(discoveryId);

  if (query.isPending) {
    return (
      <Card>
        <div className={styles.loadingWrap} role="status">
          <Spinner size="md" />
          <span>Loading assortment plan…</span>
        </div>
      </Card>
    );
  }

  if (query.isError) {
    return (
      <Card>
        <CardBody>
          <ErrorAlert
            title="Assortment plan unavailable"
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

  const data = query.data;
  if (!data || data.recommendations.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<LayoutGrid size={24} />}
          title="No assortment recommendations available"
          description="No SKU assortment changes were returned for this discovery."
        />
      </Card>
    );
  }

  return (
    <div className={styles.stack}>
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Projected Revenue Lift</span>
          <span className={`${styles.kpiValue} tabular-nums`}>
            {formatCurrency(data.projectedRevenueLiftUsd)}
          </span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Projected Margin Delta</span>
          <span className={`${styles.kpiValue} tabular-nums`}>
            {data.projectedMarginDeltaBps >= 0 ? "+" : ""}
            {data.projectedMarginDeltaBps} bps
          </span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Recommended Changes</span>
          <span className={`${styles.kpiValue} tabular-nums`}>{data.recommendations.length} SKUs</span>
        </div>
      </div>

      <Card>
        <CardHeader title="Projected Annual Impact by SKU" subtitle="Estimated revenue impact (USD)" />
        <CardBody>
          <div className={styles.chartBox}>
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={160}>
              <BarChart data={data.recommendations}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" />
                <XAxis dataKey="skuCode" />
                <YAxis tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(value: unknown) => formatCurrency(Number(value))} />
                <Bar dataKey="projectedImpactUsd" name="Projected Impact" fill="#0f766e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Assortment Recommendations" />
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="sr-only">Assortment plan SKU recommendations</caption>
            <thead>
              <tr>
                <th scope="col">Action</th>
                <th scope="col">SKU & Brand</th>
                <th scope="col">Category / Sub-Category</th>
                <th scope="col">Store Network</th>
                <th scope="col">Est. Impact</th>
                <th scope="col">Justification</th>
              </tr>
            </thead>
            <tbody>
              {data.recommendations.map((rec) => (
                <tr key={rec.planId}>
                  <td>
                    <Badge tone={ACTION_TONE[rec.action]}>{rec.action}</Badge>
                  </td>
                  <td>
                    <strong>{rec.skuName}</strong>
                    <div className={styles.mono}>
                      {rec.skuCode} · {rec.brand}
                    </div>
                  </td>
                  <td>
                    {rec.category}
                    <div style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
                      {rec.subCategory}
                    </div>
                  </td>
                  <td>{rec.storeNetwork}</td>
                  <td className="tabular-nums">
                    <strong>{formatCurrency(rec.projectedImpactUsd)}</strong>
                  </td>
                  <td style={{ color: "var(--color-text-secondary)" }}>{rec.justification}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
