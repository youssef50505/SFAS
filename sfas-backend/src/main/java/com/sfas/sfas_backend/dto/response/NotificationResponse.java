package com.sfas.sfas_backend.dto.response;

import com.sfas.sfas_backend.domain.enums.NotificationType;

import java.time.LocalDateTime;
import java.util.UUID;

public record NotificationResponse(
    UUID id,
    String message,
    NotificationType type,
    UUID entityId,
    boolean isRead,
    LocalDateTime createdAt
) {}
