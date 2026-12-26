import { CHRONICLE_LIMITS, hasDangerousKey } from '../core/limits.ts';
import type { FrozenAssignment, Pack, ResponseBundle } from '../core/types.ts';
import {
  idbAvailable,
  idbClearAll,
  idbLoadWorkspace,
  idbSaveWorkspace,
  type ChronicleWorkspaceSnapshot,
} from './idb.ts';

/**
 * Local-first storage repository (CH-F24 / §9.4), aligned with Axiom's ADR-004 pattern.
 * - Primary backend: IndexedDB (`chronicle` v1 atomic snapshot store).
 * - Legacy fallback & one-time migration: `localStorage` keys (`chronicle.v1.*`).
 * - Strict Guest Mode (`guestNoWrite`): when enabled, skips all device writes so
 *   shared-device sessions leave nothing behind.
 */

const STORAGE_KEYS = {
  privatePacks: 'chronicle.v1.privatePacks',
  assignments: 'chronicle.v1.assignments',
  responses: 'chronicle.v1.responses',
  drafts: 'chronicle.v1.drafts',
  settings: 'chronicle.v1.settings',
} as const;

export type StorageBackend = 'indexeddb' | 'localstorage' | 'memory' | 'guest-no-write';

export interface ChronicleSettings {
  guestAlias: string;
  /** When true, Chronicle never writes progress or settings to IndexedDB or localStorage. */
  guestNoWrite?: boolean;
  lastSavedAt?: string;
}

