import { apiRequest, apiUploadFile } from "../../../infrastructure/api/api-client";
import {
  discoveryOptionsResponseSchema,
  uploadedFileRefSchema,
  type DiscoveryOptionsResponse,
  type UploadedFileRef,
} from "../schemas/discovery-options-schemas";

export function fetchDiscoveryOptions(signal?: AbortSignal): Promise<DiscoveryOptionsResponse> {
  return apiRequest<DiscoveryOptionsResponse>("/discovery-options", {
    method: "GET",
    schema: discoveryOptionsResponseSchema,
    signal,
  });
}

export function uploadDiscoveryFile(
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
): Promise<UploadedFileRef> {
  return apiUploadFile<UploadedFileRef>("/discoveries/files", {
    file,
    schema: uploadedFileRefSchema,
    onProgress,
    signal,
  });
}

export function deleteDiscoveryFile(fileId: string): Promise<void> {
  return apiRequest<void>(`/discoveries/files/${encodeURIComponent(fileId)}`, {
    method: "DELETE",
  });
}
