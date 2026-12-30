package com.dairypulse.auth.web;

import java.util.List;

/**
 * Matches UI userProfileSchema (id, username, displayName, role, permissions) byte-for-byte.
 */
public record UserProfileResponse(
        String id,
        String username,
        String displayName,
        String role,
        List<String> permissions
) {
}
