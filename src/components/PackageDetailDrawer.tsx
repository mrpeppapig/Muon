import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  GitCompareArrows,
  Layers,
  Trash2,
  X,
} from 'lucide-react';
import type {
  JsPackageManager,
  PackageItem,
  ProjectStack,
  PyPackageManager,
  UserSettings,
} from '../types/package';
import {
  formatCompactNumber,
  formatInstallCommand,
  formatRelativeDate,
} from '../services/registryClient';
import { copyToClipboard, openExternalUrl } from '../services/platform';

interface PackageDetailDrawerProps {
  pkg: PackageItem | null;
  settings: UserSettings;
  isFavorite: boolean;
  isComparing: boolean;
  stacks: ProjectStack[];
  onClose: () => void;
  onToggleFavorite: (pkg: PackageItem) => void;
  onToggleCompare: (pkg: PackageItem) => void;
  onToggleStackPackage: (stackId: string, pkg: PackageItem) => void;
  onDeleteCustom?: (pkgId: string) => void;
  onCopyFeedback: (msg: string) => void;
}

const JS_MANAGERS: JsPackageManager[] = ['npm', 'pnpm', 'yarn', 'bun'];
const PY_MANAGERS: PyPackageManager[] = ['pip', 'uv', 'poetry'];

export default function PackageDetailDrawer({
  pkg,
  settings,
  isFavorite,
  isComparing,
  stacks,
  onClose,
  onToggleFavorite,
  onToggleCompare,
  onToggleStackPackage,
  onDeleteCustom,
  onCopyFeedback,
}: PackageDetailDrawerProps) {
  const [jsMgr, setJsMgr] = useState<JsPackageManager>(settings.jsManager);
  const [pyMgr, setPyMgr] = useState<PyPackageManager>(settings.pyManager);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setJsMgr(settings.jsManager);
    setPyMgr(settings.pyManager);
  }, [settings.jsManager, settings.pyManager, pkg?.id]);

  useEffect(() => {
    if (!pkg) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pkg, onClose]);

  if (!pkg) return null;

  const activeCmd = formatInstallCommand(pkg, {
    jsManager: jsMgr,
    pyManager: pyMgr,
  });

  const handleCopy = async () => {
    const ok = await copyToClipboard(activeCmd);
    if (ok) {
      setCopied(true);
      onCopyFeedback(`Copied: ${activeCmd}`);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Details for ${pkg.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel">
        <div className="drawer-header">
          <div>
            <div className="pkg-name-row">
              <h2
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-mono)',
                  fontSize: 18,
                  letterSpacing: '-0.02em',
                }}
              >
                {pkg.displayName || pkg.name}
              </h2>
              <span className={`eco-badge ${pkg.ecosystem}`}>{pkg.ecosystem}</span>
              {pkg.version !== 'repo' && (
                <span className="pkg-version">v{pkg.version}</span>
              )}
            </div>
            {pkg.author && (
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                Maintained by {pkg.author} · {pkg.language}
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn btn-icon-sm"
            onClick={onClose}
            aria-label="Close inspector"
          >
            <X size={16} />
          </button>
        </div>

        <div className="drawer-body">
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14 }}>
            {pkg.description}
          </p>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm icon-toggle ${isFavorite ? 'favorited' : ''}`}
              onClick={() => onToggleFavorite(pkg)}
            >
              <Bookmark size={14} fill={isFavorite ? 'currentColor' : 'none'} />
              {isFavorite ? 'Saved' : 'Save Package'}
            </button>

            <button
              type="button"
              className={`btn btn-sm icon-toggle ${isComparing ? 'active' : ''}`}
              onClick={() => onToggleCompare(pkg)}
            >
              <GitCompareArrows size={14} />
              {isComparing ? 'In Compare' : 'Add to Compare'}
            </button>

            {pkg.isCustom && onDeleteCustom && (
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={() => {
                  onDeleteCustom(pkg.id);
                  onClose();
                }}
              >
                <Trash2 size={14} />
                Remove Custom
              </button>
            )}
          </div>

          <section className="section-block">
            <h3 className="section-heading">Install Command</h3>
            {pkg.ecosystem === 'npm' && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {JS_MANAGERS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`eco-pill ${jsMgr === m ? 'active' : ''}`}
                    style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                    onClick={() => setJsMgr(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
            {pkg.ecosystem === 'pypi' && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {PY_MANAGERS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`eco-pill ${pyMgr === m ? 'active' : ''}`}
                    style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                    onClick={() => setPyMgr(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
            <div className="pkg-install-bar">
              <code className="pkg-install-code">{activeCmd}</code>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={handleCopy}
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </section>

          <section className="section-block">
            <h3 className="section-heading">Key Metrics</h3>
            <div className="metric-grid">
              <div className="metric-box">
                <div className="metric-label">Health Score</div>
                <div className="metric-value">{pkg.health.overall} / 100</div>
              </div>
              <div className="metric-box">
                <div className="metric-label">License</div>
                <div className="metric-value">{pkg.license}</div>
              </div>
              <div className="metric-box">
                <div className="metric-label">Monthly Downloads</div>
                <div className="metric-value">
                  {formatCompactNumber(pkg.downloads)}
                </div>
              </div>
              <div className="metric-box">
                <div className="metric-label">GitHub Stars</div>
                <div className="metric-value">{formatCompactNumber(pkg.stars)}</div>
              </div>
              <div className="metric-box">
                <div className="metric-label">Last Updated</div>
                <div className="metric-value">
                  {formatRelativeDate(pkg.updatedAt)}
                </div>
              </div>
              <div className="metric-box">
                <div className="metric-label">Category</div>
                <div className="metric-value" style={{ fontSize: 13.5 }}>
                  {pkg.category}
                </div>
              </div>
            </div>
          </section>

          <section className="section-block">
            <h3 className="section-heading">Health Breakdown</h3>
            {[
              { label: 'Maintenance Recency', val: pkg.health.maintenance },
              { label: 'Adoption & Popularity', val: pkg.health.popularity },
              { label: 'Docs & Metadata', val: pkg.health.documentation },
              { label: 'License Clarity', val: pkg.health.licenseClarity },
            ].map((row) => (
              <div key={row.label} className="health-bar-row">
                <div className="health-bar-meta">
                  <span>{row.label}</span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{row.val}%</span>
                </div>
                <div className="health-bar-track">
                  <div
                    className="health-bar-fill"
                    style={{ width: `${row.val}%` }}
                  />
                </div>
              </div>
            ))}
          </section>

          <section className="section-block">
            <h3 className="section-heading">Add to Project Stack</h3>
            {stacks.length === 0 ? (
              <div className="field-hint">
                Create a stack in Saved &amp; Stacks to organize packages for a project.
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {stacks.map((stack) => {
                  const inStack = stack.packageIds.includes(pkg.id);
                  return (
                    <button
                      key={stack.id}
                      type="button"
                      className={`btn btn-sm icon-toggle ${inStack ? 'active' : ''}`}
                      onClick={() => onToggleStackPackage(stack.id, pkg)}
                    >
                      <Layers size={13} />
                      <span>{stack.name}</span>
                      {inStack && <Check size={13} />}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="section-block">
            <h3 className="section-heading">External Links</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => void openExternalUrl(pkg.registryUrl)}
              >
                <ExternalLink size={13} />
                Registry Page
              </button>
              {pkg.repositoryUrl && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => void openExternalUrl(pkg.repositoryUrl!)}
                >
                  <ExternalLink size={13} />
                  Source Repository
                </button>
              )}
              {pkg.docsUrl && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => void openExternalUrl(pkg.docsUrl!)}
                >
                  <ExternalLink size={13} />
                  Documentation
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
