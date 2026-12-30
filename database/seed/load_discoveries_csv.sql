\set ON_ERROR_STOP on
BEGIN;

CREATE TEMP TABLE stg_discovery (
  organization_id BIGINT,
  name VARCHAR(200),
  lifecycle_status VARCHAR(32),
  is_draft BOOLEAN,
  row_version INT,
  created_by_user_id BIGINT,
  updated_by_user_id BIGINT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) ON COMMIT DROP;
\copy stg_discovery FROM 'discovery.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.discovery (
  organization_id, name, lifecycle_status, is_draft, row_version,
  created_by_user_id, updated_by_user_id, created_at, updated_at
)
SELECT
  s.organization_id, s.name, s.lifecycle_status, s.is_draft, s.row_version,
  s.created_by_user_id, s.updated_by_user_id, s.created_at, s.updated_at
FROM stg_discovery s
WHERE NOT EXISTS (
  SELECT 1 FROM dairy_farm.discovery d
  WHERE d.organization_id = s.organization_id AND d.name = s.name AND d.deleted_at IS NULL
);

CREATE TEMP TABLE stg_dm (discovery_name VARCHAR(200), market_code VARCHAR(32)) ON COMMIT DROP;
\copy stg_dm FROM 'discovery_market.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.discovery_market (discovery_id, market_id)
SELECT d.id, m.id
FROM stg_dm s
JOIN dairy_farm.discovery d ON d.name = s.discovery_name AND d.deleted_at IS NULL
JOIN dairy_farm.market m ON m.code = s.market_code
ON CONFLICT DO NOTHING;

CREATE TEMP TABLE stg_dsn (discovery_name VARCHAR(200), store_network_code VARCHAR(32)) ON COMMIT DROP;
\copy stg_dsn FROM 'discovery_store_network.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.discovery_store_network (discovery_id, store_network_id)
SELECT d.id, n.id
FROM stg_dsn s
JOIN dairy_farm.discovery d ON d.name = s.discovery_name AND d.deleted_at IS NULL
JOIN dairy_farm.store_network n ON n.code = s.store_network_code
ON CONFLICT DO NOTHING;

CREATE TEMP TABLE stg_dsl (discovery_name VARCHAR(200), search_location_code VARCHAR(40)) ON COMMIT DROP;
\copy stg_dsl FROM 'discovery_search_location.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.discovery_search_location (discovery_id, search_location_id)
SELECT d.id, l.id
FROM stg_dsl s
JOIN dairy_farm.discovery d ON d.name = s.discovery_name AND d.deleted_at IS NULL
JOIN dairy_farm.search_location l ON l.code = s.search_location_code
ON CONFLICT DO NOTHING;

CREATE TEMP TABLE stg_dc (discovery_name VARCHAR(200), category_code VARCHAR(40)) ON COMMIT DROP;
\copy stg_dc FROM 'discovery_category.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.discovery_category (discovery_id, category_id)
SELECT d.id, c.id
FROM stg_dc s
JOIN dairy_farm.discovery d ON d.name = s.discovery_name AND d.deleted_at IS NULL
JOIN dairy_farm.product_category c ON c.code = s.category_code
ON CONFLICT DO NOTHING;

CREATE TEMP TABLE stg_dsc (discovery_name VARCHAR(200), subcategory_code VARCHAR(50), category_code VARCHAR(40)) ON COMMIT DROP;
\copy stg_dsc FROM 'discovery_subcategory.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.discovery_subcategory (discovery_id, subcategory_id, category_id)
SELECT d.id, sc.id, c.id
FROM stg_dsc s
JOIN dairy_farm.discovery d ON d.name = s.discovery_name AND d.deleted_at IS NULL
JOIN dairy_farm.product_category c ON c.code = s.category_code
JOIN dairy_farm.product_subcategory sc ON sc.code = s.subcategory_code AND sc.category_id = c.id
ON CONFLICT DO NOTHING;

CREATE TEMP TABLE stg_dtf (discovery_name VARCHAR(200), time_frame_code VARCHAR(32)) ON COMMIT DROP;
\copy stg_dtf FROM 'discovery_time_frame.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.discovery_time_frame (discovery_id, time_frame_id)
SELECT d.id, tf.id
FROM stg_dtf s
JOIN dairy_farm.discovery d ON d.name = s.discovery_name AND d.deleted_at IS NULL
JOIN dairy_farm.time_frame tf ON tf.code = s.time_frame_code
ON CONFLICT DO NOTHING;

CREATE TEMP TABLE stg_dds (discovery_name VARCHAR(200), data_source_code VARCHAR(50)) ON COMMIT DROP;
\copy stg_dds FROM 'discovery_data_source.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.discovery_data_source (discovery_id, data_source_id)
SELECT d.id, ds.id
FROM stg_dds s
JOIN dairy_farm.discovery d ON d.name = s.discovery_name AND d.deleted_at IS NULL
JOIN dairy_farm.data_source ds ON ds.code = s.data_source_code
ON CONFLICT DO NOTHING;

