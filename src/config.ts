import { homedir } from "node:os";
import { join } from "node:path";

const envPort = (raw: string | undefined, fallback: number): number => {
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0 || n > 65535 || !Number.isInteger(n)) {
    process.stderr.write(
      `[claude_view] CLAUDE_VIEW_PORT="${raw}" is not a valid port; using ${fallback}\n`,
    );
    return fallback;
  }
  return n;
};

export const CLAUDE_DIR =
  process.env.CLAUDE_VIEW_DIR?.trim() || join(homedir(), ".claude", "projects");
export const PORT = envPort(process.env.CLAUDE_VIEW_PORT, 7777);
// Intentionally not env-overridable in v1: the dashboard has no auth, so binding
// off of loopback would expose every project's prompts to the local network. A
// configurable host is gated on auth, planned for v2.
export const BIND_HOST = "127.0.0.1";

export const PRICING_LAST_UPDATED = "2026-05-01";
