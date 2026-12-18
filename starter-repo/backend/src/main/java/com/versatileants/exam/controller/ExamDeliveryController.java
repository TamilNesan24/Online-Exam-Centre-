package com.versatileants.exam.controller;

import com.versatileants.exam.domain.*;
import com.versatileants.exam.dto.ApiDtos.*;
import com.versatileants.exam.repository.*;
import com.versatileants.exam.service.ResponseSyncService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1")
public class ExamDeliveryController {

    private final ExamRepository examRepository;
    private final ExamPolicyRepository policyRepository;
    private final QuestionRepository questionRepository;
    private final QuestionOptionRepository optionRepository;
    private final ExamAttemptRepository attemptRepository;
    private final ResponseSyncService responseSyncService;

    public ExamDeliveryController(
            ExamRepository examRepository,
            ExamPolicyRepository policyRepository,
            QuestionRepository questionRepository,
            QuestionOptionRepository optionRepository,
            ExamAttemptRepository attemptRepository,
            ResponseSyncService responseSyncService
    ) {
        this.examRepository = examRepository;
        this.policyRepository = policyRepository;
        this.questionRepository = questionRepository;
        this.optionRepository = optionRepository;
        this.attemptRepository = attemptRepository;
        this.responseSyncService = responseSyncService;
    }

    /**
     * Delivers the candidate's exam paper stripped of answer keys and hidden test cases,
     * applying deterministic per-candidate randomization seeded by attempt + candidate ID.
     */
    @GetMapping("/exams/{examId}/paper")
    public ResponseEntity<ExamPaperResponse> getCandidatePaper(
            @PathVariable UUID examId,
            @RequestParam UUID candidateId
    ) {
        ExamEntity exam = examRepository.findById(examId)
                .orElseThrow(() -> new IllegalArgumentException("Exam not found: " + examId));
        ExamPolicyEntity policy = policyRepository.findByExamId(examId)
                .orElseThrow(() -> new IllegalStateException("Exam policy missing for: " + examId));

        ExamAttemptEntity attempt = attemptRepository.findByExamIdAndCandidateId(examId, candidateId)
                .orElseThrow(() -> new IllegalArgumentException("Active attempt not found for candidate."));

        List<QuestionEntity> rawQuestions = questionRepository.findByExamIdOrderByOrderIndexAsc(examId);
        List<UUID> questionIds = rawQuestions.stream().map(QuestionEntity::getId).toList();
        Map<UUID, List<QuestionOptionEntity>> optionsByQ = optionRepository
                .findByQuestionIdInOrderByDisplayOrderAsc(questionIds)
                .stream()
                .collect(Collectors.groupingBy(QuestionOptionEntity::getQuestionId));

        List<QuestionEntity> orderedQuestions = new ArrayList<>(rawQuestions);
        if (policy.isShuffleQuestions()) {
            long qSeed = deterministicSeed(attempt.getId() + ":" + candidateId + ":" + attempt.getShuffleSeed());
            Collections.shuffle(orderedQuestions, new Random(qSeed));
        }

        List<QuestionPayload> payloads = new ArrayList<>(orderedQuestions.size());
        for (QuestionEntity q : orderedQuestions) {
            List<QuestionOptionEntity> qOpts = new ArrayList<>(
                    optionsByQ.getOrDefault(q.getId(), List.of())
            );
            if (policy.isShuffleOptions()) {
                long optSeed = deterministicSeed(attempt.getId() + ":" + q.getId() + ":" + attempt.getShuffleSeed());
                Collections.shuffle(qOpts, new Random(optSeed));
            }

            // Strip `isCorrect` flag before serializing to candidate
            List<OptionPayload> safeOptions = qOpts.stream()
                    .map(opt -> new OptionPayload(opt.getId(), opt.getOptionLabel(), opt.getOptionText()))
                    .toList();

            payloads.add(new QuestionPayload(
                    q.getId(),
                    q.getSectionId(),
                    q.getQuestionType(),
                    q.getPromptMarkdown(),
                    q.getMarks(),
                    q.getNegativeMarks(),
                    safeOptions,
                    q.getCodingLanguagesJson(),
                    q.getCodingStarterCodeJson()
            ));
        }

        ExamPolicyPayload policyDto = new ExamPolicyPayload(
                policy.getDeliveryMode(),
                policy.isRequireSeb(),
                policy.isEnableWebcamProctoring(),
                policy.isRequireFullscreen(),
                policy.getMaxTabSwitches(),
                policy.getNegativeMarkingRatio(),
                policy.isEnableSectionalTimers(),
                policy.isEnableCodeSandbox(),
                policy.isEnableOfflineLanSync()
        );

        return ResponseEntity.ok(new ExamPaperResponse(
                exam.getId(),
                attempt.getId(),
                attempt.getCandidateRollNo(),
                exam.getTitle(),
                exam.getDurationMinutes(),
                attempt.getRemainingSeconds(),
                exam.getSectionsJson(),
                policyDto,
                payloads
        ));
    }

    /**
     * High-throughput batched answer sync endpoint.
     */
    @PostMapping("/attempts/{attemptId}/sync")
    public ResponseEntity<BatchSyncResponse> syncResponses(
            @PathVariable UUID attemptId,
            @Valid @RequestBody BatchSyncRequest request
    ) {
        return ResponseEntity.ok(responseSyncService.syncBatch(attemptId, request));
    }

    /**
     * Logs tab switches, fullscreen exits, and webcam violation flags into immutable_audit_logs.
     */
    @PostMapping("/attempts/{attemptId}/proctor-event")
    public ResponseEntity<ProctorEventResponse> logProctorEvent(
            @PathVariable UUID attemptId,
            @Valid @RequestBody ProctorEventRequest request,
            HttpServletRequest servletRequest
    ) {
        String forwardedFor = servletRequest.getHeader("X-Forwarded-For");
        String ipAddress = (forwardedFor != null && !forwardedFor.isBlank())
                ? forwardedFor.split(",")[0].trim()
                : servletRequest.getRemoteAddr();
        String userAgent = Optional.ofNullable(servletRequest.getHeader("User-Agent")).orElse("UNKNOWN");

        return ResponseEntity.ok(
                responseSyncService.recordProctorEvent(attemptId, request, ipAddress, userAgent)
        );
    }

    private static long deterministicSeed(String key) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(key.getBytes(StandardCharsets.UTF_8));
            long seed = 0;
            for (int i = 0; i < 8; i++) {
                seed = (seed << 8) | (digest[i] & 0xffL);
            }
            return seed;
        } catch (NoSuchAlgorithmException e) {
            return key.hashCode();
        }
    }
}
