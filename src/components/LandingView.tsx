import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Globe,
  Laptop,
  Lock,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import type { DeliveryMode } from '../types/assessment';

interface LandingViewProps {
  onLaunchDemo: () => void;
  onLaunchDemoExam?: (examCode: string) => void;
  onSignIn: () => void;
  signingIn: boolean;
  authError: string | null;
  logoUrl: string;
}

const HERO_EXAM_LAB_IMAGE = '/src/assets/images/hero_digital_exam_lab_1797412638606.jpg';

interface DeliveryModeItem {
  id: DeliveryMode;
  shortLabel: string;
  examCode: string;
  headline: string;
  summary: string;
  highlights: string[];
  lockdown: string;
  sync: string;
  proctoring: string;
  environment: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MODE_ITEMS: DeliveryModeItem[] = [
  {
    id: 'COACHING_OPEN',
    shortLabel: 'Open Web Series',
    examCode: 'AIRMOCK26',
    headline: 'All-India mock tests on any browser or phone',
    summary:
      'Sectioned timers, +4 / -1 negative marking, deterministic option shuffling, and instant scorecards with zero login friction.',
    highlights: [
      'IndexedDB answer caching survives mobile network drops',
      '5-state NTA / TCS iON navigation palette',
      'Rank-ready CSV export across cohorts',
    ],
    lockdown: 'Optional tab-focus telemetry',
    sync: 'IndexedDB + 10s batch flush',
    proctoring: 'Lightweight session audit',
    environment: 'Desktop & mobile browsers',
    icon: Globe,
  },
  {
    id: 'CORPORATE_PROCTORED',
    shortLabel: 'Proctored Hiring',
    examCode: 'NTART2026',
    headline: 'Fullscreen browser lock with webcam audit evidence',
    summary:
      'Verify remote candidate identity before the timer begins, intercept clipboard shortcuts, and capture evidence frames on tab switches.',
    highlights: [
      'Pre-exam identity snapshot & live PIP monitor',
      'Automatic strike tracking on tab switch or blur',
      'Auto-submit enforcement past violation cap',
    ],
    lockdown: 'Mandatory fullscreen + key guard',
    sync: '10s cloud sync + violation log',
    proctoring: 'Webcam frames + focus events',
    environment: 'Remote applicant laptops',
    icon: Laptop,
  },
  {
    id: 'GOVT_SEB_LOCKDOWN',
    shortLabel: 'SEB Kiosk Lock',
    examCode: 'IBTCERT26',
    headline: 'Cryptographic Safe Exam Browser center enforcement',
    summary:
      'Export signed .seb Apple Plist profiles in one click and block standard browsers with SHA-256 RequestHash verification.',
    highlights: [
      'One-click .seb XML generator in Exam Builder',
      'Server-side RequestHash check rejects standard browsers (403)',
      'Append-only RTI-compliant forensic event log',
    ],
    lockdown: 'Native SEB + SHA-256 lock',
    sync: 'Redis stream to PostgreSQL',
    proctoring: 'Center invigilator + SEB policy',
    environment: 'Locked desktop exam centers',
    icon: Lock,
  },
  {
    id: 'GOVT_PXE_LAN',
    shortLabel: 'Offline LAN Node',
    examCode: 'CAMPUS26',
    headline: 'Offline-first Docker center stack with zero lost clicks',
    summary:
      'Run Spring Boot, PostgreSQL 16, and Redis 7 on an isolated center LAN while buffering answers locally and syncing when online.',
    highlights: [
      'Local IndexedDB write-through + reconnect flush',
      'Diagonal candidate roll-number screen watermark',
      'Docker Compose node for physical exam centers',
    ],
    lockdown: 'LAN isolation + fullscreen lock',
    sync: 'Local Redis + cloud reconnect sync',
    proctoring: 'Invigilator console + audit trail',
    environment: 'Air-gapped / LAN labs',
    icon: WifiOff,
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  onLaunchDemo,
  onLaunchDemoExam,
  onSignIn,
  signingIn,
  authError,
  logoUrl,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [selectedMode, setSelectedMode] = useState<DeliveryMode>('CORPORATE_PROCTORED');

  const activeMode =
    MODE_ITEMS.find((item) => item.id === selectedMode) ?? MODE_ITEMS[0];

  const handleOpenModeDemo = (examCode: string) => {
    if (onLaunchDemoExam) {
      onLaunchDemoExam(examCode);
    } else {
      onLaunchDemo();
    }
  };

  return (
    <main className="bg-[#0A1322] text-slate-100">
      {/* 1. Compact Hero: Midnight Navy Authority + Sovereign Gold & Sapphire Security */}
      <section id="overview" className="border-b border-slate-300/12">
        <div className="max-w-[1440px] mx-auto px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#60A5FA] tracking-wide mb-3">
                Examination Governance · Cryptographic Lockdown · Forensic Audit
              </p>
              <h1 className="font-display text-4xl sm:text-[2.75rem] lg:text-[3.25rem] font-bold tracking-tight text-white leading-[1.1] text-balance mb-4">
                High-stakes online exams built for authority and airtight proof.
              </h1>
              <p className="text-base text-slate-300 leading-relaxed tracking-[0.01em] max-w-xl mb-7">
                Author sectioned assessments, enforce fullscreen or Safe Exam Browser lockdown,
                verify candidate identity via webcam audit trails, and preserve every answer offline.
              </p>

              {authError && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 text-sm text-amber-100 bg-amber-950/60 border border-amber-400/40 rounded-lg max-w-xl"
                >
                  {authError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onLaunchDemo}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#09111E] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBBF24]"
                >
                  Launch Interactive Demo
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={onSignIn}
                  className="px-5 py-3 text-sm font-medium text-slate-100 bg-[#132238] border border-slate-300/20 rounded-lg hover:bg-[#192D4A] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60A5FA]"
                >
                  {signingIn ? 'Connecting Account...' : 'Sign In with Google'}
                </button>
              </div>

              {/* Concise 4-item quantitative strip */}
              <div className="mt-8 pt-6 border-t border-slate-300/12 grid grid-cols-2 sm:grid-cols-4 gap-5">
                <div>
                  <div className="font-mono text-xl font-semibold text-[#FBBF24] tabular-nums">
                    4 Modes
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">Unified Core</div>
                </div>
                <div>
                  <div className="font-mono text-xl font-semibold text-[#60A5FA] tabular-nums">
                    10 sec
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">Offline Auto-Sync</div>
                </div>
                <div>
                  <div className="font-mono text-xl font-semibold text-[#FBBF24] tabular-nums">
                    SHA-256
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">SEB Key Check</div>
                </div>
                <div>
                  <div className="font-mono text-xl font-semibold text-white tabular-nums">
                    5-State
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">Exam Palette</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 min-h-[280px] lg:min-h-[380px]">
              <div className="relative h-full w-full rounded-xl overflow-hidden border border-slate-300/15 bg-[#132238]">
                {!heroImgFailed ? (
                  <>
                    <img
                      src={HERO_EXAM_LAB_IMAGE}
                      alt="Modern digital examination laboratory with candidate monitors"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070E1A]/95 via-[#070E1A]/55 to-transparent p-6 pt-16">
                      <p className="text-xs font-medium text-[#FBBF24]">
                        Proctored &amp; Center-Locked Infrastructure
                      </p>
                      <p className="font-display text-base font-semibold text-white mt-0.5">
                        4 pre-seeded exams, live webcam evidence &amp; downloadable .seb profiles
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full min-h-[320px] flex flex-col items-center justify-center p-8 text-center">
                    <ShieldCheck className="w-12 h-12 text-[#FBBF24] mb-3" />
                    <p className="font-display font-semibold text-white">
                      Institutional Digital Examination Center
                    </p>
                    <p className="text-sm text-slate-300 mt-1">
                      Proctored Exam Delivery &amp; Operations Suite
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive 4-Mode Selector (Compact & Testable in 1 Click) */}
      <section id="modes" className="border-b border-slate-300/12 bg-[#0E192C]">
        <div className="max-w-[1440px] mx-auto px-6 py-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-white text-balance">
                One platform across four security postures
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Select a delivery posture below and jump straight into its live candidate session.
              </p>
            </div>

            {/* Segmented Mode Buttons */}
            <div
              role="tablist"
              aria-label="Exam delivery modes"
              className="flex flex-wrap items-center gap-1.5 p-1 bg-[#08101D] border border-slate-300/12 rounded-lg"
            >
              {MODE_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.id === activeMode.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedMode(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#F59E0B] text-[#09111E] font-semibold'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Single Elevated Surface Card */}
          <div className="bg-[#132238] border border-slate-300/12 rounded-xl p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-mono">
                <span className="text-[#60A5FA]">{activeMode.id}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#FBBF24]">Access Code: {activeMode.examCode}</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white text-balance">
                {activeMode.headline}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {activeMode.summary}
              </p>
              <ul className="space-y-2 text-sm text-slate-200 pt-1">
                {activeMode.highlights.map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#60A5FA] mt-0.5 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 bg-[#0A1322] border border-slate-300/12 rounded-xl p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-slate-400">Lockdown</div>
                  <div className="font-medium text-white mt-0.5">{activeMode.lockdown}</div>
                </div>
                <div>
                  <div className="text-slate-400">Sync Engine</div>
                  <div className="font-medium text-white mt-0.5">{activeMode.sync}</div>
                </div>
                <div>
                  <div className="text-slate-400">Proctoring</div>
                  <div className="font-medium text-white mt-0.5">{activeMode.proctoring}</div>
                </div>
                <div>
                  <div className="text-slate-400">Environment</div>
                  <div className="font-medium text-white mt-0.5">{activeMode.environment}</div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-300/12">
                <button
                  type="button"
                  onClick={() => handleOpenModeDemo(activeMode.examCode)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#09111E] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Preview {activeMode.examCode} in Candidate Portal
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Concise 3-Module Proof & Direct Navigation */}
      <section id="modules" className="border-b border-slate-300/12 bg-[#0A1322]">
        <div className="max-w-[1440px] mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#132238] border border-slate-300/12 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="text-xs font-mono text-[#60A5FA]">01 · Operations Console</div>
                <h3 className="font-display text-lg font-semibold text-white mt-1.5">
                  Exam Builder &amp; Proctoring Audit
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed mt-2">
                  Create sectioned papers, import JSON question banks, export .seb kiosk files, and
                  inspect webcam violation timelines.
                </p>
              </div>
              <button
                type="button"
                onClick={onLaunchDemo}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FBBF24] hover:text-[#FDE68A] transition-colors cursor-pointer"
              >
                Open Admin Console
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="bg-[#132238] border border-slate-300/12 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="text-xs font-mono text-[#FBBF24]">02 · Candidate Testing UI</div>
                <h3 className="font-display text-lg font-semibold text-white mt-1.5">
                  Lockdown Runner &amp; Offline Sync
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed mt-2">
                  NTA-style 5-state palette, scientific calculator, roll-number watermark, and
                  IndexedDB zero-loss caching.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpenModeDemo('NTART2026')}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FBBF24] hover:text-[#FDE68A] transition-colors cursor-pointer"
              >
                Try Live Candidate Exam
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div
              id="stack"
              className="bg-[#132238] border border-slate-300/12 rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="text-xs font-mono text-[#38BDF8]">03 · Production Codebase</div>
                <h3 className="font-display text-lg font-semibold text-white mt-1.5">
                  PostgreSQL, Spring Boot &amp; Docker
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed mt-2">
                  Browse the 36-file multi-tenant SQL DDL, Java 21 SEB security filter, Redis stream
                  sync, and center LAN stack.
                </p>
              </div>
              <button
                type="button"
                onClick={onLaunchDemo}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FBBF24] hover:text-[#FDE68A] transition-colors cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" />
                Inspect Starter Repository
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Quiet Institutional Footer */}
      <footer className="bg-[#08101D]">
        <div className="max-w-[1440px] mx-auto px-6 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-full overflow-hidden border border-slate-300/20 bg-white shrink-0 inline-flex items-center justify-center">
              <img
                src={logoUrl}
                alt="Versatile Ants emblem"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center scale-[1.15]"
              />
            </span>
            <span className="font-display italic font-extrabold uppercase tracking-wider text-sm text-white">
              Versatile <span className="text-red-500">Ants</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Institutional Examination &amp; Proctoring Suite</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a href="#overview" className="hover:text-white transition-colors">
              Overview
            </a>
            <a href="#modes" className="hover:text-white transition-colors">
              Delivery Modes
            </a>
            <a href="#modules" className="hover:text-white transition-colors">
              Live Modules
            </a>
            <a href="#stack" className="hover:text-white transition-colors">
              Architecture
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
};
