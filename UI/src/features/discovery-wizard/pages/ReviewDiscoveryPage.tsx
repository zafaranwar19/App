import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Edit3, FileSpreadsheet, Radar } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { getUserErrorMessage, isApiError } from "../../../infrastructure/api/api-error";
import { formatFileSize } from "../../../shared/lib/format";
import { Button, Card, CardBody, ErrorAlert, useToast } from "../../../shared/ui";
import { discoveryKeys } from "../../discoveries";
import { submitMarketSensingJob } from "../../market-sensing";
import { WorkflowStepper } from "../components/WorkflowStepper";
import { useDiscoveryDraft } from "../context/DiscoveryDraftProvider";
import { CANONICAL_TIME_FRAMES } from "../domain/discovery-rules";
import { useDiscoveryOptions } from "../hooks/useDiscoveryOptions";
import {
  discoveryDraftSchema,
  type OptionItem,
} from "../schemas/discovery-options-schemas";
import styles from "./ReviewDiscoveryPage.module.css";

function mapLabels(ids: readonly string[], options: readonly OptionItem[] | undefined): string[] {
  if (!options) return [...ids];
  const byId = new Map(options.map((opt) => [opt.id, opt.label]));
  return ids.map((id) => byId.get(id) ?? id);
}

export function ReviewDiscoveryPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const { draft, resetDraft } = useDiscoveryDraft();
  const optionsQuery = useDiscoveryOptions();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const [submitError, setSubmitError] = useState<{
    message: string;
    requestId?: string | undefined;
  } | null>(null);

  const validation = useMemo(() => discoveryDraftSchema.safeParse(draft), [draft]);

  const timeFrameOptions =
    optionsQuery.data && optionsQuery.data.timeFrames.length > 0
      ? optionsQuery.data.timeFrames
      : CANONICAL_TIME_FRAMES;

  const sections = [
    {
      title: "Markets",
      values: mapLabels(draft.markets, optionsQuery.data?.markets),
      editHash: "#section-markets",
    },
    {
      title: "Categories",
      values: mapLabels(draft.categories, optionsQuery.data?.categories),
      editHash: "#section-categories",
    },
    {
      title: "Subcategories",
      values: mapLabels(draft.subCategories, optionsQuery.data?.subCategories),
      editHash: "#section-sub-categories",
    },
    {
      title: "Store Networks",
      values: mapLabels(draft.storeNetworks, optionsQuery.data?.storeNetworks),
      editHash: "#section-store-networks",
    },
    {
      title: "Time Frames",
      values: mapLabels(draft.timeFrames, timeFrameOptions),
      editHash: "#section-time-frames",
    },
    {
      title: "Business Objectives",
      values: mapLabels(draft.businessObjectives, optionsQuery.data?.businessObjectives),
      editHash: "#section-objectives",
    },
    {
      title: "Brands",
      values: mapLabels(draft.brands, optionsQuery.data?.brands),
      editHash: "#section-brands",
    },
    {
      title: "Keywords",
      values: draft.keywords,
      editHash: "#section-keywords",
    },
    {
      title: "Data Sources",
      values: mapLabels(draft.dataSources, optionsQuery.data?.dataSources),
      editHash: "#section-data-sources",
    },
    {
      title: "Search Locations",
      values: mapLabels(draft.searchLocations, optionsQuery.data?.searchLocations),
      editHash: "#section-search-locations",
    },
  ];

  const handleSenseTheMarket = async (): Promise<void> => {
    if (submitLockRef.current) return;

    const checked = discoveryDraftSchema.safeParse(draft);
    if (!checked.success) {
      setSubmitError({
        message: checked.error.issues.map((issue) => issue.message).join(" "),
      });
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const acceptedJob = await submitMarketSensingJob({
        discoveryName: checked.data.discoveryName,
        configuration: {
          markets: checked.data.markets,
          categories: checked.data.categories,
          subCategories: checked.data.subCategories,
          storeNetworks: checked.data.storeNetworks,
          timeFrames: checked.data.timeFrames,
          businessObjectives: checked.data.businessObjectives,
          brands: checked.data.brands,
          keywords: checked.data.keywords,
          dataSources: checked.data.dataSources,
          searchLocations: checked.data.searchLocations,
        },
        files: checked.data.files,
      });

      resetDraft();
      void queryClient.invalidateQueries({ queryKey: discoveryKeys.all });
      notify(`Market sensing job ${acceptedJob.jobId} queued.`, "success");
      navigate(`/discoveries/jobs/${encodeURIComponent(acceptedJob.jobId)}`, { replace: true });
    } catch (error) {
      setSubmitError({
        message: getUserErrorMessage(error, "Unable to submit market sensing request."),
        requestId: isApiError(error) ? error.requestId : undefined,
      });
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <WorkflowStepper current="review" />

      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Review Discovery</h1>
          <p className={styles.subtitle}>
            Verify every selected parameter below before launching asynchronous market sensing.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => navigate("/discoveries/new")}
          leftIcon={<ArrowLeft size={16} aria-hidden="true" />}
        >
          Back to Form
        </Button>
      </div>

      <Card>
        <CardBody compact>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem" }}>
            <div>
              <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)", fontWeight: 600 }}>
                DISCOVERY NAME
              </span>
              <h2 style={{ fontSize: "var(--text-lg)", fontWeight: 700, marginTop: 2 }}>
                {draft.discoveryName || "Untitled Discovery"}
              </h2>
            </div>
            <Link to="/discoveries/new#section-basics" className={styles.editLink}>
              <Edit3 size={14} aria-hidden="true" />
              <span>Edit</span>
            </Link>
          </div>
        </CardBody>
      </Card>

      {!validation.success && (
        <ErrorAlert
          tone="warning"
          title="Configuration incomplete"
          message={validation.error.issues.map((issue) => issue.message).join(" ")}
          action={
            <Button variant="secondary" size="sm" onClick={() => navigate("/discoveries/new")}>
              Complete Form
            </Button>
          }
        />
      )}

      {submitError && (
        <ErrorAlert
          title="Submission failed"
          message={submitError.message}
          requestId={submitError.requestId}
        />
      )}

      <div className={styles.sectionsGrid}>
        {sections.map((section) => (
          <section key={section.title} className={styles.reviewItem}>
            <div className={styles.itemHeader}>
              <h3 className={styles.itemTitle}>{section.title}</h3>
              <Link
                to={`/discoveries/new${section.editHash}`}
                className={styles.editLink}
                aria-label={`Edit ${section.title}`}
              >
                <Edit3 size={13} aria-hidden="true" />
                <span>Edit</span>
              </Link>
            </div>
            {section.values.length === 0 ? (
              <p className={styles.none}>None selected</p>
            ) : (
              <div className={styles.chips}>
                {section.values.map((value) => (
                  <span key={value} className={styles.chip}>
                    {value}
                  </span>
                ))}
              </div>
            )}
          </section>
        ))}

        <section className={`${styles.reviewItem} ${styles.reviewItemFull}`}>
          <div className={styles.itemHeader}>
            <h3 className={styles.itemTitle}>Uploaded Files ({draft.files.length})</h3>
            <Link
              to="/discoveries/new#section-files"
              className={styles.editLink}
              aria-label="Edit Uploaded Files"
            >
              <Edit3 size={13} aria-hidden="true" />
              <span>Edit</span>
            </Link>
          </div>

          {draft.files.length === 0 ? (
            <p className={styles.none}>No supporting files attached</p>
          ) : (
            <ul className={styles.fileList}>
              {draft.files.map((file) => (
                <li key={file.fileId} className={styles.fileRow}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
                    <FileSpreadsheet size={16} aria-hidden="true" color="var(--color-accent-600)" />
                    {file.fileName}
                  </span>
                  <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
                    {formatFileSize(file.sizeBytes)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className={styles.submitBar}>
        <p className={styles.submitNote}>
          Submitting starts an asynchronous backend job (HTTP 202 Accepted). HTTP request timeouts
          will not cancel processing once the job is accepted.
        </p>
        <div className={styles.submitActions}>
          <Button variant="secondary" onClick={() => navigate("/discoveries/new")} disabled={isSubmitting}>
            Back
          </Button>
          <Button
            variant="accent"
            size="lg"
            isLoading={isSubmitting}
            disabled={!validation.success || isSubmitting}
            onClick={() => void handleSenseTheMarket()}
            leftIcon={<Radar size={18} aria-hidden="true" />}
          >
            {isSubmitting ? "Submitting…" : "SENSE THE MARKET"}
          </Button>
        </div>
      </div>
    </div>
  );
}
