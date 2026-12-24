import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, RefreshCw } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useLocation, useNavigate } from "react-router";
import { getUserErrorMessage, isApiError } from "../../../infrastructure/api/api-error";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CheckboxGroup,
  ErrorAlert,
  Input,
  Spinner,
  TagInput,
} from "../../../shared/ui";
import { FileUploadField } from "../components/FileUploadField";
import { WorkflowStepper } from "../components/WorkflowStepper";
import { useDiscoveryDraft } from "../context/DiscoveryDraftProvider";
import { CANONICAL_TIME_FRAMES, pruneInvalidSubCategories } from "../domain/discovery-rules";
import { useDiscoveryOptions } from "../hooks/useDiscoveryOptions";
import { discoveryDraftSchema, type DiscoveryDraft } from "../schemas/discovery-options-schemas";
import styles from "./NewDiscoveryPage.module.css";

export function NewDiscoveryPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { draft, updateDraft, addUploadedFile, removeUploadedFile, resetDraft } =
    useDiscoveryDraft();
  const optionsQuery = useDiscoveryOptions();

  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<DiscoveryDraft>({
    resolver: zodResolver(discoveryDraftSchema),
    defaultValues: draft,
  });

  const selectedCategories = useWatch({ control, name: "categories" });
  const selectedSubCategories = useWatch({ control, name: "subCategories" });
  const watchedAll = useWatch({ control });

  // Persist edits back into draft context whenever form fields change
  useEffect(() => {
    const merged: DiscoveryDraft = {
      discoveryName: watchedAll.discoveryName ?? "",
      markets: watchedAll.markets ?? [],
      categories: watchedAll.categories ?? [],
      subCategories: watchedAll.subCategories ?? [],
      storeNetworks: watchedAll.storeNetworks ?? [],
      timeFrames: watchedAll.timeFrames ?? [],
      businessObjectives: watchedAll.businessObjectives ?? [],
      brands: watchedAll.brands ?? [],
      keywords: watchedAll.keywords ?? [],
      dataSources: watchedAll.dataSources ?? [],
      searchLocations: watchedAll.searchLocations ?? [],
      files: draft.files,
    };
    updateDraft(merged);
  }, [watchedAll, draft.files, updateDraft]);

  // Keep form's files list synchronized with draft provider
  useEffect(() => {
    setValue("files", draft.files);
  }, [draft.files, setValue]);

  // Scroll smoothly to requested section when navigating back from Review -> Edit
  useEffect(() => {
    const hash = location.hash.replace("#", "");
    if (!hash || !optionsQuery.isSuccess) return;
    const element = document.getElementById(hash);
    if (element && typeof element.scrollIntoView === "function") {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [location.hash, optionsQuery.isSuccess]);

  const availableSubCategories = useMemo(() => {
    const allSubs = optionsQuery.data?.subCategories ?? [];
    if (!selectedCategories || selectedCategories.length === 0) return [];
    const catSet = new Set(selectedCategories);
    return allSubs.filter((sub) => catSet.has(sub.parentCategoryId));
  }, [optionsQuery.data?.subCategories, selectedCategories]);

  // Enforce Category -> Sub-Category invariant whenever selected categories change
  useEffect(() => {
    const allSubs = optionsQuery.data?.subCategories;
    if (!allSubs) return;
    const validSubs = pruneInvalidSubCategories(
      selectedSubCategories ?? [],
      selectedCategories ?? [],
      allSubs,
    );
    if (validSubs.length !== (selectedSubCategories?.length ?? 0)) {
      setValue("subCategories", validSubs, { shouldValidate: true });
    }
  }, [selectedCategories, selectedSubCategories, optionsQuery.data?.subCategories, setValue]);

  const onSubmit = (values: DiscoveryDraft): void => {
    updateDraft({ ...values, files: draft.files });
    navigate("/discoveries/new/review");
  };

  const handleCancel = (): void => {
    resetDraft();
    navigate("/discoveries");
  };

  const timeFrameOptions =
    optionsQuery.data && optionsQuery.data.timeFrames.length > 0
      ? optionsQuery.data.timeFrames
      : CANONICAL_TIME_FRAMES;

  const hasValidationErrors = Object.keys(errors).length > 0;

  return (
    <div className={styles.page}>
      <WorkflowStepper current="configure" />

      <div className={styles.header}>
        <h1 className={styles.title}>New Market Discovery</h1>
        <p className={styles.subtitle}>
          Configure scope, dairy categories, store networks, data sources, and optional supporting
          files before reviewing your market-sensing request.
        </p>
      </div>

      {optionsQuery.isPending && (
        <Card>
          <div className={styles.loadingCard} role="status">
            <Spinner size="md" />
            <span>Loading available markets, categories, brands, and data sources…</span>
          </div>
        </Card>
      )}

      {optionsQuery.isError && (
        <Card>
          <CardBody>
            <ErrorAlert
              title="Unable to load discovery configuration options"
              message={getUserErrorMessage(optionsQuery.error)}
              requestId={isApiError(optionsQuery.error) ? optionsQuery.error.requestId : undefined}
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void optionsQuery.refetch()}
                  leftIcon={<RefreshCw size={14} aria-hidden="true" />}
                >
                  Retry
                </Button>
              }
            />
          </CardBody>
        </Card>
      )}

      {optionsQuery.isSuccess && (
        <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
          {hasValidationErrors && (
            <ErrorAlert
              title="Please complete required fields"
              message="One or more required discovery sections need your attention before proceeding to Review."
            />
          )}

          {/* Section 1: Identity & Scope */}
          <Card id="section-basics">
            <CardHeader
              title="1. Discovery Details & Markets"
              subtitle="Name this discovery and select target geographic markets and store networks."
            />
            <CardBody>
              <div className={styles.sectionGrid}>
                <Input
                  label="Discovery Name"
                  required
                  placeholder="e.g. Q1 High-Protein Greek Yogurt Growth"
                  error={errors.discoveryName?.message}
                  {...register("discoveryName")}
                />

                <div id="section-markets">
                  <Controller
                    control={control}
                    name="markets"
                    render={({ field }) => (
                      <CheckboxGroup
                        legend="Markets"
                        required
                        searchable
                        options={optionsQuery.data.markets}
                        selectedValues={field.value}
                        onChange={field.onChange}
                        error={errors.markets?.message}
                      />
                    )}
                  />
                </div>

                <div id="section-store-networks">
                  <Controller
                    control={control}
                    name="storeNetworks"
                    render={({ field }) => (
                      <CheckboxGroup
                        legend="Store Network"
                        required
                        options={optionsQuery.data.storeNetworks}
                        selectedValues={field.value}
                        onChange={field.onChange}
                        error={errors.storeNetworks?.message}
                      />
                    )}
                  />
                </div>

                <div id="section-search-locations">
                  <Controller
                    control={control}
                    name="searchLocations"
                    render={({ field }) => (
                      <CheckboxGroup
                        legend="Search Location"
                        required
                        searchable
                        options={optionsQuery.data.searchLocations}
                        selectedValues={field.value}
                        onChange={field.onChange}
                        error={errors.searchLocations?.message}
                      />
                    )}
                  />
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Section 2: Categories & Brands */}
          <Card id="section-categories">
            <CardHeader
              title="2. Product Hierarchy & Brands"
              subtitle="Sub-categories automatically update based on your selected categories."
            />
            <CardBody>
              <div className={styles.sectionGrid}>
                <Controller
                  control={control}
                  name="categories"
                  render={({ field }) => (
                    <CheckboxGroup
                      legend="Categories"
                      required
                      options={optionsQuery.data.categories}
                      selectedValues={field.value}
                      onChange={field.onChange}
                      error={errors.categories?.message}
                    />
                  )}
                />

                <div id="section-sub-categories">
                  <Controller
                    control={control}
                    name="subCategories"
                    render={({ field }) => (
                      <CheckboxGroup
                        legend="Sub-Categories"
                        searchable
                        options={availableSubCategories}
                        selectedValues={field.value}
                        onChange={field.onChange}
                        emptyMessage="Select one or more categories above to see matching sub-categories."
                        error={errors.subCategories?.message}
                      />
                    )}
                  />
                </div>

                <div id="section-brands">
                  <Controller
                    control={control}
                    name="brands"
                    render={({ field }) => (
                      <TagInput
                        label="Brands"
                        suggestions={optionsQuery.data.brands}
                        values={field.value}
                        onChange={field.onChange}
                        allowCustom
                        maxLength={80}
                        placeholder="Enter a brand name and press Enter…"
                        hint="Add custom brands to your list (Enter or Add)."
                        error={errors.brands?.message}
                      />
                    )}
                  />
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Section 3: Time Frames, Objectives, Keywords & Sources */}
          <Card id="section-objectives">
            <CardHeader
              title="3. Time Frames, Objectives & Signals"
              subtitle="Define analysis horizons, business goals, tracked keywords, and data sources."
            />
            <CardBody>
              <div className={styles.sectionGrid}>
                <div id="section-time-frames">
                  <Controller
                    control={control}
                    name="timeFrames"
                    render={({ field }) => (
                      <CheckboxGroup
                        legend="Time Frames"
                        required
                        options={timeFrameOptions}
                        selectedValues={field.value}
                        onChange={field.onChange}
                        error={errors.timeFrames?.message}
                      />
                    )}
                  />
                </div>

                <div id="section-business-objectives">
                  <Controller
                    control={control}
                    name="businessObjectives"
                    render={({ field }) => (
                      <TagInput
                        label="Business Objectives"
                        required
                        suggestions={optionsQuery.data.businessObjectives}
                        values={field.value}
                        onChange={field.onChange}
                        allowCustom
                        maxLength={120}
                        placeholder="Enter a business objective and press Enter…"
                        hint="Add one or more objectives to your list (Enter or Add)."
                        error={errors.businessObjectives?.message}
                      />
                    )}
                  />
                </div>

                <div id="section-keywords">
                  <Controller
                    control={control}
                    name="keywords"
                    render={({ field }) => (
                      <TagInput
                        label="Keywords"
                        suggestions={optionsQuery.data.keywords}
                        values={field.value}
                        onChange={field.onChange}
                        allowCustom
                        maxLength={60}
                        placeholder="Enter a keyword and press Enter…"
                        hint="Add keywords to your list (Enter or Add)."
                        error={errors.keywords?.message}
                      />
                    )}
                  />
                </div>

                <div id="section-data-sources">
                  <Controller
                    control={control}
                    name="dataSources"
                    render={({ field }) => (
                      <CheckboxGroup
                        legend="Data Sources"
                        required
                        options={optionsQuery.data.dataSources}
                        selectedValues={field.value}
                        onChange={field.onChange}
                        error={errors.dataSources?.message}
                      />
                    )}
                  />
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Section 4: Supporting Files */}
          <Card id="section-files">
            <CardHeader
              title="4. Supporting File Uploads"
              subtitle="Optional external datasets (.xlsx, .json, .csv) to enrich market sensing."
            />
            <CardBody>
              <FileUploadField
                files={draft.files}
                allowedExtensions={optionsQuery.data.constraints.allowedExtensions}
                maxFileSizeBytes={optionsQuery.data.constraints.maxFileSizeBytes}
                maxFiles={optionsQuery.data.constraints.maxFiles}
                onFileUploaded={(file) => {
                  addUploadedFile(file);
                  setValue("files", [...getValues("files"), file]);
                }}
                onFileRemoved={(fileId) => {
                  removeUploadedFile(fileId);
                  setValue(
                    "files",
                    getValues("files").filter((f) => f.fileId !== fileId),
                  );
                }}
              />
            </CardBody>
          </Card>

          <div className={styles.footerBar}>
            <span className={styles.footerMeta}>
              Draft progress is preserved automatically while you navigate.
            </span>
            <div className={styles.footerActions}>
              <Button variant="secondary" onClick={handleCancel}>
                Cancel
              </Button>
              <Button type="submit" rightIcon={<ArrowRight size={16} aria-hidden="true" />}>
                Review
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
