import { ChevronDown, ChevronRight, Search, Table2 } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { cn } from "../../../shared/lib/cn";
import { Badge } from "../../../shared/ui";
import { filterMappingsByQuery } from "../domain/parse-mappings";
import type { SignalSourceMapping } from "../schemas/admin-schemas";
import styles from "./SignalSourceMappingsTable.module.css";

export interface SignalSourceMappingsTableProps {
  mappings: readonly SignalSourceMapping[];
  selectedStoreNumbers?: readonly string[];
}

export function SignalSourceMappingsTable({
  mappings,
  selectedStoreNumbers = [],
}: SignalSourceMappingsTableProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterBySelectedStores, setFilterBySelectedStores] = useState(false);
  const panelId = useId();

  const selectedStoreSet = useMemo(
    () => new Set(selectedStoreNumbers.map((num) => num.toLowerCase())),
    [selectedStoreNumbers],
  );

  const visibleMappings = useMemo(
    () =>
      filterMappingsByQuery(
        mappings,
        searchQuery,
        filterBySelectedStores && selectedStoreSet.size > 0 ? selectedStoreSet : undefined,
      ),
    [mappings, searchQuery, filterBySelectedStores, selectedStoreSet],
  );

  return (
    <section className={styles.panel} aria-label="Uploaded data-source and signal mappings">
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
          <span>Store, Signal & Data-Source Mappings</span>
        </button>

        <div className={styles.headerMeta}>
          <Badge tone={visibleMappings.length > 0 ? "info" : "neutral"}>
            {visibleMappings.length} {visibleMappings.length === 1 ? "row" : "rows"}
          </Badge>
        </div>
      </div>

      {isExpanded && (
        <div id={panelId}>
          {mappings.length > 0 && (
            <div className={styles.searchBar}>
              <div className={styles.searchWrap}>
                <Search size={12} className={styles.searchIcon} aria-hidden="true" />
                <input
                  type="search"
                  className={styles.searchInput}
                  aria-label="Search mappings by store number, store name, signal, or data source"
                  placeholder="Search store_number, store_name, signal, or data-source…"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>

              {selectedStoreNumbers.length > 0 && (
                <label className={styles.filterToggle}>
                  <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={filterBySelectedStores}
                    onChange={(event) => setFilterBySelectedStores(event.target.checked)}
                  />
                  <span>Selected stores only ({selectedStoreNumbers.length})</span>
                </label>
              )}
            </div>
          )}

          {mappings.length === 0 ? (
            <div className={styles.emptyBody}>
              No data-source and signal mappings uploaded yet. Upload a mapping Excel or CSV file
              to preview and search rows here.
            </div>
          ) : visibleMappings.length === 0 ? (
            <div className={styles.emptyBody}>
              No mappings match your current search or store filter.
            </div>
          ) : (
            <div
              className={styles.scrollContainer}
              role="region"
              aria-label="Scrollable store, signal, and data-source mappings table"
              tabIndex={0}
            >
              <table className={styles.table}>
                <caption className="sr-only">
                  Searchable mappings of store_number, store_name, signal, and data-source
                </caption>
                <thead>
                  <tr>
                    <th scope="col">store_number</th>
                    <th scope="col">store_name</th>
                    <th scope="col">signal</th>
                    <th scope="col">data-source</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleMappings.map((row, index) => (
                    <tr
                      key={`${row.storeNumber ?? "ALL"}-${row.signalName}-${row.dataSourceName}-${index}`}
                    >
                      <td>
                        {row.storeNumber ? (
                          row.storeNumber
                        ) : (
                          <span className={styles.allStores}>All</span>
                        )}
                      </td>
                      <td>
                        {row.storeName ? (
                          row.storeName
                        ) : (
                          <span className={styles.allStores}>—</span>
                        )}
                      </td>
                      <td>
                        <strong>{row.signalName}</strong>
                      </td>
                      <td>
                        <Badge tone={/graph api/i.test(row.dataSourceName) ? "info" : "neutral"}>
                          {row.dataSourceName}
                        </Badge>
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
