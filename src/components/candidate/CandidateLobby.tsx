import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, FileText, Lock, ShieldCheck } from 'lucide-react';
import type { Attempt, Exam } from '../../types/assessment';

interface CandidateLobbyProps {
  publishedExams: Exam[];
  myAttempts: Attempt[];
  initialAccessCode?: string;
  onSelectExamForReadiness: (exam: Exam, rollNo: string) => void;
  onViewScorecard: (attempt: Attempt) => void;
}

export const CandidateLobby: React.FC<CandidateLobbyProps> = ({
  publishedExams,
  myAttempts,
  initialAccessCode = '',
  onSelectExamForReadiness,
  onViewScorecard,
}) => {
  const [accessCodeInput, setAccessCodeInput] = useState(initialAccessCode);
  const [rollNo, setRollNo] = useState('CAND-2026-041');
  const [lookupError, setLookupError] = useState<string | null>(null);

  useEffect(() => {
    if (initialAccessCode) {
      setAccessCodeInput(initialAccessCode);
    }
  }, [initialAccessCode]);

  const completedAttempts = useMemo(
    () => myAttempts.filter((a) => a.status !== 'in_progress'),
    [myAttempts]
  );

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const code = accessCodeInput.trim().toUpperCase();
    const matched = publishedExams.find((ex) => ex.accessCode.toUpperCase() === code);
    if (!matched) {
      setLookupError(`No published assessment found for access code "${code}".`);
      return;
    }
    if (matched.questionCount === 0) {
      setLookupError('This assessment does not have any questions configured yet.');
      return;
    }
    setLookupError(null);
    onSelectExamForReadiness(matched, rollNo.trim() || 'CAND-001');
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-8 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">
            Candidate Assessment Portal · Strict Web Lockdown
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Examination Lobby
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Verify your candidate roll number and launch an assigned assessment or enter an access code.
          </p>
        </div>
      </div>

      {/* Access Code Entry + Candidate Roll ID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleJoinByCode}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Lock className="w-4 h-4 text-[#0F294A]" />
            <span>Launch via Exam Access Code</span>
          </div>

          {lookupError && (
            <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {lookupError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Candidate Roll / Registration ID
            </label>
            <input
              type="text"
              required
              maxLength={64}
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              placeholder="e.g., CAND-2026-041"
              className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Exam Access Code
            </label>
            <input
              type="text"
              required
              maxLength={32}
              value={accessCodeInput}
              onChange={(e) => setAccessCodeInput(e.target.value.toUpperCase())}
              placeholder="e.g., NTART2026"
              className="w-full px-3.5 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] transition-colors cursor-pointer"
          >
            Proceed to System Readiness
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Available Published Assessments */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Available Published Assessments
          </h2>

          {publishedExams.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
              <p className="text-sm font-medium text-slate-900">No published assessments available</p>
              <p className="text-xs text-slate-500 mt-1">
                Publish an exam from the Admin Console to make it available to candidates.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {publishedExams.map((exam) => (
                <div
                  key={exam.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-medium text-slate-800">
                        {exam.accessCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{exam.sections.length} Sections</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{exam.questionCount} Questions</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        {exam.durationMinutes} min
                      </span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {exam.title}
                    </h3>
                    <p className="text-xs text-slate-600 line-clamp-2">{exam.description}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0F294A]" />
                      <span>
                        <span className="font-mono text-slate-700">
                          {exam.securityConfig.deliveryMode ?? 'CORPORATE_PROCTORED'}
                        </span>{' '}
                        · {exam.securityConfig.requireFullscreen ? 'Fullscreen Lock' : 'Standard'} ·{' '}
                        {exam.securityConfig.requireWebcam ? 'Webcam Proctored' : 'No Webcam'} · Max{' '}
                        {exam.securityConfig.maxViolations} violations
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={exam.questionCount === 0}
                    onClick={() => onSelectExamForReadiness(exam, rollNo.trim() || 'CAND-001')}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Start Readiness Check
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Candidate Past Submissions */}
      {completedAttempts.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-slate-200">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Your Completed Assessments
          </h2>
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {completedAttempts.map((att) => (
              <div
                key={att.id}
                className="p-4 flex flex-wrap items-center justify-between gap-4 text-sm"
              >
                <div className="space-y-0.5">
                  <div className="font-medium text-slate-900">{att.examTitle}</div>
                  <div className="text-xs text-slate-500">
                    Roll No: <span className="font-mono">{att.candidateRollNo}</span> · Violations:{' '}
                    <span className="font-mono tabular-nums">{att.violationCount}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="font-mono font-semibold text-slate-900 tabular-nums">
                      {att.score} / {att.maxScore}
                    </div>
                    <div
                      className={`text-xs font-medium inline-flex items-center gap-1 ${
                        att.passed ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {att.passed ? 'Passed' : 'Not Passed'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onViewScorecard(att)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F294A] border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Scorecard
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
