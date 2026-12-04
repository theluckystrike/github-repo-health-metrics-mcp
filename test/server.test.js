import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  InputError,
  compareRepoHealth,
  getRepoHealth,
  getRepoLanguages,
  getRepoLatestRelease,
  searchGithubRepositories,
} from '../src/core.js';

const MOCK_REPO = {
  full_name: 'modelcontextprotocol/servers',
  description: 'Model Context Protocol Servers',
  html_url: 'https://github.com/modelcontextprotocol/servers',
  stargazers_count: 50000,
  forks_count: 4200,
  open_issues_count: 180,
  subscribers_count: 600,
  language: 'TypeScript',
  license: { spdx_id: 'MIT', name: 'MIT License' },
  default_branch: 'main',
  archived: false,
  disabled: false,
  fork: false,
  topics: ['mcp', 'ai'],
  created_at: '2024-11-18T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  pushed_at: '2026-12-01T00:00:00Z',
  size: 12000,
};

const mockFetch = async (url) => {
  if (url.includes('/releases')) {
    return JSON.stringify([
      { tag_name: 'v1.2.0', name: 'Release 1.2.0', published_at: '2026-11-20T00:00:00Z', prerelease: false, draft: false, author: { login: 'bot' }, assets: [{}], html_url: 'https://github.com/modelcontextprotocol/servers/releases/tag/v1.2.0' },
    ]);
  }
  if (url.includes('/languages')) {
    return JSON.stringify({ TypeScript: 80000, Python: 20000 });
  }
  if (url.includes('/search/repositories')) {
    return JSON.stringify({ total_count: 1, items: [MOCK_REPO] });
  }
  return JSON.stringify(MOCK_REPO);
};

describe('github-repo-health-metrics-mcp core', () => {
  it('fetches repo health metrics', async () => {
    const res = await getRepoHealth(mockFetch, { repo: 'modelcontextprotocol/servers' });
    assert.equal(res.repository.stars, 50000);
    assert.equal(res.repository.license, 'MIT');
  });

  it('searches public GitHub repositories', async () => {
    const res = await searchGithubRepositories(mockFetch, { query: 'mcp', language: 'TypeScript' });
    assert.equal(res.total_count, 1);
    assert.equal(res.repositories[0].full_name, 'modelcontextprotocol/servers');
  });

  it('fetches latest release and language breakdown', async () => {
    const rel = await getRepoLatestRelease(mockFetch, { repo: 'modelcontextprotocol/servers' });
    assert.equal(rel.latest_release.tag_name, 'v1.2.0');
    const lang = await getRepoLanguages(mockFetch, { repo: 'modelcontextprotocol/servers' });
    assert.equal(lang.languages[0].language, 'TypeScript');
    assert.equal(lang.languages[0].percentage, 80);
  });

  it('compares multiple repositories and validates input', async () => {
    const cmp = await compareRepoHealth(mockFetch, { repos: ['modelcontextprotocol/servers', 'nodejs/node'] });
    assert.equal(cmp.count, 2);
    await assert.rejects(() => getRepoHealth(mockFetch, { repo: 'not-a-valid-slug' }), InputError);
    await assert.rejects(() => compareRepoHealth(mockFetch, { repos: ['only/one'] }), InputError);
  });
});
