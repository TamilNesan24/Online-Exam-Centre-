import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Calculator,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudCheck,
  CloudOff,
  Maximize2,
  ShieldAlert,
  StickyNote,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { captureWebcamFrame, useExamLockdown } from '../../hooks/useExamLockdown';
import {
  finalizeAttempt,
  logProctoringEvent,
  saveAttemptProgress,
} from '../../lib/assessmentService';
import {
  clearAttemptDraftIndexedDb,
  loadAttemptDraftIndexedDb,
  saveAttemptDraftIndexedDb,
} from '../../lib/offlineCache';
import type {
  Attempt,
  Exam,
  PaletteState,
  ProctoringEventType,
  Question,
  QuestionResponse,
} from '../../types/assessment';
import { ExamCalculator, ExamScratchpad } from './ExamToolsModal';

interface ExamRunnerProps {
  exam: Exam;
  questions: Question[];
  attempt: Attempt;
  webcamStream: MediaStream | null;
  onComplete: (finalAttempt: Attempt) => void;
}

const PALETTE_STYLES: Record<PaletteState, string> = {
  not_visited: 'bg-slate-100 text-slate-700 border-slate-300',
  not_answered: 'bg-red-50 text-red-800 border-red-300',
  answered: 'bg-emerald-600 text-white border-emerald-700',
  marked: 'bg-amber-100 text-amber-900 border-amber-400',
  answered_marked: 'bg-[#1D4ED8] text-white border-[#1E3A8A]',
};

