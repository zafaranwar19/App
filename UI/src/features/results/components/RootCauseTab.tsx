import { GitBranch } from "lucide-react";
import { getUserErrorMessage, isApiError } from "../../../infrastructure/api/api-error";
import { Badge, Button, Card, CardBody, EmptyState, ErrorAlert, Spinner } from "../../../shared/ui";
import { useRootCauseResult } from "../hooks/useResults";
import styles from "./ResultsTab.module.css";

export default function RootCauseTab({ discoveryId }: { discoveryId: string }) {
  const query = useRootCauseResult(discoveryId);

  if (query.isPending) {
    return (
      <Card>
        <div className={styles.loadingWrap} role="status">
          <Spinner size="md" />
          <span>Loading root-cause analysis…</span>
        </div>
      </Card>
    );
  }

  if (query.isError) {
    return (
      <Card>
        <CardBody>
          <ErrorAlert
            title="Root cause data unavailable"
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

  if (!query.data || query.data.rootCauses.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<GitBranch size={24} />}
          title="No root causes identified"
          description="The backend has not reported root-cause findings for this discovery."
        />
      </Card>
    );
  }

  return (
    <div className={styles.stack}>
      {query.data.rootCauses.map((rc) => (
        <Card key={rc.rootCauseId} padding="default">
          <div className={styles.itemHeader}>
            <div>
              <span className={styles.mono}>{rc.rootCauseId} · {rc.classification}</span>
              <h3 className={styles.itemTitle}>{rc.title}</h3>
            </div>
            <Badge
              tone={
                rc.impactSeverity === "HIGH"
                  ? "danger"
                  : rc.impactSeverity === "MEDIUM"
                    ? "warning"
                    : "neutral"
              }
            >
              {rc.impactSeverity} Impact
            </Badge>
          </div>
          <p style={{ color: "var(--color-text-secondary)" }}>{rc.explanation}</p>

          {rc.supportingEvidence.length > 0 && (
            <ul className={styles.evidenceList} aria-label="Supporting evidence">
              {rc.supportingEvidence.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}

          <div className={styles.chipRow}>
            {rc.relatedSignalIds.map((sigId) => (
              <span key={sigId} className={styles.chip}>Signal: {sigId}</span>
            ))}
            {rc.categories.map((c) => (
              <span key={c} className={styles.chip}>{c}</span>
            ))}
            {rc.subCategories.map((sc) => (
              <span key={sc} className={styles.chip}>{sc}</span>
            ))}
            {rc.storeNetworks.map((sn) => (
              <span key={sn} className={styles.chip}>{sn}</span>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
