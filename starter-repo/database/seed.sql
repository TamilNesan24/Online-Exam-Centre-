-- =============================================================================
-- Seed Data for Versatile Ants Starter Repository (4 Delivery Modes)
-- =============================================================================

INSERT INTO tenants (id, slug, name, category) VALUES
    ('11111111-1111-1111-1111-111111111111', 'apex-jee-coaching', 'Apex National Coaching Network', 'COACHING_INSTITUTE'),
    ('22222222-2222-2222-2222-222222222222', 'finstack-corp', 'FinStack Enterprise Hiring', 'CORPORATE_EMPLOYER'),
    ('33333333-3333-3333-3333-333333333333', 'national-testing-board', 'State Public Examination Board', 'GOVT_EXAM_BOARD')
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, tenant_id, roll_number, full_name, email, role) VALUES
    ('aaaa1111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', NULL, 'Chief Controller of Exams', 'admin@ntb.gov.in', 'EXAM_ADMIN'),
    ('bbbb2222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', 'VA-2026-88412', 'Aarav Sharma', 'aarav.sharma@candidate.in', 'CANDIDATE'),
    ('cccc3333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'CORP-2026-4091', 'Diya Nair', 'diya.nair@candidate.in', 'CANDIDATE')
ON CONFLICT (id) DO NOTHING;

INSERT INTO exams (id, tenant_id, created_by, access_code, title, description, duration_minutes, passing_percent, sections_json, status) VALUES
    (
        'e1111111-1111-1111-1111-111111111111',
        '33333333-3333-3333-3333-333333333333',
        'aaaa1111-1111-1111-1111-111111111111',
        'GOVSEB2026',
        'Combined Technical Civil Services Exam (SEB Lockdown)',
        'Government examination requiring Safe Exam Browser SHA-256 verification.',
        60,
        45.00,
        '[{"id":"sec_quant","title":"Quantitative Aptitude"},{"id":"sec_tech","title":"Systems & Security"}]'::jsonb,
        'PUBLISHED'
    ),
    (
        'e2222222-2222-2222-2222-222222222222',
        '22222222-2222-2222-2222-222222222222',
        'aaaa1111-1111-1111-1111-111111111111',
        'CORPPRO26',
        'Graduate Software Engineer Assessment (Remote Proctored)',
        'Corporate technical screening with fullscreen enforcement, webcam proctoring, and coding hooks.',
        45,
        60.00,
        '[{"id":"sec_apt","title":"Aptitude & Logic"},{"id":"sec_code","title":"Data Structures & Coding"}]'::jsonb,
        'PUBLISHED'
    )
ON CONFLICT (id) DO NOTHING;

-- SHA-256 demo ConfigKeyHash: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
INSERT INTO exam_policies (
    tenant_id, exam_id, delivery_mode, require_seb, seb_config_key_hash,
    enable_webcam_proctoring, require_fullscreen, max_tab_switches,
    shuffle_questions, shuffle_options, negative_marking_ratio, enable_code_sandbox
) VALUES
    (
        '33333333-3333-3333-3333-333333333333',
        'e1111111-1111-1111-1111-111111111111',
        'GOVT_SEB_LOCKDOWN',
        TRUE,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        FALSE,
        TRUE,
        1,
        TRUE,
        TRUE,
        0.2500,
        FALSE
    ),
    (
        '22222222-2222-2222-2222-222222222222',
        'e2222222-2222-2222-2222-222222222222',
        'CORPORATE_PROCTORED',
        FALSE,
        NULL,
        TRUE,
        TRUE,
        3,
        TRUE,
        TRUE,
        0.0000,
        TRUE
    )
ON CONFLICT (exam_id) DO NOTHING;
