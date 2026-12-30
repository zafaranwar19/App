package com.dairypulse.auth.repo;

import com.dairypulse.auth.domain.AppUser;
import java.time.Instant;
import org.springframework.data.r2dbc.repository.Modifying;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Mono;

public interface AppUserRepository extends ReactiveCrudRepository<AppUser, Long> {

    @Query("SELECT * FROM dairy_farm.app_user WHERE LOWER(username) = LOWER(:username) AND is_active = TRUE LIMIT 1")
    Mono<AppUser> findActiveByUsernameIgnoreCase(String username);

    @Query("SELECT * FROM dairy_farm.app_user WHERE LOWER(username) = LOWER(:username) LIMIT 1")
    Mono<AppUser> findByUsernameIgnoreCase(String username);

    @Query("SELECT COUNT(*) > 0 FROM dairy_farm.app_user WHERE LOWER(username) = LOWER(:username)")
    Mono<Boolean> existsByUsernameIgnoreCase(String username);

    @Modifying
    @Query("UPDATE dairy_farm.app_user SET password_hash = :passwordHash, updated_at = :updatedAt WHERE id = :id")
    Mono<Integer> updatePasswordHash(Long id, String passwordHash, Instant updatedAt);
}
