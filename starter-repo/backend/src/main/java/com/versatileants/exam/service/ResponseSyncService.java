package com.versatileants.exam.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.versatileants.exam.domain.Enums;
import com.versatileants.exam.domain.ExamAttemptEntity;
import com.versatileants.exam.domain.ExamPolicyEntity;
import com.versatileants.exam.domain.ImmutableAuditLogEntity;
import com.versatileants.exam.dto.ApiDtos.*;
import com.versatileants.exam.repository.ExamAttemptRepository;
import com.versatileants.exam.repository.ExamPolicyRepository;
import com.versatileants.exam.repository.ImmutableAuditLogRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.connection.stream.MapRecord;
import org.springframework.data.redis.connection.stream.ReadOffset;
import org.springframework.data.redis.connection.stream.StreamOffset;
import org.springframework.data.redis.connection.stream.StreamReadOptions;
import org.springframework.data.redis.core.HashOperations;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.*;

/**
 * High-throughput response synchronization engine.
 * Writes candidate answers immediately into Redis hot hashes (attempt:{id}:responses
 * and attempt:{id}:timer) and publishes an async persistence event to Redis Streams
 * for batched upsert into PostgreSQL.
 */
@Service
public class ResponseSyncService {

    private static final Duration ATTEMPT_CACHE_TTL = Duration.ofHours(12);

    private final StringRedisTemplate redisTemplate;
    private final ExamAttemptRepository attemptRepository;
    private final ExamPolicyRepository policyRepository;
    private final ImmutableAuditLogRepository auditLogRepository;
    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    @Value("${exam.delivery.sync-stream-key:attempt:sync:stream}")
    private String syncStreamKey;

