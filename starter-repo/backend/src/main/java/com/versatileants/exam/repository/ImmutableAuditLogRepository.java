package com.versatileants.exam.repository;

import com.versatileants.exam.domain.ImmutableAuditLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface ImmutableAuditLogRepository extends JpaRepository<ImmutableAuditLogEntity, UUID> {
}
