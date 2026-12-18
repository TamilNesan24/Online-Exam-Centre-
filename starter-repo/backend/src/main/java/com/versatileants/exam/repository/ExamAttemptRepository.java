package com.versatileants.exam.repository;

import com.versatileants.exam.domain.ExamAttemptEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface ExamAttemptRepository extends JpaRepository<ExamAttemptEntity, UUID> {
    Optional<ExamAttemptEntity> findByExamIdAndCandidateId(UUID examId, UUID candidateId);
}
