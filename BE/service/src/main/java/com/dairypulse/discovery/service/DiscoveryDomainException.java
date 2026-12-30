package com.dairypulse.discovery.service;

import com.dairypulse.shared.web.ErrorEnvelope;
import java.util.List;
import org.springframework.http.HttpStatus;

public class DiscoveryDomainException extends RuntimeException {

    private final HttpStatus status;
    private final String code;
    private final List<ErrorEnvelope.FieldDetail> details;

    public DiscoveryDomainException(HttpStatus status, String code, String message) {
        this(status, code, message, List.of());
    }

    public DiscoveryDomainException(
            HttpStatus status,
            String code,
            String message,
            List<ErrorEnvelope.FieldDetail> details
    ) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details == null ? List.of() : List.copyOf(details);
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }

    public List<ErrorEnvelope.FieldDetail> getDetails() {
        return details;
    }
}
