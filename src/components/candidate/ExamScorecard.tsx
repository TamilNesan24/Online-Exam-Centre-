import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { fetchExamQuestions } from '../../lib/assessmentService';
import type { Attempt, Exam, Question } from '../../types/assessment';

interface ExamScorecardProps {
  attempt: Attempt;
  exam: Exam | null;
  onReturnToLobby: () => void;
}

export const ExamScorecard: React.FC<ExamScorecardProps> = ({
  attempt,
  exam,
  onReturnToLobby,
}) => {
  const [questions, setQuestions] = useState<Question[]>([]);

  const allowReview = exam?.securityConfig.allowReview ?? true;
  const pct =
    attempt.maxScore > 0 ? Math.round((attempt.score / attempt.maxScore) * 100) : 0;

  useEffect(() => {
    if (!allowReview) return;
    let mounted = true;
    fetchExamQuestions(attempt.examId).then((list) => {
      if (mounted) setQuestions(list);
    });
    return () => {
      mounted = false;
    };
  }, [attempt.examId, allowReview]);

  return (
    <div className="max-w-[1000px] mx-auto px-6 py-8 space-y-8">
      <button
        type="button"
        onClick={onReturnToLobby}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Candidate Lobby
      </button>

      {/* Receipt Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-7 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Official Submission Receipt · {attempt.candidateRollNo}
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
              {attempt.examTitle}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Candidate: {attempt.candidateName} · Status:{' '}
              {attempt.status === 'auto_submitted'
                ? 'Auto-Submitted (Time / Strike Limit)'
                : 'Submitted'}
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold border ${
              attempt.passed
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            {attempt.passed ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Passed Assessment
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4" />
                Below Passing Threshold
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
          <div>
            <div className="text-xs text-slate-500">Net Score</div>
            <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {attempt.score} / {attempt.maxScore}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Percentage</div>
            <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {pct}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Lockdown Violations</div>
            <div
              className={`font-mono text-2xl font-bold tabular-nums mt-1 ${
                attempt.violationCount > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {attempt.violationCount}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Integrity Status</div>
            <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 mt-2">
              <ShieldCheck className="w-4 h-4 text-[#0F294A]" />
              Verified Log
            </div>
          </div>
        </div>

        {/* Section Breakdown */}
        {attempt.sectionScores.length > 0 && (
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-2.5 px-4">Section</th>
                  <th className="py-2.5 px-4 text-right">Correct</th>
                  <th className="py-2.5 px-4 text-right">Incorrect</th>
                  <th className="py-2.5 px-4 text-right">Unanswered</th>
                  <th className="py-2.5 px-4 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {attempt.sectionScores.map((sec) => (
                  <tr key={sec.sectionId}>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{sec.sectionTitle}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                      {sec.correctCount}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-red-700">
                      {sec.incorrectCount}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500">
                      {sec.unansweredCount}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {sec.score} / {sec.maxScore}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Question-by-Question Review */}
      {allowReview && questions.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Response &amp; Answer Key Review
          </h2>
          {questions.map((q, idx) => {
            const resp = attempt.responses[q.id];
            const selected = resp?.selectedOptionIds ?? [];
            const sortedSel = [...selected].sort();
            const sortedCor = [...q.correctOptionIds].sort();
            const isCorrect =
              sortedSel.length === sortedCor.length &&
              sortedSel.every((v, i) => v === sortedCor[i]);
            return (
              <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    Question {idx + 1}
                  </span>
                  <span
                    className={`font-semibold ${
                      selected.length === 0
                        ? 'text-slate-500'
                        : isCorrect
                          ? 'text-emerald-700'
                          : 'text-red-700'
                    }`}
                  >
                    {selected.length === 0
                      ? 'Unanswered (0)'
                      : isCorrect
                        ? `Correct (+${q.marks})`
                        : `Incorrect (-${q.negativeMarks})`}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-900">{q.prompt}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => {
                    const isRight = q.correctOptionIds.includes(opt.id);
                    const wasChosen = selected.includes(opt.id);
                    return (
                      <div
                        key={opt.id}
                        className={`px-3 py-2 rounded-lg text-xs border flex items-center justify-between gap-2 ${
                          isRight
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-medium'
                            : wasChosen
                              ? 'bg-red-50 border-red-200 text-red-900'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <span>
                          <strong className="font-mono uppercase mr-1.5">{opt.id}.</strong>
                          {opt.text}
                        </span>
                        <span className="text-[11px] shrink-0">
                          {isRight ? 'Correct' : wasChosen ? 'Selected' : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
