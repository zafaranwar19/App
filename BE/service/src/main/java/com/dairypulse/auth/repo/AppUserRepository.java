package com.dairypulse.auth.repo;

import com.dairypulse.auth.domain.AppUser;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Mono;

public interface AppUserRepository extends ReactiveCrudRepository<AppUser, Long> {

    @Query("SELECT * FROM dairy_farm.app_user WHERE LOWER(username) = LOWER(:username) AND is_active = TRUE LIMIT 1")
    Mono<AppUser> findActiveByUsernameIgnoreCase(String username);

    @Query("SELECT COUNT(*) > 0 FROM dairy_farm.app_user WHERE LOWER(username) = LOWER(:username)")
    Mono<Boolean> existsByUsernameIgnoreCase(String username);
}
