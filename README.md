# claude_view

Local read-only observability dashboard for [Claude Code](https://claude.com/claude-code).

Claude Code logs every session to `~/.claude/projects/*/[uuid].jsonl`, but offers no
in-product view into per-turn token cost, cache hit/miss, or cross-project burn.
`claude_view` reads those logs (read-only) and renders them as a small local
dashboard so you can see *which prompt was expensive* and *where caching is paying
off*.

> Single-user, runs on `127.0.0.1` only. No telemetry, no network calls, no writes
> to `~/.claude/`.

## Install

```bash
git clone https://github.com/arafatahmedtanim/claude_view.git
cd claude_view
npm install
```

Requires Node.js ≥ 20.

## Run

```bash
npm run dev          # tsx watch, hot reload
# or: npm start      # plain run, no watch
# open http://127.0.0.1:7777
```

```bash
npm test             # pinned-fixture cost + read-only audit on src/
npm run lint         # biome check
npm run format       # biome format --write
```

## Configure

Two optional environment variables — the defaults work for any standard Claude
Code install. See [`.env.example`](.env.example).

| Var | Default | Purpose |
|---|---|---|
| `CLAUDE_VIEW_PORT` | `7777` | Port to listen on. Falls back to default if not a valid integer 1–65535. |
| `CLAUDE_VIEW_DIR` | `~/.claude/projects` | Directory containing Claude Code session logs. Override only if you've installed Claude Code with a non-standard `CLAUDE_HOME`. |

```bash
CLAUDE_VIEW_PORT=9999 npm start
```

The server always binds to `127.0.0.1` — v1 has no authentication, so binding off
of loopback would expose every prompt and project path to anyone on your network.
A configurable host is gated on auth, planned for v2.

## Privacy

- **Read-only** on `~/.claude/`. Static audit in `npm test` blocks any `fs.write*`
  / `unlink` / `rename` / `mkdir` API in `src/`.
- **No network calls** from the Node process. Browser loads only Tailwind and
  uPlot from their CDNs.
- **No telemetry**, no analytics, no remote logging. The dashboard never leaves
  your machine.

## Pricing updates

The pricing table is hardcoded in [`src/parser/pricing.ts`](src/parser/pricing.ts)
and stamps the footer of every page with its last-updated date
(`PRICING_LAST_UPDATED` in [`src/config.ts`](src/config.ts)). When Anthropic
changes per-token rates, edit those two files and re-run. Externalising the
table is a v2 concern.

## Status

**v1 shipped.** Read-only dashboard with four views (home, sessions, session
detail, projects) and a 30-day cost chart. Cold-start parse ~175 ms across 19
project folders / 33 sessions / ~1200 turns on the author's machine.

See [`docs/PLAN.md`](docs/PLAN.md) for the full PRD, v1 implementation plan, and
post-v1 roadmap (live meter, pre-flight inspector, budget guardrails,
subscription state).

## Stack

Node.js + TypeScript (`tsx`) · Hono (`@hono/node-server`) · uPlot · Tailwind (CDN) · Biome

## Layout

```
src/
  parser/    walk + parse jsonl, pricing, aggregations
  routes/    Hono SSR routes + JSON API
  ui/        layout, components, client-side chart glue
  config.ts  env-overridable PORT / CLAUDE_DIR; locked BIND_HOST
  server.ts  entrypoint
docs/
  PLAN.md          full PRD + v1 plan + roadmap
  REQUIREMENTS.md  REQ rows by version (v1..v6)
openspec/
  changes/   draft & archived OpenSpec change proposals
  specs/     live capability specs
tests/
  fixtures/  checked-in sample jsonl for npm test
```

## License

[MIT](LICENSE)
# claude_view