    public ResponseSyncService(
            StringRedisTemplate redisTemplate,
            ExamAttemptRepository attemptRepository,
            ExamPolicyRepository policyRepository,
            ImmutableAuditLogRepository auditLogRepository,
            JdbcTemplate jdbcTemplate,
            ObjectMapper objectMapper
    ) {
        this.redisTemplate = redisTemplate;
        this.attemptRepository = attemptRepository;
        this.policyRepository = policyRepository;
        this.auditLogRepository = auditLogRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    public BatchSyncResponse syncBatch(UUID attemptId, BatchSyncRequest request) {
        ExamAttemptEntity attempt = attemptRepository.findById(attemptId)
                .orElseThrow(() -> new IllegalArgumentException("Attempt not found: " + attemptId));

        if (attempt.getStatus() != Enums.AttemptStatus.IN_PROGRESS) {
            throw new IllegalStateException("Attempt is already closed: " + attempt.getStatus());
        }

        String responseHashKey = "attempt:" + attemptId + ":responses";
        String timerKey = "attempt:" + attemptId + ":timer";
        long nowMs = System.currentTimeMillis();

        // 1. Write immediately into Redis hash attempt:{id}:responses
        HashOperations<String, String, String> hashOps = redisTemplate.opsForHash();
        Map<String, String> serializedDeltas = new HashMap<>();
        for (ResponseDelta delta : request.responses()) {
            try {
                serializedDeltas.put(delta.questionId().toString(), objectMapper.writeValueAsString(delta));
            } catch (JsonProcessingException ex) {
                throw new IllegalStateException("Failed to serialize response delta", ex);
            }
        }
        hashOps.putAll(responseHashKey, serializedDeltas);
        redisTemplate.expire(responseHashKey, ATTEMPT_CACHE_TTL);

        // 2. Write remaining timer snapshot into attempt:{id}:timer
        Map<String, String> timerFields = Map.of(
                "remainingSeconds", String.valueOf(request.remainingSeconds()),
                "lastSyncMs", String.valueOf(nowMs),
                "nodeId", request.clientNodeId() == null ? "WEB" : request.clientNodeId()
        );
        hashOps.putAll(timerKey, timerFields);
        redisTemplate.expire(timerKey, ATTEMPT_CACHE_TTL);

        // 3. Publish async persistence event onto Redis Stream
        try {
            Map<String, String> streamPayload = Map.of(
                    "attemptId", attemptId.toString(),
                    "tenantId", attempt.getTenantId().toString(),
                    "remainingSeconds", String.valueOf(request.remainingSeconds()),
                    "deltasJson", objectMapper.writeValueAsString(request.responses()),
                    "publishedAtMs", String.valueOf(nowMs)
            );
            redisTemplate.opsForStream().add(syncStreamKey, streamPayload);
        } catch (JsonProcessingException ex) {
            // Fallback: trigger direct @Async persistence if stream serialization fails
            persistBatchToPostgresAsync(attempt.getTenantId(), attemptId, request.remainingSeconds(), request.responses());
        }

        return new BatchSyncResponse(attemptId, request.responses().size(), "REDIS_CACHED", nowMs);
    }

    @Async
    @Transactional
    public void persistBatchToPostgresAsync(
            UUID tenantId,
            UUID attemptId,
            int remainingSeconds,
            List<ResponseDelta> deltas
    ) {
        String upsertSql = """
                INSERT INTO candidate_responses (
                    tenant_id, attempt_id, question_id, selected_option_ids,
                    numerical_response, coding_language, coding_source,
                    palette_state, time_spent_seconds, sync_status,
                    client_updated_at, server_persisted_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PERSISTED_POSTGRES'::response_sync_status, ?, NOW())
                ON CONFLICT (attempt_id, question_id) DO UPDATE SET
                    selected_option_ids = EXCLUDED.selected_option_ids,
                    numerical_response  = EXCLUDED.numerical_response,
                    coding_language     = EXCLUDED.coding_language,
                    coding_source       = EXCLUDED.coding_source,
                    palette_state       = EXCLUDED.palette_state,
                    time_spent_seconds  = EXCLUDED.time_spent_seconds,
                    sync_status         = 'PERSISTED_POSTGRES'::response_sync_status,
                    client_updated_at   = EXCLUDED.client_updated_at,
                    server_persisted_at = NOW()
                """;

        for (ResponseDelta delta : deltas) {
            UUID[] optionArray = delta.selectedOptionIds() == null
                    ? new UUID[0]
                    : delta.selectedOptionIds().toArray(UUID[]::new);

            Instant clientTs = delta.clientUpdatedAtMs() > 0
                    ? Instant.ofEpochMilli(delta.clientUpdatedAtMs())
                    : Instant.now();

            jdbcTemplate.update(con -> {
                var ps = con.prepareStatement(upsertSql);
                ps.setObject(1, tenantId);
                ps.setObject(2, attemptId);
                ps.setObject(3, delta.questionId());
                ps.setArray(4, con.createArrayOf("uuid", optionArray));
                ps.setBigDecimal(5, delta.numericalResponse());
                ps.setString(6, delta.codingLanguage());
                ps.setString(7, delta.codingSource());
                ps.setString(8, delta.paletteState());
                ps.setInt(9, delta.timeSpentSeconds());
                ps.setTimestamp(10, java.sql.Timestamp.from(clientTs));
                return ps;
            });
        }

        attemptRepository.findById(attemptId).ifPresent(att -> {
            att.setRemainingSeconds(remainingSeconds);
            att.setSyncStatus(Enums.SyncStatus.PERSISTED_POSTGRES);
            att.setLastSyncedAt(Instant.now());
            attemptRepository.save(att);
        });
    }

    /**
     * Background drain worker consuming Redis Stream sync events into PostgreSQL.
     */
    @Scheduled(fixedDelay = 2500)
    public void drainSyncStream() {
        List<MapRecord<String, Object, Object>> records = redisTemplate.opsForStream().read(
                StreamReadOptions.empty().count(50),
                StreamOffset.fromStart(syncStreamKey)
        );
        if (records == null || records.isEmpty()) {
            return;
        }
        for (MapRecord<String, Object, Object> rec : records) {
            try {
                Map<Object, Object> body = rec.getValue();
                UUID attemptId = UUID.fromString(String.valueOf(body.get("attemptId")));
                UUID tenantId = UUID.fromString(String.valueOf(body.get("tenantId")));
                int remainingSeconds = Integer.parseInt(String.valueOf(body.get("remainingSeconds")));
                String deltasJson = String.valueOf(body.get("deltasJson"));
                List<ResponseDelta> deltas = objectMapper.readValue(
                        deltasJson,
                        objectMapper.getTypeFactory().constructCollectionType(List.class, ResponseDelta.class)
                );
                persistBatchToPostgresAsync(tenantId, attemptId, remainingSeconds, deltas);
                redisTemplate.opsForStream().delete(syncStreamKey, rec.getId());
            } catch (Exception ignored) {
                // Retain record in stream for retry on transient DB error
            }
        }
    }

    @Transactional
    public ProctorEventResponse recordProctorEvent(
            UUID attemptId,
            ProctorEventRequest request,
            String ipAddress,
            String userAgent
    ) {
        ExamAttemptEntity attempt = attemptRepository.findById(attemptId)
                .orElseThrow(() -> new IllegalArgumentException("Attempt not found: " + attemptId));

        long nowMs = System.currentTimeMillis();
        String payloadJson;
        try {
            payloadJson = objectMapper.writeValueAsString(
                    request.metadata() == null ? Map.of() : request.metadata()
            );
        } catch (JsonProcessingException e) {
            payloadJson = "{}";
        }

        ImmutableAuditLogEntity logEntry = new ImmutableAuditLogEntity(
                attempt.getTenantId(),
                attempt.getId(),
                attempt.getCandidateId(),
                request.eventType(),
                ipAddress,
                userAgent,
                payloadJson,
                nowMs
        );
        ImmutableAuditLogEntity savedLog = auditLogRepository.save(logEntry);

        int updatedViolations = attempt.getViolationCount() + 1;
        attempt.setViolationCount(updatedViolations);

        boolean autoSubmitted = false;
        Optional<ExamPolicyEntity> policyOpt = policyRepository.findByExamId(attempt.getExamId());
        if (policyOpt.isPresent()) {
            int maxAllowed = policyOpt.get().getMaxTabSwitches();
            if (maxAllowed > 0 && updatedViolations >= maxAllowed) {
                attempt.setStatus(Enums.AttemptStatus.TERMINATED_VIOLATION);
                autoSubmitted = true;
            }
        }
        attemptRepository.save(attempt);

        return new ProctorEventResponse(savedLog.getId(), updatedViolations, autoSubmitted, nowMs);
    }
}
