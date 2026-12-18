import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Container,
  Copy,
  Database,
  Download,
  FileCode2,
  FolderTree,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { DELIVERY_MODE_META, type DeliveryMode } from '../../types/assessment';

import schemaSql from '../../../starter-repo/database/schema.sql?raw';
import seedSql from '../../../starter-repo/database/seed.sql?raw';
import dockerComposeYml from '../../../starter-repo/docker-compose.yml?raw';
import readmeMd from '../../../starter-repo/README.md?raw';

import backendPomXml from '../../../starter-repo/backend/pom.xml?raw';
import backendDockerfile from '../../../starter-repo/backend/Dockerfile?raw';
import applicationYml from '../../../starter-repo/backend/src/main/resources/application.yml?raw';
import examPlatformApplicationJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/ExamPlatformApplication.java?raw';
import enumsJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/domain/Enums.java?raw';
import examEntityJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/domain/ExamEntity.java?raw';
import examPolicyEntityJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/domain/ExamPolicyEntity.java?raw';
import questionEntityJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/domain/QuestionEntity.java?raw';
import questionOptionEntityJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/domain/QuestionOptionEntity.java?raw';
import examAttemptEntityJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/domain/ExamAttemptEntity.java?raw';
import immutableAuditLogEntityJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/domain/ImmutableAuditLogEntity.java?raw';
import examRepositoryJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/repository/ExamRepository.java?raw';
import examPolicyRepositoryJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/repository/ExamPolicyRepository.java?raw';
import questionRepositoryJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/repository/QuestionRepository.java?raw';
import questionOptionRepositoryJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/repository/QuestionOptionRepository.java?raw';
import examAttemptRepositoryJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/repository/ExamAttemptRepository.java?raw';
import immutableAuditLogRepositoryJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/repository/ImmutableAuditLogRepository.java?raw';
import apiDtosJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/dto/ApiDtos.java?raw';
import examPolicySecurityFilterJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/security/ExamPolicySecurityFilter.java?raw';
import securityConfigJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/security/SecurityConfig.java?raw';
import responseSyncServiceJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/service/ResponseSyncService.java?raw';
import examDeliveryControllerJava from '../../../starter-repo/backend/src/main/java/com/versatileants/exam/controller/ExamDeliveryController.java?raw';

import frontendPackageJson from '../../../starter-repo/frontend/package.json?raw';
import frontendDockerfile from '../../../starter-repo/frontend/Dockerfile?raw';
import frontendNextConfig from '../../../starter-repo/frontend/next.config.mjs?raw';
import frontendTailwindConfig from '../../../starter-repo/frontend/tailwind.config.js?raw';
import frontendTsconfig from '../../../starter-repo/frontend/tsconfig.json?raw';
import frontendLayoutTsx from '../../../starter-repo/frontend/src/app/layout.tsx?raw';
import frontendGlobalsCss from '../../../starter-repo/frontend/src/app/globals.css?raw';
import offlineQueueTs from '../../../starter-repo/frontend/src/lib/offlineQueue.ts?raw';
import nextExamRunnerTsx from '../../../starter-repo/frontend/src/components/ExamRunner.tsx?raw';
import nextExamPageTsx from '../../../starter-repo/frontend/src/app/exams/[examId]/page.tsx?raw';

type RepoGroup = 'database' | 'backend' | 'frontend' | 'docker';

interface RepoFileEntry {
  path: string;
  label: string;
  group: RepoGroup;
  language: string;
  summary: string;
  content: string;
}

