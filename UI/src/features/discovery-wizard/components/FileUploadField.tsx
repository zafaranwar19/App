import { FileSpreadsheet, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { getUserErrorMessage } from "../../../infrastructure/api/api-error";
import { cn } from "../../../shared/lib/cn";
import { formatFileSize } from "../../../shared/lib/format";
import { ErrorAlert } from "../../../shared/ui";
import { deleteDiscoveryFile, uploadDiscoveryFile } from "../api/discovery-options-api";
import { validateUploadFile } from "../domain/discovery-rules";
import type { UploadedFileRef } from "../schemas/discovery-options-schemas";
import styles from "./FileUploadField.module.css";

interface UploadingItem {
  tempId: string;
  fileName: string;
  sizeBytes: number;
  progress: number;
}

export interface FileUploadFieldProps {
  files: readonly UploadedFileRef[];
  allowedExtensions: readonly string[];
  maxFileSizeBytes: number;
  maxFiles: number;
  onFileUploaded: (file: UploadedFileRef) => void;
  onFileRemoved: (fileId: string) => void;
}

export function FileUploadField({
  files,
  allowedExtensions,
  maxFileSizeBytes,
  maxFiles,
  onFileUploaded,
  onFileRemoved,
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState<UploadingItem[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  const processFiles = async (selected: FileList | null): Promise<void> => {
    if (!selected || selected.length === 0) return;

    const newErrors: string[] = [];
    let countSoFar = files.length + uploading.length;

    for (const file of Array.from(selected)) {
      const validationError = validateUploadFile(file, {
        allowedExtensions,
        maxFileSizeBytes,
        currentCount: countSoFar,
        maxFiles,
      });

      if (validationError) {
        newErrors.push(validationError);
        continue;
      }

      countSoFar += 1;
      const tempId = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setUploading((current) => [
        ...current,
        { tempId, fileName: file.name, sizeBytes: file.size, progress: 0 },
      ]);

      try {
        const uploaded = await uploadDiscoveryFile(file, (percent) => {
          setUploading((current) =>
            current.map((item) => (item.tempId === tempId ? { ...item, progress: percent } : item)),
          );
        });
        onFileUploaded(uploaded);
      } catch (error) {
        newErrors.push(`${file.name}: ${getUserErrorMessage(error, "Upload failed.")}`);
      } finally {
        setUploading((current) => current.filter((item) => item.tempId !== tempId));
      }
    }

    setErrors(newErrors);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleRemove = async (fileId: string): Promise<void> => {
    try {
      await deleteDiscoveryFile(fileId);
    } catch {
      // Remove reference from draft even if backend copy already expired
    } finally {
      onFileRemoved(fileId);
    }
  };

  const maxMb = (maxFileSizeBytes / (1024 * 1024)).toFixed(0);

  return (
    <div className={styles.container}>
      <div
        role="button"
        tabIndex={0}
        className={cn(styles.dropzone, isDragging && styles.dropzoneActive)}
        aria-label={`Upload supporting files (${allowedExtensions.join(", ")})`}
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
        <div className={styles.iconCircle} aria-hidden="true">
          <UploadCloud size={22} />
        </div>
        <span className={styles.primaryText}>Click to browse or drag and drop files here</span>
        <span className={styles.metaText}>
          Supported formats: {allowedExtensions.join(", ")} · Max {maxMb} MB per file · Up to{" "}
          {maxFiles} files
        </span>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={allowedExtensions.join(",")}
          className={styles.hiddenInput}
          data-testid="discovery-file-input"
          onChange={(event) => void processFiles(event.target.files)}
        />
      </div>

      {errors.length > 0 && (
        <ErrorAlert
          title="Some files could not be uploaded"
          message={errors.join(" ")}
        />
      )}

      {(uploading.length > 0 || files.length > 0) && (
        <ul className={styles.fileList} aria-label="Uploaded files">
          {uploading.map((item) => (
            <li key={item.tempId} className={styles.fileRow}>
              <div className={styles.fileInfo}>
                <FileSpreadsheet size={18} aria-hidden="true" color="var(--color-primary-600)" />
                <div className={styles.fileMeta}>
                  <span className={styles.fileName}>{item.fileName}</span>
                  <span className={styles.fileSize}>
                    Uploading… {item.progress}% · {formatFileSize(item.sizeBytes)}
                  </span>
                  <div
                    className={styles.progressTrack}
                    role="progressbar"
                    aria-valuenow={item.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Uploading ${item.fileName}`}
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
                <FileSpreadsheet size={18} aria-hidden="true" color="var(--color-accent-600)" />
                <div className={styles.fileMeta}>
                  <span className={styles.fileName}>{file.fileName}</span>
                  <span className={styles.fileSize}>{formatFileSize(file.sizeBytes)}</span>
                </div>
              </div>
              <button
                type="button"
                className={styles.removeBtn}
                aria-label={`Remove file ${file.fileName}`}
                onClick={() => void handleRemove(file.fileId)}
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className={styles.securityNote}>
        Files are validated in the browser for quick feedback and independently verified, scanned,
        and stored securely by the backend.
      </p>
    </div>
  );
}
