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
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
    public LoginResult login(String rawUsername, String rawPassword) {
        String username = rawUsername == null ? "" : rawUsername.trim();
        Optional<AppUser> found = userRepository.findByUsernameIgnoreCaseAndActiveTrue(username);
        String candidateHash = found.map(AppUser::getPasswordHash).orElse(dummyHash);
        boolean matches = rawPassword != null && passwordEncoder.matches(rawPassword, candidateHash);

        if (found.isEmpty() || !matches) {
            throw new SessionAuthException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", GENERIC_AUTH_FAILURE);
        }

        AppUser user = found.get();
        String rawSessionToken = generateRandomToken(32);
        String rawCsrfToken = generateRandomToken(24);
        Instant expiresAt = Instant.now().plus(authProperties.sessionTtlHours(), ChronoUnit.HOURS);

        UserSession session = new UserSession(
                UUID.randomUUID(),
                user,
                sha256Hex(rawSessionToken),
                sha256Hex(rawCsrfToken),
                expiresAt
        );
        sessionRepository.save(session);

        return new LoginResult(rawSessionToken, toSessionResponse(user, expiresAt, rawCsrfToken));
    }

    @Transactional(readOnly = true)
    public Optional<AuthenticatedPrincipal> resolveSession(String rawSessionToken) {
        if (rawSessionToken == null || rawSessionToken.isBlank()) {
            return Optional.empty();
        }
        String tokenHash = sha256Hex(rawSessionToken);
        Instant now = Instant.now();
        return sessionRepository.findBySessionTokenHashWithUser(tokenHash)
                .filter(s -> s.isValidAt(now) && s.getUser().isActive())
                .map(s -> new AuthenticatedPrincipal(
                        s.getId(),
                        s.getUser().getId(),
                        s.getUser().getOrganizationId(),
                        s.getUser().getUsername(),
                        s.getUser().getDisplayName(),
                        s.getUser().getRole(),
                        s.getUser().getPermissions(),
                        s.getCsrfTokenHash()
                ));
    }

    @Transactional(readOnly = true)
    public SessionResponse getActiveSessionResponse(AuthenticatedPrincipal principal) {
        UserSession session = sessionRepository.findById(principal.sessionId())
                .filter(s -> s.isValidAt(Instant.now()))
                .orElseThrow(() -> new SessionAuthException(
                        HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Session is missing or expired."
                ));
        AppUser user = userRepository.findById(principal.userId())
                .filter(AppUser::isActive)
                .orElseThrow(() -> new SessionAuthException(
                        HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Session is missing or expired."
                ));
        return toSessionResponse(user, session.getExpiresAt(), null);
    }

    @Transactional
    public void logout(String rawSessionToken) {
        if (rawSessionToken == null || rawSessionToken.isBlank()) {
            return;
        }
        sessionRepository.findBySessionTokenHashWithUser(sha256Hex(rawSessionToken))
                .ifPresent(s -> s.revoke(Instant.now()));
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
}
