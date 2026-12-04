# github-repo-health-metrics-mcp

Live public GitHub repository health metrics over Model Context Protocol (MCP). Engineering managers, open-source security reviewers, dependency auditors, and technical due-diligence teams can inspect stars, forks, SPDX licenses, open issues, language share, and release cadence without an API key or account. It connects right away.

## Hosted endpoint

Point any Streamable HTTP MCP client at the free hosted Cloudflare Worker endpoint.

```text
https://github-repo-health-metrics-mcp.lipmichal.workers.dev/mcp
```

## Available tools

| Tool | Purpose |
| --- | --- |
| `get_repo_health` | Inspect a public repository (`owner/repo`) for stars, forks, open issues, license, archive flag, and push date |
| `search_github_repositories` | Search public GitHub repositories by keyword, language, or topic sorted by stars, forks, or updates |
| `get_repo_latest_release` | Fetch the latest and recent published GitHub releases with tag, date, author, and asset count |
| `get_repo_languages` | Retrieve programming language byte counts and percentage shares for a public repository |
| `compare_repo_health` | Compare health metrics across 2 to 5 public GitHub repositories side by side |

## Client configuration

Add the remote URL to Claude Desktop, Cursor, or VS Code MCP settings.

```json
{
  "mcpServers": {
    "github-repo-health-metrics": {
      "url": "https://github-repo-health-metrics-mcp.lipmichal.workers.dev/mcp"
    }
  }
}
```

## Run locally over stdio

You can also run the server locally on Node 20 or newer over stdio.

```bash
npm install
npm start
```

## Compliance and reliability

Every upstream request queries `api.github.com` with `Accept: application/vnd.github+json`, a polite `User-Agent` header (`mcpstamp-github-health/1.0 (hello@mcpstamp.com)`), and automatic retry on transient network or 5xx errors. Cloudflare edge caching applies only to HTTP 2xx responses, so upstream faults don't linger in cache. All five tools declare read-only, non-destructive, idempotent, open-world annotations, and the Worker negotiates newer MCP protocol versions down to the SDK version cleanly.

## More MCP servers and readiness check

This server belongs to the public MCP directory maintained by MCPStamp and Zovo.

- [Free live-data MCP directory](https://www.mcpstamp.com/free-servers/) with hosted keyless endpoints and client setup guides.
- [Free MCP readiness checker](https://www.mcpstamp.com/check/) to score any MCP server for Claude, ChatGPT, and registry submission.
- [MCP Readiness Audit ($490)](https://www.mcpstamp.com/services/#audit) for teams shipping a production server who want a hands-on security, schema, and store review.
- [Zovo Pro MCP Bundle ($39 one-time)](https://mcp.zovo.one/buy/bundle?src=gh.github-repo-health-metrics-mcp) with hosted commercial servers and priority endpoints.
