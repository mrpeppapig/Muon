import type {
  Ecosystem,
  EcosystemFilter,
  HealthBreakdown,
  PackageCategory,
  PackageItem,
  UserSettings,
} from '../types/package';

const OSI_LICENSES = new Set([
  'MIT',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'MPL-2.0',
  'GPL-3.0',
  'LGPL-3.0',
  'Unlicense',
  '0BSD',
  'MIT OR Apache-2.0',
  'Apache-2.0 OR MIT',
]);

export function computeHealthScore(params: {
  updatedAt?: string;
  stars?: number;
  downloads?: number;
  hasDocs?: boolean;
  hasRepo?: boolean;
  hasDescription?: boolean;
  license?: string;
}): HealthBreakdown {
  const now = Date.now();
  const updatedMs = params.updatedAt ? Date.parse(params.updatedAt) : NaN;
  const daysSinceUpdate = Number.isNaN(updatedMs)
    ? 365
    : Math.max(0, (now - updatedMs) / (1000 * 60 * 60 * 24));

  let maintenance = 45;
  if (daysSinceUpdate <= 30) maintenance = 98;
  else if (daysSinceUpdate <= 90) maintenance = 90;
  else if (daysSinceUpdate <= 180) maintenance = 80;
  else if (daysSinceUpdate <= 365) maintenance = 68;
  else if (daysSinceUpdate <= 730) maintenance = 52;
  else maintenance = 35;

  const stars = Math.max(0, params.stars ?? 0);
  const downloads = Math.max(0, params.downloads ?? 0);
  const starScore = stars > 0 ? Math.min(100, Math.round(Math.log10(stars + 1) * 21)) : 0;
  const dlScore = downloads > 0 ? Math.min(100, Math.round(Math.log10(downloads + 1) * 14)) : 0;
  const popularity = Math.min(100, Math.max(starScore, dlScore, Math.round((starScore + dlScore) / 2)));

  let documentation = 30;
  if (params.hasDescription) documentation += 25;
  if (params.hasRepo) documentation += 20;
  if (params.hasDocs) documentation += 25;
  documentation = Math.min(100, documentation);

  const normalizedLicense = (params.license ?? '').trim();
  let licenseClarity = 40;
  if (OSI_LICENSES.has(normalizedLicense)) {
    licenseClarity = 100;
  } else if (
    normalizedLicense &&
    normalizedLicense.toLowerCase() !== 'unknown' &&
    normalizedLicense.toLowerCase() !== 'none'
  ) {
    licenseClarity = 75;
  }

  const overall = Math.round(
    maintenance * 0.35 +
      popularity * 0.35 +
      documentation * 0.15 +
      licenseClarity * 0.15
  );

  return {
    overall: Math.max(10, Math.min(100, overall)),
    maintenance,
    popularity,
    documentation,
    licenseClarity,
  };
}

export function inferCategory(
  name: string,
  description: string,
  topics: string[]
): Exclude<PackageCategory, 'All'> {
  const haystack = `${name} ${description} ${topics.join(' ')}`.toLowerCase();

  if (/\b(test|testing|vitest|jest|playwright|cypress|pytest|lint|eslint|ruff|prettier|format)\b/.test(haystack)) {
    return 'Testing & Quality';
  }
  if (/\b(ai|llm|machine learning|deep learning|neural|pandas|numpy|torch|tensor|data|polars|openai|anthropic|langchain|ml)\b/.test(haystack)) {
    return 'AI & Data';
  }
  if (/\b(android|ios|electron|tauri|capacitor|react native|mobile|desktop|flutter)\b/.test(haystack)) {
    return 'Mobile & Desktop';
  }
  if (/\b(react|vue|svelte|solid|ui|component|css|tailwind|chart|d3|icon|lucide|motion|frontend|dom|next|astro)\b/.test(haystack)) {
    return 'Frontend & UI';
  }
  if (/\b(api|server|http|web framework|fastapi|express|hono|axum|actix|graphql|orm|prisma|drizzle|database|sql|postgres|redis|backend|async runtime)\b/.test(haystack)) {
    return 'Backend & API';
  }
  if (/\b(cli|terminal|build|bundler|vite|esbuild|webpack|cargo|compiler|shell|command-line|clap|devtools)\b/.test(haystack)) {
    return 'CLI & DevTools';
  }
  return 'State & Utilities';
}

