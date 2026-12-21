import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  exportWorkspaceBackup,
  parseWorkspaceBackup,
} from '../services/storage';

describe('workspace backup serialization', () => {
  it('exports workspace state while stripping githubToken', () => {
    const json = exportWorkspaceBackup({
      favorites: ['npm:vite', 'crates:tokio'],
      stacks: [
        {
          id: 'stack-1',
          name: 'Test Stack',
          description: 'Example',
          createdAt: '2026-01-01T00:00:00.000Z',
          packageIds: ['npm:vite'],
        },
      ],
      customPackages: [],
      settings: {
        ...DEFAULT_SETTINGS,
        theme: 'light',
        githubToken: 'ghp_secret_should_not_export',
      },
    });

    expect(json).not.toContain('ghp_secret_should_not_export');
    const parsed = parseWorkspaceBackup(json);
    expect(parsed?.favorites).toEqual(['npm:vite', 'crates:tokio']);
    expect(parsed?.stacks?.length).toBe(1);
    expect(parsed?.settings?.theme).toBe('light');
  });

  it('returns null for invalid backup JSON', () => {
    expect(parseWorkspaceBackup('not-json')).toBeNull();
  });
});
