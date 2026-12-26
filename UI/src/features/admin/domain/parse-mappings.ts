import type { SignalSourceMapping, StoreRecord } from "../schemas/admin-schemas";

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
    return arr.filter(
      (item): item is Record<string, unknown> => typeof item === "object" && item !== null,
    );
  } catch {
    return [];
  }
}

export function parseStoreListText(fileName: string, text: string): StoreRecord[] {
  const lower = fileName.toLowerCase();
  const records = lower.endsWith(".json") ? parseJsonToRecords(text) : parseCsvToRecords(text);
  const seen = new Set<string>();
  const stores: StoreRecord[] = [];

  for (const row of records) {
    const storeNumber = pickField(row, [
      "store_number",
      "storeNumber",
      "store_id",
      "storeId",
      "store_no",
    ]);
    const storeName = pickField(row, ["store_name", "storeName", "name"]);
    const storeMarketNetwork = pickField(row, [
      "store_market_network",
      "storeMarketNetwork",
      "market_network",
      "marketNetwork",
      "network",
    ]);

    if (!storeNumber || !storeName) continue;
    const dedupeKey = storeNumber.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    stores.push({
      storeNumber,
      storeName,
      storeMarketNetwork: storeMarketNetwork || "Unspecified Network",
    });
  }

  return stores;
}

export function parseSignalSourceMappingsText(
  fileName: string,
  text: string,
): SignalSourceMapping[] {
  const lower = fileName.toLowerCase();
  const records = lower.endsWith(".json") ? parseJsonToRecords(text) : parseCsvToRecords(text);
  const mappings: SignalSourceMapping[] = [];

  for (const row of records) {
    const signalName = pickField(row, ["Signal_Name", "signalName", "signal_name", "signal"]);
    const dataSourceName = pickField(row, [
      "DataSource_Name",
      "dataSourceName",
      "data_source_name",
      "data_source",
      "dataSource",
      "datasource",
      "source",
    ]);
    if (!signalName || !dataSourceName) continue;

    const storeNumber = pickField(row, ["store_number", "storeNumber", "store_id", "store_no"]);
    const storeName = pickField(row, ["store_name", "storeName"]);
    const storeMarketNetwork = pickField(row, [
      "store_market_network",
      "storeMarketNetwork",
      "market_network",
    ]);

    const rawSiNo = Number(pickField(row, ["SI.No.", "Sl.No.", "siNo", "slNo", "sno", "id"]));
    const siNo = Number.isInteger(rawSiNo) && rawSiNo > 0 ? rawSiNo : mappings.length + 1;
    const dataUploaded = pickBoolean(row, ["dataUploaded", "data_uploaded", "uploaded", "hasData"]);

    mappings.push({
      siNo,
      signalName,
      dataSourceName,
      dataUploaded,
      ...(storeNumber ? { storeNumber } : {}),
      ...(storeName ? { storeName } : {}),
      ...(storeMarketNetwork ? { storeMarketNetwork } : {}),
    });
  }

  return mappings;
}

export function parseDataSourceNamesText(fileName: string, text: string): string[] {
  const lower = fileName.toLowerCase();
  const records = lower.endsWith(".json") ? parseJsonToRecords(text) : parseCsvToRecords(text);
  const seen = new Set<string>();
  const names: string[] = [];

  for (const row of records) {
    const name = pickField(row, [
      "DataSource_Name",
      "dataSourceName",
      "data_source_name",
      "data_source",
      "dataSource",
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

export function filterStoresByQuery(
  stores: readonly StoreRecord[],
  query: string,
): StoreRecord[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...stores];
  return stores.filter(
    (store) =>
      store.storeNumber.toLowerCase().includes(normalized) ||
      store.storeName.toLowerCase().includes(normalized) ||
      store.storeMarketNetwork.toLowerCase().includes(normalized),
  );
}

export function filterMappingsByQuery(
  mappings: readonly SignalSourceMapping[],
  query: string,
  restrictToStoreNumbers?: ReadonlySet<string>,
): SignalSourceMapping[] {
  const normalized = query.trim().toLowerCase();
  return mappings.filter((row) => {
    if (restrictToStoreNumbers && restrictToStoreNumbers.size > 0) {
      if (row.storeNumber && !restrictToStoreNumbers.has(row.storeNumber.toLowerCase())) {
        return false;
      }
    }

    if (!normalized) return true;
    return (
      (row.storeNumber?.toLowerCase().includes(normalized) ?? false) ||
      (row.storeName?.toLowerCase().includes(normalized) ?? false) ||
      (row.storeMarketNetwork?.toLowerCase().includes(normalized) ?? false) ||
      row.signalName.toLowerCase().includes(normalized) ||
      row.dataSourceName.toLowerCase().includes(normalized)
    );
  });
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