const REPO_FILES: RepoFileEntry[] = [
  {
    path: 'starter-repo/database/schema.sql',
    label: 'database/schema.sql',
    group: 'database',
    language: 'PostgreSQL 16 DDL',
    summary: 'Multi-tenant UUID schema, Row-Level Security, and append-only RTI audit log trigger.',
    content: schemaSql,
  },
  {
    path: 'starter-repo/database/seed.sql',
    label: 'database/seed.sql',
    group: 'database',
    language: 'PostgreSQL SQL',
    summary: 'Seed data for coaching, corporate, and government tenants with SEB/proctoring policies.',
    content: seedSql,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/security/ExamPolicySecurityFilter.java',
    label: 'security/ExamPolicySecurityFilter.java',
    group: 'backend',
    language: 'Java 21 · Spring Security',
    summary: 'Enforces X-SafeExamBrowser-RequestHash / ConfigKeyHash SHA-256 verification and returns HTTP 403.',
    content: examPolicySecurityFilterJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/controller/ExamDeliveryController.java',
    label: 'controller/ExamDeliveryController.java',
    group: 'backend',
    language: 'Java 21 · Spring Web',
    summary: 'Serves deterministic shuffled papers stripped of answers, high-throughput /sync, and /proctor-event.',
    content: examDeliveryControllerJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/service/ResponseSyncService.java',
    label: 'service/ResponseSyncService.java',
    group: 'backend',
    language: 'Java 21 · Redis',
    summary: 'Writes attempt:{id}:responses & timer hashes to Redis and publishes Redis Streams for async DB flush.',
    content: responseSyncServiceJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/security/SecurityConfig.java',
    label: 'security/SecurityConfig.java',
    group: 'backend',
    language: 'Java 21 · Spring Security',
    summary: 'Stateless filter chain wiring ExamPolicySecurityFilter ahead of request authorization.',
    content: securityConfigJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/dto/ApiDtos.java',
    label: 'dto/ApiDtos.java',
    group: 'backend',
    language: 'Java 21 · Records',
    summary: 'Sanitized paper response, batched answer sync payload, and proctor telemetry DTO records.',
    content: apiDtosJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/domain/Enums.java',
    label: 'domain/Enums.java',
    group: 'backend',
    language: 'Java 21',
    summary: 'DeliveryMode, TenantType, UserRole, QuestionType, AttemptStatus, and SyncStatus enums.',
    content: enumsJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/domain/ExamEntity.java',
    label: 'domain/ExamEntity.java',
    group: 'backend',
    language: 'JPA Entity',
    summary: 'Multi-tenant exam entity with tenant_id isolation.',
    content: examEntityJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/domain/ExamPolicyEntity.java',
    label: 'domain/ExamPolicyEntity.java',
    group: 'backend',
    language: 'JPA Entity',
    summary: 'Delivery mode, SEB SHA-256 key hash, webcam proctoring, tab-switch threshold, and negative marking.',
    content: examPolicyEntityJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/domain/QuestionEntity.java',
    label: 'domain/QuestionEntity.java',
    group: 'backend',
    language: 'JPA Entity',
    summary: 'Supports MCQ single/multiple, numerical bounds, and coding sandbox test-case definitions.',
    content: questionEntityJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/domain/QuestionOptionEntity.java',
    label: 'domain/QuestionOptionEntity.java',
    group: 'backend',
    language: 'JPA Entity',
    summary: 'Option entity whose isCorrect flag is stripped before paper delivery.',
    content: questionOptionEntityJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/domain/ExamAttemptEntity.java',
    label: 'domain/ExamAttemptEntity.java',
    group: 'backend',
    language: 'JPA Entity',
    summary: 'Candidate attempt lifecycle, violation tally, and sync metadata.',
    content: examAttemptEntityJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/domain/ImmutableAuditLogEntity.java',
    label: 'domain/ImmutableAuditLogEntity.java',
    group: 'backend',
    language: 'JPA Entity',
    summary: 'Append-only legal/RTI audit log record with millisecond timestamps and JSON payload.',
    content: immutableAuditLogEntityJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/repository/ExamRepository.java',
    label: 'repository/ExamRepository.java',
    group: 'backend',
    language: 'Spring Data JPA',
    summary: 'Exam persistence interface.',
    content: examRepositoryJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/repository/ExamPolicyRepository.java',
    label: 'repository/ExamPolicyRepository.java',
    group: 'backend',
    language: 'Spring Data JPA',
    summary: 'Exam policy lookup by examId for security filtering.',
    content: examPolicyRepositoryJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/repository/QuestionRepository.java',
    label: 'repository/QuestionRepository.java',
    group: 'backend',
    language: 'Spring Data JPA',
    summary: 'Fetches ordered question bank items per exam.',
    content: questionRepositoryJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/repository/QuestionOptionRepository.java',
    label: 'repository/QuestionOptionRepository.java',
    group: 'backend',
    language: 'Spring Data JPA',
    summary: 'Fetches answer options for exam questions.',
    content: questionOptionRepositoryJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/repository/ExamAttemptRepository.java',
    label: 'repository/ExamAttemptRepository.java',
    group: 'backend',
    language: 'Spring Data JPA',
    summary: 'Manages candidate attempt records and tenant lookups.',
    content: examAttemptRepositoryJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/repository/ImmutableAuditLogRepository.java',
    label: 'repository/ImmutableAuditLogRepository.java',
    group: 'backend',
    language: 'Spring Data JPA',
    summary: 'Insert-only audit trail repository.',
    content: immutableAuditLogRepositoryJava,
  },
  {
    path: 'starter-repo/backend/src/main/java/com/versatileants/exam/ExamPlatformApplication.java',
    label: 'ExamPlatformApplication.java',
    group: 'backend',
    language: 'Java 21 · Spring Boot',
    summary: 'Spring Boot entry point with async scheduling enabled for Redis-to-PostgreSQL drain.',
    content: examPlatformApplicationJava,
  },
  {
    path: 'starter-repo/backend/src/main/resources/application.yml',
    label: 'resources/application.yml',
    group: 'backend',
    language: 'YAML',
    summary: 'PostgreSQL datasource, Redis connection, and center node configuration.',
    content: applicationYml,
  },
  {
    path: 'starter-repo/backend/pom.xml',
    label: 'backend/pom.xml',
    group: 'backend',
    language: 'Maven',
    summary: 'Java 21, Spring Boot 3.3, Spring Security, Data JPA, Data Redis, and PostgreSQL driver.',
    content: backendPomXml,
  },
  {
    path: 'starter-repo/frontend/src/components/ExamRunner.tsx',
    label: 'components/ExamRunner.tsx',
    group: 'frontend',
    language: 'Next.js 14 · TypeScript',
    summary: 'TCS iON / NTA-style ExamRunner with diagonal watermark, IndexedDB sync, and proctor hooks.',
    content: nextExamRunnerTsx,
  },
  {
    path: 'starter-repo/frontend/src/lib/offlineQueue.ts',
    label: 'lib/offlineQueue.ts',
    group: 'frontend',
    language: 'TypeScript · IndexedDB',
    summary: 'Zero-loss IndexedDB answer & proctor-event queue with transparent localStorage fallback.',
    content: offlineQueueTs,
  },
  {
    path: 'starter-repo/frontend/src/app/exams/[examId]/page.tsx',
    label: 'app/exams/[examId]/page.tsx',
    group: 'frontend',
    language: 'Next.js App Router',
    summary: 'Dynamic exam route fetching sanitized paper and booting ExamRunner.',
    content: nextExamPageTsx,
  },
  {
    path: 'starter-repo/frontend/src/app/layout.tsx',
    label: 'app/layout.tsx',
    group: 'frontend',
    language: 'Next.js App Router',
    summary: 'Root Next.js App Router layout.',
    content: frontendLayoutTsx,
  },
  {
    path: 'starter-repo/frontend/src/app/globals.css',
    label: 'app/globals.css',
    group: 'frontend',
    language: 'Tailwind CSS',
    summary: 'Tailwind styles for the Next.js candidate frontend.',
    content: frontendGlobalsCss,
  },
  {
    path: 'starter-repo/frontend/package.json',
    label: 'frontend/package.json',
    group: 'frontend',
    language: 'JSON',
    summary: 'Next.js 14+, React 18, Tailwind CSS, and Lucide dependencies.',
    content: frontendPackageJson,
  },
  {
    path: 'starter-repo/frontend/next.config.mjs',
    label: 'frontend/next.config.mjs',
    group: 'frontend',
    language: 'JavaScript',
    summary: 'Standalone Docker build config and /api proxy to Spring Boot.',
    content: frontendNextConfig,
  },
  {
    path: 'starter-repo/frontend/tailwind.config.js',
    label: 'frontend/tailwind.config.js',
    group: 'frontend',
    language: 'JavaScript',
    summary: 'Tailwind configuration for starter Next.js frontend.',
    content: frontendTailwindConfig,
  },
  {
    path: 'starter-repo/frontend/tsconfig.json',
    label: 'frontend/tsconfig.json',
    group: 'frontend',
    language: 'JSON',
    summary: 'Strict TypeScript config for Next.js App Router.',
    content: frontendTsconfig,
  },
  {
    path: 'starter-repo/docker-compose.yml',
    label: 'docker-compose.yml',
    group: 'docker',
    language: 'Docker Compose',
    summary: 'Isolated offline LAN node running Spring Boot, Next.js UI, PostgreSQL 16, and Redis 7.',
    content: dockerComposeYml,
  },
  {
    path: 'starter-repo/backend/Dockerfile',
    label: 'backend/Dockerfile',
    group: 'docker',
    language: 'Dockerfile',
    summary: 'Multi-stage Maven + Eclipse Temurin Java 21 JRE container build.',
    content: backendDockerfile,
  },
  {
    path: 'starter-repo/frontend/Dockerfile',
    label: 'frontend/Dockerfile',
    group: 'docker',
    language: 'Dockerfile',
    summary: 'Multi-stage Next.js standalone runner image for offline center deployment.',
    content: frontendDockerfile,
  },
  {
    path: 'starter-repo/README.md',
    label: 'README.md',
    group: 'docker',
    language: 'Markdown',
    summary: 'Architecture guide, SEB RequestHash verification flow, and Docker center launch commands.',
    content: readmeMd,
  },
];

