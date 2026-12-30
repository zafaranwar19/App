package com.dairypulse.auth.web;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Matches UI sessionResponseSchema (user, expiresAt, csrfToken?) byte-for-byte.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record SessionResponse(
        UserProfileResponse user,
        String expiresAt,
        String csrfToken
) {
}
