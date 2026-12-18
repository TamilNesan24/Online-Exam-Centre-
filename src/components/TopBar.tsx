import React from 'react';
import { HeaderAntTrack } from './HeaderAntTrack';

export type WorkspaceSection =
  | 'overview'
  | 'exams'
  | 'questions'
  | 'audit'
  | 'repo'
  | 'candidate';

interface TopBarProps {
  isAuthenticated: boolean;
  activeSection: WorkspaceSection;
  onNavigate: (section: WorkspaceSection) => void;
  onPrimaryAction: () => void;
  signingIn?: boolean;
  logoUrl: string;
}

export const TopBar: React.FC<TopBarProps> = ({
  isAuthenticated,
  activeSection,
  onNavigate,
  onPrimaryAction,
  signingIn = false,
  logoUrl,
}) => {
  const isDarkLanding = !isAuthenticated;

  return (
    <header
      className={`sticky top-0 z-30 backdrop-blur border-b transition-colors ${
        isDarkLanding
          ? 'bg-[#0A1322]/95 border-slate-300/12 text-slate-100'
          : 'bg-white/95 border-slate-200 text-slate-900'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-6 h-[68px] pb-2 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark + Logo */}
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
        >
          <span
            className={`w-9 h-9 rounded-full overflow-hidden border bg-white shrink-0 inline-flex items-center justify-center ${
              isDarkLanding ? 'border-white/20' : 'border-slate-200'
            }`}
          >
            <img
              src={logoUrl}
              alt="Versatile Ants logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center scale-[1.15]"
            />
          </span>
          <span className="font-display italic font-extrabold uppercase tracking-wider text-lg leading-none">
            <span className={isDarkLanding ? 'text-white' : 'text-slate-950'}>Versatile</span>{' '}
            <span className={isDarkLanding ? 'text-red-500' : 'text-red-600'}>Ants</span>
          </span>
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        {isAuthenticated ? (
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'exams', label: 'Exam Builder' },
                { id: 'questions', label: 'Question Bank' },
                { id: 'audit', label: 'Audit Logs' },
              ] as const
            ).map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#0F294A] border-[#0F294A] font-semibold'
                      : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
          >
            <a
              href="#overview"
              className="py-1 whitespace-nowrap shrink-0 hover:text-white hover:underline underline-offset-4 transition-colors"
            >
              Overview
            </a>
            <a
              href="#modes"
              className="py-1 whitespace-nowrap shrink-0 hover:text-white hover:underline underline-offset-4 transition-colors"
            >
              Delivery Modes
            </a>
            <a
              href="#modules"
              className="py-1 whitespace-nowrap shrink-0 hover:text-white hover:underline underline-offset-4 transition-colors"
            >
              Live Modules
            </a>
            <a
              href="#stack"
              className="py-1 whitespace-nowrap shrink-0 hover:text-white hover:underline underline-offset-4 transition-colors"
            >
              Architecture
            </a>
          </nav>
        )}

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            disabled={signingIn}
            onClick={onPrimaryAction}
            className={`px-4 py-2 text-sm font-semibold rounded-lg disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isDarkLanding
                ? 'bg-[#F59E0B] text-[#09111E] hover:bg-[#FBBF24] focus-visible:outline-[#FBBF24]'
                : 'bg-[#0F294A] text-white hover:bg-[#163864] focus-visible:outline-[#1D4ED8]'
            }`}
          >
            {isAuthenticated
              ? activeSection === 'candidate'
                ? 'Admin Console'
                : 'Candidate Portal'
              : signingIn
                ? 'Signing In...'
                : 'Launch Demo'}
          </button>
        </div>
      </div>
      <HeaderAntTrack isDark={isDarkLanding} />
    </header>
  );
};
