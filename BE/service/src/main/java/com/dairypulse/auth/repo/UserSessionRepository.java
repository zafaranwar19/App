package com.dairypulse.auth.repo;

import com.dairypulse.auth.domain.UserSession;
import java.util.UUID;
import org.springframework.data.r2dbc.repository.Query;
import org.springframework.data.repository.reactive.ReactiveCrudRepository;
import reactor.core.publisher.Mono;

public interface UserSessionRepository extends ReactiveCrudRepository<UserSession, UUID> {

    @Query("SELECT * FROM dairy_farm.user_session WHERE session_token_hash = :tokenHash LIMIT 1")
    Mono<UserSession> findBySessionTokenHash(String tokenHash);
}
