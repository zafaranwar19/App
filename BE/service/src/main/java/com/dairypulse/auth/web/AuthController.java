package com.dairypulse.auth.web;

import com.dairypulse.auth.config.AuthProperties;
import com.dairypulse.auth.domain.AuthenticatedPrincipal;
import com.dairypulse.auth.service.AuthService;
import com.dairypulse.auth.service.SessionAuthException;
import jakarta.validation.Valid;
import java.time.Duration;
import org.springframework.http.HttpCookie;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

/**
 * Fully reactive Spring WebFlux + R2DBC Auth controller (100% non-blocking PostgreSQL I/O).
 */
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
    public Mono<ResponseEntity<SessionResponse>> login(
            @Valid @RequestBody LoginRequest request,
            ServerHttpResponse response
    ) {
        return authService.login(request.username(), request.password())
                .map(result -> {
                    ResponseCookie sessionCookie = ResponseCookie
                            .from(authProperties.sessionCookieName(), result.rawSessionToken())
                            .httpOnly(true)
                            .secure(authProperties.cookieSecure())
                            .sameSite(authProperties.cookieSameSite())
                            .path("/")
                            .maxAge(Duration.ofHours(authProperties.sessionTtlHours()))
                            .build();
                    // Readable double-submit CSRF cookie (matches UI api-config.ts csrfCookieName = "XSRF-TOKEN")
                    ResponseCookie csrfCookie = ResponseCookie
                            .from("XSRF-TOKEN", result.response().csrfToken())
                            .httpOnly(false)
                            .secure(authProperties.cookieSecure())
                            .sameSite(authProperties.cookieSameSite())
                            .path("/")
                            .maxAge(Duration.ofHours(authProperties.sessionTtlHours()))
                            .build();
                    response.addCookie(sessionCookie);
                    response.addCookie(csrfCookie);
                    return ResponseEntity.ok(result.response());
                });
    }

    @GetMapping("/session")
    public Mono<ResponseEntity<SessionResponse>> session(
            @AuthenticationPrincipal AuthenticatedPrincipal principal
    ) {
        if (principal == null) {
            return Mono.error(new SessionAuthException(
                    HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Session is missing or expired."
            ));
        }
        return authService.getActiveSessionResponse(principal)
                .map(ResponseEntity::ok);
    }

    @PostMapping("/logout")
    public Mono<ResponseEntity<Void>> logout(ServerHttpRequest request, ServerHttpResponse response) {
        HttpCookie cookie = request.getCookies().getFirst(authProperties.sessionCookieName());
        Mono<Void> revoke = (cookie != null && !cookie.getValue().isBlank())
                ? authService.logout(cookie.getValue())
                : Mono.empty();

        return revoke.then(Mono.fromSupplier(() -> {
            response.addCookie(ResponseCookie.from(authProperties.sessionCookieName(), "")
                    .httpOnly(true)
                    .secure(authProperties.cookieSecure())
                    .sameSite(authProperties.cookieSameSite())
                    .path("/")
                    .maxAge(Duration.ZERO)
                    .build());
            response.addCookie(ResponseCookie.from("XSRF-TOKEN", "")
                    .httpOnly(false)
                    .secure(authProperties.cookieSecure())
                    .sameSite(authProperties.cookieSameSite())
                    .path("/")
                    .maxAge(Duration.ZERO)
                    .build());
            return ResponseEntity.noContent().<Void>build();
        }));
    }
}
