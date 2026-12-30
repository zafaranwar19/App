package com.dairypulse.shared.db;

import io.r2dbc.postgresql.codec.Json;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.data.convert.ReadingConverter;
import org.springframework.data.convert.WritingConverter;
import org.springframework.data.r2dbc.convert.R2dbcCustomConversions;
import org.springframework.data.r2dbc.dialect.PostgresDialect;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * Registers PostgreSQL JSONB <-> List<String> converters for non-blocking Spring Data R2DBC entities.
 */
@Configuration
public class R2dbcConfig {

    @Bean
    public R2dbcCustomConversions r2dbcCustomConversions(ObjectMapper objectMapper) {
        return R2dbcCustomConversions.of(
                PostgresDialect.INSTANCE,
                List.of(
                        new JsonToStringListConverter(objectMapper),
                        new StringListToJsonConverter(objectMapper)
                )
        );
    }

    @ReadingConverter
    static final class JsonToStringListConverter implements Converter<Json, List<String>> {
        private static final TypeReference<List<String>> LIST_TYPE = new TypeReference<>() {};
        private final ObjectMapper objectMapper;

        JsonToStringListConverter(ObjectMapper objectMapper) {
            this.objectMapper = objectMapper;
        }

        @Override
        public List<String> convert(Json source) {
            if (source == null) {
                return List.of();
            }
            String raw = source.asString();
            if (raw == null || raw.isBlank()) {
                return List.of();
            }
            List<String> parsed = objectMapper.readValue(raw, LIST_TYPE);
            return parsed == null ? List.of() : List.copyOf(parsed);
        }
    }

    @WritingConverter
    static final class StringListToJsonConverter implements Converter<List<String>, Json> {
        private final ObjectMapper objectMapper;

        StringListToJsonConverter(ObjectMapper objectMapper) {
            this.objectMapper = objectMapper;
        }

        @Override
        public Json convert(List<String> source) {
            return Json.of(objectMapper.writeValueAsString(source == null ? List.of() : source));
        }
    }
}
