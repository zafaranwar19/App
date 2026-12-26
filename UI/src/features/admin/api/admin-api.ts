import { apiRequest, apiUploadFile } from "../../../infrastructure/api/api-client";
import { createInvalidResponseError } from "../../../infrastructure/api/api-error";
import {
  streamUploadFile,
  type StreamUploadProgress,
} from "../../../infrastructure/api/stream-upload";
import {
  adminUploadedFileSchema,
  type AdminUploadedFile,
  type AdminUploadType,
} from "../schemas/admin-schemas";

export function uploadAdminFile(
  uploadType: AdminUploadType,
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
): Promise<AdminUploadedFile> {
  return apiUploadFile<AdminUploadedFile>(`/admin/uploads/${encodeURIComponent(uploadType)}`, {
    file,
    schema: adminUploadedFileSchema,
    onProgress,
    signal,
  });
}

export function streamUploadStoreListFile(
  file: File,
  onProgress?: (progress: StreamUploadProgress) => void,
  signal?: AbortSignal,
): Promise<{ result: AdminUploadedFile; checksumSha256: string; totalChunks: number }> {
  return streamUploadFile<AdminUploadedFile>({
    file,
    initPath: "/admin/store-list/stream/init",
    chunkPath: (uploadId, chunkIndex) =>
      `/admin/store-list/stream/${encodeURIComponent(uploadId)}/chunks/${chunkIndex}`,
    completePath: (uploadId) =>
      `/admin/store-list/stream/${encodeURIComponent(uploadId)}/complete`,
    onProgress,
    signal,
    parseComplete: (raw) => {
      const parsed = adminUploadedFileSchema.safeParse(raw);
      if (!parsed.success) {
        throw createInvalidResponseError();
      }
      return parsed.data;
    },
  });
}

export function deleteAdminFile(uploadType: AdminUploadType, fileId: string): Promise<void> {
  return apiRequest<void>(
    `/admin/uploads/${encodeURIComponent(uploadType)}/${encodeURIComponent(fileId)}`,
    {
      method: "DELETE",
    },
  );
}
