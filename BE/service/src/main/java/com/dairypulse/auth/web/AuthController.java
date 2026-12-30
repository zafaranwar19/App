package com.dairypulse.auth.web;

import com.dairypulse.auth.config.AuthProperties;
import com.dairypulse.auth.domain.AuthenticatedPrincipal;
import com.dairypulse.auth.service.AuthService;
import com.dairypulse.auth.service.SessionAuthException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.time.Duration;
import java.util.Arrays;
import java.util.Optional;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final AuthProperties authProperties;

    public AuthController(AuthService authService, AuthProperties authProperties) {
        this.authService = authService;
        this.authProperties = authProperties;
    }

    @PostMapping("/login")
    public ResponseEntity<SessionResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response
    ) {
        AuthService.LoginResult result = authService.login(request.username(), request.password());
        ResponseCookie sessionCookie = ResponseCookie.from(authProperties.sessionCookieName(), result.rawSessionToken())
                .httpOnly(true)
                .secure(authProperties.cookieSecure())
                .sameSite(authProperties.cookieSameSite())
                .path("/")
                .maxAge(Duration.ofHours(authProperties.sessionTtlHours()))
                .build();
        // Readable double-submit CSRF cookie (matches UI api-config.ts csrfCookieName = "XSRF-TOKEN")
        ResponseCookie csrfCookie = ResponseCookie.from("XSRF-TOKEN", result.response().csrfToken())
                .httpOnly(false)
                .secure(authProperties.cookieSecure())
                .sameSite(authProperties.cookieSameSite())
                .path("/")
                .maxAge(Duration.ofHours(authProperties.sessionTtlHours()))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, sessionCookie.toString());
        response.addHeader(HttpHeaders.SET_COOKIE, csrfCookie.toString());
        return ResponseEntity.ok(result.response());
    }

    @GetMapping("/session")
    public ResponseEntity<SessionResponse> session(@AuthenticationPrincipal AuthenticatedPrincipal principal) {
        if (principal == null) {
            throw new SessionAuthException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Session is missing or expired.");
        }
        return ResponseEntity.ok(authService.getActiveSessionResponse(principal));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        extractSessionCookie(request).ifPresent(authService::logout);
        ResponseCookie expiredSession = ResponseCookie.from(authProperties.sessionCookieName(), "")
                .httpOnly(true)
                .secure(authProperties.cookieSecure())
                .sameSite(authProperties.cookieSameSite())
                .path("/")
                .maxAge(Duration.ZERO)
                .build();
        ResponseCookie expiredCsrf = ResponseCookie.from("XSRF-TOKEN", "")
                .httpOnly(false)
                .secure(authProperties.cookieSecure())
                .sameSite(authProperties.cookieSameSite())
                .path("/")
                .maxAge(Duration.ZERO)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, expiredSession.toString());
        response.addHeader(HttpHeaders.SET_COOKIE, expiredCsrf.toString());
        return ResponseEntity.noContent().build();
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
}