export function formatInstallCommand(
  pkg: Pick<PackageItem, 'ecosystem' | 'name' | 'repositoryUrl'>,
  settings: Pick<UserSettings, 'jsManager' | 'pyManager'>
): string {
  switch (pkg.ecosystem) {
    case 'npm': {
      switch (settings.jsManager) {
        case 'pnpm':
          return `pnpm add ${pkg.name}`;
        case 'yarn':
          return `yarn add ${pkg.name}`;
        case 'bun':
          return `bun add ${pkg.name}`;
        default:
          return `npm install ${pkg.name}`;
      }
    }
    case 'pypi': {
      switch (settings.pyManager) {
        case 'uv':
          return `uv add ${pkg.name}`;
        case 'poetry':
          return `poetry add ${pkg.name}`;
        default:
          return `pip install ${pkg.name}`;
      }
    }
    case 'crates':
      return `cargo add ${pkg.name}`;
    case 'github':
      return `git clone ${pkg.repositoryUrl ?? `https://github.com/${pkg.name}`}.git`;
  }
}

export function formatBulkInstallCommands(
  packages: PackageItem[],
  settings: Pick<UserSettings, 'jsManager' | 'pyManager'>
): string[] {
  const byEco: Record<Ecosystem, PackageItem[]> = {
    npm: [],
    pypi: [],
    crates: [],
    github: [],
  };

  for (const pkg of packages) {
    byEco[pkg.ecosystem].push(pkg);
  }

  const lines: string[] = [];

  if (byEco.npm.length > 0) {
    const names = byEco.npm.map((p) => p.name).join(' ');
    const prefix =
      settings.jsManager === 'npm'
        ? 'npm install'
        : `${settings.jsManager} add`;
    lines.push(`${prefix} ${names}`);
  }

  if (byEco.pypi.length > 0) {
    const names = byEco.pypi.map((p) => p.name).join(' ');
    const prefix =
      settings.pyManager === 'pip'
        ? 'pip install'
        : `${settings.pyManager} add`;
    lines.push(`${prefix} ${names}`);
  }

  if (byEco.crates.length > 0) {
    const names = byEco.crates.map((p) => p.name).join(' ');
    lines.push(`cargo add ${names}`);
  }

  for (const gh of byEco.github) {
    lines.push(`git clone ${gh.repositoryUrl ?? `https://github.com/${gh.name}`}.git`);
  }

  return lines;
}

export function formatCompactNumber(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}k`;
  return num.toLocaleString();
}

export function formatRelativeDate(isoDate: string): string {
  const ms = Date.parse(isoDate);
  if (Number.isNaN(ms)) return 'Unknown';
  const diffDays = Math.floor((Date.now() - ms) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  const months = Math.floor(diffDays / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(months / 12);
  return `${years}y ago`;
}

function githubHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  if (token && token.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  return headers;
}

async function fetchJsonWithTimeout<T>(
  url: string,
  options?: RequestInit,
  timeoutMs = 8000
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

interface NpmSearchResponse {
  objects?: Array<{
    downloads?: { monthly?: number; weekly?: number };
    package: {
      name: string;
      version: string;
      description?: string;
      keywords?: string[];
      date?: string;
      license?: string;
      publisher?: { username?: string };
      links?: {
        npm?: string;
        homepage?: string;
        repository?: string;
      };
    };
    score?: {
      final?: number;
      detail?: {
        quality?: number;
        popularity?: number;
        maintenance?: number;
      };
    };
  }>;
}

export async function searchNpm(query: string, size = 12): Promise<PackageItem[]> {
  const url = `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(query)}&size=${size}`;
  const json = await fetchJsonWithTimeout<NpmSearchResponse>(url);
  const objects = json.objects ?? [];

  return objects.map((entry) => {
    const p = entry.package;
    const topics = (p.keywords ?? []).slice(0, 6);
    const downloads =
      entry.downloads?.monthly ??
      (entry.downloads?.weekly ? entry.downloads.weekly * 4 : Math.round((entry.score?.detail?.popularity ?? 0.2) * 2_000_000));
    const license = p.license || 'MIT';
    const updatedAt = p.date || new Date().toISOString();
    const health = computeHealthScore({
      updatedAt,
      downloads,
      hasDocs: Boolean(p.links?.homepage),
      hasRepo: Boolean(p.links?.repository),
      hasDescription: Boolean(p.description),
      license,
    });

    return {
      id: `npm:${p.name}`,
      name: p.name,
      ecosystem: 'npm',
      version: p.version || 'latest',
      description: p.description || 'JavaScript / TypeScript package on npm.',
      category: inferCategory(p.name, p.description || '', topics),
      language: 'TypeScript / JS',
      license,
      topics,
      stars: 0,
      downloads,
      updatedAt,
      homepageUrl: p.links?.homepage,
      repositoryUrl: p.links?.repository,
      registryUrl: p.links?.npm || `https://www.npmjs.com/package/${p.name}`,
      docsUrl: p.links?.homepage,
      author: p.publisher?.username,
      installCommand: `npm install ${p.name}`,
      health,
      source: 'live',
    };
  });
}

