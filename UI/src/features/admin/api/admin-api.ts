import { apiRequest, apiUploadFile } from "../../../infrastructure/api/api-client";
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

export function deleteAdminFile(uploadType: AdminUploadType, fileId: string): Promise<void> {
  return apiRequest<void>(
    `/admin/uploads/${encodeURIComponent(uploadType)}/${encodeURIComponent(fileId)}`,
    {
      method: "DELETE",
    },
  );
}
