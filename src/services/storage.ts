import type { PackageItem, ProjectStack, UserSettings } from '../types/package';

const STORAGE_KEYS = {
  favorites: 'muon.v1.favorites',
  packageCache: 'muon.v1.packageCache',
  customPackages: 'muon.v1.customPackages',
  stacks: 'muon.v1.stacks',
  compareIds: 'muon.v1.compareIds',
  settings: 'muon.v1.settings',
  recentSearches: 'muon.v1.recentSearches',
} as const;

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'dark',
  jsManager: 'npm',
  pyManager: 'pip',
  githubToken: '',
  compactView: false,
};

export const DEFAULT_STACKS: ProjectStack[] = [
  {
    id: 'stack-modern-web',
    name: 'Modern Web App',
    description: 'Fast React + TypeScript frontend stack with icons, schema validation, and data fetching.',
    createdAt: '2026-01-15T00:00:00.000Z',
    packageIds: ['npm:react', 'npm:vite', 'npm:zod', 'npm:@tanstack/react-query', 'npm:lucide-react'],
  },
  {
    id: 'stack-python-api',
    name: 'Python AI & API',
    description: 'High-performance async API service with typed validation and HTTP tooling.',
    createdAt: '2026-01-20T00:00:00.000Z',
    packageIds: ['pypi:fastapi', 'pypi:pydantic', 'pypi:httpx', 'pypi:ruff'],
  },
];

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSettings(): UserSettings {
  const stored = safeRead<Partial<UserSettings>>(STORAGE_KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...stored };
}

export function saveSettings(settings: UserSettings): void {
  safeWrite(STORAGE_KEYS.settings, settings);
}

export function loadFavorites(): string[] {
  return safeRead<string[]>(STORAGE_KEYS.favorites, ['npm:vite', 'pypi:fastapi', 'crates:tokio']);
}

export function saveFavorites(ids: string[]): void {
  safeWrite(STORAGE_KEYS.favorites, ids);
}

export function loadCompareIds(): string[] {
  return safeRead<string[]>(STORAGE_KEYS.compareIds, ['npm:zustand', 'npm:@tanstack/react-query']);
}

export function saveCompareIds(ids: string[]): void {
  safeWrite(STORAGE_KEYS.compareIds, ids.slice(0, 4));
}

export function loadCustomPackages(): PackageItem[] {
  return safeRead<PackageItem[]>(STORAGE_KEYS.customPackages, []);
}

export function saveCustomPackages(packages: PackageItem[]): void {
  safeWrite(STORAGE_KEYS.customPackages, packages);
}

export function loadPackageCache(): Record<string, PackageItem> {
  return safeRead<Record<string, PackageItem>>(STORAGE_KEYS.packageCache, {});
}

export function savePackageCache(cache: Record<string, PackageItem>): void {
  // Keep up to 250 cached packages so storage stays nimble
  const entries = Object.entries(cache).slice(-250);
  safeWrite(STORAGE_KEYS.packageCache, Object.fromEntries(entries));
}

export function loadStacks(): ProjectStack[] {
  const existing = safeRead<ProjectStack[] | null>(STORAGE_KEYS.stacks, null);
  if (existing === null) {
    return DEFAULT_STACKS;
  }
  return existing;
}

export function saveStacks(stacks: ProjectStack[]): void {
  safeWrite(STORAGE_KEYS.stacks, stacks);
}

export function loadRecentSearches(): string[] {
  return safeRead<string[]>(STORAGE_KEYS.recentSearches, []);
}

export function saveRecentSearches(searches: string[]): void {
  safeWrite(STORAGE_KEYS.recentSearches, searches.slice(0, 8));
}

export interface WorkspaceBackup {
  exportedAt: string;
  version: string;
  favorites: string[];
  stacks: ProjectStack[];
  customPackages: PackageItem[];
  settings: Omit<UserSettings, 'githubToken'>;
}

export function exportWorkspaceBackup(data: {
  favorites: string[];
  stacks: ProjectStack[];
  customPackages: PackageItem[];
  settings: UserSettings;
}): string {
  const { githubToken: _omit, ...safeSettings } = data.settings;
  const payload: WorkspaceBackup = {
    exportedAt: new Date().toISOString(),
    version: '1.0.0',
    favorites: data.favorites,
    stacks: data.stacks,
    customPackages: data.customPackages,
    settings: safeSettings,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseWorkspaceBackup(raw: string): Partial<WorkspaceBackup> | null {
  try {
    const parsed = JSON.parse(raw) as Partial<WorkspaceBackup>;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}
