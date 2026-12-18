import React, { useRef } from 'react';
import { ArrowRight, CheckCircle2, FileCode2, RotateCcw, ShieldAlert, Upload } from 'lucide-react';
import type { Attempt, Exam } from '../../types/assessment';

interface AdminOverviewProps {
  exams: Exam[];
  attempts: Attempt[];
  isDemoMode?: boolean;
  onResetDemo?: () => void;
  logoUrl: string;
  hasCustomLogo: boolean;
  onUpdateLogoUrl: (nextUrl: string | null) => void;
  onGoToExams: () => void;
  onGoToAudit: () => void;
  onGoToRepo?: () => void;
  onLaunchCandidatePortal: () => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  exams,
  attempts,
  isDemoMode = false,
  onResetDemo,
  logoUrl,
  hasCustomLogo,
  onUpdateLogoUrl,
  onGoToExams,
  onGoToAudit,
  onGoToRepo,
  onLaunchCandidatePortal,
}) => {
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };
  const publishedCount = exams.filter((e) => e.status === 'published').length;
  const totalQuestions = exams.reduce((sum, e) => sum + (e.questionCount || 0), 0);
  const flaggedAttempts = attempts.filter((a) => a.violationCount > 0).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Assessment Operations Overview
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Real-time summary of published examinations, item banks, and proctored candidate sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isDemoMode && onResetDemo && (
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo Data
            </button>
          )}
          <button
            type="button"
            onClick={onLaunchCandidatePortal}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] transition-colors whitespace-nowrap cursor-pointer"
          >
            Preview Candidate Exam Portal
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {isDemoMode && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Client Demo Walkthrough Ready
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pre-loaded with 4 exams (<span className="font-mono">NTART2026</span>,{' '}
              <span className="font-mono">IBTCERT26</span>,{' '}
              <span className="font-mono">AIRMOCK26</span>,{' '}
              <span className="font-mono">CAMPUS26</span>) and 3 audited candidate sessions. Changes
              persist in memory during this session; connect Google Cloud in the sidebar to save to Firestore.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onGoToAudit}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              Inspect Proctoring Audit
            </button>
            <button
              type="button"
              onClick={onGoToExams}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              Open Exam Builder
            </button>
            {onGoToRepo && (
              <button
                type="button"
                onClick={onGoToRepo}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                Inspect Starter Repo
              </button>
            )}
          </div>
        </div>
      )}

      {/* 4 KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Published Exams</div>
          <div className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-2">
            {publishedCount}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {exams.length} total configured
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Question Bank Items</div>
          <div className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-2">
            {totalQuestions}
          </div>
          <div className="text-xs text-slate-500 mt-1">MCQ &amp; MSQ items</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Candidate Attempts</div>
          <div className="font-mono text-3xl font-semibold text-slate-900 tabular-nums mt-2">
            {attempts.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {isDemoMode ? 'Interactive demo session' : 'Persisted in Firestore'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Flagged Proctoring Sessions</div>
          <div
            className={`font-mono text-3xl font-semibold tabular-nums mt-2 ${
              flaggedAttempts > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {flaggedAttempts}
          </div>
          <div className="text-xs text-slate-500 mt-1">Tab-switch or fullscreen alerts</div>
        </div>
      </div>

      {/* Two-Column Operational Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Recent Candidate Sessions
            </h2>
            <button
              type="button"
              onClick={onGoToAudit}
              className="text-xs font-medium text-[#0F294A] hover:underline cursor-pointer"
            >
              View All Audit Logs
            </button>
          </div>
          {attempts.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-900">No candidate attempts yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Switch to the Candidate Portal to test-drive a published assessment with strict lockdown.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {attempts.slice(0, 5).map((att) => (
                <div
                  key={att.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 truncate">
                      {att.candidateName} · <span className="font-mono text-xs">{att.candidateRollNo}</span>
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">{att.examTitle}</div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-xs tabular-nums text-slate-700">
                      {att.status === 'in_progress' ? 'Live' : `${att.score}/${att.maxScore}`}
                    </span>
                    {att.violationCount > 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        {att.violationCount}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Clean
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 mb-2">
              Safe Exam Browser &amp; Lockdown Readiness
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every published assessment supports built-in browser fullscreen lockdown, webcam
              proctoring, and downloadable <span className="font-mono">.seb</span> configuration
              profiles for native Safe Exam Browser kiosks.
            </p>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Clipboard &amp; DevTools Guard</span>
              <span className="font-semibold text-emerald-700">Active</span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Visibility &amp; Focus Strike Monitor</span>
              <span className="font-semibold text-emerald-700">Active</span>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>SEB Apple Plist XML Exporter</span>
              <span className="font-semibold text-emerald-700">Ready</span>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-full overflow-hidden border border-slate-200 bg-white shrink-0 inline-flex items-center justify-center">
                  <img
                    src={logoUrl}
                    alt="Versatile Ants brand mark"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center scale-[1.15]"
                  />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    Versatile Ants Brand Logo
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {hasCustomLogo ? 'Custom logo active' : 'Default emblem active'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  <Upload className="w-3 h-3" />
                  Upload
                </button>
                {hasCustomLogo && (
                  <button
                    type="button"
                    onClick={() => onUpdateLogoUrl(null)}
                    className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-300 rounded-md cursor-pointer"
                    title="Reset to default logo"
                    aria-label="Reset to default logo"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onGoToExams}
              className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-medium text-[#0F294A] bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <FileCode2 className="w-4 h-4" />
              Manage Exams &amp; Export .seb
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
