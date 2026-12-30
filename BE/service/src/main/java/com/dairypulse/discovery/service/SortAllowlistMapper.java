package com.dairypulse.discovery.service;

import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;

/**
 * Strict allowlist mapper for dynamic ORDER BY clauses and discovery status filters.
 * User strings are NEVER concatenated directly into SQL.
 */
public final class SortAllowlistMapper {

    private static final Map<String, String> SORT_COLUMNS = Map.of(
            "updatedAt", "d.updated_at",
            "createdAt", "d.created_at",
            "name", "LOWER(d.name)",
            "status", "d.lifecycle_status"
    );

    private static final Set<String> VALID_STATUSES = Set.of(
            "DRAFT", "QUEUED", "ACCEPTED", "RUNNING", "COMPLETED", "FAILED", "CANCELLED"
    );

    private SortAllowlistMapper() {
    }

    public static String resolveSortColumn(String sortBy) {
        String key = (sortBy == null || sortBy.isBlank()) ? "updatedAt" : sortBy.trim();
        String column = SORT_COLUMNS.get(key);
        if (column == null) {
            throw new DiscoveryDomainException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Unsupported sortBy value. Allowed: updatedAt, createdAt, name, status."
            );
        }
        return column;
    }

    public static String resolveSortDirection(String sortDir) {
        String key = (sortDir == null || sortDir.isBlank()) ? "desc" : sortDir.trim().toLowerCase();
        return switch (key) {
            case "asc" -> "ASC";
            case "desc" -> "DESC";
            default -> throw new DiscoveryDomainException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Unsupported sortDir value. Allowed: asc, desc."
            );
        };
    }

    public static String validateStatusFilter(String status) {
        if (status == null || status.isBlank()) {
            return null;
        }
        String normalized = status.trim().toUpperCase();
        if (!VALID_STATUSES.contains(normalized)) {
            throw new DiscoveryDomainException(
                    HttpStatus.BAD_REQUEST,
                    "VALIDATION_ERROR",
                    "Unsupported status filter value."
            );
        }
        return normalized;
    }
}
