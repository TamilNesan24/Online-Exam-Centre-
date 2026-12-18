package com.versatileants.exam.domain;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "questions")
public class QuestionEntity {
    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "exam_id", nullable = false)
    private UUID examId;

    @Column(name = "section_id", nullable = false)
    private String sectionId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "question_type", nullable = false)
    private Enums.QuestionType questionType;

    @Column(name = "prompt_markdown", columnDefinition = "TEXT", nullable = false)
    private String promptMarkdown;

    @Column(nullable = false)
    private BigDecimal marks;

    @Column(name = "negative_marks", nullable = false)
    private BigDecimal negativeMarks;

    @Column(name = "order_index", nullable = false)
    private int orderIndex;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "coding_languages", columnDefinition = "jsonb", nullable = false)
    private String codingLanguagesJson;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "coding_starter_code", columnDefinition = "jsonb", nullable = false)
    private String codingStarterCodeJson;

    public UUID getId() { return id; }
    public UUID getTenantId() { return tenantId; }
    public UUID getExamId() { return examId; }
    public String getSectionId() { return sectionId; }
    public Enums.QuestionType getQuestionType() { return questionType; }
    public String getPromptMarkdown() { return promptMarkdown; }
    public BigDecimal getMarks() { return marks; }
    public BigDecimal getNegativeMarks() { return negativeMarks; }
    public int getOrderIndex() { return orderIndex; }
    public String getCodingLanguagesJson() { return codingLanguagesJson; }
    public String getCodingStarterCodeJson() { return codingStarterCodeJson; }
}
