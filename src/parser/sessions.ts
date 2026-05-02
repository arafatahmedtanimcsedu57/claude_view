import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { CLAUDE_DIR } from "../config.js";
import type { RawEntry, Session, Turn } from "./types.js";

export function parseOneFile(filepath: string): RawEntry[] {
  const text = readFileSync(filepath, "utf8");
  const out: RawEntry[] = [];
  for (const line of text.split("\n")) {
    if (!line) continue;
    try {
      out.push(JSON.parse(line) as RawEntry);
    } catch {
      process.stderr.write(`[claude_view] malformed jsonl line in ${filepath}\n`);
    }
  }
  return out;
}

const warnedUnknownModels = new Set<string>();

function previewFromContent(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  for (const block of content) {
    if (block && typeof block === "object" && (block as { type?: string }).type === "text") {
      const text = (block as { text?: string }).text;
      if (typeof text === "string") return text;
    }
  }
  return "";
}

function isPlainTextUserEntry(entry: RawEntry): boolean {
  if (entry.type !== "user") return false;
  const content =
    entry.message && typeof entry.message === "object"
      ? (entry.message as { content?: unknown }).content
      : entry.content;
  if (typeof content === "string") return true;
  if (!Array.isArray(content)) return false;
  // tool_result blocks make this a synthesized user message, not a typed prompt
  return content.some(
    (b) => b && typeof b === "object" && (b as { type?: string }).type === "text",
  );
}

function resolvePromptPreview(turn: RawEntry, byUuid: Map<string, RawEntry>): string {
  let cur: RawEntry | undefined = turn.parentUuid ? byUuid.get(turn.parentUuid) : undefined;
  const direct = cur;
  // Walk up to 16 hops looking for a plain-text user ancestor.
  for (let i = 0; cur && i < 16; i++) {
    if (isPlainTextUserEntry(cur)) {
      const content = (cur.message as { content?: unknown } | undefined)?.content ?? cur.content;
      const preview = previewFromContent(content);
      if (preview) return preview.slice(0, 200);
    }
    cur = cur.parentUuid ? byUuid.get(cur.parentUuid) : undefined;
  }
  // Fallback: direct parent
  if (direct) {
    const content =
      (direct.message as { content?: unknown } | undefined)?.content ?? direct.content;
    return previewFromContent(content).slice(0, 200);
  }
  return "";
}

export function entriesToTurns(entries: RawEntry[]): Turn[] {
  const byUuid = new Map<string, RawEntry>();
  for (const e of entries) {
    if (e.uuid) byUuid.set(e.uuid, e);
  }
  const seenMessageIds = new Set<string>();
  const turns: Turn[] = [];
  for (const e of entries) {
    if (e.type !== "assistant") continue;
    const msg = e.message;
    const usage = msg?.usage;
    if (!msg || !usage) {
      process.stderr.write(`[claude_view] assistant entry missing usage (uuid=${e.uuid})\n`);
      continue;
    }
    const messageId = msg.id ?? e.uuid;
    if (!messageId) continue;
    if (seenMessageIds.has(messageId)) continue;
    seenMessageIds.add(messageId);

    const cc = usage.cache_creation;
    const stu = usage.server_tool_use;
    turns.push({
      uuid: e.uuid ?? messageId,
      parentUuid: e.parentUuid ?? null,
      messageId,
      requestId: e.requestId ?? null,
      sessionId: e.sessionId ?? "",
      cwd: e.cwd ?? "",
      gitBranch: e.gitBranch ?? null,
      slug: e.slug ?? null,
      timestamp: e.timestamp ?? "",
      model: msg.model ?? "unknown",
      isSidechain: e.isSidechain === true,
      inputTokens: usage.input_tokens ?? 0,
      cacheCreationTokens: usage.cache_creation_input_tokens ?? 0,
      cacheCreation5m: cc?.ephemeral_5m_input_tokens ?? 0,
      cacheCreation1h: cc?.ephemeral_1h_input_tokens ?? 0,
      cacheReadTokens: usage.cache_read_input_tokens ?? 0,
      outputTokens: usage.output_tokens ?? 0,
      webSearchRequests: stu?.web_search_requests ?? 0,
      webFetchRequests: stu?.web_fetch_requests ?? 0,
      promptPreview: resolvePromptPreview(e, byUuid),
    });
  }
  return turns;
}

export function reportUnknownModel(model: string) {
  if (warnedUnknownModels.has(model)) return;
  warnedUnknownModels.add(model);
  process.stderr.write(`[claude_view] unknown model: ${model}\n`);
}

export function walkProjectsDir(root: string = CLAUDE_DIR): string[] {
  const out: string[] = [];
  const stack: string[] = [root];
  while (stack.length) {
    const dir = stack.pop() as string;
    let entries: { name: string; isDir: boolean; isFile: boolean }[];
    try {
      entries = readdirSync(dir, { withFileTypes: true }).map((d) => ({
        name: d.name,
        isDir: d.isDirectory(),
        isFile: d.isFile(),
      }));
    } catch {
      continue;
    }
    for (const e of entries) {
      const full = join(dir, e.name);
      if (e.isDir) {
        // Skip ignorable folders
        if (e.name === "memory" || e.name.startsWith(".")) continue;
        stack.push(full);
      } else if (e.isFile && e.name.endsWith(".jsonl")) {
        out.push(full);
      }
    }
  }
  return out;
}

interface CacheEntry {
  mtimeMs: number;
  turns: Turn[];
}
const fileCache = new Map<string, CacheEntry>();

export function parseFileCached(filepath: string): Turn[] {
  const stat = statSync(filepath);
  const cached = fileCache.get(filepath);
  if (cached && cached.mtimeMs === stat.mtimeMs) return cached.turns;
  const turns = entriesToTurns(parseOneFile(filepath));
  fileCache.set(filepath, { mtimeMs: stat.mtimeMs, turns });
  return turns;
}

export function loadAllSessions(): Session[] {
  const files = walkProjectsDir();
  const turnsBySession = new Map<string, Turn[]>();
  for (const f of files) {
    for (const t of parseFileCached(f)) {
      if (!t.sessionId) continue;
      const arr = turnsBySession.get(t.sessionId) ?? [];
      arr.push(t);
      turnsBySession.set(t.sessionId, arr);
    }
  }
  const sessions: Session[] = [];
  for (const [sessionId, turns] of turnsBySession) {
    turns.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    sessions.push({
      sessionId,
      cwd: turns[0]?.cwd ?? "",
      firstTimestamp: turns[0]?.timestamp ?? "",
      lastTimestamp: turns[turns.length - 1]?.timestamp ?? "",
      turns,
    });
  }
  return sessions;
}
