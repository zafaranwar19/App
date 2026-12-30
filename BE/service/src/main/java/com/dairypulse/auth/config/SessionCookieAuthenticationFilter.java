package com.dairypulse.auth.config;

import com.dairypulse.auth.service.AuthService;
import com.dairypulse.shared.web.ErrorEnvelope;
import com.dairypulse.shared.web.RequestCorrelationFilter;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpCookie;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;
import tools.jackson.databind.ObjectMapper;

/**
 * Pure non-blocking WebFilter resolving the HttpOnly session cookie via reactive R2DBC
 * and enforcing X-CSRF-Token on state-changing authenticated requests.
 */
public class SessionCookieAuthenticationFilter implements WebFilter {

    private static final Set<HttpMethod> SAFE_METHODS = Set.of(
            HttpMethod.GET, HttpMethod.HEAD, HttpMethod.OPTIONS
    );
    private static final Set<String> CSRF_EXEMPT_PATHS = Set.of(
            "/api/v1/auth/login",
            "/api/v1/auth/logout"
    );

    private final AuthService authService;
    private final AuthProperties authProperties;
    private final ObjectMapper objectMapper;

    public SessionCookieAuthenticationFilter(
            AuthService authService,
            AuthProperties authProperties,
            ObjectMapper objectMapper
    ) {
        this.authService = authService;
        this.authProperties = authProperties;
        this.objectMapper = objectMapper;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        HttpCookie sessionCookie = exchange.getRequest().getCookies().getFirst(authProperties.sessionCookieName());
        if (sessionCookie == null || sessionCookie.getValue().isBlank()) {
            return chain.filter(exchange);
        }

        return authService.resolveSession(sessionCookie.getValue())
                .map(java.util.Optional::of)
                .defaultIfEmpty(java.util.Optional.empty())
                .flatMap(principalOpt -> {
                    if (principalOpt.isEmpty()) {
                        return chain.filter(exchange);
                    }
                    var principal = principalOpt.get();
                    if (requiresCsrfCheck(exchange)) {
                        String csrfHeader = exchange.getRequest().getHeaders().getFirst(authProperties.csrfHeaderName());
                        if (!authService.verifyCsrfToken(csrfHeader, principal.csrfTokenHash())) {
                            return writeError(
                                    exchange, objectMapper, HttpStatus.FORBIDDEN,
                                    "CSRF_INVALID", "Missing or invalid CSRF token."
                            );
                        }
                    }
                    List<SimpleGrantedAuthority> authorities = List.of(
                            new SimpleGrantedAuthority("ROLE_" + principal.role())
                    );
                    var auth = new UsernamePasswordAuthenticationToken(principal, null, authorities);
                    return chain.filter(exchange)
                            .contextWrite(ReactiveSecurityContextHolder.withAuthentication(auth));
                });
    }

    private boolean requiresCsrfCheck(ServerWebExchange exchange) {
        HttpMethod method = exchange.getRequest().getMethod();
        String path = exchange.getRequest().getURI().getPath();
        return !SAFE_METHODS.contains(method) && !CSRF_EXEMPT_PATHS.contains(path);
    }

    static Mono<Void> writeError(
            ServerWebExchange exchange,
            ObjectMapper objectMapper,
            HttpStatus status,
            String code,
            String message
    ) {
        exchange.getResponse().setStatusCode(status);
        exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
        String requestId = RequestCorrelationFilter.requestIdFrom(exchange);
        byte[] bytes = objectMapper.writeValueAsString(ErrorEnvelope.of(code, message, requestId))
                .getBytes(StandardCharsets.UTF_8);
        DataBuffer buffer = exchange.getResponse().bufferFactory().wrap(bytes);
        return exchange.getResponse().writeWith(Mono.just(buffer));
    }
}
