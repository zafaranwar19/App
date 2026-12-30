package com.dairypulse.auth.repo;

import com.dairypulse.auth.domain.UserSession;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserSessionRepository extends JpaRepository<UserSession, UUID> {

    @Query("SELECT s FROM UserSession s JOIN FETCH s.user WHERE s.sessionTokenHash = :tokenHash")
    Optional<UserSession> findBySessionTokenHashWithUser(@Param("tokenHash") String tokenHash);
}
