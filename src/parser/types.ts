export interface RawUsage {
  input_tokens: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
  output_tokens: number;
  cache_creation?: {
    ephemeral_5m_input_tokens?: number;
    ephemeral_1h_input_tokens?: number;
  };
  server_tool_use?: {
    web_search_requests?: number;
    web_fetch_requests?: number;
  };
}

export interface RawEntry {
  type: string;
  uuid?: string;
  parentUuid?: string | null;
  isSidechain?: boolean;
  cwd?: string;
  sessionId?: string;
  gitBranch?: string;
  slug?: string;
  timestamp?: string;
  requestId?: string;
  message?: {
    id?: string;
    model?: string;
    role?: string;
    content?: unknown;
    usage?: RawUsage;
  };
  // user events carry content directly when type === "user"
  content?: unknown;
}

export interface Turn {
  uuid: string;
  parentUuid: string | null;
  messageId: string;
  requestId: string | null;
  sessionId: string;
  cwd: string;
  gitBranch: string | null;
  slug: string | null;
  timestamp: string;
  model: string;
  isSidechain: boolean;
  inputTokens: number;
  cacheCreationTokens: number;
  cacheCreation5m: number;
  cacheCreation1h: number;
  cacheReadTokens: number;
  outputTokens: number;
  webSearchRequests: number;
  webFetchRequests: number;
  promptPreview: string;
}

export interface Session {
  sessionId: string;
  cwd: string;
  firstTimestamp: string;
  lastTimestamp: string;
  turns: Turn[];
}

export interface DailySummary {
  date: string; // YYYY-MM-DD (UTC)
  cost: number;
  turns: number;
  inputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  outputTokens: number;
  cacheHitRatio: number;
}

export interface SessionSummary {
  sessionId: string;
  cwd: string;
  displayName: string;
  cost: number;
  turns: number;
  firstTimestamp: string;
  lastTimestamp: string;
  cacheHitRatio: number;
}

export interface ProjectSummary {
  cwd: string;
  displayName: string;
  cost: number;
  turns: number;
  sessions: number;
  sparkline: number[]; // length 30, oldest first
}

export interface ModelPricing {
  input: number;
  cacheRead: number;
  cacheWrite5m: number;
  cacheWrite1h: number;
  output: number;
}
