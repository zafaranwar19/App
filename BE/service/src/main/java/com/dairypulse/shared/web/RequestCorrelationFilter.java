package com.dairypulse.shared.web;

import com.dairypulse.shared.logging.RedactingJsonLogger;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

/**
 * Reactive WebFilter attaching/propagating X-Request-Id on ServerWebExchange & Reactor Context
 * and logging concise redacted HTTP access metadata once the reactive response completes.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestCorrelationFilter implements WebFilter {

    public static final String REQUEST_ID_KEY = "requestId";
    private static final Logger log = LoggerFactory.getLogger(RequestCorrelationFilter.class);

    private final String requestIdHeader;

    public RequestCorrelationFilter(@Value("${app.logging.request-id-header:X-Request-Id}") String requestIdHeader) {
        this.requestIdHeader = requestIdHeader;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        String incoming = exchange.getRequest().getHeaders().getFirst(requestIdHeader);
        String requestId = (incoming != null && !incoming.isBlank() && incoming.length() <= 128)
                ? incoming.trim()
                : "req-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);

        exchange.getAttributes().put(REQUEST_ID_KEY, requestId);
        exchange.getResponse().getHeaders().set(requestIdHeader, requestId);

        long startNanos = System.nanoTime();
        return chain.filter(exchange)
                .contextWrite(ctx -> ctx.put(REQUEST_ID_KEY, requestId))
                .doFinally(signalType -> {
                    long durationMs = (System.nanoTime() - startNanos) / 1_000_000L;
                    HttpStatusCode status = exchange.getResponse().getStatusCode();
                    String safePath = RedactingJsonLogger.redact(exchange.getRequest().getURI().getPath());
                    log.info(
                            "http_request method={} path={} status={} durationMs={} requestId={} signal={}",
                            exchange.getRequest().getMethod(),
                            safePath,
                            status != null ? status.value() : 0,
                            durationMs,
                            requestId,
                            signalType
                    );
                });
    }

    public static String requestIdFrom(ServerWebExchange exchange) {
        Object val = exchange.getAttributes().get(REQUEST_ID_KEY);
        return val instanceof String s && !s.isBlank() ? s : "req-unknown";
    }
}