// Deterministic seeded shuffle (Mulberry32) so question/option order is unique per attempt
function seededShuffle<T>(items: T[], seedStr: string): T[] {
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) | 0;
  }
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const rnd = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    const j = Math.floor(rnd * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const ExamRunner: React.FC<ExamRunnerProps> = ({
  exam,
  questions,
  attempt,
  webcamStream,
  onComplete,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const submittingRef = useRef(false);
  const draftStorageKey = `versatile_ants_draft_${attempt.id}`;

  // Shuffle questions per section & options deterministically if enabled
  const orderedQuestions = useMemo(() => {
    const shouldShuffle = exam.securityConfig.randomizeQuestions ?? true;
    if (!shouldShuffle) return questions;

    const bySection = exam.sections.flatMap((sec) => {
      const secQs = questions.filter((q) => q.sectionId === sec.id);
      return seededShuffle(secQs, `${attempt.id}_${sec.id}`);
    });
    const remaining = questions.filter(
      (q) => !exam.sections.some((s) => s.id === q.sectionId)
    );
    return [...bySection, ...remaining].map((q) => ({
      ...q,
      options: seededShuffle(q.options, `${attempt.id}_${q.id}`),
    }));
  }, [questions, exam.sections, exam.securityConfig.randomizeQuestions, attempt.id]);

  const [activeSectionId, setActiveSectionId] = useState<string>(
    exam.sections[0]?.id ?? orderedQuestions[0]?.sectionId ?? ''
  );
  const [currentQuestionId, setCurrentQuestionId] = useState<string>(
    orderedQuestions[0]?.id ?? ''
  );

  const [responses, setResponses] = useState<Record<string, QuestionResponse>>(() => {
    try {
      const cached = window.localStorage.getItem(draftStorageKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Ignore storage read errors
    }
    const initial: Record<string, QuestionResponse> = {};
    orderedQuestions.forEach((q, idx) => {
      initial[q.id] = {
        selectedOptionIds: [],
        state: idx === 0 ? 'not_answered' : 'not_visited',
      };
    });
    return initial;
  });

  const [secondsRemaining, setSecondsRemaining] = useState<number>(exam.durationMinutes * 60);
  const [violationCount, setViolationCount] = useState<number>(attempt.violationCount || 0);
  const [violationModal, setViolationModal] = useState<{
    type: ProctoringEventType;
    detail: string;
  } | null>(null);
  const [fullscreenExited, setFullscreenExited] = useState<boolean>(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Digiexam-inspired resilience & tools state
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [dirty, setDirty] = useState<boolean>(false);
  const [showCalculator, setShowCalculator] = useState<boolean>(false);
  const [showScratchpad, setShowScratchpad] = useState<boolean>(false);
  const [scratchpadText, setScratchpadText] = useState<string>('');
  const [largeFont, setLargeFont] = useState<boolean>(false);
  const [speaking, setSpeaking] = useState<boolean>(false);

  const responsesRef = useRef(responses);
  responsesRef.current = responses;
  const violationCountRef = useRef(violationCount);
  violationCountRef.current = violationCount;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  const calculatorAllowed = exam.securityConfig.enableCalculator ?? true;
  const scratchpadAllowed = exam.securityConfig.enableScratchpad ?? true;

  useEffect(() => {
    if (videoRef.current && webcamStream) {
      videoRef.current.srcObject = webcamStream;
    }
    return () => {
      webcamStream?.getTracks().forEach((t) => t.stop());
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [webcamStream]);

  // Hydrate from IndexedDB / localStorage on mount so browser reloads never lose clicks
  useEffect(() => {
    let mounted = true;
    void loadAttemptDraftIndexedDb(attempt.id).then((cached) => {
      if (mounted && cached) {
        setResponses((prev) => ({ ...prev, ...cached }));
      }
    });
    return () => {
      mounted = false;
    };
  }, [attempt.id]);

  // Persist to IndexedDB + localStorage immediately on every response change
  useEffect(() => {
    void saveAttemptDraftIndexedDb(attempt.id, responses);
  }, [attempt.id, responses]);

  const syncToCloud = useCallback(async () => {
    if (submittingRef.current || !navigator.onLine) return;
    setSyncing(true);
    try {
      await saveAttemptProgress(attempt.id, responsesRef.current, violationCountRef.current);
      dirtyRef.current = false;
      setDirty(false);
      setLastSyncedAt(new Date().toLocaleTimeString());
    } catch {
      // Cached locally; next 10s cycle or online event retries
    } finally {
      setSyncing(false);
    }
  }, [attempt.id]);

  // Online / Offline listeners + immediate flush on reconnect
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void syncToCloud();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncToCloud]);

  // Digiexam 10-second Cloud Auto-Save loop
  useEffect(() => {
    const syncTimer = window.setInterval(() => {
      if (dirtyRef.current && !submittingRef.current) {
        void syncToCloud();
      }
    }, 10000);
    return () => window.clearInterval(syncTimer);
  }, [syncToCloud]);

  const performFinalSubmit = useCallback(
    async (status: 'submitted' | 'auto_submitted') => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen().catch(() => {});
        }
        webcamStream?.getTracks().forEach((t) => t.stop());
        const finalized = await finalizeAttempt(
          attempt,
          exam,
          orderedQuestions,
          responsesRef.current,
          violationCountRef.current,
          status
        );
        await clearAttemptDraftIndexedDb(attempt.id);
        onComplete(finalized);
      } catch (err) {
        submittingRef.current = false;
        setSubmitting(false);
        throw err;
      }
    },
    [attempt, exam, orderedQuestions, webcamStream, draftStorageKey, onComplete]
  );

  // Countdown Timer
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void performFinalSubmit('auto_submitted');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [performFinalSubmit]);

  const handleViolation = useCallback(
    (type: ProctoringEventType, detail: string) => {
      if (submittingRef.current) return;
      const nextCount = violationCountRef.current + 1;
      violationCountRef.current = nextCount;
      setViolationCount(nextCount);
      setViolationModal({ type, detail });

      const snapshot = captureWebcamFrame(videoRef.current);
      if (navigator.onLine) {
        void logProctoringEvent(attempt, type, detail, snapshot);
        void saveAttemptProgress(attempt.id, responsesRef.current, nextCount);
      }

      if (nextCount >= exam.securityConfig.maxViolations) {
        void performFinalSubmit('auto_submitted');
      }
    },
    [attempt, exam.securityConfig.maxViolations, performFinalSubmit]
  );

  const handleFullscreenLost = useCallback(() => {
    setFullscreenExited(true);
  }, []);

  useExamLockdown({
    enabled: !submitting,
    requireFullscreen: exam.securityConfig.requireFullscreen,
    onViolation: handleViolation,
    onFullscreenLost: handleFullscreenLost,
  });

  const sectionQuestions = useMemo(
    () => orderedQuestions.filter((q) => q.sectionId === activeSectionId),
    [orderedQuestions, activeSectionId]
  );

  const currentQuestion = useMemo(
    () =>
      orderedQuestions.find((q) => q.id === currentQuestionId) ??
      sectionQuestions[0] ??
      orderedQuestions[0],
    [orderedQuestions, currentQuestionId, sectionQuestions]
  );

  const currentResp: QuestionResponse = responses[currentQuestion?.id] ?? {
    selectedOptionIds: [],
    state: 'not_answered',
  };

  const navigateToQuestion = (q: Question) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
    setActiveSectionId(q.sectionId);
    setCurrentQuestionId(q.id);
    setResponses((prev) => {
      const existing = prev[q.id];
      if (!existing || existing.state === 'not_visited') {
        return {
          ...prev,
          [q.id]: { selectedOptionIds: existing?.selectedOptionIds ?? [], state: 'not_answered' },
        };
      }
      return prev;
    });
  };

  const handleSelectOption = (optionId: string) => {
    if (!currentQuestion) return;
    setDirty(true);
    setResponses((prev) => {
      const prevEntry = prev[currentQuestion.id] ?? { selectedOptionIds: [], state: 'not_answered' };
      let nextSelected: string[];
      if (currentQuestion.type === 'mcq') {
        nextSelected = [optionId];
      } else {
        nextSelected = prevEntry.selectedOptionIds.includes(optionId)
          ? prevEntry.selectedOptionIds.filter((id) => id !== optionId)
          : [...prevEntry.selectedOptionIds, optionId];
      }
      const isMarked = prevEntry.state === 'marked' || prevEntry.state === 'answered_marked';
      const nextState: PaletteState =
        nextSelected.length > 0
          ? isMarked
            ? 'answered_marked'
            : 'answered'
          : isMarked
            ? 'marked'
            : 'not_answered';
      return {
        ...prev,
        [currentQuestion.id]: { selectedOptionIds: nextSelected, state: nextState },
      };
    });
  };

  const handleClearResponse = () => {
    if (!currentQuestion) return;
    setDirty(true);
    setResponses((prev) => ({
      ...prev,
      [currentQuestion.id]: { selectedOptionIds: [], state: 'not_answered' },
    }));
  };

  const goToRelativeQuestion = (delta: number) => {
    const idx = orderedQuestions.findIndex((q) => q.id === currentQuestion?.id);
    const target = orderedQuestions[idx + delta];
    if (target) {
      navigateToQuestion(target);
    }
  };

  const handleMarkAndNext = () => {
    if (!currentQuestion) return;
    setDirty(true);
    setResponses((prev) => {
      const entry = prev[currentQuestion.id] ?? { selectedOptionIds: [], state: 'not_answered' };
      const hasAns = entry.selectedOptionIds.length > 0;
      return {
        ...prev,
        [currentQuestion.id]: {
          ...entry,
          state: hasAns ? 'answered_marked' : 'marked',
        },
      };
    });
    goToRelativeQuestion(1);
  };

  const handleSaveAndNext = () => {
    if (!currentQuestion) return;
    setDirty(true);
    setResponses((prev) => {
      const entry = prev[currentQuestion.id] ?? { selectedOptionIds: [], state: 'not_answered' };
      const hasAns = entry.selectedOptionIds.length > 0;
      return {
        ...prev,
        [currentQuestion.id]: {
          ...entry,
          state: hasAns ? 'answered' : 'not_answered',
        },
      };
    });
    goToRelativeQuestion(1);
  };

  const toggleReadAloud = () => {
    if (!('speechSynthesis' in window) || !currentQuestion) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      `${currentQuestion.prompt}. Options: ${currentQuestion.options
        .map((o, i) => `Option ${i + 1}: ${o.text}`)
        .join('. ')}`
    );
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const paletteCounts = useMemo(() => {
    const counts: Record<PaletteState, number> = {
      not_visited: 0,
      not_answered: 0,
      answered: 0,
      marked: 0,
      answered_marked: 0,
    };
    orderedQuestions.forEach((q) => {
      const st = responses[q.id]?.state ?? 'not_visited';
      counts[st] += 1;
    });
    return counts;
  }, [orderedQuestions, responses]);

  const formatTimer = (sec: number): string => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [hrs, mins, s].map((v) => String(v).padStart(2, '0')).join(':');
  };

  const resumeFullscreen = async () => {
    if (exam.securityConfig.requireFullscreen && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen().catch(() => {});
    }
    setFullscreenExited(false);
    setViolationModal(null);
  };

  const currentGlobalIndex = orderedQuestions.findIndex((q) => q.id === currentQuestion?.id);
  const optionLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

  const rollWatermarkBg = useMemo(() => {
    const label = encodeURIComponent(attempt.candidateRollNo);
    return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='140'%3E%3Ctext x='20' y='80' fill='%230f294a' fill-opacity='0.045' font-family='monospace' font-size='14' font-weight='bold' transform='rotate(-24 120 70)'%3E${label}%3C/text%3E%3C/svg%3E")`;
  }, [attempt.candidateRollNo]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col select-none">
      {/* Top Lockdown Bar */}
      <header className="bg-[#0F294A] text-white px-6 h-14 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display font-semibold text-sm truncate">{exam.title}</span>
          <span className="text-xs text-slate-300 font-mono hidden md:inline whitespace-nowrap">
            {attempt.candidateRollNo} · {exam.securityConfig.deliveryMode ?? 'CORPORATE_PROCTORED'}
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {/* Cloud Auto-Save & Offline Indicator */}
          <div
            className={`hidden sm:flex items-center gap-1.5 text-xs font-mono tabular-nums ${
              !isOnline ? 'text-amber-300' : 'text-emerald-300'
            }`}
          >
            {isOnline ? <CloudCheck className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
            <span>
              {!isOnline
                ? 'Offline · Saved Locally'
                : syncing
                  ? 'Saving...'
                  : lastSyncedAt
                    ? `Online · Synced ${lastSyncedAt}`
                    : 'Online · IndexedDB Ready'}
            </span>
          </div>

          {/* Approved In-Exam Tools */}
          {calculatorAllowed && (
            <button
              type="button"
              onClick={() => setShowCalculator((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                showCalculator ? 'bg-white text-[#0F294A]' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              title="Toggle Exam Calculator"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Calculator</span>
            </button>
          )}

          {scratchpadAllowed && (
            <button
              type="button"
              onClick={() => setShowScratchpad((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                showScratchpad ? 'bg-white text-[#0F294A]' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              title="Toggle Rough Work Scratchpad"
            >
              <StickyNote className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Scratchpad</span>
            </button>
          )}

          <div
            className={`flex items-center gap-1.5 text-xs font-mono tabular-nums px-2.5 py-1 rounded ${
              violationCount > 0 ? 'bg-red-600 text-white' : 'bg-white/10 text-slate-100'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>
              {violationCount}/{exam.securityConfig.maxViolations}
            </span>
          </div>

          <div
            className={`flex items-center gap-1.5 font-mono text-base font-semibold tabular-nums ${
              secondsRemaining <= 300 ? 'text-amber-300' : 'text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatTimer(secondsRemaining)}</span>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => setShowSubmitConfirm(true)}
            className="px-4 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            Submit Exam
          </button>
        </div>
      </header>

      {/* Main 2-Zone Exam Stage */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 items-start relative">
        {/* Floating Approved Tool Drawers */}
        {(showCalculator || showScratchpad) && (
          <div className="fixed bottom-6 right-6 z-40 flex flex-wrap items-end gap-4">
            {showScratchpad && (
              <ExamScratchpad
                value={scratchpadText}
                onChange={setScratchpadText}
                onClose={() => setShowScratchpad(false)}
              />
            )}
            {showCalculator && <ExamCalculator onClose={() => setShowCalculator(false)} />}
          </div>
        )}

        {/* Left: Question Stage (~70%) with Roll-Number Security Watermark */}
        <div
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl flex flex-col min-h-[540px]"
          style={{ backgroundImage: rollWatermarkBg, backgroundRepeat: 'repeat' }}
        >
          {/* Section Switcher Tabs + Accessibility Controls */}
          <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white/95 rounded-t-xl">
            <div className="flex items-center gap-2 overflow-x-auto">
              {exam.sections.map((sec) => {
                const active = sec.id === activeSectionId;
                const secCount = orderedQuestions.filter((q) => q.sectionId === sec.id).length;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      setActiveSectionId(sec.id);
                      const firstInSec = orderedQuestions.find((q) => q.sectionId === sec.id);
                      if (firstInSec) navigateToQuestion(firstInSec);
                    }}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0F294A] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {sec.title} ({secCount})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLargeFont((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border rounded-md cursor-pointer ${
                  largeFont
                    ? 'bg-[#0F294A] text-white border-[#0F294A]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
                title="Toggle large text size"
              >
                <Type className="w-3.5 h-3.5" />
                {largeFont ? 'A+' : 'A'}
              </button>

              {'speechSynthesis' in window && (
                <button
                  type="button"
                  onClick={toggleReadAloud}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border rounded-md cursor-pointer ${
                    speaking
                      ? 'bg-[#0F294A] text-white border-[#0F294A]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                  title="Read question aloud"
                >
                  {speaking ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>{speaking ? 'Stop' : 'Read Aloud'}</span>
                </button>
              )}
            </div>
          </div>

          {currentQuestion ? (
            <>
              {/* Question Header */}
              <div className="px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    Question {currentGlobalIndex + 1} of {orderedQuestions.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {currentQuestion.type === 'mcq'
                      ? 'Single-Choice (MCQ)'
                      : 'Multiple-Select (MSQ)'}
                  </span>
                </div>
                <div className="font-mono tabular-nums">
                  +{currentQuestion.marks} marks / -{currentQuestion.negativeMarks} negative
                </div>
              </div>

              {/* Prompt & Options */}
              <div className="p-6 flex-1 space-y-6">
                <p
                  className={`${
                    largeFont ? 'text-lg' : 'text-base'
                  } text-slate-900 leading-[1.65] font-medium`}
                >
                  {currentQuestion.prompt}
                </p>

                <div className="space-y-3">
                  {currentQuestion.options.map((opt, optIdx) => {
                    const selected = currentResp.selectedOptionIds.includes(opt.id);
                    const displayLetter = optionLetters[optIdx] ?? opt.id.toUpperCase();
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOption(opt.id)}
                        className={`w-full text-left p-4 rounded-lg border flex items-start gap-3.5 transition-colors cursor-pointer ${
                          selected
                            ? 'bg-slate-50 border-[#0F294A] ring-1 ring-[#0F294A]'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 mt-0.5 flex items-center justify-center text-xs font-mono font-semibold border shrink-0 ${
                            currentQuestion.type === 'mcq' ? 'rounded-full' : 'rounded'
                          } ${
                            selected
                              ? 'bg-[#0F294A] text-white border-[#0F294A]'
                              : 'bg-white text-slate-600 border-slate-300'
                          }`}
                        >
                          {displayLetter}
                        </span>
                        <span
                          className={`${
                            largeFont ? 'text-base' : 'text-sm'
                          } text-slate-800 leading-relaxed`}
                        >
                          {opt.text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Controls */}
              <div className="px-6 py-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleClearResponse}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    Clear Response
                  </button>
                  <button
                    type="button"
                    onClick={handleMarkAndNext}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-300 rounded-lg hover:bg-amber-100 cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    Mark for Review &amp; Next
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={currentGlobalIndex <= 0}
                    onClick={() => goToRelativeQuestion(-1)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAndNext}
                    className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] cursor-pointer"
                  >
                    {currentGlobalIndex < orderedQuestions.length - 1
                      ? 'Save & Next'
                      : 'Save Response'}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-8 text-sm text-slate-600">No questions in this section.</div>
          )}
        </div>

        {/* Right: Webcam & Question Palette (~30%) */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-[#0F294A]" />
                Proctoring Monitor
              </span>
              <span className={webcamStream ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                {webcamStream ? 'Webcam Active' : 'Focus Guard Only'}
              </span>
            </div>
            {webcamStream ? (
              <div className="aspect-video w-full rounded-lg overflow-hidden bg-slate-900 border border-slate-200">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              </div>
            ) : (
              <div className="py-5 px-3 rounded-lg bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                Window focus &amp; fullscreen telemetry active
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Question Palette
            </h2>

            <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-emerald-600 text-white font-mono text-[11px] flex items-center justify-center tabular-nums">
                  {paletteCounts.answered}
                </span>
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-red-50 text-red-800 border border-red-300 font-mono text-[11px] flex items-center justify-center tabular-nums">
                  {paletteCounts.not_answered}
                </span>
                <span>Not Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-amber-100 text-amber-900 border border-amber-400 font-mono text-[11px] flex items-center justify-center tabular-nums">
                  {paletteCounts.marked}
                </span>
                <span>Marked Review</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-[#1D4ED8] text-white font-mono text-[11px] flex items-center justify-center tabular-nums">
                  {paletteCounts.answered_marked}
                </span>
                <span>Ans &amp; Marked</span>
              </div>
              <div className="flex items-center gap-2 col-span-2">
                <span className="w-5 h-5 rounded bg-slate-100 text-slate-700 border border-slate-300 font-mono text-[11px] flex items-center justify-center tabular-nums">
                  {paletteCounts.not_visited}
                </span>
                <span>Not Visited</span>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <div className="grid grid-cols-5 gap-2">
                {orderedQuestions.map((q, idx) => {
                  const st = responses[q.id]?.state ?? 'not_visited';
                  const isCurrent = q.id === currentQuestion?.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => navigateToQuestion(q)}
                      className={`h-9 rounded-lg border font-mono text-xs font-semibold tabular-nums transition-transform cursor-pointer ${
                        PALETTE_STYLES[st]
                      } ${isCurrent ? 'ring-2 ring-offset-1 ring-[#0F294A]' : ''}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Violation Warning Overlay */}
      {(violationModal || fullscreenExited) && !submitting && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-red-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-red-700">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                Lockdown Violation Recorded
              </h2>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">
              {violationModal?.detail ||
                'Fullscreen lockdown mode was exited. Return to fullscreen immediately to continue.'}
            </p>

            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900 font-mono tabular-nums">
              Strike {violationCount} of {exam.securityConfig.maxViolations} — Reaching the maximum
              limit automatically submits your exam.
            </div>

            <button
              type="button"
              onClick={resumeFullscreen}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
              Return to Fullscreen &amp; Resume
            </button>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Confirm Final Submission
            </h2>
            <p className="text-sm text-slate-600">
              Once submitted, your answers are locked and evaluated immediately.
            </p>

            <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 text-xs">
              <div className="px-3.5 py-2.5 flex justify-between">
                <span className="text-slate-600">Answered</span>
                <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                  {paletteCounts.answered + paletteCounts.answered_marked}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex justify-between">
                <span className="text-slate-600">Marked for Review</span>
                <span className="font-mono font-semibold text-amber-700 tabular-nums">
                  {paletteCounts.marked + paletteCounts.answered_marked}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex justify-between">
                <span className="text-slate-600">Unanswered / Not Visited</span>
                <span className="font-mono font-semibold text-slate-700 tabular-nums">
                  {paletteCounts.not_answered + paletteCounts.not_visited}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowSubmitConfirm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
              >
                Return to Exam
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => performFinalSubmit('submitted')}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