const GROUP_META: Record<
  RepoGroup,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  database: { label: 'PostgreSQL 16 Schema', icon: Database },
  backend: { label: 'Java 21 Spring Boot & Redis', icon: Server },
  frontend: { label: 'Next.js 14 ExamRunner', icon: Code2 },
  docker: { label: 'Center LAN Docker Node', icon: Container },
};

const DELIVERY_MODES: DeliveryMode[] = [
  'COACHING_OPEN',
  'CORPORATE_PROCTORED',
  'GOVT_SEB_LOCKDOWN',
  'GOVT_PXE_LAN',
];

export const StarterRepoExplorer: React.FC = () => {
  const [selectedGroup, setSelectedGroup] = useState<RepoGroup | 'all'>('all');
  const [selectedPath, setSelectedPath] = useState<string>(REPO_FILES[0].path);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const visibleFiles = useMemo(() => {
    if (selectedGroup === 'all') return REPO_FILES;
    return REPO_FILES.filter((file) => file.group === selectedGroup);
  }, [selectedGroup]);

  const activeFile = useMemo(() => {
    return (
      REPO_FILES.find((f) => f.path === selectedPath) ??
      visibleFiles[0] ??
      REPO_FILES[0]
    );
  }, [selectedPath, visibleFiles]);

  const lineCount = useMemo(
    () => activeFile.content.split(/\r?\n/).length,
    [activeFile.content]
  );

  const handleCopyFile = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      window.setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // Clipboard write unavailable in restricted context
    }
  };

  const handleDownloadFile = () => {
    const fileName = activeFile.path.split('/').pop() || 'starter-file.txt';
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Starter Repository &amp; Architecture Blueprint
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Inspect and export the complete multi-tenant PostgreSQL 16, Java 21 Spring Boot + Redis,
            Next.js ExamRunner, and offline Docker exam-center repository generated in{' '}
            <span className="font-mono text-xs text-slate-800">/starter-repo</span>.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 tabular-nums">
          <FolderTree className="w-4 h-4 text-[#0F294A]" />
          {REPO_FILES.length} production files on disk
        </div>
      </div>

      {/* Four Unified Delivery Modes Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {DELIVERY_MODES.map((mode) => {
          const meta = DELIVERY_MODE_META[mode];
          return (
            <div
              key={mode}
              className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#0F294A]">
                  {mode}
                </span>
                <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
              <div className="text-sm font-semibold text-slate-900">{meta.label}</div>
              <p className="text-xs text-slate-600 leading-relaxed">{meta.summary}</p>
            </div>
          );
        })}
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setSelectedGroup('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
            selectedGroup === 'all'
              ? 'bg-[#0F294A] text-white border-[#0F294A]'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          All Stack Files ({REPO_FILES.length})
        </button>
        {(Object.keys(GROUP_META) as RepoGroup[]).map((group) => {
          const meta = GROUP_META[group];
          const Icon = meta.icon;
          const count = REPO_FILES.filter((f) => f.group === group).length;
          return (
            <button
              key={group}
              type="button"
              onClick={() => setSelectedGroup(group)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                selectedGroup === group
                  ? 'bg-[#0F294A] text-white border-[#0F294A]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {meta.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Two-Pane Repository Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900">Repository Files</span>
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
              {visibleFiles.length} shown
            </span>
          </div>
          <div className="max-h-[640px] overflow-y-auto divide-y divide-slate-100">
            {visibleFiles.map((file) => {
              const isSelected = file.path === activeFile.path;
              const GroupIcon = GROUP_META[file.group].icon;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#0F294A] text-white' : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <GroupIcon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected ? 'text-slate-200' : 'text-slate-400'
                      }`}
                    />
                    <span className="font-mono text-xs font-medium truncate">
                      {file.label}
                    </span>
                  </div>
                  <div
                    className={`text-[11px] mt-1 line-clamp-2 leading-relaxed ${
                      isSelected ? 'text-slate-200' : 'text-slate-500'
                    }`}
                  >
                    {file.summary}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-[#0F294A] shrink-0" />
                <span className="font-mono text-xs font-semibold text-slate-900 truncate">
                  /{activeFile.path}
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {activeFile.language} · {lineCount} lines
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopyFile()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                {copiedPath === activeFile.path ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy File
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadFile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0F294A] rounded-lg hover:bg-[#163864] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          </div>

          <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
            {activeFile.summary}
          </div>

          <pre className="p-5 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto max-h-[580px] overflow-y-auto">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
