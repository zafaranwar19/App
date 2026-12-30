package com.dairypulse.auth.service;

import com.dairypulse.auth.config.AuthProperties;
import com.dairypulse.auth.domain.AppUser;
import com.dairypulse.auth.repo.AppUserRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

/**
 * Local dev-only user seeder running reactively via R2DBC.
 * Password MUST be supplied via DEV_SEED_PASSWORD; never stored plaintext in SQL or Git.
 */
@Component
@Profile("dev")
public class DevUserSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevUserSeeder.class);

    private final AuthProperties authProperties;
    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DevUserSeeder(
            AuthProperties authProperties,
            AppUserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.authProperties = authProperties;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        AuthProperties.DevSeedProperties seed = authProperties.devSeed();
        if (seed == null || !seed.enabled()) {
            return;
        }
        if (seed.password() == null || seed.password().isBlank()) {
            log.warn("dev_seed_skipped reason=missing_DEV_SEED_PASSWORD");
            return;
        }

        userRepository.findByUsernameIgnoreCase(seed.username())
                .map(Optional::of)
                .defaultIfEmpty(Optional.empty())
                .flatMap(opt -> opt
                        .map(existing -> syncPasswordIfChanged(existing, seed))
                        .orElseGet(() -> createDevUser(seed)))
                .block();
    }

    private Mono<Void> syncPasswordIfChanged(AppUser existing, AuthProperties.DevSeedProperties seed) {
        if (!existing.isActive()) {
            log.warn("dev_seed_user_inactive username={} id={}", existing.getUsername(), existing.getId());
        }
        return Mono.fromCallable(() -> passwordEncoder.matches(seed.password(), existing.getPasswordHash()))
                .subscribeOn(Schedulers.boundedElastic())
                .flatMap(matches -> {
                    if (Boolean.TRUE.equals(matches)) {
                        log.info("dev_seed_skipped reason=already_in_sync username={}", seed.username());
                        return Mono.empty();
                    }
                    return Mono.fromCallable(() -> passwordEncoder.encode(seed.password()))
                            .subscribeOn(Schedulers.boundedElastic())
                            .flatMap(hash -> userRepository.updatePasswordHash(existing.getId(), hash, Instant.now()))
                            .doOnNext(updated -> log.info(
                                    "dev_seed_password_synced username={} orgId={}",
                                    existing.getUsername(), existing.getOrganizationId()
                            ))
                            .then();
                });
    }

    private Mono<Void> createDevUser(AuthProperties.DevSeedProperties seed) {
        return Mono.fromCallable(() -> passwordEncoder.encode(seed.password()))
                .subscribeOn(Schedulers.boundedElastic())
                .flatMap(hash -> {
                    List<String> permissions = List.of(
                            "DISCOVERY_READ",
                            "DISCOVERY_WRITE",
                            "JOB_SUBMIT",
                            "RESULTS_READ",
                            "ADMIN_UPLOAD"
                    );
                    AppUser user = new AppUser(
                            seed.organizationId(),
                            "local-dev:" + seed.username(),
                            seed.username(),
                            hash,
                            seed.displayName(),
                            seed.jobTitle(),
                            seed.role(),
                            permissions
                    );
                    return userRepository.save(user);
                })
                .doOnNext(u -> log.info(
                        "dev_seed_created username={} role={} orgId={}",
                        u.getUsername(), u.getRole(), u.getOrganizationId()
                ))
                .then();
    }
}
