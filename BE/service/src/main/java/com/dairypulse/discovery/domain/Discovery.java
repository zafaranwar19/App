package com.dairypulse.discovery.domain;

import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Version;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

/**
 * Core discovery reactive R2DBC entity mapped to dairy_farm.discovery (verified ER table).
 */
@Table(name = "discovery", schema = "dairy_farm")
public class Discovery {

    @Id
    private Long id;

    @Column("organization_id")
    private Long organizationId;

    @Column("name")
    private String name;

    @Column("lifecycle_status")
    private String lifecycleStatus;

    @Column("is_draft")
    private boolean draft = true;

    @Version
    @Column("row_version")
    private Integer rowVersion;

    @Column("created_by_user_id")
    private Long createdByUserId;

    @Column("updated_by_user_id")
    private Long updatedByUserId;

    @Column("created_at")
    private Instant createdAt;

    @Column("updated_at")
    private Instant updatedAt;

    @Column("deleted_at")
    private Instant deletedAt;

    public Discovery() {
    }

    public Long getId() {
        return id;
    }

    public Long getOrganizationId() {
        return organizationId;
    }

    public String getName() {
        return name;
    }

    public String getLifecycleStatus() {
        return lifecycleStatus;
    }

    public boolean isDraft() {
        return draft;
    }

    public Integer getRowVersion() {
        return rowVersion;
    }

    public Long getCreatedByUserId() {
        return createdByUserId;
    }

    public Long getUpdatedByUserId() {
        return updatedByUserId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public Instant getDeletedAt() {
        return deletedAt;
    }
}
