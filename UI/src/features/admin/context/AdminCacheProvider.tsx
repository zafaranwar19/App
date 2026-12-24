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
import {
  EMPTY_ADMIN_CACHE,
  adminCacheSchema,
  type AdminCacheState,
  type AdminUploadedFile,
  type AdminUploadType,
  type SignalSourceMapping,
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

function mergeMappingsWithDataSources(
  mappings: readonly SignalSourceMapping[],
  uploadedDataSourceNames: readonly string[],
): SignalSourceMapping[] {
  return mappings.map((row, index) => ({
    ...row,
    siNo: row.siNo || index + 1,
    dataUploaded: row.dataUploaded || isDataSourceUploaded(row.dataSourceName, uploadedDataSourceNames),
  }));
}

interface AdminCacheContextValue {
  cache: AdminCacheState;
  addUploadedFile: (
    uploadType: AdminUploadType,
    file: AdminUploadedFile,
    parsedMappings?: readonly SignalSourceMapping[],
    parsedDataSourceNames?: readonly string[],
  ) => void;
  removeUploadedFile: (uploadType: AdminUploadType, fileId: string) => void;
  clearMappingsCache: () => void;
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
      parsedMappings?: readonly SignalSourceMapping[],
      parsedDataSourceNames?: readonly string[],
    ) => {
      setCache((current) => {
        const enrichedFile: AdminUploadedFile = {
          ...file,
          ...(parsedMappings && parsedMappings.length > 0
            ? { signalSourceMappings: [...parsedMappings] }
            : {}),
          ...(parsedDataSourceNames && parsedDataSourceNames.length > 0
            ? { dataSourceNames: [...parsedDataSourceNames] }
            : {}),
        };

        const existingList = current.files[uploadType];
        const nextFiles = {
          ...current.files,
          [uploadType]: existingList.some((item) => item.fileId === file.fileId)
            ? existingList
            : [...existingList, enrichedFile],
        };

        // Recompute uploaded DataSource names from all cached DATA_SOURCES files
        const sourceSet = new Map<string, string>();
        for (const dsFile of nextFiles.DATA_SOURCES) {
          for (const name of dsFile.dataSourceNames ?? []) {
            const key = name.trim().toLowerCase();
            if (key && !sourceSet.has(key)) sourceSet.set(key, name.trim());
          }
        }
        const nextDataSourceNames = Array.from(sourceSet.values());

        // Recompute Signal -> DataSource mappings from all cached SIGNAL_SOURCE_MAPPINGS files
        const combinedMappings: SignalSourceMapping[] = [];
        for (const mapFile of nextFiles.SIGNAL_SOURCE_MAPPINGS) {
          for (const row of mapFile.signalSourceMappings ?? []) {
            combinedMappings.push({
              ...row,
              siNo: combinedMappings.length + 1,
            });
          }
        }

        const nextMappings = mergeMappingsWithDataSources(combinedMappings, nextDataSourceNames);

        return {
          files: nextFiles,
          signalSourceMappings: nextMappings,
          uploadedDataSourceNames: nextDataSourceNames,
        };
      });
    },
    [],
  );

  const removeUploadedFile = useCallback((uploadType: AdminUploadType, fileId: string) => {
    setCache((current) => {
      const nextFiles = {
        ...current.files,
        [uploadType]: current.files[uploadType].filter((item) => item.fileId !== fileId),
      };

      const sourceSet = new Map<string, string>();
      for (const dsFile of nextFiles.DATA_SOURCES) {
        for (const name of dsFile.dataSourceNames ?? []) {
          const key = name.trim().toLowerCase();
          if (key && !sourceSet.has(key)) sourceSet.set(key, name.trim());
        }
      }
      const nextDataSourceNames = Array.from(sourceSet.values());

      const combinedMappings: SignalSourceMapping[] = [];
      for (const mapFile of nextFiles.SIGNAL_SOURCE_MAPPINGS) {
        for (const row of mapFile.signalSourceMappings ?? []) {
          combinedMappings.push({
            ...row,
            siNo: combinedMappings.length + 1,
          });
        }
      }

      return {
        files: nextFiles,
        signalSourceMappings: mergeMappingsWithDataSources(combinedMappings, nextDataSourceNames),
        uploadedDataSourceNames: nextDataSourceNames,
      };
    });
  }, []);

  const clearMappingsCache = useCallback(() => {
    setCache((current) => ({
      ...current,
      files: {
        ...current.files,
        SIGNAL_SOURCE_MAPPINGS: [],
      },
      signalSourceMappings: [],
    }));
  }, []);

  const value = useMemo<AdminCacheContextValue>(
    () => ({
      cache,
      addUploadedFile,
      removeUploadedFile,
      clearMappingsCache,
    }),
    [cache, addUploadedFile, removeUploadedFile, clearMappingsCache],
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
