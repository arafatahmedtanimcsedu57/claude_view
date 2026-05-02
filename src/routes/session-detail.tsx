import { byModelInSession } from "../parser/aggregate.js";
import { cacheHitRatio, costForTurn } from "../parser/pricing.js";
import { loadAllSessions } from "../parser/sessions.js";
import { Layout, StatCard, fmtDate, fmtInt, fmtPct, fmtUsd } from "../ui/layout.tsx";

export function sessionDetailPage(sessionId: string) {
  const sessions = loadAllSessions();
  const s = sessions.find((x) => x.sessionId === sessionId);
  if (!s) {
    return (
      <Layout title="Session not found">
        <h1 class="text-xl font-semibold mb-2">Session not found</h1>
        <p class="text-zinc-400 text-sm">
          No session with id <code class="font-mono">{sessionId}</code>.
        </p>
      </Layout>
    );
  }

  let totalCost = 0;
  let totalRead = 0;
  let totalWrite = 0;
  let totalInput = 0;
  let totalOutput = 0;
  let webSearch = 0;
  let webFetch = 0;
  for (const t of s.turns) {
    totalCost += costForTurn(t);
    totalRead += t.cacheReadTokens;
    totalWrite += t.cacheCreationTokens;
    totalInput += t.inputTokens;
    totalOutput += t.outputTokens;
    webSearch += t.webSearchRequests;
    webFetch += t.webFetchRequests;
  }
  const denom = totalRead + totalWrite + totalInput;
  const sessionHit = denom === 0 ? 0 : totalRead / denom;
  const models = byModelInSession(s.turns);

  return (
    <Layout title={`Session ${sessionId.slice(0, 8)}`}>
      <h1 class="text-xl font-semibold mb-1 font-mono">{s.sessionId}</h1>
      <div class="text-sm text-zinc-500 mb-4">
        {s.cwd} · {fmtDate(s.firstTimestamp)} → {fmtDate(s.lastTimestamp)}
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatCard label="Cost" value={fmtUsd(totalCost)} />
        <StatCard label="Turns" value={fmtInt(s.turns.length)} />
        <StatCard label="Cache hit" value={fmtPct(sessionHit)} />
        <StatCard label="Output tokens" value={fmtInt(totalOutput)} />
      </div>

      {webSearch > 0 || webFetch > 0 ? (
        <div class="text-xs text-zinc-400 mb-4">
          Server tool use · web search: {fmtInt(webSearch)} · web fetch: {fmtInt(webFetch)} (count
          only — not separately priced in v1)
        </div>
      ) : null}

      {models.length > 1 ? (
        <div class="mb-6">
          <h2 class="text-sm font-semibold text-zinc-400 mb-2">By model</h2>
          <div class="flex gap-2 flex-wrap">
            {models.map((m) => (
              <div
                key={m.model}
                class="rounded border border-zinc-800 bg-zinc-900/40 px-3 py-1.5 text-xs"
              >
                <span class="text-zinc-300 font-mono">{m.model}</span>
                <span class="text-zinc-500 mx-2">·</span>
                <span class="text-zinc-400">
                  {fmtInt(m.turns)} turns · {fmtUsd(m.cost)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <h2 class="text-lg font-semibold mb-2">Turns</h2>

      <div class="rounded-lg border border-zinc-800 overflow-hidden">
        <table class="w-full text-xs">
          <thead class="bg-zinc-900 text-zinc-400">
            <tr>
              <th class="text-left px-2 py-2">#</th>
              <th class="text-left px-2 py-2">Time</th>
              <th class="text-left px-2 py-2">Model</th>
              <th
                class="text-right px-2 py-2"
                title="Fresh input tokens — billed at full input rate"
              >
                In
              </th>
              <th
                class="text-right px-2 py-2"
                title="Tokens replayed from cache — ~10× cheaper than fresh input"
              >
                Cache R
              </th>
              <th
                class="text-right px-2 py-2"
                title="Tokens newly written to cache this turn (5-min ephemeral + 1-hour ephemeral). 5m = 1.25× input, 1h = 2× input."
              >
                Cache W (5m+1h)
              </th>
              <th
                class="text-right px-2 py-2"
                title="Tokens the model generated — the most expensive per-token line item"
              >
                Out
              </th>
              <th
                class="text-right px-2 py-2"
                title="cache_read / (cache_read + cache_write + input) — share of input served from cache"
              >
                Hit %
              </th>
              <th class="text-right px-2 py-2">Cost</th>
              <th class="text-left px-2 py-2">Prompt</th>
            </tr>
          </thead>
          <tbody>
            {s.turns.map((t, i) => {
              const cw = `${fmtInt(t.cacheCreation5m)} + ${fmtInt(t.cacheCreation1h)}`;
              return (
                <tr
                  key={t.messageId}
                  class="border-t border-zinc-800 hover:bg-zinc-900/40 align-top"
                >
                  <td class="px-2 py-1.5 text-zinc-500">{i + 1}</td>
                  <td class="px-2 py-1.5 font-mono text-zinc-500">{t.timestamp.slice(11, 19)}</td>
                  <td class="px-2 py-1.5 font-mono text-zinc-400">{t.model}</td>
                  <td class="px-2 py-1.5 text-right">{fmtInt(t.inputTokens)}</td>
                  <td class="px-2 py-1.5 text-right">{fmtInt(t.cacheReadTokens)}</td>
                  <td class="px-2 py-1.5 text-right">{cw}</td>
                  <td class="px-2 py-1.5 text-right">{fmtInt(t.outputTokens)}</td>
                  <td class="px-2 py-1.5 text-right">{fmtPct(cacheHitRatio(t))}</td>
                  <td class="px-2 py-1.5 text-right">{fmtUsd(costForTurn(t))}</td>
                  <td class="px-2 py-1.5 text-zinc-300 max-w-md truncate">
                    {t.promptPreview || <span class="text-zinc-600">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
