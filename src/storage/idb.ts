import type { FrozenAssignment, Pack, ResponseBundle } from '../core/types.ts';
import type { ChronicleSettings } from './repository.ts';

/**
 * Atomic IndexedDB storage backend for Chronicle, aligned with Axiom's ADR-004 pattern.
 * Database `chronicle`, schema version 1, single snapshot row under `workspace`.
 * Every save runs in one read-write transaction so partial writes cannot leave
 * assignments out of sync with drafts or responses.
 */
export const IDB_NAME = 'chronicle';
export const IDB_VERSION = 1;
export const WORKSPACE_STORE = 'workspace';
export const WORKSPACE_KEY = 'snapshot';

export interface ChronicleWorkspaceSnapshot {
  kind: 'chronicle.workspace';
  schemaVersion: 1;
  privatePacks: Pack[];
  assignments: FrozenAssignment[];
  responses: ResponseBundle[];
  drafts: Record<string, ResponseBundle>;
  settings: ChronicleSettings;
  updatedAt: string;
}

export type IdbLoadResult =
  | { ok: true; found: true; snapshot: ChronicleWorkspaceSnapshot }
  | { ok: true; found: false }
  | { ok: false; error: string };

export function idbAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch {
    return false;
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let req: IDBOpenDBRequest;
    try {
      req = indexedDB.open(IDB_NAME, IDB_VERSION);
    } catch (e) {
      reject(e instanceof Error ? e : new Error('Could not open IndexedDB'));
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(WORKSPACE_STORE)) {
        db.createObjectStore(WORKSPACE_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Could not open IndexedDB'));
    req.onblocked = () =>
      reject(new Error('IndexedDB open was blocked by another tab. Close other Chronicle tabs and retry.'));
  });
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

function isValidSnapshot(row: Partial<ChronicleWorkspaceSnapshot> | undefined): row is ChronicleWorkspaceSnapshot {
  if (!row || row.schemaVersion !== 1 || row.kind !== 'chronicle.workspace') return false;
  if (!Array.isArray(row.privatePacks) || !Array.isArray(row.assignments) || !Array.isArray(row.responses)) {
    return false;
  }
  if (!row.drafts || typeof row.drafts !== 'object' || Array.isArray(row.drafts)) return false;
  return true;
}

export async function idbLoadWorkspace(): Promise<IdbLoadResult> {
  if (!idbAvailable()) return { ok: false, error: 'IndexedDB is not available in this browser.' };
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    const tx = db.transaction([WORKSPACE_STORE], 'readonly');
    const row = await reqToPromise(
      tx.objectStore(WORKSPACE_STORE).get(WORKSPACE_KEY) as IDBRequest<
        ({ key: string } & Partial<ChronicleWorkspaceSnapshot>) | undefined
      >
    );
    await txDone(tx);
    if (!row) return { ok: true, found: false };
    if (!isValidSnapshot(row)) {
      return {
        ok: false,
        error: 'Stored Chronicle data had an unexpected format. Loaded a clean session without overwriting it.',
      };
    }
    return {
      ok: true,
      found: true,
      snapshot: {
        kind: 'chronicle.workspace',
        schemaVersion: 1,
        privatePacks: row.privatePacks,
        assignments: row.assignments,
        responses: row.responses,
        drafts: row.drafts,
        settings: row.settings ?? { guestAlias: '', guestNoWrite: false },
        updatedAt: row.updatedAt ?? new Date().toISOString(),
      },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Could not read IndexedDB storage.' };
  } finally {
    db?.close();
  }
}

export async function idbSaveWorkspace(
  snapshot: ChronicleWorkspaceSnapshot
): Promise<{ ok: boolean; error?: string }> {
  if (!idbAvailable()) return { ok: false, error: 'IndexedDB is not available in this browser.' };
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    const tx = db.transaction([WORKSPACE_STORE], 'readwrite');
    const done = txDone(tx);
    tx.objectStore(WORKSPACE_STORE).put({
      ...snapshot,
      key: WORKSPACE_KEY,
      updatedAt: new Date().toISOString(),
    });
    await done;
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'IndexedDB write failed.';
    return {
      ok: false,
      error: `Browser storage could not save (${msg}). Export a JSON backup to avoid losing progress.`,
    };
  } finally {
    db?.close();
  }
}

export async function idbClearAll(): Promise<{ ok: boolean; error?: string }> {
  if (!idbAvailable()) return { ok: false, error: 'IndexedDB is not available in this browser.' };
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    const tx = db.transaction([WORKSPACE_STORE], 'readwrite');
    const done = txDone(tx);
    tx.objectStore(WORKSPACE_STORE).clear();
    await done;
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Could not clear IndexedDB storage.' };
  } finally {
    db?.close();
  }
}
