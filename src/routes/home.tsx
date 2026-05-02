import { raw } from "hono/html";
import { byDay, bySession } from "../parser/aggregate.js";
import { loadAllSessions } from "../parser/sessions.js";
import { Layout, StatCard, fmtDate, fmtInt, fmtPct, fmtUsd } from "../ui/layout.tsx";

export function homePage() {
  const sessions = loadAllSessions();
  const days = byDay(sessions);
  const recent = bySession(sessions).slice(0, 12);

  const today = new Date().toISOString().slice(0, 10);
  const todayRow = days.find((d) => d.date === today);

  const chartScript = raw(`
    <script type="module">
      import uPlot from "https://cdn.jsdelivr.net/npm/uplot@1.6.31/dist/uPlot.esm.js";
      const r = await fetch("/api/timeseries");
      const { dates, costs } = await r.json();
      const xs = dates.map(d => Math.floor(new Date(d + "T00:00:00Z").getTime() / 1000));
      const el = document.getElementById("chart");
      const opts = {
        width: el.clientWidth,
        height: 240,
        scales: { x: { time: true } },
        series: [
          {},
          { label: "USD", stroke: "#a78bfa", width: 2, fill: "rgba(167,139,250,0.15)", points: { show: false } },
        ],
        axes: [
          { stroke: "#71717a", grid: { stroke: "#27272a" } },
          { stroke: "#71717a", grid: { stroke: "#27272a" }, values: (_, ticks) => ticks.map(v => "$" + v.toFixed(2)) },
        ],
      };
      new uPlot(opts, [xs, costs], el);
    </script>
  `);

  return (
    <Layout title="Home" head={chartScript}>
      <h1 class="text-xl font-semibold mb-4">Today · {today}</h1>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
        <StatCard label="Cost" value={fmtUsd(todayRow?.cost ?? 0)} />
        <StatCard label="Turns" value={fmtInt(todayRow?.turns ?? 0)} />
        <StatCard
          label="Cache hit"
          value={fmtPct(todayRow?.cacheHitRatio ?? 0)}
          sub={
            todayRow
              ? `${fmtInt(todayRow.cacheReadTokens)} read / ${fmtInt(todayRow.cacheWriteTokens + todayRow.inputTokens)} non-cache`
              : undefined
          }
        />
      </div>

      <h2 class="text-lg font-semibold mb-2">Last 30 days</h2>
      <div class="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4 mb-8">
        <div id="chart" />
      </div>

      <h2 class="text-lg font-semibold mb-2">Recent sessions</h2>
      <div class="rounded-lg border border-zinc-800 overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-zinc-900 text-zinc-400">
            <tr>
              <th class="text-left px-3 py-2">Last seen</th>
              <th class="text-left px-3 py-2">Project</th>
              <th class="text-right px-3 py-2">Turns</th>
              <th class="text-right px-3 py-2">Hit %</th>
              <th class="text-right px-3 py-2">Cost</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((s) => (
              <tr key={s.sessionId} class="border-t border-zinc-800 hover:bg-zinc-900/40">
                <td class="px-3 py-2 text-zinc-400 font-mono text-xs">
                  {fmtDate(s.lastTimestamp)}
                </td>
                <td class="px-3 py-2">
                  <a href={`/session/${s.sessionId}`} class="text-violet-300 hover:underline">
                    {s.displayName}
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
