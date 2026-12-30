package com.dairypulse.auth.domain;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.PersistenceCreator;
import org.springframework.data.annotation.Transient;
import org.springframework.data.domain.Persistable;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.relational.core.mapping.Table;

/**
 * Reactive Spring Data R2DBC entity mapped to dairy_farm.user_session.
 * Implements Persistable<UUID> so caller-generated UUIDs trigger INSERT on creation.
 */
@Table(name = "user_session", schema = "dairy_farm")
public class UserSession implements Persistable<UUID> {

    @Id
    private UUID id;

    @Column("user_id")
    private Long userId;

    @Column("session_token_hash")
    private String sessionTokenHash;

    @Column("csrf_token_hash")
    private String csrfTokenHash;

    @Column("expires_at")
    private Instant expiresAt;

    @Column("revoked_at")
    private Instant revokedAt;

    @Column("created_at")
    private Instant createdAt;

    @Transient
    private boolean newEntity;

    @PersistenceCreator
    public UserSession(
            UUID id,
            Long userId,
            String sessionTokenHash,
            String csrfTokenHash,
            Instant expiresAt,
            Instant revokedAt,
            Instant createdAt
    ) {
        this.id = id;
        this.userId = userId;
        this.sessionTokenHash = sessionTokenHash;
        this.csrfTokenHash = csrfTokenHash;
        this.expiresAt = expiresAt;
        this.revokedAt = revokedAt;
        this.createdAt = createdAt;
        this.newEntity = false;
    }

    public static UserSession createNew(
            UUID id,
            Long userId,
            String sessionTokenHash,
            String csrfTokenHash,
            Instant expiresAt
    ) {
        UserSession session = new UserSession(
                id, userId, sessionTokenHash, csrfTokenHash, expiresAt, null, Instant.now()
        );
        session.newEntity = true;
        return session;
    }

    @Override
    public UUID getId() {
        return id;
    }

    @Override
    public boolean isNew() {
        return newEntity;
    }

    public Long getUserId() {
        return userId;
    }

    public String getSessionTokenHash() {
        return sessionTokenHash;
    }

    public String getCsrfTokenHash() {
        return csrfTokenHash;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getRevokedAt() {
        return revokedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public boolean isValidAt(Instant now) {
        return revokedAt == null && expiresAt.isAfter(now);
    }

    public UserSession revoke(Instant now) {
        this.revokedAt = now;
        this.newEntity = false;
        return this;
    }
}
