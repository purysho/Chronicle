import { useState } from 'react';
import { downloadJsonFile } from '../export/artifacts.ts';
import {
  clearAllDataAsync,
  parseAndValidateBackup,
  type ChronicleBackupBundle,
  type StorageBackend,
} from '../storage/repository.ts';
import type { PwaInstallState } from '../pwa/usePwaInstall.ts';
import { InstallPanel } from './components/InstallPanel.tsx';

interface HelpViewProps {
  storageBackend: StorageBackend;
  guestNoWrite: boolean;
  onToggleGuestNoWrite: (enabled: boolean) => void;
  backupSnapshot: ChronicleBackupBundle;
  onRestoreBackup: (bundle: ChronicleBackupBundle) => void;
  onClearedAll: () => void;
  pwa: PwaInstallState;
}

export function HelpView({
  storageBackend,
  guestNoWrite,
  onToggleGuestNoWrite,
  backupSnapshot,
  onRestoreBackup,
  onClearedAll,
  pwa,
}: HelpViewProps) {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  async function handleRestoreFile(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    const res = parseAndValidateBackup(text);
    if (!res.ok) {
      setStatusMsg(`Restore rejected: ${res.error}`);
      return;
    }
    onRestoreBackup(res.bundle);
    setStatusMsg(`Restored backup from ${res.bundle.exportedAt.slice(0, 10)}.`);
  }

  return (
    <div className="stack-lg">
      <section className="card-header" style={{ borderBottom: '2px solid var(--ink)', paddingBottom: '0.85rem' }}>
        <div>
          <h1>Quickstart, privacy &amp; local data</h1>
          <p className="muted" style={{ marginBottom: 0 }}>
            How Chronicle works, what scoped checks do (and never do), and how to back up or clear local browser storage.
          </p>
        </div>
      </section>

      <div className="grid-2">
        <article className="card stack-sm">
          <h2>5-minute teacher quickstart</h2>
          <ol className="small" style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: 1.7 }}>
            <li>Open <strong>Teacher Studio</strong> and select <code>CH-P001</code> or <code>CH-P002</code>.</li>
            <li>Pick a scaffold level (<em>Guided</em>, <em>Partially structured</em>, or <em>Independent</em>).</li>
            <li>Click <strong>Freeze &amp; validate revision</strong> to produce an immutable hashed lesson.</li>
            <li>Share via <strong>Export offline HTML</strong>, print worksheet, or launch <strong>Classroom Mode</strong>.</li>
            <li>Collect student <code>.chronicle-response.json</code> files via your school's approved channel and review them under <strong>Response review</strong>.</li>
          </ol>
        </article>

        <article className="card stack-sm">
          <h2>What scoped checks mean</h2>
          <ul className="small" style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: 1.7 }}>
            <li><strong>✓ Supported:</strong> Consistent with the declared evidence and task scope.</li>
            <li><strong>! Conflict:</strong> Contradicts a hard constraint (e.g. a later event marked as a prior cause).</li>
            <li><strong>~ Ambiguous / overlap:</strong> Dates overlap or evidence needs a closer look — not automatically wrong.</li>
            <li><strong>✎ Teacher review:</strong> Unencoded plausible claims and open arguments are always routed to human teachers, never auto-graded.</li>
          </ul>
        </article>
      </div>

      <section className="card stack-md">
        <div>
          <h2>Local storage, backup &amp; shared-device safety</h2>
          <p className="small muted" style={{ marginBottom: 0 }}>
            Active storage backend: <code>{storageBackend}</code>. Chronicle runs 100% locally with zero accounts, analytics, remote fonts, or external API calls. Legacy <code>localStorage</code> records migrate automatically to IndexedDB when available.
          </p>
        </div>

        <label className="small" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={guestNoWrite}
            onChange={(e) => onToggleGuestNoWrite(e.target.checked)}
          />
          <span>
            <strong>Strict Guest Mode (no device writes):</strong> keep changes in memory only for shared school devices.
          </span>
        </label>

        {statusMsg && <div className="callout callout-teal small" role="status">{statusMsg}</div>}

        <div className="btn-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              downloadJsonFile(
                `chronicle-backup-${new Date().toISOString().slice(0, 10)}.chronicle-backup.json`,
                { ...backupSnapshot, exportedAt: new Date().toISOString() }
              );
              setStatusMsg('Backup file downloaded.');
            }}
          >
            Export full local backup
          </button>

          <label className="btn" style={{ cursor: 'pointer' }}>
            Restore backup JSON
            <input
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={(e) => void handleRestoreFile(e.target.files?.[0])}
            />
          </label>

          {!confirmClear ? (
            <button type="button" className="btn btn-warning" onClick={() => setConfirmClear(true)}>
              Clear all local data
            </button>
          ) : (
            <div className="btn-row">
              <span className="small" style={{ color: 'var(--warning)', fontWeight: 600 }}>Confirm permanent delete?</span>
              <button
                type="button"
                className="btn btn-warning btn-sm"
                onClick={() => {
                  void clearAllDataAsync().then(() => {
                    onClearedAll();
                    setConfirmClear(false);
                    setStatusMsg('All local drafts, private packs, and imported responses cleared from IndexedDB and localStorage.');
                  });
                }}
              >
                Yes, delete local data
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setConfirmClear(false)}>
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      <InstallPanel pwa={pwa} />
    </div>
  );
}
