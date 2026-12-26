import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { isDataSourceUploaded } from "../domain/parse-mappings";
import { removeCachedFileFromBrowser } from "../infrastructure/admin-browser-cache";
import {
  EMPTY_ADMIN_CACHE,
  adminCacheSchema,
  type AdminCacheState,
  type AdminUploadedFile,
  type AdminUploadType,
  type SignalSourceMapping,
  type StoreRecord,
} from "../schemas/admin-schemas";

export const ADMIN_CACHE_STORAGE_KEY = "dairy-admin-cache-v1";

function loadAdminCache(): AdminCacheState {
  try {
    const raw = sessionStorage.getItem(ADMIN_CACHE_STORAGE_KEY);
    if (!raw) return EMPTY_ADMIN_CACHE;
    const parsedJson: unknown = JSON.parse(raw);
    const parsed = adminCacheSchema.safeParse(parsedJson);
    return parsed.success ? parsed.data : EMPTY_ADMIN_CACHE;
  } catch {
    return EMPTY_ADMIN_CACHE;
  }
}

function recomputeDerivedState(
  nextFiles: AdminCacheState["files"],
  previousSelectedStoreNumbers: readonly string[],
): AdminCacheState {
  const storeMap = new Map<string, StoreRecord>();
  for (const storeFile of nextFiles.STORE_LIST) {
    for (const store of storeFile.stores ?? []) {
      const key = store.storeNumber.trim().toLowerCase();
      if (key && !storeMap.has(key)) {
        storeMap.set(key, store);
      }
    }
  }
  const stores = Array.from(storeMap.values());
  const validStoreNumbers = new Set(stores.map((s) => s.storeNumber));
  const selectedStoreNumbers = previousSelectedStoreNumbers.filter((num) =>
    validStoreNumbers.has(num),
  );

  const sourceSet = new Map<string, string>();
  for (const dsFile of nextFiles.DATA_SOURCES) {
    for (const name of dsFile.dataSourceNames ?? []) {
      const key = name.trim().toLowerCase();
      if (key && !sourceSet.has(key)) sourceSet.set(key, name.trim());
    }
  }
  const uploadedDataSourceNames = Array.from(sourceSet.values());

  const signalSourceMappings: SignalSourceMapping[] = [];
  for (const mapFile of nextFiles.SIGNAL_SOURCE_MAPPINGS) {
    for (const row of mapFile.signalSourceMappings ?? []) {
      const matchedStore = row.storeNumber
        ? storeMap.get(row.storeNumber.trim().toLowerCase())
        : undefined;
      signalSourceMappings.push({
        ...row,
        siNo: signalSourceMappings.length + 1,
        ...(row.storeName || matchedStore?.storeName
          ? { storeName: row.storeName ?? matchedStore?.storeName }
          : {}),
        ...(row.storeMarketNetwork || matchedStore?.storeMarketNetwork
          ? { storeMarketNetwork: row.storeMarketNetwork ?? matchedStore?.storeMarketNetwork }
          : {}),
        dataUploaded:
          row.dataUploaded || isDataSourceUploaded(row.dataSourceName, uploadedDataSourceNames),
      });
    }
  }

  return {
    files: nextFiles,
    stores,
    selectedStoreNumbers,
    signalSourceMappings,
    uploadedDataSourceNames,
  };
}

export interface AddUploadedFileExtras {
  stores?: readonly StoreRecord[] | undefined;
  mappings?: readonly SignalSourceMapping[] | undefined;
  dataSourceNames?: readonly string[] | undefined;
}

interface AdminCacheContextValue {
  cache: AdminCacheState;
  addUploadedFile: (
    uploadType: AdminUploadType,
    file: AdminUploadedFile,
    extras?: AddUploadedFileExtras,
  ) => void;
  removeUploadedFile: (uploadType: AdminUploadType, fileId: string) => void;
  setSelectedStoreNumbers: (storeNumbers: string[]) => void;
}

const AdminCacheContext = createContext<AdminCacheContextValue | null>(null);

export function AdminCacheProvider({ children }: PropsWithChildren) {
  const [cache, setCache] = useState<AdminCacheState>(() => loadAdminCache());

  useEffect(() => {
    try {
      sessionStorage.setItem(ADMIN_CACHE_STORAGE_KEY, JSON.stringify(cache));
    } catch {
      // Ignore quota or storage restriction errors
    }
  }, [cache]);

  const addUploadedFile = useCallback(
    (
      uploadType: AdminUploadType,
      file: AdminUploadedFile,
      extras?: AddUploadedFileExtras,
    ) => {
      setCache((current) => {
        const enrichedFile: AdminUploadedFile = {
          ...file,
          ...(extras?.stores && extras.stores.length > 0 ? { stores: [...extras.stores] } : {}),
          ...(extras?.mappings && extras.mappings.length > 0
            ? { signalSourceMappings: [...extras.mappings] }
            : {}),
          ...(extras?.dataSourceNames && extras.dataSourceNames.length > 0
            ? { dataSourceNames: [...extras.dataSourceNames] }
            : {}),
        };

        const existingList = current.files[uploadType];
        const nextFiles = {
          ...current.files,
          [uploadType]: existingList.some((item) => item.fileId === file.fileId)
            ? existingList
            : [...existingList, enrichedFile],
        };

        return recomputeDerivedState(nextFiles, current.selectedStoreNumbers);
      });
    },
    [],
  );

  const removeUploadedFile = useCallback((uploadType: AdminUploadType, fileId: string) => {
    void removeCachedFileFromBrowser(fileId);
    setCache((current) => {
      const nextFiles = {
        ...current.files,
        [uploadType]: current.files[uploadType].filter((item) => item.fileId !== fileId),
      };
      return recomputeDerivedState(nextFiles, current.selectedStoreNumbers);
    });
  }, []);

  const setSelectedStoreNumbers = useCallback((storeNumbers: string[]) => {
    setCache((current) => ({
      ...current,
      selectedStoreNumbers: storeNumbers,
    }));
  }, []);

  const value = useMemo<AdminCacheContextValue>(
    () => ({
      cache,
      addUploadedFile,
      removeUploadedFile,
      setSelectedStoreNumbers,
    }),
    [cache, addUploadedFile, removeUploadedFile, setSelectedStoreNumbers],
  );

  return <AdminCacheContext.Provider value={value}>{children}</AdminCacheContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAdminCache(): AdminCacheContextValue {
  const context = useContext(AdminCacheContext);
  if (!context) {
    throw new Error("useAdminCache must be used within an AdminCacheProvider");
  }
  return context;
}
