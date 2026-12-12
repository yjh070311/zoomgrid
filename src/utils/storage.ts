import type { FigureSettings, MethodColumn, SampleRow } from '../types';

const DB_NAME = 'zoomgrid_db_v1';
const DB_VERSION = 1;
const STORE_NAME = 'drafts';
const DRAFT_KEY = 'current_draft';

export interface StoredDraft {
  version: 1;
  savedAt: string;
  columns: MethodColumn[];
  rows: SampleRow[];
  settings: FigureSettings;
  activeRowId?: string;
  activeRoiId?: string | null;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

/** Save the current project draft to IndexedDB (fails silently if storage is unavailable) */
export async function saveDraft(draft: StoredDraft): Promise<boolean> {
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(draft, DRAFT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
    });
    return true;
  } catch (err) {
    console.warn('[ZoomGrid] Auto-save to IndexedDB skipped:', err);
    return false;
  } finally {
    db?.close();
  }
}

/** Restore the last saved project draft from IndexedDB, or null if absent/invalid */
export async function loadDraft(): Promise<StoredDraft | null> {
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    const raw = await new Promise<unknown>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(DRAFT_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB read failed'));
    });
    if (!raw || typeof raw !== 'object') return null;
    const draft = raw as Partial<StoredDraft>;
    if (
      !Array.isArray(draft.columns) ||
      draft.columns.length === 0 ||
      !Array.isArray(draft.rows) ||
      draft.rows.length === 0 ||
      !draft.settings ||
      typeof draft.settings !== 'object'
    ) {
      return null;
    }
    return draft as StoredDraft;
  } catch (err) {
    console.warn('[ZoomGrid] Restore from IndexedDB skipped:', err);
    return null;
  } finally {
    db?.close();
  }
}

/** Clear saved draft from IndexedDB */
export async function clearDraft(): Promise<void> {
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(DRAFT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB delete failed'));
    });
  } catch (err) {
    console.warn('[ZoomGrid] Clear IndexedDB draft skipped:', err);
  } finally {
    db?.close();
  }
}
