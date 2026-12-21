export type Ecosystem = 'npm' | 'pypi' | 'crates' | 'github';

export type EcosystemFilter = 'all' | Ecosystem;

export type NavTab = 'explore' | 'trending' | 'popular' | 'stacks' | 'compare';

export type SortOption = 'relevance' | 'score' | 'stars' | 'downloads' | 'updated';

export type PackageCategory =
  | 'All'
  | 'Frontend & UI'
  | 'Backend & API'
  | 'AI & Data'
  | 'CLI & DevTools'
  | 'State & Utilities'
  | 'Testing & Quality'
  | 'Mobile & Desktop';

export type JsPackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun';
export type PyPackageManager = 'pip' | 'uv' | 'poetry';

export interface HealthBreakdown {
  overall: number; // 0 - 100
  maintenance: number; // 0 - 100
  popularity: number; // 0 - 100
  documentation: number; // 0 - 100
  licenseClarity: number; // 0 - 100
}

export interface PackageItem {
  id: string; // e.g., "npm:react", "pypi:fastapi", "crates:tokio", "github:facebook/react"
  name: string;
  displayName?: string;
  ecosystem: Ecosystem;
  version: string;
  description: string;
  category: Exclude<PackageCategory, 'All'>;
  language: string;
  license: string;
  topics: string[];
  stars: number;
  downloads: number; // monthly or recent downloads
  forks?: number;
  openIssues?: number;
  updatedAt: string; // ISO date string
  homepageUrl?: string;
  repositoryUrl?: string;
  registryUrl: string;
  docsUrl?: string;
  author?: string;
  installCommand: string;
  health: HealthBreakdown;
  isCustom?: boolean;
  source: 'curated' | 'live' | 'custom';
}

export interface ProjectStack {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  packageIds: string[];
}

export interface UserSettings {
  theme: 'dark' | 'light';
  jsManager: JsPackageManager;
  pyManager: PyPackageManager;
  githubToken: string;
  compactView: boolean;
}

export interface FilterState {
  query: string;
  ecosystem: EcosystemFilter;
  category: PackageCategory;
  license: string;
  sort: SortOption;
}
