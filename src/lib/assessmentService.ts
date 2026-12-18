import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import { demoStore } from './demoStore';
import {
  BLUEPRINT_LIMITS,
  type Attempt,
  type AttemptStatus,
  type Exam,
  type ExamStatus,
  type ProctoringEvent,
  type ProctoringEventType,
  type Question,
  type QuestionResponse,
  type SectionScore,
  type UserProfile,
} from '../types/assessment';

export function sanitizeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function sanitizeAccessCode(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, BLUEPRINT_LIMITS.ACCESS_CODE_MAX);
  return cleaned.length >= BLUEPRINT_LIMITS.ACCESS_CODE_MIN ? cleaned : `EXM_${cleaned.padEnd(4, '0')}`;
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      return existing;
    }
    const isBootstrappedAdmin =
      user.email?.toLowerCase() === 'tamilnesan24@gmail.com' && user.emailVerified;
    const profile: UserProfile = {
      uid: user.uid,
      displayName: (user.displayName || user.email?.split('@')[0] || 'User').slice(0, 120),
      email: (user.email || 'user@versatileants.org').slice(0, 200),
      role: isBootstrappedAdmin ? 'admin' : 'candidate',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedSampleAssessmentsIfNeeded(user: User): Promise<void> {
  const examsPath = 'exams';
  try {
    const existingQ = query(collection(db, 'exams'), where('createdBy', '==', user.uid));
    const snap = await getDocs(existingQ);
    if (!snap.empty) return;

    const batch = writeBatch(db);

    const exam1Id = sanitizeId('exm');
    const exam1Ref = doc(db, 'exams', exam1Id);
    const exam1Sections = [
      { id: 'sec_quant', title: 'Quantitative Aptitude', description: 'Numerical reasoning, ratios, and probability' },
      { id: 'sec_logic', title: 'Logical Reasoning', description: 'Deductive logic, patterns, and analytical puzzles' },
      { id: 'sec_tech', title: 'Computing & Security', description: 'Computer science fundamentals and systems' },
    ];

    batch.set(exam1Ref, {
      title: 'National Technical Aptitude & Reasoning Test (NTART-2026)',
      description:
        'Standardized multi-section aptitude and technical screening assessment with negative marking and strict browser lockdown.',
      accessCode: 'NTART2026',
      createdBy: user.uid,
      status: 'published',
      durationMinutes: 45,
      passingPercent: 50,
      sections: exam1Sections,
      securityConfig: {
        requireFullscreen: true,
        requireWebcam: true,
        maxViolations: 3,
        allowReview: true,
      },
      questionCount: 9,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const exam1Questions: Omit<Question, 'id' | 'createdAt' | 'updatedAt'>[] = [
      {
        examId: exam1Id,
        examCreatedBy: user.uid,
        examStatus: 'published',
        sectionId: 'sec_quant',
        type: 'mcq',
        prompt:
          'A server cluster processes 240 assessment requests in 15 minutes using 4 worker nodes. Assuming linear scaling, how many minutes will 6 worker nodes take to process 360 requests?',
        options: [
          { id: 'a', text: '12 minutes' },
          { id: 'b', text: '15 minutes' },
          { id: 'c', text: '18 minutes' },
          { id: 'd', text: '20 minutes' },
        ],
        correctOptionIds: ['b'],
        marks: 4,
        negativeMarks: 1,
        difficulty: 'medium',
        orderIndex: 0,
      },
      {
        examId: exam1Id,
        examCreatedBy: user.uid,
        examStatus: 'published',
        sectionId: 'sec_quant',
        type: 'mcq',
        prompt:
          'In an examination center, 65% of candidates passed Quantitative Aptitude, 55% passed Logical Reasoning, and 20% failed both sections. What percentage of candidates passed both sections?',
        options: [
          { id: 'a', text: '30%' },
          { id: 'b', text: '35%' },
          { id: 'c', text: '40%' },
          { id: 'd', text: '45%' },
        ],
        correctOptionIds: ['c'],
        marks: 4,
        negativeMarks: 1,
        difficulty: 'medium',
        orderIndex: 1,
      },
      {
        examId: exam1Id,
        examCreatedBy: user.uid,
        examStatus: 'published',
        sectionId: 'sec_quant',
        type: 'msq',
        prompt:
          'Select ALL prime numbers that satisfy the inequality 10 < x < 25 and leave a remainder of 1 when divided by 4.',
        options: [
          { id: 'a', text: '13' },
          { id: 'b', text: '17' },
          { id: 'c', text: '19' },
          { id: 'd', text: '23' },
        ],
        correctOptionIds: ['a', 'b'],
        marks: 4,
        negativeMarks: 0,
        difficulty: 'hard',
        orderIndex: 2,
      },
      {
        examId: exam1Id,
        examCreatedBy: user.uid,
        examStatus: 'published',
        sectionId: 'sec_logic',
        type: 'mcq',
        prompt:
          'All proctored sessions are encrypted. Some encrypted sessions run inside Safe Exam Browser. Based strictly on these two statements, which conclusion must be true?',
        options: [
          { id: 'a', text: 'All proctored sessions run inside Safe Exam Browser' },
          { id: 'b', text: 'Some Safe Exam Browser sessions are proctored' },
          { id: 'c', text: 'No unencrypted session is a proctored session' },
          { id: 'd', text: 'All encrypted sessions are proctored sessions' },
        ],
        correctOptionIds: ['c'],
        marks: 4,
        negativeMarks: 1,
        difficulty: 'medium',
        orderIndex: 3,
      },
      {
        examId: exam1Id,
        examCreatedBy: user.uid,
        examStatus: 'published',
        sectionId: 'sec_logic',
        type: 'mcq',
        prompt:
          'Identify the next term in the deterministic sequence: 3, 7, 15, 31, 63, ...',
        options: [
          { id: 'a', text: '95' },
          { id: 'b', text: '119' },
          { id: 'c', text: '127' },
          { id: 'd', text: '131' },
        ],
        correctOptionIds: ['c'],
        marks: 4,
        negativeMarks: 1,
        difficulty: 'easy',
        orderIndex: 4,
      },
      {
        examId: exam1Id,
        examCreatedBy: user.uid,
        examStatus: 'published',
        sectionId: 'sec_logic',
        type: 'msq',
        prompt:
          'Five candidates (P, Q, R, S, T) sit in a row facing north. R sits immediately to the left of Q. P sits at one extreme end. S is not adjacent to P. If T sits between P and R, which of the following statements MUST be true?',
        options: [
          { id: 'a', text: 'P sits at the leftmost end' },
          { id: 'b', text: 'Q sits adjacent to S' },
          { id: 'c', text: 'T sits at the center position' },
          { id: 'd', text: 'S sits at the rightmost end' },
        ],
        correctOptionIds: ['a', 'b', 'd'],
        marks: 4,
        negativeMarks: 0,
        difficulty: 'hard',
        orderIndex: 5,
      },
      {
        examId: exam1Id,
        examCreatedBy: user.uid,
        examStatus: 'published',
        sectionId: 'sec_tech',
        type: 'mcq',
        prompt:
          'Which browser API is standard for detecting when a candidate switches to another browser tab or minimizes the exam window?',
        options: [
          { id: 'a', text: 'IntersectionObserver API' },
          { id: 'b', text: 'Page Visibility API (visibilitychange)' },
          { id: 'c', text: 'WebRTC DataChannel API' },
          { id: 'd', text: 'MutationObserver API' },
        ],
        correctOptionIds: ['b'],
        marks: 4,
        negativeMarks: 1,
        difficulty: 'easy',
        orderIndex: 6,
      },
      {
        examId: exam1Id,
        examCreatedBy: user.uid,
        examStatus: 'published',
        sectionId: 'sec_tech',
        type: 'msq',
        prompt:
          'Which of the following controls are essential when designing tamper-resistant online exam delivery? (Select all that apply)',
        options: [
          { id: 'a', text: 'Server-validated timestamps for submission deadlines' },
          { id: 'b', text: 'Immutable audit logging for tab-switch and fullscreen exit events' },
          { id: 'c', text: 'Storing grading rubrics solely in editable URL query parameters' },
          { id: 'd', text: 'Terminal state locking once an attempt is submitted' },
        ],
        correctOptionIds: ['a', 'b', 'd'],
        marks: 4,
        negativeMarks: 0,
        difficulty: 'medium',
        orderIndex: 7,
      },
      {
        examId: exam1Id,
        examCreatedBy: user.uid,
        examStatus: 'published',
        sectionId: 'sec_tech',
        type: 'mcq',
        prompt:
          'In relational and document databases, what is the worst-case time complexity of searching for a single record by a B-tree indexed primary key across N records?',
        options: [
          { id: 'a', text: 'O(1)' },
          { id: 'b', text: 'O(log N)' },
          { id: 'c', text: 'O(N)' },
          { id: 'd', text: 'O(N log N)' },
        ],
        correctOptionIds: ['b'],
        marks: 4,
        negativeMarks: 1,
        difficulty: 'easy',
        orderIndex: 8,
      },
    ];

    for (const q of exam1Questions) {
      const qId = sanitizeId('q');
      batch.set(doc(db, 'exams', exam1Id, 'questions', qId), {
        ...q,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const exam2Id = sanitizeId('exm');
    batch.set(doc(db, 'exams', exam2Id), {
      title: 'Enterprise Assessment Center Readiness & Compliance Check',
      description:
        'Short diagnostic evaluation for certification proctors and enterprise candidates verifying hardware, security awareness, and analytical accuracy.',
      accessCode: 'CERT2026',
      createdBy: user.uid,
      status: 'published',
      durationMinutes: 20,
      passingPercent: 60,
      sections: [
        { id: 'sec_ops', title: 'Exam Operations & Security', description: 'Proctoring protocols and lockdown compliance' },
        { id: 'sec_data', title: 'Data Interpretation', description: 'Accuracy and scoring verification' },
      ],
      securityConfig: {
        requireFullscreen: true,
        requireWebcam: false,
        maxViolations: 3,
        allowReview: true,
      },
      questionCount: 4,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const exam2Questions: Omit<Question, 'id' | 'createdAt' | 'updatedAt'>[] = [
      {
        examId: exam2Id,
        examCreatedBy: user.uid,
        examStatus: 'published',
        sectionId: 'sec_ops',
        type: 'mcq',
        prompt:
          'What is the primary purpose of exporting a .seb configuration file alongside an online assessment portal?',
        options: [
          { id: 'a', text: 'To launch the assessment inside Safe Exam Browser with locked OS shortcuts' },
          { id: 'b', text: 'To compress webcam frames into MP4 streams' },
          { id: 'c', text: 'To bypass candidate authentication checks' },
          { id: 'd', text: 'To export candidate scorecards to spreadsheets' },
        ],
        correctOptionIds: ['a'],
        marks: 5,
        negativeMarks: 1,
        difficulty: 'easy',
        orderIndex: 0,
      },
      {
        examId: exam2Id,
        examCreatedBy: user.uid,
        examStatus: 'published',
        sectionId: 'sec_ops',
        type: 'msq',
        prompt:
          'Which candidate actions should trigger a lockdown warning during a strict web-proctored session? (Select all that apply)',
        options: [
          { id: 'a', text: 'Exiting mandatory fullscreen mode' },
          { id: 'b', text: 'Switching to another application window or browser tab' },
          { id: 'c', text: 'Clicking "Mark for Review & Next" inside the exam runner' },
          { id: 'd', text: 'Attempting to copy question text to the system clipboard' },
        ],
        correctOptionIds: ['a', 'b', 'd'],
        marks: 5,
        negativeMarks: 0,
        difficulty: 'easy',
        orderIndex: 1,
      },
      {
        examId: exam2Id,
        examCreatedBy: user.uid,
        examStatus: 'published',
        sectionId: 'sec_data',
        type: 'mcq',
        prompt:
          'A candidate answers 18 questions correctly (+4 marks each) and 4 questions incorrectly (-1 mark each) out of 25 questions. What is the candidate’s final net score?',
        options: [
          { id: 'a', text: '64' },
          { id: 'b', text: '68' },
          { id: 'c', text: '72' },
          { id: 'd', text: '76' },
        ],
        correctOptionIds: ['b'],
        marks: 5,
        negativeMarks: 1,
        difficulty: 'medium',
        orderIndex: 2,
      },
      {
        examId: exam2Id,
        examCreatedBy: user.uid,
        examStatus: 'published',
        sectionId: 'sec_data',
        type: 'mcq',
        prompt:
          'If an exam has a passing threshold of 60% and a maximum score of 120, what is the minimum score required to pass?',
        options: [
          { id: 'a', text: '60' },
          { id: 'b', text: '68' },
          { id: 'c', text: '72' },
          { id: 'd', text: '75' },
        ],
        correctOptionIds: ['c'],
        marks: 5,
        negativeMarks: 0,
        difficulty: 'easy',
        orderIndex: 3,
      },
    ];

    for (const q of exam2Questions) {
      const qId = sanitizeId('q');
      batch.set(doc(db, 'exams', exam2Id, 'questions', qId), {
        ...q,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, examsPath);
  }
}

export async function fetchExamQuestions(examId: string): Promise<Question[]> {
  if (demoStore.active) {
    return [...(demoStore.questionsByExam[examId] ?? [])];
  }
  const path = `exams/${examId}/questions`;
  try {
    const q = query(collection(db, 'exams', examId, 'questions'), orderBy('orderIndex', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Question, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createExam(
  user: User | null,
  payload: Omit<Exam, 'id' | 'createdBy' | 'questionCount' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = sanitizeId('exm');
  if (demoStore.active) {
    const newExam: Exam = {
      id,
      title: payload.title.trim().slice(0, BLUEPRINT_LIMITS.EXAM_TITLE_MAX),
      description: payload.description.trim().slice(0, BLUEPRINT_LIMITS.EXAM_DESC_MAX),
      accessCode: sanitizeAccessCode(payload.accessCode),
      createdBy: 'demo_admin_versatile_ants',
      status: payload.status,
      durationMinutes: Math.min(360, Math.max(1, Number(payload.durationMinutes) || 30)),
      passingPercent: Math.min(100, Math.max(0, Number(payload.passingPercent) || 50)),
      sections: payload.sections.slice(0, BLUEPRINT_LIMITS.MAX_SECTIONS),
      securityConfig: {
        deliveryMode: payload.securityConfig.deliveryMode ?? 'CORPORATE_PROCTORED',
        requireSeb: Boolean(payload.securityConfig.requireSeb),
        sebConfigKeyHash: (payload.securityConfig.sebConfigKeyHash ?? '').slice(0, 128),
        requireFullscreen: Boolean(payload.securityConfig.requireFullscreen),
        requireWebcam: Boolean(payload.securityConfig.requireWebcam),
        maxViolations: Math.min(20, Math.max(1, Number(payload.securityConfig.maxViolations) || 3)),
        allowReview: Boolean(payload.securityConfig.allowReview),
        randomizeQuestions: payload.securityConfig.randomizeQuestions ?? true,
        enableCalculator: payload.securityConfig.enableCalculator ?? true,
        enableScratchpad: payload.securityConfig.enableScratchpad ?? true,
      },
      questionCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    demoStore.exams = [newExam, ...demoStore.exams];
    demoStore.questionsByExam[id] = [];
    demoStore.notify();
    return id;
  }

  if (!user) throw new Error('Authentication required to create exams.');
  const path = `exams/${id}`;
  try {
    await setDoc(doc(db, 'exams', id), {
      title: payload.title.trim().slice(0, BLUEPRINT_LIMITS.EXAM_TITLE_MAX),
      description: payload.description.trim().slice(0, BLUEPRINT_LIMITS.EXAM_DESC_MAX),
      accessCode: sanitizeAccessCode(payload.accessCode),
      createdBy: user.uid,
      status: payload.status,
      durationMinutes: Math.min(360, Math.max(1, Number(payload.durationMinutes) || 30)),
      passingPercent: Math.min(100, Math.max(0, Number(payload.passingPercent) || 50)),
      sections: payload.sections.slice(0, BLUEPRINT_LIMITS.MAX_SECTIONS),
      securityConfig: {
        deliveryMode: payload.securityConfig.deliveryMode ?? 'CORPORATE_PROCTORED',
        requireSeb: Boolean(payload.securityConfig.requireSeb),
        sebConfigKeyHash: (payload.securityConfig.sebConfigKeyHash ?? '').slice(0, 128),
        requireFullscreen: Boolean(payload.securityConfig.requireFullscreen),
        requireWebcam: Boolean(payload.securityConfig.requireWebcam),
        maxViolations: Math.min(20, Math.max(1, Number(payload.securityConfig.maxViolations) || 3)),
        allowReview: Boolean(payload.securityConfig.allowReview),
        randomizeQuestions: payload.securityConfig.randomizeQuestions ?? true,
        enableCalculator: payload.securityConfig.enableCalculator ?? true,
        enableScratchpad: payload.securityConfig.enableScratchpad ?? true,
      },
      questionCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExam(
  exam: Exam,
  updates: Partial<Omit<Exam, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  if (demoStore.active) {
    const nextStatus: ExamStatus = updates.status ?? exam.status;
    demoStore.exams = demoStore.exams.map((ex) =>
      ex.id === exam.id
        ? {
            ...ex,
            title: (updates.title ?? ex.title).trim().slice(0, BLUEPRINT_LIMITS.EXAM_TITLE_MAX),
            description: (updates.description ?? ex.description)
              .trim()
              .slice(0, BLUEPRINT_LIMITS.EXAM_DESC_MAX),
            accessCode: sanitizeAccessCode(updates.accessCode ?? ex.accessCode),
            status: nextStatus,
            durationMinutes: Math.min(
              360,
              Math.max(1, Number(updates.durationMinutes ?? ex.durationMinutes))
            ),
            passingPercent: Math.min(
              100,
              Math.max(0, Number(updates.passingPercent ?? ex.passingPercent))
            ),
            sections: (updates.sections ?? ex.sections).slice(0, BLUEPRINT_LIMITS.MAX_SECTIONS),
            securityConfig: updates.securityConfig ?? ex.securityConfig,
            questionCount: updates.questionCount ?? ex.questionCount,
            updatedAt: new Date(),
          }
        : ex
    );
    if (demoStore.questionsByExam[exam.id]) {
      demoStore.questionsByExam[exam.id] = demoStore.questionsByExam[exam.id].map((q) => ({
        ...q,
        examStatus: nextStatus,
      }));
    }
    demoStore.notify();
    return;
  }

  const path = `exams/${exam.id}`;
  try {
    const nextStatus: ExamStatus = updates.status ?? exam.status;
    const statusChanged = nextStatus !== exam.status;

    const batch = writeBatch(db);
    batch.update(doc(db, 'exams', exam.id), {
      title: (updates.title ?? exam.title).trim().slice(0, BLUEPRINT_LIMITS.EXAM_TITLE_MAX),
      description: (updates.description ?? exam.description).trim().slice(0, BLUEPRINT_LIMITS.EXAM_DESC_MAX),
      accessCode: sanitizeAccessCode(updates.accessCode ?? exam.accessCode),
      status: nextStatus,
      durationMinutes: Math.min(360, Math.max(1, Number(updates.durationMinutes ?? exam.durationMinutes))),
      passingPercent: Math.min(100, Math.max(0, Number(updates.passingPercent ?? exam.passingPercent))),
      sections: (updates.sections ?? exam.sections).slice(0, BLUEPRINT_LIMITS.MAX_SECTIONS),
      securityConfig: updates.securityConfig ?? exam.securityConfig,
      questionCount: updates.questionCount ?? exam.questionCount,
      updatedAt: serverTimestamp(),
    });

    if (statusChanged) {
      const qSnap = await getDocs(collection(db, 'exams', exam.id, 'questions'));
      qSnap.docs.forEach((qDoc) => {
        batch.update(qDoc.ref, {
          examStatus: nextStatus,
          updatedAt: serverTimestamp(),
        });
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExam(examId: string): Promise<void> {
  if (demoStore.active) {
    demoStore.exams = demoStore.exams.filter((e) => e.id !== examId);
    delete demoStore.questionsByExam[examId];
    demoStore.notify();
    return;
  }
  const path = `exams/${examId}`;
  try {
    const qSnap = await getDocs(collection(db, 'exams', examId, 'questions'));
    const batch = writeBatch(db);
    qSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'exams', examId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createQuestion(
  exam: Exam,
  payload: Omit<Question, 'id' | 'examId' | 'examCreatedBy' | 'examStatus' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const qId = sanitizeId('q');
  if (demoStore.active) {
    const list = demoStore.questionsByExam[exam.id] ?? [];
    const created: Question = {
      id: qId,
      examId: exam.id,
      examCreatedBy: exam.createdBy,
      examStatus: exam.status,
      sectionId: payload.sectionId,
      type: payload.type,
      prompt: payload.prompt.trim().slice(0, BLUEPRINT_LIMITS.PROMPT_MAX),
      options: payload.options.slice(0, 8),
      correctOptionIds: payload.correctOptionIds.slice(0, 8),
      marks: Math.min(100, Math.max(0.5, Number(payload.marks) || 1)),
      negativeMarks: Math.min(100, Math.max(0, Number(payload.negativeMarks) || 0)),
      difficulty: payload.difficulty,
      orderIndex: payload.orderIndex,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    demoStore.questionsByExam[exam.id] = [...list, created];
    demoStore.exams = demoStore.exams.map((ex) =>
      ex.id === exam.id ? { ...ex, questionCount: ex.questionCount + 1 } : ex
    );
    demoStore.notify();
    return qId;
  }

  const path = `exams/${exam.id}/questions/${qId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'exams', exam.id, 'questions', qId), {
      examId: exam.id,
      examCreatedBy: exam.createdBy,
      examStatus: exam.status,
      sectionId: payload.sectionId,
      type: payload.type,
      prompt: payload.prompt.trim().slice(0, BLUEPRINT_LIMITS.PROMPT_MAX),
      options: payload.options.slice(0, 8),
      correctOptionIds: payload.correctOptionIds.slice(0, 8),
      marks: Math.min(100, Math.max(0.5, Number(payload.marks) || 1)),
      negativeMarks: Math.min(100, Math.max(0, Number(payload.negativeMarks) || 0)),
      difficulty: payload.difficulty,
      orderIndex: payload.orderIndex,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'exams', exam.id), {
      questionCount: exam.questionCount + 1,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return qId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function bulkCreateQuestions(
  exam: Exam,
  items: Omit<Question, 'id' | 'examId' | 'examCreatedBy' | 'examStatus' | 'createdAt' | 'updatedAt'>[]
): Promise<number> {
  if (demoStore.active) {
    const list = demoStore.questionsByExam[exam.id] ?? [];
    const createdItems: Question[] = items.map((payload, idx) => ({
      id: sanitizeId('q'),
      examId: exam.id,
      examCreatedBy: exam.createdBy,
      examStatus: exam.status,
      sectionId: payload.sectionId,
      type: payload.type,
      prompt: payload.prompt.trim().slice(0, BLUEPRINT_LIMITS.PROMPT_MAX),
      options: payload.options.slice(0, 8),
      correctOptionIds: payload.correctOptionIds.slice(0, 8),
      marks: Math.min(100, Math.max(0.5, Number(payload.marks) || 1)),
      negativeMarks: Math.min(100, Math.max(0, Number(payload.negativeMarks) || 0)),
      difficulty: payload.difficulty,
      orderIndex: exam.questionCount + idx,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    demoStore.questionsByExam[exam.id] = [...list, ...createdItems];
    demoStore.exams = demoStore.exams.map((ex) =>
      ex.id === exam.id ? { ...ex, questionCount: ex.questionCount + items.length } : ex
    );
    demoStore.notify();
    return items.length;
  }

  const path = `exams/${exam.id}/questions`;
  try {
    const batch = writeBatch(db);
    items.forEach((payload, idx) => {
      const qId = sanitizeId('q');
      batch.set(doc(db, 'exams', exam.id, 'questions', qId), {
        examId: exam.id,
        examCreatedBy: exam.createdBy,
        examStatus: exam.status,
        sectionId: payload.sectionId,
        type: payload.type,
        prompt: payload.prompt.trim().slice(0, BLUEPRINT_LIMITS.PROMPT_MAX),
        options: payload.options.slice(0, 8),
        correctOptionIds: payload.correctOptionIds.slice(0, 8),
        marks: Math.min(100, Math.max(0.5, Number(payload.marks) || 1)),
        negativeMarks: Math.min(100, Math.max(0, Number(payload.negativeMarks) || 0)),
        difficulty: payload.difficulty,
        orderIndex: exam.questionCount + idx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    batch.update(doc(db, 'exams', exam.id), {
      questionCount: exam.questionCount + items.length,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return items.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteQuestion(exam: Exam, questionId: string): Promise<void> {
  if (demoStore.active) {
    const list = demoStore.questionsByExam[exam.id] ?? [];
    demoStore.questionsByExam[exam.id] = list.filter((q) => q.id !== questionId);
    demoStore.exams = demoStore.exams.map((ex) =>
      ex.id === exam.id ? { ...ex, questionCount: Math.max(0, ex.questionCount - 1) } : ex
    );
    demoStore.notify();
    return;
  }
  const path = `exams/${exam.id}/questions/${questionId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'exams', exam.id, 'questions', questionId));
    batch.update(doc(db, 'exams', exam.id), {
      questionCount: Math.max(0, exam.questionCount - 1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createAttempt(
  user: User | null,
  exam: Exam,
  candidateRollNo: string,
  referencePhotoDataUrl: string
): Promise<Attempt> {
  const id = sanitizeId('att');
  if (demoStore.active) {
    const created: Attempt = {
      id,
      examId: exam.id,
      examTitle: exam.title.slice(0, BLUEPRINT_LIMITS.EXAM_TITLE_MAX),
      examCreatedBy: exam.createdBy,
      candidateUid: 'demo_candidate',
      candidateName: 'Demo Candidate',
      candidateEmail: 'demo.candidate@versatileants.org',
      candidateRollNo: candidateRollNo.trim().slice(0, 64) || 'VA-DEMO-001',
      status: 'in_progress',
      durationMinutes: exam.durationMinutes,
      responses: {},
      violationCount: 0,
      score: 0,
      maxScore: 0,
      passed: false,
      sectionScores: [],
      referencePhotoDataUrl: referencePhotoDataUrl.slice(0, BLUEPRINT_LIMITS.PHOTO_URL_MAX),
      startedAt: new Date(),
      updatedAt: new Date(),
    };
    demoStore.attempts = [created, ...demoStore.attempts];
    demoStore.eventsByAttempt[id] = [];
    demoStore.notify();
    return created;
  }

  if (!user) throw new Error('Authentication required to start an exam.');
  const path = `attempts/${id}`;
  const docData = {
    examId: exam.id,
    examTitle: exam.title.slice(0, BLUEPRINT_LIMITS.EXAM_TITLE_MAX),
    examCreatedBy: exam.createdBy,
    candidateUid: user.uid,
    candidateName: (user.displayName || user.email?.split('@')[0] || 'Candidate').slice(0, 120),
    candidateEmail: (user.email || 'candidate@versatileants.org').slice(0, 200),
    candidateRollNo: candidateRollNo.trim().slice(0, 64) || 'CAND-001',
    status: 'in_progress' as AttemptStatus,
    durationMinutes: exam.durationMinutes,
    responses: {},
    violationCount: 0,
    score: 0,
    maxScore: 0,
    passed: false,
    sectionScores: [],
    referencePhotoDataUrl: referencePhotoDataUrl.slice(0, BLUEPRINT_LIMITS.PHOTO_URL_MAX),
    startedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'attempts', id), docData);
    return {
      id,
      ...docData,
      startedAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveAttemptProgress(
  attemptId: string,
  responses: Record<string, QuestionResponse>,
  violationCount: number
): Promise<void> {
  if (demoStore.active) {
    demoStore.attempts = demoStore.attempts.map((a) =>
      a.id === attemptId ? { ...a, responses, violationCount, updatedAt: new Date() } : a
    );
    demoStore.notify();
    return;
  }
  const path = `attempts/${attemptId}`;
  try {
    await updateDoc(doc(db, 'attempts', attemptId), {
      responses,
      violationCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function gradeAttempt(
  exam: Exam,
  questions: Question[],
  responses: Record<string, QuestionResponse>
): {
  score: number;
  maxScore: number;
  passed: boolean;
  sectionScores: SectionScore[];
} {
  const sectionMap = new Map<string, SectionScore>();
  for (const sec of exam.sections) {
    sectionMap.set(sec.id, {
      sectionId: sec.id,
      sectionTitle: sec.title,
      score: 0,
      maxScore: 0,
      correctCount: 0,
      incorrectCount: 0,
      unansweredCount: 0,
    });
  }

  let totalScore = 0;
  let maxScore = 0;

  for (const q of questions) {
    const secEntry =
      sectionMap.get(q.sectionId) ??
      (() => {
        const created: SectionScore = {
          sectionId: q.sectionId,
          sectionTitle: q.sectionId,
          score: 0,
          maxScore: 0,
          correctCount: 0,
          incorrectCount: 0,
          unansweredCount: 0,
        };
        sectionMap.set(q.sectionId, created);
        return created;
      })();

    secEntry.maxScore += q.marks;
    maxScore += q.marks;

    const resp = responses[q.id];
    const selected = resp?.selectedOptionIds ?? [];

    if (selected.length === 0) {
      secEntry.unansweredCount += 1;
      continue;
    }

    const sortedSelected = [...selected].sort();
    const sortedCorrect = [...q.correctOptionIds].sort();
    const isExactMatch =
      sortedSelected.length === sortedCorrect.length &&
      sortedSelected.every((val, i) => val === sortedCorrect[i]);

    if (isExactMatch) {
      secEntry.correctCount += 1;
      secEntry.score += q.marks;
      totalScore += q.marks;
    } else {
      secEntry.incorrectCount += 1;
      secEntry.score -= q.negativeMarks;
      totalScore -= q.negativeMarks;
    }
  }

  const pct = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
  const passed = pct >= exam.passingPercent;

  return {
    score: Number(totalScore.toFixed(2)),
    maxScore: Number(maxScore.toFixed(2)),
    passed,
    sectionScores: Array.from(sectionMap.values()),
  };
}

export async function finalizeAttempt(
  attempt: Attempt,
  exam: Exam,
  questions: Question[],
  responses: Record<string, QuestionResponse>,
  violationCount: number,
  status: 'submitted' | 'auto_submitted'
): Promise<Attempt> {
  const graded = gradeAttempt(exam, questions, responses);
  if (demoStore.active) {
    const finalized: Attempt = {
      ...attempt,
      responses,
      violationCount,
      status,
      score: graded.score,
      maxScore: graded.maxScore,
      passed: graded.passed,
      sectionScores: graded.sectionScores,
      submittedAt: new Date(),
      updatedAt: new Date(),
    };
    demoStore.attempts = demoStore.attempts.map((a) => (a.id === attempt.id ? finalized : a));
    demoStore.notify();
    return finalized;
  }

  const path = `attempts/${attempt.id}`;
  try {
    await updateDoc(doc(db, 'attempts', attempt.id), {
      responses,
      violationCount,
      status,
      score: graded.score,
      maxScore: graded.maxScore,
      passed: graded.passed,
      sectionScores: graded.sectionScores,
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...attempt,
      responses,
      violationCount,
      status,
      score: graded.score,
      maxScore: graded.maxScore,
      passed: graded.passed,
      sectionScores: graded.sectionScores,
      submittedAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logProctoringEvent(
  attempt: Attempt,
  type: ProctoringEventType,
  detail: string,
  snapshotDataUrl: string
): Promise<void> {
  const eventId = sanitizeId('evt');
  if (demoStore.active) {
    const ev: ProctoringEvent = {
      id: eventId,
      attemptId: attempt.id,
      examId: attempt.examId,
      examCreatedBy: attempt.examCreatedBy,
      candidateUid: attempt.candidateUid,
      type,
      detail: detail.slice(0, BLUEPRINT_LIMITS.DETAIL_MAX),
      snapshotDataUrl: snapshotDataUrl.slice(0, BLUEPRINT_LIMITS.PHOTO_URL_MAX),
      timestamp: new Date(),
    };
    const existingList = demoStore.eventsByAttempt[attempt.id] ?? [];
    demoStore.eventsByAttempt[attempt.id] = [...existingList, ev];
    demoStore.notify();
    return;
  }

  const path = `attempts/${attempt.id}/events/${eventId}`;
  try {
    await setDoc(doc(db, 'attempts', attempt.id, 'events', eventId), {
      attemptId: attempt.id,
      examId: attempt.examId,
      examCreatedBy: attempt.examCreatedBy,
      candidateUid: attempt.candidateUid,
      type,
      detail: detail.slice(0, BLUEPRINT_LIMITS.DETAIL_MAX),
      snapshotDataUrl: snapshotDataUrl.slice(0, BLUEPRINT_LIMITS.PHOTO_URL_MAX),
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeAttemptEvents(
  attemptId: string,
  onEvents: (events: ProctoringEvent[]) => void,
  onLoaded: () => void
): () => void {
  if (demoStore.active) {
    onEvents([...(demoStore.eventsByAttempt[attemptId] ?? [])]);
    onLoaded();
    return demoStore.subscribe(() => {
      onEvents([...(demoStore.eventsByAttempt[attemptId] ?? [])]);
    });
  }

  const path = `attempts/${attemptId}/events`;
  const q = query(collection(db, 'attempts', attemptId, 'events'), orderBy('timestamp', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      onEvents(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProctoringEvent, 'id'>) })));
      onLoaded();
    },
    (err) => {
      onLoaded();
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function createSampleLiveAttempt(user: User, exam: Exam): Promise<void> {
  const questions = await fetchExamQuestions(exam.id);
  if (questions.length === 0) return;
  const attempt = await createAttempt(user, exam, `DEMO-${exam.accessCode.slice(0, 5)}`, '');
  const responses: Record<string, QuestionResponse> = {};
  questions.forEach((q, idx) => {
    responses[q.id] = {
      selectedOptionIds: idx % 4 === 3 ? [q.options[0].id] : q.correctOptionIds,
      state: 'answered',
    };
  });
  await logProctoringEvent(
    attempt,
    'tab_switch',
    'Sample demo proctoring incident: candidate switched tab momentarily.',
    ''
  );
  await finalizeAttempt(attempt, exam, questions, responses, 1, 'submitted');
}
