package com.versatileants.exam.repository;

import com.versatileants.exam.domain.ExamEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface ExamRepository extends JpaRepository<ExamEntity, UUID> {
}
