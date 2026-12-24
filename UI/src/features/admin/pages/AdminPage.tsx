import { AdminUploadCard } from "../components/AdminUploadCard";
import { SignalSourceMappingsTable } from "../components/SignalSourceMappingsTable";
import { useAdminCache } from "../context/AdminCacheProvider";
import styles from "./AdminPage.module.css";

export function AdminPage() {
  const { cache, addUploadedFile, removeUploadedFile } = useAdminCache();

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Admin Data Management</h1>
        <p className={styles.subtitle}>
          Upload master reference files and mappings. Signal-to-source mappings are cached in the UI
          and automatically track whether data has been uploaded for each data source.
        </p>
      </div>

      <div className={styles.stack}>
        <div className={styles.singleCol}>
          <AdminUploadCard
            stepNumber={1}
            uploadType="SKU_MASTER"
            title="Upload SKU_master details"
            description="Master SKU catalog, hierarchy, pack sizes, and brand attributes."
            files={cache.files.SKU_MASTER}
            onUploaded={(file) => addUploadedFile("SKU_MASTER", file)}
            onRemoved={(fileId) => removeUploadedFile("SKU_MASTER", fileId)}
          />
        </div>

        <div className={styles.singleCol}>
          <AdminUploadCard
            stepNumber={2}
            uploadType="DATA_SOURCES"
            title="Upload sources of data"
            description="Datasets for each DataSource_Name; marks matching mappings below as uploaded."
            files={cache.files.DATA_SOURCES}
            onUploaded={(file, _mappings, dataSources) =>
              addUploadedFile("DATA_SOURCES", file, undefined, dataSources)
            }
            onRemoved={(fileId) => removeUploadedFile("DATA_SOURCES", fileId)}
          />
        </div>

        <div className={styles.splitRow}>
          <AdminUploadCard
            stepNumber={3}
            uploadType="SIGNAL_SOURCE_MAPPINGS"
            title="Upload signal to source mappings"
            description="Maps Signal_Name to DataSource_Name. Cached and previewed on the right."
            files={cache.files.SIGNAL_SOURCE_MAPPINGS}
            onUploaded={(file, mappings) =>
              addUploadedFile("SIGNAL_SOURCE_MAPPINGS", file, mappings)
            }
            onRemoved={(fileId) => removeUploadedFile("SIGNAL_SOURCE_MAPPINGS", fileId)}
          />

          <SignalSourceMappingsTable mappings={cache.signalSourceMappings} />
        </div>

        <div className={styles.singleCol}>
          <AdminUploadCard
            stepNumber={4}
            uploadType="USE_CASE_SIGNAL_MAPPINGS"
            title="Upload use-case to signal mappings"
            description="Maps business objectives and retail use-cases to relevant market signals."
            files={cache.files.USE_CASE_SIGNAL_MAPPINGS}
            onUploaded={(file) => addUploadedFile("USE_CASE_SIGNAL_MAPPINGS", file)}
            onRemoved={(fileId) => removeUploadedFile("USE_CASE_SIGNAL_MAPPINGS", fileId)}
          />
        </div>
      </div>
    </div>
  );
}
