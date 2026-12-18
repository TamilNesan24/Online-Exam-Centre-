import React from 'react';
import { ExamRunner, type ExamPaperData } from '../../../components/ExamRunner';

async function fetchPaper(examId: string, candidateId: string): Promise<ExamPaperData> {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';
  const res = await fetch(`${apiBase}/api/v1/exams/${examId}/paper?candidateId=${candidateId}`, {
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Exam delivery rejected with status ${res.status}`);
  }
  const raw = await res.json();
  return {
    ...raw,
    sections: typeof raw.sectionsJson === 'string' ? JSON.parse(raw.sectionsJson) : [],
  };
}

export default async function ExamPage({
  params,
  searchParams,
}: {
  params: { examId: string };
  searchParams: { candidateId?: string };
}) {
  const candidateId = searchParams.candidateId ?? 'bbbb2222-2222-2222-2222-222222222222';
  const paper = await fetchPaper(params.examId, candidateId);
  return <ExamRunner paper={paper} />;
}
