\set ON_ERROR_STOP on
BEGIN;

CREATE TEMP TABLE stg_market (code VARCHAR(32), name VARCHAR(120), region_summary VARCHAR(120), is_active BOOLEAN) ON COMMIT DROP;
\copy stg_market FROM 'market.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.market (code, name, region_summary, is_active)
SELECT code, name, region_summary, is_active FROM stg_market
ON CONFLICT (code) DO NOTHING;

CREATE TEMP TABLE stg_store_network (code VARCHAR(32), name VARCHAR(120), store_count_label VARCHAR(120), is_active BOOLEAN) ON COMMIT DROP;
\copy stg_store_network FROM 'store_network.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.store_network (code, name, store_count_label, is_active)
SELECT code, name, store_count_label, is_active FROM stg_store_network
ON CONFLICT (code) DO NOTHING;

CREATE TEMP TABLE stg_search_location (code VARCHAR(40), name VARCHAR(140), is_regional_roll BOOLEAN, is_active BOOLEAN) ON COMMIT DROP;
\copy stg_search_location FROM 'search_location.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.search_location (code, name, is_regional_roll, is_active)
SELECT code, name, is_regional_roll, is_active FROM stg_search_location
ON CONFLICT (code) DO NOTHING;

CREATE TEMP TABLE stg_product_category (code VARCHAR(40), name VARCHAR(120), description VARCHAR(255), is_active BOOLEAN) ON COMMIT DROP;
\copy stg_product_category FROM 'product_category.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.product_category (code, name, description, is_active)
SELECT code, name, description, is_active FROM stg_product_category
ON CONFLICT (code) DO NOTHING;

CREATE TEMP TABLE stg_product_subcategory (category_code VARCHAR(40), code VARCHAR(50), name VARCHAR(140), is_active BOOLEAN) ON COMMIT DROP;
\copy stg_product_subcategory FROM 'product_subcategory.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.product_subcategory (category_id, code, name, is_active)
SELECT c.id, s.code, s.name, s.is_active
FROM stg_product_subcategory s
JOIN dairy_farm.product_category c ON c.code = s.category_code
ON CONFLICT (code) DO NOTHING;

CREATE TEMP TABLE stg_time_frame (code VARCHAR(32), label VARCHAR(80), duration_days SMALLINT, is_active BOOLEAN) ON COMMIT DROP;
\copy stg_time_frame FROM 'time_frame.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.time_frame (code, label, duration_days, is_active)
SELECT code, label, duration_days, is_active FROM stg_time_frame
ON CONFLICT (code) DO NOTHING;

CREATE TEMP TABLE stg_data_source (code VARCHAR(50), name VARCHAR(140), source_summary VARCHAR(255), is_active BOOLEAN) ON COMMIT DROP;
\copy stg_data_source FROM 'data_source.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.data_source (code, name, source_summary, is_active)
SELECT code, name, source_summary, is_active FROM stg_data_source
ON CONFLICT (code) DO NOTHING;

CREATE TEMP TABLE stg_brand (code VARCHAR(50), name VARCHAR(140), is_suggested BOOLEAN, is_active BOOLEAN) ON COMMIT DROP;
\copy stg_brand FROM 'brand.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.brand (code, name, is_suggested, is_active)
SELECT code, name, is_suggested, is_active FROM stg_brand
ON CONFLICT (code) DO NOTHING;

CREATE TEMP TABLE stg_business_objective (code VARCHAR(50), title VARCHAR(160), is_suggested BOOLEAN, is_active BOOLEAN) ON COMMIT DROP;
\copy stg_business_objective FROM 'business_objective.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.business_objective (code, title, is_suggested, is_active)
SELECT code, title, is_suggested, is_active FROM stg_business_objective
ON CONFLICT (code) DO NOTHING;

CREATE TEMP TABLE stg_keyword (normalized_term VARCHAR(120), display_term VARCHAR(120), is_suggested BOOLEAN, is_active BOOLEAN) ON COMMIT DROP;
\copy stg_keyword FROM 'keyword.csv' WITH (FORMAT csv, HEADER true)
INSERT INTO dairy_farm.keyword (normalized_term, display_term, is_suggested, is_active)
SELECT normalized_term, display_term, is_suggested, is_active FROM stg_keyword
ON CONFLICT (normalized_term) DO NOTHING;

COMMIT;

SELECT 'market' AS tbl, count(*) FROM dairy_farm.market
UNION ALL SELECT 'store_network', count(*) FROM dairy_farm.store_network
UNION ALL SELECT 'search_location', count(*) FROM dairy_farm.search_location
UNION ALL SELECT 'product_category', count(*) FROM dairy_farm.product_category
UNION ALL SELECT 'product_subcategory', count(*) FROM dairy_farm.product_subcategory
UNION ALL SELECT 'time_frame', count(*) FROM dairy_farm.time_frame
UNION ALL SELECT 'data_source', count(*) FROM dairy_farm.data_source
UNION ALL SELECT 'brand', count(*) FROM dairy_farm.brand
UNION ALL SELECT 'business_objective', count(*) FROM dairy_farm.business_objective
UNION ALL SELECT 'keyword', count(*) FROM dairy_farm.keyword
ORDER BY tbl;
