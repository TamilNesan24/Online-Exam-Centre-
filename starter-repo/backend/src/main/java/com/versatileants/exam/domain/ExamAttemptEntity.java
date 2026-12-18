package com.versatileants.exam.domain;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "exam_attempts")
public class ExamAttemptEntity {
    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "exam_id", nullable = false)
    private UUID examId;

    @Column(name = "candidate_id", nullable = false)
    private UUID candidateId;

    @Column(name = "candidate_roll_no", nullable = false)
    private String candidateRollNo;

    @Column(name = "shuffle_seed", nullable = false)
    private String shuffleSeed;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private Enums.AttemptStatus status;

    @Column(name = "violation_count", nullable = false)
    private int violationCount;

    @Column(name = "remaining_seconds", nullable = false)
    private int remainingSeconds;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "sync_status", nullable = false)
    private Enums.SyncStatus syncStatus;

    @Column(name = "last_synced_at", nullable = false)
    private Instant lastSyncedAt;

    public UUID getId() { return id; }
    public UUID getTenantId() { return tenantId; }
    public UUID getExamId() { return examId; }
    public UUID getCandidateId() { return candidateId; }
    public String getCandidateRollNo() { return candidateRollNo; }
    public String getShuffleSeed() { return shuffleSeed; }
    public Enums.AttemptStatus getStatus() { return status; }
    public int getViolationCount() { return violationCount; }
    public int getRemainingSeconds() { return remainingSeconds; }
    public Enums.SyncStatus getSyncStatus() { return syncStatus; }
    public Instant getLastSyncedAt() { return lastSyncedAt; }

    public void setViolationCount(int violationCount) { this.violationCount = violationCount; }
    public void setRemainingSeconds(int remainingSeconds) { this.remainingSeconds = remainingSeconds; }
    public void setStatus(Enums.AttemptStatus status) { this.status = status; }
    public void setSyncStatus(Enums.SyncStatus syncStatus) { this.syncStatus = syncStatus; }
    public void setLastSyncedAt(Instant lastSyncedAt) { this.lastSyncedAt = lastSyncedAt; }
}
