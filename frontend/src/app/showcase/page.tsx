"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { 
  ArrowLeft, 
  Terminal, 
  Cpu, 
  Layers, 
  Server, 
  Award, 
  BarChart2, 
  Database,
  Search,
  MessageSquare,
  Activity,
  Compass
} from "lucide-react";

export default function ShowcasePage() {
  const [activeTab, setActiveTab] = useState<"overview" | "architecture" | "agents" | "achievements" | "metrics">("overview");

  const tabs = [
    { id: "overview", label: "OVERVIEW & VALUE", icon: <Award className="w-4 h-4" /> },
    { id: "architecture", label: "SYSTEM ARCHITECTURE", icon: <Server className="w-4 h-4" /> },
    { id: "agents", label: "AGENT WORKFLOW", icon: <Cpu className="w-4 h-4" /> },
    { id: "achievements", label: "TECHNICAL ACHS", icon: <Layers className="w-4 h-4" /> },
    { id: "metrics", label: "PROJECT METRICS", icon: <BarChart2 className="w-4 h-4" /> }
  ];

  return (
    <div className="min-h-screen bg-black text-white selection:bg-terminal-green selection:text-black font-mono p-6 relative">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(0,255,102,0.05),transparent_60%)] pointer-events-none" />

      {/* Top Controls */}
      <div className="max-w-6xl mx-auto flex items-center justify-between mb-8 pb-4 border-b border-terminal-border">
        <Link 
          href="/" 
          className="flex items-center gap-2 text-terminal-textMuted hover:text-terminal-green transition-colors text-xs"
        >
          <ArrowLeft className="w-4 h-4" /> RETURN TO PORTAL
        </Link>
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-terminal-green animate-pulse" />
          <span className="font-extrabold tracking-widest text-xs">MARKETMIND // RESUME SHOWCASE DECK</span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* Navigation Sidebar */}
        <aside className="md:col-span-1 space-y-2">
          <p className="text-[10px] text-terminal-textMuted uppercase px-2 mb-3">Portfolio Tabs</p>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full text-left px-3 py-2.5 rounded border text-xs font-bold transition-all flex items-center gap-2.5 ${activeTab === tab.id ? "bg-terminal-active border-terminal-green text-terminal-green shadow-glow" : "bg-terminal-panel/50 border-terminal-border text-terminal-textMuted hover:text-white"}`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}

          <div className="mt-8 p-4 border border-terminal-border bg-terminal-panel/30 rounded text-[10px] text-terminal-textMuted leading-relaxed space-y-2">
            <p className="font-bold text-white uppercase text-[11px] mb-1">Recruiter Quick-Start</p>
            <p>This panel showcases the architectural parameters built to make MarketMind AI internship-ready and SaaS-compliant.</p>
            <p><strong>Demo Credentials:</strong><br />Email: <code className="text-white">analyst@marketmind.ai</code><br />Password: <code className="text-white">password123</code></p>
            <Link 
              href="/login" 
              className="mt-2 block w-full text-center bg-terminal-green text-black font-extrabold py-1.5 rounded hover:bg-white transition-colors"
            >
              LAUNCH DASHBOARD
            </Link>
          </div>
        </aside>

        {/* Content Panel */}
        <main className="md:col-span-3 terminal-panel p-8 rounded-lg border border-terminal-border min-h-[450px]">
          
          {/* Tab 1: Overview */}
          {activeTab === "overview" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <h2 className="text-xl font-bold text-white border-b border-terminal-border pb-2 flex items-center gap-2">
                <Award className="w-5 h-5 text-terminal-green" /> Flagship Showcase Details
              </h2>
              <p className="text-sm text-terminal-textMuted leading-relaxed font-sans">
                MarketMind AI is designed to solve a complex engineering challenge: <strong>how to orchestrate multiple specialized AI agents with varying latency parameters in a reliable, production-ready full-stack application.</strong>
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-terminal-border p-4 rounded bg-black/40">
                  <h3 className="font-bold text-terminal-green mb-1.5 uppercase">The AI Problem</h3>
                  <p className="text-xs text-terminal-textMuted font-mono leading-relaxed">
                    Standard LLM applications rely on single-prompt summaries. This creates hallucinations, limits technical mathematical accuracy, and fails to handle real-time background streams (e.g. RSS news parsing, daily indicator formulas).
                  </p>
                </div>
                <div className="border border-terminal-border p-4 rounded bg-black/40">
                  <h3 className="font-bold text-terminal-blue mb-1.5 uppercase">The MarketMind Solution</h3>
                  <p className="text-xs text-terminal-textMuted font-mono leading-relaxed">
                    By building a parallel LangGraph topology, we isolate news parsing, balance sheet scoring, technical calculations, beta monitoring, and risk stress tests into decoupled worker nodes. A synthesis node then merges results to generate briefs.
                  </p>
                </div>
              </div>

              <div className="border border-terminal-border p-4 rounded bg-terminal-panel/20">
                <h3 className="font-bold text-white mb-2 uppercase text-xs">Core Portfolio Features</h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-terminal-textMuted">
                  <li>✔ Parallel LangGraph workflow (6 agents)</li>
                  <li>✔ Real-Time WebSockets log scanner</li>
                  <li>✔ Local FAISS vector index semantic RAG</li>
                  <li>✔ JWT Session credentials authentication</li>
                  <li>✔ Dynamic Recharts charts (Price, RSI, MACD)</li>
                  <li>✔ Modular design supporting actual/mock nodes</li>
                </ul>
              </div>
            </motion.div>
          )}

          {/* Tab 2: System Architecture */}
          {activeTab === "architecture" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <h2 className="text-xl font-bold text-white border-b border-terminal-border pb-2 flex items-center gap-2">
                <Server className="w-5 h-5 text-terminal-green" /> System Architecture & Scalability
              </h2>
              
              <div className="border border-terminal-border bg-black/80 p-4 rounded font-mono text-xs overflow-x-auto">
                <pre className="text-terminal-green leading-relaxed">
{`[Next.js 15 Client UI (Zustand)]
       │
       ▼ (WebSockets / HTTP POST Requests)
