package com.dairypulse.shared.web;

import com.dairypulse.auth.service.SessionAuthException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorEnvelope> handleValidation(MethodArgumentNotValidException ex) {
        List<ErrorEnvelope.FieldDetail> details = ex.getBindingResult().getFieldErrors().stream()
                .map(this::toFieldDetail)
                .toList();
        return ResponseEntity.badRequest().body(
                ErrorEnvelope.of("VALIDATION_ERROR", "One or more fields are invalid.", currentRequestId(), details)
        );
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorEnvelope> handleUnreadableBody(HttpMessageNotReadableException ex) {
        return ResponseEntity.badRequest().body(
                ErrorEnvelope.of("VALIDATION_ERROR", "Request body is missing or malformed JSON.", currentRequestId())
        );
    }

    @ExceptionHandler(SessionAuthException.class)
    public ResponseEntity<ErrorEnvelope> handleAuth(SessionAuthException ex) {
        return ResponseEntity.status(ex.getStatus()).body(
                ErrorEnvelope.of(ex.getCode(), ex.getMessage(), currentRequestId())
        );
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorEnvelope> handleAccessDenied(AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                ErrorEnvelope.of("FORBIDDEN", "You do not have permission to perform this action.", currentRequestId())
        );
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorEnvelope> handleUnexpected(Exception ex) {
        String requestId = currentRequestId();
        log.error("unhandled_exception requestId={} type={}", requestId, ex.getClass().getSimpleName());
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(
                ErrorEnvelope.of("INTERNAL_ERROR", "An unexpected error occurred.", requestId)
        );
    }

    private ErrorEnvelope.FieldDetail toFieldDetail(FieldError fe) {
        String message = fe.getDefaultMessage() != null ? fe.getDefaultMessage() : "Invalid value.";
        return new ErrorEnvelope.FieldDetail(fe.getField(), message);
    }

    public static String currentRequestId() {
        String id = MDC.get(RequestCorrelationFilter.MDC_REQUEST_ID_KEY);
        return id != null ? id : "req-unknown";
    }
}