CREATE TEMP TABLE stg_db (discovery_name VARCHAR(200), brand_code VARCHAR(50), custom_brand_name VARCHAR(140), source_type VARCHAR(16)) ON COMMIT DROP;
\copy stg_db FROM 'discovery_brand.csv' WITH (FORMAT csv, HEADER true, NULL '')
INSERT INTO dairy_farm.discovery_brand (discovery_id, brand_id, custom_brand_name, source_type)
SELECT d.id, b.id, s.custom_brand_name, s.source_type
FROM stg_db s
JOIN dairy_farm.discovery d ON d.name = s.discovery_name AND d.deleted_at IS NULL
LEFT JOIN dairy_farm.brand b ON s.source_type = 'SUGGESTED' AND b.code = s.brand_code
WHERE NOT EXISTS (
  SELECT 1 FROM dairy_farm.discovery_brand x
  WHERE x.discovery_id = d.id
    AND x.source_type = s.source_type
    AND COALESCE(x.brand_id, -1) = COALESCE(b.id, -1)
    AND COALESCE(x.custom_brand_name, '') = COALESCE(s.custom_brand_name, '')
);

CREATE TEMP TABLE stg_dbo (discovery_name VARCHAR(200), objective_code VARCHAR(50), custom_objective_text VARCHAR(160), source_type VARCHAR(16)) ON COMMIT DROP;
\copy stg_dbo FROM 'discovery_business_objective.csv' WITH (FORMAT csv, HEADER true, NULL '')
INSERT INTO dairy_farm.discovery_business_objective (discovery_id, business_objective_id, custom_objective_text, source_type)
SELECT d.id, bo.id, s.custom_objective_text, s.source_type
FROM stg_dbo s
JOIN dairy_farm.discovery d ON d.name = s.discovery_name AND d.deleted_at IS NULL
LEFT JOIN dairy_farm.business_objective bo ON s.source_type = 'SUGGESTED' AND bo.code = s.objective_code
WHERE NOT EXISTS (
  SELECT 1 FROM dairy_farm.discovery_business_objective x
  WHERE x.discovery_id = d.id
    AND x.source_type = s.source_type
    AND COALESCE(x.business_objective_id, -1) = COALESCE(bo.id, -1)
    AND COALESCE(x.custom_objective_text, '') = COALESCE(s.custom_objective_text, '')
);

CREATE TEMP TABLE stg_dk (discovery_name VARCHAR(200), normalized_term VARCHAR(120), custom_keyword_text VARCHAR(120), source_type VARCHAR(16)) ON COMMIT DROP;
\copy stg_dk FROM 'discovery_keyword.csv' WITH (FORMAT csv, HEADER true, NULL '')
INSERT INTO dairy_farm.discovery_keyword (discovery_id, keyword_id, custom_keyword_text, source_type)
SELECT d.id, k.id, s.custom_keyword_text, s.source_type
FROM stg_dk s
JOIN dairy_farm.discovery d ON d.name = s.discovery_name AND d.deleted_at IS NULL
LEFT JOIN dairy_farm.keyword k ON s.source_type = 'SUGGESTED' AND k.normalized_term = s.normalized_term
WHERE NOT EXISTS (
  SELECT 1 FROM dairy_farm.discovery_keyword x
  WHERE x.discovery_id = d.id
    AND x.source_type = s.source_type
    AND COALESCE(x.keyword_id, -1) = COALESCE(k.id, -1)
    AND COALESCE(x.custom_keyword_text, '') = COALESCE(s.custom_keyword_text, '')
);

COMMIT;

SELECT 'discovery' AS tbl, count(*) FROM dairy_farm.discovery
UNION ALL SELECT 'discovery_market', count(*) FROM dairy_farm.discovery_market
UNION ALL SELECT 'discovery_store_network', count(*) FROM dairy_farm.discovery_store_network
UNION ALL SELECT 'discovery_search_location', count(*) FROM dairy_farm.discovery_search_location
UNION ALL SELECT 'discovery_category', count(*) FROM dairy_farm.discovery_category
UNION ALL SELECT 'discovery_subcategory', count(*) FROM dairy_farm.discovery_subcategory
UNION ALL SELECT 'discovery_time_frame', count(*) FROM dairy_farm.discovery_time_frame
UNION ALL SELECT 'discovery_data_source', count(*) FROM dairy_farm.discovery_data_source
UNION ALL SELECT 'discovery_brand', count(*) FROM dairy_farm.discovery_brand
UNION ALL SELECT 'discovery_business_objective', count(*) FROM dairy_farm.discovery_business_objective
UNION ALL SELECT 'discovery_keyword', count(*) FROM dairy_farm.discovery_keyword
ORDER BY tbl;
