package com.sfas.sfas_backend.event;

import com.sfas.sfas_backend.domain.enums.NotificationType;
import java.util.UUID;

public record NotificationEvent(String message, String userEmail, NotificationType type, UUID entityId) {}
