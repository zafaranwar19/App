package com.dairypulse.discovery.service;

import com.dairypulse.auth.domain.AuthenticatedPrincipal;
import com.dairypulse.discovery.web.DiscoveryDtos.DiscoveryDetailResponse;
import com.dairypulse.discovery.web.DiscoveryDtos.DiscoveryDraftRequest;
import com.dairypulse.discovery.web.DiscoveryDtos.DiscoveryListResponse;
import com.dairypulse.discovery.web.DiscoveryDtos.DiscoverySummary;
import com.dairypulse.shared.web.ErrorEnvelope;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

/**
 * Reactive discovery list & draft persistence service backed by Spring Data R2DBC DatabaseClient.
 * Every query is unconditionally scoped to the authenticated user's organizationId and deleted_at IS NULL.
 */
@Service
public class DiscoveryService {

    private final DatabaseClient db;

    public DiscoveryService(DatabaseClient db) {
        this.db = db;
    }

    public Mono<DiscoveryListResponse> listDiscoveries(
            AuthenticatedPrincipal principal,
            int page,
            int pageSize,
            String search,
            String status,
            String market,
            String sortBy,
            String sortDir
    ) {
        if (page < 1) {
            return Mono.error(new DiscoveryDomainException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "page must be >= 1."));
        }
        if (pageSize < 1 || pageSize > 50) {
            return Mono.error(new DiscoveryDomainException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "pageSize must be between 1 and 50."));
        }

        final String orderCol;
        final String orderDir;
        final String statusFilter;
        try {
            orderCol = SortAllowlistMapper.resolveSortColumn(sortBy);
            orderDir = SortAllowlistMapper.resolveSortDirection(sortDir);
            statusFilter = SortAllowlistMapper.validateStatusFilter(status);
        } catch (DiscoveryDomainException ex) {
            return Mono.error(ex);
        }

        String searchFilter = (search == null || search.isBlank()) ? null : "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
        String marketFilter = (market == null || market.isBlank()) ? null : "%" + market.trim().toLowerCase(Locale.ROOT) + "%";

        StringBuilder where = new StringBuilder(" WHERE d.organization_id = :orgId AND d.deleted_at IS NULL ");
        if (statusFilter != null) {
            where.append(" AND d.lifecycle_status = :status ");
        }
        if (searchFilter != null) {
            where.append(" AND (LOWER(d.name) LIKE :search OR LOWER('DISC-' || d.id) LIKE :search OR LOWER(u.display_name) LIKE :search) ");
        }
        if (marketFilter != null) {
            where.append(" AND EXISTS (SELECT 1 FROM dairy_farm.discovery_market dm2 "
                    + "JOIN dairy_farm.market m2 ON m2.id = dm2.market_id "
                    + "WHERE dm2.discovery_id = d.id AND (LOWER(m2.name) LIKE :market OR LOWER(m2.code) LIKE :market)) ");
        }

        String countSql = "SELECT COUNT(*) AS cnt FROM dairy_farm.discovery d "
                + "JOIN dairy_farm.app_user u ON u.id = d.created_by_user_id " + where;
        String listSql = "SELECT d.id, d.name, d.lifecycle_status, d.created_at, d.updated_at, u.display_name AS created_by, "
                + "(SELECT pr.job_id FROM dairy_farm.pipeline_run pr WHERE pr.discovery_id = d.id ORDER BY pr.created_at DESC LIMIT 1) AS latest_job_id, "
                + "COALESCE((SELECT ARRAY_AGG(m.name ORDER BY m.name) FROM dairy_farm.discovery_market dm "
                + "  JOIN dairy_farm.market m ON m.id = dm.market_id WHERE dm.discovery_id = d.id), ARRAY[]::text[]) AS markets, "
                + "COALESCE((SELECT ARRAY_AGG(COALESCE(bo.title, dbo.custom_objective_text) ORDER BY dbo.id) "
                + "  FROM dairy_farm.discovery_business_objective dbo "
                + "  LEFT JOIN dairy_farm.business_objective bo ON bo.id = dbo.business_objective_id "
                + "  WHERE dbo.discovery_id = d.id), ARRAY[]::text[]) AS objectives "
                + "FROM dairy_farm.discovery d "
                + "JOIN dairy_farm.app_user u ON u.id = d.created_by_user_id "
                + where
                + " ORDER BY " + orderCol + " " + orderDir + ", d.id DESC "
                + " LIMIT :limit OFFSET :offset";

        DatabaseClient.GenericExecuteSpec countSpec = bindFilters(db.sql(countSql), principal.organizationId(), statusFilter, searchFilter, marketFilter);
        Mono<Long> totalMono = countSpec.map((row, meta) -> {
            Long cnt = row.get("cnt", Long.class);
            return cnt == null ? 0L : cnt;
        }).one().defaultIfEmpty(0L);

        int offset = (page - 1) * pageSize;
        DatabaseClient.GenericExecuteSpec listSpec = bindFilters(db.sql(listSql), principal.organizationId(), statusFilter, searchFilter, marketFilter)
                .bind("limit", pageSize)
                .bind("offset", offset);

        Mono<List<DiscoverySummary>> itemsMono = listSpec.map((row, meta) -> {
            Long id = row.get("id", Long.class);
            String[] mkts = row.get("markets", String[].class);
            String[] objs = row.get("objectives", String[].class);
            Instant created = row.get("created_at", Instant.class);
            Instant updated = row.get("updated_at", Instant.class);
            return new DiscoverySummary(
                    formatDiscoveryId(id),
                    row.get("name", String.class),
                    row.get("created_by", String.class),
                    created != null ? created.toString() : "",
                    updated != null ? updated.toString() : "",
                    row.get("lifecycle_status", String.class),
                    mkts == null ? List.of() : List.of(mkts),
                    objs == null ? List.of() : List.of(objs),
                    row.get("latest_job_id", String.class)
            );
        }).all().collectList();

        return Mono.zip(itemsMono, totalMono)
                .map(tuple -> {
                    long total = tuple.getT2();
                    int totalPages = total == 0 ? 1 : (int) Math.ceil((double) total / pageSize);
                    return new DiscoveryListResponse(tuple.getT1(), page, pageSize, total, totalPages);
                });
    }

    @Transactional
    public Mono<DiscoveryDetailResponse> createDraft(AuthenticatedPrincipal principal, DiscoveryDraftRequest request) {
        return validateAndResolveInputs(request)
                .flatMap(resolved -> db.sql(
                                "INSERT INTO dairy_farm.discovery "
                                        + "(organization_id, name, lifecycle_status, is_draft, row_version, created_by_user_id, updated_by_user_id) "
                                        + "VALUES (:orgId, :name, 'DRAFT', TRUE, 1, :userId, :userId) "
                                        + "RETURNING id"
                        )
                        .bind("orgId", principal.organizationId())
                        .bind("name", request.discoveryName().trim())
                        .bind("userId", principal.userId())
                        .map((row, meta) -> row.get("id", Long.class))
                        .one()
                        .flatMap(discoveryId -> insertJunctions(discoveryId, resolved)
                                .then(getDiscoveryById(principal, discoveryId))));
    }

    public Mono<DiscoveryDetailResponse> getDiscovery(AuthenticatedPrincipal principal, String rawDiscoveryId) {
        Long id = parseDiscoveryId(rawDiscoveryId);
        return getDiscoveryById(principal, id);
    }

    @Transactional
    public Mono<DiscoveryDetailResponse> updateDraft(
            AuthenticatedPrincipal principal,
            String rawDiscoveryId,
            DiscoveryDraftRequest request
    ) {
        Long id = parseDiscoveryId(rawDiscoveryId);
        return db.sql(
                        "SELECT id, lifecycle_status, row_version FROM dairy_farm.discovery "
                                + "WHERE id = :id AND organization_id = :orgId AND deleted_at IS NULL"
                )
                .bind("id", id)
                .bind("orgId", principal.organizationId())
                .map((row, meta) -> new DiscoveryHeader(
                        row.get("id", Long.class),
                        row.get("lifecycle_status", String.class),
                        row.get("row_version", Integer.class)
                ))
                .one()
                .switchIfEmpty(Mono.error(new DiscoveryDomainException(
                        HttpStatus.NOT_FOUND, "NOT_FOUND", "Discovery not found."
                )))
                .flatMap(existing -> {
                    if (!"DRAFT".equals(existing.status())) {
                        return Mono.error(new DiscoveryDomainException(
                                HttpStatus.CONFLICT, "INVALID_STATE", "Only DRAFT discoveries can be modified."
                        ));
                    }
                    if (request.expectedRowVersion() != null && !request.expectedRowVersion().equals(existing.rowVersion())) {
                        return Mono.error(new DiscoveryDomainException(
                                HttpStatus.CONFLICT, "VERSION_CONFLICT",
                                "This discovery was updated elsewhere. Reload and try again."
                        ));
                    }
                    return validateAndResolveInputs(request)
                            .flatMap(resolved -> db.sql(
                                            "UPDATE dairy_farm.discovery "
                                                    + "SET name = :name, updated_by_user_id = :userId, row_version = row_version + 1, updated_at = NOW() "
                                                    + "WHERE id = :id AND organization_id = :orgId AND row_version = :ver"
                                    )
                                    .bind("name", request.discoveryName().trim())
                                    .bind("userId", principal.userId())
                                    .bind("id", id)
                                    .bind("orgId", principal.organizationId())
                                    .bind("ver", existing.rowVersion())
                                    .fetch()
                                    .rowsUpdated()
                                    .flatMap(updated -> {
                                        if (updated == 0) {
                                            return Mono.error(new DiscoveryDomainException(
                                                    HttpStatus.CONFLICT, "VERSION_CONFLICT",
                                                    "Concurrent update detected. Reload and try again."
                                            ));
                                        }
                                        return deleteJunctions(id)
                                                .then(insertJunctions(id, resolved))
                                                .then(getDiscoveryById(principal, id));
                                    }));
                });
    }

    private Mono<DiscoveryDetailResponse> getDiscoveryById(AuthenticatedPrincipal principal, Long id) {
        Mono<DiscoveryMeta> metaMono = db.sql(
                        "SELECT d.id, d.name, d.lifecycle_status, d.is_draft, d.row_version, d.created_at, d.updated_at, u.display_name "
                                + "FROM dairy_farm.discovery d JOIN dairy_farm.app_user u ON u.id = d.created_by_user_id "
                                + "WHERE d.id = :id AND d.organization_id = :orgId AND d.deleted_at IS NULL"
                )
                .bind("id", id)
                .bind("orgId", principal.organizationId())
                .map((row, meta) -> new DiscoveryMeta(
                        row.get("id", Long.class),
                        row.get("name", String.class),
                        row.get("lifecycle_status", String.class),
                        Boolean.TRUE.equals(row.get("is_draft", Boolean.class)),
                        row.get("row_version", Integer.class),
                        row.get("display_name", String.class),
                        row.get("created_at", Instant.class),
                        row.get("updated_at", Instant.class)
                ))
                .one()
                .switchIfEmpty(Mono.error(new DiscoveryDomainException(
                        HttpStatus.NOT_FOUND, "NOT_FOUND", "Discovery not found."
                )));

        return metaMono.flatMap(meta -> Mono.zip(
                        List.of(
                                fetchCodes("SELECT m.code AS val FROM dairy_farm.discovery_market dm JOIN dairy_farm.market m ON m.id = dm.market_id WHERE dm.discovery_id = :id ORDER BY m.id", id),
                                fetchCodes("SELECT c.code AS val FROM dairy_farm.discovery_category dc JOIN dairy_farm.product_category c ON c.id = dc.category_id WHERE dc.discovery_id = :id ORDER BY c.id", id),
                                fetchCodes("SELECT s.code AS val FROM dairy_farm.discovery_subcategory ds JOIN dairy_farm.product_subcategory s ON s.id = ds.subcategory_id WHERE ds.discovery_id = :id ORDER BY s.id", id),
                                fetchCodes("SELECT sn.code AS val FROM dairy_farm.discovery_store_network dsn JOIN dairy_farm.store_network sn ON sn.id = dsn.store_network_id WHERE dsn.discovery_id = :id ORDER BY sn.id", id),
                                fetchCodes("SELECT tf.code AS val FROM dairy_farm.discovery_time_frame dtf JOIN dairy_farm.time_frame tf ON tf.id = dtf.time_frame_id WHERE dtf.discovery_id = :id ORDER BY tf.id", id),
                                fetchCodes("SELECT COALESCE(bo.title, dbo.custom_objective_text) AS val FROM dairy_farm.discovery_business_objective dbo LEFT JOIN dairy_farm.business_objective bo ON bo.id = dbo.business_objective_id WHERE dbo.discovery_id = :id ORDER BY dbo.id", id),
                                fetchCodes("SELECT COALESCE(b.name, db.custom_brand_name) AS val FROM dairy_farm.discovery_brand db LEFT JOIN dairy_farm.brand b ON b.id = db.brand_id WHERE db.discovery_id = :id ORDER BY db.id", id),
                                fetchCodes("SELECT COALESCE(k.display_term, dk.custom_keyword_text) AS val FROM dairy_farm.discovery_keyword dk LEFT JOIN dairy_farm.keyword k ON k.id = dk.keyword_id WHERE dk.discovery_id = :id ORDER BY dk.id", id),
                                fetchCodes("SELECT ds.code AS val FROM dairy_farm.discovery_data_source dds JOIN dairy_farm.data_source ds ON ds.id = dds.data_source_id WHERE dds.discovery_id = :id ORDER BY ds.id", id),
                                fetchCodes("SELECT sl.code AS val FROM dairy_farm.discovery_search_location dsl JOIN dairy_farm.search_location sl ON sl.id = dsl.search_location_id WHERE dsl.discovery_id = :id ORDER BY sl.id", id)
                        ),
                        arr -> new DiscoveryDetailResponse(
                                formatDiscoveryId(meta.id()),
                                meta.name(),
                                meta.status(),
                                meta.isDraft(),
                                meta.rowVersion(),
                                meta.createdBy(),
                                meta.createdAt() != null ? meta.createdAt().toString() : "",
                                meta.updatedAt() != null ? meta.updatedAt().toString() : "",
                                castList(arr[0]),
                                castList(arr[1]),
                                castList(arr[2]),
                                castList(arr[3]),
                                castList(arr[4]),
                                castList(arr[5]),
                                castList(arr[6]),
                                castList(arr[7]),
                                castList(arr[8]),
                                castList(arr[9])
                        )
                ));
    }

    private Mono<ResolvedInputs> validateAndResolveInputs(DiscoveryDraftRequest request) {
        List<String> markets = dedupeTrimmed(request.markets());
        List<String> categories = dedupeTrimmed(request.categories());
        List<String> subCategories = dedupeTrimmed(request.subCategories());
        List<String> storeNetworks = dedupeTrimmed(request.storeNetworks());
        List<String> timeFrames = dedupeTrimmed(request.timeFrames());
        List<String> dataSources = dedupeTrimmed(request.dataSources());
        List<String> searchLocations = dedupeTrimmed(request.searchLocations());

        List<String> objectives = normalizeOpenEnded(request.businessObjectives(), 120, "businessObjectives");
        List<String> brands = normalizeOpenEnded(request.brands(), 80, "brands");
        List<String> keywords = normalizeOpenEnded(request.keywords(), 60, "keywords");

        Mono<Map<String, Long>> mktMap = loadCodeIdMap("SELECT code, id FROM dairy_farm.market WHERE is_active = TRUE");
        Mono<Map<String, Long>> catMap = loadCodeIdMap("SELECT code, id FROM dairy_farm.product_category WHERE is_active = TRUE");
        Mono<Map<String, SubCatRef>> subMap = loadSubCatMap();
        Mono<Map<String, Long>> netMap = loadCodeIdMap("SELECT code, id FROM dairy_farm.store_network WHERE is_active = TRUE");
        Mono<Map<String, Long>> tfMap = loadCodeIdMap("SELECT code, id FROM dairy_farm.time_frame WHERE is_active = TRUE");
        Mono<Map<String, Long>> dsMap = loadCodeIdMap("SELECT code, id FROM dairy_farm.data_source WHERE is_active = TRUE");
        Mono<Map<String, Long>> slMap = loadCodeIdMap("SELECT code, id FROM dairy_farm.search_location WHERE is_active = TRUE");
        Mono<Map<String, Long>> objMap = loadLookupByCodeOrLabel("SELECT id, code, title AS label FROM dairy_farm.business_objective WHERE is_active = TRUE");
        Mono<Map<String, Long>> brdMap = loadLookupByCodeOrLabel("SELECT id, code, name AS label FROM dairy_farm.brand WHERE is_active = TRUE");
        Mono<Map<String, Long>> kwMap = loadLookupByCodeOrLabel("SELECT id, normalized_term AS code, display_term AS label FROM dairy_farm.keyword WHERE is_active = TRUE");

        return Mono.zip(
                        List.of(mktMap, catMap, subMap, netMap, tfMap, dsMap, slMap, objMap, brdMap, kwMap),
                        arr -> {
                            List<ErrorEnvelope.FieldDetail> errors = new ArrayList<>();
                            List<Long> marketIds = resolveRequiredIds(markets, castMap(arr[0]), "markets", errors);
                            List<Long> categoryIds = resolveRequiredIds(categories, castMap(arr[1]), "categories", errors);
                            List<Long> netIds = resolveRequiredIds(storeNetworks, castMap(arr[3]), "storeNetworks", errors);
                            List<Long> tfIds = resolveRequiredIds(timeFrames, castMap(arr[4]), "timeFrames", errors);
                            List<Long> dsIds = resolveRequiredIds(dataSources, castMap(arr[5]), "dataSources", errors);
                            List<Long> slIds = resolveRequiredIds(searchLocations, castMap(arr[6]), "searchLocations", errors);

                            Set<Long> selectedCatIdSet = Set.copyOf(categoryIds);
                            Map<String, SubCatRef> subLookup = castSubMap(arr[2]);
                            List<SubCatRef> resolvedSubs = new ArrayList<>();
                            for (String subCode : subCategories) {
                                SubCatRef ref = subLookup.get(subCode);
                                if (ref == null) {
                                    errors.add(new ErrorEnvelope.FieldDetail("subCategories", "Unknown or inactive subcategory: " + subCode));
                                } else if (!selectedCatIdSet.contains(ref.categoryId())) {
                                    errors.add(new ErrorEnvelope.FieldDetail("subCategories", "Subcategory " + subCode + " does not belong to any selected category."));
                                } else {
                                    resolvedSubs.add(ref);
                                }
                            }

                            if (!errors.isEmpty()) {
                                throw new DiscoveryDomainException(
                                        HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                                        "One or more discovery selections are invalid.", errors
                                );
                            }

                            return new ResolvedInputs(
                                    marketIds, categoryIds, resolvedSubs, netIds, tfIds, dsIds, slIds,
                                    classifyOpenEnded(objectives, castMap(arr[7])),
                                    classifyOpenEnded(brands, castMap(arr[8])),
                                    classifyOpenEnded(keywords, castMap(arr[9]))
                            );
                        }
                );
    }

    private Mono<Void> insertJunctions(Long discoveryId, ResolvedInputs r) {
        return Flux.fromIterable(r.marketIds())
                .concatMap(mid -> db.sql("INSERT INTO dairy_farm.discovery_market (discovery_id, market_id) VALUES (:d, :m)")
                        .bind("d", discoveryId).bind("m", mid).fetch().rowsUpdated())
                .thenMany(Flux.fromIterable(r.categoryIds())
                        .concatMap(cid -> db.sql("INSERT INTO dairy_farm.discovery_category (discovery_id, category_id) VALUES (:d, :c)")
                                .bind("d", discoveryId).bind("c", cid).fetch().rowsUpdated()))
                .thenMany(Flux.fromIterable(r.subCategories())
                        .concatMap(sub -> db.sql("INSERT INTO dairy_farm.discovery_subcategory (discovery_id, subcategory_id, category_id) VALUES (:d, :s, :c)")
                                .bind("d", discoveryId).bind("s", sub.id()).bind("c", sub.categoryId()).fetch().rowsUpdated()))
                .thenMany(Flux.fromIterable(r.storeNetworkIds())
                        .concatMap(id -> db.sql("INSERT INTO dairy_farm.discovery_store_network (discovery_id, store_network_id) VALUES (:d, :v)")
                                .bind("d", discoveryId).bind("v", id).fetch().rowsUpdated()))
                .thenMany(Flux.fromIterable(r.timeFrameIds())
                        .concatMap(id -> db.sql("INSERT INTO dairy_farm.discovery_time_frame (discovery_id, time_frame_id) VALUES (:d, :v)")
                                .bind("d", discoveryId).bind("v", id).fetch().rowsUpdated()))
                .thenMany(Flux.fromIterable(r.dataSourceIds())
                        .concatMap(id -> db.sql("INSERT INTO dairy_farm.discovery_data_source (discovery_id, data_source_id) VALUES (:d, :v)")
                                .bind("d", discoveryId).bind("v", id).fetch().rowsUpdated()))
                .thenMany(Flux.fromIterable(r.searchLocationIds())
                        .concatMap(id -> db.sql("INSERT INTO dairy_farm.discovery_search_location (discovery_id, search_location_id) VALUES (:d, :v)")
                                .bind("d", discoveryId).bind("v", id).fetch().rowsUpdated()))
                .thenMany(Flux.fromIterable(r.objectives())
                        .concatMap(e -> insertOpenEnded(
                                "dairy_farm.discovery_business_objective", "business_objective_id", "custom_objective_text",
                                discoveryId, e
                        )))
                .thenMany(Flux.fromIterable(r.brands())
                        .concatMap(e -> insertOpenEnded(
                                "dairy_farm.discovery_brand", "brand_id", "custom_brand_name",
                                discoveryId, e
                        )))
                .thenMany(Flux.fromIterable(r.keywords())
                        .concatMap(e -> insertOpenEnded(
                                "dairy_farm.discovery_keyword", "keyword_id", "custom_keyword_text",
                                discoveryId, e
                        )))
                .then();
    }

    private Mono<Long> insertOpenEnded(String table, String fkCol, String customCol, Long discoveryId, OpenEndedEntry e) {
        if (e.suggestedId() != null) {
            return db.sql("INSERT INTO " + table + " (discovery_id, " + fkCol + ", " + customCol + ", source_type) "
                            + "VALUES (:d, :fk, NULL, 'SUGGESTED')")
                    .bind("d", discoveryId)
                    .bind("fk", e.suggestedId())
                    .fetch().rowsUpdated();
        }
        return db.sql("INSERT INTO " + table + " (discovery_id, " + fkCol + ", " + customCol + ", source_type) "
                        + "VALUES (:d, NULL, :txt, 'CUSTOM')")
                .bind("d", discoveryId)
                .bind("txt", e.customText())
                .fetch().rowsUpdated();
    }

    private Mono<Void> deleteJunctions(Long discoveryId) {
        List<String> tables = List.of(
                "discovery_subcategory", "discovery_category", "discovery_market",
                "discovery_store_network", "discovery_time_frame", "discovery_data_source",
                "discovery_search_location", "discovery_business_objective", "discovery_brand", "discovery_keyword"
        );
        return Flux.fromIterable(tables)
                .concatMap(t -> db.sql("DELETE FROM dairy_farm." + t + " WHERE discovery_id = :d")
                        .bind("d", discoveryId).fetch().rowsUpdated())
                .then();
    }

    private DatabaseClient.GenericExecuteSpec bindFilters(
            DatabaseClient.GenericExecuteSpec spec,
            Long orgId,
            String statusFilter,
            String searchFilter,
            String marketFilter
    ) {
        spec = spec.bind("orgId", orgId);
        if (statusFilter != null) {
            spec = spec.bind("status", statusFilter);
        }
        if (searchFilter != null) {
            spec = spec.bind("search", searchFilter);
        }
        if (marketFilter != null) {
            spec = spec.bind("market", marketFilter);
        }
        return spec;
    }

    private Mono<List<String>> fetchCodes(String sql, Long discoveryId) {
        return db.sql(sql)
                .bind("id", discoveryId)
                .map((row, meta) -> row.get("val", String.class))
                .all()
                .collectList();
    }

    private Mono<Map<String, Long>> loadCodeIdMap(String sql) {
        return db.sql(sql)
                .map((row, meta) -> Map.entry(row.get("code", String.class), row.get("id", Long.class)))
                .all()
                .collectMap(Map.Entry::getKey, Map.Entry::getValue);
    }

    private Mono<Map<String, Long>> loadLookupByCodeOrLabel(String sql) {
        return db.sql(sql)
                .map((row, meta) -> new LookupRow(
                        row.get("id", Long.class),
                        row.get("code", String.class),
                        row.get("label", String.class)
                ))
                .all()
                .collectList()
                .map(rows -> {
                    Map<String, Long> map = new LinkedHashMap<>();
                    for (LookupRow r : rows) {
                        if (r.code() != null) {
                            map.put(r.code().toLowerCase(Locale.ROOT), r.id());
                        }
                        if (r.label() != null) {
                            map.put(r.label().toLowerCase(Locale.ROOT), r.id());
                        }
                    }
                    return map;
                });
    }

    private Mono<Map<String, SubCatRef>> loadSubCatMap() {
        return db.sql("SELECT id, category_id, code FROM dairy_farm.product_subcategory WHERE is_active = TRUE")
                .map((row, meta) -> new SubCatRef(
                        row.get("id", Long.class),
                        row.get("category_id", Long.class),
                        row.get("code", String.class)
                ))
                .all()
                .collectMap(SubCatRef::code, r -> r);
    }

    static List<String> normalizeOpenEnded(List<String> items, int maxLen, String field) {
        if (items == null) {
            return List.of();
        }
        Map<String, String> deduped = new LinkedHashMap<>();
        for (String raw : items) {
            if (raw == null) {
                continue;
            }
            String trimmed = raw.trim();
            if (trimmed.isEmpty()) {
                continue;
            }
            if (trimmed.length() > maxLen) {
                throw new DiscoveryDomainException(
                        HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                        "Entry exceeds max length (" + maxLen + " chars).",
                        List.of(new ErrorEnvelope.FieldDetail(field, "Max length is " + maxLen + " characters."))
                );
            }
            deduped.putIfAbsent(trimmed.toLowerCase(Locale.ROOT), trimmed);
        }
        return List.copyOf(deduped.values());
    }

    private static List<String> dedupeTrimmed(List<String> items) {
        if (items == null) {
            return List.of();
        }
        Set<String> set = new LinkedHashSet<>();
        for (String raw : items) {
            if (raw != null && !raw.trim().isEmpty()) {
                set.add(raw.trim());
            }
        }
        return List.copyOf(set);
    }

    private static List<Long> resolveRequiredIds(
            List<String> codes,
            Map<String, Long> lookup,
            String field,
            List<ErrorEnvelope.FieldDetail> errors
    ) {
        List<Long> ids = new ArrayList<>();
        for (String code : codes) {
            Long id = lookup.get(code);
            if (id == null) {
                errors.add(new ErrorEnvelope.FieldDetail(field, "Unknown or inactive reference value: " + code));
            } else {
                ids.add(id);
            }
        }
        return ids;
    }

    private static List<OpenEndedEntry> classifyOpenEnded(List<String> values, Map<String, Long> lookup) {
        List<OpenEndedEntry> entries = new ArrayList<>();
        for (String v : values) {
            Long id = lookup.get(v.toLowerCase(Locale.ROOT));
            if (id != null) {
                entries.add(new OpenEndedEntry(id, null));
            } else {
                entries.add(new OpenEndedEntry(null, v));
            }
        }
        return entries;
    }

    public static String formatDiscoveryId(Long id) {
        return id == null ? "" : "DISC-" + id;
    }

    public static Long parseDiscoveryId(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new DiscoveryDomainException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Invalid discoveryId.");
        }
        String stripped = raw.trim().toUpperCase(Locale.ROOT).replaceFirst("^DISC-", "");
        try {
            long id = Long.parseLong(stripped);
            if (id <= 0) {
                throw new NumberFormatException("non-positive");
            }
            return id;
        } catch (NumberFormatException ex) {
            throw new DiscoveryDomainException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Invalid discoveryId format.");
        }
    }

    @SuppressWarnings("unchecked")
    private static <T> List<T> castList(Object o) {
        return (List<T>) o;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Long> castMap(Object o) {
        return (Map<String, Long>) o;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, SubCatRef> castSubMap(Object o) {
        return (Map<String, SubCatRef>) o;
    }

    private record DiscoveryHeader(Long id, String status, Integer rowVersion) {
    }

    private record DiscoveryMeta(
            Long id, String name, String status, boolean isDraft, int rowVersion,
            String createdBy, Instant createdAt, Instant updatedAt
    ) {
    }

    private record LookupRow(Long id, String code, String label) {
    }

    private record SubCatRef(Long id, Long categoryId, String code) {
    }

    private record OpenEndedEntry(Long suggestedId, String customText) {
    }

    private record ResolvedInputs(
            List<Long> marketIds,
            List<Long> categoryIds,
            List<SubCatRef> subCategories,
            List<Long> storeNetworkIds,
            List<Long> timeFrameIds,
            List<Long> dataSourceIds,
            List<Long> searchLocationIds,
            List<OpenEndedEntry> objectives,
            List<OpenEndedEntry> brands,
            List<OpenEndedEntry> keywords
    ) {
    }
}
