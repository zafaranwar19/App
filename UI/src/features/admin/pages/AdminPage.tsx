import { AdminUploadCard } from "../components/AdminUploadCard";
import { SignalSourceMappingsTable } from "../components/SignalSourceMappingsTable";
import { StoreMultiSelect } from "../components/StoreMultiSelect";
import { useAdminCache } from "../context/AdminCacheProvider";
import styles from "./AdminPage.module.css";

const EXCEL_CSV_EXTENSIONS = [".xlsx", ".xls", ".csv"] as const;
const MAX_FILES = 100;
const MAX_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export function AdminPage() {
  const { cache, addUploadedFile, removeUploadedFile, setSelectedStoreNumbers } = useAdminCache();

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Admin Data Management</h1>
        <p className={styles.subtitle}>
          Stream store lists, select active stores, upload dairy grocery master tables (SKU master),
          and configure Graph API data-source and signal mappings.
        </p>
      </div>

      {/* 1. Streamed Store List Upload */}
      <div className={styles.singleCol}>
        <AdminUploadCard
          stepNumber={1}
          uploadType="STORE_LIST"
          title="Upload store list"
          description="Excel or CSV with columns: store_number, store_name, store_market_network. Streamed in chunks with SHA-256 checksum and cached in browser (IndexedDB PoC)."
          files={cache.files.STORE_LIST}
          allowedExtensions={EXCEL_CSV_EXTENSIONS}
          maxFiles={MAX_FILES}
          maxFileSizeBytes={MAX_SIZE_BYTES}
          streaming
          onUploaded={(file, extras) => addUploadedFile("STORE_LIST", file, extras)}
          onRemoved={(fileId) => removeUploadedFile("STORE_LIST", fileId)}
        />
      </div>

      <hr className={styles.divider} aria-hidden="true" />

      {/* 2. Searchable Store Multi-Select Dropdown */}
      <StoreMultiSelect
        stores={cache.stores}
        selectedStoreNumbers={cache.selectedStoreNumbers}
        onChange={setSelectedStoreNumbers}
      />

      <hr className={styles.divider} aria-hidden="true" />

      {/* 3. Master Tables Upload (SKU Master) */}
      <div className={styles.singleCol}>
        <AdminUploadCard
          stepNumber={2}
          uploadType="SKU_MASTER"
          title="Upload SKU_master"
          description="Stock Keeping Unit master table for dairy grocery stores (Excel / CSV)."
          files={cache.files.SKU_MASTER}
          allowedExtensions={EXCEL_CSV_EXTENSIONS}
          maxFiles={MAX_FILES}
          maxFileSizeBytes={MAX_SIZE_BYTES}
          onUploaded={(file, extras) => addUploadedFile("SKU_MASTER", file, extras)}
          onRemoved={(fileId) => removeUploadedFile("SKU_MASTER", fileId)}
        />
      </div>

      <hr className={styles.divider} aria-hidden="true" />

      {/* 4. Data-Source & Signal Mapping Document + Collapsible Searchable Table */}
      <div className={styles.splitRow}>
        <div>
          <AdminUploadCard
            stepNumber={3}
            uploadType="SIGNAL_SOURCE_MAPPINGS"
            title="Upload data-source & signal mappings"
            description="Columns: signal, data_source, plus optional store_number, store_name, store_market_network."
            files={cache.files.SIGNAL_SOURCE_MAPPINGS}
            allowedExtensions={EXCEL_CSV_EXTENSIONS}
            maxFiles={MAX_FILES}
            maxFileSizeBytes={MAX_SIZE_BYTES}
            onUploaded={(file, extras) => addUploadedFile("SIGNAL_SOURCE_MAPPINGS", file, extras)}
            onRemoved={(fileId) => removeUploadedFile("SIGNAL_SOURCE_MAPPINGS", fileId)}
          />
          <p className={styles.apiExamples}>
            Supported data sources include Social Media Graph API, Gemini Graph API, Google Graph
            API, Yelp Graph API, Instagram Graph API, and TikTok Graph API invocations.
          </p>
        </div>

        <SignalSourceMappingsTable
          mappings={cache.signalSourceMappings}
          selectedStoreNumbers={cache.selectedStoreNumbers}
        />
      </div>
    </div>
  );
}
