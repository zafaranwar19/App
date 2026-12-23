/**
 * Validates post-login redirect targets to prevent open-redirect vulnerabilities.
 * Only relative in-app paths starting with a single "/" are allowed.
 */
export function getSafeRedirectPath(candidate: string | null | undefined, fallback = "/discoveries"): string {
  if (!candidate) return fallback;
  if (!candidate.startsWith("/")) return fallback;
  if (candidate.startsWith("//") || candidate.startsWith("/\\")) return fallback;
  if (candidate === "/login") return fallback;
  return candidate;
}
