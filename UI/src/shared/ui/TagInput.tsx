import { Plus, X } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { Button } from "./Button";
import styles from "./TagInput.module.css";

export interface TagOption {
  readonly id: string;
  readonly label: string;
}

export interface TagInputProps {
  label: string;
  suggestions?: readonly TagOption[];
  values: readonly string[];
  onChange: (nextValues: string[]) => void;
  allowCustom?: boolean;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
  hint?: string | undefined;
  error?: string | undefined;
}

export function TagInput({
  label,
  suggestions = [],
  values,
  onChange,
  allowCustom = true,
  placeholder = "Type a value and press Enter…",
  required = false,
  maxLength = 120,
  hint,
  error,
}: TagInputProps) {
  const inputId = useId();
  const [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const normalizedValues = useMemo(() => new Set(values.map((v) => v.toLowerCase())), [values]);

  const availableSuggestions = useMemo(() => {
    const query = draft.trim().toLowerCase();
    return suggestions.filter((opt) => {
      if (normalizedValues.has(opt.label.toLowerCase()) || normalizedValues.has(opt.id.toLowerCase())) {
        return false;
      }
      if (!query) return true;
      return opt.label.toLowerCase().includes(query);
    });
  }, [suggestions, draft, normalizedValues]);

  const addValue = (rawValue: string): void => {
    const cleaned = rawValue.trim();
    if (!cleaned) return;
    if (cleaned.length > maxLength) {
      setLocalError(`Entries must be ${maxLength} characters or fewer.`);
      return;
    }

    const exactSuggestion = suggestions.find(
      (opt) => opt.label.toLowerCase() === cleaned.toLowerCase() || opt.id.toLowerCase() === cleaned.toLowerCase(),
    );

    if (!allowCustom && !exactSuggestion) {
      setLocalError("Please choose an item from the suggested list.");
      return;
    }

    const valueToAdd = exactSuggestion ? exactSuggestion.label : cleaned;
    if (normalizedValues.has(valueToAdd.toLowerCase())) {
      setDraft("");
      setLocalError(null);
      return;
    }

    onChange([...values, valueToAdd]);
    setDraft("");
    setLocalError(null);
  };

  const removeValue = (value: string): void => {
    onChange(values.filter((item) => item !== value));
  };

  const displayedError = localError ?? error;

  return (
    <div className={styles.wrapper}>
      <div className={styles.labelRow}>
        <label htmlFor={inputId} className={styles.label}>
          {label}
          {required && (
            <span className={styles.required} aria-hidden="true">
              *
            </span>
          )}
          <span className={styles.count}>({values.length} added)</span>
        </label>
        {hint && <span className={styles.hint}>{hint}</span>}
      </div>

      <div className={styles.inputRow}>
        <input
          id={inputId}
          type="text"
          className={styles.input}
          value={draft}
          placeholder={placeholder}
          aria-invalid={Boolean(displayedError) || undefined}
          onChange={(event) => {
            setDraft(event.target.value);
            if (localError) setLocalError(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addValue(draft);
            }
          }}
        />
        <Button
          variant="secondary"
          onClick={() => addValue(draft)}
          leftIcon={<Plus size={16} aria-hidden="true" />}
        >
          Add
        </Button>
      </div>

      {values.length > 0 && (
        <ul className={styles.tags} aria-label={`Selected ${label}`}>
          {values.map((value) => (
            <li key={value} className={styles.tag}>
              <span>{value}</span>
              <button
                type="button"
                className={styles.removeBtn}
                onClick={() => removeValue(value)}
                aria-label={`Remove ${value} from ${label}`}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {availableSuggestions.length > 0 && (
        <div className={styles.suggestions}>
          <span className={styles.suggestionsLabel}>Suggested:</span>
          {availableSuggestions.slice(0, 12).map((suggestion) => (
            <button
              key={suggestion.id}
              type="button"
              className={styles.suggestionBtn}
              onClick={() => addValue(suggestion.label)}
            >
              <Plus size={12} aria-hidden="true" />
              <span>{suggestion.label}</span>
            </button>
          ))}
        </div>
      )}

      {displayedError && (
        <p className={styles.error} role="alert">
          {displayedError}
        </p>
      )}
    </div>
  );
}
