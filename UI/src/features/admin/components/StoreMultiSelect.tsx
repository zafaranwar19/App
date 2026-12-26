import { ChevronDown, Search, Store, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "../../../shared/lib/cn";
import { filterStoresByQuery } from "../domain/parse-mappings";
import type { StoreRecord } from "../schemas/admin-schemas";
import styles from "./StoreMultiSelect.module.css";

export interface StoreMultiSelectProps {
  stores: readonly StoreRecord[];
  selectedStoreNumbers: readonly string[];
  onChange: (nextStoreNumbers: string[]) => void;
}

export function StoreMultiSelect({
  stores,
  selectedStoreNumbers,
  onChange,
}: StoreMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (event: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  const filteredStores = useMemo(
    () => filterStoresByQuery(stores, searchQuery),
    [stores, searchQuery],
  );

  const selectedSet = useMemo(() => new Set(selectedStoreNumbers), [selectedStoreNumbers]);

  const selectedRecords = useMemo(
    () => stores.filter((store) => selectedSet.has(store.storeNumber)),
    [stores, selectedSet],
  );

  const toggleStore = (storeNumber: string): void => {
    if (selectedSet.has(storeNumber)) {
      onChange(selectedStoreNumbers.filter((item) => item !== storeNumber));
    } else {
      onChange([...selectedStoreNumbers, storeNumber]);
    }
  };

  const selectAllVisible = (): void => {
    const merged = new Set(selectedStoreNumbers);
    for (const store of filteredStores) {
      merged.add(store.storeNumber);
    }
    onChange(Array.from(merged));
  };

  const unselectAll = (): void => {
    if (!searchQuery.trim()) {
      onChange([]);
      return;
    }
    const visibleIds = new Set(filteredStores.map((store) => store.storeNumber));
    onChange(selectedStoreNumbers.filter((id) => !visibleIds.has(id)));
  };

  return (
    <div className={styles.wrapper} ref={containerRef}>
      <div className={styles.labelRow}>
        <span className={styles.title}>Select Available Stores</span>
        <span className={styles.hint}>
          {stores.length === 0
            ? "Upload a store list above to populate this dropdown"
            : `${selectedStoreNumbers.length} of ${stores.length} selected`}
        </span>
      </div>

      <div className={styles.dropdown}>
        <button
          type="button"
          className={styles.trigger}
          disabled={stores.length === 0}
          aria-expanded={isOpen}
          aria-controls={menuId}
          aria-label="Select stores from uploaded store list"
          onClick={() => setIsOpen((prev) => !prev)}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0 }}>
            <Store size={13} color="var(--color-primary-600)" aria-hidden="true" />
            <span className={styles.triggerText}>
              {stores.length === 0
                ? "No stores uploaded yet"
                : selectedStoreNumbers.length === 0
                  ? "Select stores by number, name, or market network…"
                  : `${selectedStoreNumbers.length} store(s) selected`}
            </span>
          </span>
          <ChevronDown size={13} aria-hidden="true" />
        </button>

        {isOpen && (
          <div id={menuId} className={styles.menu} role="dialog" aria-label="Store selector">
            <div className={styles.toolbar}>
              <div className={styles.searchWrap}>
                <Search size={12} className={styles.searchIcon} aria-hidden="true" />
                <input
                  type="search"
                  autoFocus
                  className={styles.searchInput}
                  aria-label="Search stores by number, name, or market network"
                  placeholder="Search store_number, store_name, or market network…"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </div>

              <div className={styles.bulkRow}>
                <span className={styles.hint}>
                  Showing {filteredStores.length} of {stores.length}
                </span>
                <div className={styles.bulkBtns}>
                  <button
                    type="button"
                    className={styles.bulkBtn}
                    onClick={selectAllVisible}
                    disabled={filteredStores.length === 0}
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    className={styles.bulkBtn}
                    onClick={unselectAll}
                    disabled={selectedStoreNumbers.length === 0}
                  >
                    Unselect
                  </button>
                </div>
              </div>
            </div>

            {filteredStores.length === 0 ? (
              <p className={styles.empty}>No stores match "{searchQuery}".</p>
            ) : (
              <ul className={styles.list}>
                {filteredStores.map((store) => {
                  const isChecked = selectedSet.has(store.storeNumber);
                  return (
                    <li key={store.storeNumber}>
                      <label className={cn(styles.option, isChecked && styles.optionSelected)}>
                        <input
                          type="checkbox"
                          className={styles.checkbox}
                          checked={isChecked}
                          onChange={() => toggleStore(store.storeNumber)}
                        />
                        <span className={styles.optionText}>
                          <span className={styles.optionPrimary}>
                            {store.storeNumber} — {store.storeName}
                          </span>
                          <span className={styles.optionMeta}>{store.storeMarketNetwork}</span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {selectedRecords.length > 0 && (
        <ul className={styles.chips} aria-label="Selected stores">
          {selectedRecords.map((store) => (
            <li key={store.storeNumber} className={styles.chip}>
              <span>
                {store.storeNumber} · {store.storeName}
              </span>
              <button
                type="button"
                className={styles.chipRemove}
                aria-label={`Remove store ${store.storeNumber}`}
                onClick={() => toggleStore(store.storeNumber)}
              >
                <X size={11} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