export interface ChronicleBackupBundle {
  kind: 'chronicle.backup';
  schemaVersion: 1;
  exportedAt: string;
  privatePacks: Pack[];
  assignments: FrozenAssignment[];
  responses: ResponseBundle[];
  drafts: Record<string, ResponseBundle>;
  settings: ChronicleSettings;
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (hasDangerousKey(parsed)) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): { ok: boolean; error?: string } {
  try {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(key, serialized);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Local storage unavailable or full: ${err.message}. Export a backup file to keep your work.`
          : 'Local storage unavailable. Export a backup file to keep your work.',
    };
  }
}

export function loadPrivatePacks(): Pack[] {
  return safeRead<Pack[]>(STORAGE_KEYS.privatePacks, []);
}

export function savePrivatePacks(packs: Pack[]) {
  return safeWrite(STORAGE_KEYS.privatePacks, packs);
}

export function loadSavedAssignments(): FrozenAssignment[] {
  return safeRead<FrozenAssignment[]>(STORAGE_KEYS.assignments, []);
}

export function saveAssignments(list: FrozenAssignment[]) {
  return safeWrite(STORAGE_KEYS.assignments, list);
}

export function loadImportedResponses(): ResponseBundle[] {
  return safeRead<ResponseBundle[]>(STORAGE_KEYS.responses, []);
}

export function saveImportedResponses(list: ResponseBundle[]) {
  return safeWrite(STORAGE_KEYS.responses, list);
}

export function loadStudentDrafts(): Record<string, ResponseBundle> {
  return safeRead<Record<string, ResponseBundle>>(STORAGE_KEYS.drafts, {});
}

export function saveStudentDrafts(drafts: Record<string, ResponseBundle>) {
  return safeWrite(STORAGE_KEYS.drafts, drafts);
}

export function loadSettings(): ChronicleSettings {
  return safeRead<ChronicleSettings>(STORAGE_KEYS.settings, { guestAlias: '' });
}

export function saveSettings(settings: ChronicleSettings) {
  return safeWrite(STORAGE_KEYS.settings, settings);
}

export function createBackupBundle(): ChronicleBackupBundle {
  return {
    kind: 'chronicle.backup',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    privatePacks: loadPrivatePacks(),
    assignments: loadSavedAssignments(),
    responses: loadImportedResponses(),
    drafts: loadStudentDrafts(),
    settings: loadSettings(),
  };
}

export function parseAndValidateBackup(
  rawText: string
): { ok: true; bundle: ChronicleBackupBundle } | { ok: false; error: string } {
  if (rawText.length > CHRONICLE_LIMITS.maxPackBytes) {
    return { ok: false, error: 'Backup file exceeds 20 MiB safety limit.' };
  }
  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Backup must be a JSON object.' };
    }
    if (hasDangerousKey(parsed)) {
      return { ok: false, error: 'Backup contains forbidden prototype keys.' };
    }
    const obj = parsed as Partial<ChronicleBackupBundle>;
    if (obj.kind !== 'chronicle.backup' || obj.schemaVersion !== 1) {
      return { ok: false, error: 'Unsupported backup kind or schema version.' };
    }
    return {
      ok: true,
      bundle: {
        kind: 'chronicle.backup',
        schemaVersion: 1,
        exportedAt: obj.exportedAt ?? new Date().toISOString(),
        privatePacks: Array.isArray(obj.privatePacks) ? obj.privatePacks : [],
        assignments: Array.isArray(obj.assignments) ? obj.assignments : [],
        responses: Array.isArray(obj.responses) ? obj.responses : [],
        drafts: obj.drafts && typeof obj.drafts === 'object' ? obj.drafts : {},
        settings: obj.settings ?? { guestAlias: '' },
      },
    };
  } catch {
    return { ok: false, error: 'Backup file is not valid JSON.' };
  }
}

export function clearAllLocalData(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore storage denial errors
  }
}

/* ------------------------------------------------------------------ */
/* Async IndexedDB backend with legacy localStorage migration         */
/* ------------------------------------------------------------------ */

export interface LoadWorkspaceResult {
  snapshot: ChronicleWorkspaceSnapshot;
  backend: StorageBackend;
  migrated?: boolean;
  error?: string;
}

function hasAnyLegacyData(): boolean {
  try {
    return Object.values(STORAGE_KEYS).some((k) => window.localStorage.getItem(k) !== null);
  } catch {
    return false;
  }
}

export function buildSnapshotFromLocalStorage(): ChronicleWorkspaceSnapshot {
  return {
    kind: 'chronicle.workspace',
    schemaVersion: 1,
    privatePacks: loadPrivatePacks(),
    assignments: loadSavedAssignments(),
    responses: loadImportedResponses(),
    drafts: loadStudentDrafts(),
    settings: loadSettings(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Load order:
 * 1. IndexedDB snapshot if present and valid.
 * 2. Otherwise copy legacy `localStorage` keys into IndexedDB (preserving legacy keys as backup).
 * 3. If IndexedDB is unavailable or fails, fall back to `localStorage`.
 */
export async function loadWorkspaceAsync(): Promise<LoadWorkspaceResult> {
  if (idbAvailable()) {
    try {
      const res = await idbLoadWorkspace();
      if (res.ok && res.found) {
        return { snapshot: res.snapshot, backend: 'indexeddb' };
      }
      if (res.ok && !res.found) {
        const legacy = buildSnapshotFromLocalStorage();
        if (hasAnyLegacyData()) {
          const copy = await idbSaveWorkspace(legacy);
          return {
            snapshot: legacy,
            backend: copy.ok ? 'indexeddb' : 'localstorage',
            migrated: copy.ok,
            error: copy.ok
              ? undefined
              : 'Earlier local records remain in legacy storage because IndexedDB copy failed.',
          };
        }
        return { snapshot: legacy, backend: 'indexeddb' };
      }
      if (!res.ok) {
        return {
          snapshot: buildSnapshotFromLocalStorage(),
          backend: 'localstorage',
          error: res.error,
        };
      }
    } catch {
      // fall through to localStorage
    }
  }
  return { snapshot: buildSnapshotFromLocalStorage(), backend: 'localstorage' };
}

/**
 * Persist the full workspace snapshot atomically.
 * Strictly no-ops when `snapshot.settings.guestNoWrite` is true.
 */
export async function saveWorkspaceAsync(
  snapshot: ChronicleWorkspaceSnapshot
): Promise<{ ok: boolean; backend: StorageBackend; error?: string }> {
  if (snapshot.settings?.guestNoWrite) {
    return { ok: true, backend: 'guest-no-write' };
  }
  if (idbAvailable()) {
    const res = await idbSaveWorkspace(snapshot);
    if (res.ok) return { ok: true, backend: 'indexeddb' };
  }
  // Fallback to legacy localStorage
  const results = [
    savePrivatePacks(snapshot.privatePacks),
    saveAssignments(snapshot.assignments),
    saveImportedResponses(snapshot.responses),
    saveStudentDrafts(snapshot.drafts),
    saveSettings(snapshot.settings),
  ];
  const failed = results.find((r) => !r.ok);
  if (failed) return { ok: false, backend: 'memory', error: failed.error };
  return { ok: true, backend: 'localstorage' };
}

export async function clearAllDataAsync(): Promise<{ ok: boolean; error?: string }> {
  let idbOk = true;
  let idbError: string | undefined;
  if (idbAvailable()) {
    const res = await idbClearAll();
    idbOk = res.ok;
    idbError = res.error;
  }
  clearAllLocalData();
  return idbOk ? { ok: true } : { ok: false, error: idbError };
}
