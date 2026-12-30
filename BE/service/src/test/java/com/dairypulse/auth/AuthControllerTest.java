package com.dairypulse.auth;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = AuthController.class)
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
    private MockMvc mockMvc;

    @MockitoBean
    private AuthService authService;

    @Test
    void sessionWithoutCookieReturns401WithStandardEnvelopeAndRequestId() throws Exception {
        mockMvc.perform(get("/api/v1/auth/session"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().exists("X-Request-Id"))
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
                .andExpect(jsonPath("$.requestId").isNotEmpty());
    }

    @Test
    void loginWithValidCredentialsSetsHttpOnlySessionAndCsrfCookies() throws Exception {
        UserProfileResponse profile = new UserProfileResponse(
                "1", "dairy.analyst", "Dairy Analyst", "ANALYST", List.of("DISCOVERY_READ")
        );
        SessionResponse session = new SessionResponse(profile, Instant.now().plusSeconds(3600).toString(), "csrf-tok");
        when(authService.login(anyString(), anyString())).thenReturn(new AuthService.LoginResult("raw-sess", session));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"dairy.analyst\",\"password\":\"valid-secret\"}"))
                .andExpect(status().isOk())
                .andExpect(header().exists("X-Request-Id"))
                .andExpect(cookie().value("DP_SESSION", "raw-sess"))
                .andExpect(cookie().httpOnly("DP_SESSION", true))
                .andExpect(cookie().value("XSRF-TOKEN", "csrf-tok"))
                .andExpect(cookie().httpOnly("XSRF-TOKEN", false))
                .andExpect(jsonPath("$.user.username").value("dairy.analyst"))
                .andExpect(jsonPath("$.csrfToken").value("csrf-tok"));
    }

    @Test
    void loginWithBadPasswordReturnsGeneric401Envelope() throws Exception {
        when(authService.login(anyString(), anyString())).thenThrow(
                new SessionAuthException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Invalid username or password.")
        );

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"dairy.analyst\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
                .andExpect(jsonPath("$.message").value("Invalid username or password."));
    }

    @Test
    void loginWithBlankFieldsReturns400ValidationDetails() throws Exception {
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"   \",\"password\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.details").isArray());
    }

    @Test
    void sessionWithValidCookieReturns200() throws Exception {
        AuthenticatedPrincipal principal = new AuthenticatedPrincipal(
                UUID.randomUUID(), 1L, 1L, "dairy.analyst", "Dairy Analyst",
                "ANALYST", List.of("DISCOVERY_READ"), AuthService.sha256Hex("csrf-tok")
        );
        SessionResponse resp = new SessionResponse(
                new UserProfileResponse("1", "dairy.analyst", "Dairy Analyst", "ANALYST", List.of("DISCOVERY_READ")),
                Instant.now().plusSeconds(3600).toString(),
                null
        );
        when(authService.resolveSession("good-sess")).thenReturn(Optional.of(principal));
        when(authService.getActiveSessionResponse(any(AuthenticatedPrincipal.class))).thenReturn(resp);

        mockMvc.perform(get("/api/v1/auth/session").cookie(new Cookie("DP_SESSION", "good-sess")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.displayName").value("Dairy Analyst"));
    }

    @Test
    void logoutClearsSessionAndCsrfCookiesAndReturns204() throws Exception {
        mockMvc.perform(post("/api/v1/auth/logout").cookie(new Cookie("DP_SESSION", "good-sess")))
                .andExpect(status().isNoContent())
                .andExpect(cookie().maxAge("DP_SESSION", 0))
                .andExpect(cookie().maxAge("XSRF-TOKEN", 0));
    }
}
