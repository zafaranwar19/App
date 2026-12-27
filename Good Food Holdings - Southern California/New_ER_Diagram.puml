@startuml Dairy_Pulse_ER_Diagram
hide circle
skinparam linetype ortho
skinparam roundcorner 5
skinparam class {
    BackgroundColor #F8FAFC
    BorderColor #334155
    ArrowColor #475569
    HeaderBackgroundColor #1E293B
    HeaderFontColor #FFFFFF
}

' =========================================================
' CORE & OPTIONAL IDENTITY ENTITIES
' =========================================================
entity "app_user" as app_user {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * external_auth_sub : VARCHAR(255) <<UK>>
  * display_name : VARCHAR(150)
  job_title : VARCHAR(120)
  * is_active : TINYINT(1)
  * created_at : DATETIME(6)
  * updated_at : DATETIME(6)
}

entity "discovery" as discovery {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  organization_id : BIGINT UNSIGNED
  * name : VARCHAR(200)
  * lifecycle_status : VARCHAR(20)
  * is_draft : TINYINT(1)
  * row_version : INT UNSIGNED
  created_by_user_id : BIGINT UNSIGNED <<FK>>
  updated_by_user_id : BIGINT UNSIGNED <<FK>>
  * created_at : DATETIME(6)
  * updated_at : DATETIME(6)
  deleted_at : DATETIME(6)
}

' =========================================================
' MASTER / REFERENCE ENTITIES
' =========================================================
entity "market" as market {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * code : VARCHAR(32) <<UK>>
  * name : VARCHAR(120) <<UK>>
  region_summary : VARCHAR(120)
  * is_active : TINYINT(1)
  * created_at : DATETIME(6)
  * updated_at : DATETIME(6)
}

entity "store_network" as store_network {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * code : VARCHAR(32) <<UK>>
  * name : VARCHAR(120) <<UK>>
  store_count_label : VARCHAR(120)
  * is_active : TINYINT(1)
  * created_at : DATETIME(6)
  * updated_at : DATETIME(6)
}

entity "search_location" as search_location {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * code : VARCHAR(40) <<UK>>
  * name : VARCHAR(140) <<UK>>
  * is_regional_roll : TINYINT(1)
  * is_active : TINYINT(1)
  * created_at : DATETIME(6)
  * updated_at : DATETIME(6)
}

entity "product_category" as product_category {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * code : VARCHAR(40) <<UK>>
  * name : VARCHAR(120) <<UK>>
  description : VARCHAR(255)
  * is_active : TINYINT(1)
  * created_at : DATETIME(6)
  * updated_at : DATETIME(6)
}

entity "product_subcategory" as product_subcategory {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * category_id : BIGINT UNSIGNED <<FK,UK>>
  * code : VARCHAR(50) <<UK>>
  * name : VARCHAR(140) <<UK>>
  * is_active : TINYINT(1)
  * created_at : DATETIME(6)
  * updated_at : DATETIME(6)
}

entity "brand" as brand {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * code : VARCHAR(50) <<UK>>
  * name : VARCHAR(140) <<UK>>
  * is_suggested : TINYINT(1)
  * is_active : TINYINT(1)
  * created_at : DATETIME(6)
  * updated_at : DATETIME(6)
}

entity "time_frame" as time_frame {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * code : VARCHAR(32) <<UK>>
  * label : VARCHAR(80) <<UK>>
  * duration_days : SMALLINT UNSIGNED
  * is_active : TINYINT(1)
  * created_at : DATETIME(6)
  * updated_at : DATETIME(6)
}

entity "business_objective" as business_objective {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * code : VARCHAR(50) <<UK>>
  * title : VARCHAR(160) <<UK>>
  * is_suggested : TINYINT(1)
  * is_active : TINYINT(1)
  * created_at : DATETIME(6)
  * updated_at : DATETIME(6)
}

entity "keyword" as keyword {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * normalized_term : VARCHAR(120) <<UK>>
  * display_term : VARCHAR(120)
  * is_suggested : TINYINT(1)
  * is_active : TINYINT(1)
  * created_at : DATETIME(6)
  * updated_at : DATETIME(6)
}

entity "data_source" as data_source {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * code : VARCHAR(50) <<UK>>
  * name : VARCHAR(140) <<UK>>
  source_summary : VARCHAR(255)
  * is_active : TINYINT(1)
  * created_at : DATETIME(6)
  * updated_at : DATETIME(6)
}

