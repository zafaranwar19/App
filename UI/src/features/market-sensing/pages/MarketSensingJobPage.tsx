import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { getUserErrorMessage, isApiError } from "../../../infrastructure/api/api-error";
import { formatDateTime } from "../../../shared/lib/format";
import { Button, Card, CardBody, ErrorAlert, Spinner } from "../../../shared/ui";
import { DiscoveryStatusBadge } from "../../discoveries";
import { WorkflowStepper } from "../../discovery-wizard";
import { useMarketSensingJob } from "../hooks/useMarketSensingJob";
import { isTerminalJobStatus } from "../schemas/market-sensing-schemas";
import styles from "./MarketSensingJobPage.module.css";

export function MarketSensingJobPage() {
  const { jobId = "" } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const jobQuery = useMarketSensingJob(jobId);

  const job = jobQuery.data;

  // Automatically navigate to the results page once the job completes successfully
  useEffect(() => {
    if (job?.status !== "COMPLETED") return;
    const timer = window.setTimeout(() => {
      navigate(`/discoveries/${encodeURIComponent(job.discoveryId)}/results`, { replace: true });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [job?.status, job?.discoveryId, navigate]);

  const isActive = job ? !isTerminalJobStatus(job.status) : false;
  const hasProgress = typeof job?.progressPercent === "number";

  return (
    <div className={styles.page}>
      <WorkflowStepper current={job?.status === "COMPLETED" ? "results" : "sensing"} />

      <div className={styles.header}>
        <h1 className={styles.title}>Market Sensing Process</h1>
        <p className={styles.subtitle}>
          Your request runs asynchronously on the backend. You can safely refresh this page or
          return later using the job ID below.
        </p>
      </div>

      {jobQuery.isPending && (
        <Card>
          <CardBody>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }} role="status">
              <Spinner size="md" />
              <span>Checking market-sensing job status…</span>
            </div>
          </CardBody>
        </Card>
      )}

      {jobQuery.isError && (
        <Card>
          <CardBody>
            <ErrorAlert
              title={
                isApiError(jobQuery.error) && jobQuery.error.code === "NOT_FOUND"
                  ? "Job not found or expired"
                  : "Unable to retrieve job status"
              }
              message={getUserErrorMessage(jobQuery.error)}
              requestId={isApiError(jobQuery.error) ? jobQuery.error.requestId : undefined}
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void jobQuery.refetch()}
                  leftIcon={<RefreshCw size={14} aria-hidden="true" />}
                >
                  Retry
                </Button>
              }
            />
          </CardBody>
        </Card>
      )}

      {job && (
        <Card>
          <CardBody>
            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              <div className={styles.statusHeader}>
                <div className={styles.statusIdentity}>
                  <h2 className={styles.discoveryName}>{job.discoveryName}</h2>
                  <span className={styles.jobMeta}>
                    Discovery ID: {job.discoveryId} · Job ID: {job.jobId}
                  </span>
                </div>
                <DiscoveryStatusBadge status={job.status} />
              </div>

              <div className={styles.messageBlock} role="status" aria-live="polite">
                {isActive && <Spinner size="sm" />}
                {job.status === "COMPLETED" && (
                  <CheckCircle2 size={20} color="var(--color-success-text)" aria-hidden="true" />
                )}
                <span className={styles.messageText}>{job.message}</span>
              </div>

              {hasProgress && (
                <div className={styles.progressSection}>
                  <div className={styles.progressLabelRow}>
                    <span>Backend-reported progress</span>
                    <span className="tabular-nums">{Math.round(job.progressPercent!)}%</span>
                  </div>
                  <div
                    className={styles.progressTrack}
                    role="progressbar"
                    aria-valuenow={Math.round(job.progressPercent!)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Market sensing job progress"
                  >
                    <div
                      className={styles.progressFill}
                      style={{ width: `${Math.round(job.progressPercent!)}%` }}
                    />
                  </div>
                </div>
              )}

              {(job.status === "FAILED" || job.status === "CANCELLED") && (
                <ErrorAlert
                  tone={job.status === "FAILED" ? "danger" : "warning"}
                  title={job.status === "FAILED" ? "Market sensing failed" : "Job cancelled"}
                  message={
                    job.errorMessage ??
                    "The market sensing job did not complete. Please review your discovery settings and try again."
                  }
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate("/discoveries/new")}
                    >
                      Configure new discovery
                    </Button>
                  }
                />
              )}

              <div className={styles.metaGrid}>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Submitted</span>
                  <span className={`${styles.metaValue} tabular-nums`}>
                    {formatDateTime(job.createdAt)}
                  </span>
                </div>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Last Status Update</span>
                  <span className={`${styles.metaValue} tabular-nums`}>
                    {formatDateTime(job.updatedAt)}
                  </span>
                </div>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Polling State</span>
                  <span className={styles.metaValue}>
                    {isActive ? "Checking automatically" : "Stopped (terminal state)"}
                  </span>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      <div className={styles.actions}>
        <Link to="/discoveries" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Discoveries</span>
        </Link>

        <div style={{ display: "flex", gap: "0.75rem" }}>
          {job && isActive && (
            <Button
              variant="secondary"
              onClick={() => void jobQuery.refetch()}
              isLoading={jobQuery.isFetching}
              leftIcon={<RefreshCw size={15} aria-hidden="true" />}
            >
              Refresh status
            </Button>
          )}

          {job?.status === "COMPLETED" && (
            <Button
              onClick={() =>
                navigate(`/discoveries/${encodeURIComponent(job.discoveryId)}/results`)
              }
              rightIcon={<ArrowRight size={16} aria-hidden="true" />}
            >
              Open Results
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