interface CratesSearchResponse {
  crates?: Array<{
    id: string;
    name: string;
    newest_version?: string;
    max_version?: string;
    description?: string;
    downloads?: number;
    recent_downloads?: number;
    updated_at?: string;
    homepage?: string;
    repository?: string;
    documentation?: string;
    keywords?: string[];
  }>;
}

export async function searchCrates(query: string, size = 10): Promise<PackageItem[]> {
  const url = `https://crates.io/api/v1/crates?q=${encodeURIComponent(query)}&per_page=${size}&sort=downloads`;
  const json = await fetchJsonWithTimeout<CratesSearchResponse>(url);
  const crates = json.crates ?? [];

  return crates.map((c) => {
    const topics = (c.keywords ?? []).slice(0, 6);
    const downloads = c.recent_downloads ?? c.downloads ?? 0;
    const updatedAt = c.updated_at || new Date().toISOString();
    const health = computeHealthScore({
      updatedAt,
      downloads,
      hasDocs: Boolean(c.documentation || c.homepage),
      hasRepo: Boolean(c.repository),
      hasDescription: Boolean(c.description),
      license: 'MIT OR Apache-2.0',
    });

    return {
      id: `crates:${c.name}`,
      name: c.name,
      ecosystem: 'crates',
      version: c.newest_version || c.max_version || 'latest',
      description: (c.description || 'Rust crate from Crates.io.').trim(),
      category: inferCategory(c.name, c.description || '', topics),
      language: 'Rust',
      license: 'MIT OR Apache-2.0',
      topics: topics.length > 0 ? topics : ['rust', 'crate'],
      stars: 0,
      downloads,
      updatedAt,
      homepageUrl: c.homepage || undefined,
      repositoryUrl: c.repository || undefined,
      registryUrl: `https://crates.io/crates/${c.name}`,
      docsUrl: c.documentation || `https://docs.rs/${c.name}`,
      installCommand: `cargo add ${c.name}`,
      health,
      source: 'live',
    };
  });
}

interface GitHubRepoItem {
  full_name: string;
  name: string;
  description?: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  language?: string | null;
  topics?: string[];
  license?: { spdx_id?: string | null } | null;
  html_url: string;
  homepage?: string | null;
  pushed_at?: string;
  updated_at?: string;
  owner?: { login?: string };
}

interface GitHubSearchResponse {
  items?: GitHubRepoItem[];
}

