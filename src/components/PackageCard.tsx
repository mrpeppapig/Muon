import { useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  GitCompareArrows,
  Scale,
  ShieldCheck,
  Star,
} from 'lucide-react';
import type { PackageItem, UserSettings } from '../types/package';
import {
  formatCompactNumber,
  formatInstallCommand,
  formatRelativeDate,
} from '../services/registryClient';
import { copyToClipboard, openExternalUrl } from '../services/platform';

interface PackageCardProps {
  pkg: PackageItem;
  settings: UserSettings;
  isFavorite: boolean;
  isComparing: boolean;
  onToggleFavorite: (pkg: PackageItem) => void;
  onToggleCompare: (pkg: PackageItem) => void;
  onInspect: (pkg: PackageItem) => void;
  onCopyFeedback: (message: string) => void;
}

const ECO_LABELS: Record<PackageItem['ecosystem'], string> = {
  npm: 'npm',
  pypi: 'PyPI',
  crates: 'Crates.io',
  github: 'GitHub',
};

export default function PackageCard({
  pkg,
  settings,
  isFavorite,
  isComparing,
  onToggleFavorite,
  onToggleCompare,
  onInspect,
  onCopyFeedback,
}: PackageCardProps) {
  const [copied, setCopied] = useState(false);

  const installCmd = formatInstallCommand(pkg, settings);
  const healthTier =
    pkg.health.overall >= 85
      ? 'high'
      : pkg.health.overall >= 70
        ? 'mid'
        : 'low';

  const handleCopy = async () => {
    const ok = await copyToClipboard(installCmd);
    if (ok) {
      setCopied(true);
      onCopyFeedback(`Copied: ${installCmd}`);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <article className="pkg-card" data-package-id={pkg.id}>
      <div className="pkg-card-head">
        <div className="pkg-title-block">
          <div className="pkg-name-row">
            <button
              type="button"
              className="pkg-name-btn"
              onClick={() => onInspect(pkg)}
            >
              {pkg.displayName || pkg.name}
            </button>
            <span className={`eco-badge ${pkg.ecosystem}`}>
              {ECO_LABELS[pkg.ecosystem]}
            </span>
            {pkg.version !== 'repo' && (
              <span className="pkg-version">v{pkg.version}</span>
            )}
          </div>
        </div>

        <span
          className={`health-chip ${healthTier}`}
          title={`Package Health Score: ${pkg.health.overall}/100`}
        >
          <ShieldCheck size={13} />
          {pkg.health.overall}
        </span>
      </div>

      <p className="pkg-description">{pkg.description}</p>

      {pkg.topics.length > 0 && (
        <div className="pkg-topics">
          <span className="topic-tag">{pkg.category}</span>
          {pkg.topics.slice(0, 4).map((topic) => (
            <span key={topic} className="topic-tag">
              #{topic}
            </span>
          ))}
        </div>
      )}

      <div className="pkg-stats-row">
        {pkg.stars > 0 && (
          <span className="pkg-stat" title="GitHub Stars">
            <Star size={13} />
            {formatCompactNumber(pkg.stars)}
          </span>
        )}
        {pkg.downloads > 0 && (
          <span className="pkg-stat" title="Monthly / Recent Downloads">
            <Download size={13} />
            {formatCompactNumber(pkg.downloads)}/mo
          </span>
        )}
        <span className="pkg-stat" title="License">
          <Scale size={13} />
          {pkg.license}
        </span>
        <span className="pkg-stat" title="Last updated">
          <Clock size={13} />
          {formatRelativeDate(pkg.updatedAt)}
        </span>
      </div>

      <div className="pkg-install-bar">
        <code className="pkg-install-code" title={installCmd}>
          {installCmd}
        </code>
        <button
          type="button"
          className="btn btn-ghost btn-icon-sm"
          onClick={handleCopy}
          title="Copy install command"
          aria-label={`Copy install command for ${pkg.name}`}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
      </div>

      <div className="pkg-card-footer">
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => onInspect(pkg)}
        >
          Inspect
        </button>

        <div className="pkg-footer-actions">
          <button
            type="button"
            className={`btn btn-sm icon-toggle ${isComparing ? 'active' : ''}`}
            onClick={() => onToggleCompare(pkg)}
            title={isComparing ? 'Remove from compare' : 'Add to side-by-side compare'}
            aria-pressed={isComparing}
          >
            <GitCompareArrows size={13} />
            <span>{isComparing ? 'Comparing' : 'Compare'}</span>
          </button>

          <button
            type="button"
            className={`btn btn-icon-sm icon-toggle ${isFavorite ? 'favorited' : ''}`}
            onClick={() => onToggleFavorite(pkg)}
            title={isFavorite ? 'Remove from saved' : 'Save package'}
            aria-label={isFavorite ? `Remove ${pkg.name} from saved` : `Save ${pkg.name}`}
          >
            <Bookmark size={14} fill={isFavorite ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            className="btn btn-icon-sm"
            onClick={() => void openExternalUrl(pkg.homepageUrl || pkg.registryUrl)}
            title="Open package homepage"
            aria-label={`Open ${pkg.name} website`}
          >
            <ExternalLink size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}
