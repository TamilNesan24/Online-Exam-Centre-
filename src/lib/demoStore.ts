import type {
  Attempt,
  Exam,
  ProctoringEvent,
  Question,
} from '../types/assessment';

function makeSnapshotBadgeSvg(label: string, accent: string, sub: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240">
    <rect width="320" height="240" fill="#0f172a"/>
    <circle cx="160" cy="96" r="34" fill="#334155"/>
    <path d="M96 208c0-36 28-62 64-62s64 26 64 62" fill="#334155"/>
    <rect x="12" y="12" width="296" height="216" fill="none" stroke="${accent}" stroke-width="2" stroke-dasharray="6 4"/>
    <rect x="16" y="186" width="288" height="38" rx="6" fill="#020617" fill-opacity="0.85"/>
    <text x="26" y="204" fill="#f8fafc" font-family="monospace" font-size="11" font-weight="bold">${label}</text>
    <text x="26" y="218" fill="#94a3b8" font-family="monospace" font-size="10">${sub}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const DEMO_OWNER_UID = 'demo_admin_versatile_ants';

function buildInitialDemoExams(): Exam[] {
  return [
    {
      id: 'demo_exam_ntart',
      title: 'National Technical Aptitude & Reasoning Test (NTART-2026)',
      description:
        'Standardized multi-section aptitude and technical screening assessment with negative marking, 10s cloud auto-save, and strict browser lockdown.',
      accessCode: 'NTART2026',
      createdBy: DEMO_OWNER_UID,
      status: 'published',
      durationMinutes: 45,
      passingPercent: 50,
      sections: [
        { id: 'sec_quant', title: 'Quantitative Aptitude', description: 'Numerical reasoning, ratios, and probability' },
        { id: 'sec_logic', title: 'Logical Reasoning', description: 'Deductive logic, patterns, and analytical puzzles' },
        { id: 'sec_tech', title: 'Computing & Security', description: 'Computer science fundamentals and systems' },
      ],
      securityConfig: {
        deliveryMode: 'CORPORATE_PROCTORED',
        requireSeb: false,
        requireFullscreen: true,
        requireWebcam: true,
        maxViolations: 3,
        allowReview: true,
        randomizeQuestions: true,
        enableCalculator: true,
        enableScratchpad: true,
      },
      questionCount: 9,
      createdAt: new Date(Date.now() - 86400000 * 3),
      updatedAt: new Date(Date.now() - 3600000 * 4),
    },
    {
      id: 'demo_exam_ibt',
      title: 'IBT & Safe Exam Browser Certification Check',
      description:
        'Government-grade SEB exam requiring SHA-256 X-SafeExamBrowser-RequestHash verification and strict kiosk lockdown.',
      accessCode: 'IBTCERT26',
      createdBy: DEMO_OWNER_UID,
      status: 'published',
      durationMinutes: 20,
      passingPercent: 60,
      sections: [
        { id: 'sec_ops', title: 'Exam Operations & Security', description: 'Proctoring protocols and lockdown compliance' },
        { id: 'sec_data', title: 'Data Interpretation', description: 'Accuracy and scoring verification' },
      ],
      securityConfig: {
        deliveryMode: 'GOVT_SEB_LOCKDOWN',
        requireSeb: true,
        sebConfigKeyHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        requireFullscreen: true,
        requireWebcam: false,
        maxViolations: 2,
        allowReview: true,
        randomizeQuestions: true,
        enableCalculator: false,
        enableScratchpad: true,
      },
      questionCount: 4,
      createdAt: new Date(Date.now() - 86400000 * 2),
      updatedAt: new Date(Date.now() - 3600000 * 2),
    },
    {
      id: 'demo_exam_coaching',
      title: 'All-India Engineering Mock Series (AIR Rank Test)',
      description:
        'Open coaching mock assessment with negative marking, sectional scoring, and IndexedDB offline resilience.',
      accessCode: 'AIRMOCK26',
      createdBy: DEMO_OWNER_UID,
      status: 'published',
      durationMinutes: 30,
      passingPercent: 40,
      sections: [
        { id: 'sec_physics', title: 'Physics & Mechanics', description: 'Kinematics and laws of motion' },
        { id: 'sec_math', title: 'Calculus & Algebra', description: 'Functions and limits' },
      ],
      securityConfig: {
        deliveryMode: 'COACHING_OPEN',
        requireSeb: false,
        requireFullscreen: false,
        requireWebcam: false,
        maxViolations: 10,
        allowReview: true,
        randomizeQuestions: true,
        enableCalculator: true,
        enableScratchpad: true,
      },
      questionCount: 2,
      createdAt: new Date(Date.now() - 86400000 * 1.5),
      updatedAt: new Date(Date.now() - 3600000 * 1.5),
    },
    {
      id: 'demo_exam_campus',
      title: 'Offline LAN Exam Center Shift Package (Node-042)',
      description:
        'Draft PXE/LAN center exam package built for air-gapped Dockerized test centers with Redis/Postgres sync.',
      accessCode: 'CAMPUS26',
      createdBy: DEMO_OWNER_UID,
      status: 'published',
      durationMinutes: 60,
      passingPercent: 65,
      sections: [
        { id: 'sec_apt', title: 'Core Aptitude', description: 'Quantitative & verbal reasoning' },
        { id: 'sec_sys', title: 'Systems Design', description: 'Architecture & database concepts' },
      ],
      securityConfig: {
        deliveryMode: 'GOVT_PXE_LAN',
        requireSeb: false,
        requireFullscreen: true,
        requireWebcam: false,
        maxViolations: 3,
        allowReview: false,
        randomizeQuestions: true,
        enableCalculator: true,
        enableScratchpad: true,
      },
      questionCount: 3,
      createdAt: new Date(Date.now() - 86400000),
      updatedAt: new Date(Date.now() - 3600000),
    },
  ];
}

function buildInitialDemoQuestions(): Record<string, Question[]> {
  return {
    demo_exam_ntart: [
      {
        id: 'dq_1',
        examId: 'demo_exam_ntart',
        examCreatedBy: DEMO_OWNER_UID,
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
        id: 'dq_2',
        examId: 'demo_exam_ntart',
        examCreatedBy: DEMO_OWNER_UID,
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
        id: 'dq_3',
        examId: 'demo_exam_ntart',
        examCreatedBy: DEMO_OWNER_UID,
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
        id: 'dq_4',
        examId: 'demo_exam_ntart',
        examCreatedBy: DEMO_OWNER_UID,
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
        id: 'dq_5',
        examId: 'demo_exam_ntart',
        examCreatedBy: DEMO_OWNER_UID,
        examStatus: 'published',
        sectionId: 'sec_logic',
        type: 'mcq',
        prompt: 'Identify the next term in the deterministic sequence: 3, 7, 15, 31, 63, ...',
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
        id: 'dq_6',
        examId: 'demo_exam_ntart',
        examCreatedBy: DEMO_OWNER_UID,
        examStatus: 'published',
        sectionId: 'sec_logic',
        type: 'msq',
        prompt:
          'Five candidates (P, Q, R, S, T) sit in a row facing north. R sits immediately to the left of Q. P sits at one extreme end. S is not adjacent to P. If T sits between P and R, which statements MUST be true?',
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
        id: 'dq_7',
        examId: 'demo_exam_ntart',
        examCreatedBy: DEMO_OWNER_UID,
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
        id: 'dq_8',
        examId: 'demo_exam_ntart',
        examCreatedBy: DEMO_OWNER_UID,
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
        id: 'dq_9',
        examId: 'demo_exam_ntart',
        examCreatedBy: DEMO_OWNER_UID,
        examStatus: 'published',
        sectionId: 'sec_tech',
        type: 'mcq',
        prompt:
          'In databases, what is the worst-case time complexity of searching for a single record by a B-tree indexed primary key across N records?',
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
    ],
    demo_exam_ibt: [
      {
        id: 'dq_ibt_1',
        examId: 'demo_exam_ibt',
        examCreatedBy: DEMO_OWNER_UID,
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
        id: 'dq_ibt_2',
        examId: 'demo_exam_ibt',
        examCreatedBy: DEMO_OWNER_UID,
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
        id: 'dq_ibt_3',
        examId: 'demo_exam_ibt',
        examCreatedBy: DEMO_OWNER_UID,
        examStatus: 'published',
        sectionId: 'sec_data',
        type: 'mcq',
        prompt:
          'A candidate answers 18 questions correctly (+4 marks each) and 4 questions incorrectly (-1 mark each) out of 25 questions. What is the net score?',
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
        id: 'dq_ibt_4',
        examId: 'demo_exam_ibt',
        examCreatedBy: DEMO_OWNER_UID,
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
    ],
    demo_exam_coaching: [
      {
        id: 'dq_coach_1',
        examId: 'demo_exam_coaching',
        examCreatedBy: DEMO_OWNER_UID,
        examStatus: 'published',
        sectionId: 'sec_physics',
        type: 'mcq',
        prompt:
          'A projectile is launched with initial speed u at an angle of 45 degrees. Neglecting air resistance, what is the ratio of its maximum horizontal range to its maximum height?',
        options: [
          { id: 'a', text: '2 : 1' },
          { id: 'b', text: '4 : 1' },
          { id: 'c', text: '1 : 2' },
          { id: 'd', text: '8 : 1' },
        ],
        correctOptionIds: ['b'],
        marks: 4,
        negativeMarks: 1,
        difficulty: 'medium',
        orderIndex: 0,
      },
      {
        id: 'dq_coach_2',
        examId: 'demo_exam_coaching',
        examCreatedBy: DEMO_OWNER_UID,
        examStatus: 'published',
        sectionId: 'sec_math',
        type: 'msq',
        prompt:
          'Which of the following functions are continuous for all real numbers x? (Select all that apply)',
        options: [
          { id: 'a', text: 'f(x) = |x|' },
          { id: 'b', text: 'f(x) = sin(x) + x^2' },
          { id: 'c', text: 'f(x) = 1 / (x - 2)' },
          { id: 'd', text: 'f(x) = cos(2x)' },
        ],
        correctOptionIds: ['a', 'b', 'd'],
        marks: 4,
        negativeMarks: 0,
        difficulty: 'easy',
        orderIndex: 1,
      },
    ],
    demo_exam_campus: [
      {
        id: 'dq_cam_1',
        examId: 'demo_exam_campus',
        examCreatedBy: DEMO_OWNER_UID,
        examStatus: 'published',
        sectionId: 'sec_apt',
        type: 'mcq',
        prompt:
          'A train 180 meters long passes a stationary pole in 9 seconds. What is the speed of the train in km/h?',
        options: [
          { id: 'a', text: '64 km/h' },
          { id: 'b', text: '72 km/h' },
          { id: 'c', text: '80 km/h' },
          { id: 'd', text: '84 km/h' },
        ],
        correctOptionIds: ['b'],
        marks: 4,
        negativeMarks: 1,
        difficulty: 'easy',
        orderIndex: 0,
      },
      {
        id: 'dq_cam_2',
        examId: 'demo_exam_campus',
        examCreatedBy: DEMO_OWNER_UID,
        examStatus: 'published',
        sectionId: 'sec_sys',
        type: 'mcq',
        prompt:
          'Which HTTP status code indicates that a client request failed due to insufficient permissions after valid authentication?',
        options: [
          { id: 'a', text: '401 Unauthorized' },
          { id: 'b', text: '403 Forbidden' },
          { id: 'c', text: '409 Conflict' },
          { id: 'd', text: '422 Unprocessable Entity' },
        ],
        correctOptionIds: ['b'],
        marks: 4,
        negativeMarks: 1,
        difficulty: 'easy',
        orderIndex: 1,
      },
      {
        id: 'dq_cam_3',
        examId: 'demo_exam_campus',
        examCreatedBy: DEMO_OWNER_UID,
        examStatus: 'published',
        sectionId: 'sec_sys',
        type: 'msq',
        prompt: 'Which properties belong to the ACID guarantees of a relational database transaction?',
        options: [
          { id: 'a', text: 'Atomicity' },
          { id: 'b', text: 'Consistency' },
          { id: 'c', text: 'Idempotency' },
          { id: 'd', text: 'Durability' },
        ],
        correctOptionIds: ['a', 'b', 'd'],
        marks: 4,
        negativeMarks: 0,
        difficulty: 'medium',
        orderIndex: 2,
      },
    ],
  };
}

function buildInitialDemoAttempts(): Attempt[] {
  return [
    {
      id: 'demo_att_aarav',
      examId: 'demo_exam_ntart',
      examTitle: 'National Technical Aptitude & Reasoning Test (NTART-2026)',
      examCreatedBy: DEMO_OWNER_UID,
      candidateUid: 'cand_aarav',
      candidateName: 'Aarav Menon',
      candidateEmail: 'aarav.menon@candidate.edu',
      candidateRollNo: 'VA-2026-1042',
      status: 'submitted',
      durationMinutes: 45,
      responses: {
        dq_1: { selectedOptionIds: ['b'], state: 'answered' },
        dq_2: { selectedOptionIds: ['c'], state: 'answered' },
        dq_3: { selectedOptionIds: ['a', 'b'], state: 'answered' },
        dq_4: { selectedOptionIds: ['c'], state: 'answered' },
        dq_5: { selectedOptionIds: ['c'], state: 'answered' },
        dq_6: { selectedOptionIds: ['a', 'b', 'd'], state: 'answered' },
        dq_7: { selectedOptionIds: ['b'], state: 'answered' },
        dq_8: { selectedOptionIds: ['a', 'b', 'd'], state: 'answered' },
        dq_9: { selectedOptionIds: ['a'], state: 'answered' },
      },
      violationCount: 0,
      score: 31,
      maxScore: 36,
      passed: true,
      sectionScores: [
        {
          sectionId: 'sec_quant',
          sectionTitle: 'Quantitative Aptitude',
          score: 12,
          maxScore: 12,
          correctCount: 3,
          incorrectCount: 0,
          unansweredCount: 0,
        },
        {
          sectionId: 'sec_logic',
          sectionTitle: 'Logical Reasoning',
          score: 12,
          maxScore: 12,
          correctCount: 3,
          incorrectCount: 0,
          unansweredCount: 0,
        },
        {
          sectionId: 'sec_tech',
          sectionTitle: 'Computing & Security',
          score: 7,
          maxScore: 12,
          correctCount: 2,
          incorrectCount: 1,
          unansweredCount: 0,
        },
      ],
      referencePhotoDataUrl: makeSnapshotBadgeSvg(
        'REF ID: VA-2026-1042',
        '#16a34a',
        'Verified Reference Capture'
      ),
      startedAt: new Date(Date.now() - 3600000 * 3),
      submittedAt: new Date(Date.now() - 3600000 * 2.4),
      updatedAt: new Date(Date.now() - 3600000 * 2.4),
    },
    {
      id: 'demo_att_priya',
      examId: 'demo_exam_ntart',
      examTitle: 'National Technical Aptitude & Reasoning Test (NTART-2026)',
      examCreatedBy: DEMO_OWNER_UID,
      candidateUid: 'cand_priya',
      candidateName: 'Priya Nair',
      candidateEmail: 'priya.nair@candidate.edu',
      candidateRollNo: 'VA-2026-1089',
      status: 'auto_submitted',
      durationMinutes: 45,
      responses: {
        dq_1: { selectedOptionIds: ['b'], state: 'answered' },
        dq_2: { selectedOptionIds: ['a'], state: 'answered' },
        dq_3: { selectedOptionIds: ['a', 'b'], state: 'answered' },
        dq_4: { selectedOptionIds: ['c'], state: 'answered' },
        dq_5: { selectedOptionIds: ['c'], state: 'answered' },
        dq_6: { selectedOptionIds: ['a'], state: 'marked' },
        dq_7: { selectedOptionIds: ['b'], state: 'answered' },
        dq_8: { selectedOptionIds: [], state: 'not_answered' },
        dq_9: { selectedOptionIds: [], state: 'not_visited' },
      },
      violationCount: 3,
      score: 19,
      maxScore: 36,
      passed: true,
      sectionScores: [
        {
          sectionId: 'sec_quant',
          sectionTitle: 'Quantitative Aptitude',
          score: 7,
          maxScore: 12,
          correctCount: 2,
          incorrectCount: 1,
          unansweredCount: 0,
        },
        {
          sectionId: 'sec_logic',
          sectionTitle: 'Logical Reasoning',
          score: 8,
          maxScore: 12,
          correctCount: 2,
          incorrectCount: 1,
          unansweredCount: 0,
        },
        {
          sectionId: 'sec_tech',
          sectionTitle: 'Computing & Security',
          score: 4,
          maxScore: 12,
          correctCount: 1,
          incorrectCount: 0,
          unansweredCount: 2,
        },
      ],
      referencePhotoDataUrl: makeSnapshotBadgeSvg(
        'REF ID: VA-2026-1089',
        '#dc2626',
        'Flagged: 3 Strikes Auto-Submit'
      ),
      startedAt: new Date(Date.now() - 3600000 * 1.8),
      submittedAt: new Date(Date.now() - 3600000 * 1.5),
      updatedAt: new Date(Date.now() - 3600000 * 1.5),
    },
    {
      id: 'demo_att_rohan',
      examId: 'demo_exam_ibt',
      examTitle: 'IBT & Safe Exam Browser Certification Check',
      examCreatedBy: DEMO_OWNER_UID,
      candidateUid: 'cand_rohan',
      candidateName: 'Rohan Kulkarni',
      candidateEmail: 'rohan.k@candidate.edu',
      candidateRollNo: 'VA-2026-1115',
      status: 'submitted',
      durationMinutes: 20,
      responses: {
        dq_ibt_1: { selectedOptionIds: ['a'], state: 'answered' },
        dq_ibt_2: { selectedOptionIds: ['a', 'b', 'd'], state: 'answered' },
        dq_ibt_3: { selectedOptionIds: ['b'], state: 'answered' },
        dq_ibt_4: { selectedOptionIds: ['a'], state: 'answered' },
      },
      violationCount: 1,
      score: 15,
      maxScore: 20,
      passed: true,
      sectionScores: [
        {
          sectionId: 'sec_ops',
          sectionTitle: 'Exam Operations & Security',
          score: 10,
          maxScore: 10,
          correctCount: 2,
          incorrectCount: 0,
          unansweredCount: 0,
        },
        {
          sectionId: 'sec_data',
          sectionTitle: 'Data Interpretation',
          score: 5,
          maxScore: 10,
          correctCount: 1,
          incorrectCount: 1,
          unansweredCount: 0,
        },
      ],
      referencePhotoDataUrl: makeSnapshotBadgeSvg(
        'REF ID: VA-2026-1115',
        '#d97706',
        '1 Minor Focus Warning'
      ),
      startedAt: new Date(Date.now() - 3600000 * 0.9),
      submittedAt: new Date(Date.now() - 3600000 * 0.6),
      updatedAt: new Date(Date.now() - 3600000 * 0.6),
    },
  ];
}

function buildInitialDemoEvents(): Record<string, ProctoringEvent[]> {
  return {
    demo_att_aarav: [],
    demo_att_priya: [
      {
        id: 'devt_p1',
        attemptId: 'demo_att_priya',
        examId: 'demo_exam_ntart',
        examCreatedBy: DEMO_OWNER_UID,
        candidateUid: 'cand_priya',
        type: 'fullscreen_exit',
        detail: 'Mandatory fullscreen lockdown was exited during the assessment.',
        snapshotDataUrl: makeSnapshotBadgeSvg(
          'STRIKE 1 · FULLSCREEN EXIT',
          '#dc2626',
          'Frame captured at violation'
        ),
        timestamp: new Date(Date.now() - 3600000 * 1.72),
      },
      {
        id: 'devt_p2',
        attemptId: 'demo_att_priya',
        examId: 'demo_exam_ntart',
        examCreatedBy: DEMO_OWNER_UID,
        candidateUid: 'cand_priya',
        type: 'tab_switch',
        detail: 'Candidate switched away from the active assessment tab.',
        snapshotDataUrl: makeSnapshotBadgeSvg(
          'STRIKE 2 · TAB SWITCH',
          '#dc2626',
          'Page Visibility Hidden'
        ),
        timestamp: new Date(Date.now() - 3600000 * 1.61),
      },
      {
        id: 'devt_p3',
        attemptId: 'demo_att_priya',
        examId: 'demo_exam_ntart',
        examCreatedBy: DEMO_OWNER_UID,
        candidateUid: 'cand_priya',
        type: 'clipboard_attempt',
        detail: 'Clipboard copy attempt blocked inside exam runner (Auto-Submit triggered).',
        snapshotDataUrl: makeSnapshotBadgeSvg(
          'STRIKE 3 · CLIPBOARD GUARD',
          '#dc2626',
          'Max Strikes Reached (3/3)'
        ),
        timestamp: new Date(Date.now() - 3600000 * 1.5),
      },
    ],
    demo_att_rohan: [
      {
        id: 'devt_r1',
        attemptId: 'demo_att_rohan',
        examId: 'demo_exam_ibt',
        examCreatedBy: DEMO_OWNER_UID,
        candidateUid: 'cand_rohan',
        type: 'window_blur',
        detail: 'Assessment window lost operating-system input focus.',
        snapshotDataUrl: makeSnapshotBadgeSvg(
          'STRIKE 1 · FOCUS LOST',
          '#d97706',
          'Returned within 3s'
        ),
        timestamp: new Date(Date.now() - 3600000 * 0.78),
      },
    ],
  };
}

class DemoSessionStore {
  public active = false;
  public exams: Exam[] = buildInitialDemoExams();
  public questionsByExam: Record<string, Question[]> = buildInitialDemoQuestions();
  public attempts: Attempt[] = buildInitialDemoAttempts();
  public eventsByAttempt: Record<string, ProctoringEvent[]> = buildInitialDemoEvents();
  private listeners = new Set<() => void>();

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  public notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  public reset(): void {
    this.exams = buildInitialDemoExams();
    this.questionsByExam = buildInitialDemoQuestions();
    this.attempts = buildInitialDemoAttempts();
    this.eventsByAttempt = buildInitialDemoEvents();
    this.notify();
  }
}

export const demoStore = new DemoSessionStore();
