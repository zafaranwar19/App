package com.dairypulse.auth;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

import com.dairypulse.auth.config.AuthProperties;
import com.dairypulse.auth.config.SecurityConfig;
import com.dairypulse.auth.domain.AuthenticatedPrincipal;
import com.dairypulse.auth.service.AuthService;
import com.dairypulse.auth.service.SessionAuthException;
import com.dairypulse.auth.web.AuthController;
import com.dairypulse.auth.web.SessionResponse;
import com.dairypulse.auth.web.UserProfileResponse;
import com.dairypulse.shared.web.GlobalExceptionHandler;
import com.dairypulse.shared.web.RequestCorrelationFilter;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.webflux.test.autoconfigure.WebFluxTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.reactive.server.WebTestClient;
import reactor.core.publisher.Mono;

@WebFluxTest(controllers = AuthController.class)
@Import({SecurityConfig.class, GlobalExceptionHandler.class, RequestCorrelationFilter.class})
@EnableConfigurationProperties(AuthProperties.class)
@TestPropertySource(properties = {
        "app.auth.session-cookie-name=DP_SESSION",
        "app.auth.csrf-header-name=X-CSRF-Token",
        "app.auth.session-ttl-hours=12",
        "app.auth.cookie-secure=false",
        "app.auth.cookie-same-site=Lax",
        "app.auth.allowed-origins[0]=http://localhost:5173"
})
class AuthControllerTest {

    @Autowired
    private WebTestClient webTestClient;

    @MockitoBean
    private AuthService authService;

    @Test
    void sessionWithoutCookieReturns401WithStandardEnvelopeAndRequestId() {
        webTestClient.get()
                .uri("/api/v1/auth/session")
                .exchange()
                .expectStatus().isUnauthorized()
                .expectHeader().exists("X-Request-Id")
                .expectBody()
                .jsonPath("$.code").isEqualTo("UNAUTHORIZED")
                .jsonPath("$.requestId").isNotEmpty();
    }

    @Test
    void loginWithValidCredentialsSetsHttpOnlySessionAndCsrfCookies() {
        UserProfileResponse profile = new UserProfileResponse(
                "1", "dairy.analyst", "Dairy Analyst", "ANALYST", List.of("DISCOVERY_READ")
        );
        SessionResponse session = new SessionResponse(profile, Instant.now().plusSeconds(3600).toString(), "csrf-tok");
        when(authService.login(anyString(), anyString()))
                .thenReturn(Mono.just(new AuthService.LoginResult("raw-sess", session)));

        webTestClient.post()
                .uri("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue("{\"username\":\"dairy.analyst\",\"password\":\"valid-secret\"}")
                .exchange()
                .expectStatus().isOk()
                .expectHeader().exists("X-Request-Id")
                .expectCookie().valueEquals("DP_SESSION", "raw-sess")
                .expectCookie().httpOnly("DP_SESSION", true)
                .expectCookie().valueEquals("XSRF-TOKEN", "csrf-tok")
                .expectCookie().httpOnly("XSRF-TOKEN", false)
                .expectBody()
                .jsonPath("$.user.username").isEqualTo("dairy.analyst")
                .jsonPath("$.csrfToken").isEqualTo("csrf-tok");
    }

    @Test
    void loginWithBadPasswordReturnsGeneric401Envelope() {
        when(authService.login(anyString(), anyString())).thenReturn(Mono.error(
                new SessionAuthException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Invalid username or password.")
        ));

        webTestClient.post()
                .uri("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue("{\"username\":\"dairy.analyst\",\"password\":\"wrong\"}")
                .exchange()
                .expectStatus().isUnauthorized()
                .expectBody()
                .jsonPath("$.code").isEqualTo("UNAUTHORIZED")
                .jsonPath("$.message").isEqualTo("Invalid username or password.");
    }

    @Test
    void loginWithBlankFieldsReturns400ValidationDetails() {
        webTestClient.post()
                .uri("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue("{\"username\":\"   \",\"password\":\"\"}")
                .exchange()
                .expectStatus().isBadRequest()
                .expectBody()
                .jsonPath("$.code").isEqualTo("VALIDATION_ERROR")
                .jsonPath("$.details").isArray();
    }

    @Test
    void sessionWithValidCookieReturns200() {
        AuthenticatedPrincipal principal = new AuthenticatedPrincipal(
                UUID.randomUUID(), 1L, 1L, "dairy.analyst", "Dairy Analyst",
                "ANALYST", List.of("DISCOVERY_READ"), AuthService.sha256Hex("csrf-tok")
        );
        SessionResponse resp = new SessionResponse(
                new UserProfileResponse("1", "dairy.analyst", "Dairy Analyst", "ANALYST", List.of("DISCOVERY_READ")),
                Instant.now().plusSeconds(3600).toString(),
                null
        );
        when(authService.resolveSession("good-sess")).thenReturn(Mono.just(principal));
        when(authService.getActiveSessionResponse(any(AuthenticatedPrincipal.class))).thenReturn(Mono.just(resp));

        webTestClient.get()
                .uri("/api/v1/auth/session")
                .cookie("DP_SESSION", "good-sess")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.user.displayName").isEqualTo("Dairy Analyst")
                .jsonPath("$.csrfToken").doesNotExist();
    }

    @Test
    void logoutClearsSessionAndCsrfCookiesAndReturns204() {
        when(authService.resolveSession(anyString())).thenReturn(Mono.empty());
        when(authService.logout(anyString())).thenReturn(Mono.empty());

        webTestClient.post()
                .uri("/api/v1/auth/logout")
                .cookie("DP_SESSION", "good-sess")
                .exchange()
                .expectStatus().isNoContent()
                .expectCookie().maxAge("DP_SESSION", Duration.ZERO)
                .expectCookie().maxAge("XSRF-TOKEN", Duration.ZERO);
    }
}
