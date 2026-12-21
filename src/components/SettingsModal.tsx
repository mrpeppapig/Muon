import { useRef } from 'react';
import { Download, Upload, X } from 'lucide-react';
import type {
  JsPackageManager,
  PyPackageManager,
  UserSettings,
} from '../types/package';

interface SettingsModalProps {
  open: boolean;
  settings: UserSettings;
  onUpdate: (patch: Partial<UserSettings>) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => void;
  onClose: () => void;
}

export default function SettingsModal({
  open,
  settings,
  onUpdate,
  onExportBackup,
  onImportBackup,
  onClose,
}: SettingsModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="settings-modal-title" className="modal-title">
            Studio Preferences
          </h2>
          <button
            type="button"
            className="btn btn-icon-sm"
            onClick={onClose}
            aria-label="Close preferences"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="field-group">
            <label className="field-label" htmlFor="pref-theme">
              Appearance Theme
            </label>
            <select
              id="pref-theme"
              className="select-control"
              style={{ height: 38 }}
              value={settings.theme}
              onChange={(e) =>
                onUpdate({ theme: e.target.value as 'dark' | 'light' })
              }
            >
              <option value="dark">Dark Studio</option>
              <option value="light">Light Studio</option>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field-group">
              <label className="field-label" htmlFor="pref-js-mgr">
                JavaScript CLI
              </label>
              <select
                id="pref-js-mgr"
                className="select-control"
                style={{ height: 38 }}
                value={settings.jsManager}
                onChange={(e) =>
                  onUpdate({ jsManager: e.target.value as JsPackageManager })
                }
              >
                <option value="npm">npm install</option>
                <option value="pnpm">pnpm add</option>
                <option value="yarn">yarn add</option>
                <option value="bun">bun add</option>
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="pref-py-mgr">
                Python CLI
              </label>
              <select
                id="pref-py-mgr"
                className="select-control"
                style={{ height: 38 }}
                value={settings.pyManager}
                onChange={(e) =>
                  onUpdate({ pyManager: e.target.value as PyPackageManager })
                }
              >
                <option value="pip">pip install</option>
                <option value="uv">uv add</option>
                <option value="poetry">poetry add</option>
              </select>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="pref-gh-token">
              Optional GitHub Personal Access Token
            </label>
            <input
              id="pref-gh-token"
              type="password"
              className="text-input"
              placeholder="ghp_... (stored locally on this device only)"
              value={settings.githubToken}
              onChange={(e) => onUpdate({ githubToken: e.target.value })}
            />
            <span className="field-hint">
              Increases GitHub API rate limit from 60 to 5,000 requests/hour. Never exported in backups.
            </span>
          </div>

          <div className="field-group">
            <span className="field-label">Workspace Data (Stacks, Bookmarks &amp; Custom Libs)</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={onExportBackup}
              >
                <Download size={13} />
                Export JSON
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={13} />
                Import JSON
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      onImportBackup(reader.result);
                    }
                  };
                  reader.readAsText(file);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
