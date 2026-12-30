package com.dairypulse.discovery.web;

import com.dairypulse.auth.domain.AuthenticatedPrincipal;
import com.dairypulse.discovery.service.DiscoveryOptionsService;
import com.dairypulse.discovery.service.DiscoveryService;
import com.dairypulse.discovery.web.DiscoveryDtos.DiscoveryDetailResponse;
import com.dairypulse.discovery.web.DiscoveryDtos.DiscoveryDraftRequest;
import com.dairypulse.discovery.web.DiscoveryDtos.DiscoveryListResponse;
import com.dairypulse.discovery.web.DiscoveryDtos.DiscoveryOptionsResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

/**
 * Fully reactive WebFlux + R2DBC controller for reference options, Discovery List, and draft CRUD.
 */
@RestController
@RequestMapping("/api/v1")
public class DiscoveryController {

    private final DiscoveryOptionsService optionsService;
    private final DiscoveryService discoveryService;

    public DiscoveryController(DiscoveryOptionsService optionsService, DiscoveryService discoveryService) {
        this.optionsService = optionsService;
        this.discoveryService = discoveryService;
    }

    @GetMapping("/discovery-options")
    public Mono<ResponseEntity<DiscoveryOptionsResponse>> getOptions() {
        return optionsService.getDiscoveryOptions().map(ResponseEntity::ok);
    }

    @GetMapping("/discoveries")
    public Mono<ResponseEntity<DiscoveryListResponse>> listDiscoveries(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int pageSize,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String market,
            @RequestParam(defaultValue = "updatedAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return discoveryService.listDiscoveries(principal, page, pageSize, search, status, market, sortBy, sortDir)
                .map(ResponseEntity::ok);
    }

    @PostMapping("/discoveries")
    public Mono<ResponseEntity<DiscoveryDetailResponse>> createDraft(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @Valid @RequestBody DiscoveryDraftRequest request
    ) {
        return discoveryService.createDraft(principal, request)
                .map(detail -> ResponseEntity.status(HttpStatus.CREATED).body(detail));
    }

    @GetMapping("/discoveries/{discoveryId}")
    public Mono<ResponseEntity<DiscoveryDetailResponse>> getDiscovery(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @PathVariable String discoveryId
    ) {
        return discoveryService.getDiscovery(principal, discoveryId).map(ResponseEntity::ok);
    }

    @PutMapping("/discoveries/{discoveryId}")
    public Mono<ResponseEntity<DiscoveryDetailResponse>> updateDraft(
            @AuthenticationPrincipal AuthenticatedPrincipal principal,
            @PathVariable String discoveryId,
            @Valid @RequestBody DiscoveryDraftRequest request
    ) {
        return discoveryService.updateDraft(principal, discoveryId, request).map(ResponseEntity::ok);
    }
}
