import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import {
  EMPTY_DISCOVERY_DRAFT,
  discoveryDraftSchema,
  type DiscoveryDraft,
  type UploadedFileRef,
} from "../schemas/discovery-options-schemas";

const STORAGE_KEY = "dairy-discovery-draft-v1";

function loadDraft(): DiscoveryDraft {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DISCOVERY_DRAFT;
    const parsedJson: unknown = JSON.parse(raw);
    // Use relaxed parse for partial drafts while user is still configuring
    const partialSchema = discoveryDraftSchema.partial();
    const parsed = partialSchema.safeParse(parsedJson);
    if (!parsed.success) return EMPTY_DISCOVERY_DRAFT;
    return {
      discoveryName: parsed.data.discoveryName ?? EMPTY_DISCOVERY_DRAFT.discoveryName,
      markets: parsed.data.markets ?? EMPTY_DISCOVERY_DRAFT.markets,
      categories: parsed.data.categories ?? EMPTY_DISCOVERY_DRAFT.categories,
      subCategories: parsed.data.subCategories ?? EMPTY_DISCOVERY_DRAFT.subCategories,
      storeNetworks: parsed.data.storeNetworks ?? EMPTY_DISCOVERY_DRAFT.storeNetworks,
      timeFrames: parsed.data.timeFrames ?? EMPTY_DISCOVERY_DRAFT.timeFrames,
      businessObjectives:
        parsed.data.businessObjectives ?? EMPTY_DISCOVERY_DRAFT.businessObjectives,
      brands: parsed.data.brands ?? EMPTY_DISCOVERY_DRAFT.brands,
      keywords: parsed.data.keywords ?? EMPTY_DISCOVERY_DRAFT.keywords,
      dataSources: parsed.data.dataSources ?? EMPTY_DISCOVERY_DRAFT.dataSources,
      searchLocations: parsed.data.searchLocations ?? EMPTY_DISCOVERY_DRAFT.searchLocations,
      files: parsed.data.files ?? EMPTY_DISCOVERY_DRAFT.files,
    };
  } catch {
    return EMPTY_DISCOVERY_DRAFT;
  }
}

interface DiscoveryDraftContextValue {
  draft: DiscoveryDraft;
  updateDraft: (next: DiscoveryDraft) => void;
  patchDraft: (partial: Partial<DiscoveryDraft>) => void;
  addUploadedFile: (file: UploadedFileRef) => void;
  removeUploadedFile: (fileId: string) => void;
  resetDraft: () => void;
}

const DiscoveryDraftContext = createContext<DiscoveryDraftContextValue | null>(null);

export function DiscoveryDraftProvider({ children }: PropsWithChildren) {
  const [draft, setDraft] = useState<DiscoveryDraft>(() => loadDraft());

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore quota or storage restriction errors
    }
  }, [draft]);

  const updateDraft = useCallback((next: DiscoveryDraft) => {
    setDraft(next);
  }, []);

  const patchDraft = useCallback((partial: Partial<DiscoveryDraft>) => {
    setDraft((current) => ({ ...current, ...partial }));
  }, []);

  const addUploadedFile = useCallback((file: UploadedFileRef) => {
    setDraft((current) => ({
      ...current,
      files: current.files.some((f) => f.fileId === file.fileId)
        ? current.files
        : [...current.files, file],
    }));
  }, []);

  const removeUploadedFile = useCallback((fileId: string) => {
    setDraft((current) => ({
      ...current,
      files: current.files.filter((file) => file.fileId !== fileId),
    }));
  }, []);

  const resetDraft = useCallback(() => {
    setDraft(EMPTY_DISCOVERY_DRAFT);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const value = useMemo<DiscoveryDraftContextValue>(
    () => ({
      draft,
      updateDraft,
      patchDraft,
      addUploadedFile,
      removeUploadedFile,
      resetDraft,
    }),
    [draft, updateDraft, patchDraft, addUploadedFile, removeUploadedFile, resetDraft],
  );

  return <DiscoveryDraftContext.Provider value={value}>{children}</DiscoveryDraftContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDiscoveryDraft(): DiscoveryDraftContextValue {
  const context = useContext(DiscoveryDraftContext);
  if (!context) {
    throw new Error("useDiscoveryDraft must be used within a DiscoveryDraftProvider");
  }
  return context;
}
