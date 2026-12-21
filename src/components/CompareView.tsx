import { Copy, ExternalLink, GitCompareArrows, Trash2, X } from 'lucide-react';
import type { PackageItem, UserSettings } from '../types/package';
import {
  formatCompactNumber,
  formatInstallCommand,
  formatRelativeDate,
} from '../services/registryClient';
import { copyToClipboard, openExternalUrl } from '../services/platform';

interface CompareViewProps {
  packages: PackageItem[];
  settings: UserSettings;
  onRemove: (pkgId: string) => void;
  onClearAll: () => void;
  onInspect: (pkg: PackageItem) => void;
  onNavigateExplore: () => void;
  onCopyFeedback: (msg: string) => void;
}

export default function CompareView({
  packages,
  settings,
  onRemove,
  onClearAll,
  onInspect,
  onNavigateExplore,
  onCopyFeedback,
}: CompareViewProps) {
  if (packages.length === 0) {
    return (
      <div className="empty-state">
        <GitCompareArrows size={32} color="var(--text-muted)" />
        <h3>No packages selected for comparison</h3>
        <p>
          Click <strong>Compare</strong> on up to 4 packages while exploring to evaluate
          health scores, adoption, licenses, and install commands side by side.
        </p>
        <button type="button" className="btn btn-primary" onClick={onNavigateExplore}>
          Browse Packages
        </button>
      </div>
    );
  }

  const maxHealth = Math.max(...packages.map((p) => p.health.overall));
  const maxStars = Math.max(...packages.map((p) => p.stars));
  const maxDownloads = Math.max(...packages.map((p) => p.downloads));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Compare Packages</h1>
          <p className="page-subtitle">
            Side-by-side matrix for {packages.length} of 4 slots. Highest metrics are highlighted.
          </p>
        </div>
        <button type="button" className="btn btn-sm" onClick={onClearAll}>
          <Trash2 size={13} />
          Clear All
        </button>
      </div>

      <div className="compare-table-wrap">
        <table className="compare-table">
          <thead>
            <tr>
              <th>Package</th>
              {packages.map((pkg) => (
                <td key={pkg.id}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <div>
                      <button
                        type="button"
                        className="pkg-name-btn"
                        onClick={() => onInspect(pkg)}
                      >
                        {pkg.displayName || pkg.name}
                      </button>
                      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                        <span className={`eco-badge ${pkg.ecosystem}`}>
                          {pkg.ecosystem}
                        </span>
                        {pkg.version !== 'repo' && (
                          <span className="pkg-version">v{pkg.version}</span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon-sm"
                      onClick={() => onRemove(pkg.id)}
                      aria-label={`Remove ${pkg.name} from compare`}
                    >
                      <X size={14} />
                    </button>
                  </div>
                </td>
              ))}
            </tr>
          </thead>

          <tbody>
            <tr>
              <th>Health Score</th>
              {packages.map((pkg) => (
                <td
                  key={pkg.id}
                  className={
                    packages.length > 1 && pkg.health.overall === maxHealth
                      ? 'compare-winner'
                      : ''
                  }
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {pkg.health.overall} / 100
                </td>
              ))}
            </tr>
            <tr>
              <th>Category</th>
              {packages.map((pkg) => (
                <td key={pkg.id}>{pkg.category}</td>
              ))}
            </tr>
            <tr>
              <th>Language</th>
              {packages.map((pkg) => (
                <td key={pkg.id}>{pkg.language}</td>
              ))}
            </tr>
            <tr>
              <th>Monthly Downloads</th>
              {packages.map((pkg) => (
                <td
                  key={pkg.id}
                  className={
                    packages.length > 1 && maxDownloads > 0 && pkg.downloads === maxDownloads
                      ? 'compare-winner'
                      : ''
                  }
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {formatCompactNumber(pkg.downloads)}
                </td>
              ))}
            </tr>
            <tr>
              <th>GitHub Stars</th>
              {packages.map((pkg) => (
                <td
                  key={pkg.id}
                  className={
                    packages.length > 1 && maxStars > 0 && pkg.stars === maxStars
                      ? 'compare-winner'
                      : ''
                  }
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {formatCompactNumber(pkg.stars)}
                </td>
              ))}
            </tr>
            <tr>
              <th>License</th>
              {packages.map((pkg) => (
                <td key={pkg.id}>{pkg.license}</td>
              ))}
            </tr>
            <tr>
              <th>Last Updated</th>
              {packages.map((pkg) => (
                <td key={pkg.id}>{formatRelativeDate(pkg.updatedAt)}</td>
              ))}
            </tr>
            <tr>
              <th>Summary</th>
              {packages.map((pkg) => (
                <td key={pkg.id} style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                  {pkg.description}
                </td>
              ))}
            </tr>
            <tr>
              <th>Install</th>
              {packages.map((pkg) => {
                const cmd = formatInstallCommand(pkg, settings);
                return (
                  <td key={pkg.id}>
                    <div className="pkg-install-bar">
                      <code className="pkg-install-code">{cmd}</code>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon-sm"
                        onClick={async () => {
                          const ok = await copyToClipboard(cmd);
                          if (ok) onCopyFeedback(`Copied: ${cmd}`);
                        }}
                        aria-label={`Copy install command for ${pkg.name}`}
                      >
                        <Copy size={13} />
                      </button>
                    </div>
                  </td>
                );
              })}
            </tr>
            <tr>
              <th>Links</th>
              {packages.map((pkg) => (
                <td key={pkg.id}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => void openExternalUrl(pkg.homepageUrl || pkg.registryUrl)}
                  >
                    <ExternalLink size={13} />
                    Open
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
