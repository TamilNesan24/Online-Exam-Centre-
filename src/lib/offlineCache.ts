/**
 * IndexedDB response persistence for Versatile Ants live Candidate ExamRunner,
 * with transparent localStorage fallback.
 */
import type { QuestionResponse } from '../types/assessment';

const DB_NAME = 'versatile_ants_live_exam_cache';
const STORE_NAME = 'attempt_drafts';

function openCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'attemptId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveAttemptDraftIndexedDb(
  attemptId: string,
  responses: Record<string, QuestionResponse>
): Promise<void> {
  const storageKey = `versatile_ants_draft_${attemptId}`;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(responses));
  } catch {
    // Ignore quota error
  }
  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ attemptId, responses, updatedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB put failed'));
    });
    db.close();
  } catch {
    // localStorage copy already persisted
  }
}

export async function loadAttemptDraftIndexedDb(
  attemptId: string
): Promise<Record<string, QuestionResponse> | null> {
  try {
    const db = await openCacheDb();
    const record = await new Promise<{ responses?: Record<string, QuestionResponse> } | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(attemptId);
        req.onsuccess = () =>
          resolve(req.result as { responses?: Record<string, QuestionResponse> } | undefined);
        req.onerror = () => reject(req.error ?? new Error('IndexedDB get failed'));
      }
    );
    db.close();
    if (record?.responses && typeof record.responses === 'object') {
      return record.responses;
    }
  } catch {
    // Fall back to localStorage below
  }

  try {
    const cached = window.localStorage.getItem(`versatile_ants_draft_${attemptId}`);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && typeof parsed === 'object') {
        return parsed as Record<string, QuestionResponse>;
      }
    }
  } catch {
    // Ignore storage read error
  }
  return null;
}

export async function clearAttemptDraftIndexedDb(attemptId: string): Promise<void> {
  try {
    window.localStorage.removeItem(`versatile_ants_draft_${attemptId}`);
  } catch {
    // Ignore
  }
  try {
    const db = await openCacheDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(attemptId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB delete failed'));
    });
    db.close();
  } catch {
    // Ignore
  }
}
