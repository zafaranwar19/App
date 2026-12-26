import { FileSpreadsheet, ShieldCheck, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { getUserErrorMessage } from "../../../infrastructure/api/api-error";
import { cn } from "../../../shared/lib/cn";
import { formatFileSize } from "../../../shared/lib/format";
import { Badge, ErrorAlert } from "../../../shared/ui";
import { validateUploadFile } from "../../discovery-wizard";
import {
  deleteAdminFile,
  streamUploadStoreListFile,
  uploadAdminFile,
} from "../api/admin-api";
import type { AddUploadedFileExtras } from "../context/AdminCacheProvider";
import {
  parseDataSourceNamesText,
  parseSignalSourceMappingsText,
  parseStoreListText,
  readFileTextSafely,
} from "../domain/parse-mappings";
import { cacheUploadedFileInBrowser } from "../infrastructure/admin-browser-cache";
import type { AdminUploadedFile, AdminUploadType } from "../schemas/admin-schemas";
import styles from "./AdminUploadCard.module.css";

const DEFAULT_EXTENSIONS = [".xlsx", ".xls", ".csv"] as const;
const DEFAULT_MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB
const DEFAULT_MAX_FILES = 100;

interface UploadingItem {
  tempId: string;
  fileName: string;
  progress: number;
  detailText: string;
}

export interface AdminUploadCardProps {
  stepNumber?: number;
  uploadType: AdminUploadType;
  title: string;
  description: string;
  files: readonly AdminUploadedFile[];
  allowedExtensions?: readonly string[];
  maxFileSizeBytes?: number;
  maxFiles?: number;
  streaming?: boolean;
  onUploaded: (file: AdminUploadedFile, extras?: AddUploadedFileExtras) => void;
  onRemoved: (fileId: string) => void;
}

export function AdminUploadCard({
  stepNumber,
  uploadType,
  title,
  description,
  files,
  allowedExtensions = DEFAULT_EXTENSIONS,
  maxFileSizeBytes = DEFAULT_MAX_FILE_SIZE_BYTES,
  maxFiles = DEFAULT_MAX_FILES,
  streaming = false,
  onUploaded,
  onRemoved,
}: AdminUploadCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState<UploadingItem[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const processFiles = async (selected: FileList | null): Promise<void> => {
    if (!selected || selected.length === 0) return;

    const errors: string[] = [];
    let countSoFar = files.length + uploading.length;

    for (const file of Array.from(selected)) {
      const validationError = validateUploadFile(file, {
        allowedExtensions,
        maxFileSizeBytes,
        currentCount: countSoFar,
        maxFiles,
      });

      if (validationError) {
        errors.push(validationError);
        continue;
      }

      countSoFar += 1;
      const tempId = `${uploadType}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setUploading((current) => [
        ...current,
        {
          tempId,
          fileName: file.name,
          progress: 0,
          detailText: streaming ? "Computing SHA-256 checksum…" : "Uploading… 0%",
        },
      ]);

      try {
        const text =
          uploadType === "STORE_LIST" ||
          uploadType === "SIGNAL_SOURCE_MAPPINGS" ||
          uploadType === "DATA_SOURCES"
            ? await readFileTextSafely(file)
            : null;

        const localStores =
          text && uploadType === "STORE_LIST" ? parseStoreListText(file.name, text) : [];
        const localMappings =
          text && uploadType === "SIGNAL_SOURCE_MAPPINGS"
            ? parseSignalSourceMappingsText(file.name, text)
            : [];
        const localDataSources =
          text && uploadType === "DATA_SOURCES" ? parseDataSourceNamesText(file.name, text) : [];

        let uploadedFile: AdminUploadedFile;
        let checksumSha256: string | undefined;
        let totalChunks: number | undefined;

        if (streaming && uploadType === "STORE_LIST") {
          const streamed = await streamUploadStoreListFile(file, (prog) => {
            const detail =
              prog.status === "hashing"
                ? "Computing SHA-256 checksum…"
                : prog.status === "streaming"
                  ? `Streaming chunk ${prog.chunkIndex}/${prog.totalChunks} (${prog.percent}%)`
                  : prog.status === "completing"
                    ? "Verifying checksum & finalizing…"
                    : "Complete";
            setUploading((current) =>
              current.map((item) =>
                item.tempId === tempId
                  ? { ...item, progress: prog.percent, detailText: detail }
                  : item,
              ),
            );
          });
          uploadedFile = streamed.result;
          checksumSha256 = streamed.checksumSha256;
          totalChunks = streamed.totalChunks;
        } else {
          uploadedFile = await uploadAdminFile(uploadType, file, (percent) => {
            setUploading((current) =>
              current.map((item) =>
                item.tempId === tempId
                  ? { ...item, progress: percent, detailText: `Uploading… ${percent}%` }
                  : item,
              ),
            );
          });
        }

        // Persist raw file inside IndexedDB browser cache for PoC
        const cachedInBrowser = await cacheUploadedFileInBrowser(
          uploadedFile.fileId,
          uploadType,
          file,
          checksumSha256,
        );

        const resolvedStores = localStores.length > 0 ? localStores : uploadedFile.stores;
        const resolvedMappings =
          localMappings.length > 0 ? localMappings : uploadedFile.signalSourceMappings;
        const resolvedSources =
          localDataSources.length > 0 ? localDataSources : uploadedFile.dataSourceNames;

        const recordCount =
          uploadedFile.recordCount ??
          (resolvedStores && resolvedStores.length > 0
            ? resolvedStores.length
            : resolvedMappings && resolvedMappings.length > 0
              ? resolvedMappings.length
              : undefined);

        const enrichedMeta: AdminUploadedFile = {
          ...uploadedFile,
          ...(recordCount !== undefined ? { recordCount } : {}),
          ...(checksumSha256 && checksumSha256 !== "unavailable" ? { checksumSha256 } : {}),
          ...(totalChunks !== undefined ? { totalChunks } : {}),
          cachedInBrowser,
        };

        onUploaded(enrichedMeta, {
          stores: resolvedStores,
          mappings: resolvedMappings,
          dataSourceNames: resolvedSources,
        });
      } catch (error) {
        errors.push(`${file.name}: ${getUserErrorMessage(error, "Upload failed.")}`);
      } finally {
        setUploading((current) => current.filter((item) => item.tempId !== tempId));
      }
    }

    setErrorMessage(errors.length > 0 ? errors.join(" ") : null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleRemove = async (fileId: string): Promise<void> => {
    try {
      await deleteAdminFile(uploadType, fileId);
    } catch {
      // Remove locally even if backend copy already expired
    } finally {
      onRemoved(fileId);
    }
  };

  const maxMb = (maxFileSizeBytes / (1024 * 1024)).toFixed(0);

  return (
    <section className={styles.card} aria-labelledby={`admin-upload-title-${uploadType}`}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <div className={styles.titleRow}>
            {stepNumber !== undefined && (
              <span className={styles.stepNum} aria-hidden="true">
                {stepNumber}
              </span>
            )}
            <h2 id={`admin-upload-title-${uploadType}`} className={styles.title}>
              {title}
            </h2>
          </div>
          <p className={styles.subtitle}>{description}</p>
        </div>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {streaming && <Badge tone="info">Chunked Stream</Badge>}
          <Badge tone={files.length > 0 ? "success" : "neutral"}>
            {files.length}/{maxFiles} files
          </Badge>
        </div>
      </div>

      <div
        role="button"
        tabIndex={0}
        className={cn(styles.dropzone, isDragging && styles.dropzoneActive)}
        aria-label={`Upload ${title}`}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          void processFiles(event.dataTransfer.files);
        }}
      >
        <UploadCloud size={15} color="var(--color-primary-600)" aria-hidden="true" />
        <span className={styles.dropText}>Browse or drop files</span>
        <span className={styles.dropMeta}>
          ({allowedExtensions.join(", ")} · up to {maxFiles} files · {maxMb} MB max each)
        </span>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={allowedExtensions.join(",")}
          className={styles.hiddenInput}
          data-testid={`admin-upload-input-${uploadType}`}
          onChange={(event) => void processFiles(event.target.files)}
        />
      </div>

      {errorMessage && <ErrorAlert title="Upload error" message={errorMessage} />}

      {(uploading.length > 0 || files.length > 0) && (
        <ul className={styles.fileList} aria-label={`${title} uploaded files`}>
          {uploading.map((item) => (
            <li key={item.tempId} className={styles.fileRow}>
              <div className={styles.fileInfo}>
                <FileSpreadsheet size={13} color="var(--color-primary-600)" aria-hidden="true" />
                <div className={styles.fileMeta}>
                  <span className={styles.fileName}>{item.fileName}</span>
                  <span className={styles.fileSize}>{item.detailText}</span>
                  <div
                    className={styles.progressTrack}
                    role="progressbar"
                    aria-valuenow={item.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div className={styles.progressFill} style={{ width: `${item.progress}%` }} />
                  </div>
                </div>
              </div>
            </li>
          ))}

          {files.map((file) => (
            <li key={file.fileId} className={styles.fileRow}>
              <div className={styles.fileInfo}>
                <FileSpreadsheet size={13} color="var(--color-accent-600)" aria-hidden="true" />
                <div className={styles.fileMeta}>
                  <span className={styles.fileName}>{file.fileName}</span>
                  <span className={styles.fileSize}>
                    {formatFileSize(file.sizeBytes)}
                    {file.recordCount !== undefined ? ` · ${file.recordCount} rows` : ""}
                    {file.totalChunks !== undefined ? ` · ${file.totalChunks} chunk(s)` : ""}
                    {file.checksumSha256 ? ` · SHA-256: ${file.checksumSha256.slice(0, 8)}…` : ""}
                  </span>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                {file.cachedInBrowser && (
                  <span
                    title="Cached in browser IndexedDB for PoC"
                    style={{ display: "inline-flex", color: "var(--color-success-text)" }}
                  >
                    <ShieldCheck size={12} aria-hidden="true" />
                  </span>
                )}
                <button
                  type="button"
                  className={styles.removeBtn}
                  aria-label={`Remove ${file.fileName} from ${title}`}
                  onClick={() => void handleRemove(file.fileId)}
                >
                  <Trash2 size={13} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
