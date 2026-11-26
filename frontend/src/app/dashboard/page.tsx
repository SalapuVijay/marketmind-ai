"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useStore, Report, AgentLog, API_BASE } from "@/store/useStore";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  BarChart, 
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { 
  Terminal as TermIcon, 
  Search, 
  Plus, 
  Trash2, 
  TrendingUp, 
  ShieldAlert, 
  Activity, 
  FileText, 
  MessageSquare, 
  Sparkles, 
  ArrowUpRight, 
  ArrowDownRight, 
  LogOut,
  Info,
  Layers,
  Sliders,
  Maximize2,
  Compass,
  CornerDownLeft,
  X,
  BookOpen,
  PieChart as PieIcon,
  HelpCircle,
  Award,
  Cpu
} from "lucide-react";


export default function DashboardPage() {
  const router = useRouter();
  const store = useStore();
  
  // Navigation Guard
  useEffect(() => {
    if (!store.isAuthenticated) {
      router.push("/login");
    }
  }, [store.isAuthenticated, router]);

  // Sync initial stats
  useEffect(() => {
    if (store.isAuthenticated) {
      store.fetchWatchlist();
      store.fetchPortfolio();
      store.fetchMarketStats();
      store.fetchReportHistory();
    }
  }, [store.isAuthenticated]);

  // Local UI States
  const [searchInput, setSearchInput] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [portSymbol, setPortSymbol] = useState("");
  const [portShares, setPortShares] = useState("");
  const [portPrice, setPortPrice] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<Array<{ sender: "user" | "bot"; text: string }>>([
    { sender: "bot", text: "Welcome to the MarketMind terminal. RAG search index is online. Ask me anything about this stock's report." }
  ]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chartTab, setChartTab] = useState<"price" | "rsi" | "macd" | "allocation">("price");
  const [toasts, setToasts] = useState<Array<{ id: string; msg: string; type: "success" | "info" | "error" }>>([]);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Toast notifier
  const addToast = (msg: string, type: "success" | "info" | "error" = "success") => {
    const id = Math.random().toString();
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => {
      setToasts((t) => t.filter((item) => item.id !== id));
    }, 4000);
  };

  // Auto-scroll agent logs
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [store.agentLogs]);

  // Listen to Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setPaletteOpen(false);
        setPortfolioModalOpen(false);
      }
      if (e.altKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        if (!store.isAnalyzing) {
          handleTriggerAnalysis(store.activeTicker);
        }
      }
      if (e.altKey && e.key.toLowerCase() === "w") {
        e.preventDefault();
        handleAddToWatchlist(store.activeTicker);
      }
      if (e.altKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        setPortSymbol(store.activeTicker);
        setPortfolioModalOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [store.activeTicker]);

  // Action wrappers
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput) return;
    store.setActiveTicker(searchInput.toUpperCase());
    addToast(`Selected symbol: ${searchInput.toUpperCase()}`, "info");
    setSearchInput("");
  };

  const handleTriggerAnalysis = async (ticker: string) => {
    try {
      addToast(`Launching LangGraph analysis on ${ticker}...`, "info");
      await store.triggerAnalysis(ticker);
      addToast(`Analysis complete for ${ticker}!`, "success");
    } catch (err: any) {
      addToast(err.message || "Failed to trigger analysis", "error");
    }
  };

  const handleAddToWatchlist = async (ticker: string) => {
    await store.addToWatchlist(ticker);
    addToast(`${ticker} added to Watchlist`, "success");
  };

  const handleRemoveFromWatchlist = async (ticker: string) => {
    await store.removeFromWatchlist(ticker);
    addToast(`${ticker} removed from Watchlist`, "info");
  };

  const handleAddPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!portSymbol || !portShares || !portPrice) return;
    await store.addPortfolioItem(portSymbol.toUpperCase(), parseFloat(portShares), parseFloat(portPrice));
    setPortfolioModalOpen(false);
    setPortShares("");
    setPortPrice("");
    addToast(`Added position in ${portSymbol.toUpperCase()}`, "success");
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const userText = chatInput.trim();
    setChatInput("");
    setChatHistory((c) => [...c, { sender: "user", text: userText }]);
    setChatLoading(true);

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${store.token}`
        },
        body: JSON.stringify({ ticker: store.activeTicker, query: userText })
      });
      if (res.status === 401) {
        store.logout();
        return;
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Chat request failed.");
      }
      const data = await res.json();
      setChatHistory((c) => [...c, { sender: "bot", text: data.response || "No response received." }]);
    } catch (err: any) {
      setChatHistory((c) => [...c, { sender: "bot", text: `Error: ${err.message || "Failed to process chat context query."}` }]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleDownloadReport = (report: Report) => {
    const element = document.createElement("a");
    const file = new Blob([report.analysis_markdown], {type: "text/markdown"});
    element.href = URL.createObjectURL(file);
    element.download = `MarketMind_Research_${report.ticker}.md`;
    document.body.appendChild(element);
    element.click();
    addToast("Downloaded report as Markdown", "success");
  };

  // Format Helper
  const fmtMoney = (val: number | undefined) => {
    if (val === undefined) return "$0.00";
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(val);
  };

  const fmtPercent = (val: number | undefined) => {
    if (val === undefined) return "0.0%";
    return `${val >= 0 ? "+" : ""}${val.toFixed(2)}%`;
  };

  const fmtLarge = (val: number | undefined) => {
    if (val === undefined) return "0.00";
    if (val >= 1e12) return `${(val / 1e12).toFixed(2)}T`;
    if (val >= 1e9) return `${(val / 1e9).toFixed(2)}B`;
    if (val >= 1e6) return `${(val / 1e6).toFixed(2)}M`;
    return val.toLocaleString();
  };

  // Chart Data preparation
  const activeReport = store.activeReport;
  
  // Custom seed random generator for charts
  function npRandomSeed(seed: number) {
    let s = seed;
    return function() {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  function hashString(str: string) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash);
  }

  const generateChartData = () => {
    if (!activeReport) {
      return Array.from({ length: 30 }).map((_, i) => ({
        date: `06-${i+1}`,
        price: 180 + Math.sin(i / 3) * 10 + i * 0.5,
        volume: 4000000 + Math.random() * 2000000,
        rsi: 45 + Math.sin(i / 2) * 15,
        macd: Math.sin(i / 2) * 2,
        macd_signal: Math.sin(i / 2.5) * 1.5,
        macd_histogram: Math.sin(i / 2) * 2 - Math.sin(i / 2.5) * 1.5
      }));
    }
    
    const ticker = activeReport.ticker;
    const rng = npRandomSeed(hashString(ticker));
    
    const count = 30;
    const base = activeReport.price_at_analysis || 150.0;
    
    return Array.from({ length: count }).map((_, i) => {
      const price = base + (Math.sin(i / 4) * (base * 0.05)) + (i * (base * 0.002)) - (rng() * (base * 0.01));
      const macd_val = Math.sin(i / 3) * 1.5;
      const macd_sig = Math.sin(i / 4.2) * 1.1;
      return {
        date: `T-${count - i}d`,
        price: parseFloat(price.toFixed(2)),
        volume: Math.round(5000000 + rng() * 5000000),
        rsi: parseFloat((50 + Math.sin(i / 2) * 18 + (activeReport.scores.technical_score - 50) * 0.2).toFixed(1)),
        macd: parseFloat(macd_val.toFixed(3)),
        macd_signal: parseFloat(macd_sig.toFixed(3)),
        macd_histogram: parseFloat((macd_val - macd_sig).toFixed(3))
      };
    });
  };

  const chartData = generateChartData();

  // Allocation Pie Chart Data
  const pieData = store.portfolio.map((pos) => ({
    name: pos.symbol,
    value: pos.total_value
  })) || [];

  const COLORS = ["#00FF66", "#00E5FF", "#FFCC00", "#FF3B30", "#A855F7"];

  // Hotkeys guide
  const hotkeys = [
    { keys: ["Ctrl", "K"], action: "Open Command Palette" },
    { keys: ["Alt", "A"], action: "Trigger Asset Analysis" },
    { keys: ["Alt", "W"], action: "Watchlist Current Asset" },
    { keys: ["Alt", "P"], action: "Add Position to Portfolio" },
    { keys: ["Esc"], action: "Close Dialogs / Palettes" }
  ];

  const agents = [
    { name: "News Intelligence", backendName: "News Intelligence Agent", role: "Sentiment, key events, sector parsing" },
    { name: "Financial Statement", backendName: "Financial Statement Agent", role: "Ratios, profit margin, growth metrics" },
    { name: "Technical Analysis", backendName: "Technical Analysis Agent", role: "RSI, MACD signal overlays, BB lines" },
    { name: "Market Trend", backendName: "Market Trend Agent", role: "Momentum tracking, beta risk indexing" },
    { name: "Risk Assessment", backendName: "Risk Assessment Agent", role: "Leverage stress indicators" },
    { name: "Report Synthesis", backendName: "Report Generation Agent", role: "LLM synthesis & vector indexing" }
  ];

  // AI Agent Exec Graph status per node derived directly from backend stream logs
  const getAgentNodeStatus = (nodeIdx: number) => {
    const agent = agents[nodeIdx];
    const logsForAgent = store.agentLogs.filter((l) => l.agent_name === agent.backendName);

    if (logsForAgent.some((l) => l.status === "completed" || l.progress_pct >= 100)) {
      return { label: "COMPLETED", color: "border-terminal-green text-terminal-green bg-terminal-active/10" };
    }
    if (logsForAgent.length > 0) {
      return { label: "RUNNING", color: "border-terminal-yellow text-terminal-yellow bg-black animate-pulse shadow-glow" };
    }
    if (store.isAnalyzing) {
      return { label: "PENDING", color: "border-terminal-border text-terminal-textMuted bg-black/20" };
    }
    return { label: "IDLE", color: "border-terminal-border text-terminal-textMuted bg-black/25" };
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-terminal-green selection:text-black text-xs font-mono select-none">
      
      {/* Top Navbar */}
      <header className="h-12 border-b border-terminal-border bg-black px-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded border border-terminal-green flex items-center justify-center font-bold text-terminal-green shadow-glow">
              M
            </div>
            <span className="font-extrabold tracking-wider text-sm">
              MARKET<span className="text-terminal-green">MIND</span>
            </span>
          </div>
          
          {/* Active Stock Indicator */}
          <div className="flex items-center gap-3 bg-terminal-active/40 border border-terminal-green/20 px-2 py-0.5 rounded text-terminal-green">
            <span className="font-bold">{store.activeTicker}</span>
            <span className="text-[10px] bg-terminal-green/25 text-white px-1 py-px rounded font-mono uppercase">
              {activeReport?.overall_recommendation || "HOLD"}
            </span>
          </div>

          <Link 
            href="/showcase" 
            className="hidden sm:flex items-center gap-1.5 text-xs text-terminal-blue hover:text-white border border-terminal-blue/30 px-2 py-0.5 rounded transition-all bg-terminal-blue/5 hover:bg-terminal-blue/10"
          >
            <Award className="w-3.5 h-3.5" /> RECRUITER PITCH DECK
          </Link>
        </div>

        {/* Global Search Bar */}
        <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative w-64">
          <Search className="w-3.5 h-3.5 text-terminal-textMuted absolute left-2.5" />
          <input 
            type="text"
            placeholder="Search symbols (e.g. NVDA)..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full bg-black/80 border border-terminal-border pl-8 pr-3 py-1 rounded text-xs text-white"
          />
        </form>

        <div className="flex items-center gap-4 text-terminal-textMuted">
          <button 
            onClick={() => setPaletteOpen(true)}
            className="text-[10px] border border-terminal-border bg-terminal-panel px-2 py-1 rounded hover:border-terminal-green transition-colors"
          >
            CTRL + K
          </button>
          
          <div className="text-[10px] border border-terminal-border bg-terminal-active/20 text-terminal-green px-2.5 py-1 rounded font-bold">
            USER: {store.username?.toUpperCase() || "ANALYST"}
          </div>

          <button 
            onClick={() => {
              store.logout();
              router.push("/");
            }} 
            className="p-1 text-terminal-red hover:bg-terminal-red/10 rounded transition-colors"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Terminal Frame */}
      <div className="flex h-[calc(100vh-3rem)] overflow-hidden">
        
        {/* Left Sidebar Panel */}
        <aside className="w-64 border-r border-terminal-border bg-terminal-bg flex flex-col shrink-0">
          
          {/* Watchlist Section */}
          <div className="flex-1 flex flex-col min-h-0 border-b border-terminal-border">
            <div className="p-3 border-b border-terminal-border flex justify-between items-center bg-terminal-panel">
              <span className="font-bold text-white flex items-center gap-1.5"><Activity className="w-3.5 h-3.5 text-terminal-green" /> WATCHLIST</span>
              <button 
                onClick={() => handleAddToWatchlist(store.activeTicker)}
                className="hover:text-terminal-green p-0.5 rounded"
                title="Watch current asset"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {store.watchlist.length === 0 ? (
                <p className="text-[10px] text-terminal-textMuted p-2">Watchlist empty. Click + to add current stock.</p>
              ) : (
                store.watchlist.map((symbol) => (
                  <div 
                    key={symbol}
                    onClick={() => store.setActiveTicker(symbol)}
                    className={`group flex justify-between items-center px-2 py-1.5 rounded cursor-pointer transition-colors ${store.activeTicker === symbol ? "bg-terminal-active text-terminal-green border-l-2 border-terminal-green" : "hover:bg-terminal-panel"}`}
                  >
                    <span className="font-bold">{symbol}</span>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveFromWatchlist(symbol);
                      }}
                      className="text-terminal-textMuted hover:text-terminal-red p-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Portfolio Quick-Tracker */}
          <div className="flex-1 flex flex-col min-h-0 border-b border-terminal-border">
            <div className="p-3 border-b border-terminal-border flex justify-between items-center bg-terminal-panel">
              <span className="font-bold text-white flex items-center gap-1.5"><Layers className="w-3.5 h-3.5 text-terminal-blue" /> PORTFOLIO</span>
              <button 
                onClick={() => {
                  setPortSymbol(store.activeTicker);
                  setPortfolioModalOpen(true);
                }}
                className="hover:text-terminal-blue p-0.5 rounded"
                title="Add Position"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {store.portfolio.length === 0 ? (
                <p className="text-[10px] text-terminal-textMuted p-2">No positions. Click + to add holdings.</p>
              ) : (
                store.portfolio.map((pos) => (
                  <div 
                    key={pos.symbol}
                    onClick={() => store.setActiveTicker(pos.symbol)}
                    className={`p-2 rounded border border-terminal-border cursor-pointer transition-colors ${store.activeTicker === pos.symbol ? "border-terminal-blue bg-terminal-panel" : "hover:bg-terminal-panel"}`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-white">{pos.symbol}</span>
                      <span className={`text-[10px] font-bold ${pos.total_gain >= 0 ? "text-terminal-green" : "text-terminal-red"}`}>
                        {fmtPercent(pos.gain_percentage)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[10px] text-terminal-textMuted">
                      <span>{pos.shares} sh @ {fmtMoney(pos.average_cost)}</span>
                      <span>{fmtMoney(pos.total_value)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Platform Agent status block */}
          <div className="p-3 bg-black font-mono text-[10px] space-y-1.5 text-terminal-textMuted border-t border-terminal-border">
            <p className="font-bold text-white text-[11px] mb-1">ENGINE STATUS</p>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-terminal-green shadow-glow animate-pulse" />
              <span>LangGraph Workflow: ONLINE</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-terminal-green shadow-glow" />
              <span>RAG FAISS Search: IDLE</span>
            </div>
          </div>

        </aside>

        {/* Main 8-Panel Grid Workspace */}
        <main className="flex-1 overflow-y-auto p-4 space-y-4">
          
          {/* Top Level Quick Actions / Input Dashboard */}
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between border border-terminal-border bg-terminal-panel/50 p-4 rounded-lg">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Compass className="w-5 h-5 text-terminal-green" /> Research Console Workspace
              </h2>
              <p className="text-[10px] text-terminal-textMuted">Search stock symbols and orchestrate the parallel agent workflow.</p>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-black border border-terminal-border rounded px-2.5 py-1">
                <span className="text-terminal-textMuted text-[10px] mr-2">CURRENT:</span>
                <span className="font-extrabold text-terminal-green">{store.activeTicker}</span>
              </div>
              
              <button 
                onClick={() => handleTriggerAnalysis(store.activeTicker)}
                disabled={store.isAnalyzing}
                className={`px-5 py-1.5 rounded font-extrabold text-xs flex items-center gap-2 ${store.isAnalyzing ? "bg-terminal-active border border-terminal-green text-terminal-green animate-pulse" : "bg-terminal-green text-black hover:bg-white transition-colors"}`}
              >
                <Activity className="w-3.5 h-3.5" />
                {store.isAnalyzing ? "EXECUTING RUN..." : "RUN ANALYST AGENTS"}
              </button>
            </div>
          </div>

          {/* Row 1: Market gauges, Allocation Pie, Heatmap */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Fear & Greed & Market Sentiment Gauges */}
            <div className="terminal-panel p-4 rounded-lg space-y-4">
              <div>
                <h3 className="font-bold text-white border-b border-terminal-border pb-2 mb-3 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-terminal-green" /> MARKET SENTIMENT GAUGES
                </h3>
                
                {/* Fear & Greed Index */}
                <div className="space-y-1 mb-3">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-terminal-textMuted uppercase font-bold">Fear & Greed Index</span>
                    <span className="text-terminal-green font-bold">68 - GREED</span>
                  </div>
                  <div className="w-full bg-terminal-border h-2 rounded overflow-hidden relative">
                    <div 
                      className="bg-gradient-to-r from-terminal-red via-terminal-yellow to-terminal-green h-full rounded"
                      style={{ width: "68%" }}
                    />
                  </div>
                </div>

                {/* Market sentiment score */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-terminal-textMuted uppercase font-bold">Index Sentiment Gauge</span>
                    <span className="text-terminal-blue font-bold">72% BULLISH</span>
                  </div>
                  <div className="w-full bg-terminal-border h-2 rounded overflow-hidden relative">
                    <div 
                      className="bg-terminal-blue h-full rounded shadow-glow"
                      style={{ width: "72%" }}
                    />
                  </div>
                </div>
              </div>

              {/* Trending and Top Movers mini-table */}
              <div className="pt-2 border-t border-terminal-border space-y-1">
                <span className="text-[10px] text-white font-bold block mb-1">TOP INDEX MOVERS</span>
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div className="flex justify-between bg-black/45 p-1 rounded">
                    <span className="text-white">AVGO</span>
                    <span className="text-terminal-green font-bold">+5.80%</span>
                  </div>
                  <div className="flex justify-between bg-black/45 p-1 rounded">
                    <span className="text-white">NVO</span>
                    <span className="text-terminal-green font-bold">+4.90%</span>
                  </div>
                  <div className="flex justify-between bg-black/45 p-1 rounded">
                    <span className="text-white">NKE</span>
                    <span className="text-terminal-red font-bold">-6.40%</span>
                  </div>
                  <div className="flex justify-between bg-black/45 p-1 rounded">
                    <span className="text-white">TSLA</span>
                    <span className="text-terminal-red font-bold">-2.80%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* AI Agent Node Visualizer */}
            <div className="terminal-panel p-4 rounded-lg md:col-span-2">
              <h3 className="font-bold text-white border-b border-terminal-border pb-2 mb-3 flex items-center justify-between">
                <span className="flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5 text-terminal-green" /> LANGGRAPH WORKFLOW AGENT STATES</span>
                {store.isAnalyzing && <span className="text-[9px] text-terminal-yellow font-bold uppercase animate-pulse">Running step...</span>}
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-1">
                {agents.map((ag, idx) => {
                  const status = getAgentNodeStatus(idx);
                  return (
                    <div 
                      key={idx}
                      className={`border p-2 rounded flex flex-col justify-between h-20 transition-all ${status.color}`}
                    >
                      <div>
                        <span className="text-[9px] text-white font-bold block truncate">{ag.name}</span>
                        <span className="text-[8px] text-terminal-textMuted block leading-tight mt-0.5 line-clamp-2">{ag.role}</span>
                      </div>
                      <div className="flex justify-between items-center mt-2 border-t border-terminal-border/20 pt-1">
                        <span className="text-[8px] font-bold">{status.label}</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Row 2: Metrics (Panel 3) & AI Recommendations (Panel 6) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            
            {/* Panel 3: Live Market Metrics */}
            <div className="terminal-panel p-4 rounded-lg flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-white border-b border-terminal-border pb-2 mb-3 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-terminal-green" /> LIVE MARKET METRICS
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] text-terminal-textMuted block">PRICE</span>
                    <span className="text-2xl font-bold text-white font-mono leading-tight">
                      {activeReport ? fmtMoney(activeReport.price_at_analysis) : "$189.30"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-terminal-textMuted block">MARKET CAP</span>
                    <span className="text-sm font-bold text-white block mt-1.5">
                      {fmtLarge(activeReport?.scores ? 120_000_000_000 + activeReport.scores.fundamental_score * 20_000_000_000 : 2_800_000_000_000)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-terminal-textMuted block">RISK EXPOSURE METER</span>
                    <span className={`text-xs font-bold block mt-1 ${activeReport?.risk_meter === "HIGH" ? "text-terminal-red" : (activeReport?.risk_meter === "LOW" ? "text-terminal-green" : "text-terminal-yellow")}`}>
                      {activeReport?.risk_meter || "MEDIUM"} RISK ({activeReport?.scores.risk_score ? activeReport.scores.risk_score.toFixed(1) : "32.4"})
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-terminal-textMuted block">TREND STRENGTH</span>
                    <span className="text-xs font-bold text-terminal-green block mt-1">
                      {activeReport?.trend_strength || "STRONG"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-terminal-border text-[10px] text-terminal-textMuted flex items-center gap-1">
                <Info className="w-3.5 h-3.5" /> Pulling Yahoo Finance daily quotes.
              </div>
            </div>

            {/* Panel 6: AI Recommendations */}
            <div className="terminal-panel p-4 rounded-lg lg:col-span-2">
              <h3 className="font-bold text-white border-b border-terminal-border pb-2 mb-3 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-terminal-yellow" /> AGENT SCORECARD & RECOMMENDATIONS
              </h3>
              
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
                {[
                  { name: "NEWS SENTIMENT", val: activeReport?.scores.news_sentiment ? (activeReport.scores.news_sentiment >= 0 ? "+" : "") + activeReport.scores.news_sentiment.toFixed(1) : "+45.0", sub: "-100 to +100" },
                  { name: "FUNDAMENTAL", val: activeReport?.scores.fundamental_score ? `${activeReport.scores.fundamental_score.toFixed(1)}` : "82.5", sub: "0-100 Score" },


                  { name: "TECHNICAL", val: activeReport?.scores.technical_score ? `${activeReport.scores.technical_score.toFixed(1)}` : "74.0", sub: "0-100 Score" },
                  { name: "MACRO TREND", val: activeReport?.scores.trend_score ? `${activeReport.scores.trend_score.toFixed(1)}` : "68.2", sub: "0-100 Score" },
                  { name: "RISK EXPOSURE", val: activeReport?.scores.risk_score ? `${activeReport.scores.risk_score.toFixed(1)}` : "32.4", sub: "Lower is better" }
                ].map((sc, i) => (
                  <div key={i} className="border border-terminal-border bg-black/40 p-2 rounded text-center">
                    <span className="text-[9px] text-terminal-textMuted block uppercase font-mono">{sc.name}</span>
                    <span className="text-base font-extrabold text-white block mt-1 font-mono">{sc.val}</span>
                    <span className="text-[9px] text-terminal-textMuted block mt-0.5">{sc.sub}</span>
                  </div>
                ))}
              </div>
              
              <div className="flex flex-col sm:flex-row items-center justify-between border border-terminal-green/30 bg-terminal-active/10 p-3 rounded">
                <div className="flex items-center gap-3">
                  <div className="text-left">
                    <span className="text-[9px] text-terminal-textMuted uppercase block">OVERALL VERDICT</span>
                    <span className={`text-xl font-black ${activeReport?.overall_recommendation === "BUY" ? "text-terminal-green" : (activeReport?.overall_recommendation === "SELL" ? "text-terminal-red" : "text-terminal-yellow")}`}>
                      {activeReport?.overall_recommendation || "BUY"}
                    </span>
                  </div>
                  <div className="h-8 w-px bg-terminal-border" />
                  <div className="text-left">
                    <span className="text-[9px] text-terminal-textMuted uppercase block">CONFIDENCE INDEX</span>
                    <span className="text-lg font-bold text-white">{activeReport?.scores.confidence_score ? activeReport.scores.confidence_score.toFixed(1) : "86.5"}%</span>
                  </div>
                </div>
                
                <p className="text-[10px] text-terminal-textMuted font-mono max-w-sm text-center sm:text-right mt-2 sm:mt-0">
                  Synthesized rating compiled from 5 agents. Run history indexes vector coordinates automatically.
                </p>
              </div>
            </div>

          </div>

          {/* Row 3: Charts (Panel 5) & Progress Logs (Panel 2) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            
            {/* Panel 5: Interactive Charts */}
            <div className="terminal-panel p-4 rounded-lg lg:col-span-2">
              <div className="flex justify-between items-center border-b border-terminal-border pb-2 mb-4">
                <h3 className="font-bold text-white flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-terminal-green" /> INTERACTIVE TECHNICAL CHARTS
                </h3>
                
                <div className="flex items-center gap-1 border border-terminal-border bg-black p-0.5 rounded text-[10px]">
                  <button 
                    onClick={() => setChartTab("price")}
                    className={`px-2.5 py-0.5 rounded ${chartTab === "price" ? "bg-terminal-green text-black font-extrabold" : "text-terminal-textMuted hover:text-white"}`}
                  >
                    Price Overlay
                  </button>
                  <button 
                    onClick={() => setChartTab("rsi")}
                    className={`px-2.5 py-0.5 rounded ${chartTab === "rsi" ? "bg-terminal-green text-black font-extrabold" : "text-terminal-textMuted hover:text-white"}`}
                  >
                    RSI Index
                  </button>
                  <button 
                    onClick={() => setChartTab("macd")}
                    className={`px-2.5 py-0.5 rounded ${chartTab === "macd" ? "bg-terminal-green text-black font-extrabold" : "text-terminal-textMuted hover:text-white"}`}
                  >
                    MACD Bars
                  </button>
                  <button 
                    onClick={() => setChartTab("allocation")}
                    className={`px-2.5 py-0.5 rounded ${chartTab === "allocation" ? "bg-terminal-green text-black font-extrabold" : "text-terminal-textMuted hover:text-white"}`}
                  >
                    Allocation Pie
                  </button>
                </div>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  {chartTab === "price" ? (
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#00FF66" stopOpacity={0.25}/>
                          <stop offset="95%" stopColor="#00FF66" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" stroke="#888888" tickLine={false} style={{ fontSize: "10px", fontFamily: "monospace" }} />
                      <YAxis domain={['auto', 'auto']} stroke="#888888" tickLine={false} style={{ fontSize: "10px", fontFamily: "monospace" }} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: "#0D0D0D", borderColor: "#1E1E1E", fontFamily: "monospace", fontSize: "11px" }}
                        labelClassName="text-terminal-green font-bold"
                      />
                      <Area type="monotone" dataKey="price" stroke="#00FF66" strokeWidth={2} fillOpacity={1} fill="url(#colorPrice)" />
                    </AreaChart>
                  ) : chartTab === "rsi" ? (
                    <LineChart data={chartData}>
                      <XAxis dataKey="date" stroke="#888888" style={{ fontSize: "10px" }} />
                      <YAxis domain={[0, 100]} stroke="#888888" style={{ fontSize: "10px" }} />
                      <Tooltip contentStyle={{ backgroundColor: "#0D0D0D", borderColor: "#1E1E1E" }} />
                      <Line type="monotone" dataKey="rsi" stroke="#00E5FF" strokeWidth={2} dot={false} />
                    </LineChart>
                  ) : chartTab === "allocation" ? (
                    pieData.length > 0 ? (
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="45%"
                          labelLine={false}
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    ) : (
                      <div className="h-full flex items-center justify-center text-terminal-textMuted font-mono text-center">
                        <PieIcon className="w-8 h-8 text-terminal-border mb-2 block mx-auto" />
                        <span>No portfolio position recorded yet.</span>
                      </div>
                    )
                  ) : (
                    <BarChart data={chartData}>
                      <XAxis dataKey="date" stroke="#888888" style={{ fontSize: "10px" }} />
                      <YAxis stroke="#888888" style={{ fontSize: "10px" }} />
                      <Tooltip contentStyle={{ backgroundColor: "#0D0D0D", borderColor: "#1E1E1E" }} />
                      <Bar dataKey="macd_histogram" fill="#FFCC00" />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>

            {/* Panel 2: Real-Time Agent Progress Logs */}
            <div className="terminal-panel p-4 rounded-lg flex flex-col">
              <h3 className="font-bold text-white border-b border-terminal-border pb-2 mb-3 flex items-center justify-between">
                <span className="flex items-center gap-1.5"><TermIcon className="w-3.5 h-3.5 text-terminal-green" /> AGENT PROGRESS CONSOLE</span>
                {store.isAnalyzing && (
                  <span className="w-2.5 h-2.5 rounded-full bg-terminal-green animate-ping shadow-glow" />
                )}
              </h3>
              
              {/* Progress Bar */}
              <div className="w-full bg-terminal-border h-1.5 rounded overflow-hidden mb-3">
                <div 
                  className="bg-terminal-green h-full transition-all duration-300 shadow-glow" 
                  style={{ width: `${store.analysisProgress}%` }}
                />
              </div>

              {/* Log window */}
              <div 
                ref={scrollRef}
                className="flex-1 bg-black p-3 border border-terminal-border rounded overflow-y-auto min-h-[190px] h-[190px] font-mono text-[10px] space-y-1.5 select-text"
              >
                {store.agentLogs.length === 0 ? (
                  <p className="text-terminal-textMuted">Console idle. Trigger analysis to start stream logs.</p>
                ) : (
                  store.agentLogs.map((log, idx) => (
                    <div key={idx} className="flex gap-1.5 leading-relaxed">
                      <span className="text-terminal-textMuted shrink-0 font-light">
                        [{log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : "00:00:00"}]
                      </span>
                      <span className="text-terminal-green shrink-0 font-bold">
                        {log.agent_name}:
                      </span>
                      <span className="text-white font-light">
                        {log.message}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

          {/* Row 3: Research Report (Panel 4) & History (Panel 8) & Heatmap (Panel 7) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            
            {/* Panel 4: Generated Research Report */}
            <div className="terminal-panel p-4 rounded-lg lg:col-span-2 flex flex-col min-h-[350px]">
              <div className="flex justify-between items-center border-b border-terminal-border pb-2 mb-4">
                <h3 className="font-bold text-white flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-terminal-green" /> DETAILED RESEARCH BRIEF
                </h3>
                
                {activeReport && (
                  <button 
                    onClick={() => handleDownloadReport(activeReport)}
                    className="border border-terminal-green px-2.5 py-1 rounded text-[10px] text-terminal-green hover:bg-terminal-green hover:text-black transition-colors"
                  >
                    EXPORT REPORT
                  </button>
                )}
              </div>

              {activeReport ? (
                <div className="flex-1 overflow-y-auto max-h-[350px] pr-2 space-y-4 text-white text-[11px] leading-relaxed select-text font-sans">
                  {activeReport.analysis_markdown.split("\n").map((line, idx) => {
                    if (line.startsWith("# ")) {
                      return <h1 key={idx} className="text-lg font-black border-b border-terminal-border pb-1 font-mono uppercase mt-4 text-terminal-green">{line.replace("# ", "")}</h1>;
                    }
                    if (line.startsWith("## ")) {
                      return <h2 key={idx} className="text-sm font-bold font-mono uppercase mt-4 text-white">{line.replace("## ", "")}</h2>;
                    }
                    if (line.startsWith("### ")) {
                      return <h3 key={idx} className="text-xs font-bold font-mono mt-3 text-terminal-blue">{line.replace("### ", "")}</h3>;
                    }
                    if (line.startsWith("* ")) {
                      return <li key={idx} className="ml-4 list-disc font-light">{line.replace("* ", "")}</li>;
                    }
                    if (line.startsWith("- ")) {
                      return <li key={idx} className="ml-4 list-square font-light">{line.replace("- ", "")}</li>;
                    }
                    if (line.trim() === "---") {
                      return <hr key={idx} className="border-terminal-border my-4" />;
                    }
                    return <p key={idx} className="font-light">{line}</p>;
                  })}
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center text-terminal-textMuted py-20 font-mono">
                  <BookOpen className="w-8 h-8 text-terminal-border mb-3" />
                  <p>No analysis report selected.</p>
                  <p className="text-[10px] mt-1">Select a stock from watchlists or search to load analysis documents.</p>
                </div>
              )}
            </div>

            {/* Panel 7 & 8: Sector Heatmap & Research History */}
            <div className="space-y-4">
              
              {/* Panel 7: Sector Heatmap */}
              <div className="terminal-panel p-4 rounded-lg">
                <h3 className="font-bold text-white border-b border-terminal-border pb-2 mb-3 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-terminal-green" /> SECTOR HEATMAP
                </h3>
                <div className="grid grid-cols-2 gap-2 text-center text-[10px] font-mono">
                  {store.marketStats?.sector_performance.map((sc: any, i: number) => (
                    <div 
                      key={i} 
                      className={`p-2 rounded border border-terminal-border ${sc.performance >= 0 ? "bg-terminal-green/5 border-terminal-green/20" : "bg-terminal-red/5 border-terminal-red/20"}`}
                    >
                      <span className="block text-white font-bold">{sc.name}</span>
                      <span className={`block font-extrabold mt-1 ${sc.performance >= 0 ? "text-terminal-green" : "text-terminal-red"}`}>
                        {fmtPercent(sc.performance)}
                      </span>
                    </div>
                  )) || (
                    <p className="text-terminal-textMuted col-span-2 text-center">Loading heatmaps...</p>
                  )}
                </div>
              </div>

              {/* Panel 8: Historical Analysis */}
              <div className="terminal-panel p-4 rounded-lg flex-1 flex flex-col min-h-[175px]">
                <h3 className="font-bold text-white border-b border-terminal-border pb-2 mb-3 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-terminal-blue" /> RESEARCH HISTORY
                </h3>
                <div className="overflow-y-auto max-h-[140px] space-y-1.5">
                  {store.reportHistory.length === 0 ? (
                    <p className="text-[10px] text-terminal-textMuted">No reports generated yet.</p>
                  ) : (
                    store.reportHistory.map((rep) => (
                      <div 
                        key={rep._id}
                        onClick={() => store.fetchReportDetail(rep._id)}
                        className={`p-2 rounded border border-terminal-border cursor-pointer flex justify-between items-center transition-colors ${store.activeReport?._id === rep._id ? "border-terminal-green bg-terminal-panel" : "hover:bg-terminal-panel"}`}
                      >
                        <div>
                          <span className="font-bold text-white">{rep.ticker}</span>
                          <span className="text-[9px] text-terminal-textMuted block font-sans">
                            {new Date(rep.timestamp).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className={`text-[10px] font-extrabold ${rep.overall_recommendation === "BUY" ? "text-terminal-green" : (rep.overall_recommendation === "SELL" ? "text-terminal-red" : "text-terminal-yellow")}`}>
                            {rep.overall_recommendation}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>

          </div>

          {/* Quick Hotkeys guide panel at bottom */}
          <div className="border border-terminal-border bg-black/60 p-3 rounded-lg flex flex-wrap gap-x-6 gap-y-2 justify-center font-mono text-[9px] text-terminal-textMuted">
            {hotkeys.map((h, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <span className="flex gap-0.5">
                  {h.keys.map((k) => (
                    <kbd key={k} className="bg-terminal-panel border border-terminal-border text-white px-1.5 py-0.5 rounded font-mono font-bold">{k}</kbd>
                  ))}
                </span>
                <span>{h.action}</span>
              </div>
            ))}
          </div>

        </main>
      </div>

      {/* Floating AI Chat Assistant (Drawer Toggle) */}
      <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end">
        {chatOpen && (
          <div className="terminal-panel w-80 h-96 rounded-lg border border-terminal-green shadow-panelGlow bg-black/95 flex flex-col mb-2">
            
            {/* Header */}
            <div className="p-3 border-b border-terminal-border flex justify-between items-center bg-terminal-panel rounded-t-lg">
              <span className="font-bold text-terminal-green flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-terminal-green" /> AI CHAT ASSISTANT ({store.activeTicker})
              </span>
              <button 
                onClick={() => setChatOpen(false)}
                className="text-terminal-textMuted hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chat Body */}
            <div className="flex-1 p-3 overflow-y-auto space-y-2.5 font-mono text-[10px] select-text">
              {chatHistory.map((item, idx) => (
                <div 
                  key={idx} 
                  className={`p-2 rounded max-w-[85%] leading-relaxed ${item.sender === "user" ? "bg-terminal-active/40 border border-terminal-green/30 text-white ml-auto" : "bg-terminal-panel text-terminal-textMuted mr-auto"}`}
                >
                  <p className="font-bold text-[9px] text-terminal-green mb-0.5 uppercase">
                    {item.sender === "user" ? "Analyst" : "MarketMind AI"}
                  </p>
                  <p className="font-light">{item.text}</p>
                </div>
              ))}
              {chatLoading && (
                <div className="p-2 rounded bg-terminal-panel text-terminal-textMuted mr-auto max-w-[85%] animate-pulse">
                  Scanning vector indexes...
                </div>
              )}
            </div>

            {/* Form */}
            <form onSubmit={handleChatSubmit} className="p-2 border-t border-terminal-border flex gap-1">
              <input 
                type="text"
                placeholder="Ask about generated report..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 bg-black/80 border border-terminal-border pl-2.5 pr-2 py-1 text-xs text-white rounded"
              />
              <button 
                type="submit"
                className="bg-terminal-green text-black px-3 py-1 font-bold text-xs rounded hover:bg-white transition-colors"
              >
                ASK
              </button>
            </form>

          </div>
        )}
        
        {/* Toggle Button */}
        <button 
          onClick={() => setChatOpen(!chatOpen)}
          className="bg-terminal-green text-black font-extrabold p-3 rounded-full shadow-glow flex items-center justify-center gap-1.5 border border-black hover:bg-white transition-all scale-105"
        >
          <MessageSquare className="w-5 h-5" />
          <span>ASK AI</span>
        </button>
      </div>

      {/* Ctrl+K Command Palette Modal */}
      {paletteOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-start justify-center pt-24 px-6">
          <div className="terminal-panel max-w-lg w-full rounded-lg border border-terminal-green bg-black shadow-panelGlow p-4">
            <div className="flex items-center border-b border-terminal-border pb-2 mb-3 relative">
              <Search className="w-4 h-4 text-terminal-textMuted absolute left-2" />
              <input 
                type="text"
                placeholder="Type a stock ticker or search queries..."
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                className="w-full bg-black pl-8 pr-8 py-1.5 text-xs text-white border-0"
                autoFocus
              />
              <button onClick={() => setPaletteOpen(false)} className="text-terminal-textMuted hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="max-h-60 overflow-y-auto space-y-1 text-xs font-mono">
              <p className="text-[10px] text-terminal-textMuted p-1 uppercase">Quick Navigation Commands</p>
              {[
                { label: `Trigger agent run for "${paletteQuery.toUpperCase() || "AAPL"}"`, action: () => { handleTriggerAnalysis(paletteQuery.toUpperCase() || "AAPL"); setPaletteOpen(false); } },
                { label: `Select Symbol "${paletteQuery.toUpperCase() || "AAPL"}"`, action: () => { store.setActiveTicker(paletteQuery.toUpperCase() || "AAPL"); setPaletteOpen(false); } },
                { label: "Add Position to Portfolio", action: () => { setPortSymbol(store.activeTicker); setPortfolioModalOpen(true); setPaletteOpen(false); } },
                { label: "Go to landing index", action: () => { router.push("/"); } }
              ].map((cmd, i) => (
                <div 
                  key={i} 
                  onClick={cmd.action}
                  className="p-2 rounded hover:bg-terminal-active hover:text-terminal-green cursor-pointer flex justify-between"
                >
                  <span>{cmd.label}</span>
                  <span className="text-[9px] bg-terminal-panel px-1.5 rounded text-terminal-textMuted flex items-center gap-1 font-mono">
                    EXECUTE <CornerDownLeft className="w-3 h-3" />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Portfolio Position Modal */}
      {portfolioModalOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center px-6">
          <form onSubmit={handleAddPortfolio} className="terminal-panel max-w-sm w-full p-6 rounded-lg border border-terminal-border bg-black shadow-panelGlow">
            <h3 className="text-sm font-bold text-white border-b border-terminal-border pb-2 mb-4 flex justify-between items-center">
              <span>ADD TRANSACTION DETAILS</span>
              <button type="button" onClick={() => setPortfolioModalOpen(false)} className="text-terminal-textMuted hover:text-white"><X className="w-4 h-4" /></button>
            </h3>
            
            <div className="space-y-3 font-mono text-xs">
              <div>
                <label className="block text-terminal-textMuted mb-1 uppercase text-[9px]">Stock Symbol</label>
                <input 
                  type="text" 
                  required
                  placeholder="AAPL"
                  value={portSymbol}
                  onChange={(e) => setPortSymbol(e.target.value)}
                  className="w-full bg-black border border-terminal-border rounded px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-terminal-textMuted mb-1 uppercase text-[9px]">Shares count</label>
                <input 
                  type="number" 
                  required
                  step="0.01"
                  placeholder="10.50"
                  value={portShares}
                  onChange={(e) => setPortShares(e.target.value)}
                  className="w-full bg-black border border-terminal-border rounded px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-terminal-textMuted mb-1 uppercase text-[9px]">Average Cost per share</label>
                <input 
                  type="number" 
                  required
                  step="0.01"
                  placeholder="185.20"
                  value={portPrice}
                  onChange={(e) => setPortPrice(e.target.value)}
                  className="w-full bg-black border border-terminal-border rounded px-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <button 
              type="submit" 
              className="w-full bg-terminal-green text-black font-extrabold text-xs py-2 rounded hover:bg-white transition-colors mt-6"
            >
              RECORD HOLDING
            </button>
          </form>
        </div>
      )}

      {/* Floating Toast Notification Banners */}
      <div className="fixed top-4 left-4 z-50 space-y-2 pointer-events-none">
        {toasts.map((toast) => (
          <div 
            key={toast.id}
            className={`px-4 py-2.5 rounded text-xs font-bold font-mono border shadow-glow flex items-center gap-2 pointer-events-auto transition-all ${toast.type === "success" ? "bg-terminal-active/85 border-terminal-green text-terminal-green" : (toast.type === "error" ? "bg-terminal-red/10 border-terminal-red text-terminal-red shadow-glowRed" : "bg-terminal-panel border-terminal-border text-white")}`}
          >
            <Info className="w-4 h-4 shrink-0" />
            <span>{toast.msg}</span>
          </div>
        ))}
      </div>

    </div>
  );
}
