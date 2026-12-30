package com.dairypulse.shared.logging;

import java.util.regex.Pattern;

/**
 * Redacts sensitive values (passwords, cookies, CSRF tokens, authorization headers, API keys)
 * before any diagnostic string is emitted to structured logs.
 */
public final class RedactingJsonLogger {

    private static final Pattern SENSITIVE_KV = Pattern.compile(
            "(?i)(password|passwd|secret|token|csrf|cookie|set-cookie|authorization|gemini_api_key|api[_-]?key)"
                    + "(\\s*[\"=:]\\s*\"?)([^\\s\",;&}]+)(\"?)"
    );

    private static final Pattern BEARER_PATTERN = Pattern.compile(
            "(?i)(Bearer\\s+)([A-Za-z0-9._~+/=-]+)"
    );

    private RedactingJsonLogger() {
    }

    public static String redact(String raw) {
        if (raw == null || raw.isEmpty()) {
            return raw;
        }
        // Redact Bearer tokens BEFORE generic key=value matching so "authorization: Bearer <jwt>" is fully scrubbed
        String step1 = BEARER_PATTERN.matcher(raw).replaceAll("$1[REDACTED]");
        return SENSITIVE_KV.matcher(step1).replaceAll("$1$2[REDACTED]$4");
    }
}
