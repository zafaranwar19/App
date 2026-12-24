import { ChevronDown, ChevronRight, Table2 } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "../../../shared/lib/cn";
import { Badge } from "../../../shared/ui";
import type { SignalSourceMapping } from "../schemas/admin-schemas";
import styles from "./SignalSourceMappingsTable.module.css";

export interface SignalSourceMappingsTableProps {
  mappings: readonly SignalSourceMapping[];
}

export function SignalSourceMappingsTable({ mappings }: SignalSourceMappingsTableProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const panelId = useId();

  const uploadedCount = mappings.filter((row) => row.dataUploaded).length;

  return (
    <section className={styles.panel} aria-label="Uploaded signal to source mappings">
      <div className={cn(styles.toggleHeader, !isExpanded && styles.toggleHeaderCollapsed)}>
        <button
          type="button"
          className={styles.toggleBtn}
          aria-expanded={isExpanded}
          aria-controls={panelId}
          onClick={() => setIsExpanded((prev) => !prev)}
        >
          {isExpanded ? (
            <ChevronDown size={14} aria-hidden="true" />
          ) : (
            <ChevronRight size={14} aria-hidden="true" />
          )}
          <Table2 size={14} color="var(--color-primary-600)" aria-hidden="true" />
          <span>Signal to Source Mappings</span>
        </button>

        <div className={styles.headerMeta}>
          <Badge tone={mappings.length > 0 ? "info" : "neutral"}>
            {mappings.length} {mappings.length === 1 ? "row" : "rows"}
          </Badge>
          {mappings.length > 0 && (
            <Badge tone={uploadedCount === mappings.length ? "success" : "warning"}>
              {uploadedCount}/{mappings.length} uploaded
            </Badge>
          )}
        </div>
      </div>

      {isExpanded && (
        <div id={panelId}>
          {mappings.length === 0 ? (
            <div className={styles.emptyBody}>
              No signal to source mappings cached yet. Upload a CSV, JSON, or XLSX file under option
              3 to preview mappings here.
            </div>
          ) : (
            <div
              className={styles.scrollContainer}
              role="region"
              aria-label="Scrollable signal to source mappings table"
              tabIndex={0}
            >
              <table className={styles.table}>
                <caption className="sr-only">
                  Cached signal to data source mappings and upload status
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className={styles.siCol}>
                      SI.No.
                    </th>
                    <th scope="col">Signal_Name</th>
                    <th scope="col">DataSource_Name</th>
                    <th scope="col">Data Uploaded</th>
                  </tr>
                </thead>
                <tbody>
                  {mappings.map((row, index) => (
                    <tr key={`${row.siNo}-${row.signalName}-${row.dataSourceName}-${index}`}>
                      <td className={cn(styles.siCol, "tabular-nums")}>{index + 1}</td>
                      <td>
                        <strong>{row.signalName}</strong>
                      </td>
                      <td>{row.dataSourceName}</td>
                      <td>
                        <label className={styles.statusCell}>
                          <input
                            type="checkbox"
                            className={styles.checkbox}
                            checked={row.dataUploaded}
                            readOnly
                            aria-label={`Data uploaded for ${row.dataSourceName}`}
                          />
                          <span
                            className={
                              row.dataUploaded
                                ? styles.statusTextUploaded
                                : styles.statusTextPending
                            }
                          >
                            {row.dataUploaded ? "Uploaded" : "Pending"}
                          </span>
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
