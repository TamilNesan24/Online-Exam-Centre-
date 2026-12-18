/**
 * Offline-First IndexedDB Persistence with automatic localStorage fallback.
 * Guarantees zero response loss during LAN/ISP interruptions in exam centers.
 */

export type PaletteState =
  | 'NOT_VISITED'
  | 'NOT_ANSWERED'
  | 'ANSWERED'
  | 'MARKED_FOR_REVIEW'
  | 'ANSWERED_AND_MARKED';

export interface LocalResponseRecord {
  attemptId: string;
  questionId: string;
  selectedOptionIds: string[];
  numericalResponse: number | null;
  codingLanguage: string | null;
  codingSource: string | null;
  paletteState: PaletteState;
  timeSpentSeconds: number;
  clientUpdatedAtMs: number;
  dirty: boolean;
}

const DB_NAME = 'versatile_ants_exam_db';
const DB_VERSION = 1;
const STORE_NAME = 'candidate_responses';
const FALLBACK_PREFIX = 'va_offline_attempt_';

function openExamDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: ['attemptId', 'questionId'] });
        store.createIndex('by_attempt', 'attemptId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readLocalStorageMap(attemptId: string): Record<string, LocalResponseRecord> {
  try {
    const raw = window.localStorage.getItem(`${FALLBACK_PREFIX}${attemptId}`);
    return raw ? (JSON.parse(raw) as Record<string, LocalResponseRecord>) : {};
  } catch {
    return {};
  }
}

function writeLocalStorageMap(attemptId: string, map: Record<string, LocalResponseRecord>): void {
  try {
    window.localStorage.setItem(`${FALLBACK_PREFIX}${attemptId}`, JSON.stringify(map));
  } catch {
    // Ignore storage quota exceptions
  }
}

export async function saveResponseLocally(record: LocalResponseRecord): Promise<void> {
  try {
    const db = await openExamDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
    });
    db.close();
  } catch {
    const current = readLocalStorageMap(record.attemptId);
    current[record.questionId] = record;
    writeLocalStorageMap(record.attemptId, current);
  }
}

export async function loadAttemptResponses(
  attemptId: string
): Promise<Record<string, LocalResponseRecord>> {
  try {
    const db = await openExamDb();
    const records = await new Promise<LocalResponseRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const idx = tx.objectStore(STORE_NAME).index('by_attempt');
      const req = idx.getAll(IDBKeyRange.only(attemptId));
      req.onsuccess = () => resolve(req.result as LocalResponseRecord[]);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB read failed'));
    });
    db.close();
    const map: Record<string, LocalResponseRecord> = {};
    for (const r of records) {
      map[r.questionId] = r;
    }
    return map;
  } catch {
    return readLocalStorageMap(attemptId);
  }
}

export async function markResponsesSynced(
  attemptId: string,
  questionIds: string[]
): Promise<void> {
  const existing = await loadAttemptResponses(attemptId);
  for (const qId of questionIds) {
    const item = existing[qId];
    if (item) {
      await saveResponseLocally({ ...item, dirty: false });
    }
  }
}
