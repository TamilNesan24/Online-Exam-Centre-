-- =============================================================================
-- Versatile Ants Unified Multi-Tenant Assessment Platform
-- PostgreSQL 16+ Production DDL Schema
-- Supports: COACHING_OPEN, CORPORATE_PROCTORED, GOVT_SEB_LOCKDOWN, GOVT_PXE_LAN
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Enumerated Domain Types
-- -----------------------------------------------------------------------------
CREATE TYPE tenant_category AS ENUM (
    'COACHING_INSTITUTE',
    'CORPORATE_EMPLOYER',
    'GOVT_EXAM_BOARD'
);

CREATE TYPE user_role AS ENUM (
    'CANDIDATE',
    'EXAM_ADMIN',
    'CENTER_INVIGILATOR',
    'PROCTOR'
);

CREATE TYPE delivery_mode AS ENUM (
    'COACHING_OPEN',
    'CORPORATE_PROCTORED',
    'GOVT_SEB_LOCKDOWN',
    'GOVT_PXE_LAN'
);

CREATE TYPE exam_status AS ENUM (
    'DRAFT',
    'PUBLISHED',
    'ACTIVE_SHIFT',
    'ARCHIVED'
);

CREATE TYPE question_type AS ENUM (
    'MCQ_SINGLE',
    'MCQ_MULTIPLE',
    'NUMERICAL',
    'CODING'
);

CREATE TYPE attempt_status AS ENUM (
    'NOT_STARTED',
    'IN_PROGRESS',
    'SUBMITTED',
    'AUTO_SUBMITTED',
    'TERMINATED_VIOLATION'
);

CREATE TYPE response_sync_status AS ENUM (
    'PENDING_LOCAL',
    'REDIS_CACHED',
    'PERSISTED_POSTGRES',
    'SYNC_FAILED'
);

-- -----------------------------------------------------------------------------
-- 2. Tenants (Multi-Tenant Isolation Root)
-- -----------------------------------------------------------------------------
CREATE TABLE tenants (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug                VARCHAR(64) NOT NULL UNIQUE,
    name                VARCHAR(180) NOT NULL,
    category            tenant_category NOT NULL,
    encryption_key_id   VARCHAR(128),
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    metadata_json       JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at          TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ(3) NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tenants_slug ON tenants (slug);

-- -----------------------------------------------------------------------------
-- 3. Users (Candidates, Admins, Center Invigilators, Proctors)
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    external_ref_id     VARCHAR(128),
    roll_number         VARCHAR(64),
    full_name           VARCHAR(160) NOT NULL,
    email               VARCHAR(254) NOT NULL,
    phone_e164          VARCHAR(20),
    password_hash       VARCHAR(255),
    role                user_role NOT NULL DEFAULT 'CANDIDATE',
    center_code         VARCHAR(64),
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_users_tenant_email UNIQUE (tenant_id, email),
    CONSTRAINT uq_users_tenant_roll UNIQUE (tenant_id, roll_number)
);

CREATE INDEX idx_users_tenant_role ON users (tenant_id, role);
CREATE INDEX idx_users_roll_number ON users (tenant_id, roll_number) WHERE roll_number IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 4. Exams & Exam Policies (Mode-Driven Security & Scoring Rules)
-- -----------------------------------------------------------------------------
CREATE TABLE exams (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    created_by          UUID NOT NULL REFERENCES users(id),
    access_code         VARCHAR(32) NOT NULL,
    title               VARCHAR(200) NOT NULL,
    description         TEXT,
    duration_minutes    INTEGER NOT NULL CHECK (duration_minutes BETWEEN 1 AND 480),
    passing_percent     NUMERIC(5,2) NOT NULL DEFAULT 40.00 CHECK (passing_percent BETWEEN 0 AND 100),
    sections_json       JSONB NOT NULL DEFAULT '[]'::jsonb,
    status              exam_status NOT NULL DEFAULT 'DRAFT',
    scheduled_start_at  TIMESTAMPTZ(3),
    scheduled_end_at    TIMESTAMPTZ(3),
    created_at          TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_exams_tenant_code UNIQUE (tenant_id, access_code)
);

