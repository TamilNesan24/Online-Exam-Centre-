package com.versatileants.exam.repository;

import com.versatileants.exam.domain.ExamPolicyEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface ExamPolicyRepository extends JpaRepository<ExamPolicyEntity, UUID> {
    Optional<ExamPolicyEntity> findByExamId(UUID examId);
}
