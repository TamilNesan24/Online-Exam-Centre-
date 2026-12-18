import React, { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  BookOpen,
  ClipboardCheck,
  Code2,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingView } from './components/LandingView';
import { TopBar, type WorkspaceSection } from './components/TopBar';
import { AdminOverview } from './components/admin/AdminOverview';
import { AuditResults } from './components/admin/AuditResults';
import { ExamBuilder } from './components/admin/ExamBuilder';
import { QuestionBank } from './components/admin/QuestionBank';
import { StarterRepoExplorer } from './components/admin/StarterRepoExplorer';
import { CandidateLobby } from './components/candidate/CandidateLobby';
import { ExamRunner } from './components/candidate/ExamRunner';
import { ExamScorecard } from './components/candidate/ExamScorecard';
import { ReadinessCheck } from './components/candidate/ReadinessCheck';
import {
  createAttempt,
  createSampleLiveAttempt,
  ensureUserProfile,
  fetchExamQuestions,
  seedSampleAssessmentsIfNeeded,
} from './lib/assessmentService';
import { demoStore } from './lib/demoStore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import type { Attempt, Exam, Question } from './types/assessment';

const DEFAULT_LOGO_URL = '/assets/aistudio/image_c02d27a0.png';
const LOGO_STORAGE_KEY = 'versatile_ants_custom_logo';

type CandidateStage = 'lobby' | 'readiness' | 'running' | 'scorecard';

function MainApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(LOGO_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const activeLogoUrl = customLogoUrl || DEFAULT_LOGO_URL;

  const handleUpdateLogoUrl = (nextUrl: string | null) => {
    setCustomLogoUrl(nextUrl);
    try {
      if (nextUrl) {
        window.localStorage.setItem(LOGO_STORAGE_KEY, nextUrl);
      } else {
        window.localStorage.removeItem(LOGO_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  };
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const initialCode = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('examCode') || '').toUpperCase();
  }, []);

  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    const hasCode = Boolean(initialCode);
    demoStore.active = hasCode;
    return hasCode;
  });
  const [demoTick, setDemoTick] = useState(0);

  const [activeSection, setActiveSection] = useState<WorkspaceSection>(
    initialCode ? 'candidate' : 'overview'
  );
  const [demoLaunchCode, setDemoLaunchCode] = useState<string>(initialCode);
  const [selectedExamIdForQuestions, setSelectedExamIdForQuestions] = useState<string | null>(null);

  const [myExams, setMyExams] = useState<Exam[]>([]);
  const [publishedExams, setPublishedExams] = useState<Exam[]>([]);
  const [adminAttempts, setAdminAttempts] = useState<Attempt[]>([]);
  const [candidateAttempts, setCandidateAttempts] = useState<Attempt[]>([]);

  // Candidate flow state
  const [candidateStage, setCandidateStage] = useState<CandidateStage>('lobby');
  const [activeCandidateExam, setActiveCandidateExam] = useState<Exam | null>(null);
  const [activeRollNo, setActiveRollNo] = useState<string>('CAND-2026-041');
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [activeAttempt, setActiveAttempt] = useState<Attempt | null>(null);
  const [activeWebcamStream, setActiveWebcamStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        demoStore.active = false;
        setIsDemoMode(false);
        await ensureUserProfile(nextUser);
        await seedSampleAssessmentsIfNeeded(nextUser);
      } else {
        setMyExams([]);
        setPublishedExams([]);
        setAdminAttempts([]);
        setCandidateAttempts([]);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const activeDemo = isDemoMode && !user;
    demoStore.active = activeDemo;
    if (!activeDemo) return;
    return demoStore.subscribe(() => {
      setDemoTick((t) => t + 1);
    });
  }, [isDemoMode, user]);

  // Firestore real-time subscriptions once authenticated
  useEffect(() => {
    if (!authReady || !user) return;

    const myExamsQ = query(collection(db, 'exams'), where('createdBy', '==', user.uid));
    const unsubMyExams = onSnapshot(
      myExamsQ,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Exam, 'id'>) }));
        setMyExams(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'exams')
    );

    const pubExamsQ = query(collection(db, 'exams'), where('status', '==', 'published'));
    const unsubPubExams = onSnapshot(
      pubExamsQ,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Exam, 'id'>) }));
        setPublishedExams(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'exams')
    );

    const isBootstrappedAdmin =
      user.email?.toLowerCase() === 'tamilnesan24@gmail.com' && user.emailVerified;
    const adminAttQ = isBootstrappedAdmin
      ? collection(db, 'attempts')
      : query(collection(db, 'attempts'), where('examCreatedBy', '==', user.uid));

    const unsubAdminAtt = onSnapshot(
      adminAttQ,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Attempt, 'id'>) }));
        setAdminAttempts(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'attempts')
    );

    const candAttQ = query(collection(db, 'attempts'), where('candidateUid', '==', user.uid));
    const unsubCandAtt = onSnapshot(
      candAttQ,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Attempt, 'id'>) }));
        setCandidateAttempts(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'attempts')
    );

    return () => {
      unsubMyExams();
      unsubPubExams();
      unsubAdminAtt();
      unsubCandAtt();
    };
  }, [authReady, user]);

  const handleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to complete Google Sign-In.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    activeWebcamStream?.getTracks().forEach((t) => t.stop());
    setActiveWebcamStream(null);
    setCandidateStage('lobby');
    await signOut(auth);
  };

  const activeDemo = isDemoMode && !user;
  const inWorkspace = Boolean(user) || activeDemo;

  const effectiveMyExams = useMemo(
    () => (activeDemo ? [...demoStore.exams] : myExams),
    [activeDemo, demoTick, myExams]
  );
  const effectivePublishedExams = useMemo(
    () =>
      activeDemo
        ? demoStore.exams.filter((ex) => ex.status === 'published')
        : publishedExams,
    [activeDemo, demoTick, publishedExams]
  );
  const effectiveAdminAttempts = useMemo(
    () => (activeDemo ? [...demoStore.attempts] : adminAttempts),
    [activeDemo, demoTick, adminAttempts]
  );
  const effectiveCandidateAttempts = useMemo(
    () => (activeDemo ? [...demoStore.attempts] : candidateAttempts),
    [activeDemo, demoTick, candidateAttempts]
  );

  const handleLaunchDemo = () => {
    demoStore.active = true;
    setIsDemoMode(true);
    setDemoLaunchCode(initialCode);
    setCandidateStage('lobby');
    setActiveSection(initialCode ? 'candidate' : 'overview');
  };

  const handleLaunchDemoExam = (examCode: string) => {
    demoStore.active = true;
    setIsDemoMode(true);
    setDemoLaunchCode(examCode.toUpperCase());
    setCandidateStage('lobby');
    setActiveSection('candidate');
  };

  const handleExitDemo = () => {
    activeWebcamStream?.getTracks().forEach((t) => t.stop());
    setActiveWebcamStream(null);
    setCandidateStage('lobby');
    setDemoLaunchCode(initialCode);
    demoStore.active = false;
    setIsDemoMode(false);
    setActiveSection('overview');
  };

  const handleResetDemo = () => {
    demoStore.reset();
    setCandidateStage('lobby');
  };

  const handlePrimaryTopAction = () => {
    if (!inWorkspace) {
      handleLaunchDemo();
      return;
    }
    if (activeSection === 'candidate') {
      setCandidateStage('lobby');
      setActiveSection('overview');
    } else {
      setCandidateStage('lobby');
      setActiveSection('candidate');
    }
  };

  const handleSelectExamForReadiness = (exam: Exam, rollNo: string) => {
    setActiveCandidateExam(exam);
    setActiveRollNo(rollNo);
    setCandidateStage('readiness');
  };

  const handleStartExamSession = async (
    referencePhotoDataUrl: string,
    stream: MediaStream | null
  ) => {
    if ((!user && !activeDemo) || !activeCandidateExam) return;
    const loadedQuestions = await fetchExamQuestions(activeCandidateExam.id);
    if (loadedQuestions.length === 0) {
      throw new Error('This exam does not have any questions yet.');
    }
    const createdAttempt = await createAttempt(
      user,
      activeCandidateExam,
      activeRollNo,
      referencePhotoDataUrl
    );
    setActiveQuestions(loadedQuestions);
    setActiveAttempt(createdAttempt);
    setActiveWebcamStream(stream);
    setCandidateStage('running');
  };

  const handleCompleteExam = (finalAttempt: Attempt) => {
    setActiveWebcamStream(null);
    setActiveAttempt(finalAttempt);
    setCandidateStage('scorecard');
  };

  const handlePreviewAsCandidate = (exam: Exam) => {
    setActiveSection('candidate');
    setActiveCandidateExam(exam);
    setActiveRollNo(`PREVIEW-${exam.accessCode}`);
    setCandidateStage('readiness');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm font-medium text-slate-600">Loading Versatile Ants...</div>
      </div>
    );
  }

  // Active locked-down exam runner takes over full viewport without header/sidebar
  if (inWorkspace && activeSection === 'candidate' && candidateStage === 'running' && activeCandidateExam && activeAttempt) {
    return (
      <ExamRunner
        exam={activeCandidateExam}
        questions={activeQuestions}
        attempt={activeAttempt}
        webcamStream={activeWebcamStream}
        onComplete={handleCompleteExam}
      />
    );
  }

  return (
    <div className={`min-h-screen flex flex-col ${inWorkspace ? 'bg-slate-50' : 'bg-[#0A1322]'}`}>
      <TopBar
        isAuthenticated={inWorkspace}
        activeSection={activeSection}
        onNavigate={(sec) => {
          setCandidateStage('lobby');
          setActiveSection(sec);
        }}
        onPrimaryAction={handlePrimaryTopAction}
        signingIn={signingIn}
        logoUrl={activeLogoUrl}
      />

      {!inWorkspace ? (
        <LandingView
          onLaunchDemo={handleLaunchDemo}
          onLaunchDemoExam={handleLaunchDemoExam}
          onSignIn={handleSignIn}
          signingIn={signingIn}
          authError={authError}
          logoUrl={activeLogoUrl}
        />
      ) : activeSection === 'candidate' ? (
        <div className="flex-1">
          {candidateStage === 'lobby' && (
            <CandidateLobby
              publishedExams={effectivePublishedExams}
              myAttempts={effectiveCandidateAttempts}
              initialAccessCode={demoLaunchCode || initialCode}
              onSelectExamForReadiness={handleSelectExamForReadiness}
              onViewScorecard={(att) => {
                const matched =
                  effectivePublishedExams.find((e) => e.id === att.examId) ??
                  effectiveMyExams.find((e) => e.id === att.examId) ??
                  null;
                setActiveCandidateExam(matched);
                setActiveAttempt(att);
                setCandidateStage('scorecard');
              }}
            />
          )}

          {candidateStage === 'readiness' && activeCandidateExam && (
            <ReadinessCheck
              exam={activeCandidateExam}
              rollNo={activeRollNo}
              onCancel={() => setCandidateStage('lobby')}
              onStartExam={handleStartExamSession}
            />
          )}

          {candidateStage === 'scorecard' && activeAttempt && (
            <ExamScorecard
              attempt={activeAttempt}
              exam={activeCandidateExam}
              onReturnToLobby={() => setCandidateStage('lobby')}
            />
          )}
        </div>
      ) : (
        /* Admin Console Workspace with 240px Sidebar */
        <div className="flex-1 max-w-[1440px] w-full mx-auto flex flex-col md:flex-row">
          <aside className="w-full md:w-[240px] shrink-0 bg-white border-b md:border-b-0 md:border-r border-slate-200 p-4 flex flex-col justify-between gap-6">
            <nav aria-label="Admin workspace sections" className="space-y-1">
              {(
                [
                  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
                  { id: 'exams', label: 'Exams & Builder', icon: FilePlus2 },
                  { id: 'questions', label: 'Question Bank', icon: BookOpen },
                  { id: 'audit', label: 'Results & Audit', icon: ClipboardCheck },
                  { id: 'repo', label: 'Starter Repo & SQL', icon: Code2 },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0F294A] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}

              <div className="pt-3 mt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setCandidateStage('lobby');
                    setActiveSection('candidate');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium text-[#0F294A] bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span className="truncate">Candidate Portal</span>
                </button>
              </div>
            </nav>

            <div className="border-t border-slate-200 pt-4 space-y-3">
              {user ? (
                <>
                  <div className="px-1">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {user.displayName || 'Administrator'}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{user.email}</div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <div className="px-1">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      Interactive Demo Mode
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      Pre-seeded client preview
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={handleSignIn}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] disabled:opacity-60 cursor-pointer"
                  >
                    {signingIn ? 'Connecting...' : 'Connect Google Cloud'}
                  </button>
                  <button
                    type="button"
                    onClick={handleExitDemo}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Exit Demo
                  </button>
                </>
              )}
            </div>
          </aside>

          <main className="flex-1 p-6 lg:p-8 min-w-0">
            {activeSection === 'overview' && (
              <AdminOverview
                exams={effectiveMyExams}
                attempts={effectiveAdminAttempts}
                isDemoMode={activeDemo}
                onResetDemo={handleResetDemo}
                logoUrl={activeLogoUrl}
                hasCustomLogo={Boolean(customLogoUrl)}
                onUpdateLogoUrl={handleUpdateLogoUrl}
                onGoToExams={() => setActiveSection('exams')}
                onGoToAudit={() => setActiveSection('audit')}
                onGoToRepo={() => setActiveSection('repo')}
                onLaunchCandidatePortal={() => {
                  setCandidateStage('lobby');
                  setActiveSection('candidate');
                }}
              />
            )}

            {activeSection === 'exams' && (
              <ExamBuilder
                user={user}
                exams={effectiveMyExams}
                onSelectExamForQuestions={(id) => {
                  setSelectedExamIdForQuestions(id);
                  setActiveSection('questions');
                }}
                onPreviewExamAsCandidate={handlePreviewAsCandidate}
              />
            )}

            {activeSection === 'questions' && (
              <QuestionBank
                exams={effectiveMyExams}
                selectedExamId={selectedExamIdForQuestions}
                onSelectExamId={setSelectedExamIdForQuestions}
              />
            )}

            {activeSection === 'audit' && (
              <AuditResults
                attempts={effectiveAdminAttempts}
                onSeedSampleAttempt={
                  user && effectiveMyExams.length > 0
                    ? async () => {
                        const target =
                          effectiveMyExams.find((ex) => ex.questionCount > 0) ??
                          effectiveMyExams[0];
                        if (target) {
                          await createSampleLiveAttempt(user, target);
                        }
                      }
                    : undefined
                }
              />
            )}

            {activeSection === 'repo' && <StarterRepoExplorer />}
          </main>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
