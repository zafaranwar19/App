package com.dairypulse.auth.domain;

import java.time.Instant;
import java.util.List;
import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

/**
 * Reactive Spring Data R2DBC entity mapped to dairy_farm.app_user (verified ER table + auth ext).
 */
@Table(name = "app_user", schema = "dairy_farm")
public class AppUser {

    @Id
    private Long id;

    @Column("organization_id")
    private Long organizationId;

    @Column("external_auth_sub")
    private String externalAuthSub;

    @Column("username")
    private String username;

    @Column("password_hash")
    private String passwordHash;

    @Column("display_name")
    private String displayName;

    @Column("job_title")
    private String jobTitle;

    @Column("role")
    private String role;

    @Column("permissions")
    private List<String> permissions = List.of();

    @Column("is_active")
    private boolean active = true;

    @Column("created_at")
    private Instant createdAt;

    @Column("updated_at")
    private Instant updatedAt;

    public AppUser() {
    }

    public AppUser(
            Long organizationId,
            String externalAuthSub,
            String username,
            String passwordHash,
            String displayName,
            String jobTitle,
            String role,
            List<String> permissions
    ) {
        Instant now = Instant.now();
        this.organizationId = organizationId;
        this.externalAuthSub = externalAuthSub;
        this.username = username;
        this.passwordHash = passwordHash;
        this.displayName = displayName;
        this.jobTitle = jobTitle;
        this.role = role;
        this.permissions = permissions == null ? List.of() : List.copyOf(permissions);
        this.active = true;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public Long getId() {
        return id;
    }

    public Long getOrganizationId() {
        return organizationId;
    }

    public String getExternalAuthSub() {
        return externalAuthSub;
    }

    public String getUsername() {
        return username;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getJobTitle() {
        return jobTitle;
    }

    public String getRole() {
        return role;
    }

    public List<String> getPermissions() {
        return permissions;
    }

    public boolean isActive() {
        return active;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
