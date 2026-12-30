package com.dairypulse.discovery;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.when;

import com.dairypulse.auth.config.AuthProperties;
import com.dairypulse.auth.config.SecurityConfig;
import com.dairypulse.auth.domain.AuthenticatedPrincipal;
import com.dairypulse.auth.service.AuthService;
import com.dairypulse.discovery.service.DiscoveryDomainException;
import com.dairypulse.discovery.service.DiscoveryOptionsService;
import com.dairypulse.discovery.service.DiscoveryService;
import com.dairypulse.discovery.web.DiscoveryController;
import com.dairypulse.discovery.web.DiscoveryDtos.DiscoveryDetailResponse;
import com.dairypulse.discovery.web.DiscoveryDtos.DiscoveryListResponse;
import com.dairypulse.discovery.web.DiscoveryDtos.DiscoveryOptionsResponse;
import com.dairypulse.discovery.web.DiscoveryDtos.DiscoverySummary;
import com.dairypulse.discovery.web.DiscoveryDtos.OptionItem;
import com.dairypulse.discovery.web.DiscoveryDtos.OptionsConstraints;
import com.dairypulse.discovery.web.DiscoveryDtos.SubCategoryOption;
import com.dairypulse.shared.web.GlobalExceptionHandler;
import com.dairypulse.shared.web.RequestCorrelationFilter;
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

@WebFluxTest(controllers = DiscoveryController.class)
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
class DiscoveryControllerTest {

    @Autowired
    private WebTestClient webTestClient;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private DiscoveryOptionsService optionsService;

    @MockitoBean
    private DiscoveryService discoveryService;

    private AuthenticatedPrincipal stubPrincipal() {
        return new AuthenticatedPrincipal(
                UUID.randomUUID(), 1L, 1L, "dairy.analyst", "Dairy Analyst",
                "ANALYST", List.of("DISCOVERY_READ", "DISCOVERY_WRITE"), AuthService.sha256Hex("csrf-ok")
        );
    }

    @Test
    void discoveryOptionsRequiresAuth() {
        webTestClient.get()
                .uri("/api/v1/discovery-options")
                .exchange()
                .expectStatus().isUnauthorized()
                .expectBody()
                .jsonPath("$.code").isEqualTo("UNAUTHORIZED");
    }

    @Test
    void discoveryOptionsReturnsSeededShape() {
        when(authService.resolveSession("sess-1")).thenReturn(Mono.just(stubPrincipal()));
        when(optionsService.getDiscoveryOptions()).thenReturn(Mono.just(new DiscoveryOptionsResponse(
                List.of(new OptionItem("MKT-NE", "Northeast US", "NY, MA")),
                List.of(new OptionItem("CAT-YOGURT", "Yogurt & Cultured", "Greek")),
                List.of(new SubCategoryOption("SUB-GREEK", "High-Protein Greek Yogurt", "CAT-YOGURT")),
                List.of(new OptionItem("NET-FLAGSHIP", "Flagship Urban Grocers", "42")),
                List.of(new OptionItem("LAST_30_DAYS", "Last 30 Days", null)),
                List.of(new OptionItem("OBJ-SHARE", "Grow Category Share", null)),
                List.of(new OptionItem("BRD-NORDIC", "Nordic Spoon", null)),
                List.of(new OptionItem("high-protein", "high-protein", null)),
                List.of(new OptionItem("DS-POS", "Point-of-Sale Scanner Feed", null)),
                List.of(new OptionItem("LOC-REGIONAL", "All Selected Markets (Regional)", null)),
                new OptionsConstraints(true, 20971520L, 100, List.of(".xlsx", ".xls", ".csv"))
        )));

        webTestClient.get()
                .uri("/api/v1/discovery-options")
                .cookie("DP_SESSION", "sess-1")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.markets[0].id").isEqualTo("MKT-NE")
                .jsonPath("$.subCategories[0].parentCategoryId").isEqualTo("CAT-YOGURT")
                .jsonPath("$.timeFrames[0].description").doesNotExist();
    }

