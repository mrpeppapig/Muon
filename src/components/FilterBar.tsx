import { LayoutGrid, List, Radio, RotateCcw } from 'lucide-react';
import type {
  EcosystemFilter,
  FilterState,
  PackageCategory,
  SortOption,
} from '../types/package';

interface FilterBarProps {
  filters: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  resultCount: number;
  isLiveMode: boolean;
  compactView: boolean;
  onToggleCompact: () => void;
  availableLicenses: string[];
}

const ECOSYSTEMS: Array<{ id: EcosystemFilter; label: string }> = [
  { id: 'all', label: 'All Ecosystems' },
  { id: 'npm', label: 'npm' },
  { id: 'pypi', label: 'PyPI' },
  { id: 'crates', label: 'Crates.io' },
  { id: 'github', label: 'GitHub' },
];

const CATEGORIES: PackageCategory[] = [
  'All',
  'Frontend & UI',
  'Backend & API',
  'AI & Data',
  'CLI & DevTools',
  'State & Utilities',
  'Testing & Quality',
  'Mobile & Desktop',
];

const SORT_OPTIONS: Array<{ id: SortOption; label: string }> = [
  { id: 'relevance', label: 'Relevance' },
  { id: 'score', label: 'Health Score' },
  { id: 'stars', label: 'Most Stars' },
  { id: 'downloads', label: 'Downloads' },
  { id: 'updated', label: 'Recently Updated' },
];

export default function FilterBar({
  filters,
  onChange,
  onReset,
  resultCount,
  isLiveMode,
  compactView,
  onToggleCompact,
  availableLicenses,
}: FilterBarProps) {
  const hasActiveFilters =
    filters.ecosystem !== 'all' ||
    filters.category !== 'All' ||
    filters.license !== 'ALL' ||
    Boolean(filters.query.trim());

  return (
    <>
      <div className="ecosystem-strip" role="tablist" aria-label="Filter by ecosystem">
        {ECOSYSTEMS.map((eco) => (
          <button
            key={eco.id}
            type="button"
            role="tab"
            id={`eco-pill-${eco.id}`}
            aria-selected={filters.ecosystem === eco.id}
            className={`eco-pill ${filters.ecosystem === eco.id ? 'active' : ''}`}
            onClick={() => onChange({ ecosystem: eco.id })}
          >
            {eco.id !== 'all' && <span className={`eco-dot ${eco.id}`} />}
            <span>{eco.label}</span>
          </button>
        ))}
      </div>

      <div className="filter-toolbar">
        <div className="filter-group">
          <select
            id="filter-category-select"
            className="select-control"
            value={filters.category}
            onChange={(e) =>
              onChange({ category: e.target.value as PackageCategory })
            }
            aria-label="Filter by category"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <select
            id="filter-license-select"
            className="select-control"
            value={filters.license}
            onChange={(e) => onChange({ license: e.target.value })}
            aria-label="Filter by license"
          >
            <option value="ALL">Any License</option>
            {availableLicenses.map((lic) => (
              <option key={lic} value={lic}>
                {lic}
              </option>
            ))}
          </select>

          <select
            id="sort-select"
            className="select-control"
            value={filters.sort}
            onChange={(e) => onChange({ sort: e.target.value as SortOption })}
            aria-label="Sort packages"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                Sort: {opt.label}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onReset}
            >
              <RotateCcw size={13} />
              Reset
            </button>
          )}
        </div>

        <div className="result-summary">
          {isLiveMode && (
            <span className="live-indicator">
              <Radio size={12} />
              Live Registry
            </span>
          )}
          <span>
            {resultCount} {resultCount === 1 ? 'package' : 'packages'}
          </span>
          <button
            type="button"
            id="toggle-layout-btn"
            className="btn btn-icon-sm"
            onClick={onToggleCompact}
            title={compactView ? 'Switch to grid view' : 'Switch to compact list'}
            aria-label="Toggle layout density"
          >
            {compactView ? <LayoutGrid size={14} /> : <List size={14} />}
          </button>
        </div>
      </div>
    </>
  );
}
