import type { FC, PropsWithChildren } from "hono/jsx";
import { PRICING_LAST_UPDATED } from "../config.js";

export const Layout: FC<PropsWithChildren<{ title: string; head?: any }>> = ({
  title,
  head,
  children,
}) => (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <title>{title} — claude_view</title>
      <script src="https://cdn.tailwindcss.com" />
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/uplot@1.6.31/dist/uPlot.min.css" />
      {head}
    </head>
    <body class="bg-zinc-950 text-zinc-100 min-h-screen flex flex-col font-sans">
      <header class="border-b border-zinc-800 bg-zinc-900/60">
        <nav class="max-w-6xl mx-auto px-6 py-3 flex gap-6 items-center">
          <a href="/" class="font-semibold tracking-tight text-zinc-100">
            claude_view
          </a>
          <a href="/" class="text-sm text-zinc-400 hover:text-zinc-100">
            Home
          </a>
          <a href="/sessions" class="text-sm text-zinc-400 hover:text-zinc-100">
            Sessions
          </a>
          <a href="/projects" class="text-sm text-zinc-400 hover:text-zinc-100">
            Projects
          </a>
          <Glossary />
        </nav>
      </header>
      <main class="flex-1 max-w-6xl w-full mx-auto px-6 py-8">{children}</main>
      <footer class="border-t border-zinc-800 text-xs text-zinc-500 py-3 px-6 text-center">
        Pricing last updated {PRICING_LAST_UPDATED} ·
        <span class="ml-1">read-only on ~/.claude/ · localhost only</span>
      </footer>
    </body>
  </html>
);

const Glossary: FC = () => (
  <details class="relative ml-auto group [&_summary::-webkit-details-marker]:hidden">
    <summary
      class="list-none cursor-pointer w-7 h-7 rounded-full border border-zinc-700 text-zinc-300 hover:text-zinc-100 hover:border-zinc-500 hover:bg-zinc-800 flex items-center justify-center text-sm font-serif italic font-semibold select-none"
      title="What do these columns mean?"
      aria-label="Glossary"
    >
      i
    </summary>
    <div class="absolute right-0 top-full mt-2 w-[26rem] max-w-[calc(100vw-2rem)] rounded-lg border border-zinc-800 bg-zinc-950 shadow-xl p-4 z-50 text-xs">
      <div class="text-zinc-200 font-semibold mb-2">Column definitions</div>
      <dl class="grid grid-cols-1 gap-y-2.5 text-zinc-400">
        <div>
          <dt class="text-zinc-200 font-semibold">Turn</dt>
          <dd>
            One user prompt + everything the model did to answer it (thinking, every tool call,
            every tool result, final text). If the model makes several API calls inside, it's still
            one turn — usage is summed and deduped by message id.
          </dd>
        </div>
        <div>
          <dt class="text-zinc-200 font-semibold">In</dt>
          <dd>Fresh input tokens — billed at the model's full input rate.</dd>
        </div>
        <div>
          <dt class="text-zinc-200 font-semibold">Cache R</dt>
          <dd>
            Tokens replayed from cache (≈10× cheaper than fresh input). High Cache R means the
            prompt prefix matched a previous turn — caching is doing its job.
          </dd>
        </div>
        <div>
          <dt class="text-zinc-200 font-semibold">Cache W (5m + 1h)</dt>
          <dd>
            Tokens newly written into cache this turn, split by TTL. 5-minute ephemeral costs 1.25×
            input; 1-hour ephemeral costs 2× input. A write pays back the moment a future turn reads
            it before the TTL expires.
          </dd>
        </div>
        <div>
          <dt class="text-zinc-200 font-semibold">Out</dt>
          <dd>Tokens the model generated. The most expensive per-token line item.</dd>
        </div>
        <div>
          <dt class="text-zinc-200 font-semibold">Hit %</dt>
          <dd>
            <code class="font-mono">cache_read / (cache_read + cache_write + input)</code> — share
            of input tokens served from cache. Higher is cheaper.
          </dd>
        </div>
        <div>
          <dt class="text-zinc-200 font-semibold">Cost</dt>
          <dd>
            Per-turn dollar cost = each token bucket × the model's published rate, summed across
            unique inferences in the turn. Pricing table is local; last updated{" "}
            {PRICING_LAST_UPDATED}.
          </dd>
        </div>
      </dl>
    </div>
  </details>
);

export const StatCard: FC<{ label: string; value: string; sub?: string }> = ({
  label,
  value,
  sub,
}) => (
  <div class="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
    <div class="text-xs uppercase tracking-wider text-zinc-500">{label}</div>
    <div class="text-2xl font-semibold mt-1 text-zinc-100">{value}</div>
    {sub ? <div class="text-xs text-zinc-500 mt-1">{sub}</div> : null}
  </div>
);

export const fmtUsd = (n: number) => `$${n.toFixed(n < 1 ? 4 : 2)}`;
export const fmtPct = (n: number) => `${(n * 100).toFixed(1)}%`;
export const fmtInt = (n: number) => n.toLocaleString("en-US");
export const fmtDate = (iso: string) =>
  iso ? new Date(iso).toISOString().slice(0, 16).replace("T", " ") : "";
