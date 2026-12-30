package com.dairypulse.auth.web;

/**
 * Matches UI sessionResponseSchema (user, expiresAt, csrfToken?) byte-for-byte.
 */
public record SessionResponse(
        UserProfileResponse user,
        String expiresAt,
        String csrfToken
) {
}
