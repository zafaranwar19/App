package com.dairypulse.discovery.web;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

public final class DiscoveryDtos {

    private DiscoveryDtos() {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record OptionItem(String id, String label, String description) {
    }

    public record SubCategoryOption(String id, String label, String parentCategoryId) {
    }

    public record OptionsConstraints(
            boolean allowCustomKeywords,
            long maxFileSizeBytes,
            int maxFiles,
            List<String> allowedExtensions
    ) {
    }

    public record DiscoveryOptionsResponse(
            List<OptionItem> markets,
            List<OptionItem> categories,
            List<SubCategoryOption> subCategories,
            List<OptionItem> storeNetworks,
            List<OptionItem> timeFrames,
            List<OptionItem> businessObjectives,
            List<OptionItem> brands,
            List<OptionItem> keywords,
            List<OptionItem> dataSources,
            List<OptionItem> searchLocations,
            OptionsConstraints constraints
    ) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record DiscoverySummary(
            String discoveryId,
            String name,
            String createdBy,
            String createdAt,
            String updatedAt,
            String status,
            List<String> markets,
            List<String> businessObjectives,
            String latestJobId
    ) {
    }

    public record DiscoveryListResponse(
            List<DiscoverySummary> items,
            int page,
            int pageSize,
            long totalItems,
            int totalPages
    ) {
    }

    public record DiscoveryDraftRequest(
            @NotBlank(message = "Discovery name is required.")
            @Size(min = 3, max = 120, message = "Discovery name must be between 3 and 120 characters.")
            String discoveryName,
            @NotEmpty(message = "Select at least one market.")
            List<String> markets,
            @NotEmpty(message = "Select at least one category.")
            List<String> categories,
            List<String> subCategories,
            @NotEmpty(message = "Select at least one store network.")
            List<String> storeNetworks,
            @NotEmpty(message = "Select at least one time frame.")
            List<String> timeFrames,
            @NotEmpty(message = "Add at least one business objective.")
            List<String> businessObjectives,
            List<String> brands,
            List<String> keywords,
            @NotEmpty(message = "Select at least one data source.")
            List<String> dataSources,
            @NotEmpty(message = "Select at least one search location.")
            List<String> searchLocations,
            Integer expectedRowVersion
    ) {
    }

    public record DiscoveryDetailResponse(
            String discoveryId,
            String discoveryName,
            String status,
            boolean isDraft,
            int rowVersion,
            String createdBy,
            String createdAt,
            String updatedAt,
            List<String> markets,
            List<String> categories,
            List<String> subCategories,
            List<String> storeNetworks,
            List<String> timeFrames,
            List<String> businessObjectives,
            List<String> brands,
            List<String> keywords,
            List<String> dataSources,
            List<String> searchLocations
    ) {
    }
}
