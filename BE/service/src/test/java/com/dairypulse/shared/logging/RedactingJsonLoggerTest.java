package com.dairypulse.shared.logging;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class RedactingJsonLoggerTest {

    @Test
    void redactsSensitiveFieldsAndBearerTokens() {
        String sample = "password=SuperSecret123&cookie=DP_SESSION=abc123&csrfToken=\"xyz789\" "
                + "authorization: Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig gemini_api_key=AIzaFakeKey";

        String redacted = RedactingJsonLogger.redact(sample);

        assertFalse(redacted.contains("SuperSecret123"));
        assertFalse(redacted.contains("abc123"));
        assertFalse(redacted.contains("xyz789"));
        assertFalse(redacted.contains("eyJhbGciOiJIUzI1NiJ9"));
        assertFalse(redacted.contains("AIzaFakeKey"));
        assertTrue(redacted.contains("[REDACTED]"));
    }
}
