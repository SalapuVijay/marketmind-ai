import { create } from "zustand";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";
const WS_BASE = API_BASE.replace("http://", "ws://").replace("https://", "wss://") + "/agents/ws";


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
      if (socket) {
        socket.close();
        socket = null;
      }
      set({ token: null, username: null, role: null, isAuthenticated: false, watchlist: [], portfolio: [], activeReport: null });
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
      const { token } = get();
      if (!token) return;
      try {
        const res = await fetch(`${API_BASE}/watchlist`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          set({ watchlist: data.symbols });
        }
      } catch (err) {
        console.error("Watchlist fetch error:", err);
      }
    },

    addToWatchlist: async (symbol) => {
      const { token } = get();
      if (!token) return;
      try {
        const res = await fetch(`${API_BASE}/watchlist/add`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ symbol })
        });
        if (res.ok) {
          const data = await res.json();
          set({ watchlist: data.symbols });
        }
      } catch (err) {
        console.error("Watchlist add error:", err);
      }
    },

    removeFromWatchlist: async (symbol) => {
      const { token } = get();
      if (!token) return;
      try {
        const res = await fetch(`${API_BASE}/watchlist/remove`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ symbol })
        });
        if (res.ok) {
          const data = await res.json();
          set({ watchlist: data.symbols });
        }
      } catch (err) {
        console.error("Watchlist remove error:", err);
      }
    },

    fetchPortfolio: async () => {
      const { token } = get();
      if (!token) return;
      try {
        const res = await fetch(`${API_BASE}/portfolio`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const portfolio = await res.json();
          set({ portfolio });
        }
        
        // Grab Summary
        const summaryRes = await fetch(`${API_BASE}/portfolio/summary`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (summaryRes.ok) {
          const portfolioSummary = await summaryRes.json();
          set({ portfolioSummary });
        }
      } catch (err) {
        console.error("Portfolio fetch error:", err);
      }
    },

    addPortfolioItem: async (symbol, shares, price) => {
      const { token } = get();
      if (!token) return;
      try {
        const res = await fetch(`${API_BASE}/portfolio/add`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ symbol, shares, average_cost: price })
        });
        if (res.ok) {
          await get().fetchPortfolio();
        }
      } catch (err) {
        console.error("Portfolio add error:", err);
      }
    },

    removePortfolioItem: async (symbol) => {
      const { token } = get();
      if (!token) return;
      try {
        const res = await fetch(`${API_BASE}/portfolio/remove/${symbol}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          await get().fetchPortfolio();
        }
      } catch (err) {
        console.error("Portfolio remove error:", err);
      }
    },

    fetchMarketStats: async () => {
      const { token } = get();
      if (!token) return;
      try {
        const res = await fetch(`${API_BASE}/market/dashboard`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const marketStats = await res.json();
          set({ marketStats });
        }
      } catch (err) {
        console.error("Market stats error:", err);
      }
    },

    fetchReportHistory: async (symbol) => {
      const { token } = get();
      if (!token) return;
      try {
        const url = symbol ? `${API_BASE}/reports?ticker=${symbol}` : `${API_BASE}/reports`;
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const reportHistory = await res.json();
          set({ reportHistory });
          
          // Set active report to latest if empty and history exists
          if (reportHistory.length > 0 && !get().activeReport) {
            set({ activeReport: reportHistory[0] });
          }
        }
      } catch (err) {
        console.error("Report history error:", err);
      }
    },

    fetchReportDetail: async (id) => {
      const { token } = get();
      if (!token) return;
      try {
        const res = await fetch(`${API_BASE}/reports/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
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
      
      set({ isAnalyzing: true, analysisProgress: 0, agentLogs: [], activeRunId: null });
      
      const res = await fetch(`${API_BASE}/agents/run/${symbol}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!res.ok) {
        const err = await res.json();
        set({ isAnalyzing: false });
        throw new Error(err.detail || "Failed to trigger analysis");
      }
      
      const runData = await res.json();
      const runId = runData.run_id;
      set({ activeRunId: runId, activeTicker: symbol.toUpperCase() });
      
      // Connect WebSocket for updates
      if (socket) {
        socket.close();
      }
      
      socket = new WebSocket(`${WS_BASE}/${runId}`);
      
      socket.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === "agent_progress") {
          const log: AgentLog = msg.data;
          get().appendLog(log);
        } else if (msg.type === "run_completed") {
          set({ isAnalyzing: false, analysisProgress: 100 });
          // Fetch the generated report details and history
          get().fetchReportDetail(msg.report_id);
          get().fetchReportHistory();
          get().fetchMarketStats();
          if (socket) {
            socket.close();
            socket = null;
          }
        } else if (msg.type === "run_failed") {
          set({ isAnalyzing: false });
          get().appendLog({
            timestamp: new Date().toISOString(),
            agent_name: "System",
            message: `Execution failed: ${msg.error}`,
            progress_pct: 100,
            status: "failed"
          });
          if (socket) {
            socket.close();
            socket = null;
          }
        }
      };

      socket.onerror = (err) => {
        console.error("WebSocket log stream error:", err);
        set({ isAnalyzing: false });
      };
      
      return runId;
    },

    appendLog: (log) => set((state) => ({
      agentLogs: [...state.agentLogs, log],
      analysisProgress: Math.max(state.analysisProgress, log.progress_pct)
    })),
    
    clearLogs: () => set({ agentLogs: [], analysisProgress: 0 })
  };
});
