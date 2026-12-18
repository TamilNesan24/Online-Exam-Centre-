package com.versatileants.exam.domain;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "question_options")
public class QuestionOptionEntity {
    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "question_id", nullable = false)
    private UUID questionId;

    @Column(name = "option_label", nullable = false)
    private String optionLabel;

    @Column(name = "option_text", columnDefinition = "TEXT", nullable = false)
    private String optionText;

    @Column(name = "is_correct", nullable = false)
    private boolean isCorrect;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    public UUID getId() { return id; }
    public UUID getTenantId() { return tenantId; }
    public UUID getQuestionId() { return questionId; }
    public String getOptionLabel() { return optionLabel; }
    public String getOptionText() { return optionText; }
    public boolean isCorrect() { return isCorrect; }
    public int getDisplayOrder() { return displayOrder; }
}
