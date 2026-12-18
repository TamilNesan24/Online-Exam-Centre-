package com.versatileants.exam.domain;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "immutable_audit_logs")
public class ImmutableAuditLogEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "attempt_id")
    private UUID attemptId;

    @Column(name = "actor_user_id")
    private UUID actorUserId;

    @Column(name = "event_type", nullable = false, length = 64)
    private String eventType;

    @Column(name = "ip_address", columnDefinition = "inet")
    private String ipAddress;

    @Column(name = "user_agent", columnDefinition = "TEXT")
    private String userAgent;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "payload_json", columnDefinition = "jsonb", nullable = false)
    private String payloadJson;

    @Column(name = "occurred_at_ms", nullable = false)
    private long occurredAtMs;

    @Column(name = "recorded_at", nullable = false)
    private Instant recordedAt;

    public ImmutableAuditLogEntity() {}

    public ImmutableAuditLogEntity(
            UUID tenantId,
            UUID attemptId,
            UUID actorUserId,
            String eventType,
            String ipAddress,
            String userAgent,
            String payloadJson,
            long occurredAtMs
    ) {
        this.tenantId = tenantId;
        this.attemptId = attemptId;
        this.actorUserId = actorUserId;
        this.eventType = eventType;
        this.ipAddress = ipAddress;
        this.userAgent = userAgent;
        this.payloadJson = payloadJson;
        this.occurredAtMs = occurredAtMs;
        this.recordedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getEventLogId() { return id; }
    public String getEventType() { return eventType; }
    public long getOccurredAtMs() { return occurredAtMs; }
}
