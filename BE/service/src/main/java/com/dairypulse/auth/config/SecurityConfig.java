package com.dairypulse.auth.config;

import com.dairypulse.auth.service.AuthService;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.SecurityWebFiltersOrder;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.security.web.server.context.NoOpServerSecurityContextRepository;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsConfigurationSource;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;
import tools.jackson.databind.ObjectMapper;

@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    @Bean
    public SecurityWebFilterChain securityWebFilterChain(
            ServerHttpSecurity http,
            AuthService authService,
            AuthProperties authProperties,
            ObjectMapper objectMapper
    ) {
        SessionCookieAuthenticationFilter sessionFilter =
                new SessionCookieAuthenticationFilter(authService, authProperties, objectMapper);

        return http
                .cors(cors -> cors.configurationSource(corsConfigurationSource(authProperties)))
                // CSRF is enforced via X-CSRF-Token header check inside SessionCookieAuthenticationFilter
                .csrf(ServerHttpSecurity.CsrfSpec::disable)
                .securityContextRepository(NoOpServerSecurityContextRepository.getInstance())
                .httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
                .formLogin(ServerHttpSecurity.FormLoginSpec::disable)
                .logout(ServerHttpSecurity.LogoutSpec::disable)
                .authorizeExchange(exchanges -> exchanges
                        .pathMatchers(
                                "/actuator/health",
                                "/actuator/health/**",
                                "/api/v1/auth/login",
                                "/api/v1/auth/logout"
                        ).permitAll()
                        .pathMatchers("/api/v1/**").authenticated()
                        .anyExchange().authenticated()
                )
                .exceptionHandling(eh -> eh
                        .authenticationEntryPoint((exchange, ex) -> SessionCookieAuthenticationFilter.writeError(
                                exchange, objectMapper, HttpStatus.UNAUTHORIZED,
                                "UNAUTHORIZED", "Authentication required."
                        ))
                        .accessDeniedHandler((exchange, ex) -> SessionCookieAuthenticationFilter.writeError(
                                exchange, objectMapper, HttpStatus.FORBIDDEN,
                                "FORBIDDEN", "You do not have permission to perform this action."
                        ))
                )
                .addFilterAt(sessionFilter, SecurityWebFiltersOrder.AUTHENTICATION)
                .build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(AuthProperties authProperties) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(authProperties.allowedOrigins());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Content-Type", "Accept", "X-CSRF-Token", "X-Request-Id", "Idempotency-Key"));
        config.setExposedHeaders(List.of("X-Request-Id"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/v1/**", config);
        return source;
    }
}
