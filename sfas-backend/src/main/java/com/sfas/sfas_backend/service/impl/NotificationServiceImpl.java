package com.sfas.sfas_backend.service.impl;

import com.sfas.sfas_backend.domain.entity.Notification;
import com.sfas.sfas_backend.dto.response.NotificationResponse;
import com.sfas.sfas_backend.event.NotificationEvent;
import com.sfas.sfas_backend.repository.NotificationRepository;
import com.sfas.sfas_backend.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;

    @Async
    @EventListener
    @Transactional
    public void handleNotificationEvent(NotificationEvent event) {
        Notification notification = Notification.builder()
            .message(event.message())
            .userEmail(event.userEmail())
            .type(event.type())
            .entityId(event.entityId())
            .isRead(false)
            .build();
        notificationRepository.save(notification);
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationResponse> getRecentNotifications(String userEmail) {
        return notificationRepository.findByUserEmailOrderByCreatedAtDesc(userEmail).stream()
            .map(n -> new NotificationResponse(
                n.getId(),
                n.getMessage(),
                n.getType(),
                n.getEntityId(),
                n.isRead(),
                n.getCreatedAt()
            )).toList();
    }

    @Override
    @Transactional
    public void deleteNotification(UUID id) {
        if (notificationRepository.existsById(id)) {
            notificationRepository.deleteById(id);
        }
    }

    @Override
    @Transactional
    public void clearAllNotifications(String userEmail) {
        notificationRepository.deleteByUserEmail(userEmail);
    }
}
