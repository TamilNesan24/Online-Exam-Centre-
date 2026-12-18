package com.versatileants.exam.domain;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "exams")
public class ExamEntity {
    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "access_code", nullable = false)
    private String accessCode;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "duration_minutes", nullable = false)
    private Integer durationMinutes;

    @Column(name = "passing_percent", nullable = false)
    private BigDecimal passingPercent;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "sections_json", columnDefinition = "jsonb", nullable = false)
    private String sectionsJson;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private Enums.ExamStatus status;

    public UUID getId() { return id; }
    public UUID getTenantId() { return tenantId; }
    public String getAccessCode() { return accessCode; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public Integer getDurationMinutes() { return durationMinutes; }
    public BigDecimal getPassingPercent() { return passingPercent; }
    public String getSectionsJson() { return sectionsJson; }
    public Enums.ExamStatus getStatus() { return status; }
}