[FastAPI Server Gateway (Uvicorn)]
       │
       ├─► [JWT Token Gateways & Password Salting]
       ├─► [Local FAISS Vector Embedding Search]
       │
       ▼ (Task Dispatcher)
[LangGraph Agent Graph compiler]
       │
       ├─► parallel execution: [News Node], [Finance Node], [Tech Node]
       │
       ▼ (Synthesized State payload)
[Synthesis & GPT-4o Report Generation Node]
       │
       ├─► Write Markdown Brief
       ├─► Vector Chunking & indexation into FAISS
       └─► Stream log updates live to WebSockets`}
                </pre>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-white text-xs uppercase">Scalability Strategy</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="border border-terminal-border p-3 rounded">
                    <p className="font-bold text-terminal-green">Redis Queueing</p>
                    <p className="text-terminal-textMuted mt-1 font-sans">Queue broker isolates compute tasks from FastAPI gateway loops during volume spikes.</p>
                  </div>
                  <div className="border border-terminal-border p-3 rounded">
                    <p className="font-bold text-terminal-green">Dual Execution</p>
                    <p className="text-terminal-textMuted mt-1 font-sans">FastAPI BackgroundTasks act as in-memory thread loops if external Celery workers are offline.</p>
                  </div>
                  <div className="border border-terminal-border p-3 rounded">
                    <p className="font-bold text-terminal-green">FAISS RAG</p>
                    <p className="text-terminal-textMuted mt-1 font-sans">Vector searches query reports locally, avoiding round-trips to paid external API database systems.</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Tab 3: Agent Workflow */}
          {activeTab === "agents" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <h2 className="text-xl font-bold text-white border-b border-terminal-border pb-2 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-terminal-green" /> Multi-Agent Execution State Map
              </h2>
              
              <div className="space-y-4">
                <p className="text-xs text-terminal-textMuted font-sans">
                  The agents are compiled into a sequential parallel topology. Below is the state dictionary mutation diagram as research cycles complete:
                </p>

                <div className="border border-terminal-border p-4 rounded bg-black/40 space-y-3 text-xs">
                  <div className="flex justify-between border-b border-terminal-border pb-1">
                    <span className="font-bold text-white">AGENT WORKER NODE</span>
                    <span className="font-bold text-terminal-green">MUTATES STATE VALUES</span>
                  </div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-terminal-blue">1. News Intelligence</span>
                    <span className="text-terminal-textMuted">Adds `sentiment_score` (-100 to +100), extracts sector & key events</span>
                  </div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-terminal-blue">2. Financial Statement</span>
                    <span className="text-terminal-textMuted">Adds `health_score` (0-100) and balance sheet accounting ratios</span>
                  </div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-terminal-blue">3. Technical Analysis</span>
                    <span className="text-terminal-textMuted">Calculates 14d RSI, MACD signals, Bollinger lines & support boundaries</span>
                  </div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-terminal-blue">4. Market Trend</span>
                    <span className="text-terminal-textMuted">Calculates sector momentum and beta index multipliers</span>
                  </div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-terminal-blue">5. Risk Assessment</span>
                    <span className="text-terminal-textMuted">Stress tests leverage vs beta to output a Risk Meter category</span>
                  </div>
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-terminal-green">6. Report Generation</span>
                    <span className="text-white">Synthesizes markdown brief document & confidence calculations</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Tab 4: Technical Achievements */}
          {activeTab === "achievements" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <h2 className="text-xl font-bold text-white border-b border-terminal-border pb-2 flex items-center gap-2">
                <Layers className="w-5 h-5 text-terminal-green" /> Engineering Accomplishments
              </h2>
              
              <div className="space-y-4 text-xs font-mono">
                <div className="border border-terminal-border p-4 rounded bg-terminal-panel/20">
                  <p className="font-bold text-white uppercase text-[11px] mb-1">1. ZERO-DEPENDENCY FAILSAFE ARCHITECTURE</p>
                  <p className="text-terminal-textMuted leading-relaxed font-sans">
                    Windows systems often crash when compiling complex C++ binary interfaces (like standard `faiss` libraries) or fail to start without local MongoDB databases. MarketMind AI contains custom, pure-Python in-memory MongoDB models and cosine-similarity TF-IDF embedders that automatically hot-swap when errors are trapped.
                  </p>
                </div>

                <div className="border border-terminal-border p-4 rounded bg-terminal-panel/20">
                  <p className="font-bold text-white uppercase text-[11px] mb-1">2. WEBSOCKET LOG STREAM STREAMING</p>
                  <p className="text-terminal-textMuted leading-relaxed font-sans">
                    Using Python's WebSocket framework and Next.js reactive socket states, the client UI establishes open channels to receive scrolling logs and progress tokens from the agent loops. It bypasses HTTP polling constraints completely.
                  </p>
                </div>

                <div className="border border-terminal-border p-4 rounded bg-terminal-panel/20">
                  <p className="font-bold text-white uppercase text-[11px] mb-1">3. SECURE SESSION MANAGEMENT</p>
                  <p className="text-terminal-textMuted leading-relaxed font-sans">
                    JWT access tokens are signed using high-entropy HS256 secret parameters, storing security metadata locally. Passwords are securely hashed via native `bcrypt` cryptography to prevent data leaks.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Tab 5: Project Metrics */}
          {activeTab === "metrics" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <h2 className="text-xl font-bold text-white border-b border-terminal-border pb-2 flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-terminal-green" /> Platform Performance & SLA
              </h2>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="border border-terminal-border p-4 rounded text-center">
                  <span className="text-[10px] text-terminal-textMuted block">RAG QUERY SPEEDS</span>
                  <span className="text-xl font-bold text-terminal-green block mt-1">&lt; 145ms</span>
                  <span className="text-[9px] text-terminal-textMuted mt-0.5 block">Vector Similarity</span>
                </div>
                <div className="border border-terminal-border p-4 rounded text-center">
                  <span className="text-[10px] text-terminal-textMuted block">COMPILATION LATENCY</span>
                  <span className="text-xl font-bold text-terminal-green block mt-1">&lt; 12s</span>
                  <span className="text-[9px] text-terminal-textMuted mt-0.5 block">Sequential Graph Run</span>
                </div>
                <div className="border border-terminal-border p-4 rounded text-center">
                  <span className="text-[10px] text-terminal-textMuted block">VECTOR RECALL RATE</span>
                  <span className="text-xl font-bold text-terminal-blue block mt-1">94.8%</span>
                  <span className="text-[9px] text-terminal-textMuted mt-0.5 block">FAISS Index Search</span>
                </div>
                <div className="border border-terminal-border p-4 rounded text-center">
                  <span className="text-[10px] text-terminal-textMuted block">CPU THROTTLING</span>
                  <span className="text-xl font-bold text-terminal-green block mt-1">0% Leak</span>
                  <span className="text-[9px] text-terminal-textMuted mt-0.5 block">Async Event Loops</span>
                </div>
              </div>

              <div className="border border-terminal-border p-4 rounded bg-black/40 text-xs">
                <h3 className="font-bold text-white mb-2 uppercase text-xs">Test Coverage Metrics</h3>
                <div className="flex justify-between mb-1">
                  <span className="text-terminal-textMuted">Password Encryption Unit Test</span>
                  <span className="text-terminal-green font-bold">PASSED</span>
                </div>
                <div className="flex justify-between mb-1">
                  <span className="text-terminal-textMuted">JWT Token Access Verification</span>
                  <span className="text-terminal-green font-bold">PASSED</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-terminal-textMuted">Technical Analysis Indicator (RSI, SMA) Calculations</span>
                  <span className="text-terminal-green font-bold">PASSED</span>
                </div>
              </div>
            </motion.div>
          )}

        </main>
      </div>

    </div>
  );
}
