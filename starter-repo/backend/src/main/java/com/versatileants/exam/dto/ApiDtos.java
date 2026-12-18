package com.versatileants.exam.dto;

import com.versatileants.exam.domain.Enums;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class ApiDtos {
    private ApiDtos() {}

    public record OptionPayload(
            UUID id,
            String label,
            String text
    ) {}

    public record QuestionPayload(
            UUID id,
            String sectionId,
            Enums.QuestionType type,
            String promptMarkdown,
            BigDecimal marks,
            BigDecimal negativeMarks,
            List<OptionPayload> options,
            String codingLanguagesJson,
            String codingStarterCodeJson
    ) {}

    public record ExamPolicyPayload(
            Enums.DeliveryMode deliveryMode,
            boolean requireSeb,
            boolean enableWebcamProctoring,
            boolean requireFullscreen,
            int maxTabSwitches,
            BigDecimal negativeMarkingRatio,
            boolean enableSectionalTimers,
            boolean enableCodeSandbox,
            boolean enableOfflineLanSync
    ) {}

    public record ExamPaperResponse(
            UUID examId,
            UUID attemptId,
            String candidateRollNo,
            String title,
            int durationMinutes,
            int remainingSeconds,
            String sectionsJson,
            ExamPolicyPayload policy,
            List<QuestionPayload> questions
    ) {}

    public record ResponseDelta(
            @NotNull UUID questionId,
            List<UUID> selectedOptionIds,
            BigDecimal numericalResponse,
            String codingLanguage,
            String codingSource,
            @NotBlank String paletteState,
            @Min(0) int timeSpentSeconds,
            long clientUpdatedAtMs
    ) {}

    public record BatchSyncRequest(
            @NotEmpty @Valid List<ResponseDelta> responses,
            @Min(0) int remainingSeconds,
            String clientNodeId
    ) {}

    public record BatchSyncResponse(
            UUID attemptId,
            int acceptedCount,
            String syncStatus,
            long serverTimestampMs
    ) {}

    public record ProctorEventRequest(
            @NotBlank String eventType,
            Map<String, Object> metadata,
            long clientTimestampMs
    ) {}

    public record ProctorEventResponse(
            UUID auditLogId,
            int totalViolations,
            boolean autoSubmitted,
            long recordedAtMs
    ) {}
}
