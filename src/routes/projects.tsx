import { byProject } from "../parser/aggregate.js";
import { loadAllSessions } from "../parser/sessions.js";
import { Layout, fmtInt, fmtUsd } from "../ui/layout.tsx";

function sparklinePath(values: number[], width = 120, height = 28): string {
  const max = Math.max(...values, 0);
  if (max === 0) return "";
  const stepX = width / Math.max(values.length - 1, 1);
  return values
    .map((v, i) => {
      const x = (i * stepX).toFixed(2);
      const y = (height - (v / max) * height).toFixed(2);
      return `${i === 0 ? "M" : "L"}${x},${y}`;
    })
    .join(" ");
}

export function projectsPage() {
  const rows = byProject(loadAllSessions());
  return (
    <Layout title="Projects">
      <h1 class="text-xl font-semibold mb-4">Projects · ranked by cost</h1>
      <div class="text-sm text-zinc-500 mb-3">{fmtInt(rows.length)} projects</div>
      <div class="rounded-lg border border-zinc-800 overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-zinc-900 text-zinc-400">
            <tr>
              <th class="text-left px-3 py-2">Project</th>
              <th class="text-left px-3 py-2 hidden md:table-cell">cwd</th>
              <th class="text-right px-3 py-2">Sessions</th>
              <th class="text-right px-3 py-2">Turns</th>
              <th class="text-right px-3 py-2">Cost</th>
              <th class="text-left px-3 py-2 w-36">Last 30d</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.cwd} class="border-t border-zinc-800">
                <td class="px-3 py-2 font-medium">{p.displayName}</td>
                <td class="px-3 py-2 text-xs text-zinc-500 font-mono hidden md:table-cell">
                  {p.cwd}
                </td>
                <td class="px-3 py-2 text-right">{fmtInt(p.sessions)}</td>
                <td class="px-3 py-2 text-right">{fmtInt(p.turns)}</td>
                <td class="px-3 py-2 text-right">{fmtUsd(p.cost)}</td>
                <td class="px-3 py-2">
                  <svg
                    width="120"
                    height="28"
                    class="overflow-visible"
                    role="img"
                    aria-label={`Daily cost for ${p.displayName} over the last 30 days`}
                  >
                    <title>{`Daily cost for ${p.displayName} over the last 30 days`}</title>
                    <path
                      d={sparklinePath(p.sparkline)}
                      fill="none"
                      stroke="#a78bfa"
                      stroke-width="1.5"
                    />
                  </svg>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
