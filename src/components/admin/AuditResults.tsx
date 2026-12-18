import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Eye, Plus, Printer, Search, ShieldAlert, X } from 'lucide-react';
import { subscribeAttemptEvents } from '../../lib/assessmentService';
import type { Attempt, ProctoringEvent } from '../../types/assessment';

interface AuditResultsProps {
  attempts: Attempt[];
  onSeedSampleAttempt?: () => Promise<void>;
}

export const AuditResults: React.FC<AuditResultsProps> = ({ attempts, onSeedSampleAttempt }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'passed' | 'failed' | 'flagged'>('all');
  const [selectedAttempt, setSelectedAttempt] = useState<Attempt | null>(null);
  const [events, setEvents] = useState<ProctoringEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [seedingSample, setSeedingSample] = useState(false);

  const filteredAttempts = useMemo(() => {
    return attempts.filter((a) => {
      if (filterMode === 'passed' && !a.passed) return false;
      if (filterMode === 'failed' && (a.passed || a.status === 'in_progress')) return false;
      if (filterMode === 'flagged' && a.violationCount === 0) return false;
      if (searchTerm.trim()) {
        const needle = searchTerm.toLowerCase();
        const hit =
          a.candidateName.toLowerCase().includes(needle) ||
          a.candidateRollNo.toLowerCase().includes(needle) ||
          a.examTitle.toLowerCase().includes(needle);
        if (!hit) return false;
      }
      return true;
    });
  }, [attempts, filterMode, searchTerm]);

  useEffect(() => {
    if (!selectedAttempt) {
      setEvents([]);
      return;
    }
    setLoadingEvents(true);
    const unsub = subscribeAttemptEvents(
      selectedAttempt.id,
      setEvents,
      () => setLoadingEvents(false)
    );
    return () => unsub();
  }, [selectedAttempt?.id]);

  const exportCsv = () => {
    const header = [
      'Attempt ID',
      'Candidate Name',
      'Roll No',
      'Exam Title',
      'Status',
      'Score',
      'Max Score',
      'Passed',
      'Violations',
    ];
    const rows = filteredAttempts.map((a) => [
      a.id,
      `"${a.candidateName.replace(/"/g, '""')}"`,
      `"${a.candidateRollNo.replace(/"/g, '""')}"`,
      `"${a.examTitle.replace(/"/g, '""')}"`,
      a.status,
      a.score,
      a.maxScore,
      a.passed ? 'PASS' : 'FAIL',
      a.violationCount,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `versatile_ants_audit_results_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatTimestamp = (ts: unknown): string => {
    if (!ts) return '—';
    if (ts instanceof Date) return ts.toLocaleTimeString();
    if (typeof ts === 'object' && ts !== null && 'toDate' in ts) {
      return (ts as { toDate: () => Date }).toDate().toLocaleTimeString();
    }
    return '—';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Results &amp; Proctoring Audit Logs
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Inspect candidate scorecards, section breakdowns, and captured webcam violation evidence.
          </p>
        </div>
        <button
          type="button"
          disabled={filteredAttempts.length === 0}
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'all', label: 'All Attempts' },
              { id: 'passed', label: 'Passed' },
              { id: 'failed', label: 'Failed' },
              { id: 'flagged', label: 'Flagged Violations' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search candidate, roll no, or exam..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      {/* Attempts Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredAttempts.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-display font-semibold text-slate-900">No candidate attempts recorded</p>
            <p className="text-sm text-slate-600 mt-1">
              Attempts appear here in real time when candidates launch and submit assessments.
            </p>
            {onSeedSampleAttempt && attempts.length === 0 && (
              <button
                type="button"
                disabled={seedingSample}
                onClick={async () => {
                  setSeedingSample(true);
                  try {
                    await onSeedSampleAttempt();
                  } finally {
                    setSeedingSample(false);
                  }
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] disabled:opacity-60 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {seedingSample ? 'Generating Sample Session...' : 'Generate Sample Audit Session'}
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">Assessment</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Score</th>
                  <th className="py-3 px-4 text-right">Violations</th>
                  <th className="py-3 px-4 text-right">Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredAttempts.map((att) => (
                  <tr key={att.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div>{att.candidateName}</div>
                      <div className="text-xs font-normal text-slate-500">{att.candidateEmail}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700">
                      {att.candidateRollNo}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-[260px] truncate">
                      {att.examTitle}
                    </td>
                    <td className="py-3 px-4">
                      {att.status === 'in_progress' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                          In Progress
                        </span>
                      ) : att.passed ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Passed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {att.status === 'auto_submitted' ? 'Auto-Submitted' : 'Did Not Pass'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      {att.status === 'in_progress' ? '—' : `${att.score} / ${att.maxScore}`}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      <span
                        className={
                          att.violationCount > 0 ? 'text-red-700 font-semibold' : 'text-slate-600'
                        }
                      >
                        {att.violationCount}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedAttempt(att)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F294A] border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Audit Detail Drawer Modal */}
      {selectedAttempt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Proctoring &amp; Scorecard Audit
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedAttempt.candidateName} · {selectedAttempt.candidateRollNo} ·{' '}
                  {selectedAttempt.examTitle}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Report
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedAttempt(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {/* Top identity & summary */}
              <div className="flex flex-col sm:flex-row gap-5 items-start">
                {selectedAttempt.referencePhotoDataUrl ? (
                  <img
                    src={selectedAttempt.referencePhotoDataUrl}
                    alt={`Reference photo of ${selectedAttempt.candidateName}`}
                    className="w-32 h-24 object-cover rounded-lg border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-32 h-24 rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center text-xs text-slate-500 shrink-0">
                    No Photo
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 flex-1 w-full">
                  <div>
                    <div className="text-xs text-slate-500">Total Score</div>
                    <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {selectedAttempt.score} / {selectedAttempt.maxScore}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Outcome</div>
                    <div className="text-sm font-semibold text-slate-900 mt-1">
                      {selectedAttempt.status === 'in_progress'
                        ? 'In Progress'
                        : selectedAttempt.passed
                          ? 'Passed'
                          : 'Failed'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Violations Logged</div>
                    <div className="font-mono text-lg font-semibold text-red-700 tabular-nums">
                      {selectedAttempt.violationCount}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section Breakdown */}
              {selectedAttempt.sectionScores.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-2.5">
                    Section Breakdown
                  </h3>
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="py-2.5 px-3">Section</th>
                          <th className="py-2.5 px-3 text-right">Correct</th>
                          <th className="py-2.5 px-3 text-right">Incorrect</th>
                          <th className="py-2.5 px-3 text-right">Unanswered</th>
                          <th className="py-2.5 px-3 text-right">Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {selectedAttempt.sectionScores.map((sec) => (
                          <tr key={sec.sectionId}>
                            <td className="py-2.5 px-3 font-medium text-slate-900">
                              {sec.sectionTitle}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700">
                              {sec.correctCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-red-700">
                              {sec.incorrectCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">
                              {sec.unansweredCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                              {sec.score} / {sec.maxScore}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Proctoring Credibility Breakdown & Timeline */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-2.5">
                  Session Credibility &amp; Proctoring Incident Log
                </h3>

                {!loadingEvents && events.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                    {(
                      [
                        {
                          label: 'Fullscreen Exits',
                          count: events.filter((e) => e.type === 'fullscreen_exit').length,
                        },
                        {
                          label: 'Tab Switches',
                          count: events.filter((e) => e.type === 'tab_switch').length,
                        },
                        {
                          label: 'Focus Losses',
                          count: events.filter((e) => e.type === 'window_blur').length,
                        },
                        {
                          label: 'Shortcut / Clipboard',
                          count: events.filter(
                            (e) => e.type === 'clipboard_attempt' || e.type === 'shortcut_blocked'
                          ).length,
                        },
                      ] as const
                    ).map((stat) => (
                      <div
                        key={stat.label}
                        className="p-3 bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <div className="text-[11px] text-slate-500">{stat.label}</div>
                        <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
                          {stat.count}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {loadingEvents ? (
                  <div className="h-20 bg-slate-100 rounded-lg animate-pulse" />
                ) : events.length === 0 ? (
                  <div className="p-4 border border-slate-200 rounded-lg text-sm text-slate-600">
                    Clean session — zero lockdown violations recorded.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {events.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-3.5 border border-slate-200 rounded-lg flex items-start justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs font-semibold text-red-700">
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                            <span className="uppercase">{ev.type.replace('_', ' ')}</span>
                            <span className="text-slate-400 font-normal">·</span>
                            <span className="font-mono text-slate-500 font-normal tabular-nums">
                              {formatTimestamp(ev.timestamp)}
                            </span>
                          </div>
                          <p className="text-sm text-slate-700">{ev.detail}</p>
                        </div>

                        {ev.snapshotDataUrl && (
                          <img
                            src={ev.snapshotDataUrl}
                            alt="Proctoring evidence frame"
                            className="w-24 h-18 object-cover rounded border border-slate-200 shrink-0"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