CREATE INDEX idx_exams_tenant_status ON exams (tenant_id, status);

CREATE TABLE exam_policies (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id                   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    exam_id                     UUID NOT NULL UNIQUE REFERENCES exams(id) ON DELETE CASCADE,
    delivery_mode               delivery_mode NOT NULL DEFAULT 'COACHING_OPEN',
    require_seb                 BOOLEAN NOT NULL DEFAULT FALSE,
    seb_config_key_hash         CHAR(64),
    seb_browser_exam_key_hash   CHAR(64),
    enable_webcam_proctoring    BOOLEAN NOT NULL DEFAULT FALSE,
    require_fullscreen          BOOLEAN NOT NULL DEFAULT FALSE,
    max_tab_switches            INTEGER NOT NULL DEFAULT 3 CHECK (max_tab_switches BETWEEN 0 AND 50),
    shuffle_questions           BOOLEAN NOT NULL DEFAULT TRUE,
    shuffle_options             BOOLEAN NOT NULL DEFAULT TRUE,
    negative_marking_ratio      NUMERIC(5,4) NOT NULL DEFAULT 0.2500 CHECK (negative_marking_ratio >= 0),
    enable_sectional_timers     BOOLEAN NOT NULL DEFAULT FALSE,
    enable_code_sandbox         BOOLEAN NOT NULL DEFAULT FALSE,
    enable_offline_lan_sync     BOOLEAN NOT NULL DEFAULT FALSE,
    extra_policy_json           JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at                  TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_seb_hash_required CHECK (
        (require_seb = FALSE) OR (seb_config_key_hash IS NOT NULL AND LENGTH(seb_config_key_hash) = 64)
    )
);

CREATE INDEX idx_exam_policies_tenant_mode ON exam_policies (tenant_id, delivery_mode);

