package com.versatileants.exam.repository;

import com.versatileants.exam.domain.QuestionEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface QuestionRepository extends JpaRepository<QuestionEntity, UUID> {
    List<QuestionEntity> findByExamIdOrderByOrderIndexAsc(UUID examId);
}
