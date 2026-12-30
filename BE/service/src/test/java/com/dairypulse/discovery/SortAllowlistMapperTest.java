package com.dairypulse.discovery;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.dairypulse.discovery.service.DiscoveryDomainException;
import com.dairypulse.discovery.service.DiscoveryService;
import com.dairypulse.discovery.service.SortAllowlistMapper;
import org.junit.jupiter.api.Test;

class SortAllowlistMapperTest {

    @Test
    void allowsKnownSortColumnsAndDirections() {
        assertEquals("d.updated_at", SortAllowlistMapper.resolveSortColumn("updatedAt"));
        assertEquals("LOWER(d.name)", SortAllowlistMapper.resolveSortColumn("name"));
        assertEquals("ASC", SortAllowlistMapper.resolveSortDirection("asc"));
        assertEquals("DESC", SortAllowlistMapper.resolveSortDirection("DESC"));
    }

    @Test
    void rejectsSqlInjectionAttemptsInSortBy() {
        assertThrows(DiscoveryDomainException.class, () -> SortAllowlistMapper.resolveSortColumn("drop_table"));
        assertThrows(DiscoveryDomainException.class, () -> SortAllowlistMapper.resolveSortDirection("sideways"));
        assertThrows(DiscoveryDomainException.class, () -> SortAllowlistMapper.validateStatusFilter("HACKED"));
    }

    @Test
    void parsesAndFormatsDiscoveryIds() {
        assertEquals("DISC-42", DiscoveryService.formatDiscoveryId(42L));
        assertEquals(42L, DiscoveryService.parseDiscoveryId("DISC-42"));
        assertEquals(42L, DiscoveryService.parseDiscoveryId("42"));
        assertThrows(DiscoveryDomainException.class, () -> DiscoveryService.parseDiscoveryId("DISC-abc"));
    }
}
