"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore, API_BASE } from "@/store/useStore";
import { Terminal, Key, Mail, User as UserIcon, AlertCircle } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated } = useStore();

  const [isRegister, setIsRegister] = useState(false);
  const [usernameInput, setUsernameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");

  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [serverStatus, setServerStatus] = useState<"checking" | "online" | "waking">("checking");

  useEffect(() => {
    if (isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, router]);

  // Warm up Render backend on page load so cold starts begin immediately
  useEffect(() => {
    const rootUrl = API_BASE.replace(/\/api\/?$/, "") + "/";
    const slowTimer = setTimeout(() => {
      setServerStatus((prev) => (prev === "checking" ? "waking" : prev));
    }, 3000);

    fetch(rootUrl)
      .then((res) => {
        clearTimeout(slowTimer);
        setServerStatus(res.ok ? "online" : "waking");
      })
      .catch(() => {
        clearTimeout(slowTimer);
        setServerStatus("waking");
      });

    return () => clearTimeout(slowTimer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    const endpoint = isRegister ? "/auth/register" : "/auth/login";
    const payload = isRegister
      ? { username: usernameInput, email: emailInput, password: passwordInput }
      : { email: emailInput, password: passwordInput };

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const rawText = await res.text();
      let data: any = null;
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          res.status >= 500
            ? "Backend server is waking up (free tier cold start). Please wait ~20 seconds and click Login again."
            : "Unexpected response from server."
        );
      }

      if (!res.ok) {
        throw new Error(data?.detail || "Authentication request failed.");
      }

      setServerStatus("online");
      login(data.access_token, data.username, data.role);
      router.push("/dashboard");
    } catch (err: any) {
      setErrorMsg(
        err.message === "Failed to fetch"
          ? "Cannot reach API server (it may be waking up from sleep). Please wait 15-30s and retry."
          : err.message || "Something went wrong."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleFillDemo = () => {
    setEmailInput("analyst@marketmind.ai");
    setPasswordInput("password123");
    setUsernameInput("analyst");
    setErrorMsg("");
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-6 relative">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(0,255,102,0.04),transparent_50%)] pointer-events-none" />

      <div className="terminal-panel max-w-md w-full p-8 rounded-lg border border-terminal-border relative shadow-panelGlow">
        {/* Top bar styling */}
        <div className="flex items-center justify-between border-b border-terminal-border pb-4 mb-6">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-terminal-green" />
            <span className="font-extrabold tracking-widest text-sm text-white">
              MARKETMIND AI // AUTH
            </span>
          </div>
          <span
            className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
              serverStatus === "online"
                ? "border-terminal-green/40 text-terminal-green bg-terminal-active/20"
                : serverStatus === "waking"
                ? "border-terminal-yellow/40 text-terminal-yellow bg-terminal-yellow/5"
                : "border-terminal-border text-terminal-textMuted"
            }`}
          >
            {serverStatus === "online"
              ? "API ONLINE"
              : serverStatus === "waking"
              ? "WAKING SERVER..."
              : "CHECKING API..."}
          </span>
        </div>

        <h2 className="text-xl font-bold mb-1">
          {isRegister ? "Create Research Seat" : "Connect to Terminal"}
        </h2>
        <p className="text-xs text-terminal-textMuted font-mono mb-6">
          {isRegister ? "Initialize new analyst credentials." : "Sign in with registered credentials."}
        </p>

        {errorMsg && (
          <div className="bg-terminal-red/10 border border-terminal-red/40 text-terminal-red px-3 py-2 rounded text-xs font-mono flex items-center gap-2 mb-4">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 font-mono text-sm">
          {isRegister && (
            <div>
              <label className="block text-xs text-terminal-textMuted mb-1">USERNAME</label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-2.5 w-4 h-4 text-terminal-textMuted" />
                <input
                  type="text"
                  required
                  placeholder="analyst_name"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="w-full bg-black/60 pl-10 pr-3 py-2 rounded border border-terminal-border text-white text-xs"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs text-terminal-textMuted mb-1">EMAIL ADDRESS</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 w-4 h-4 text-terminal-textMuted" />
              <input
                type="email"
                required
                placeholder="analyst@marketmind.ai"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full bg-black/60 pl-10 pr-3 py-2 rounded border border-terminal-border text-white text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-terminal-textMuted mb-1">PASSWORD</label>
            <div className="relative">
              <Key className="absolute left-3 top-2.5 w-4 h-4 text-terminal-textMuted" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full bg-black/60 pl-10 pr-3 py-2 rounded border border-terminal-border text-white text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 rounded bg-terminal-green text-black font-extrabold text-xs hover:bg-white hover:text-black transition-colors flex items-center justify-center gap-1 mt-6"
          >
            {isLoading ? "CONNECTING..." : isRegister ? "REGISTER SEAT" : "LOGIN TO TERMINAL"}
          </button>
        </form>

        <div className="flex justify-between items-center mt-6 pt-4 border-t border-terminal-border text-xs font-mono">
          <button
            onClick={() => setIsRegister(!isRegister)}
            className="text-terminal-blue hover:underline"
          >
            {isRegister ? "Use existing login" : "Register new seat"}
          </button>

          <button
            onClick={handleFillDemo}
            className="text-terminal-green border border-terminal-green/30 hover:bg-terminal-green/10 px-2 py-0.5 rounded"
          >
            Fill Recruiter Demo
          </button>
        </div>
      </div>
    </div>
  );
}
