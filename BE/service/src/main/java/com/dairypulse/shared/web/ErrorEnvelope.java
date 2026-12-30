package com.dairypulse.shared.web;

import java.util.List;

/**
 * Canonical error envelope returned by all /api/v1/** endpoints (matches UI api-contracts.md).
 * Never contains raw stack traces or internal database details.
 */
public record ErrorEnvelope(
        String code,
        String message,
        String requestId,
        List<FieldDetail> details
) {
    public record FieldDetail(String field, String message) {
    }

    public static ErrorEnvelope of(String code, String message, String requestId) {
        return new ErrorEnvelope(code, message, requestId, List.of());
    }

    public static ErrorEnvelope of(String code, String message, String requestId, List<FieldDetail> details) {
        return new ErrorEnvelope(code, message, requestId, details == null ? List.of() : List.copyOf(details));
    }
}
