package com.dairypulse.auth.service;

import com.dairypulse.auth.config.AuthProperties;
import com.dairypulse.auth.domain.AppUser;
import com.dairypulse.auth.domain.AuthenticatedPrincipal;
import com.dairypulse.auth.domain.UserSession;
import com.dairypulse.auth.repo.AppUserRepository;
import com.dairypulse.auth.repo.UserSessionRepository;
import com.dairypulse.auth.web.SessionResponse;
import com.dairypulse.auth.web.UserProfileResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

/**
 * Fully reactive AuthService backed by Spring Data R2DBC (non-blocking PostgreSQL I/O).
 * Only CPU-intensive BCrypt matching is offloaded onto Schedulers.boundedElastic().
 */
@Service
public class AuthService {

    private static final String GENERIC_AUTH_FAILURE = "Invalid username or password.";
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final AppUserRepository userRepository;
    private final UserSessionRepository sessionRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthProperties authProperties;
    /** Pre-computed dummy BCrypt hash to equalize timing when a username does not exist. */
    private final String dummyHash;

    public AuthService(
            AppUserRepository userRepository,
            UserSessionRepository sessionRepository,
            PasswordEncoder passwordEncoder,
            AuthProperties authProperties
    ) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
        this.passwordEncoder = passwordEncoder;
        this.authProperties = authProperties;
        this.dummyHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    public record LoginResult(String rawSessionToken, SessionResponse response) {
    }

    @Transactional
    public Mono<LoginResult> login(String rawUsername, String rawPassword) {
        String username = rawUsername == null ? "" : rawUsername.trim();
        return userRepository.findActiveByUsernameIgnoreCase(username)
                .map(found -> new Candidate(found, found.getPasswordHash()))
                .defaultIfEmpty(new Candidate(null, dummyHash))
                .flatMap(candidate -> Mono.fromCallable(() ->
                                rawPassword != null && passwordEncoder.matches(rawPassword, candidate.hash()))
                        .subscribeOn(Schedulers.boundedElastic())
                        .flatMap(matches -> {
                            if (candidate.user() == null || !matches) {
                                return Mono.error(new SessionAuthException(
                                        HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", GENERIC_AUTH_FAILURE
                                ));
                            }
                            AppUser user = candidate.user();
                            String rawSessionToken = generateRandomToken(32);
                            String rawCsrfToken = generateRandomToken(24);
                            Instant expiresAt = Instant.now().plus(authProperties.sessionTtlHours(), ChronoUnit.HOURS);

                            UserSession session = UserSession.createNew(
                                    UUID.randomUUID(),
                                    user.getId(),
                                    sha256Hex(rawSessionToken),
                                    sha256Hex(rawCsrfToken),
                                    expiresAt
                            );
                            return sessionRepository.save(session)
                                    .map(saved -> new LoginResult(
                                            rawSessionToken,
                                            toSessionResponse(user, saved.getExpiresAt(), rawCsrfToken)
                                    ));
                        }));
    }

    public Mono<AuthenticatedPrincipal> resolveSession(String rawSessionToken) {
        if (rawSessionToken == null || rawSessionToken.isBlank()) {
            return Mono.empty();
        }
        Instant now = Instant.now();
        return sessionRepository.findBySessionTokenHash(sha256Hex(rawSessionToken))
                .filter(s -> s.isValidAt(now))
                .flatMap(s -> userRepository.findById(s.getUserId())
                        .filter(AppUser::isActive)
                        .map(u -> new AuthenticatedPrincipal(
                                s.getId(),
                                u.getId(),
                                u.getOrganizationId(),
                                u.getUsername(),
                                u.getDisplayName(),
                                u.getRole(),
                                u.getPermissions(),
                                s.getCsrfTokenHash()
                        )));
    }

    public Mono<SessionResponse> getActiveSessionResponse(AuthenticatedPrincipal principal) {
        Instant now = Instant.now();
        return sessionRepository.findById(principal.sessionId())
                .filter(s -> s.isValidAt(now))
                .switchIfEmpty(Mono.error(new SessionAuthException(
                        HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Session is missing or expired."
                )))
                .flatMap(s -> userRepository.findById(principal.userId())
                        .filter(AppUser::isActive)
                        .switchIfEmpty(Mono.error(new SessionAuthException(
                                HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Session is missing or expired."
                        )))
                        .map(u -> toSessionResponse(u, s.getExpiresAt(), null)));
    }

    @Transactional
    public Mono<Void> logout(String rawSessionToken) {
        if (rawSessionToken == null || rawSessionToken.isBlank()) {
            return Mono.empty();
        }
        return sessionRepository.findBySessionTokenHash(sha256Hex(rawSessionToken))
                .flatMap(s -> sessionRepository.save(s.revoke(Instant.now())))
                .then();
    }

    public boolean verifyCsrfToken(String presentedToken, String expectedHash) {
        if (presentedToken == null || presentedToken.isBlank() || expectedHash == null) {
            return false;
        }
        byte[] actual = sha256Hex(presentedToken).getBytes(StandardCharsets.UTF_8);
        byte[] expected = expectedHash.getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(actual, expected);
    }

    private SessionResponse toSessionResponse(AppUser user, Instant expiresAt, String csrfToken) {
        UserProfileResponse profile = new UserProfileResponse(
                String.valueOf(user.getId()),
                user.getUsername(),
                user.getDisplayName(),
                user.getRole(),
                user.getPermissions()
        );
        return new SessionResponse(profile, expiresAt.toString(), csrfToken);
    }

    private static String generateRandomToken(int numBytes) {
        byte[] bytes = new byte[numBytes];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static String sha256Hex(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }

    private record Candidate(AppUser user, String hash) {
    }
}
