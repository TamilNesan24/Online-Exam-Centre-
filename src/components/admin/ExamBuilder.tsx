import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Download,
  Link2,
  Play,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  createExam,
  deleteExam,
  sanitizeAccessCode,
  updateExam,
} from '../../lib/assessmentService';
import { downloadSebConfig } from '../../lib/sebGenerator';
import {
  DELIVERY_MODE_META,
  type DeliveryMode,
  type Exam,
  type ExamSection,
  type ExamStatus,
} from '../../types/assessment';

interface ExamBuilderProps {
  user: User | null;
  exams: Exam[];
  onSelectExamForQuestions: (examId: string) => void;
  onPreviewExamAsCandidate: (exam: Exam) => void;
}

interface ExamDraftState {
  id?: string;
  title: string;
  description: string;
  accessCode: string;
  status: ExamStatus;
  durationMinutes: number;
  passingPercent: number;
  sections: ExamSection[];
  deliveryMode: DeliveryMode;
  requireSeb: boolean;
  sebConfigKeyHash: string;
  requireFullscreen: boolean;
  requireWebcam: boolean;
  maxViolations: number;
  allowReview: boolean;
  randomizeQuestions: boolean;
  enableCalculator: boolean;
  enableScratchpad: boolean;
}

const emptyDraft = (): ExamDraftState => ({
  title: '',
  description: '',
  accessCode: `EXM${Math.floor(1000 + Math.random() * 9000)}`,
  status: 'draft',
  durationMinutes: 45,
  passingPercent: 50,
  sections: [
    { id: 'sec_1', title: 'Quantitative Aptitude', description: 'Numerical reasoning' },
    { id: 'sec_2', title: 'Logical Reasoning', description: 'Analytical puzzles' },
  ],
  deliveryMode: 'CORPORATE_PROCTORED',
  requireSeb: false,
  sebConfigKeyHash: '',
  requireFullscreen: true,
  requireWebcam: true,
  maxViolations: 3,
  allowReview: true,
  randomizeQuestions: true,
  enableCalculator: true,
  enableScratchpad: true,
});

