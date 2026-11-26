import { create } from "zustand";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
export const WS_BASE = API_BASE.replace(/^http:\/\//, "ws://").replace(/^https:\/\//, "wss://") + "/agents/ws";

const AGENT_ORDER = [
  "News Intelligence Agent",
  "Financial Statement Agent",
  "Technical Analysis Agent",
  "Market Trend Agent",
  "Risk Assessment Agent",
  "Report Generation Agent",
];

function computeGlobalProgress(logs: AgentLog[]): number {
  if (!logs.length) return 0;
  let maxPct = 0;
  for (const log of logs) {
    const idx = AGENT_ORDER.indexOf(log.agent_name);
    if (idx !== -1) {
      const stagePct = ((idx + Math.min(100, Math.max(0, log.progress_pct)) / 100) / AGENT_ORDER.length) * 100;
      if (stagePct > maxPct) {
        maxPct = stagePct;
      }
    }
  }
  return Math.min(99, Math.round(maxPct));
}

function logKey(log: AgentLog): string {
  return `${log.timestamp}|${log.agent_name}|${log.message}`;
}

function mergeLogs(existing: AgentLog[], incoming: AgentLog[]): AgentLog[] {
  const seen = new Set(existing.map(logKey));
  const merged = [...existing];
  for (const item of incoming) {
    const key = logKey(item);
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }
  return merged;
}

export interface User {
  username: string;
  email: string;
  role: string;
}

export interface PortfolioItem {
  symbol: string;
  shares: number;
  average_cost: number;
  current_price: number;
  total_value: number;
  total_gain: number;
  gain_percentage: number;
}

export interface PortfolioSummary {
  total_value: number;
  total_cost: number;
  total_gain: number;
  total_gain_percentage: number;
  portfolio_beta: number;
}

export interface AgentLog {
  timestamp: string;
  agent_name: string;
  message: string;
  progress_pct: number;
  status: string;
}

export interface Report {
  _id: string;
  ticker: string;
  timestamp: string;
  overall_recommendation: string;
  price_at_analysis: number;
  risk_meter: string;
  trend_strength: string;
  scores: {
    news_sentiment: number;
    fundamental_score: number;
    technical_score: number;
    trend_score: number;
    risk_score: number;
    confidence_score: number;
  };
  analysis_markdown: string;
}

interface TerminalState {
  // Auth
  token: string | null;
  username: string | null;
  role: string | null;
  isAuthenticated: boolean;
  login: (token: string, username: string, role: string) => void;
  logout: () => void;

  // Workspace
  activeTicker: string;
  setActiveTicker: (ticker: string) => void;
  watchlist: string[];
  portfolio: PortfolioItem[];
  portfolioSummary: PortfolioSummary | null;
  marketStats: any | null;

  // Agent Status
  activeRunId: string | null;
  agentLogs: AgentLog[];
  isAnalyzing: boolean;
  analysisProgress: number;
  activeReport: Report | null;
  reportHistory: Report[];

  // Actions
  fetchWatchlist: () => Promise<void>;
  addToWatchlist: (symbol: string) => Promise<void>;
  removeFromWatchlist: (symbol: string) => Promise<void>;
  fetchPortfolio: () => Promise<void>;
  addPortfolioItem: (symbol: string, shares: number, price: number) => Promise<void>;
  removePortfolioItem: (symbol: string) => Promise<void>;
  fetchMarketStats: () => Promise<void>;
  fetchReportHistory: (symbol?: string) => Promise<void>;
  fetchReportDetail: (id: string) => Promise<void>;
  triggerAnalysis: (symbol: string) => Promise<string>;
  appendLog: (log: AgentLog) => void;
  clearLogs: () => void;
}

export const useStore = create<TerminalState>((set, get) => {
  let socket: WebSocket | null = null;
  let pollTimer: ReturnType<typeof setInterval> | null = null;

  const cleanupTracking = () => {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (socket) {
      try {
        socket.close();
      } catch {
        // ignore close errors
      }
      socket = null;
    }
  };

  const authFetch = async (url: string, options: RequestInit = {}): Promise<Response | null> => {
    const { token, logout } = get();
    if (!token) return null;
    const headers = new Headers(options.headers || {});
    headers.set("Authorization", `Bearer ${token}`);
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) {
      logout();
      return null;
    }
    return res;
  };

  return {
    // Auth initial state
    token: typeof window !== "undefined" ? localStorage.getItem("token") : null,
    username: typeof window !== "undefined" ? localStorage.getItem("username") : null,
    role: typeof window !== "undefined" ? localStorage.getItem("role") : null,
    isAuthenticated: typeof window !== "undefined" ? !!localStorage.getItem("token") : false,

    login: (token, username, role) => {
      localStorage.setItem("token", token);
      localStorage.setItem("username", username);
      localStorage.setItem("role", role);
      set({ token, username, role, isAuthenticated: true });
    },

    logout: () => {
      localStorage.removeItem("token");
      localStorage.removeItem("username");
      localStorage.removeItem("role");
      cleanupTracking();
      set({
        token: null,
        username: null,
        role: null,
        isAuthenticated: false,
        isAnalyzing: false,
        analysisProgress: 0,
        watchlist: [],
        portfolio: [],
        portfolioSummary: null,
        activeReport: null,
        reportHistory: [],
      });
    },

    // Workspace initial state
    activeTicker: "AAPL",
    setActiveTicker: (ticker) => set({ activeTicker: ticker }),
    watchlist: [],
    portfolio: [],
    portfolioSummary: null,
    marketStats: null,

    // Agent running states
    activeRunId: null,
    agentLogs: [],
    isAnalyzing: false,
    analysisProgress: 0,
    activeReport: null,
    reportHistory: [],

    // Methods
    fetchWatchlist: async () => {
      try {
        const res = await authFetch(`${API_BASE}/watchlist`);
        if (res && res.ok) {
          const data = await res.json();
          set({ watchlist: data.symbols || [] });
        }
      } catch (err) {
        console.error("Watchlist fetch error:", err);
      }
    },

    addToWatchlist: async (symbol) => {
      try {
        const res = await authFetch(`${API_BASE}/watchlist/add`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ symbol }),
        });
        if (res && res.ok) {
          const data = await res.json();
          set({ watchlist: data.symbols || [] });
        }
      } catch (err) {
        console.error("Watchlist add error:", err);
      }
    },

    removeFromWatchlist: async (symbol) => {
      try {
        const res = await authFetch(`${API_BASE}/watchlist/remove`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ symbol }),
        });
        if (res && res.ok) {
          const data = await res.json();
          set({ watchlist: data.symbols || [] });
        }
      } catch (err) {
        console.error("Watchlist remove error:", err);
      }
    },

    fetchPortfolio: async () => {
      try {
        const res = await authFetch(`${API_BASE}/portfolio`);
        if (res && res.ok) {
          const portfolio = await res.json();
          set({ portfolio });
        }

        const summaryRes = await authFetch(`${API_BASE}/portfolio/summary`);
        if (summaryRes && summaryRes.ok) {
          const portfolioSummary = await summaryRes.json();
          set({ portfolioSummary });
        }
      } catch (err) {
        console.error("Portfolio fetch error:", err);
      }
    },

    addPortfolioItem: async (symbol, shares, price) => {
      try {
        const res = await authFetch(`${API_BASE}/portfolio/add`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ symbol, shares, average_cost: price }),
        });
        if (res && res.ok) {
          await get().fetchPortfolio();
        }
      } catch (err) {
        console.error("Portfolio add error:", err);
      }
    },

    removePortfolioItem: async (symbol) => {
      try {
        const res = await authFetch(`${API_BASE}/portfolio/remove/${symbol}`, {
          method: "DELETE",
        });
        if (res && res.ok) {
          await get().fetchPortfolio();
        }
      } catch (err) {
        console.error("Portfolio remove error:", err);
      }
    },

    fetchMarketStats: async () => {
      try {
        const res = await authFetch(`${API_BASE}/market/dashboard`);
        if (res && res.ok) {
          const marketStats = await res.json();
          set({ marketStats });
        }
      } catch (err) {
        console.error("Market stats error:", err);
      }
    },

    fetchReportHistory: async (symbol) => {
      try {
        const url = symbol ? `${API_BASE}/reports?ticker=${symbol}` : `${API_BASE}/reports`;
        const res = await authFetch(url);
        if (res && res.ok) {
          const reportHistory = await res.json();
          set({ reportHistory });

          if (reportHistory.length > 0 && !get().activeReport) {
            set({ activeReport: reportHistory[0] });
          }
        }
      } catch (err) {
        console.error("Report history error:", err);
      }
    },

    fetchReportDetail: async (id) => {
      try {
        const res = await authFetch(`${API_BASE}/reports/${id}`);
        if (res && res.ok) {
          const activeReport = await res.json();
          set({ activeReport, activeTicker: activeReport.ticker });
        }
      } catch (err) {
        console.error("Report detail error:", err);
      }
    },

    triggerAnalysis: async (symbol) => {
      const { token } = get();
      if (!token) throw new Error("Not authenticated");

      cleanupTracking();
      set({ isAnalyzing: true, analysisProgress: 5, agentLogs: [], activeRunId: null });

      let res: Response;
      try {
        res = await fetch(`${API_BASE}/agents/run/${encodeURIComponent(symbol)}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        set({ isAnalyzing: false, analysisProgress: 0 });
        throw new Error("Network error reaching backend API. Server may be waking up.");
      }

      if (res.status === 401) {
        get().logout();
        throw new Error("Session expired. Please sign in again.");
      }

      if (!res.ok) {
        let detail = "Failed to trigger analysis";
        try {
          const err = await res.json();
          detail = err.detail || detail;
        } catch {
          // non-JSON response (e.g. 502 cold start)
        }
        set({ isAnalyzing: false, analysisProgress: 0 });
        throw new Error(detail);
      }

      const runData = await res.json();
      const runId: string = runData.run_id;
      set({ activeRunId: runId, activeTicker: symbol.toUpperCase() });

      return await new Promise<string>((resolve, reject) => {
        let settled = false;
        const startedAt = Date.now();
        const MAX_WAIT_MS = 90_000;

        const finishSuccess = async (reportId: string) => {
          if (settled) return;
          settled = true;
          cleanupTracking();
          set({ isAnalyzing: false, analysisProgress: 100 });
          await Promise.all([
            get().fetchReportDetail(reportId),
            get().fetchReportHistory(),
            get().fetchMarketStats(),
          ]);
          resolve(runId);
        };

        const finishFailure = (errorMsg: string) => {
          if (settled) return;
          settled = true;
          cleanupTracking();
          set({ isAnalyzing: false });
          get().appendLog({
            timestamp: new Date().toISOString(),
            agent_name: "System",
            message: `Execution failed: ${errorMsg}`,
            progress_pct: 100,
            status: "failed",
          });
          reject(new Error(errorMsg));
        };

        // 1. Real-time WebSocket stream
        try {
          socket = new WebSocket(`${WS_BASE}/${runId}`);

          socket.onmessage = (event) => {
            try {
              const msg = JSON.parse(event.data);
              if (msg.type === "agent_progress" && msg.data) {
                get().appendLog(msg.data as AgentLog);
              } else if (msg.type === "run_completed") {
                void finishSuccess(msg.report_id || runId);
              } else if (msg.type === "run_failed") {
                finishFailure(msg.error || "Agent workflow failed");
              }
            } catch {
              // ignore malformed message
            }
          };

          socket.onerror = () => {
            // Keep polling active as resilient fallback
          };

          socket.onclose = () => {
            socket = null;
          };
        } catch {
          // WebSocket unavailable; polling fallback handles updates
        }

        // 2. Resilient HTTP polling fallback (eliminates race condition & dropped WS)
        const pollStatus = async () => {
          if (settled) return;
          if (Date.now() - startedAt > MAX_WAIT_MS) {
            finishFailure("Analysis timed out waiting for server response.");
            return;
          }
          try {
            const pollRes = await authFetch(`${API_BASE}/agents/run/${runId}`);
            if (!pollRes) {
              finishFailure("Session expired while running analysis.");
              return;
            }
            if (!pollRes.ok) return;

            const run = await pollRes.json();
            if (Array.isArray(run.logs) && run.logs.length > 0) {
              set((state) => {
                const merged = mergeLogs(state.agentLogs, run.logs);
                return {
                  agentLogs: merged,
                  analysisProgress: Math.max(state.analysisProgress, computeGlobalProgress(merged)),
                };
              });
            }

            if (run.status === "completed") {
              await finishSuccess(run.report_id || runId);
            } else if (run.status === "failed") {
              finishFailure(run.error || "Agent workflow failed");
            }
          } catch {
            // transient network error; retry next tick
          }
        };

        pollTimer = setInterval(() => {
          void pollStatus();
        }, 1200);
        // Immediate check in case fast mock execution already finished
        setTimeout(() => {
          void pollStatus();
        }, 400);
      });
    },

    appendLog: (log) =>
      set((state) => {
        const merged = mergeLogs(state.agentLogs, [log]);
        return {
          agentLogs: merged,
          analysisProgress: Math.max(state.analysisProgress, computeGlobalProgress(merged)),
        };
      }),

    clearLogs: () => set({ agentLogs: [], analysisProgress: 0 }),
  };
});