-- -----------------------------------------------------------------------------
-- 5. Questions & Question Options (MCQ Single/Multiple, Numerical, Coding)
-- -----------------------------------------------------------------------------
CREATE TABLE questions (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    exam_id                 UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    section_id              VARCHAR(64) NOT NULL,
    question_type           question_type NOT NULL,
    prompt_markdown         TEXT NOT NULL,
    marks                   NUMERIC(6,2) NOT NULL DEFAULT 4.00 CHECK (marks > 0),
    negative_marks          NUMERIC(6,2) NOT NULL DEFAULT 1.00 CHECK (negative_marks >= 0),
    difficulty              VARCHAR(16) NOT NULL DEFAULT 'MEDIUM',
    order_index             INTEGER NOT NULL DEFAULT 0,
    -- Numerical range answers (NULL unless question_type = 'NUMERICAL')
    numerical_answer_min    NUMERIC(18,6),
    numerical_answer_max    NUMERIC(18,6),
    -- Coding problem configuration & test cases (hidden from candidate payload)
    coding_languages        JSONB NOT NULL DEFAULT '[]'::jsonb,
    coding_starter_code     JSONB NOT NULL DEFAULT '{}'::jsonb,
    coding_test_cases       JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at              TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ(3) NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_questions_exam_section ON questions (tenant_id, exam_id, section_id, order_index);

CREATE TABLE question_options (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    question_id         UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    option_label        VARCHAR(8) NOT NULL,
    option_text         TEXT NOT NULL,
    is_correct          BOOLEAN NOT NULL DEFAULT FALSE,
    display_order       INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_question_options_question ON question_options (tenant_id, question_id, display_order);

-- -----------------------------------------------------------------------------
-- 6. Exam Attempts & Candidate Responses (High-Concurrency Sync Layer)
-- -----------------------------------------------------------------------------
CREATE TABLE exam_attempts (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    exam_id                 UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    candidate_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    candidate_roll_no       VARCHAR(64) NOT NULL,
    shuffle_seed            VARCHAR(128) NOT NULL,
    status                  attempt_status NOT NULL DEFAULT 'IN_PROGRESS',
    violation_count         INTEGER NOT NULL DEFAULT 0,
    remaining_seconds       INTEGER NOT NULL,
    raw_score               NUMERIC(8,2) NOT NULL DEFAULT 0,
    max_score               NUMERIC(8,2) NOT NULL DEFAULT 0,
    air_rank                INTEGER,
    percentile              NUMERIC(6,3),
    center_node_id          VARCHAR(64),
    sync_status             response_sync_status NOT NULL DEFAULT 'REDIS_CACHED',
    started_at              TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
    submitted_at            TIMESTAMPTZ(3),
    last_synced_at          TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_attempt_exam_candidate UNIQUE (tenant_id, exam_id, candidate_id)
);

CREATE INDEX idx_attempts_tenant_exam_status ON exam_attempts (tenant_id, exam_id, status);
CREATE INDEX idx_attempts_candidate ON exam_attempts (tenant_id, candidate_id);

CREATE TABLE candidate_responses (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    attempt_id              UUID NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
    question_id             UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    selected_option_ids     UUID[] NOT NULL DEFAULT '{}'::UUID[],
    numerical_response      NUMERIC(18,6),
    coding_language         VARCHAR(32),
    coding_source           TEXT,
    palette_state           VARCHAR(32) NOT NULL DEFAULT 'NOT_VISITED',
    time_spent_seconds      INTEGER NOT NULL DEFAULT 0 CHECK (time_spent_seconds >= 0),
    sync_status             response_sync_status NOT NULL DEFAULT 'REDIS_CACHED',
    client_updated_at       TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
    server_persisted_at     TIMESTAMPTZ(3) NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_response_attempt_question UNIQUE (attempt_id, question_id)
);

CREATE INDEX idx_responses_attempt ON candidate_responses (tenant_id, attempt_id);

-- -----------------------------------------------------------------------------
-- 7. Immutable Audit Logs (Append-Only for Legal / RTI Compliance)
-- -----------------------------------------------------------------------------
CREATE TABLE immutable_audit_logs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    attempt_id          UUID REFERENCES exam_attempts(id) ON DELETE RESTRICT,
    actor_user_id       UUID REFERENCES users(id) ON DELETE RESTRICT,
    event_type          VARCHAR(64) NOT NULL,
    ip_address          INET,
    user_agent          TEXT,
    payload_json        JSONB NOT NULL DEFAULT '{}'::jsonb,
    occurred_at_ms      BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM clock_timestamp()) * 1000)::BIGINT,
    recorded_at         TIMESTAMPTZ(3) NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX idx_audit_attempt_time ON immutable_audit_logs (tenant_id, attempt_id, occurred_at_ms);
CREATE INDEX idx_audit_event_type ON immutable_audit_logs (tenant_id, event_type, recorded_at);

-- Enforce strict append-only immutability at the database engine level
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'immutable_audit_logs is append-only; % operations are prohibited for RTI compliance', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_immutable_audit_no_update
    BEFORE UPDATE OR DELETE ON immutable_audit_logs
    FOR EACH ROW
    EXECUTE FUNCTION prevent_audit_log_mutation();

-- -----------------------------------------------------------------------------
-- 8. Row-Level Security (Tenant Isolation Guard)
-- -----------------------------------------------------------------------------
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE immutable_audit_logs ENABLE ROW LEVEL SECURITY;

-- Application sets `SET LOCAL app.current_tenant_id = '<uuid>'` per transaction
CREATE POLICY tenant_isolation_exams ON exams
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

CREATE POLICY tenant_isolation_policies ON exam_policies
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

CREATE POLICY tenant_isolation_questions ON questions
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

CREATE POLICY tenant_isolation_options ON question_options
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

CREATE POLICY tenant_isolation_attempts ON exam_attempts
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

CREATE POLICY tenant_isolation_responses ON candidate_responses
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);

CREATE POLICY tenant_isolation_audit ON immutable_audit_logs
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);
