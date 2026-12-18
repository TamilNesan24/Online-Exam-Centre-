package com.versatileants.exam.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.versatileants.exam.domain.ExamAttemptEntity;
import com.versatileants.exam.domain.ExamPolicyEntity;
import com.versatileants.exam.repository.ExamAttemptRepository;
import com.versatileants.exam.repository.ExamPolicyRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Enforces Safe Exam Browser (SEB) cryptographic verification on exam delivery
 * and attempt sync routes when the target exam policy sets require_seb = true.
 */
@Component
public class ExamPolicySecurityFilter extends OncePerRequestFilter {

    public static final String HEADER_SEB_REQUEST_HASH = "X-SafeExamBrowser-RequestHash";
    public static final String HEADER_SEB_CONFIG_KEY_HASH = "X-SafeExamBrowser-ConfigKeyHash";

    private static final Pattern EXAM_PATH_PATTERN =
            Pattern.compile("^/api/v1/exams/([0-9a-fA-F\\-]{36})(/.*)?$");
    private static final Pattern ATTEMPT_PATH_PATTERN =
            Pattern.compile("^/api/v1/attempts/([0-9a-fA-F\\-]{36})(/.*)?$");

    private final ExamPolicyRepository policyRepository;
    private final ExamAttemptRepository attemptRepository;
    private final ObjectMapper objectMapper;

    public ExamPolicySecurityFilter(
            ExamPolicyRepository policyRepository,
            ExamAttemptRepository attemptRepository,
            ObjectMapper objectMapper
    ) {
        this.policyRepository = policyRepository;
        this.attemptRepository = attemptRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        Optional<UUID> examIdOpt = resolveExamId(request.getRequestURI());
        if (examIdOpt.isEmpty()) {
            filterChain.doFilter(request, response);
            return;
        }

        Optional<ExamPolicyEntity> policyOpt = policyRepository.findByExamId(examIdOpt.get());
        if (policyOpt.isEmpty() || !policyOpt.get().isRequireSeb()) {
            filterChain.doFilter(request, response);
            return;
        }

        ExamPolicyEntity policy = policyOpt.get();
        String configuredKey = policy.getSebConfigKeyHash();
        if (configuredKey == null || configuredKey.isBlank()) {
            rejectForbidden(response, "SEB_POLICY_MISCONFIGURED",
                    "Exam requires Safe Exam Browser, but no SEB config key hash is registered.");
            return;
        }

        String requestHashHeader = request.getHeader(HEADER_SEB_REQUEST_HASH);
        String configKeyHeader = request.getHeader(HEADER_SEB_CONFIG_KEY_HASH);

        String absoluteUrl = ServletUriComponentsBuilder.fromRequest(request).toUriString();
        String expectedRequestHash = sha256Hex(absoluteUrl + configuredKey);

        boolean validRequestHash = requestHashHeader != null
                && constantTimeEquals(requestHashHeader.trim().toLowerCase(), expectedRequestHash);

        boolean validConfigHash = configKeyHeader != null
                && (constantTimeEquals(configKeyHeader.trim().toLowerCase(), configuredKey.toLowerCase())
                    || constantTimeEquals(configKeyHeader.trim().toLowerCase(), expectedRequestHash));

        if (!validRequestHash && !validConfigHash) {
            rejectForbidden(
                    response,
                    "SEB_VERIFICATION_FAILED",
                    "Access restricted to authorized Safe Exam Browser client. Standard browsers are blocked."
            );
            return;
        }

        filterChain.doFilter(request, response);
    }

    private Optional<UUID> resolveExamId(String uri) {
        Matcher examMatcher = EXAM_PATH_PATTERN.matcher(uri);
        if (examMatcher.matches()) {
            return Optional.of(UUID.fromString(examMatcher.group(1)));
        }
        Matcher attemptMatcher = ATTEMPT_PATH_PATTERN.matcher(uri);
        if (attemptMatcher.matches()) {
            UUID attemptId = UUID.fromString(attemptMatcher.group(1));
            return attemptRepository.findById(attemptId).map(ExamAttemptEntity::getExamId);
        }
        return Optional.empty();
    }

    private static String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", ex);
        }
    }

    private static boolean constantTimeEquals(String a, String b) {
        return MessageDigest.isEqual(
                a.getBytes(StandardCharsets.UTF_8),
                b.getBytes(StandardCharsets.UTF_8)
        );
    }

    private void rejectForbidden(HttpServletResponse response, String code, String message)
            throws IOException {
        response.setStatus(HttpStatus.FORBIDDEN.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(
                response.getWriter(),
                Map.of(
                        "error", code,
                        "message", message,
                        "timestampMs", System.currentTimeMillis()
                )
        );
    }
}
