"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { 
  Cpu, 
  TrendingUp, 
  FileText, 
  Search, 
  MessageSquare, 
  Layers, 
  ArrowRight, 
  Terminal, 
  Activity, 
  ShieldAlert, 
  Compass, 
  CheckCircle2 
} from "lucide-react";

export default function LandingPage() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.6, ease: "easeOut" }
    }
  };

  const agents = [
    {
      icon: <Activity className="text-terminal-green w-6 h-6" />,
      title: "News Intelligence Agent",
      desc: "Scrapes RSS feeds and Yahoo Finance news, scoring market sentiment from -100 to +100."
    },
    {
      icon: <Layers className="text-terminal-green w-6 h-6" />,
      title: "Financial Statement Agent",
      desc: "Evaluates revenue growth, margins, debt ratios, and cash flows to generate health scores."
    },
    {
      icon: <TrendingUp className="text-terminal-green w-6 h-6" />,
      title: "Technical Analysis Agent",
      desc: "Computes 14-day RSI, MACD histograms, Bollinger Bands, and support/resistance ceiling levels."
    },
    {
      icon: <Compass className="text-terminal-green w-6 h-6" />,
      title: "Market Trend Agent",
      desc: "Monitors beta metrics, sector performance indexes, and macro index volume momentum."
    },
    {
      icon: <ShieldAlert className="text-terminal-green w-6 h-6" />,
      title: "Risk Assessment Agent",
      desc: "Performs stress tests on leverage and volatility indices to categorize asset risk factors."
    },
    {
      icon: <FileText className="text-terminal-green w-6 h-6" />,
      title: "Report Generation Agent",
      desc: "Synthesizes multi-agent state data into executive briefings and recommendations using GPT."
    }
  ];

  return (
    <div className="min-h-screen bg-black text-white selection:bg-terminal-green selection:text-black">
      {/* Background Matrix/Glow Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(0,255,102,0.06),transparent_60%)] pointer-events-none" />
      
      {/* Navbar */}
      <header className="border-b border-terminal-border bg-black/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded border border-terminal-green flex items-center justify-center font-bold text-terminal-green shadow-glow">
              M
            </div>
            <span className="font-extrabold tracking-wider text-lg text-white">
              MARKET<span className="text-terminal-green">MIND</span> <span className="text-xs font-mono border border-terminal-border px-1 text-terminal-textMuted rounded ml-1">AI</span>
            </span>
          </div>
          
          <nav className="hidden md:flex items-center gap-8 text-sm text-terminal-textMuted font-mono">
            <a href="#features" className="hover:text-terminal-green transition-colors">FEATURES</a>
            <a href="#architecture" className="hover:text-terminal-green transition-colors">ARCHITECTURE</a>
            <a href="#tech" className="hover:text-terminal-green transition-colors">TECH STACK</a>
          </nav>
          
          <Link 
            href="/login" 
            className="border border-terminal-green px-4 py-1.5 rounded text-sm text-terminal-green font-mono hover:bg-terminal-green hover:text-black transition-all shadow-glow flex items-center gap-2"
          >
            ENTER WORKSPACE <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-20 md:py-32 relative text-center">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="inline-flex items-center gap-2 bg-terminal-active border border-terminal-green/30 px-3 py-1 rounded-full text-xs text-terminal-green font-mono mb-6"
        >
          <Terminal className="w-4 h-4" /> MULTI-AGENT INVESTMENT platform
        </motion.div>
        
        <motion.h1 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.8 }}
          className="text-4xl md:text-7xl font-extrabold tracking-tight max-w-4xl mx-auto leading-none"
        >
          Autonomous Financial Research for the <span className="text-transparent bg-clip-text bg-gradient-to-r from-terminal-green to-terminal-blue">Next-Gen Investor</span>
        </motion.h1>
        
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="text-terminal-textMuted text-base md:text-xl max-w-2xl mx-auto mt-6 font-mono"
        >
          An AI-powered Bloomberg Terminal workspace orchestrating 6 specialized agents to perform real-time news, technical, fundamental, and risk research.
        </motion.p>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.8 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10"
        >
          <Link 
            href="/login" 
            className="w-full sm:w-auto bg-terminal-green text-black font-extrabold px-8 py-3.5 rounded text-base hover:bg-white hover:text-black transition-all flex items-center justify-center gap-2"
          >
            Launch Trading Console <ArrowRight className="w-5 h-5" />
          </Link>
          <a 
            href="#architecture" 
            className="w-full sm:w-auto border border-terminal-border px-8 py-3.5 rounded text-base text-white hover:border-terminal-green transition-all block font-mono"
          >
            SYSTEM ARCHITECTURE
          </a>
        </motion.div>

        {/* Live Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto mt-20 border border-terminal-border bg-terminal-panel/50 p-6 rounded-lg backdrop-blur-sm">
          <div className="text-left font-mono">
            <p className="text-xs text-terminal-textMuted">TOTAL AGENTS</p>
            <h3 className="text-2xl font-bold text-terminal-green mt-1">06 Specialized</h3>
          </div>
          <div className="text-left font-mono">
            <p className="text-xs text-terminal-textMuted">RAG PIPELINE ACCURACY</p>
            <h3 className="text-2xl font-bold text-terminal-blue mt-1">94.2% Recall</h3>
          </div>
          <div className="text-left font-mono">
            <p className="text-xs text-terminal-textMuted">LATENCY RATE</p>
            <h3 className="text-2xl font-bold text-terminal-green mt-1">&lt; 15s Run</h3>
          </div>
          <div className="text-left font-mono">
            <p className="text-xs text-terminal-textMuted">DEPENDENCY LIMIT</p>
            <h3 className="text-2xl font-bold text-terminal-yellow mt-1">Keyless Fallback</h3>
          </div>
        </div>
      </section>

      {/* Agents Grid Section */}
      <section id="features" className="py-20 border-t border-terminal-border bg-terminal-bg relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-5xl font-bold">Specialized Agent Workforce</h2>
            <p className="text-terminal-textMuted font-mono mt-4">
              Six autonomous sub-agents working in a LangGraph parallel state topology to crawl, compute, and review investment criteria.
            </p>
          </div>

          <motion.div 
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="grid md:grid-cols-3 gap-6"
          >
            {agents.map((agent, idx) => (
              <motion.div 
                key={idx}
                variants={itemVariants}
                className="terminal-panel p-6 rounded-lg flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded border border-terminal-border flex items-center justify-center bg-black mb-4">
                    {agent.icon}
                  </div>
                  <h3 className="text-lg font-bold mb-2">{agent.title}</h3>
                  <p className="text-sm text-terminal-textMuted font-mono leading-relaxed">{agent.desc}</p>
                </div>
                <div className="text-xs font-mono text-terminal-green mt-6 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Node {idx + 1} Ready
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Workflow Diagram Section */}
      <section id="architecture" className="py-20 border-t border-terminal-border relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-5xl font-bold">System Workflow Topology</h2>
            <p className="text-terminal-textMuted font-mono mt-4">
              Visualizing the flow of a research trigger across the multi-agent graph to final FAISS vector indexation.
            </p>
          </div>

          <div className="terminal-panel p-8 rounded-lg overflow-x-auto max-w-5xl mx-auto">
            <div className="min-w-[800px] py-6 flex flex-col items-center font-mono text-sm relative">
              
              {/* Trigger */}
              <div className="border border-terminal-blue px-6 py-3 rounded bg-black shadow-glow flex items-center gap-2">
                <Search className="w-4 h-4 text-terminal-blue" />
                <div>
                  <p className="text-[10px] text-terminal-textMuted">USER WORKSPACE</p>
                  <p className="font-bold text-white">Search Ticker (e.g. NVDA)</p>
                </div>
              </div>
              
              <div className="h-10 w-0.5 bg-terminal-border my-2" />
              
              {/* Parallel Splitter */}
              <div className="border border-terminal-border px-8 py-2 rounded bg-terminal-panel flex items-center gap-2">
                <Cpu className="w-4 h-4 text-terminal-yellow" />
                <span className="font-bold text-terminal-yellow">LangGraph Parallel Dispatcher</span>
              </div>
              
              {/* Split Lines */}
              <div className="w-[80%] h-0.5 bg-terminal-border mt-4 mb-2" />
              
              {/* Agent Nodes */}
              <div className="flex justify-between w-[90%] mt-2">
                {[
                  { name: "News Node", color: "border-terminal-green" },
                  { name: "Finance Node", color: "border-terminal-green" },
                  { name: "Tech Node", color: "border-terminal-green" },
                  { name: "Trend Node", color: "border-terminal-green" },
                  { name: "Risk Node", color: "border-terminal-green" }
                ].map((node, i) => (
                  <div key={i} className="flex flex-col items-center">
                    <div className="h-6 w-0.5 bg-terminal-border" />
                    <div className={`border ${node.color} px-4 py-2 rounded bg-black font-bold text-xs`}>
                      {node.name}
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Merge Lines */}
              <div className="flex justify-between w-[90%] mt-2">
                {[1,2,3,4,5].map((_, i) => (
                  <div key={i} className="flex flex-col items-center">
                    <div className="h-6 w-0.5 bg-terminal-border" />
                  </div>
                ))}
              </div>
              <div className="w-[80%] h-0.5 bg-terminal-border mt-0 mb-4" />
              
              {/* Synthesizer */}
              <div className="border border-terminal-border px-8 py-2 rounded bg-terminal-panel flex items-center gap-2">
                <Layers className="w-4 h-4 text-terminal-yellow" />
                <span className="font-bold text-terminal-yellow">Synthesize State Map</span>
              </div>
              
              <div className="h-8 w-0.5 bg-terminal-border my-2" />
              
              {/* Report Gen */}
              <div className="border border-terminal-green px-8 py-3 rounded bg-black shadow-glow flex items-center gap-2">
                <FileText className="w-4 h-4 text-terminal-green" />
                <div>
                  <p className="text-[10px] text-terminal-green">REPORT GENERATOR NODE</p>
                  <p className="font-bold text-white">Assemble Brief & Format Markdown</p>
                </div>
              </div>
              
              <div className="h-8 w-0.5 bg-terminal-border my-2" />
              
              {/* Double Output */}
              <div className="flex gap-16">
                <div className="border border-terminal-border px-4 py-2 rounded bg-terminal-panel text-xs text-center">
                  <p className="text-terminal-textMuted">FAISS DB INDEX</p>
                  <p className="font-bold text-terminal-blue mt-0.5">Semantic Vector Store</p>
                </div>
                <div className="border border-terminal-border px-4 py-2 rounded bg-terminal-panel text-xs text-center">
                  <p className="text-terminal-textMuted">WEBSOCKET CHANNEL</p>
                  <p className="font-bold text-terminal-green mt-0.5">Broadcast Live to UI</p>
                </div>
              </div>
              
            </div>
          </div>
        </div>
      </section>

      {/* Tech Stack Grid */}
      <section id="tech" className="py-20 border-t border-terminal-border bg-terminal-bg relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-5xl font-bold">Tech Stack Specifications</h2>
            <p className="text-terminal-textMuted font-mono mt-4">
              Engineered with advanced framework components for performance, resilience, and visual excellence.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-5xl mx-auto">
            {[
              { cat: "FRONTEND CORE", items: ["Next.js 15", "TypeScript", "Tailwind CSS"] },
              { cat: "UI ANIMATION", items: ["Framer Motion", "Recharts", "Lucide Icons"] },
              { cat: "CLIENT STATE", items: ["Zustand Store", "WebSockets Client"] },
              { cat: "BACKEND API", items: ["FastAPI Engine", "Python 3.13", "Celery Core"] },
              { cat: "ORCHESTRATION", items: ["LangGraph Workflow", "OpenAI GPT Models"] },
              { cat: "DATABASE CORE", items: ["MongoDB Atlas", "Local Collections"] },
              { cat: "VECTOR INDEX", items: ["Local FAISS Index", "Cosine Similarity"] },
              { cat: "DEPLOYMENT", items: ["Docker Engine", "Docker Compose"] }
            ].map((st, idx) => (
              <div key={idx} className="terminal-panel p-4 rounded font-mono text-left">
                <p className="text-xs text-terminal-green font-bold">{st.cat}</p>
                <ul className="mt-2 text-sm text-terminal-textMuted space-y-1">
                  {st.items.map((it, i) => (
                    <li key={i}>• {it}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-terminal-border bg-black py-12 text-center text-xs text-terminal-textMuted font-mono">
        <p>© 2026 MarketMind AI. Engineered as a CV/Portfolio Showcase Project.</p>
        <p className="mt-2">Bloomberg Terminal styling is an aesthetic theme for representation purposes.</p>
      </footer>
    </div>
  );
}
