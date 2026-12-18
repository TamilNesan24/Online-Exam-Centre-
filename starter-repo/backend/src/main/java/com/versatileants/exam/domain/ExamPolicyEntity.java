package com.versatileants.exam.domain;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "exam_policies")
public class ExamPolicyEntity {
    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "exam_id", nullable = false, unique = true)
    private UUID examId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "delivery_mode", nullable = false)
    private Enums.DeliveryMode deliveryMode;

    @Column(name = "require_seb", nullable = false)
    private boolean requireSeb;

    @Column(name = "seb_config_key_hash", length = 64)
    private String sebConfigKeyHash;

    @Column(name = "seb_browser_exam_key_hash", length = 64)
    private String sebBrowserExamKeyHash;

    @Column(name = "enable_webcam_proctoring", nullable = false)
    private boolean enableWebcamProctoring;

    @Column(name = "require_fullscreen", nullable = false)
    private boolean requireFullscreen;

    @Column(name = "max_tab_switches", nullable = false)
    private int maxTabSwitches;

    @Column(name = "shuffle_questions", nullable = false)
    private boolean shuffleQuestions;

    @Column(name = "shuffle_options", nullable = false)
    private boolean shuffleOptions;

    @Column(name = "negative_marking_ratio", nullable = false)
    private BigDecimal negativeMarkingRatio;

    @Column(name = "enable_sectional_timers", nullable = false)
    private boolean enableSectionalTimers;

    @Column(name = "enable_code_sandbox", nullable = false)
    private boolean enableCodeSandbox;

    @Column(name = "enable_offline_lan_sync", nullable = false)
    private boolean enableOfflineLanSync;

    public UUID getId() { return id; }
    public UUID getTenantId() { return tenantId; }
    public UUID getExamId() { return examId; }
    public Enums.DeliveryMode getDeliveryMode() { return deliveryMode; }
    public boolean isRequireSeb() { return requireSeb; }
    public String getSebConfigKeyHash() { return sebConfigKeyHash; }
    public String getSebBrowserExamKeyHash() { return sebBrowserExamKeyHash; }
    public boolean isEnableWebcamProctoring() { return enableWebcamProctoring; }
    public boolean isRequireFullscreen() { return requireFullscreen; }
    public int getMaxTabSwitches() { return maxTabSwitches; }
    public boolean isShuffleQuestions() { return shuffleQuestions; }
    public boolean isShuffleOptions() { return shuffleOptions; }
    public BigDecimal getNegativeMarkingRatio() { return negativeMarkingRatio; }
    public boolean isEnableSectionalTimers() { return enableSectionalTimers; }
    public boolean isEnableCodeSandbox() { return enableCodeSandbox; }
    public boolean isEnableOfflineLanSync() { return enableOfflineLanSync; }
}