function mapGitHubRepo(repo: GitHubRepoItem, asEcosystem: Ecosystem = 'github'): PackageItem {
  const topics = (repo.topics ?? []).slice(0, 6);
  const license =
    repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION'
      ? repo.license.spdx_id
      : 'Unknown';
  const updatedAt = repo.pushed_at || repo.updated_at || new Date().toISOString();
  const isPypi = asEcosystem === 'pypi';
  const pkgName = isPypi ? repo.name.toLowerCase() : repo.full_name;
  const health = computeHealthScore({
    updatedAt,
    stars: repo.stargazers_count,
    hasDocs: Boolean(repo.homepage),
    hasRepo: true,
    hasDescription: Boolean(repo.description),
    license,
  });

  return {
    id: isPypi ? `pypi:${pkgName}` : `github:${repo.full_name}`,
    name: pkgName,
    displayName: isPypi ? repo.name : repo.full_name,
    ecosystem: asEcosystem,
    version: isPypi ? 'latest' : 'repo',
    description: repo.description || 'Open-source library on GitHub.',
    category: inferCategory(repo.name, repo.description || '', topics),
    language: repo.language || (isPypi ? 'Python' : 'Multi'),
    license,
    topics,
    stars: repo.stargazers_count,
    downloads: 0,
    forks: repo.forks_count,
    openIssues: repo.open_issues_count,
    updatedAt,
    homepageUrl: repo.homepage || undefined,
    repositoryUrl: repo.html_url,
    registryUrl: isPypi ? `https://pypi.org/project/${pkgName}/` : repo.html_url,
    docsUrl: repo.homepage || `${repo.html_url}#readme`,
    author: repo.owner?.login,
    installCommand: isPypi ? `pip install ${pkgName}` : `git clone ${repo.html_url}.git`,
    health,
    source: 'live',
  };
}

export async function searchGitHub(
  query: string,
  githubToken?: string,
  size = 10
): Promise<PackageItem[]> {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=${size}`;
  const json = await fetchJsonWithTimeout<GitHubSearchResponse>(url, {
    headers: githubHeaders(githubToken),
  });
  return (json.items ?? []).map((repo) => mapGitHubRepo(repo, 'github'));
}

interface PyPiPackageResponse {
  info?: {
    name?: string;
    version?: string;
    summary?: string;
    license?: string;
    license_expression?: string;
    author?: string;
    home_page?: string;
    project_url?: string;
    package_url?: string;
    keywords?: string;
    project_urls?: Record<string, string>;
  };
  releases?: Record<string, Array<{ upload_time_iso_8601?: string }>>;
}

function mapPyPiResponse(json: PyPiPackageResponse): PackageItem | null {
  const info = json.info;
  if (!info?.name) return null;

  const version = info.version || 'latest';
  const releaseFiles = json.releases?.[version] ?? [];
  const updatedAt =
    releaseFiles[0]?.upload_time_iso_8601 || new Date().toISOString();

  const rawLicense = (info.license_expression || info.license || 'MIT').trim();
  const shortLicense =
    rawLicense.length > 24 ? rawLicense.split(/\s+/)[0] || 'MIT' : rawLicense;

  const projectUrls = info.project_urls ?? {};
  const repoUrl =
    projectUrls.Source ||
    projectUrls.Repository ||
    projectUrls.GitHub ||
    projectUrls.Code ||
    undefined;
  const docsUrl =
    projectUrls.Documentation ||
    projectUrls.Homepage ||
    info.home_page ||
    undefined;

  const rawKeywords = info.keywords
    ? info.keywords
        .split(/[,\s]+/)
        .map((k) => k.trim())
        .filter(Boolean)
        .slice(0, 6)
    : ['python', 'pypi'];

  const health = computeHealthScore({
    updatedAt,
    downloads: 150_000,
    hasDocs: Boolean(docsUrl),
    hasRepo: Boolean(repoUrl),
    hasDescription: Boolean(info.summary),
    license: shortLicense,
  });

  return {
    id: `pypi:${info.name.toLowerCase()}`,
    name: info.name,
    ecosystem: 'pypi',
    version,
    description: info.summary || 'Python package from PyPI.',
    category: inferCategory(info.name, info.summary || '', rawKeywords),
    language: 'Python',
    license: shortLicense || 'MIT',
    topics: rawKeywords,
    stars: 0,
    downloads: 0,
    updatedAt,
    homepageUrl: docsUrl,
    repositoryUrl: repoUrl,
    registryUrl: info.package_url || `https://pypi.org/project/${info.name}/`,
    docsUrl,
    author: info.author || undefined,
    installCommand: `pip install ${info.name}`,
    health,
    source: 'live',
  };
}

