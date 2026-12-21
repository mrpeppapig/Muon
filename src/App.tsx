import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  PackageSearch,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import type {
  FilterState,
  NavTab,
  PackageItem,
  ProjectStack,
  UserSettings,
} from './types/package';
import { CURATED_CATALOG, TRENDING_IDS } from './data/curatedCatalog';
import { searchAllEcosystems } from './services/registryClient';
import {
  exportWorkspaceBackup,
  loadCompareIds,
  loadCustomPackages,
  loadFavorites,
  loadPackageCache,
  loadSettings,
  loadStacks,
  parseWorkspaceBackup,
  saveCompareIds,
  saveCustomPackages,
  saveFavorites,
  savePackageCache,
  saveSettings,
  saveStacks,
} from './services/storage';
import { getRuntimeInfo, type RuntimeInfo } from './services/platform';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import FilterBar from './components/FilterBar';
import PackageCard from './components/PackageCard';
import PackageDetailDrawer from './components/PackageDetailDrawer';
import CompareView from './components/CompareView';
import CollectionsView from './components/CollectionsView';
import AddLibraryModal from './components/AddLibraryModal';
import SettingsModal from './components/SettingsModal';

const INITIAL_FILTERS: FilterState = {
  query: '',
  ecosystem: 'all',
  category: 'All',
  license: 'ALL',
  sort: 'relevance',
};

