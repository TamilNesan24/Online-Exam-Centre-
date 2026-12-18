export type UserRole = 'admin' | 'candidate';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExamSection {
  id: string;
  title: string;
  description: string;
}

export type DeliveryMode =
  | 'COACHING_OPEN'
  | 'CORPORATE_PROCTORED'
  | 'GOVT_SEB_LOCKDOWN'
  | 'GOVT_PXE_LAN';

export const DELIVERY_MODE_META: Record<
  DeliveryMode,
  {
    label: string;
    shortLabel: string;
    summary: string;
    defaults: {
      requireFullscreen: boolean;
      requireWebcam: boolean;
      requireSeb: boolean;
      maxViolations: number;
      enableCalculator: boolean;
      enableScratchpad: boolean;
    };
  }
> = {
  COACHING_OPEN: {
    label: 'Coaching Open Test Series (COACHING_OPEN)',
    shortLabel: 'COACHING_OPEN',
    summary: 'Web & mobile mock tests with negative marking, section tabs, and AIR ranking.',
    defaults: {
      requireFullscreen: false,
      requireWebcam: false,
      requireSeb: false,
      maxViolations: 10,
      enableCalculator: true,
      enableScratchpad: true,
    },
  },
  CORPORATE_PROCTORED: {
    label: 'Corporate Remote Proctored (CORPORATE_PROCTORED)',
    shortLabel: 'CORPORATE_PROCTORED',
    summary: 'Fullscreen lockdown, webcam verification, and tab-switch strike monitoring.',
    defaults: {
      requireFullscreen: true,
      requireWebcam: true,
      requireSeb: false,
      maxViolations: 3,
      enableCalculator: true,
      enableScratchpad: true,
    },
  },
  GOVT_SEB_LOCKDOWN: {
    label: 'Govt Safe Exam Browser Lock (GOVT_SEB_LOCKDOWN)',
    shortLabel: 'GOVT_SEB_LOCKDOWN',
    summary: 'Center-based exam requiring SHA-256 Safe Exam Browser header verification.',
    defaults: {
      requireFullscreen: true,
      requireWebcam: false,
      requireSeb: true,
      maxViolations: 2,
      enableCalculator: false,
      enableScratchpad: true,
    },
  },
  GOVT_PXE_LAN: {
    label: 'Govt Offline PXE/LAN Node (GOVT_PXE_LAN)',
    shortLabel: 'GOVT_PXE_LAN',
    summary: 'Offline-first Dockerized local center node with IndexedDB & Redis/Postgres sync.',
    defaults: {
      requireFullscreen: true,
      requireWebcam: false,
      requireSeb: false,
      maxViolations: 3,
      enableCalculator: true,
      enableScratchpad: true,
    },
  },
};

export interface SecurityConfig {
  deliveryMode?: DeliveryMode;
  requireSeb?: boolean;
  sebConfigKeyHash?: string;
  requireFullscreen: boolean;
  requireWebcam: boolean;
  maxViolations: number;
  allowReview: boolean;
  randomizeQuestions?: boolean;
  enableCalculator?: boolean;
  enableScratchpad?: boolean;
}

export type ExamStatus = 'draft' | 'published' | 'archived';

export interface Exam {
  id: string;
  title: string;
  description: string;
  accessCode: string;
  createdBy: string;
  status: ExamStatus;
  durationMinutes: number;
  passingPercent: number;
  sections: ExamSection[];
  securityConfig: SecurityConfig;
  questionCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type QuestionType = 'mcq' | 'msq';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  examId: string;
  examCreatedBy: string;
  examStatus: ExamStatus;
  sectionId: string;
  type: QuestionType;
  prompt: string;
  options: QuestionOption[];
  correctOptionIds: string[];
  marks: number;
  negativeMarks: number;
  difficulty: DifficultyLevel;
  orderIndex: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PaletteState =
  | 'not_visited'
  | 'not_answered'
  | 'answered'
  | 'marked'
  | 'answered_marked';

export interface QuestionResponse {
  selectedOptionIds: string[];
  state: PaletteState;
}

export interface SectionScore {
  sectionId: string;
  sectionTitle: string;
  score: number;
  maxScore: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
}

export type AttemptStatus = 'in_progress' | 'submitted' | 'auto_submitted';

export interface Attempt {
  id: string;
  examId: string;
  examTitle: string;
  examCreatedBy: string;
  candidateUid: string;
  candidateName: string;
  candidateEmail: string;
  candidateRollNo: string;
  status: AttemptStatus;
  durationMinutes: number;
  responses: Record<string, QuestionResponse>;
  violationCount: number;
  score: number;
  maxScore: number;
  passed: boolean;
  sectionScores: SectionScore[];
  referencePhotoDataUrl: string;
  startedAt?: unknown;
  submittedAt?: unknown;
  updatedAt?: unknown;
}

export type ProctoringEventType =
  | 'fullscreen_exit'
  | 'tab_switch'
  | 'window_blur'
  | 'clipboard_attempt'
  | 'shortcut_blocked'
  | 'webcam_lost';

export interface ProctoringEvent {
  id: string;
  attemptId: string;
  examId: string;
  examCreatedBy: string;
  candidateUid: string;
  type: ProctoringEventType;
  detail: string;
  snapshotDataUrl: string;
  timestamp?: unknown;
}

// Blueprint-synchronized validation constants
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ACCESS_CODE_PATTERN: /^[A-Z0-9_-]+$/,
  EXAM_TITLE_MIN: 3,
  EXAM_TITLE_MAX: 160,
  EXAM_DESC_MAX: 1000,
  ACCESS_CODE_MIN: 4,
  ACCESS_CODE_MAX: 32,
  PROMPT_MIN: 3,
  PROMPT_MAX: 2000,
  DETAIL_MAX: 400,
  PHOTO_URL_MAX: 150000,
  MAX_SECTIONS: 20,
} as const;
