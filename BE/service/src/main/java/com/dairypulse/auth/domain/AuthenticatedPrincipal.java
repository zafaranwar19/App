package com.dairypulse.auth.domain;

import java.util.List;
import java.util.UUID;

/**
 * Immutable authenticated identity attached to SecurityContext from the server-side session.
 * Controllers/services MUST derive userId and organizationId exclusively from this record.
 */
public record AuthenticatedPrincipal(
        UUID sessionId,
        Long userId,
        Long organizationId,
        String username,
        String displayName,
        String role,
        List<String> permissions,
        String csrfTokenHash
) {
}
