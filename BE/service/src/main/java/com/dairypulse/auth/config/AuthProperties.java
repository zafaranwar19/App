package com.dairypulse.auth.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.auth")
public record AuthProperties(
        String sessionCookieName,
        String csrfHeaderName,
        int sessionTtlHours,
        boolean cookieSecure,
        String cookieSameSite,
        List<String> allowedOrigins,
        DevSeedProperties devSeed
) {
    public record DevSeedProperties(
            boolean enabled,
            Long organizationId,
            String username,
            String password,
            String displayName,
            String jobTitle,
            String role
    ) {
    }
}
