/**
 * Browser file cache adapter using IndexedDB for PoC persistence of streamed files
 * (handles 20 MB files far beyond sessionStorage's ~5 MB limit).
 * Fails silently in restricted or non-IndexedDB environments (e.g. jsdom).
 */

const DB_NAME = "dairy-admin-file-cache-v1";
const STORE_NAME = "uploaded-files";
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "fileId" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function cacheUploadedFileInBrowser(
  fileId: string,
  uploadType: string,
  file: File,
  checksumSha256?: string,
): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put({
        fileId,
        uploadType,
        fileName: file.name,
        sizeBytes: file.size,
        contentType: file.type || "application/octet-stream",
        checksumSha256: checksumSha256 ?? null,
        cachedAt: new Date().toISOString(),
        blob: file,
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function removeCachedFileFromBrowser(fileId: string): Promise<void> {
  const db = await openDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(fileId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function clearAllCachedFilesFromBrowser(): Promise<void> {
  const db = await openDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
