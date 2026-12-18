# Security Specification — VeritasAssess

## 1. Data Invariants

1. **Identity & Role Integrity**: Users cannot self-assign `role: 'admin'` in `/users/{uid}` or write to `/admins/{uid}`. Only the bootstrapped verified admin (`tamilnesan24@gmail.com` with `email_verified == true`) or existing `/admins/{uid}` holders possess global admin authority.
2. **PII Isolation**: `/users/{uid}` documents contain `email` and are readable only by the document owner (`request.auth.uid == uid`) or `isAdmin()`.
3. **Exam Ownership & Master Gate**: Questions under `/exams/{examId}/questions/{questionId}` can only be created, updated, or deleted by the parent exam's verified `createdBy` owner or `isAdmin()`. Unverified or arbitrary users cannot modify exam questions.
4. **Published Exam Read Boundary**: Candidates can only read or list exams whose `status == 'published'` (or exams they themselves created), and can only read questions belonging to a published exam (or exams they created).
5. **Attempt Ownership & Terminal State Locking**: Candidates can only create `/attempts/{attemptId}` for a `published` exam with `candidateUid == request.auth.uid`, `status == 'in_progress'`, and `violationCount == 0`. Once `status` becomes `'submitted'` or `'auto_submitted'`, candidates can no longer mutate the attempt.
6. **Immutable Proctoring Audit Trail**: Candidates can only append `ProctoringEvent` documents under their own `in_progress` attempt with server `request.time`; they cannot update or delete logged proctoring incidents.
7. **Temporal & ID Integrity**: All document IDs match `^[a-zA-Z0-9_\-]+$` ($\le 128$ chars), all strings enforce explicit `.size()` bounds, all arrays enforce `.size()` bounds, and all server timestamps validate against `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Self-Admin Escalation**: `setDoc('/users/attacker', { ..., role: 'admin' })` -> Rejected because non-admin self-create enforces `role == 'candidate'`.
2. **Admin Table Forgery**: `setDoc('/admins/attacker', { uid: 'attacker', ... })` -> Rejected because `/admins` writes require `isAdmin()`.
3. **Email Spoofing**: Request with `email: 'tamilnesan24@gmail.com'` and `email_verified: false` -> Rejected because `isAdmin()` and writes enforce `request.auth.token.email_verified == true`.
4. **PII Blanket Read**: Non-owner authenticated user attempting `get('/users/victimUid')` or `list('/users')` -> Rejected by owner/admin-only read rule.
5. **Exam Ownership Spoofing**: Creating `/exams/e1` with `createdBy: 'otherUid'` -> Rejected by `incoming().createdBy == request.auth.uid`.
6. **Shadow Ghost Field Injection**: Creating/updating an exam or attempt with extra field `isVerified: true` -> Rejected by strict `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
7. **Orphaned Question Write**: Creating `/exams/nonexistent/questions/q1` -> Rejected by Master Gate `exists(/exams/nonexistent)` check.
8. **Draft Exam Hijack**: Candidate reading or creating an attempt for a `draft` exam -> Rejected because exam status must equal `'published'`.
9. **Post-Submission Score Tampering**: Candidate updating `/attempts/a1` after `status == 'submitted'` to alter `score` or `passed` -> Rejected by terminal state lock (`existing().status == 'in_progress'`).
10. **Violation Deletion**: Candidate calling `deleteDoc('/attempts/a1/events/ev1')` to erase proctoring evidence -> Rejected because event updates/deletes are restricted to `isAdmin()`.
11. **Backdated Timestamp Spoofing**: Creating an attempt or event with `startedAt` or `timestamp` set to a client-chosen past date -> Rejected by `== request.time`.
12. **Resource Exhaustion / ID Poisoning**: Creating a document with a 2,000-character ID or a 2MB prompt string -> Rejected by `isValidId()` and strict `.size()` bounds.
