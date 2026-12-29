import { useEffect, useMemo, useRef, useState } from 'react';
import { compileAssignment } from '../content/compiler.ts';
import { OFFICIAL_PREVIEW_PACKS } from '../content/registry.ts';
import { APP_VERSION } from '../config/release.ts';
import {
  clearAllDataAsync,
  loadImportedResponses,
  loadPrivatePacks,
  loadSavedAssignments,
  loadSettings,
  loadStudentDrafts,
  loadWorkspaceAsync,
  saveWorkspaceAsync,
  type ChronicleBackupBundle,
  type StorageBackend,
} from '../storage/repository.ts';
import type {
  FrozenAssignment,
  Id,
  Pack,
  ResponseBundle,
  TeacherReviewEntry,
} from '../core/types.ts';
import { usePwaInstall } from '../pwa/usePwaInstall.ts';
import { ClassroomMode } from './ClassroomMode.tsx';
import { CoverageView } from './CoverageView.tsx';
import { HelpView } from './HelpView.tsx';
import { PackAuthor } from './PackAuthor.tsx';
import { StudentPlayer } from './StudentPlayer.tsx';
import { TeacherStudio } from './TeacherStudio.tsx';

type AppView = 'teacher' | 'student' | 'classroom' | 'author' | 'coverage' | 'help';

