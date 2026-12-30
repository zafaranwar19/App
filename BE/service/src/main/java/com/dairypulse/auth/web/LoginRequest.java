package com.dairypulse.auth.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "Username is required.")
        @Size(max = 128, message = "Username must be 128 characters or fewer.")
        String username,

        @NotBlank(message = "Password is required.")
        @Size(max = 256, message = "Password must be 256 characters or fewer.")
        String password
) {
}
