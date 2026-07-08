package com.sfas.sfas_backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import org.jspecify.annotations.Nullable;

public record UserProfileUpdateRequest(
    @NotBlank(message = "Name is required")
    String name,
    
    @Nullable
    String avatar
) {}
