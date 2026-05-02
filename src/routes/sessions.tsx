import { bySession } from "../parser/aggregate.js";
import { loadAllSessions } from "../parser/sessions.js";
import { Layout, fmtDate, fmtInt, fmtPct, fmtUsd } from "../ui/layout.tsx";

export function sessionsPage() {
  const rows = bySession(loadAllSessions());
  return (
    <Layout title="Sessions">
      <h1 class="text-xl font-semibold mb-4">All sessions</h1>
      <div class="text-sm text-zinc-500 mb-3">
        {fmtInt(rows.length)} sessions · sorted by most recent
      </div>
      <div class="rounded-lg border border-zinc-800 overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-zinc-900 text-zinc-400">
            <tr>
              <th class="text-left px-3 py-2">Last seen</th>
              <th class="text-left px-3 py-2">Project</th>
              <th class="text-left px-3 py-2">Session</th>
              <th class="text-right px-3 py-2">Turns</th>
              <th class="text-right px-3 py-2">Hit %</th>
              <th class="text-right px-3 py-2">Cost</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.sessionId} class="border-t border-zinc-800 hover:bg-zinc-900/40">
                <td class="px-3 py-2 text-zinc-400 font-mono text-xs">
                  {fmtDate(s.lastTimestamp)}
                </td>
                <td class="px-3 py-2">{s.displayName}</td>
                <td class="px-3 py-2">
                  <a
                    href={`/session/${s.sessionId}`}
                    class="text-violet-300 hover:underline font-mono text-xs"
                  >
                    {s.sessionId.slice(0, 8)}
                  </a>
                </td>
                <td class="px-3 py-2 text-right">{fmtInt(s.turns)}</td>
                <td class="px-3 py-2 text-right">{fmtPct(s.cacheHitRatio)}</td>
                <td class="px-3 py-2 text-right">{fmtUsd(s.cost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