export const ExamBuilder: React.FC<ExamBuilderProps> = ({
  user,
  exams,
  onSelectExamForQuestions,
  onPreviewExamAsCandidate,
}) => {
  const [editing, setEditing] = useState<ExamDraftState | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedExamId, setCopiedExamId] = useState<string | null>(null);

  const handleCopyExamLink = async (exam: Exam) => {
    const shareUrl = `${window.location.origin}/?examCode=${encodeURIComponent(exam.accessCode)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedExamId(exam.id);
      window.setTimeout(() => setCopiedExamId(null), 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const openEdit = (exam: Exam) => {
    setFormError(null);
    setEditing({
      id: exam.id,
      title: exam.title,
      description: exam.description,
      accessCode: exam.accessCode,
      status: exam.status,
      durationMinutes: exam.durationMinutes,
      passingPercent: exam.passingPercent,
      sections: exam.sections.map((s) => ({ ...s })),
      deliveryMode: exam.securityConfig.deliveryMode ?? 'CORPORATE_PROCTORED',
      requireSeb: exam.securityConfig.requireSeb ?? false,
      sebConfigKeyHash: exam.securityConfig.sebConfigKeyHash ?? '',
      requireFullscreen: exam.securityConfig.requireFullscreen,
      requireWebcam: exam.securityConfig.requireWebcam,
      maxViolations: exam.securityConfig.maxViolations,
      allowReview: exam.securityConfig.allowReview,
      randomizeQuestions: exam.securityConfig.randomizeQuestions ?? true,
      enableCalculator: exam.securityConfig.enableCalculator ?? true,
      enableScratchpad: exam.securityConfig.enableScratchpad ?? true,
    });
  };

  const handleAddSection = () => {
    if (!editing || editing.sections.length >= 20) return;
    const nextIdx = editing.sections.length + 1;
    setEditing({
      ...editing,
      sections: [
        ...editing.sections,
        {
          id: `sec_${Date.now().toString(36)}`,
          title: `Section ${nextIdx}`,
          description: '',
        },
      ],
    });
  };

  const handleRemoveSection = (sectionId: string) => {
    if (!editing || editing.sections.length <= 1) return;
    setEditing({
      ...editing,
      sections: editing.sections.filter((s) => s.id !== sectionId),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editing.title.trim().length < 3) {
      setFormError('Exam title must be at least 3 characters.');
      return;
    }
    if (editing.sections.some((s) => s.title.trim().length === 0)) {
      setFormError('Every section must have a title.');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        title: editing.title.trim(),
        description: editing.description.trim(),
        accessCode: sanitizeAccessCode(editing.accessCode),
        status: editing.status,
        durationMinutes: editing.durationMinutes,
        passingPercent: editing.passingPercent,
        sections: editing.sections.map((s) => ({
          id: s.id,
          title: s.title.trim(),
          description: s.description.trim(),
        })),
        securityConfig: {
          deliveryMode: editing.deliveryMode,
          requireSeb: editing.requireSeb,
          sebConfigKeyHash: editing.sebConfigKeyHash.trim(),
          requireFullscreen: editing.requireFullscreen,
          requireWebcam: editing.requireWebcam,
          maxViolations: editing.maxViolations,
          allowReview: editing.allowReview,
          randomizeQuestions: editing.randomizeQuestions,
          enableCalculator: editing.enableCalculator,
          enableScratchpad: editing.enableScratchpad,
        },
      };

      if (editing.id) {
        const target = exams.find((x) => x.id === editing.id);
        if (target) {
          await updateExam(target, payload);
        }
      } else {
        await createExam(user, payload);
      }
      setEditing(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save exam.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (examId: string) => {
    setSaving(true);
    try {
      await deleteExam(examId);
      setConfirmDeleteId(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Exams &amp; Lockdown Configurator
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Author sectioned assessments, configure proctoring strike limits, and export Safe Exam Browser files.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setEditing(emptyDraft());
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Exam
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {editing.id ? 'Edit Assessment Configuration' : 'Create New Assessment'}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Assessment Title
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder="e.g., Graduate Technical Screening 2026"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Access Code (Uppercase Alphanumeric)
              </label>
              <input
                type="text"
                required
                maxLength={32}
                value={editing.accessCode}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    accessCode: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
                  })
                }
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Instructions &amp; Summary
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="Brief candidate overview and marking scheme details"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Duration (Minutes)
              </label>
              <input
                type="number"
                min={1}
                max={360}
                value={editing.durationMinutes}
                onChange={(e) =>
                  setEditing({ ...editing, durationMinutes: Number(e.target.value) || 1 })
                }
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Passing Threshold (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={editing.passingPercent}
                onChange={(e) =>
                  setEditing({ ...editing, passingPercent: Number(e.target.value) || 0 })
                }
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Publication Status
              </label>
              <select
                value={editing.status}
                onChange={(e) =>
                  setEditing({ ...editing, status: e.target.value as ExamStatus })
                }
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                <option value="draft">Draft (Admin Only)</option>
                <option value="published">Published (Candidate Ready)</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          {/* Sections */}
          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Assessment Sections ({editing.sections.length})
              </h3>
              <button
                type="button"
                onClick={handleAddSection}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F294A] border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Section
              </button>
            </div>
            <div className="space-y-2.5">
              {editing.sections.map((sec, idx) => (
                <div key={sec.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-5">
                    <input
                      type="text"
                      required
                      value={sec.title}
                      onChange={(e) => {
                        const next = [...editing.sections];
                        next[idx] = { ...sec, title: e.target.value };
                        setEditing({ ...editing, sections: next });
                      }}
                      placeholder="Section title"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="md:col-span-6">
                    <input
                      type="text"
                      value={sec.description}
                      onChange={(e) => {
                        const next = [...editing.sections];
                        next[idx] = { ...sec, description: e.target.value };
                        setEditing({ ...editing, sections: next });
                      }}
                      placeholder="Section focus description (optional)"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={editing.sections.length <= 1}
                      onClick={() => handleRemoveSection(sec.id)}
                      className="p-2 text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                      aria-label="Remove section"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Delivery Mode & Proctoring Policy */}
          <div className="border-t border-slate-200 pt-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Delivery Mode &amp; Lockdown Policy
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {DELIVERY_MODE_META[editing.deliveryMode].summary}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Platform Delivery Mode
                </label>
                <select
                  value={editing.deliveryMode}
                  onChange={(e) => {
                    const mode = e.target.value as DeliveryMode;
                    const preset = DELIVERY_MODE_META[mode].defaults;
                    setEditing({
                      ...editing,
                      deliveryMode: mode,
                      requireFullscreen: preset.requireFullscreen,
                      requireWebcam: preset.requireWebcam,
                      requireSeb: preset.requireSeb,
                      maxViolations: preset.maxViolations,
                      enableCalculator: preset.enableCalculator,
                      enableScratchpad: preset.enableScratchpad,
                    });
                  }}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {(Object.keys(DELIVERY_MODE_META) as DeliveryMode[]).map((mode) => (
                    <option key={mode} value={mode}>
                      {DELIVERY_MODE_META[mode].label}
                    </option>
                  ))}
                </select>
              </div>

              {(editing.deliveryMode === 'GOVT_SEB_LOCKDOWN' || editing.requireSeb) && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    SEB ConfigKeyHash (SHA-256 Hex)
                  </label>
                  <input
                    type="text"
                    maxLength={64}
                    value={editing.sebConfigKeyHash}
                    onChange={(e) =>
                      setEditing({ ...editing, sebConfigKeyHash: e.target.value.trim() })
                    }
                    placeholder="e3b0c44298fc1c149afbf4c8996fb924..."
                    className="w-full px-3.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.requireFullscreen}
                  onChange={(e) =>
                    setEditing({ ...editing, requireFullscreen: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0F294A]"
                />
                <span className="text-sm text-slate-800">Require Fullscreen</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.requireWebcam}
                  onChange={(e) =>
                    setEditing({ ...editing, requireWebcam: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0F294A]"
                />
                <span className="text-sm text-slate-800">Require Live Webcam</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.allowReview}
                  onChange={(e) =>
                    setEditing({ ...editing, allowReview: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0F294A]"
                />
                <span className="text-sm text-slate-800">Post-Submit Review</span>
              </label>

              <div className="p-2.5 border border-slate-200 rounded-lg flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700">Max Strikes</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={editing.maxViolations}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      maxViolations: Math.min(20, Math.max(1, Number(e.target.value) || 3)),
                    })
                  }
                  className="w-16 px-2 py-1 text-sm font-mono text-right border border-slate-300 rounded"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.randomizeQuestions}
                  onChange={(e) =>
                    setEditing({ ...editing, randomizeQuestions: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0F294A]"
                />
                <span className="text-sm text-slate-800">Shuffle Order &amp; Options</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.enableCalculator}
                  onChange={(e) =>
                    setEditing({ ...editing, enableCalculator: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0F294A]"
                />
                <span className="text-sm text-slate-800">In-Exam Calculator</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.enableScratchpad}
                  onChange={(e) =>
                    setEditing({ ...editing, enableScratchpad: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0F294A]"
                />
                <span className="text-sm text-slate-800">Rough Scratchpad</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Exam'}
            </button>
          </div>
        </form>
      )}

      {/* Exam List */}
      {exams.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900">
            No assessments configured yet
          </h3>
          <p className="text-sm text-slate-600 mt-1 mb-5">
            Create your first sectioned exam to begin adding questions and generating SEB launch files.
          </p>
          <button
            type="button"
            onClick={() => setEditing(emptyDraft())}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create First Exam
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {exams.map((exam) => (
            <div
              key={exam.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
            >
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span
                    className={`font-semibold ${
                      exam.status === 'published'
                        ? 'text-emerald-700'
                        : exam.status === 'draft'
                          ? 'text-amber-700'
                          : 'text-slate-500'
                    }`}
                  >
                    {exam.status === 'published'
                      ? 'Published'
                      : exam.status === 'draft'
                        ? 'Draft'
                        : 'Archived'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-700">Code: {exam.accessCode}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{exam.sections.length} Sections</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{exam.questionCount} Questions</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{exam.durationMinutes} min</span>
                </div>

                <h3 className="font-display text-lg font-semibold text-slate-900">
                  {exam.title}
                </h3>
                {exam.description && (
                  <p className="text-sm text-slate-600 leading-relaxed">{exam.description}</p>
                )}
                <p className="text-xs text-slate-500">
                  Mode:{' '}
                  <span className="font-mono text-slate-700">
                    {exam.securityConfig.deliveryMode ?? 'CORPORATE_PROCTORED'}
                  </span>{' '}
                  · {exam.securityConfig.requireFullscreen ? 'Fullscreen' : 'Standard'} ·{' '}
                  {exam.securityConfig.requireWebcam ? 'Webcam Required' : 'Webcam Optional'} · Max{' '}
                  <span className="font-mono tabular-nums">
                    {exam.securityConfig.maxViolations}
                  </span>{' '}
                  strikes · Pass <span className="font-mono tabular-nums">{exam.passingPercent}%</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectExamForQuestions(exam.id)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  Manage Questions
                </button>

                <button
                  type="button"
                  onClick={() => downloadSebConfig(exam)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .seb
                </button>

                {exam.status === 'published' && (
                  <button
                    type="button"
                    onClick={() => void handleCopyExamLink(exam)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                  >
                    {copiedExamId === exam.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Link Copied
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5" />
                        Copy Link
                      </>
                    )}
                  </button>
                )}

                {exam.status === 'published' && exam.questionCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onPreviewExamAsCandidate(exam)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Test Runner
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openEdit(exam)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 whitespace-nowrap cursor-pointer"
                >
                  Edit
                </button>

                {confirmDeleteId === exam.id ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleDelete(exam.id)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 whitespace-nowrap cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(exam.id)}
                    className="p-2 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                    aria-label={`Delete ${exam.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
