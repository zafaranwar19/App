package com.dairypulse.auth.config;

import com.dairypulse.auth.domain.AuthenticatedPrincipal;
import com.dairypulse.auth.service.AuthService;
import com.dairypulse.shared.web.ErrorEnvelope;
import com.dairypulse.shared.web.GlobalExceptionHandler;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

/**
 * Resolves the HttpOnly session cookie into an immutable AuthenticatedPrincipal and verifies
 * X-CSRF-Token on state-changing authenticated requests.
 */
public class SessionCookieAuthenticationFilter extends OncePerRequestFilter {

    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS");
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
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        Optional<String> rawToken = extractSessionCookie(request);
        if (rawToken.isPresent()) {
            Optional<AuthenticatedPrincipal> principalOpt = authService.resolveSession(rawToken.get());
            if (principalOpt.isPresent()) {
                AuthenticatedPrincipal principal = principalOpt.get();
                if (requiresCsrfCheck(request)) {
                    String csrfHeader = request.getHeader(authProperties.csrfHeaderName());
                    if (!authService.verifyCsrfToken(csrfHeader, principal.csrfTokenHash())) {
                        writeError(response, HttpStatus.FORBIDDEN, "CSRF_INVALID", "Missing or invalid CSRF token.");
                        return;
                    }
                }
                List<SimpleGrantedAuthority> authorities = List.of(
                        new SimpleGrantedAuthority("ROLE_" + principal.role())
                );
                UsernamePasswordAuthenticationToken auth =
                        new UsernamePasswordAuthenticationToken(principal, null, authorities);
                SecurityContextHolder.getContext().setAuthentication(auth);
            }
        }
        filterChain.doFilter(request, response);
    }

    private boolean requiresCsrfCheck(HttpServletRequest request) {
        return !SAFE_METHODS.contains(request.getMethod())
                && !CSRF_EXEMPT_PATHS.contains(request.getRequestURI());
    }

    private Optional<String> extractSessionCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return Optional.empty();
        }
        return Arrays.stream(cookies)
                .filter(c -> authProperties.sessionCookieName().equals(c.getName()))
                .map(Cookie::getValue)
                .findFirst();
    }

    private void writeError(HttpServletResponse response, HttpStatus status, String code, String message)
            throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        ErrorEnvelope envelope = ErrorEnvelope.of(code, message, GlobalExceptionHandler.currentRequestId());
        objectMapper.writeValue(response.getWriter(), envelope);
    }
}
