package com.versatileants.exam.repository;

import com.versatileants.exam.domain.QuestionOptionEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface QuestionOptionRepository extends JpaRepository<QuestionOptionEntity, UUID> {
    List<QuestionOptionEntity> findByQuestionIdInOrderByDisplayOrderAsc(List<UUID> questionIds);
}