    @Test
    void listDiscoveriesReturnsPaginatedEnvelope() {
        when(authService.resolveSession("sess-1")).thenReturn(Mono.just(stubPrincipal()));
        when(discoveryService.listDiscoveries(any(), anyInt(), anyInt(), isNull(), isNull(), isNull(), anyString(), anyString()))
                .thenReturn(Mono.just(new DiscoveryListResponse(
                        List.of(new DiscoverySummary(
                                "DISC-1", "Q4 Fresh Milk Growth", "Dairy Analyst",
                                "2026-12-20T00:00:00Z", "2026-12-20T00:00:00Z", "DRAFT",
                                List.of("Northeast US"), List.of("Grow Category Share"), null
                        )),
                        1, 10, 1L, 1
                )));

        webTestClient.get()
                .uri("/api/v1/discoveries?page=1&pageSize=10&sortBy=updatedAt&sortDir=desc")
                .cookie("DP_SESSION", "sess-1")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.items[0].discoveryId").isEqualTo("DISC-1")
                .jsonPath("$.items[0].latestJobId").doesNotExist()
                .jsonPath("$.totalItems").isEqualTo(1);
    }

    @Test
    void createDraftReturns201WithCsrfHeader() {
        when(authService.resolveSession("sess-1")).thenReturn(Mono.just(stubPrincipal()));
        when(authService.verifyCsrfToken("csrf-ok", AuthService.sha256Hex("csrf-ok"))).thenReturn(true);
        when(discoveryService.createDraft(any(), any())).thenReturn(Mono.just(new DiscoveryDetailResponse(
                "DISC-7", "Yogurt Launch", "DRAFT", true, 1, "Dairy Analyst",
                "2026-12-30T10:00:00Z", "2026-12-30T10:00:00Z",
                List.of("MKT-NE"), List.of("CAT-YOGURT"), List.of("SUB-GREEK"),
                List.of("NET-FLAGSHIP"), List.of("LAST_30_DAYS"),
                List.of("Grow Category Share"), List.of("Nordic Spoon"),
                List.of("high-protein"), List.of("DS-POS"), List.of("LOC-REGIONAL")
        )));

        String body = """
                {
                  "discoveryName": "Yogurt Launch",
                  "markets": ["MKT-NE"],
                  "categories": ["CAT-YOGURT"],
                  "subCategories": ["SUB-GREEK"],
                  "storeNetworks": ["NET-FLAGSHIP"],
                  "timeFrames": ["LAST_30_DAYS"],
                  "businessObjectives": ["Grow Category Share"],
                  "brands": ["Nordic Spoon"],
                  "keywords": ["high-protein"],
                  "dataSources": ["DS-POS"],
                  "searchLocations": ["LOC-REGIONAL"]
                }
                """;

        webTestClient.post()
                .uri("/api/v1/discoveries")
                .cookie("DP_SESSION", "sess-1")
                .header("X-CSRF-Token", "csrf-ok")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(body)
                .exchange()
                .expectStatus().isCreated()
                .expectBody()
                .jsonPath("$.discoveryId").isEqualTo("DISC-7")
                .jsonPath("$.status").isEqualTo("DRAFT");
    }

    @Test
    void createDraftWithoutCsrfHeaderReturns403() {
        when(authService.resolveSession("sess-1")).thenReturn(Mono.just(stubPrincipal()));

        webTestClient.post()
                .uri("/api/v1/discoveries")
                .cookie("DP_SESSION", "sess-1")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue("{}")
                .exchange()
                .expectStatus().isForbidden()
                .expectBody()
                .jsonPath("$.code").isEqualTo("CSRF_INVALID");
    }

    @Test
    void updateDraftVersionConflictReturns409() {
        when(authService.resolveSession("sess-1")).thenReturn(Mono.just(stubPrincipal()));
        when(authService.verifyCsrfToken("csrf-ok", AuthService.sha256Hex("csrf-ok"))).thenReturn(true);
        when(discoveryService.updateDraft(any(), anyString(), any())).thenReturn(Mono.error(
                new DiscoveryDomainException(HttpStatus.CONFLICT, "VERSION_CONFLICT", "Reload and try again.")
        ));

        String body = """
                {
                  "discoveryName": "Yogurt Launch",
                  "markets": ["MKT-NE"],
                  "categories": ["CAT-YOGURT"],
                  "subCategories": [],
                  "storeNetworks": ["NET-FLAGSHIP"],
                  "timeFrames": ["LAST_30_DAYS"],
                  "businessObjectives": ["Grow Category Share"],
                  "brands": [],
                  "keywords": [],
                  "dataSources": ["DS-POS"],
                  "searchLocations": ["LOC-REGIONAL"],
                  "expectedRowVersion": 1
                }
                """;

        webTestClient.put()
                .uri("/api/v1/discoveries/DISC-7")
                .cookie("DP_SESSION", "sess-1")
                .header("X-CSRF-Token", "csrf-ok")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(body)
                .exchange()
                .expectStatus().isEqualTo(HttpStatus.CONFLICT)
                .expectBody()
                .jsonPath("$.code").isEqualTo("VERSION_CONFLICT");
    }
}
