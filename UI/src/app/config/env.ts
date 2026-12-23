import { z } from "zod";

const booleanStringSchema = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const positiveIntSchema = z.coerce.number().int().positive();

const envSchema = z.object({
  VITE_APP_NAME: z.string().min(1).default("Dairy Store Market Discovery Platform"),
  VITE_API_BASE_URL: z.string().min(1).default("/api/v1"),
  VITE_API_TIMEOUT_MS: positiveIntSchema.default(60_000),
  VITE_JOB_POLL_INTERVAL_MS: positiveIntSchema.default(2_500),
  VITE_JOB_MAX_POLL_RETRIES: positiveIntSchema.default(5),
  VITE_UPLOAD_MAX_FILE_SIZE_BYTES: positiveIntSchema.default(10 * 1024 * 1024),
  VITE_UPLOAD_MAX_FILES: positiveIntSchema.default(10),
  VITE_ENABLE_FORGOT_PASSWORD: booleanStringSchema,
  VITE_ENABLE_MOCK_API: booleanStringSchema,
});

export type AppEnv = {
  readonly appName: string;
  readonly apiBaseUrl: string;
  readonly apiTimeoutMs: number;
  readonly jobPollIntervalMs: number;
  readonly jobMaxPollRetries: number;
  readonly uploadMaxFileSizeBytes: number;
  readonly uploadMaxFiles: number;
  readonly enableForgotPassword: boolean;
  readonly enableMockApi: boolean;
};

function parseEnv(): AppEnv {
  const parsed = envSchema.safeParse({
    VITE_APP_NAME: import.meta.env.VITE_APP_NAME,
    VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
    VITE_API_TIMEOUT_MS: import.meta.env.VITE_API_TIMEOUT_MS,
    VITE_JOB_POLL_INTERVAL_MS: import.meta.env.VITE_JOB_POLL_INTERVAL_MS,
    VITE_JOB_MAX_POLL_RETRIES: import.meta.env.VITE_JOB_MAX_POLL_RETRIES,
    VITE_UPLOAD_MAX_FILE_SIZE_BYTES: import.meta.env.VITE_UPLOAD_MAX_FILE_SIZE_BYTES,
    VITE_UPLOAD_MAX_FILES: import.meta.env.VITE_UPLOAD_MAX_FILES,
    VITE_ENABLE_FORGOT_PASSWORD: import.meta.env.VITE_ENABLE_FORGOT_PASSWORD,
    VITE_ENABLE_MOCK_API: import.meta.env.VITE_ENABLE_MOCK_API,
  });

  if (!parsed.success) {
    throw new Error(`Invalid public environment configuration: ${parsed.error.message}`);
  }

  return {
    appName: parsed.data.VITE_APP_NAME,
    apiBaseUrl: parsed.data.VITE_API_BASE_URL.replace(/\/+$/, ""),
    apiTimeoutMs: parsed.data.VITE_API_TIMEOUT_MS,
    jobPollIntervalMs: parsed.data.VITE_JOB_POLL_INTERVAL_MS,
    jobMaxPollRetries: parsed.data.VITE_JOB_MAX_POLL_RETRIES,
    uploadMaxFileSizeBytes: parsed.data.VITE_UPLOAD_MAX_FILE_SIZE_BYTES,
    uploadMaxFiles: parsed.data.VITE_UPLOAD_MAX_FILES,
    enableForgotPassword: parsed.data.VITE_ENABLE_FORGOT_PASSWORD,
    enableMockApi: parsed.data.VITE_ENABLE_MOCK_API,
  };
}

/**
 * Validated public runtime configuration.
 * Only public non-secret values are permitted in VITE_* variables.
 */
export const env: AppEnv = parseEnv();