const QUICK_SEARCH_CHIPS = [
  'auth',
  'router',
  'database',
  'chart',
  'llm',
  'testing',
  'http',
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('explore');
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavorites());
  const [compareIds, setCompareIds] = useState<string[]>(() => loadCompareIds());
  const [customPackages, setCustomPackages] = useState<PackageItem[]>(() =>
    loadCustomPackages()
  );
  const [stacks, setStacks] = useState<ProjectStack[]>(() => loadStacks());
  const [packageCache, setPackageCache] = useState<Record<string, PackageItem>>(() =>
    loadPackageCache()
  );

  const [liveResults, setLiveResults] = useState<PackageItem[]>([]);
  const [lastLiveQuery, setLastLiveQuery] = useState<string>('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchNotice, setSearchNotice] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const [inspectedPkg, setInspectedPkg] = useState<PackageItem | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [runtimeInfo, setRuntimeInfo] = useState<RuntimeInfo>({
    version: '1.0.0',
    platform: 'web',
    runtime: 'web',
  });

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    void getRuntimeInfo().then(setRuntimeInfo);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute(
        'content',
        settings.theme === 'dark' ? '#0B0F17' : '#F5F7FB'
      );
    }
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveFavorites(favoriteIds);
  }, [favoriteIds]);

  useEffect(() => {
    saveCompareIds(compareIds);
  }, [compareIds]);

  useEffect(() => {
    saveCustomPackages(customPackages);
  }, [customPackages]);

  useEffect(() => {
    saveStacks(stacks);
  }, [stacks]);

  useEffect(() => {
    savePackageCache(packageCache);
  }, [packageCache]);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const cachePackages = useCallback((items: PackageItem[]) => {
    if (items.length === 0) return;
    setPackageCache((prev) => {
      const next = { ...prev };
      for (const item of items) {
        next[item.id] = item;
      }
      return next;
    });
  }, []);

  const packageLookup = useMemo(() => {
    const map = new Map<string, PackageItem>();
    for (const p of CURATED_CATALOG) map.set(p.id, p);
    for (const p of Object.values(packageCache)) map.set(p.id, p);
    for (const p of liveResults) map.set(p.id, p);
    for (const p of customPackages) map.set(p.id, p);
    return map;
  }, [packageCache, liveResults, customPackages]);

  const runLiveSearch = useCallback(
    async (explicitQuery?: string, explicitEco?: FilterState['ecosystem']) => {
      const q = (explicitQuery ?? filters.query).trim();
      const eco = explicitEco ?? filters.ecosystem;
      if (!q) {
        setLiveResults([]);
        setLastLiveQuery('');
        setSearchNotice(null);
        return;
      }

      if (activeTab === 'stacks' || activeTab === 'compare') {
        setActiveTab('explore');
      }

      setIsSearching(true);
      setSearchNotice(null);
      try {
        const { items, errors } = await searchAllEcosystems(
          q,
          eco,
          settings.githubToken
        );
        setLiveResults(items);
        setLastLiveQuery(q);
        cachePackages(items);

        if (errors.length > 0 && items.length > 0) {
          setSearchNotice(
            `Partial registry response (${errors.join(' · ')}) — showing available results.`
          );
        } else if (errors.length > 0 && items.length === 0) {
          setSearchNotice(
            'Live registries were unreachable or rate-limited. Showing matching local catalog packages.'
          );
        }
      } catch {
        setSearchNotice('Network unavailable. Showing local catalog matches.');
      } finally {
        setIsSearching(false);
      }
    },
    [filters.query, filters.ecosystem, activeTab, settings.githubToken, cachePackages]
  );

  const handleQueryChange = (value: string) => {
    setFilters((prev) => ({ ...prev, query: value }));
    if (!value.trim()) {
      setLiveResults([]);
      setLastLiveQuery('');
      setSearchNotice(null);
    }
  };

  const handleUpdateFilters = (patch: Partial<FilterState>) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      if (patch.ecosystem && prev.query.trim() && lastLiveQuery) {
        void runLiveSearch(next.query, patch.ecosystem);
      }
      return next;
    });
  };

  const basePackages = useMemo(() => {
    const merged = new Map<string, PackageItem>();

    // Live results take top precedence when a live query is active
    if (lastLiveQuery && filters.query.trim().toLowerCase() === lastLiveQuery.toLowerCase()) {
      for (const item of liveResults) merged.set(item.id, item);
    }

    // Always include custom libraries + curated catalog
    for (const item of customPackages) {
      if (!merged.has(item.id)) merged.set(item.id, item);
    }
    for (const item of CURATED_CATALOG) {
      if (!merged.has(item.id)) merged.set(item.id, item);
    }

    let list = Array.from(merged.values());

    if (activeTab === 'trending' && !filters.query.trim()) {
      list = list.filter((p) => TRENDING_IDS.has(p.id) || p.isCustom);
    } else if (activeTab === 'popular' && !filters.query.trim()) {
      list = [...list].sort(
        (a, b) =>
          b.downloads + b.stars * 250 - (a.downloads + a.stars * 250)
      );
    }

    return list;
  }, [liveResults, lastLiveQuery, filters.query, customPackages, activeTab]);

  const availableLicenses = useMemo(() => {
    const set = new Set<string>();
    for (const p of basePackages) {
      if (p.license && p.license !== 'Unknown') set.add(p.license);
    }
    return Array.from(set).sort();
  }, [basePackages]);

  const visiblePackages = useMemo(() => {
    const q = filters.query.trim().toLowerCase();

    const filtered = basePackages.filter((pkg) => {
      if (filters.ecosystem !== 'all' && pkg.ecosystem !== filters.ecosystem) {
        return false;
      }
      if (filters.category !== 'All' && pkg.category !== filters.category) {
        return false;
      }
      if (filters.license !== 'ALL' && pkg.license !== filters.license) {
        return false;
      }
      if (q) {
        if (pkg.source === 'live' && lastLiveQuery.toLowerCase() === q) {
          return true;
        }
        const hay = `${pkg.name} ${pkg.displayName ?? ''} ${pkg.description} ${pkg.language} ${pkg.category} ${pkg.topics.join(' ')}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    const sorted = [...filtered];
    if (filters.sort === 'score') {
      sorted.sort((a, b) => b.health.overall - a.health.overall);
    } else if (filters.sort === 'stars') {
      sorted.sort((a, b) => b.stars - a.stars);
    } else if (filters.sort === 'downloads') {
      sorted.sort((a, b) => b.downloads - a.downloads);
    } else if (filters.sort === 'updated') {
      sorted.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    } else if (q) {
      // Relevance: exact name match first, then live/high-health
      sorted.sort((a, b) => {
        const aExact = a.name.toLowerCase() === q ? 100 : a.name.toLowerCase().includes(q) ? 40 : 0;
        const bExact = b.name.toLowerCase() === q ? 100 : b.name.toLowerCase().includes(q) ? 40 : 0;
        return bExact + b.health.overall - (aExact + a.health.overall);
      });
    }

    return sorted;
  }, [basePackages, filters, lastLiveQuery]);

  const favoritePackages = useMemo(
    () =>
      favoriteIds
        .map((id) => packageLookup.get(id))
        .filter((p): p is PackageItem => Boolean(p)),
    [favoriteIds, packageLookup]
  );

  const comparePackages = useMemo(
    () =>
      compareIds
        .map((id) => packageLookup.get(id))
        .filter((p): p is PackageItem => Boolean(p)),
    [compareIds, packageLookup]
  );

  const handleToggleFavorite = (pkg: PackageItem) => {
    cachePackages([pkg]);
    setFavoriteIds((prev) => {
      const exists = prev.includes(pkg.id);
      showToast(
        exists ? `Removed ${pkg.name} from saved` : `Saved ${pkg.name}`
      );
      return exists ? prev.filter((id) => id !== pkg.id) : [pkg.id, ...prev];
    });
  };

  const handleToggleCompare = (pkg: PackageItem) => {
    cachePackages([pkg]);
    setCompareIds((prev) => {
      if (prev.includes(pkg.id)) {
        showToast(`Removed ${pkg.name} from compare`);
        return prev.filter((id) => id !== pkg.id);
      }
      if (prev.length >= 4) {
        showToast('Compare supports up to 4 packages at once');
        return prev;
      }
      showToast(`Added ${pkg.name} to compare (${prev.length + 1}/4)`);
      return [...prev, pkg.id];
    });
  };

  const handleAddCustomPackage = (pkg: PackageItem) => {
    cachePackages([pkg]);
    setCustomPackages((prev) => [pkg, ...prev.filter((p) => p.id !== pkg.id)]);
    setFavoriteIds((prev) => (prev.includes(pkg.id) ? prev : [pkg.id, ...prev]));
    setInspectedPkg(pkg);
    showToast(`Added ${pkg.name} to your workspace`);
  };

  const handleDeleteCustom = (pkgId: string) => {
    setCustomPackages((prev) => prev.filter((p) => p.id !== pkgId));
    showToast('Removed custom library');
  };

  const handleCreateStack = (name: string, description: string) => {
    const newStack: ProjectStack = {
      id: `stack-${Date.now()}`,
      name,
      description,
      createdAt: new Date().toISOString(),
      packageIds: [],
    };
    setStacks((prev) => [newStack, ...prev]);
    showToast(`Created project stack "${name}"`);
  };

  const handleDeleteStack = (stackId: string) => {
    setStacks((prev) => prev.filter((s) => s.id !== stackId));
    showToast('Deleted project stack');
  };

  const handleToggleStackPackage = (stackId: string, pkg: PackageItem) => {
    cachePackages([pkg]);
    setStacks((prev) =>
      prev.map((stack) => {
        if (stack.id !== stackId) return stack;
        const exists = stack.packageIds.includes(pkg.id);
        showToast(
          exists
            ? `Removed ${pkg.name} from ${stack.name}`
            : `Added ${pkg.name} to ${stack.name}`
        );
        return {
          ...stack,
          packageIds: exists
            ? stack.packageIds.filter((id) => id !== pkg.id)
            : [...stack.packageIds, pkg.id],
        };
      })
    );
  };

  const handleRemoveFromStack = (stackId: string, pkgId: string) => {
    setStacks((prev) =>
      prev.map((stack) =>
        stack.id === stackId
          ? {
              ...stack,
              packageIds: stack.packageIds.filter((id) => id !== pkgId),
            }
          : stack
      )
    );
  };

  const handleExportBackup = () => {
    const json = exportWorkspaceBackup({
      favorites: favoriteIds,
      stacks,
      customPackages,
      settings,
    });
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `muon-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported workspace backup JSON');
  };

  const handleImportBackup = (rawJson: string) => {
    const parsed = parseWorkspaceBackup(rawJson);
    if (!parsed) {
      showToast('Invalid workspace JSON file');
      return;
    }
    if (Array.isArray(parsed.favorites)) setFavoriteIds(parsed.favorites);
    if (Array.isArray(parsed.stacks)) setStacks(parsed.stacks);
    if (Array.isArray(parsed.customPackages)) {
      setCustomPackages(parsed.customPackages);
      cachePackages(parsed.customPackages);
    }
    if (parsed.settings) {
      setSettings((prev) => ({ ...prev, ...parsed.settings }));
    }
    showToast('Imported workspace backup');
  };

  const pageMeta: Record<NavTab, { title: string; subtitle: string }> = {
    explore: {
      title: lastLiveQuery ? `Search: "${lastLiveQuery}"` : 'Explore Packages',
      subtitle:
        'Discover vetted libraries across npm, PyPI, Crates.io, and GitHub with transparent health scores.',
    },
    trending: {
      title: 'Trending Now',
      subtitle:
        'Fast-rising developer tools, runtimes, and frameworks shaping modern software stacks.',
    },
    popular: {
      title: 'Most Popular',
      subtitle:
        'Battle-tested packages ranked by adoption, monthly downloads, and community stars.',
    },
    stacks: {
      title: 'Saved & Project Stacks',
      subtitle: '',
    },
    compare: {
      title: 'Compare Packages',
      subtitle: '',
    },
  };

  const isDiscoveryTab =
    activeTab === 'explore' ||
    activeTab === 'trending' ||
    activeTab === 'popular';

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        savedCount={favoriteIds.length}
        compareCount={compareIds.length}
        customCount={customPackages.length}
        runtimeInfo={runtimeInfo}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="main-column">
        <TopBar
          query={filters.query}
          onQueryChange={handleQueryChange}
          onSubmitSearch={() => void runLiveSearch()}
          isSearching={isSearching}
          theme={settings.theme}
          onToggleTheme={() =>
            setSettings((prev) => ({
              ...prev,
              theme: prev.theme === 'dark' ? 'light' : 'dark',
            }))
          }
          onOpenAddModal={() => setAddModalOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main className="page-body">
          {isOffline && (
            <div className="status-banner" role="status">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <WifiOff size={15} />
                Offline mode — browsing curated catalog, saved bookmarks, and local stacks.
              </span>
            </div>
          )}

          {isDiscoveryTab && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">{pageMeta[activeTab].title}</h1>
                  <p className="page-subtitle">{pageMeta[activeTab].subtitle}</p>
                </div>

                {!filters.query.trim() && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {QUICK_SEARCH_CHIPS.map((term) => (
                      <button
                        key={term}
                        type="button"
                        className="btn btn-sm"
                        onClick={() => {
                          setFilters((prev) => ({ ...prev, query: term }));
                          void runLiveSearch(term);
                        }}
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <FilterBar
                filters={filters}
                onChange={handleUpdateFilters}
                onReset={() => {
                  setFilters(INITIAL_FILTERS);
                  setLiveResults([]);
                  setLastLiveQuery('');
                  setSearchNotice(null);
                }}
                resultCount={visiblePackages.length}
                isLiveMode={Boolean(lastLiveQuery && liveResults.length > 0)}
                compactView={settings.compactView}
                onToggleCompact={() =>
                  setSettings((prev) => ({
                    ...prev,
                    compactView: !prev.compactView,
                  }))
                }
                availableLicenses={availableLicenses}
              />

              {searchNotice && (
                <div className="status-banner" role="status">
                  <span>{searchNotice}</span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => void runLiveSearch()}
                  >
                    <RefreshCw size={12} />
                    Retry
                  </button>
                </div>
              )}

              {isSearching ? (
                <div
                  className={`package-grid ${settings.compactView ? 'compact' : ''}`}
                  aria-busy="true"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div key={n} className="skeleton-card" />
                  ))}
                </div>
              ) : visiblePackages.length === 0 ? (
                <div className="empty-state">
                  <PackageSearch size={32} color="var(--text-muted)" />
                  <h3>No matching packages</h3>
                  <p>
                    {filters.query.trim()
                      ? `Press Search to query live registries (npm, PyPI, Crates.io, GitHub) for "${filters.query.trim()}", or loosen active filters.`
                      : 'Try clearing one of your active category or license filters.'}
                  </p>
                  <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                    {filters.query.trim() && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => void runLiveSearch()}
                      >
                        Search Live Registries
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setFilters(INITIAL_FILTERS);
                        setLiveResults([]);
                        setLastLiveQuery('');
                      }}
                    >
                      Reset Filters
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className={`package-grid ${settings.compactView ? 'compact' : ''}`}
                >
                  {visiblePackages.map((pkg) => (
                    <PackageCard
                      key={pkg.id}
                      pkg={pkg}
                      settings={settings}
                      isFavorite={favoriteIds.includes(pkg.id)}
                      isComparing={compareIds.includes(pkg.id)}
                      onToggleFavorite={handleToggleFavorite}
                      onToggleCompare={handleToggleCompare}
                      onInspect={setInspectedPkg}
                      onCopyFeedback={showToast}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'stacks' && (
            <CollectionsView
              favorites={favoritePackages}
              stacks={stacks}
              packageLookup={packageLookup}
              settings={settings}
              compareIds={compareIds}
              onCreateStack={handleCreateStack}
              onDeleteStack={handleDeleteStack}
              onRemoveFromStack={handleRemoveFromStack}
              onToggleFavorite={handleToggleFavorite}
              onToggleCompare={handleToggleCompare}
              onInspect={setInspectedPkg}
              onCopyFeedback={showToast}
            />
          )}

          {activeTab === 'compare' && (
            <CompareView
              packages={comparePackages}
              settings={settings}
              onRemove={(id) =>
                setCompareIds((prev) => prev.filter((item) => item !== id))
              }
              onClearAll={() => {
                setCompareIds([]);
                showToast('Cleared comparison list');
              }}
              onInspect={setInspectedPkg}
              onNavigateExplore={() => setActiveTab('explore')}
              onCopyFeedback={showToast}
            />
          )}
        </main>
      </div>

      <PackageDetailDrawer
        pkg={inspectedPkg}
        settings={settings}
        isFavorite={inspectedPkg ? favoriteIds.includes(inspectedPkg.id) : false}
        isComparing={inspectedPkg ? compareIds.includes(inspectedPkg.id) : false}
        stacks={stacks}
        onClose={() => setInspectedPkg(null)}
        onToggleFavorite={handleToggleFavorite}
        onToggleCompare={handleToggleCompare}
        onToggleStackPackage={handleToggleStackPackage}
        onDeleteCustom={handleDeleteCustom}
        onCopyFeedback={showToast}
      />

      <AddLibraryModal
        open={addModalOpen}
        githubToken={settings.githubToken}
        onClose={() => setAddModalOpen(false)}
        onAddPackage={handleAddCustomPackage}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onUpdate={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onClose={() => setSettingsOpen(false)}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={15} color="var(--health-high)" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
