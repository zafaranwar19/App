const REDACTED_KEYS = new Set([
  "password",
  "token",
  "accessToken",
  "refreshToken",
  "authorization",
  "cookie",
  "set-cookie",
  "csrfToken",
  "x-csrf-token",
  "secret",
]);

function redact(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[Truncated]";
  if (value === null || value === undefined) return value;
  if (typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));

  const output: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (REDACTED_KEYS.has(key.toLowerCase()) || REDACTED_KEYS.has(key)) {
      output[key] = "[REDACTED]";
    } else {
      output[key] = redact(entry, depth + 1);
    }
  }
  return output;
}

export const logger = {
  warn(message: string, context?: Record<string, unknown>): void {
    console.warn(`[app] ${message}`, context ? redact(context) : "");
  },
  error(message: string, context?: Record<string, unknown>): void {
    console.error(`[app] ${message}`, context ? redact(context) : "");
  },
};