export async function searchPyPi(
  query: string,
  githubToken?: string
): Promise<PackageItem[]> {
  const results: PackageItem[] = [];
  const normalized = query.trim().toLowerCase().replace(/\s+/g, '-');

  // 1. Try direct exact PyPI lookup
  if (/^[a-z0-9._-]+$/i.test(normalized)) {
    try {
      const exact = await fetchJsonWithTimeout<PyPiPackageResponse>(
        `https://pypi.org/pypi/${encodeURIComponent(normalized)}/json`,
        undefined,
        5000
      );
      const mapped = mapPyPiResponse(exact);
      if (mapped) {
        results.push(mapped);
      }
    } catch {
      // Not an exact package name — continue with Python ecosystem search
    }
  }

  // 2. Discover related Python packages via GitHub search
  try {
    const ghUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(`${query} language:python`)}&sort=stars&order=desc&per_page=8`;
    const json = await fetchJsonWithTimeout<GitHubSearchResponse>(ghUrl, {
      headers: githubHeaders(githubToken),
    });
    for (const repo of json.items ?? []) {
      const mapped = mapGitHubRepo(repo, 'pypi');
      if (!results.some((r) => r.id === mapped.id)) {
        results.push(mapped);
      }
    }
  } catch {
    // Ignore if GitHub rate-limited
  }

  return results;
}

export async function searchAllEcosystems(
  query: string,
  ecosystem: EcosystemFilter,
  githubToken?: string
): Promise<{ items: PackageItem[]; errors: string[] }> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { items: [], errors: [] };
  }

  const tasks: Array<{ label: string; promise: Promise<PackageItem[]> }> = [];

  if (ecosystem === 'all' || ecosystem === 'npm') {
    tasks.push({ label: 'npm', promise: searchNpm(trimmed, ecosystem === 'npm' ? 18 : 8) });
  }
  if (ecosystem === 'all' || ecosystem === 'crates') {
    tasks.push({ label: 'Crates.io', promise: searchCrates(trimmed, ecosystem === 'crates' ? 16 : 6) });
  }
  if (ecosystem === 'all' || ecosystem === 'pypi') {
    tasks.push({ label: 'PyPI', promise: searchPyPi(trimmed, githubToken) });
  }
  if (ecosystem === 'all' || ecosystem === 'github') {
    tasks.push({
      label: 'GitHub',
      promise: searchGitHub(trimmed, githubToken, ecosystem === 'github' ? 16 : 6),
    });
  }

  const settled = await Promise.allSettled(tasks.map((t) => t.promise));
  const merged: PackageItem[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();

  settled.forEach((result, idx) => {
    if (result.status === 'fulfilled') {
      for (const item of result.value) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
    } else {
      errors.push(`${tasks[idx].label}: ${result.reason instanceof Error ? result.reason.message : 'unavailable'}`);
    }
  });

  return { items: merged, errors };
}

export async function lookupSinglePackage(
  ecosystem: Ecosystem,
  rawIdentifier: string,
  githubToken?: string
): Promise<PackageItem> {
  const identifier = rawIdentifier.trim();
  if (!identifier) {
    throw new Error('Please enter a package name or GitHub owner/repo.');
  }

  if (ecosystem === 'npm') {
    const cleanName = identifier.replace(/^https?:\/\/(www\.)?npmjs\.com\/package\//i, '').replace(/\/$/, '');
    const meta = await fetchJsonWithTimeout<{
      name: string;
      version: string;
      description?: string;
      license?: string | { type?: string };
      keywords?: string[];
      homepage?: string;
      repository?: string | { url?: string };
      author?: string | { name?: string };
    }>(`https://registry.npmjs.org/${encodeURIComponent(cleanName)}/latest`);

    let downloads = 0;
    try {
      const dl = await fetchJsonWithTimeout<{ downloads?: number }>(
        `https://api.npmjs.org/downloads/point/last-month/${encodeURIComponent(cleanName)}`,
        undefined,
        4000
      );
      downloads = dl.downloads ?? 0;
    } catch {
      downloads = 0;
    }

    const repoRaw =
      typeof meta.repository === 'string'
        ? meta.repository
        : meta.repository?.url;
    const repoUrl = repoRaw
      ? repoRaw.replace(/^git\+/, '').replace(/\.git$/, '').replace(/^git:\/\//, 'https://')
      : undefined;
    const license =
      typeof meta.license === 'string'
        ? meta.license
        : meta.license?.type || 'MIT';
    const topics = (meta.keywords ?? []).slice(0, 6);
    const updatedAt = new Date().toISOString();

    return {
      id: `npm:${meta.name}`,
      name: meta.name,
      ecosystem: 'npm',
      version: meta.version,
      description: meta.description || 'Custom npm package.',
      category: inferCategory(meta.name, meta.description || '', topics),
      language: 'TypeScript / JS',
      license,
      topics,
      stars: 0,
      downloads,
      updatedAt,
      homepageUrl: meta.homepage,
      repositoryUrl: repoUrl,
      registryUrl: `https://www.npmjs.com/package/${meta.name}`,
      docsUrl: meta.homepage,
      author: typeof meta.author === 'string' ? meta.author : meta.author?.name,
      installCommand: `npm install ${meta.name}`,
      health: computeHealthScore({
        updatedAt,
        downloads,
        hasDocs: Boolean(meta.homepage),
        hasRepo: Boolean(repoUrl),
        hasDescription: Boolean(meta.description),
        license,
      }),
      isCustom: true,
      source: 'custom',
    };
  }

  if (ecosystem === 'pypi') {
    const cleanName = identifier.replace(/^https?:\/\/pypi\.org\/project\//i, '').replace(/\/.*$/, '');
    const json = await fetchJsonWithTimeout<PyPiPackageResponse>(
      `https://pypi.org/pypi/${encodeURIComponent(cleanName)}/json`
    );
    const mapped = mapPyPiResponse(json);
    if (!mapped) {
      throw new Error(`PyPI package "${cleanName}" was not found.`);
    }
    return { ...mapped, isCustom: true, source: 'custom' };
  }

  if (ecosystem === 'crates') {
    const cleanName = identifier.replace(/^https?:\/\/crates\.io\/crates\//i, '').replace(/\/.*$/, '');
    const json = await fetchJsonWithTimeout<{
      crate?: {
        name: string;
        newest_version?: string;
        max_version?: string;
        description?: string;
        downloads?: number;
        recent_downloads?: number;
        updated_at?: string;
        homepage?: string;
        repository?: string;
        documentation?: string;
      };
    }>(`https://crates.io/api/v1/crates/${encodeURIComponent(cleanName)}`);

    const c = json.crate;
    if (!c) throw new Error(`Crate "${cleanName}" was not found.`);

    const updatedAt = c.updated_at || new Date().toISOString();
    const downloads = c.recent_downloads ?? c.downloads ?? 0;

    return {
      id: `crates:${c.name}`,
      name: c.name,
      ecosystem: 'crates',
      version: c.newest_version || c.max_version || 'latest',
      description: (c.description || 'Rust crate on Crates.io.').trim(),
      category: inferCategory(c.name, c.description || '', ['rust']),
      language: 'Rust',
      license: 'MIT OR Apache-2.0',
      topics: ['rust', 'crates'],
      stars: 0,
      downloads,
      updatedAt,
      homepageUrl: c.homepage || undefined,
      repositoryUrl: c.repository || undefined,
      registryUrl: `https://crates.io/crates/${c.name}`,
      docsUrl: c.documentation || `https://docs.rs/${c.name}`,
      installCommand: `cargo add ${c.name}`,
      health: computeHealthScore({
        updatedAt,
        downloads,
        hasDocs: Boolean(c.documentation || c.homepage),
        hasRepo: Boolean(c.repository),
        hasDescription: Boolean(c.description),
        license: 'MIT OR Apache-2.0',
      }),
      isCustom: true,
      source: 'custom',
    };
  }

  // GitHub repo lookup
  const repoSlug = identifier
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .slice(0, 2)
    .join('/');

  if (!repoSlug.includes('/')) {
    throw new Error('Enter a GitHub repository as "owner/repo" or a full GitHub URL.');
  }

  const repo = await fetchJsonWithTimeout<GitHubRepoItem>(
    `https://api.github.com/repos/${repoSlug}`,
    { headers: githubHeaders(githubToken) }
  );

  return {
    ...mapGitHubRepo(repo, 'github'),
    isCustom: true,
    source: 'custom',
  };
}
