package com.dairypulse.auth;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.dairypulse.auth.config.AuthProperties;
import com.dairypulse.auth.domain.AppUser;
import com.dairypulse.auth.repo.AppUserRepository;
import com.dairypulse.auth.service.DevUserSeeder;
import java.lang.reflect.Field;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import reactor.core.publisher.Mono;

class DevUserSeederTest {

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);

    private static AuthProperties authPropertiesWithPassword(String password) {
        AuthProperties.DevSeedProperties seed = new AuthProperties.DevSeedProperties(
                true, 1L, "dairy.analyst", password, "Dairy Analyst", "Dairy Store Analyst", "ANALYST"
        );
        return new AuthProperties("DP_SESSION", "X-CSRF-Token", 12, false, "Lax", List.of("http://localhost:5173"), seed);
    }

    private static AppUser existingUser(Long id, String passwordHash) throws Exception {
        AppUser user = new AppUser(
                1L, "local-dev:dairy.analyst", "dairy.analyst", passwordHash,
                "Dairy Analyst", "Dairy Store Analyst", "ANALYST", List.of("DISCOVERY_READ")
        );
        Field idField = AppUser.class.getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(user, id);
        return user;
    }

    @Test
    void createsUserWhenMissing() {
        AppUserRepository repo = mock(AppUserRepository.class);
        when(repo.findByUsernameIgnoreCase("dairy.analyst")).thenReturn(Mono.empty());
        when(repo.save(any(AppUser.class))).thenAnswer(inv -> Mono.just(inv.getArgument(0)));

        DevUserSeeder seeder = new DevUserSeeder(authPropertiesWithPassword("NewPass!123"), repo, passwordEncoder);
        seeder.run(new DefaultApplicationArguments());

        verify(repo).save(any(AppUser.class));
        verify(repo, never()).updatePasswordHash(any(), any(), any());
    }

    @Test
    void skipsUpdateWhenPasswordAlreadyMatches() throws Exception {
        AppUserRepository repo = mock(AppUserRepository.class);
        AppUser existing = existingUser(42L, passwordEncoder.encode("SamePass!123"));
        when(repo.findByUsernameIgnoreCase("dairy.analyst")).thenReturn(Mono.just(existing));

        DevUserSeeder seeder = new DevUserSeeder(authPropertiesWithPassword("SamePass!123"), repo, passwordEncoder);
        seeder.run(new DefaultApplicationArguments());

        verify(repo, never()).save(any(AppUser.class));
        verify(repo, never()).updatePasswordHash(any(), any(), any());
    }

    @Test
    void syncsPasswordHashWhenExistingPasswordDiffers() throws Exception {
        AppUserRepository repo = mock(AppUserRepository.class);
        AppUser existing = existingUser(42L, passwordEncoder.encode("OldPass!123"));
        when(repo.findByUsernameIgnoreCase("dairy.analyst")).thenReturn(Mono.just(existing));
        when(repo.updatePasswordHash(eq(42L), any(String.class), any(Instant.class))).thenReturn(Mono.just(1));

        DevUserSeeder seeder = new DevUserSeeder(authPropertiesWithPassword("NewPass!123"), repo, passwordEncoder);
        seeder.run(new DefaultApplicationArguments());

        verify(repo, never()).save(any(AppUser.class));
        verify(repo).updatePasswordHash(eq(42L), any(String.class), any(Instant.class));
    }
}
