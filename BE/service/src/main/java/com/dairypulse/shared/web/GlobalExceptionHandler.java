package com.dairypulse.shared.web;

import com.dairypulse.auth.service.SessionAuthException;
import com.dairypulse.discovery.service.DiscoveryDomainException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.bind.support.WebExchangeBindException;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.ServerWebInputException;
import reactor.core.publisher.Mono;

/**
 * Reactive global exception handler converting WebFlux & domain errors into the canonical
 * JSON ErrorEnvelope without exposing stack traces or internal database details.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(WebExchangeBindException.class)
    public Mono<ResponseEntity<ErrorEnvelope>> handleValidation(
            WebExchangeBindException ex,
            ServerWebExchange exchange
    ) {
        List<ErrorEnvelope.FieldDetail> details = ex.getFieldErrors().stream()
                .map(this::toFieldDetail)
                .toList();
        return Mono.just(ResponseEntity.badRequest().body(
                ErrorEnvelope.of(
                        "VALIDATION_ERROR",
                        "One or more fields are invalid.",
                        RequestCorrelationFilter.requestIdFrom(exchange),
                        details
                )
        ));
    }

    @ExceptionHandler(ServerWebInputException.class)
    public Mono<ResponseEntity<ErrorEnvelope>> handleUnreadableBody(
            ServerWebInputException ex,
            ServerWebExchange exchange
    ) {
        return Mono.just(ResponseEntity.badRequest().body(
                ErrorEnvelope.of(
                        "VALIDATION_ERROR",
                        "Request body is missing or malformed JSON.",
                        RequestCorrelationFilter.requestIdFrom(exchange)
                )
        ));
    }

    @ExceptionHandler(SessionAuthException.class)
    public Mono<ResponseEntity<ErrorEnvelope>> handleAuth(
            SessionAuthException ex,
            ServerWebExchange exchange
    ) {
        return Mono.just(ResponseEntity.status(ex.getStatus()).body(
                ErrorEnvelope.of(ex.getCode(), ex.getMessage(), RequestCorrelationFilter.requestIdFrom(exchange))
        ));
    }

    @ExceptionHandler(DiscoveryDomainException.class)
    public Mono<ResponseEntity<ErrorEnvelope>> handleDiscoveryDomain(
            DiscoveryDomainException ex,
            ServerWebExchange exchange
    ) {
        return Mono.just(ResponseEntity.status(ex.getStatus()).body(
                ErrorEnvelope.of(
                        ex.getCode(),
                        ex.getMessage(),
                        RequestCorrelationFilter.requestIdFrom(exchange),
                        ex.getDetails()
                )
        ));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public Mono<ResponseEntity<ErrorEnvelope>> handleAccessDenied(
            AccessDeniedException ex,
            ServerWebExchange exchange
    ) {
        return Mono.just(ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                ErrorEnvelope.of(
                        "FORBIDDEN",
                        "You do not have permission to perform this action.",
                        RequestCorrelationFilter.requestIdFrom(exchange)
                )
        ));
    }

    @ExceptionHandler(Exception.class)
    public Mono<ResponseEntity<ErrorEnvelope>> handleUnexpected(
            Exception ex,
            ServerWebExchange exchange
    ) {
        String requestId = RequestCorrelationFilter.requestIdFrom(exchange);
        log.error("unhandled_exception requestId={} type={}", requestId, ex.getClass().getSimpleName());
        return Mono.just(ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(
                ErrorEnvelope.of("INTERNAL_ERROR", "An unexpected error occurred.", requestId)
        ));
    }

    private ErrorEnvelope.FieldDetail toFieldDetail(FieldError fe) {
        String message = fe.getDefaultMessage() != null ? fe.getDefaultMessage() : "Invalid value.";
        return new ErrorEnvelope.FieldDetail(fe.getField(), message);
    }
}
