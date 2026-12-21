import { useRef, useEffect, type FormEvent } from 'react';
import { Moon, Plus, Search, Settings, Sun, X } from 'lucide-react';
import MuonLogo from './MuonLogo';

interface TopBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmitSearch: () => void;
  isSearching: boolean;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenAddModal: () => void;
  onOpenSettings: () => void;
}

export default function TopBar({
  query,
  onQueryChange,
  onSubmitSearch,
  isSearching,
  theme,
  onToggleTheme,
  onOpenAddModal,
  onOpenSettings,
}: TopBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmitSearch();
  };

  return (
    <header className="topbar">
      <div className="mobile-brand">
        <div className="brand-mark" style={{ width: 30, height: 30 }}>
          <MuonLogo size={16} />
        </div>
        <span>Muon</span>
      </div>

      <form className="search-form" onSubmit={handleSubmit} role="search">
        <Search size={16} className="search-icon" />
        <input
          ref={inputRef}
          id="global-search-input"
          type="search"
          className="search-input"
          placeholder="Search npm, PyPI, Crates.io, or GitHub packages..."
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          aria-label="Search packages across ecosystems"
        />
        <div className="search-actions">
          {query && (
            <button
              type="button"
              className="btn btn-ghost btn-icon-sm"
              aria-label="Clear search"
              onClick={() => onQueryChange('')}
            >
              <X size={14} />
            </button>
          )}
          {!query && <span className="kbd-hint">Ctrl K</span>}
          <button
            type="submit"
            id="search-submit-btn"
            className="btn btn-primary btn-sm"
            disabled={isSearching}
          >
            {isSearching ? 'Searching…' : 'Search'}
          </button>
        </div>
      </form>

      <div className="topbar-actions">
        <button
          type="button"
          id="toggle-theme-btn"
          className="btn btn-icon"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-label="Toggle color theme"
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <button
          type="button"
          id="topbar-settings-btn"
          className="btn btn-icon"
          onClick={onOpenSettings}
          title="Preferences"
          aria-label="Open preferences"
        >
          <Settings size={16} />
        </button>

        <button
          type="button"
          id="open-add-library-btn"
          className="btn btn-primary"
          onClick={onOpenAddModal}
        >
          <Plus size={16} />
          <span className="btn-label-desktop">Add Library</span>
        </button>
      </div>
    </header>
  );
}