' =========================================================
' ASSOCIATION (JUNCTION) ENTITIES
' =========================================================
entity "discovery_market" as discovery_market {
  * **discovery_id** : BIGINT UNSIGNED <<PK,FK>>
  * **market_id** : BIGINT UNSIGNED <<PK,FK>>
  --
  * created_at : DATETIME(6)
}

entity "discovery_store_network" as discovery_store_network {
  * **discovery_id** : BIGINT UNSIGNED <<PK,FK>>
  * **store_network_id** : BIGINT UNSIGNED <<PK,FK>>
  --
  * created_at : DATETIME(6)
}

entity "discovery_search_location" as discovery_search_location {
  * **discovery_id** : BIGINT UNSIGNED <<PK,FK>>
  * **search_location_id** : BIGINT UNSIGNED <<PK,FK>>
  --
  * created_at : DATETIME(6)
}

entity "discovery_category" as discovery_category {
  * **discovery_id** : BIGINT UNSIGNED <<PK,FK>>
  * **category_id** : BIGINT UNSIGNED <<PK,FK>>
  --
  * created_at : DATETIME(6)
}

entity "discovery_subcategory" as discovery_subcategory {
  * **discovery_id** : BIGINT UNSIGNED <<PK,FK>>
  * **subcategory_id** : BIGINT UNSIGNED <<PK,FK>>
  --
  * category_id : BIGINT UNSIGNED <<FK>>
  * created_at : DATETIME(6)
}

entity "discovery_brand" as discovery_brand {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * discovery_id : BIGINT UNSIGNED <<FK>>
  brand_id : BIGINT UNSIGNED <<FK>>
  custom_brand_name : VARCHAR(140)
  * source_type : VARCHAR(20)
  * created_at : DATETIME(6)
}

entity "discovery_time_frame" as discovery_time_frame {
  * **discovery_id** : BIGINT UNSIGNED <<PK,FK>>
  * **time_frame_id** : BIGINT UNSIGNED <<PK,FK>>
  --
  * created_at : DATETIME(6)
}

entity "discovery_business_objective" as discovery_business_objective {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * discovery_id : BIGINT UNSIGNED <<FK>>
  business_objective_id : BIGINT UNSIGNED <<FK>>
  custom_objective_text : VARCHAR(240)
  * source_type : VARCHAR(20)
  * created_at : DATETIME(6)
}

entity "discovery_keyword" as discovery_keyword {
  * **id** : BIGINT UNSIGNED <<PK>>
  --
  * discovery_id : BIGINT UNSIGNED <<FK>>
  keyword_id : BIGINT UNSIGNED <<FK>>
  custom_keyword_text : VARCHAR(120)
  * source_type : VARCHAR(20)
  * created_at : DATETIME(6)
}

entity "discovery_data_source" as discovery_data_source {
  * **discovery_id** : BIGINT UNSIGNED <<PK,FK>>
  * **data_source_id** : BIGINT UNSIGNED <<PK,FK>>
  --
  * created_at : DATETIME(6)
}

' =========================================================
' RELATIONSHIPS
' =========================================================
app_user ||--o{ discovery : "created_by"
app_user ||--o{ discovery : "updated_by"

discovery ||--o{ discovery_market : "has"
market ||--o{ discovery_market : "selected_in"

discovery ||--o{ discovery_store_network : "has"
store_network ||--o{ discovery_store_network : "selected_in"

discovery ||--o{ discovery_search_location : "has"
search_location ||--o{ discovery_search_location : "selected_in"

discovery ||--o{ discovery_category : "has"
product_category ||--o{ discovery_category : "selected_in"

product_category ||--o{ product_subcategory : "contains"
discovery ||--o{ discovery_subcategory : "has"
discovery_category ||--o{ discovery_subcategory : "gates (discovery_id, category_id)"
product_subcategory ||--o{ discovery_subcategory : "selected_in (category_id, id)"

discovery ||--o{ discovery_brand : "has"
brand ||--o{ discovery_brand : "referenced_by"

discovery ||--o{ discovery_time_frame : "has"
time_frame ||--o{ discovery_time_frame : "selected_in"

discovery ||--o{ discovery_business_objective : "has"
business_objective ||--o{ discovery_business_objective : "referenced_by"

discovery ||--o{ discovery_keyword : "has"
keyword ||--o{ discovery_keyword : "referenced_by"

discovery ||--o{ discovery_data_source : "has"
data_source ||--o{ discovery_data_source : "selected_in"

@enduml