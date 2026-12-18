import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileUp, Plus, Search, Trash2, X } from 'lucide-react';
import {
  bulkCreateQuestions,
  createQuestion,
  deleteQuestion,
  fetchExamQuestions,
} from '../../lib/assessmentService';
import type {
  DifficultyLevel,
  Exam,
  Question,
  QuestionOption,
  QuestionType,
} from '../../types/assessment';

interface QuestionBankProps {
  exams: Exam[];
  selectedExamId: string | null;
  onSelectExamId: (id: string) => void;
}

const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  [
    {
      type: 'mcq',
      prompt: 'If 12 machines produce 144 units in 4 hours, how many units do 8 machines produce in 5 hours?',
      options: ['110 units', '120 units', '132 units', '140 units'],
      correctIndices: [1],
      marks: 4,
      negativeMarks: 1,
      difficulty: 'medium',
    },
  ],
  null,
  2
);

export const QuestionBank: React.FC<QuestionBankProps> = ({
  exams,
  selectedExamId,
  onSelectExamId,
}) => {
  const activeExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) ?? exams[0] ?? null,
    [exams, selectedExamId]
  );

  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);
  const [sectionFilter, setSectionFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);

  // Form state
  const [sectionId, setSectionId] = useState<string>('');
  const [qType, setQType] = useState<QuestionType>('mcq');
  const [prompt, setPrompt] = useState('');
  const [options, setOptions] = useState<QuestionOption[]>([
    { id: 'a', text: '' },
    { id: 'b', text: '' },
    { id: 'c', text: '' },
    { id: 'd', text: '' },
  ]);
  const [correctIds, setCorrectIds] = useState<string[]>(['a']);
  const [marks, setMarks] = useState(4);
  const [negativeMarks, setNegativeMarks] = useState(1);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Bulk JSON state
  const [bulkJson, setBulkJson] = useState(SAMPLE_JSON_TEMPLATE);
  const [bulkSectionId, setBulkSectionId] = useState('');
  const [bulkError, setBulkError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeExam) {
      setQuestions([]);
      return;
    }
    setSectionId(activeExam.sections[0]?.id ?? '');
    setBulkSectionId(activeExam.sections[0]?.id ?? '');
    setSectionFilter('all');

    let mounted = true;
    setLoading(true);
    fetchExamQuestions(activeExam.id)
      .then((list) => {
        if (mounted) setQuestions(list);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeExam?.id]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (sectionFilter !== 'all' && q.sectionId !== sectionFilter) return false;
      if (searchTerm.trim()) {
        const needle = searchTerm.toLowerCase();
        if (!q.prompt.toLowerCase().includes(needle)) return false;
      }
      return true;
    });
  }, [questions, sectionFilter, searchTerm]);

  const toggleCorrectOption = (optId: string) => {
    if (qType === 'mcq') {
      setCorrectIds([optId]);
    } else {
      setCorrectIds((prev) =>
        prev.includes(optId)
          ? prev.length > 1
            ? prev.filter((id) => id !== optId)
            : prev
          : [...prev, optId]
      );
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExam) return;
    const filledOptions = options.filter((o) => o.text.trim().length > 0);
    if (filledOptions.length < 2) {
      setErrorMsg('Provide at least 2 non-empty answer options.');
      return;
    }
    const validCorrect = correctIds.filter((id) => filledOptions.some((o) => o.id === id));
    if (validCorrect.length === 0) {
      setErrorMsg('Select at least 1 correct option.');
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    try {
      await createQuestion(activeExam, {
        sectionId: sectionId || activeExam.sections[0].id,
        type: qType,
        prompt: prompt.trim(),
        options: filledOptions,
        correctOptionIds: validCorrect,
        marks,
        negativeMarks,
        difficulty,
        orderIndex: questions.length,
      });
      const updated = await fetchExamQuestions(activeExam.id);
      setQuestions(updated);
      setPrompt('');
      setOptions([
        { id: 'a', text: '' },
        { id: 'b', text: '' },
        { id: 'c', text: '' },
        { id: 'd', text: '' },
      ]);
      setCorrectIds(['a']);
      setShowCreateForm(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save question.');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExam) return;
    setBulkError(null);

    try {
      const parsed = JSON.parse(bulkJson);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        setBulkError('JSON must be a non-empty array of question objects.');
        return;
      }

      const letters = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
      const mapped = parsed.map((item, idx) => {
        if (!item.prompt || !Array.isArray(item.options) || item.options.length < 2) {
          throw new Error(`Item #${idx + 1} requires a prompt and at least 2 options.`);
        }
        const opts: QuestionOption[] = item.options.slice(0, 8).map((txt: unknown, oIdx: number) => ({
          id: letters[oIdx],
          text: String(txt).trim(),
        }));
        const rawIndices: number[] = Array.isArray(item.correctIndices)
          ? item.correctIndices
          : [0];
        const correctOptionIds = rawIndices
          .map((i) => letters[Number(i)])
          .filter((id) => opts.some((o) => o.id === id));

        return {
          sectionId: bulkSectionId || activeExam.sections[0].id,
          type: (item.type === 'msq' ? 'msq' : 'mcq') as QuestionType,
          prompt: String(item.prompt).trim(),
          options: opts,
          correctOptionIds: correctOptionIds.length > 0 ? correctOptionIds : [opts[0].id],
          marks: Number(item.marks) || 4,
          negativeMarks: Number(item.negativeMarks) || 0,
          difficulty: (['easy', 'medium', 'hard'].includes(item.difficulty)
            ? item.difficulty
            : 'medium') as DifficultyLevel,
          orderIndex: questions.length + idx,
        };
      });

      setSaving(true);
      await bulkCreateQuestions(activeExam, mapped);
      const updated = await fetchExamQuestions(activeExam.id);
      setQuestions(updated);
      setShowBulkModal(false);
    } catch (err) {
      setBulkError(err instanceof Error ? err.message : 'Invalid JSON structure.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (qId: string) => {
    if (!activeExam) return;
    await deleteQuestion(activeExam, qId);
    setQuestions((prev) => prev.filter((q) => q.id !== qId));
  };

  if (!activeExam) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          No Exam Selected
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Create an exam in the Exam Builder before adding questions.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Question Bank
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Author Single-Choice (MCQ) and Multi-Select (MSQ) items with section tags and negative marking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setBulkError(null);
              setShowBulkModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <FileUp className="w-4 h-4" />
            Bulk Import JSON
          </button>
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setShowCreateForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Question
          </button>
        </div>
      </div>

      {/* Exam & Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-4">
        <div className="min-w-[240px] flex-1">
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Target Assessment
          </label>
          <select
            value={activeExam.id}
            onChange={(e) => onSelectExamId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title} ({ex.accessCode})
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[180px]">
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Section Filter
          </label>
          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="all">All Sections ({questions.length})</option>
            {activeExam.sections.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.title}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[220px] flex-1">
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Search Prompt
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter question text..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* Create Question Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateQuestion}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              New Question Item
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Section</label>
              <select
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {activeExam.sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select
                value={qType}
                onChange={(e) => {
                  const next = e.target.value as QuestionType;
                  setQType(next);
                  if (next === 'mcq' && correctIds.length > 1) {
                    setCorrectIds([correctIds[0]]);
                  }
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="mcq">Single Choice (MCQ)</option>
                <option value="msq">Multi-Select (MSQ)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Marks / Negative
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0.5}
                  max={100}
                  step={0.5}
                  value={marks}
                  onChange={(e) => setMarks(Number(e.target.value) || 1)}
                  className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  title="Positive marks"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.25}
                  value={negativeMarks}
                  onChange={(e) => setNegativeMarks(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  title="Negative penalty"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Question Prompt
            </label>
            <textarea
              required
              rows={3}
              maxLength={2000}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Enter clear, unambiguous question statement..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">
                Answer Options ({qType === 'mcq' ? 'Select 1 correct' : 'Select all correct'})
              </span>
            </div>
            {options.map((opt, idx) => {
              const checked = correctIds.includes(opt.id);
              return (
                <div key={opt.id} className="flex items-center gap-3">
                  <input
                    type={qType === 'mcq' ? 'radio' : 'checkbox'}
                    name="correctOption"
                    checked={checked}
                    onChange={() => toggleCorrectOption(opt.id)}
                    className="w-4 h-4 accent-[#0F294A] shrink-0"
                    aria-label={`Mark option ${opt.id.toUpperCase()} correct`}
                  />
                  <span className="w-6 text-xs font-mono text-slate-500 uppercase">
                    {opt.id}.
                  </span>
                  <input
                    type="text"
                    required={idx < 2}
                    value={opt.text}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx] = { ...opt, text: e.target.value };
                      setOptions(next);
                    }}
                    placeholder={`Option ${opt.id.toUpperCase()}`}
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Question'}
            </button>
          </div>
        </form>
      )}

      {/* Bulk JSON Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleBulkImport}
            className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Bulk Import Questions (JSON)
              </h3>
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {bulkError && (
              <div className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {bulkError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Section
              </label>
              <select
                value={bulkSectionId}
                onChange={(e) => setBulkSectionId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {activeExam.sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Questions JSON Array
              </label>
              <textarea
                rows={10}
                value={bulkJson}
                onChange={(e) => setBulkJson(e.target.value)}
                className="w-full p-3 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Importing...' : 'Import Questions'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Question List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="font-display font-semibold text-slate-900">No matching questions</p>
          <p className="text-sm text-slate-600 mt-1">
            Add questions manually or use Bulk JSON Import to populate this exam.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredQuestions.map((q, idx) => {
            const secTitle =
              activeExam.sections.find((s) => s.id === q.sectionId)?.title || q.sectionId;
            return (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-6"
              >
                <div className="space-y-2.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      Q{idx + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{secTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.type === 'mcq' ? 'Single Choice' : 'Multi-Select'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      +{q.marks} / -{q.negativeMarks} marks
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{q.difficulty}</span>
                  </div>

                  <p className="text-sm font-medium text-slate-900 leading-relaxed">{q.prompt}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {q.options.map((opt) => {
                      const isCorrect = q.correctOptionIds.includes(opt.id);
                      return (
                        <div
                          key={opt.id}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border ${
                            isCorrect
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-medium'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          {isCorrect && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                          <span className="font-mono uppercase">{opt.id}.</span>
                          <span>{opt.text}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(q.id)}
                  className="p-2 text-slate-400 hover:text-red-600 rounded-lg shrink-0 cursor-pointer"
                  aria-label="Delete question"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
