package com.versatileants.exam.domain;

public final class Enums {
    private Enums() {}

    public enum DeliveryMode {
        COACHING_OPEN,
        CORPORATE_PROCTORED,
        GOVT_SEB_LOCKDOWN,
        GOVT_PXE_LAN
    }

    public enum ExamStatus {
        DRAFT,
        PUBLISHED,
        ACTIVE_SHIFT,
        ARCHIVED
    }

    public enum QuestionType {
        MCQ_SINGLE,
        MCQ_MULTIPLE,
        NUMERICAL,
        CODING
    }

    public enum AttemptStatus {
        NOT_STARTED,
        IN_PROGRESS,
        SUBMITTED,
        AUTO_SUBMITTED,
        TERMINATED_VIOLATION
    }

    public enum SyncStatus {
        PENDING_LOCAL,
        REDIS_CACHED,
        PERSISTED_POSTGRES,
        SYNC_FAILED
    }
}
