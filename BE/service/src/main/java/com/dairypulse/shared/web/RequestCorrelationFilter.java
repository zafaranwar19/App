package com.dairypulse.shared.web;

import com.dairypulse.shared.logging.RedactingJsonLogger;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Attaches/propagates X-Request-Id on every request and logs concise redacted HTTP access metadata.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestCorrelationFilter extends OncePerRequestFilter {

    public static final String MDC_REQUEST_ID_KEY = "requestId";
    private static final Logger log = LoggerFactory.getLogger(RequestCorrelationFilter.class);

    private final String requestIdHeader;

    public RequestCorrelationFilter(@Value("${app.logging.request-id-header:X-Request-Id}") String requestIdHeader) {
        this.requestIdHeader = requestIdHeader;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String incoming = request.getHeader(requestIdHeader);
        String requestId = (incoming != null && !incoming.isBlank() && incoming.length() <= 128)
                ? incoming.trim()
                : "req-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);

        MDC.put(MDC_REQUEST_ID_KEY, requestId);
        response.setHeader(requestIdHeader, requestId);

        long startNanos = System.nanoTime();
        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = (System.nanoTime() - startNanos) / 1_000_000L;
            String safePath = RedactingJsonLogger.redact(request.getRequestURI());
            log.info(
                    "http_request method={} path={} status={} durationMs={} requestId={}",
                    request.getMethod(),
                    safePath,
                    response.getStatus(),
                    durationMs,
                    requestId
            );
            MDC.remove(MDC_REQUEST_ID_KEY);
        }
    }
}
