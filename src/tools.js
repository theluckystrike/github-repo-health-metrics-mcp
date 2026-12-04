import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  InputError,
  REPO,
  compareRepoHealth,
  getRepoHealth,
  getRepoLanguages,
  getRepoLatestRelease,
  searchGithubRepositories,
} from './core.js';

export const VERSION = '1.0.1';

export const META = {
  alias: 'github-repo-health-metrics',
  metaDescription:
    'Live public GitHub repository health metrics, stars, forks, license compliance, open issues, language share, and release cadence over MCP.',
  intro:
    'Live public GitHub repository health metrics, stars, forks, licenses, open issues, languages, and release cadence.',
};

export const TOOL_INFO = [
  {
    name: 'get_repo_health',
    blurb: 'Inspect a public GitHub repository (owner/repo) for stars, forks, open issues, license, topics, archive flag, and last push date.',
  },
  {
    name: 'search_github_repositories',
    blurb: 'Search public GitHub repositories by keyword, language, or topic sorted by stars, forks, or recent updates.',
  },
  {
    name: 'get_repo_latest_release',
    blurb: 'Fetch the latest and recent published GitHub releases for a repository including tag, date, author, and asset count.',
  },
  {
    name: 'get_repo_languages',
    blurb: 'Retrieve programming language byte counts and percentage breakdown for a public GitHub repository.',
  },
  {
    name: 'compare_repo_health',
    blurb: 'Compare stars, forks, open issues, license, and freshness across 2 to 5 public GitHub repositories side by side.',
  },
];

const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };

function ok(data) {
  return {
    content: [{ type: 'text', text: `${data.summary}\n\n${JSON.stringify(data, null, 2)}` }],
    structuredContent: data,
  };
}

function fail(e) {
  const msg = e instanceof Error ? e.message : String(e);
  return {
    isError: true,
    content: [{ type: 'text', text: `${e instanceof InputError ? 'Error' : 'Upstream GitHub API error'}: ${msg}` }],
  };
}

const wrap = (fn) => async (a) => {
  try {
    return ok(await fn(a));
  } catch (e) {
    return fail(e);
  }
};

export function createServer(fetchText) {
  const server = new McpServer({ name: REPO, version: VERSION });

  server.registerTool(
    'get_repo_health',
    {
      title: 'Get GitHub repository health metrics',
      description:
        'Retrieve public GitHub repository health metrics including stars, forks, open issues, SPDX license, archive status, topics, and last push timestamp.',
      inputSchema: {
        repo: z.string().min(3).describe('Repository in "owner/repo" format (e.g. "modelcontextprotocol/servers").'),
      },
      annotations: { title: 'Get GitHub repository health metrics', ...RO },
    },
    wrap((a) => getRepoHealth(fetchText, a))
  );

  server.registerTool(
    'search_github_repositories',
    {
      title: 'Search public GitHub repositories',
      description:
        'Search public GitHub repositories by keyword, programming language, or topic for open-source discovery and due diligence.',
      inputSchema: {
        query: z.string().min(2).describe('Search keywords (e.g. "model context protocol", "vector database").'),
        language: z.string().optional().describe('Optional programming language filter (e.g. "TypeScript", "Python", "Rust").'),
        topic: z.string().optional().describe('Optional GitHub topic filter (e.g. "mcp", "kubernetes").'),
        sort: z.enum(['stars', 'forks', 'updated']).optional().describe('Sort field (default "stars").'),
        limit: z.number().int().min(1).max(20).optional().describe('Max repositories to return (default 10, max 20).'),
      },
      annotations: { title: 'Search public GitHub repositories', ...RO },
    },
    wrap((a) => searchGithubRepositories(fetchText, a))
  );

  server.registerTool(
    'get_repo_latest_release',
    {
      title: 'Get GitHub repository releases',
      description:
        'Fetch the latest and recent published GitHub releases for a public repository to inspect release cadence, tags, and asset counts.',
      inputSchema: {
        repo: z.string().min(3).describe('Repository in "owner/repo" format (e.g. "nodejs/node").'),
        limit: z.number().int().min(1).max(10).optional().describe('Number of recent releases to return (default 5, max 10).'),
      },
      annotations: { title: 'Get GitHub repository releases', ...RO },
    },
    wrap((a) => getRepoLatestRelease(fetchText, a))
  );

  server.registerTool(
    'get_repo_languages',
    {
      title: 'Get GitHub repository language breakdown',
      description:
        'Retrieve the programming language byte breakdown and percentage share for a public GitHub repository.',
      inputSchema: {
        repo: z.string().min(3).describe('Repository in "owner/repo" format.'),
      },
      annotations: { title: 'Get GitHub repository language breakdown', ...RO },
    },
    wrap((a) => getRepoLanguages(fetchText, a))
  );

  server.registerTool(
    'compare_repo_health',
    {
      title: 'Compare health across GitHub repositories',
      description:
        'Compare stars, forks, open issues, SPDX license, archive state, and push activity across 2 to 5 public GitHub repositories.',
      inputSchema: {
        repos: z
          .array(z.string().min(3))
          .min(2)
          .max(5)
          .describe('Array of 2 to 5 repositories in "owner/repo" format.'),
      },
      annotations: { title: 'Compare health across GitHub repositories', ...RO },
    },
    wrap((a) => compareRepoHealth(fetchText, a))
  );

  return server;
}
