package com.dairypulse.discovery.service;

import com.dairypulse.discovery.web.DiscoveryDtos.DiscoveryOptionsResponse;
import com.dairypulse.discovery.web.DiscoveryDtos.OptionItem;
import com.dairypulse.discovery.web.DiscoveryDtos.OptionsConstraints;
import com.dairypulse.discovery.web.DiscoveryDtos.SubCategoryOption;
import java.util.List;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

/**
 * Reactive reader for all 10 verified active master reference tables in dairy_farm.
 */
@Service
public class DiscoveryOptionsService {

    private final DatabaseClient db;

    public DiscoveryOptionsService(DatabaseClient db) {
        this.db = db;
    }

    public Mono<DiscoveryOptionsResponse> getDiscoveryOptions() {
        Mono<List<OptionItem>> markets = fetchOptions(
                "SELECT code, name, region_summary FROM dairy_farm.market WHERE is_active = TRUE ORDER BY id",
                "code", "name", "region_summary"
        );
        Mono<List<OptionItem>> categories = fetchOptions(
                "SELECT code, name, description FROM dairy_farm.product_category WHERE is_active = TRUE ORDER BY id",
                "code", "name", "description"
        );
        Mono<List<SubCategoryOption>> subCategories = db.sql(
                        "SELECT s.code, s.name, c.code AS parent_code "
                                + "FROM dairy_farm.product_subcategory s "
                                + "JOIN dairy_farm.product_category c ON c.id = s.category_id "
                                + "WHERE s.is_active = TRUE AND c.is_active = TRUE ORDER BY s.id"
                )
                .map((row, meta) -> new SubCategoryOption(
                        row.get("code", String.class),
                        row.get("name", String.class),
                        row.get("parent_code", String.class)
                ))
                .all()
                .collectList();
        Mono<List<OptionItem>> storeNetworks = fetchOptions(
                "SELECT code, name, store_count_label FROM dairy_farm.store_network WHERE is_active = TRUE ORDER BY id",
                "code", "name", "store_count_label"
        );
        Mono<List<OptionItem>> timeFrames = fetchOptions(
                "SELECT code, label, NULL::text AS desc_col FROM dairy_farm.time_frame WHERE is_active = TRUE ORDER BY duration_days",
                "code", "label", "desc_col"
        );
        Mono<List<OptionItem>> businessObjectives = fetchOptions(
                "SELECT code, title, NULL::text AS desc_col FROM dairy_farm.business_objective WHERE is_active = TRUE AND is_suggested = TRUE ORDER BY id",
                "code", "title", "desc_col"
        );
        Mono<List<OptionItem>> brands = fetchOptions(
                "SELECT code, name, NULL::text AS desc_col FROM dairy_farm.brand WHERE is_active = TRUE AND is_suggested = TRUE ORDER BY id",
                "code", "name", "desc_col"
        );
        Mono<List<OptionItem>> keywords = fetchOptions(
                "SELECT normalized_term, display_term, NULL::text AS desc_col FROM dairy_farm.keyword WHERE is_active = TRUE AND is_suggested = TRUE ORDER BY id",
                "normalized_term", "display_term", "desc_col"
        );
        Mono<List<OptionItem>> dataSources = fetchOptions(
                "SELECT code, name, source_summary FROM dairy_farm.data_source WHERE is_active = TRUE ORDER BY id",
                "code", "name", "source_summary"
        );
        Mono<List<OptionItem>> searchLocations = fetchOptions(
                "SELECT code, name, NULL::text AS desc_col FROM dairy_farm.search_location WHERE is_active = TRUE ORDER BY id",
                "code", "name", "desc_col"
        );

        OptionsConstraints constraints = new OptionsConstraints(
                true,
                20L * 1024L * 1024L,
                100,
                List.of(".xlsx", ".xls", ".csv")
        );

        return Mono.zip(
                        List.of(markets, categories, subCategories, storeNetworks, timeFrames,
                                businessObjectives, brands, keywords, dataSources, searchLocations),
                        arr -> new DiscoveryOptionsResponse(
                                castList(arr[0]),
                                castList(arr[1]),
                                castList(arr[2]),
                                castList(arr[3]),
                                castList(arr[4]),
                                castList(arr[5]),
                                castList(arr[6]),
                                castList(arr[7]),
                                castList(arr[8]),
                                castList(arr[9]),
                                constraints
                        )
                );
    }

    private Mono<List<OptionItem>> fetchOptions(String sql, String idCol, String labelCol, String descCol) {
        return db.sql(sql)
                .map((row, meta) -> new OptionItem(
                        row.get(idCol, String.class),
                        row.get(labelCol, String.class),
                        row.get(descCol, String.class)
                ))
                .all()
                .collectList();
    }

    @SuppressWarnings("unchecked")
    private static <T> List<T> castList(Object value) {
        return (List<T>) value;
    }
}
