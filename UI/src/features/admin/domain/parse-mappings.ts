import type { SignalSourceMapping } from "../schemas/admin-schemas";

function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function pickField(record: Record<string, unknown>, aliases: readonly string[]): string {
  const entries = Object.entries(record);
  for (const alias of aliases) {
    const target = normalizeKey(alias);
    const match = entries.find(([key]) => normalizeKey(key) === target);
    if (match && match[1] !== null && match[1] !== undefined) {
      const str = String(match[1]).trim();
      if (str) return str;
    }
  }
  return "";
}

function pickBoolean(record: Record<string, unknown>, aliases: readonly string[]): boolean {
  const raw = pickField(record, aliases).toLowerCase();
  return raw === "true" || raw === "yes" || raw === "1" || raw === "y" || raw === "uploaded";
}

function rowsToMappings(rows: readonly Record<string, unknown>[]): SignalSourceMapping[] {
  const mappings: SignalSourceMapping[] = [];

  for (const row of rows) {
    const signalName = pickField(row, ["Signal_Name", "signalName", "signal_name", "signal"]);
    const dataSourceName = pickField(row, [
      "DataSource_Name",
      "dataSourceName",
      "data_source_name",
      "datasource",
      "source",
    ]);
    if (!signalName || !dataSourceName) continue;

    const rawSiNo = Number(pickField(row, ["SI.No.", "Sl.No.", "siNo", "slNo", "sno", "id"]));
    const siNo = Number.isInteger(rawSiNo) && rawSiNo > 0 ? rawSiNo : mappings.length + 1;
    const dataUploaded = pickBoolean(row, ["dataUploaded", "data_uploaded", "uploaded", "hasData"]);

    mappings.push({
      siNo,
      signalName,
      dataSourceName,
      dataUploaded,
    });
  }

  return mappings;
}

function rowsToDataSourceNames(rows: readonly Record<string, unknown>[]): string[] {
  const seen = new Set<string>();
  const names: string[] = [];

  for (const row of rows) {
    const name = pickField(row, [
      "DataSource_Name",
      "dataSourceName",
      "data_source_name",
      "datasource",
      "source_name",
      "source",
      "name",
    ]);
    if (!name) continue;
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      names.push(name);
    }
  }

  return names;
}

function parseCsvToRecords(text: string): Record<string, unknown>[] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) return [];
  const headerLine = lines[0];
  if (!headerLine) return [];
  const headers = splitCsvLine(headerLine);

  return lines.slice(1).map((line) => {
    const values = splitCsvLine(line);
    const row: Record<string, unknown> = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] ?? "";
    });
    return row;
  });
}

function parseJsonToRecords(text: string): Record<string, unknown>[] {
  try {
    const parsed: unknown = JSON.parse(text);
    const arr = Array.isArray(parsed)
      ? parsed
      : typeof parsed === "object" && parsed !== null
        ? Object.values(parsed).find((val) => Array.isArray(val))
        : undefined;

    if (!Array.isArray(arr)) return [];
    return arr.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null);
  } catch {
    return [];
  }
}

export function parseSignalSourceMappingsText(
  fileName: string,
  text: string,
): SignalSourceMapping[] {
  const lower = fileName.toLowerCase();
  const records = lower.endsWith(".json") ? parseJsonToRecords(text) : parseCsvToRecords(text);
  return rowsToMappings(records);
}

export function parseDataSourceNamesText(fileName: string, text: string): string[] {
  const lower = fileName.toLowerCase();
  const records = lower.endsWith(".json") ? parseJsonToRecords(text) : parseCsvToRecords(text);
  return rowsToDataSourceNames(records);
}

export function isDataSourceUploaded(
  dataSourceName: string,
  uploadedDataSourceNames: readonly string[],
): boolean {
  const target = dataSourceName.trim().toLowerCase();
  return uploadedDataSourceNames.some((name) => name.trim().toLowerCase() === target);
}

export async function readFileTextSafely(file: File): Promise<string | null> {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith(".csv") && !lower.endsWith(".json")) {
    return null;
  }
  if (typeof file.text === "function") {
    return file.text();
  }
  return new Promise<string | null>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsText(file);
  });
}
