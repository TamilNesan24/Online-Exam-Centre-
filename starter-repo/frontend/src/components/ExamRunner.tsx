'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudCheck,
  CloudOff,
  Maximize2,
  ShieldAlert,
} from 'lucide-react';
import {
  loadAttemptResponses,
  markResponsesSynced,
  saveResponseLocally,
  type LocalResponseRecord,
  type PaletteState,
} from '../lib/offlineQueue';

export type DeliveryMode =
  | 'COACHING_OPEN'
  | 'CORPORATE_PROCTORED'
  | 'GOVT_SEB_LOCKDOWN'
  | 'GOVT_PXE_LAN';

export interface ExamOption {
  id: string;
  label: string;
  text: string;
}

export interface ExamQuestion {
  id: string;
  sectionId: string;
  type: 'MCQ_SINGLE' | 'MCQ_MULTIPLE' | 'NUMERICAL' | 'CODING';
  promptMarkdown: string;
  marks: number;
  negativeMarks: number;
  options: ExamOption[];
  codingStarterCodeJson?: string;
}

export interface ExamSection {
  id: string;
  title: string;
}

export interface ExamPaperData {
  examId: string;
  attemptId: string;
  candidateRollNo: string;
  title: string;
  durationMinutes: number;
  remainingSeconds: number;
  sections: ExamSection[];
  policy: {
    deliveryMode: DeliveryMode;
    requireSeb: boolean;
    enableWebcamProctoring: boolean;
    requireFullscreen: boolean;
    maxTabSwitches: number;
    negativeMarkingRatio: number;
  };
  questions: ExamQuestion[];
}

interface ExamRunnerProps {
  paper: ExamPaperData;
  apiBaseUrl?: string;
}

const PALETTE_CLASSES: Record<PaletteState, string> = {
  NOT_VISITED: 'bg-slate-100 text-slate-700 border-slate-300',
  NOT_ANSWERED: 'bg-red-50 text-red-800 border-red-300',
  ANSWERED: 'bg-emerald-600 text-white border-emerald-700',
  MARKED_FOR_REVIEW: 'bg-purple-600 text-white border-purple-700',
  ANSWERED_AND_MARKED: 'bg-blue-700 text-white border-blue-800',
};