export function App() {
  const [view, setView] = useState<AppView>('teacher');
  const [privatePacks, setPrivatePacks] = useState<Pack[]>(() => loadPrivatePacks());
  const [savedAssignments, setSavedAssignments] = useState<FrozenAssignment[]>(() => loadSavedAssignments());
  const [importedResponses, setImportedResponses] = useState<ResponseBundle[]>(() => loadImportedResponses());
  const [drafts, setDrafts] = useState<Record<string, ResponseBundle>>(() => loadStudentDrafts());
  const [guestAlias, setGuestAlias] = useState<string>(() => loadSettings().guestAlias);
  const [guestNoWrite, setGuestNoWrite] = useState<boolean>(() => Boolean(loadSettings().guestNoWrite));
  const [storageBackend, setStorageBackend] = useState<StorageBackend>('indexeddb');
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const hydratedRef = useRef(false);
  const pwa = usePwaInstall();

  // Hydrate from IndexedDB (with one-time migration from legacy localStorage keys)
  useEffect(() => {
    let active = true;
    void loadWorkspaceAsync().then((res) => {
      if (!active) return;
      hydratedRef.current = true;
      setStorageBackend(res.snapshot.settings.guestNoWrite ? 'guest-no-write' : res.backend);
      if (res.migrated) {
        setStorageNotice('Migrated existing browser records into IndexedDB (legacy backup retained).');
      } else if (res.error) {
        setStorageNotice(res.error);
      }
      setPrivatePacks(res.snapshot.privatePacks);
      setSavedAssignments(res.snapshot.assignments);
      setImportedResponses(res.snapshot.responses);
      setDrafts(res.snapshot.drafts);
      setGuestAlias(res.snapshot.settings.guestAlias);
      setGuestNoWrite(Boolean(res.snapshot.settings.guestNoWrite));
    });
    return () => {
      active = false;
    };
  }, []);

  function persistSnapshot(overrides?: Partial<{
    privatePacks: Pack[];
    assignments: FrozenAssignment[];
    responses: ResponseBundle[];
    drafts: Record<string, ResponseBundle>;
    guestAlias: string;
    guestNoWrite: boolean;
  }>) {
    const nextGuestNoWrite = overrides?.guestNoWrite ?? guestNoWrite;
    if (nextGuestNoWrite) {
      setStorageBackend('guest-no-write');
      return;
    }
    const snapshot = {
      kind: 'chronicle.workspace' as const,
      schemaVersion: 1 as const,
      privatePacks: overrides?.privatePacks ?? privatePacks,
      assignments: overrides?.assignments ?? savedAssignments,
      responses: overrides?.responses ?? importedResponses,
      drafts: overrides?.drafts ?? drafts,
      settings: {
        guestAlias: overrides?.guestAlias ?? guestAlias,
        guestNoWrite: false,
        lastSavedAt: new Date().toISOString(),
      },
      updatedAt: new Date().toISOString(),
    };
    void saveWorkspaceAsync(snapshot).then((res) => {
      setStorageBackend(res.backend);
      if (!res.ok && res.error) setStorageNotice(res.error);
    });
  }

  const allPacks = useMemo(() => [...OFFICIAL_PREVIEW_PACKS, ...privatePacks], [privatePacks]);

  const defaultAssignment = useMemo(() => {
    const p = OFFICIAL_PREVIEW_PACKS[0];
    const res = compileAssignment(p, {
      enquiryId: p.enquiries[0].id,
      scaffoldLevel: 'partially-structured',
      selectedActivityIds: p.enquiries[0].activityIds,
      teacherInstructions: '',
      includeProbes: true,
      maxProbes: 2,
      showMetadataHints: false,
    });
    return res.ok ? res.value : null;
  }, []);

  const [activeAssignment, setActiveAssignment] = useState<FrozenAssignment | null>(
    () => savedAssignments[0] ?? defaultAssignment
  );

  function handleFreezeAssignment(assignment: FrozenAssignment) {
    setActiveAssignment(assignment);
    setSavedAssignments((prev) => {
      const next = [assignment, ...prev.filter((a) => a.assignmentHash !== assignment.assignmentHash)].slice(0, 20);
      persistSnapshot({ assignments: next });
      return next;
    });
  }

  function handleAddPrivatePack(pack: Pack) {
    setPrivatePacks((prev) => {
      const next = [pack, ...prev.filter((p) => p.id !== pack.id)];
      persistSnapshot({ privatePacks: next });
      return next;
    });
    setView('teacher');
  }

  function handleImportResponses(incoming: ResponseBundle[]) {
    setImportedResponses((prev) => {
      const map = new Map(prev.map((r) => [r.responseId, r]));
      for (const r of incoming) map.set(r.responseId, r);
      const next = Array.from(map.values());
      persistSnapshot({ responses: next });
      return next;
    });
  }

  function handleUpdateResponseReview(responseId: Id, review: TeacherReviewEntry) {
    setImportedResponses((prev) => {
      const next = prev.map((r) => (r.responseId === responseId ? { ...r, teacherReview: review } : r));
      persistSnapshot({ responses: next });
      return next;
    });
  }

  function handleSaveDraft(bundle: ResponseBundle) {
    setDrafts((prev) => {
      const next = { ...prev, [bundle.assignmentHash]: bundle };
      persistSnapshot({ drafts: next });
      return next;
    });
  }

  function handleChangeAlias(alias: string) {
    setGuestAlias(alias);
    persistSnapshot({ guestAlias: alias });
  }

  function handleToggleGuestNoWrite(enabled: boolean) {
    setGuestNoWrite(enabled);
    if (enabled) {
      setStorageBackend('guest-no-write');
      setStorageNotice('Strict Guest Mode enabled — new changes will not be written to this device.');
    } else {
      setStorageNotice(null);
      persistSnapshot({ guestNoWrite: false });
    }
  }

  function handleRestoreBackup(b: ChronicleBackupBundle) {
    setPrivatePacks(b.privatePacks);
    setSavedAssignments(b.assignments);
    setImportedResponses(b.responses);
    setDrafts(b.drafts);
    setGuestAlias(b.settings.guestAlias);
    setGuestNoWrite(Boolean(b.settings.guestNoWrite));
    persistSnapshot({
      privatePacks: b.privatePacks,
      assignments: b.assignments,
      responses: b.responses,
      drafts: b.drafts,
      guestAlias: b.settings.guestAlias,
      guestNoWrite: Boolean(b.settings.guestNoWrite),
    });
  }

  function handleClearedAll() {
    void clearAllDataAsync();
    setPrivatePacks([]);
    setSavedAssignments([]);
    setImportedResponses([]);
    setDrafts({});
    setGuestAlias('');
  }

  const backendLabel =
    storageBackend === 'guest-no-write'
      ? 'Guest (no writes)'
      : storageBackend === 'indexeddb'
        ? 'IndexedDB'
        : storageBackend === 'localstorage'
          ? 'localStorage fallback'
          : 'Memory only';

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>

      <header className="top-bar no-print">
        <div className="top-bar-inner">
          <div className="brand">
            <button
              type="button"
              className="brand-mark"
              onClick={() => setView('teacher')}
              aria-label="Chronicle home"
            >
              <span className="brand-rule" aria-hidden="true" />
              <span>Chronicle</span>
            </button>
            <span className="brand-tagline">Understand the past. Build the argument.</span>
          </div>

          <nav className="nav-tabs" aria-label="Primary navigation">
            <button
              type="button"
              className="nav-tab"
              aria-current={view === 'teacher' ? 'page' : undefined}
              onClick={() => setView('teacher')}
            >
              Teacher Studio
            </button>
            <button
              type="button"
              className="nav-tab"
              aria-current={view === 'student' ? 'page' : undefined}
              onClick={() => setView('student')}
            >
              Student Player
            </button>
            <button
              type="button"
              className="nav-tab"
              aria-current={view === 'classroom' ? 'page' : undefined}
              onClick={() => setView('classroom')}
            >
              Classroom
            </button>
            <button
              type="button"
              className="nav-tab"
              aria-current={view === 'author' ? 'page' : undefined}
              onClick={() => setView('author')}
            >
              Author
            </button>
            <button
              type="button"
              className="nav-tab"
              aria-current={view === 'coverage' ? 'page' : undefined}
              onClick={() => setView('coverage')}
            >
              Coverage
            </button>
            <button
              type="button"
              className="nav-tab"
              aria-current={view === 'help' ? 'page' : undefined}
              onClick={() => setView('help')}
            >
              Help
            </button>
            {pwa.canInstall && (
              <button
                type="button"
                className="nav-tab nav-install"
                onClick={() => void pwa.promptInstall()}
                title="Install Chronicle as an offline app"
              >
                ↓ Install app
              </button>
            )}
          </nav>
        </div>
      </header>

      <div className="status-strip no-print">
        <div className="status-strip-inner">
          <span>
            <strong>Technical preview v{APP_VERSION}</strong> — CH-P001 &amp; CH-P002 are draft preview packs (not yet certified classroom-ready).
          </span>
          <span className="mono">Storage: {backendLabel} · No accounts · Zero tracking</span>
        </div>
      </div>

      {storageNotice && (
        <div className="main-content" style={{ paddingTop: '0.75rem', paddingBottom: 0 }}>
          <div className="callout callout-teal small" role="status" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
            <span>{storageNotice}</span>
            <button type="button" className="btn btn-sm" onClick={() => setStorageNotice(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div id="main-content" className="main-content">
        {view === 'teacher' && (
          <TeacherStudio
            packs={allPacks}
            savedAssignments={savedAssignments}
            importedResponses={importedResponses}
            onFreezeAssignment={handleFreezeAssignment}
            onLaunchStudent={(a) => {
              setActiveAssignment(a);
              setView('student');
            }}
            onLaunchClassroom={(a) => {
              setActiveAssignment(a);
              setView('classroom');
            }}
            onImportResponses={handleImportResponses}
            onUpdateResponseReview={handleUpdateResponseReview}
          />
        )}

        {view === 'student' && activeAssignment && (
          <StudentPlayer
            key={activeAssignment.assignmentHash}
            assignment={activeAssignment}
            guestAlias={guestAlias}
            onChangeAlias={handleChangeAlias}
            existingDraft={drafts[activeAssignment.assignmentHash]}
            onSaveDraft={handleSaveDraft}
          />
        )}

        {view === 'classroom' && activeAssignment && (
          <ClassroomMode
            assignment={activeAssignment}
            onExit={() => setView('teacher')}
          />
        )}

        {view === 'author' && (
          <PackAuthor onAddPrivatePack={handleAddPrivatePack} />
        )}

        {view === 'coverage' && (
          <CoverageView packs={allPacks} />
        )}

        {view === 'help' && (
          <HelpView
            storageBackend={storageBackend}
            guestNoWrite={guestNoWrite}
            onToggleGuestNoWrite={handleToggleGuestNoWrite}
            backupSnapshot={{
              kind: 'chronicle.backup',
              schemaVersion: 1,
              exportedAt: new Date().toISOString(),
              privatePacks,
              assignments: savedAssignments,
              responses: importedResponses,
              drafts,
              settings: { guestAlias, guestNoWrite },
            }}
            onRestoreBackup={handleRestoreBackup}
            onClearedAll={handleClearedAll}
            pwa={pwa}
          />
        )}
      </div>

      <footer className="app-footer no-print">
        <div className="app-footer-inner">
          <span>Chronicle v{APP_VERSION}-draft · Free, local-first historical reasoning environment</span>
          <span>No ads · No subscriptions · No automated essay grading</span>
        </div>
      </footer>
    </div>
  );
}
