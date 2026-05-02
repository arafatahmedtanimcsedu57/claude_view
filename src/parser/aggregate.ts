import { basename } from "node:path";
import { costForTurn } from "./pricing.js";
import type { DailySummary, ProjectSummary, Session, SessionSummary, Turn } from "./types.js";

function utcDay(timestamp: string): string {
  // YYYY-MM-DD slice of an ISO timestamp is already UTC since timestamps end in Z.
  return timestamp.slice(0, 10);
}

function displayName(cwd: string): string {
  if (!cwd) return "(unknown)";
  return basename(cwd) || cwd;
}

export function byDay(sessions: Session[]): DailySummary[] {
  const buckets = new Map<string, DailySummary>();
  for (const s of sessions) {
    for (const t of s.turns) {
      if (!t.timestamp) continue;
      const d = utcDay(t.timestamp);
      let row = buckets.get(d);
      if (!row) {
        row = {
          date: d,
          cost: 0,
          turns: 0,
          inputTokens: 0,
          cacheReadTokens: 0,
          cacheWriteTokens: 0,
          outputTokens: 0,
          cacheHitRatio: 0,
        };
        buckets.set(d, row);
      }
      row.cost += costForTurn(t);
      row.turns += 1;
      row.inputTokens += t.inputTokens;
      row.cacheReadTokens += t.cacheReadTokens;
      row.cacheWriteTokens += t.cacheCreationTokens;
      row.outputTokens += t.outputTokens;
    }
  }
  for (const row of buckets.values()) {
    const denom = row.cacheReadTokens + row.cacheWriteTokens + row.inputTokens;
    row.cacheHitRatio = denom === 0 ? 0 : row.cacheReadTokens / denom;
  }
  return [...buckets.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function bySession(sessions: Session[]): SessionSummary[] {
  return sessions
    .map((s) => {
      let cost = 0;
      let read = 0;
      let write = 0;
      let input = 0;
      for (const t of s.turns) {
        cost += costForTurn(t);
        read += t.cacheReadTokens;
        write += t.cacheCreationTokens;
        input += t.inputTokens;
      }
      const denom = read + write + input;
      return {
        sessionId: s.sessionId,
        cwd: s.cwd,
        displayName: displayName(s.cwd),
        cost,
        turns: s.turns.length,
        firstTimestamp: s.firstTimestamp,
        lastTimestamp: s.lastTimestamp,
        cacheHitRatio: denom === 0 ? 0 : read / denom,
      };
    })
    .sort((a, b) => b.lastTimestamp.localeCompare(a.lastTimestamp));
}

function last30Dates(today: Date = new Date()): string[] {
  const out: string[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    d.setUTCDate(d.getUTCDate() - i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export function byProject(sessions: Session[]): ProjectSummary[] {
  const byCwd = new Map<
    string,
    { cost: number; turns: number; sessions: Set<string>; perDay: Map<string, number> }
  >();
  for (const s of sessions) {
    const cwd = s.cwd || "(unknown)";
    let row = byCwd.get(cwd);
    if (!row) {
      row = { cost: 0, turns: 0, sessions: new Set(), perDay: new Map() };
      byCwd.set(cwd, row);
    }
    row.sessions.add(s.sessionId);
    for (const t of s.turns) {
      const c = costForTurn(t);
      row.cost += c;
      row.turns += 1;
      if (t.timestamp) {
        const d = utcDay(t.timestamp);
        row.perDay.set(d, (row.perDay.get(d) ?? 0) + c);
      }
    }
  }
  const dates = last30Dates();
  const out: ProjectSummary[] = [];
  for (const [cwd, row] of byCwd) {
    const sparkline = dates.map((d) => row.perDay.get(d) ?? 0);
    out.push({
      cwd,
      displayName: displayName(cwd),
      cost: row.cost,
      turns: row.turns,
      sessions: row.sessions.size,
      sparkline,
    });
  }
  out.sort((a, b) => b.cost - a.cost);
  return out;
}

export function byModel(sessions: Session[]): { model: string; cost: number; turns: number }[] {
  const m = new Map<string, { cost: number; turns: number }>();
  for (const s of sessions) {
    for (const t of s.turns) {
      const row = m.get(t.model) ?? { cost: 0, turns: 0 };
      row.cost += costForTurn(t);
      row.turns += 1;
      m.set(t.model, row);
    }
  }
  return [...m.entries()].map(([model, v]) => ({ model, ...v })).sort((a, b) => b.cost - a.cost);
}

export function byModelInSession(turns: Turn[]): { model: string; cost: number; turns: number }[] {
  const m = new Map<string, { cost: number; turns: number }>();
  for (const t of turns) {
    const row = m.get(t.model) ?? { cost: 0, turns: 0 };
    row.cost += costForTurn(t);
    row.turns += 1;
    m.set(t.model, row);
  }
  return [...m.entries()].map(([model, v]) => ({ model, ...v })).sort((a, b) => b.cost - a.cost);
}

export function timeseriesLast30(sessions: Session[]): { dates: string[]; costs: number[] } {
  const dates = last30Dates();
  const idx = new Map<string, number>();
  dates.forEach((d, i) => idx.set(d, i));
  const costs = new Array(30).fill(0);
  for (const s of sessions) {
    for (const t of s.turns) {
      if (!t.timestamp) continue;
      const i = idx.get(utcDay(t.timestamp));
      if (i === undefined) continue;
      costs[i] += costForTurn(t);
    }
  }
  return { dates, costs };
}
