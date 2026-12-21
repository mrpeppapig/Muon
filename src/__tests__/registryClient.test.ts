import { describe, expect, it } from 'vitest';
import {
  computeHealthScore,
  formatBulkInstallCommands,
  formatCompactNumber,
  formatInstallCommand,
  inferCategory,
} from '../services/registryClient';
import { CURATED_CATALOG } from '../data/curatedCatalog';

describe('registryClient utilities', () => {
  it('computes strong health scores for active, popular OSI packages', () => {
    const score = computeHealthScore({
      updatedAt: new Date().toISOString(),
      stars: 50000,
      downloads: 20_000_000,
      hasDocs: true,
      hasRepo: true,
      hasDescription: true,
      license: 'MIT',
    });

    expect(score.overall).toBeGreaterThanOrEqual(90);
    expect(score.licenseClarity).toBe(100);
    expect(score.maintenance).toBe(98);
  });

  it('formats install commands for every package manager preference', () => {
    const npmPkg = { ecosystem: 'npm' as const, name: 'zod' };
    const pypiPkg = { ecosystem: 'pypi' as const, name: 'fastapi' };
    const cratePkg = { ecosystem: 'crates' as const, name: 'tokio' };

    expect(formatInstallCommand(npmPkg, { jsManager: 'npm', pyManager: 'pip' })).toBe(
      'npm install zod'
    );
    expect(formatInstallCommand(npmPkg, { jsManager: 'pnpm', pyManager: 'pip' })).toBe(
      'pnpm add zod'
    );
    expect(formatInstallCommand(npmPkg, { jsManager: 'bun', pyManager: 'pip' })).toBe(
      'bun add zod'
    );
    expect(formatInstallCommand(pypiPkg, { jsManager: 'npm', pyManager: 'uv' })).toBe(
      'uv add fastapi'
    );
    expect(formatInstallCommand(cratePkg, { jsManager: 'npm', pyManager: 'pip' })).toBe(
      'cargo add tokio'
    );
  });

  it('generates grouped bulk install commands across ecosystems', () => {
    const sample = CURATED_CATALOG.filter((p) =>
      ['npm:react', 'npm:zod', 'pypi:fastapi', 'crates:tokio'].includes(p.id)
    );
    const lines = formatBulkInstallCommands(sample, {
      jsManager: 'pnpm',
      pyManager: 'uv',
    });

    expect(lines).toContain('pnpm add react zod');
    expect(lines).toContain('uv add fastapi');
    expect(lines).toContain('cargo add tokio');
  });

  it('infers categories from package metadata', () => {
    expect(inferCategory('vitest', 'Unit testing framework', ['testing'])).toBe(
      'Testing & Quality'
    );
    expect(inferCategory('polars', 'Fast DataFrame analytics', ['data'])).toBe(
      'AI & Data'
    );
    expect(inferCategory('hono', 'Ultrafast web framework API server', [])).toBe(
      'Backend & API'
    );
  });

  it('formats compact numbers cleanly', () => {
    expect(formatCompactNumber(0)).toBe('—');
    expect(formatCompactNumber(950)).toBe('950');
    expect(formatCompactNumber(14500)).toBe('14.5k');
    expect(formatCompactNumber(34_500_000)).toBe('34.5M');
  });
});