export const ExamRunner: React.FC<ExamRunnerProps> = ({
  paper,
  apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080',
}) => {
  const [activeSectionId, setActiveSectionId] = useState<string>(
    paper.sections[0]?.id ?? paper.questions[0]?.sectionId ?? ''
  );
  const [currentQuestionId, setCurrentQuestionId] = useState<string>(
    paper.questions[0]?.id ?? ''
  );
  const [responses, setResponses] = useState<Record<string, LocalResponseRecord>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(paper.remainingSeconds);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [syncing, setSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [violations, setViolations] = useState<number>(0);
  const [proctorAlert, setProctorAlert] = useState<string | null>(null);
  const [requiresFullscreen, setRequiresFullscreen] = useState<boolean>(false);

  const responsesRef = useRef(responses);
  responsesRef.current = responses;
  const secondsLeftRef = useRef(secondsLeft);
  secondsLeftRef.current = secondsLeft;
  const activeQuestionStartMsRef = useRef<number>(Date.now());

  // 1. Hydrate from IndexedDB / localStorage on mount so refreshes never lose answers
  useEffect(() => {
    let mounted = true;
    loadAttemptResponses(paper.attemptId).then((cached) => {
      if (!mounted) return;
      const merged: Record<string, LocalResponseRecord> = {};
      paper.questions.forEach((q, idx) => {
        merged[q.id] = cached[q.id] ?? {
          attemptId: paper.attemptId,
          questionId: q.id,
          selectedOptionIds: [],
          numericalResponse: null,
          codingLanguage: q.type === 'CODING' ? 'java' : null,
          codingSource: q.type === 'CODING' ? '// Write solution here\n' : null,
          paletteState: idx === 0 ? 'NOT_ANSWERED' : 'NOT_VISITED',
          timeSpentSeconds: 0,
          clientUpdatedAtMs: Date.now(),
          dirty: false,
        };
      });
      setResponses(merged);
    });
    return () => {
      mounted = false;
    };
  }, [paper.attemptId, paper.questions]);

  // 2. Countdown timer
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // 3. Flush dirty responses to /api/v1/attempts/{attemptId}/sync
  const flushSyncQueue = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      return;
    }
    const dirtyItems = Object.values(responsesRef.current).filter((r) => r.dirty);
    if (dirtyItems.length === 0) return;

    setSyncing(true);
    try {
      const res = await fetch(`${apiBaseUrl}/api/v1/attempts/${paper.attemptId}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          remainingSeconds: secondsLeftRef.current,
          clientNodeId: paper.policy.deliveryMode,
          responses: dirtyItems.map((item) => ({
            questionId: item.questionId,
            selectedOptionIds: item.selectedOptionIds,
            numericalResponse: item.numericalResponse,
            codingLanguage: item.codingLanguage,
            codingSource: item.codingSource,
            paletteState: item.paletteState,
            timeSpentSeconds: item.timeSpentSeconds,
            clientUpdatedAtMs: item.clientUpdatedAtMs,
          })),
        }),
      });
      if (!res.ok) throw new Error(`Sync HTTP ${res.status}`);
      await markResponsesSynced(
        paper.attemptId,
        dirtyItems.map((d) => d.questionId)
      );
      setResponses((prev) => {
        const next = { ...prev };
        dirtyItems.forEach((d) => {
          if (next[d.questionId]) next[d.questionId] = { ...next[d.questionId], dirty: false };
        });
        return next;
      });
      setLastSyncTime(new Date().toLocaleTimeString());
    } catch {
      // Pending responses remain safely flagged dirty inside IndexedDB for the next cycle
    } finally {
      setSyncing(false);
    }
  }, [apiBaseUrl, paper.attemptId, paper.policy.deliveryMode]);

  // 4. Online/Offline detection + 10-second periodic auto-flush
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      void flushSyncQueue();
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const syncInterval = window.setInterval(() => {
      void flushSyncQueue();
    }, 10_000);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.clearInterval(syncInterval);
    };
  }, [flushSyncQueue]);

  // 5. Proctoring Hooks (Fullscreen + visibilitychange + blur for CORPORATE_PROCTORED)
  const reportProctorEvent = useCallback(
    async (eventType: string, detail: string) => {
      setViolations((v) => v + 1);
      setProctorAlert(detail);
      try {
        await fetch(`${apiBaseUrl}/api/v1/attempts/${paper.attemptId}/proctor-event`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventType,
            clientTimestampMs: Date.now(),
            metadata: {
              detail,
              deliveryMode: paper.policy.deliveryMode,
              rollNo: paper.candidateRollNo,
            },
          }),
        });
      } catch {
        // Offline proctor alerts stay surfaced to candidate
      }
    },
    [apiBaseUrl, paper.attemptId, paper.candidateRollNo, paper.policy.deliveryMode]
  );

  useEffect(() => {
    const enforceLockdown =
      paper.policy.deliveryMode === 'CORPORATE_PROCTORED' || paper.policy.requireFullscreen;
    if (!enforceLockdown) return;

    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => setRequiresFullscreen(true));
    }

    const onVisibilityChange = () => {
      if (document.hidden && paper.policy.deliveryMode === 'CORPORATE_PROCTORED') {
        void reportProctorEvent(
          'TAB_SWITCH',
          'Tab switch detected (visibilitychange). Incident logged to immutable audit trail.'
        );
      }
    };

    const onWindowBlur = () => {
      if (paper.policy.deliveryMode === 'CORPORATE_PROCTORED') {
        void reportProctorEvent(
          'WINDOW_BLUR',
          'Browser window lost focus (blur). Return immediately to avoid auto-termination.'
        );
      }
    };

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setRequiresFullscreen(true);
        void reportProctorEvent(
          'FULLSCREEN_EXIT',
          'Mandatory fullscreen mode exited.'
        );
      } else {
        setRequiresFullscreen(false);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('fullscreenchange', onFullscreenChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [paper.policy.deliveryMode, paper.policy.requireFullscreen, reportProctorEvent]);

  const currentQuestion = useMemo(
    () => paper.questions.find((q) => q.id === currentQuestionId) ?? paper.questions[0],
    [paper.questions, currentQuestionId]
  );

  const currentRecord: LocalResponseRecord | undefined = currentQuestion
    ? responses[currentQuestion.id]
    : undefined;

  // Persist every click immediately into IndexedDB / localStorage
  const persistQuestionMutation = (updater: (prev: LocalResponseRecord) => LocalResponseRecord) => {
    if (!currentQuestion) return;
    const elapsedSec = Math.max(0, Math.round((Date.now() - activeQuestionStartMsRef.current) / 1000));
    activeQuestionStartMsRef.current = Date.now();

    setResponses((prev) => {
      const base = prev[currentQuestion.id] ?? {
        attemptId: paper.attemptId,
        questionId: currentQuestion.id,
        selectedOptionIds: [],
        numericalResponse: null,
        codingLanguage: null,
        codingSource: null,
        paletteState: 'NOT_ANSWERED' as PaletteState,
        timeSpentSeconds: 0,
        clientUpdatedAtMs: Date.now(),
        dirty: false,
      };
      const updated = updater({
        ...base,
        timeSpentSeconds: base.timeSpentSeconds + elapsedSec,
        clientUpdatedAtMs: Date.now(),
        dirty: true,
      });
      void saveResponseLocally(updated);
      return { ...prev, [currentQuestion.id]: updated };
    });
  };

  const handleOptionToggle = (optionId: string) => {
    if (!currentQuestion) return;
    persistQuestionMutation((rec) => {
      const nextSelected =
        currentQuestion.type === 'MCQ_SINGLE'
          ? [optionId]
          : rec.selectedOptionIds.includes(optionId)
            ? rec.selectedOptionIds.filter((id) => id !== optionId)
            : [...rec.selectedOptionIds, optionId];
      const isMarked =
        rec.paletteState === 'MARKED_FOR_REVIEW' || rec.paletteState === 'ANSWERED_AND_MARKED';
      const nextState: PaletteState =
        nextSelected.length > 0
          ? isMarked
            ? 'ANSWERED_AND_MARKED'
            : 'ANSWERED'
          : isMarked
            ? 'MARKED_FOR_REVIEW'
            : 'NOT_ANSWERED';
      return { ...rec, selectedOptionIds: nextSelected, paletteState: nextState };
    });
  };

  const navigateTo = (q: ExamQuestion) => {
    setActiveSectionId(q.sectionId);
    setCurrentQuestionId(q.id);
    activeQuestionStartMsRef.current = Date.now();
    setResponses((prev) => {
      const item = prev[q.id];
      if (!item || item.paletteState !== 'NOT_VISITED') return prev;
      const updated: LocalResponseRecord = { ...item, paletteState: 'NOT_ANSWERED' };
      void saveResponseLocally(updated);
      return { ...prev, [q.id]: updated };
    });
  };

  const pendingCount = useMemo(
    () => Object.values(responses).filter((r) => r.dirty).length,
    [responses]
  );

  const paletteCounts = useMemo(() => {
    const counts: Record<PaletteState, number> = {
      NOT_VISITED: 0,
      NOT_ANSWERED: 0,
      ANSWERED: 0,
      MARKED_FOR_REVIEW: 0,
      ANSWERED_AND_MARKED: 0,
    };
    paper.questions.forEach((q) => {
      const st = responses[q.id]?.paletteState ?? 'NOT_VISITED';
      counts[st] += 1;
    });
    return counts;
  }, [paper.questions, responses]);

  const formatTimer = (sec: number): string => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
  };

  const watermarkSvg = useMemo(() => {
    const label = encodeURIComponent(paper.candidateRollNo);
    return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='140'%3E%3Ctext x='20' y='80' fill='%230f294a' fill-opacity='0.06' font-family='monospace' font-size='15' font-weight='bold' transform='rotate(-24 120 70)'%3E${label}%3C/text%3E%3C/svg%3E")`;
  }, [paper.candidateRollNo]);

  const currentIdx = paper.questions.findIndex((q) => q.id === currentQuestion?.id);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col select-none">
      {/* Top Timer & Telemetry Bar */}
      <header className="bg-[#0F294A] text-white h-14 px-6 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-semibold text-sm truncate">{paper.title}</span>
          <span className="text-xs font-mono text-slate-300 hidden md:inline">
            {paper.candidateRollNo} · {paper.policy.deliveryMode}
          </span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {/* Live Offline / Sync Telemetry Badge */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono ${
              isOnline ? 'bg-emerald-900/60 text-emerald-200' : 'bg-amber-900/70 text-amber-200'
            }`}
          >
            {isOnline ? <CloudCheck className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
            <span>
              {!isOnline
                ? `Offline - Saved Locally (${pendingCount})`
                : syncing
                  ? 'Syncing...'
                  : lastSyncTime
                    ? `Online · Synced ${lastSyncTime}`
                    : 'Online'}
            </span>
          </div>

          {paper.policy.deliveryMode === 'CORPORATE_PROCTORED' && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 text-xs font-mono tabular-nums">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>
                Strikes {violations}/{paper.policy.maxTabSwitches}
              </span>
            </div>
          )}

          <div className="flex items-center gap-1.5 font-mono text-base font-semibold tabular-nums">
            <Clock className="w-4 h-4" />
            <span>{formatTimer(secondsLeft)}</span>
          </div>

          <button
            type="button"
            onClick={() => void flushSyncQueue()}
            className="px-4 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 rounded"
          >
            Submit Test
          </button>
        </div>
      </header>

      {/* Main TCS iON / NTA Competitive Exam Split */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 items-start">
        {/* Left Question Panel with Candidate Roll-Number Diagonal Watermark */}
        <section
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl flex flex-col min-h-[560px]"
          style={{ backgroundImage: watermarkSvg, backgroundRepeat: 'repeat' }}
        >
          {/* Section Switcher */}
          <div className="px-5 py-3 border-b border-slate-200 flex items-center gap-2 overflow-x-auto bg-white/95 rounded-t-xl">
            {paper.sections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  const first = paper.questions.find((q) => q.sectionId === sec.id);
                  if (first) navigateTo(first);
                }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap ${
                  activeSectionId === sec.id
                    ? 'bg-[#0F294A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {sec.title}
              </button>
            ))}
          </div>

          {currentQuestion && (
            <>
              <div className="px-6 py-3 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600 bg-white/90">
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  Question {currentIdx + 1} of {paper.questions.length} · {currentQuestion.type}
                </span>
                <span className="font-mono tabular-nums">
                  +{currentQuestion.marks} / -{currentQuestion.negativeMarks}
                </span>
              </div>

              <div className="p-6 flex-1 space-y-6">
                <p className="text-base font-medium text-slate-900 leading-relaxed">
                  {currentQuestion.promptMarkdown}
                </p>

                {currentQuestion.type === 'NUMERICAL' ? (
                  <input
                    type="number"
                    step="any"
                    value={currentRecord?.numericalResponse ?? ''}
                    onChange={(e) => {
                      const val = e.target.value === '' ? null : Number(e.target.value);
                      persistQuestionMutation((rec) => ({
                        ...rec,
                        numericalResponse: val,
                        paletteState: val !== null ? 'ANSWERED' : 'NOT_ANSWERED',
                      }));
                    }}
                    placeholder="Enter numerical answer"
                    className="w-64 px-4 py-2.5 text-sm font-mono border border-slate-300 rounded-lg bg-white"
                  />
                ) : currentQuestion.type === 'CODING' ? (
                  <textarea
                    rows={10}
                    value={currentRecord?.codingSource ?? ''}
                    onChange={(e) =>
                      persistQuestionMutation((rec) => ({
                        ...rec,
                        codingSource: e.target.value,
                        paletteState: e.target.value.trim() ? 'ANSWERED' : 'NOT_ANSWERED',
                      }))
                    }
                    className="w-full p-4 text-xs font-mono border border-slate-300 rounded-lg bg-slate-950 text-slate-100"
                  />
                ) : (
                  <div className="space-y-3">
                    {currentQuestion.options.map((opt) => {
                      const selected = currentRecord?.selectedOptionIds.includes(opt.id) ?? false;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleOptionToggle(opt.id)}
                          className={`w-full text-left p-4 rounded-lg border flex items-start gap-3 transition-colors ${
                            selected
                              ? 'bg-blue-50/80 border-[#0F294A] ring-1 ring-[#0F294A]'
                              : 'bg-white/90 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`w-6 h-6 flex items-center justify-center text-xs font-mono font-semibold border shrink-0 ${
                              currentQuestion.type === 'MCQ_SINGLE' ? 'rounded-full' : 'rounded'
                            } ${
                              selected
                                ? 'bg-[#0F294A] text-white border-[#0F294A]'
                                : 'bg-white text-slate-700 border-slate-300'
                            }`}
                          >
                            {opt.label}
                          </span>
                          <span className="text-sm text-slate-800">{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="px-6 py-4 border-t border-slate-200 bg-white/95 rounded-b-xl flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      persistQuestionMutation((rec) => ({
                        ...rec,
                        selectedOptionIds: [],
                        numericalResponse: null,
                        paletteState: 'NOT_ANSWERED',
                      }))
                    }
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
                  >
                    Clear Response
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      persistQuestionMutation((rec) => {
                        const hasAnswer =
                          rec.selectedOptionIds.length > 0 || rec.numericalResponse !== null;
                        return {
                          ...rec,
                          paletteState: hasAnswer ? 'ANSWERED_AND_MARKED' : 'MARKED_FOR_REVIEW',
                        };
                      });
                      const next = paper.questions[currentIdx + 1];
                      if (next) navigateTo(next);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-purple-900 bg-purple-50 border border-purple-300 rounded-lg hover:bg-purple-100"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    Mark for Review &amp; Next
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIdx <= 0}
                    onClick={() => navigateTo(paper.questions[currentIdx - 1])}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = paper.questions[currentIdx + 1];
                      if (next) navigateTo(next);
                    }}
                    className="inline-flex items-center gap-1 px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#163864]"
                  >
                    Save &amp; Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Right Color-Coded Question Palette */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Question Palette</h2>

          <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded bg-emerald-600 text-white font-mono flex items-center justify-center tabular-nums">
                {paletteCounts.ANSWERED}
              </span>
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded bg-red-50 text-red-800 border border-red-300 font-mono flex items-center justify-center tabular-nums">
                {paletteCounts.NOT_ANSWERED}
              </span>
              <span>Not Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded bg-purple-600 text-white font-mono flex items-center justify-center tabular-nums">
                {paletteCounts.MARKED_FOR_REVIEW}
              </span>
              <span>Marked Review</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded bg-slate-100 text-slate-700 border border-slate-300 font-mono flex items-center justify-center tabular-nums">
                {paletteCounts.NOT_VISITED}
              </span>
              <span>Not Visited</span>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 grid grid-cols-5 gap-2">
            {paper.questions.map((q, idx) => {
              const st = responses[q.id]?.paletteState ?? 'NOT_VISITED';
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => navigateTo(q)}
                  className={`h-9 rounded-lg border font-mono text-xs font-semibold tabular-nums ${
                    PALETTE_CLASSES[st]
                  } ${q.id === currentQuestion?.id ? 'ring-2 ring-offset-1 ring-[#0F294A]' : ''}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Proctoring / Fullscreen Enforcement Modal */}
      {(proctorAlert || requiresFullscreen) && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white border border-red-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-base font-bold text-slate-900">Proctoring Integrity Warning</h3>
            </div>
            <p className="text-sm text-slate-700">
              {proctorAlert || 'Fullscreen lockdown is mandatory for this delivery mode.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setProctorAlert(null);
                if (document.documentElement.requestFullscreen) {
                  document.documentElement.requestFullscreen().catch(() => {});
                }
                setRequiresFullscreen(false);
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-white bg-[#0F294A] rounded-lg"
            >
              <Maximize2 className="w-4 h-4" />
              Resume Fullscreen Assessment
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
