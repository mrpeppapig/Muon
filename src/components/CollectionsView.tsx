import { useState, type FormEvent } from 'react';
import {
  Bookmark,
  Copy,
  Layers,
  Plus,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import type { PackageItem, ProjectStack, UserSettings } from '../types/package';
import { formatBulkInstallCommands } from '../services/registryClient';
import { copyToClipboard } from '../services/platform';
import PackageCard from './PackageCard';

interface CollectionsViewProps {
  favorites: PackageItem[];
  stacks: ProjectStack[];
  packageLookup: Map<string, PackageItem>;
  settings: UserSettings;
  compareIds: string[];
  onCreateStack: (name: string, description: string) => void;
  onDeleteStack: (stackId: string) => void;
  onRemoveFromStack: (stackId: string, pkgId: string) => void;
  onToggleFavorite: (pkg: PackageItem) => void;
  onToggleCompare: (pkg: PackageItem) => void;
  onInspect: (pkg: PackageItem) => void;
  onCopyFeedback: (msg: string) => void;
}

export default function CollectionsView({
  favorites,
  stacks,
  packageLookup,
  settings,
  compareIds,
  onCreateStack,
  onDeleteStack,
  onRemoveFromStack,
  onToggleFavorite,
  onToggleCompare,
  onInspect,
  onCopyFeedback,
}: CollectionsViewProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateStack(name.trim(), description.trim());
    setName('');
    setDescription('');
    setShowCreate(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Saved &amp; Project Stacks</h1>
          <p className="page-subtitle">
            Group packages by project to generate one-click multi-ecosystem install scripts.
          </p>
        </div>
        <button
          type="button"
          id="new-stack-btn"
          className="btn btn-primary"
          onClick={() => setShowCreate((v) => !v)}
        >
          <Plus size={15} />
          New Project Stack
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleSubmit}
          className="stack-card"
          style={{ maxWidth: 560 }}
        >
          <div className="field-group">
            <label className="field-label" htmlFor="stack-name-input">
              Stack Name
            </label>
            <input
              id="stack-name-input"
              className="text-input"
              placeholder="e.g., SaaS Dashboard, Rust CLI Tool, Mobile MVP"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="stack-desc-input">
              Description (optional)
            </label>
            <input
              id="stack-desc-input"
              className="text-input"
              placeholder="What is this project stack for?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setShowCreate(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-sm btn-primary">
              Create Stack
            </button>
          </div>
        </form>
      )}

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Layers size={16} color="var(--accent-text)" />
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            Project Stacks ({stacks.length})
          </h2>
        </div>

        {stacks.length === 0 ? (
          <div className="empty-state">
            <Layers size={28} color="var(--text-muted)" />
            <h3>No project stacks yet</h3>
            <p>
              Create a stack to bundle the libraries for your next app and copy all
              install commands in one click.
            </p>
          </div>
        ) : (
          <div className="stacks-layout">
            {stacks.map((stack) => {
              const items = stack.packageIds
                .map((id) => packageLookup.get(id))
                .filter((p): p is PackageItem => Boolean(p));
              const commands = formatBulkInstallCommands(items, settings);
              const scriptText = commands.join('\n');

              return (
                <article key={stack.id} className="stack-card">
                  <div className="pkg-card-head">
                    <div>
                      <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
                        {stack.name}
                      </h3>
                      {stack.description && (
                        <p
                          style={{
                            margin: '4px 0 0',
                            fontSize: 13,
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {stack.description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon-sm"
                      onClick={() => onDeleteStack(stack.id)}
                      title="Delete stack"
                      aria-label={`Delete stack ${stack.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {items.length === 0 ? (
                      <span className="field-hint">
                        Inspect any package and click &ldquo;{stack.name}&rdquo; to add it here.
                      </span>
                    ) : (
                      items.map((pkg) => (
                        <span
                          key={pkg.id}
                          className="topic-tag"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            fontFamily: 'var(--font-mono)',
                          }}
                        >
                          <button
                            type="button"
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                            }}
                            onClick={() => onInspect(pkg)}
                          >
                            {pkg.displayName || pkg.name}
                          </button>
                          <button
                            type="button"
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              display: 'inline-flex',
                              color: 'var(--text-muted)',
                            }}
                            onClick={() => onRemoveFromStack(stack.id, pkg.id)}
                            aria-label={`Remove ${pkg.name} from ${stack.name}`}
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))
                    )}
                  </div>

                  {commands.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span
                          style={{
                            fontSize: 11.5,
                            fontWeight: 600,
                            color: 'var(--text-muted)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <Terminal size={13} />
                          Combined Install Script
                        </span>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={async () => {
                            const ok = await copyToClipboard(scriptText);
                            if (ok) {
                              onCopyFeedback(`Copied install script for ${stack.name}`);
                            }
                          }}
                        >
                          <Copy size={12} />
                          Copy Script
                        </button>
                      </div>
                      <pre className="stack-code-box" style={{ margin: 0 }}>
                        {scriptText}
                      </pre>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bookmark size={16} color="#f59e0b" />
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            Saved Bookmarks ({favorites.length})
          </h2>
        </div>

        {favorites.length === 0 ? (
          <div className="empty-state">
            <Bookmark size={28} color="var(--text-muted)" />
            <h3>No saved bookmarks yet</h3>
            <p>
              Bookmark promising packages while searching so you can revisit them offline
              or drop them into a project stack.
            </p>
          </div>
        ) : (
          <div className={`package-grid ${settings.compactView ? 'compact' : ''}`}>
            {favorites.map((pkg) => (
              <PackageCard
                key={pkg.id}
                pkg={pkg}
                settings={settings}
                isFavorite={true}
                isComparing={compareIds.includes(pkg.id)}
                onToggleFavorite={onToggleFavorite}
                onToggleCompare={onToggleCompare}
                onInspect={onInspect}
                onCopyFeedback={onCopyFeedback}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
