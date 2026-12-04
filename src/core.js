export const REPO = 'github-repo-health-metrics-mcp';
export const BASE_URL = 'https://api.github.com';
export const BUNDLE_URL = `https://mcp.zovo.one/buy/bundle?src=worker.${REPO}`;
export const CHECK_URL = 'https://www.mcpstamp.com/check/';
export const SERVICES_URL = 'https://www.mcpstamp.com/services/#audit';
export const FREE_SERVERS_URL = 'https://www.mcpstamp.com/free-servers/';

export class InputError extends Error {
  constructor(msg) {
    super(msg);
    this.name = 'InputError';
  }
}

function parseOwnerRepo(input) {
  const s = String(input || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '');
  const parts = s.split('/');
  if (parts.length !== 2 || !/^[A-Za-z0-9._-]+$/.test(parts[0]) || !/^[A-Za-z0-9._-]+$/.test(parts[1])) {
    throw new InputError(`Invalid GitHub repository "${input}". Use "owner/repo" (e.g. "modelcontextprotocol/servers").`);
  }
  return { owner: parts[0], repo: parts[1], full: `${parts[0]}/${parts[1]}` };
}

function summarizeRepo(r) {
  return {
    full_name: r.full_name || null,
    description: r.description || null,
    html_url: r.html_url || null,
    homepage: r.homepage || null,
    stars: r.stargazers_count ?? 0,
    forks: r.forks_count ?? 0,
    open_issues: r.open_issues_count ?? 0,
    watchers: r.subscribers_count ?? r.watchers_count ?? 0,
    primary_language: r.language || null,
    license: r.license?.spdx_id || r.license?.name || null,
    default_branch: r.default_branch || null,
    archived: Boolean(r.archived),
    disabled: Boolean(r.disabled),
    is_fork: Boolean(r.fork),
    topics: Array.isArray(r.topics) ? r.topics : [],
    created_at: r.created_at || null,
    updated_at: r.updated_at || null,
    pushed_at: r.pushed_at || null,
    size_kb: r.size ?? null,
  };
}

export async function getRepoHealth(fetchText, args) {
  const { full } = parseOwnerRepo(args.repo);
  const raw = JSON.parse(await fetchText(`${BASE_URL}/repos/${full}`, { cacheTtl: 1800 }));
  const metrics = summarizeRepo(raw);
  return {
    summary: `${metrics.full_name}: ${metrics.stars} stars, ${metrics.forks} forks, ${metrics.open_issues} open issues, license ${metrics.license || 'none'}, archived=${metrics.archived}.`,
    repository: metrics,
  };
}

export async function searchGithubRepositories(fetchText, args) {
  const qParts = [String(args.query || '').trim()].filter(Boolean);
  if (!qParts.length) throw new InputError('Search query must not be empty.');
  if (args.language && args.language.trim()) qParts.push(`language:${args.language.trim()}`);
  if (args.topic && args.topic.trim()) qParts.push(`topic:${args.topic.trim()}`);
  const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 20);
  const params = new URLSearchParams({
    q: qParts.join(' '),
    per_page: String(limit),
    sort: args.sort || 'stars',
    order: 'desc',
  });
  const data = JSON.parse(await fetchText(`${BASE_URL}/search/repositories?${params.toString()}`, { cacheTtl: 1800 }));
  const items = (Array.isArray(data.items) ? data.items : []).map(summarizeRepo);
  return {
    summary: `Found ${data.total_count ?? items.length} public GitHub repositories matching "${qParts.join(' ')}"; showing ${items.length}.`,
    total_count: data.total_count ?? items.length,
    repositories: items,
  };
}

export async function getRepoLatestRelease(fetchText, args) {
  const { full } = parseOwnerRepo(args.repo);
  const limit = Math.min(Math.max(Number(args.limit) || 5, 1), 10);
  const raw = JSON.parse(await fetchText(`${BASE_URL}/repos/${full}/releases?per_page=${limit}`, { cacheTtl: 1800 }));
  const releases = (Array.isArray(raw) ? raw : []).map((rel) => ({
    tag_name: rel.tag_name || null,
    name: rel.name || null,
    published_at: rel.published_at || null,
    prerelease: Boolean(rel.prerelease),
    draft: Boolean(rel.draft),
    author: rel.author?.login || null,
    asset_count: Array.isArray(rel.assets) ? rel.assets.length : 0,
    html_url: rel.html_url || null,
  }));
  const latest = releases[0] || null;
  return {
    summary: latest
      ? `${full} latest release is ${latest.tag_name} (${latest.published_at || 'date unknown'}); ${releases.length} release(s) returned.`
      : `${full} has no published GitHub releases.`,
    repository: full,
    latest_release: latest,
    recent_releases: releases,
  };
}

export async function getRepoLanguages(fetchText, args) {
  const { full } = parseOwnerRepo(args.repo);
  const raw = JSON.parse(await fetchText(`${BASE_URL}/repos/${full}/languages`, { cacheTtl: 3600 }));
  const entries = Object.entries(raw || {}).map(([language, bytes]) => ({ language, bytes: Number(bytes) || 0 }));
  const totalBytes = entries.reduce((sum, e) => sum + e.bytes, 0);
  const breakdown = entries
    .sort((a, b) => b.bytes - a.bytes)
    .map((e) => ({
      language: e.language,
      bytes: e.bytes,
      percentage: totalBytes > 0 ? Number(((e.bytes / totalBytes) * 100).toFixed(2)) : 0,
    }));
  return {
    summary: `${full} uses ${breakdown.length} detected language(s); primary is ${breakdown[0]?.language || 'none'}.`,
    repository: full,
    total_bytes: totalBytes,
    languages: breakdown,
  };
}

export async function compareRepoHealth(fetchText, args) {
  if (!Array.isArray(args.repos) || args.repos.length < 2 || args.repos.length > 5) {
    throw new InputError('Provide between 2 and 5 repositories in "owner/repo" format.');
  }
  const parsed = args.repos.map(parseOwnerRepo);
  const results = await Promise.all(
    parsed.map(async ({ full }) => {
      const raw = JSON.parse(await fetchText(`${BASE_URL}/repos/${full}`, { cacheTtl: 1800 }));
      return summarizeRepo(raw);
    })
  );
  results.sort((a, b) => b.stars - a.stars);
  return {
    summary: `Compared ${results.length} GitHub repositories; highest stars: ${results[0]?.full_name} (${results[0]?.stars}).`,
    count: results.length,
    comparison: results,
  };
}
