import { useState, type FormEvent } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import type { Ecosystem, PackageItem } from '../types/package';
import { lookupSinglePackage } from '../services/registryClient';

interface AddLibraryModalProps {
  open: boolean;
  githubToken: string;
  onClose: () => void;
  onAddPackage: (pkg: PackageItem) => void;
}

const PLACEHOLDERS: Record<Ecosystem, string> = {
  npm: 'e.g., axios, zod, or @tanstack/react-table',
  pypi: 'e.g., requests, fastapi, or langchain',
  crates: 'e.g., tokio, serde, or clap',
  github: 'e.g., mrpeppapig/Muon or https://github.com/vercel/next.js',
};

export default function AddLibraryModal({
  open,
  githubToken,
  onClose,
  onAddPackage,
}: AddLibraryModalProps) {
  const [ecosystem, setEcosystem] = useState<Ecosystem>('npm');
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const pkg = await lookupSinglePackage(ecosystem, identifier, githubToken);
      onAddPackage(pkg);
      setIdentifier('');
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not find that package. Double-check the name and network connection.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-library-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="add-library-title" className="modal-title">
            Add Library to Workspace
          </h2>
          <button
            type="button"
            className="btn btn-icon-sm"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="field-group">
              <span className="field-label">Ecosystem</span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(['npm', 'pypi', 'crates', 'github'] as Ecosystem[]).map((eco) => (
                  <button
                    key={eco}
                    type="button"
                    className={`eco-pill ${ecosystem === eco ? 'active' : ''}`}
                    onClick={() => {
                      setEcosystem(eco);
                      setError(null);
                    }}
                  >
                    <span className={`eco-dot ${eco}`} />
                    {eco === 'crates'
                      ? 'Crates.io'
                      : eco === 'pypi'
                        ? 'PyPI'
                        : eco === 'github'
                          ? 'GitHub'
                          : 'npm'}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="add-pkg-input">
                Package Name or URL
              </label>
              <input
                id="add-pkg-input"
                className="text-input"
                placeholder={PLACEHOLDERS[ecosystem]}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoFocus
                required
              />
              <span className="field-hint">
                Muon fetches live version, license, metrics, and health data directly from the registry.
              </span>
            </div>

            {error && <div className="error-text">{error}</div>}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              id="confirm-add-library-btn"
              className="btn btn-primary"
              disabled={loading || !identifier.trim()}
            >
              {loading ? <Loader2 size={15} /> : <Plus size={15} />}
              {loading ? 'Fetching…' : 'Fetch & Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
