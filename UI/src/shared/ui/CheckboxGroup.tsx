import { useId, useMemo, useState } from "react";
import { cn } from "../lib/cn";
import styles from "./CheckboxGroup.module.css";

export interface CheckboxOption {
  readonly id: string;
  readonly label: string;
  readonly description?: string | undefined;
}

export interface CheckboxGroupProps {
  legend: string;
  options: readonly CheckboxOption[];
  selectedValues: readonly string[];
  onChange: (nextValues: string[]) => void;
  required?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  error?: string | undefined;
  disabled?: boolean;
}

export function CheckboxGroup({
  legend,
  options,
  selectedValues,
  onChange,
  required = false,
  searchable = false,
  searchPlaceholder = "Filter options…",
  emptyMessage = "No options available.",
  error,
  disabled = false,
}: CheckboxGroupProps) {
  const baseId = useId();
  const [filterText, setFilterText] = useState("");

  const filteredOptions = useMemo(() => {
    const query = filterText.trim().toLowerCase();
    if (!query) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(query) ||
        (opt.description?.toLowerCase().includes(query) ?? false),
    );
  }, [options, filterText]);

  const selectedSet = useMemo(() => new Set(selectedValues), [selectedValues]);

  const toggle = (id: string): void => {
    if (selectedSet.has(id)) {
      onChange(selectedValues.filter((value) => value !== id));
    } else {
      onChange([...selectedValues, id]);
    }
  };

  const selectAllVisible = (): void => {
    const merged = new Set(selectedValues);
    for (const opt of filteredOptions) merged.add(opt.id);
    onChange(Array.from(merged));
  };

  const clearSelection = (): void => {
    if (!filterText.trim()) {
      onChange([]);
      return;
    }
    const visibleIds = new Set(filteredOptions.map((opt) => opt.id));
    onChange(selectedValues.filter((value) => !visibleIds.has(value)));
  };

  const errorId = error ? `${baseId}-error` : undefined;

  return (
    <fieldset className={styles.fieldset} disabled={disabled} aria-describedby={errorId}>
      <div className={styles.header}>
        <legend className={styles.legend}>
          {legend}
          {required && (
            <span className={styles.required} aria-hidden="true">
              *
            </span>
          )}
          <span className={styles.count}>({selectedValues.length} selected)</span>
        </legend>
        {options.length > 0 && (
          <div className={styles.bulkActions}>
            <button
              type="button"
              className={styles.bulkBtn}
              onClick={selectAllVisible}
              disabled={disabled || filteredOptions.length === 0}
            >
              Select all
            </button>
            <button
              type="button"
              className={styles.bulkBtn}
              onClick={clearSelection}
              disabled={disabled || selectedValues.length === 0}
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {searchable && options.length > 6 && (
        <input
          type="search"
          aria-label={`Filter ${legend}`}
          className={styles.searchInput}
          placeholder={searchPlaceholder}
          value={filterText}
          onChange={(event) => setFilterText(event.target.value)}
        />
      )}

      {options.length === 0 ? (
        <p className={styles.emptyText}>{emptyMessage}</p>
      ) : filteredOptions.length === 0 ? (
        <p className={styles.emptyText}>No options match "{filterText}".</p>
      ) : (
        <div className={styles.grid}>
          {filteredOptions.map((option) => {
            const isChecked = selectedSet.has(option.id);
            const checkboxId = `${baseId}-${option.id}`;
            return (
              <label
                key={option.id}
                htmlFor={checkboxId}
                className={cn(styles.option, isChecked && styles.optionSelected)}
              >
                <input
                  id={checkboxId}
                  type="checkbox"
                  className={styles.checkbox}
                  checked={isChecked}
                  onChange={() => toggle(option.id)}
                />
                <span className={styles.optionText}>
                  <span className={styles.optionLabel}>{option.label}</span>
                  {option.description && (
                    <span className={styles.optionMeta}>{option.description}</span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      )}

      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
