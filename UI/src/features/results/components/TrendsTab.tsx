import { ArrowDownRight, ArrowRight, ArrowUpRight, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getUserErrorMessage, isApiError } from "../../../infrastructure/api/api-error";
import { formatCurrency, formatPercent } from "../../../shared/lib/format";
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, ErrorAlert, Spinner } from "../../../shared/ui";
import { useTrendsResult } from "../hooks/useResults";
import styles from "./ResultsTab.module.css";

export default function TrendsTab({ discoveryId }: { discoveryId: string }) {
  const query = useTrendsResult(discoveryId);

  if (query.isPending) {
    return (
      <Card>
        <div className={styles.loadingWrap} role="status">
          <Spinner size="md" />
          <span>Loading market trends…</span>
        </div>
      </Card>
    );
  }

  if (query.isError) {
    return (
      <Card>
        <CardBody>
          <ErrorAlert
            title="Trends data unavailable"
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
  if (!data || (data.timeSeries.length === 0 && data.categoryTrends.length === 0)) {
    return (
      <Card>
        <EmptyState
          icon={<TrendingUp size={24} />}
          title="No trend data available"
          description="The backend returned no trend series for this discovery."
        />
      </Card>
    );
  }

  return (
    <div className={styles.stack}>
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Total Category Growth</span>
          <span className={`${styles.kpiValue} tabular-nums`}>
            {formatPercent(data.summary.totalCategoryGrowthPct, true)}
          </span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Fastest Growing Sub-Category</span>
          <span className={styles.kpiValue}>{data.summary.fastestGrowingSubCategory}</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Avg Weekly Revenue</span>
          <span className={`${styles.kpiValue} tabular-nums`}>
            {formatCurrency(data.summary.avgWeeklyRevenueUsd)}
          </span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Top Store Network</span>
          <span className={styles.kpiValue}>{data.summary.topStoreNetwork}</span>
        </div>
      </div>

      <div className={styles.chartsGrid}>
        <Card>
          <CardHeader title="Weekly Revenue Time Series" subtitle="Category performance over time (USD)" />
          <CardBody>
            <div className={styles.chartBox}>
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={160}>
                <LineChart data={data.timeSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" />
                  <XAxis dataKey="period" />
                  <YAxis tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(value: unknown) => formatCurrency(Number(value))} />
                  <Legend />
                  <Line type="monotone" dataKey="fluidMilk" name="Fluid Milk" stroke="#1d4ed8" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="yogurt" name="Yogurt" stroke="#0f766e" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="cheese" name="Cheese" stroke="#d97706" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="plantBased" name="Plant-Based" stroke="#7c3aed" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Brand Growth vs Margin" subtitle="Percentage comparison across active brands" />
          <CardBody>
            <div className={styles.chartBox}>
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={160}>
                <BarChart data={data.brandComparisons}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" />
                  <XAxis dataKey="brand" tick={{ fontSize: 11 }} />
                  <YAxis unit="%" />
                  <Tooltip formatter={(value: unknown) => `${Number(value).toFixed(1)}%`} />
                  <Legend />
                  <Bar dataKey="growthPct" name="Growth %" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="marginPct" name="Margin %" fill="#0f766e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Category & Sub-Category Trends" />
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="sr-only">Category and sub-category growth trends</caption>
            <thead>
              <tr>
                <th scope="col">Category</th>
                <th scope="col">Sub-Category</th>
                <th scope="col">Growth</th>
                <th scope="col">Revenue Share</th>
                <th scope="col">Direction</th>
              </tr>
            </thead>
            <tbody>
              {data.categoryTrends.map((row) => (
                <tr key={`${row.category}-${row.subCategory}`}>
                  <td>{row.category}</td>
                  <td>
                    <strong>{row.subCategory}</strong>
                  </td>
                  <td className="tabular-nums">{formatPercent(row.growthPct, true)}</td>
                  <td className="tabular-nums">{formatPercent(row.revenueSharePct)}</td>
                  <td>
                    <Badge
                      tone={
                        row.trendDirection === "UP"
                          ? "success"
                          : row.trendDirection === "DOWN"
                            ? "danger"
                            : "neutral"
                      }
                      icon={
                        row.trendDirection === "UP" ? (
                          <ArrowUpRight size={13} aria-hidden="true" />
                        ) : row.trendDirection === "DOWN" ? (
                          <ArrowDownRight size={13} aria-hidden="true" />
                        ) : (
                          <ArrowRight size={13} aria-hidden="true" />
                        )
                      }
                    >
                      {row.trendDirection}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader title="Store Network Comparison" />
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="sr-only">Store network performance comparison</caption>
            <thead>
              <tr>
                <th scope="col">Store Network</th>
                <th scope="col">Growth</th>
                <th scope="col">Avg Basket</th>
                <th scope="col">Velocity Index</th>
              </tr>
            </thead>
            <tbody>
              {data.storeNetworkComparisons.map((row) => (
                <tr key={row.storeNetwork}>
                  <td>
                    <strong>{row.storeNetwork}</strong>
                  </td>
                  <td className="tabular-nums">{formatPercent(row.growthPct, true)}</td>
                  <td className="tabular-nums">{formatCurrency(row.avgBasketUsd)}</td>
                  <td className="tabular-nums">{row.velocityIndex}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
