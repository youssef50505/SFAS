package com.sfas.sfas_backend.service;

import com.sfas.sfas_backend.dto.response.NotificationResponse;

import java.util.List;
import java.util.UUID;

public interface NotificationService {
    List<NotificationResponse> getRecentNotifications(String userEmail);
    void deleteNotification(UUID id);
    void clearAllNotifications(String userEmail);
}
