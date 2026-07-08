package com.sfas.sfas_backend.service.impl;

import com.sfas.sfas_backend.domain.entity.Report;
import com.sfas.sfas_backend.domain.entity.User;
import com.sfas.sfas_backend.dto.request.ReportRequest;
import com.sfas.sfas_backend.dto.response.ReportResponse;
import com.sfas.sfas_backend.event.NotificationEvent;
import com.sfas.sfas_backend.exception.ResourceNotFoundException;
import com.sfas.sfas_backend.mapper.ReportMapper;
import com.sfas.sfas_backend.repository.ReportRepository;
import com.sfas.sfas_backend.repository.UserRepository;
import com.sfas.sfas_backend.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ReportServiceImpl implements ReportService {

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    private final ReportMapper reportMapper;
    private final ApplicationEventPublisher eventPublisher;
    private final com.sfas.sfas_backend.service.EmailService emailService;

    @Override
    @Transactional
    public ReportResponse createReport(ReportRequest request, String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + userEmail));

        Report report = reportMapper.toEntity(request);
        report.setCreatedBy(user);
        report.setRecipientEmail(request.recipientEmail());

        Report savedReport = reportRepository.save(report);

        userRepository.findByRole(com.sfas.sfas_backend.domain.enums.Role.FINANCE_OFFICER).forEach(officer -> {
            eventPublisher.publishEvent(new NotificationEvent("New Report Generated: " + report.getTitle(), officer.getEmail(), com.sfas.sfas_backend.domain.enums.NotificationType.REPORT, savedReport.getId()));
        });

        if (com.sfas.sfas_backend.domain.enums.ReportType.EMAIL.equals(report.getTypeOfReport())) {
            emailService.sendReportEmail(savedReport);
        }

        return reportMapper.toResponse(savedReport);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReportResponse> getAllReports() {
        return reportRepository.findAll().stream()
                .filter(report -> !report.isHidden())
                .map(reportMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public void hideReport(java.util.UUID id) {
        Report report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found with id: " + id));
        report.setHidden(true);
        reportRepository.save(report);
    }
}
