import { FileSpreadsheet, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { getUserErrorMessage } from "../../../infrastructure/api/api-error";
import { cn } from "../../../shared/lib/cn";
import { formatFileSize } from "../../../shared/lib/format";
import { Badge, ErrorAlert } from "../../../shared/ui";
import { validateUploadFile } from "../../discovery-wizard";
import { deleteAdminFile, uploadAdminFile } from "../api/admin-api";
import {
  parseDataSourceNamesText,
  parseSignalSourceMappingsText,
  readFileTextSafely,
} from "../domain/parse-mappings";
import type {
  AdminUploadedFile,
  AdminUploadType,
  SignalSourceMapping,
} from "../schemas/admin-schemas";
import styles from "./AdminUploadCard.module.css";

const ALLOWED_EXTENSIONS = [".xlsx", ".json", ".csv"] as const;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_FILES = 10;

interface UploadingItem {
  tempId: string;
  fileName: string;
  progress: number;
}

export interface AdminUploadCardProps {
  stepNumber: number;
  uploadType: AdminUploadType;
  title: string;
  description: string;
  files: readonly AdminUploadedFile[];
  onUploaded: (
    file: AdminUploadedFile,
    parsedMappings?: readonly SignalSourceMapping[],
    parsedDataSourceNames?: readonly string[],
  ) => void;
  onRemoved: (fileId: string) => void;
}

export function AdminUploadCard({
  stepNumber,
  uploadType,
  title,
  description,
  files,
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
        allowedExtensions: ALLOWED_EXTENSIONS,
        maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
        currentCount: countSoFar,
        maxFiles: MAX_FILES,
      });

      if (validationError) {
        errors.push(validationError);
        continue;
      }

      countSoFar += 1;
      const tempId = `${uploadType}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setUploading((current) => [...current, { tempId, fileName: file.name, progress: 0 }]);

      try {
        // Parse CSV/JSON locally before upload to populate UI cache immediately if server omits parsed rows
        let localMappings: SignalSourceMapping[] = [];
        let localDataSources: string[] = [];
        if (uploadType === "SIGNAL_SOURCE_MAPPINGS" || uploadType === "DATA_SOURCES") {
          const text = await readFileTextSafely(file);
          if (text) {
            if (uploadType === "SIGNAL_SOURCE_MAPPINGS") {
              localMappings = parseSignalSourceMappingsText(file.name, text);
            } else {
              localDataSources = parseDataSourceNamesText(file.name, text);
            }
          }
        }

        const uploaded = await uploadAdminFile(uploadType, file, (percent) => {
          setUploading((current) =>
            current.map((item) => (item.tempId === tempId ? { ...item, progress: percent } : item)),
          );
        });

        const resolvedMappings =
          localMappings.length > 0 ? localMappings : uploaded.signalSourceMappings;
        const resolvedSources =
          localDataSources.length > 0 ? localDataSources : uploaded.dataSourceNames;

        onUploaded(uploaded, resolvedMappings, resolvedSources);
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
      // Clear from UI cache even if backend copy already expired
    } finally {
      onRemoved(fileId);
    }
  };

  return (
    <section className={styles.card} aria-labelledby={`admin-upload-title-${uploadType}`}>
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <div className={styles.titleRow}>
            <span className={styles.stepNum} aria-hidden="true">
              {stepNumber}
            </span>
            <h2 id={`admin-upload-title-${uploadType}`} className={styles.title}>
              {title}
            </h2>
          </div>
          <p className={styles.subtitle}>{description}</p>
        </div>
        <Badge tone={files.length > 0 ? "success" : "neutral"}>
          {files.length} {files.length === 1 ? "file" : "files"}
        </Badge>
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
        <span className={styles.dropText}>Browse or drop file</span>
        <span className={styles.dropMeta}>({ALLOWED_EXTENSIONS.join(", ")})</span>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ALLOWED_EXTENSIONS.join(",")}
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
                  <span className={styles.fileSize}>Uploading… {item.progress}%</span>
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
                  </span>
                </div>
              </div>
              <button
                type="button"
                className={styles.removeBtn}
                aria-label={`Remove ${file.fileName} from ${title}`}
                onClick={() => void handleRemove(file.fileId)}
              >
                <Trash2 size={13} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
