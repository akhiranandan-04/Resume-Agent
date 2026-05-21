"use client";
import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2, CheckCircle, FileText, Download, Play,
  MessageSquare, AlertTriangle, ChevronDown, ChevronRight,
  ArrowRight, History, Sparkles, Cpu, Send, ShieldCheck,
  Layers, Zap, Terminal, Target, Bot, User
} from "lucide-react";

/* ── Types ── */
interface StatusUpdate { node: string; message: string; iteration: number; critic_score: number; }
interface IterationData { iteration_number: number; resume_content: string; critic_score: number; critic_feedback: string; }
interface ChatMessage { sender: "user" | "agent"; text: string; timestamp: Date; }

/* ── Orchid Whisper tokens ── */
const C = {
  void:     "#07000F",
  deep:     "#0F0020",
  orchid:   "#7B1FA2",
  orchidM:  "#AB47BC",
  orchidL:  "#CE93D8",
  lilac:    "#E1BEE7",
  electric: "#EA80FC",
  white:    "#FAF5FF",
  muted:    "rgba(225,190,231,0.6)",
  mutedLow: "rgba(225,190,231,0.4)",
};

const GLASS: React.CSSProperties = {
  background: "rgba(15,0,32,0.6)",
  border: "1px solid rgba(171,71,188,0.22)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
};
const GLASS_DARK: React.CSSProperties = {
  background: "rgba(7,0,15,0.75)",
  border: "1px solid rgba(171,71,188,0.15)",
  backdropFilter: "blur(16px)",
  WebkitBackdropFilter: "blur(16px)",
};
const scoreColor = (s: number) => s >= 8 ? "#a855f7" : s >= 6 ? "#f59e0b" : "#ef4444";

/* ── Score Ring ── */
function ScoreRing({ score, size = 80 }: { score: number; size?: number }) {
  const r = (size / 2) - 7;
  const circ = 2 * Math.PI * r;
  const col = scoreColor(score);
  return (
    <div style={{ position: "relative", width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <svg style={{ position: "absolute", transform: "rotate(-90deg)" }} width={size} height={size}>
        <circle cx={size/2} cy={size/2} r={r} stroke="rgba(171,71,188,0.1)" strokeWidth="5" fill="none" />
        <motion.circle cx={size/2} cy={size/2} r={r} stroke={col} strokeWidth="5" fill="none" strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ - (score / 10) * circ }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          style={{ filter: `drop-shadow(0 0 6px ${col})` }}
        />
      </svg>
      <div style={{ textAlign: "center", zIndex: 1 }}>
        <div style={{ fontWeight: 900, color: C.white, lineHeight: 1, fontSize: size * 0.22 }}>{score.toFixed(1)}</div>
        <div style={{ fontSize: 8, textTransform: "uppercase" as const, letterSpacing: "0.08em", color: C.mutedLow, marginTop: 1 }}>Score</div>
      </div>
    </div>
  );
}

const NODES = [
  { id: "analyze_resume", label: "Parse Resume",  icon: FileText },
  { id: "analyze_jd",     label: "Match JD",      icon: Target },
  { id: "optimize_ats",  label: "ATS Boost",     icon: Sparkles },
  { id: "rewrite_resume",label: "Rewrite",        icon: Layers },
  { id: "critic_review", label: "Critic Audit",   icon: ShieldCheck },
  { id: "generate_interview_questions", label: "Q&A Prep", icon: MessageSquare },
];

const TABS = [
  { id: "compare",   label: "Compare",   icon: FileText },
  { id: "history",   label: "Timeline",  icon: History },
  { id: "interview", label: "Q&A Prep",  icon: MessageSquare },
  { id: "chat",      label: "Chat Agent",icon: Bot },
];

const TA: React.CSSProperties = {
  width: "100%", height: 176, resize: "none" as const, padding: "14px 16px",
  fontFamily: "monospace", fontSize: 12, lineHeight: 1.6,
  background: "rgba(7,0,15,0.8)", border: "1px solid rgba(171,71,188,0.18)",
  borderRadius: 12, color: C.lilac, outline: "none",
};

/* ════════════════════════════════════════
   RESPONSIVE HOOK
════════════════════════════════════════ */
function useWidth() {
  const [w, setW] = useState(1200);
  useEffect(() => {
    const fn = () => setW(window.innerWidth);
    fn();
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return w;
}

export default function ResumeDashboard() {
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "running" | "completed" | "error">("idle");
  const [resumeText, setResumeText] = useState(
    "John Doe\nSoftware Engineer\njohn.doe@email.com | github.com/johndoe\n\nEXPERIENCE\nBuilt REST APIs and backend systems using Python and FastAPI."
  );
  const [jobDescription, setJobDescription] = useState(
    "Senior Backend Engineer\n\nRequirements:\n- 5+ years Python and FastAPI\n- Scalable system design\n- PostgreSQL & cloud services"
  );
  const [updates, setUpdates] = useState<StatusUpdate[]>([]);
  const [currentScore, setCurrentScore] = useState(0);
  const [iteration, setIteration] = useState(0);
  const [currentNode, setCurrentNode] = useState<string | null>(null);
  const [iterations, setIterations] = useState<IterationData[]>([]);
  const [interviewQuestions, setInterviewQuestions] = useState<string[]>([]);
  const [optimizedResume, setOptimizedResume] = useState("");
  const [activeTab, setActiveTab] = useState<"compare" | "history" | "interview" | "chat">("compare");
  const [expandedIter, setExpandedIter] = useState<number | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");

  /* ── Auth State ── */
  const [user, setUser] = useState<any>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authUsername, setAuthUsername] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  
  /* ── Paywall State ── */
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const width = useWidth();
  const isMobile = width < 900;

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chatHistory]);
  useEffect(() => { logsEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [updates]);

  /* ── Load Auth from localStorage ── */
  useEffect(() => {
    const stored = localStorage.getItem("resume_user");
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch (e) {
        localStorage.removeItem("resume_user");
      }
    }
    setIsCheckingAuth(false);
  }, []);

  const fetchJob = async (id: string) => {
    try {
      const sr = await fetch(`http://localhost:8000/jobs/${id}`);
      if (sr.ok) {
        const sd = await sr.json();
        if (sd.interview_questions) {
          try {
            const q = typeof sd.interview_questions === "string" 
              ? JSON.parse(sd.interview_questions) 
              : sd.interview_questions;
            setInterviewQuestions(Array.isArray(q) ? q : [sd.interview_questions]);
          } catch {
            setInterviewQuestions([sd.interview_questions]);
          }
        }
      }
      const ir = await fetch(`http://localhost:8000/jobs/${id}/iterations`);
      if (ir.ok) {
        const d = await ir.json();
        setIterations(d);
        if (d.length > 0) {
          const latestIter = d[d.length - 1];
          setOptimizedResume(latestIter.resume_content);

          // Update chatbot history with real-time agent feedback
          setChatHistory(prev => {
            if (prev.length === 0) {
              // Initial run completed
              const welcomeText = `👋 **Welcome to the Agent Control Console!**\n\nI have completed the initial optimization of your resume and achieved an ATS Match Score of **${latestIter.critic_score.toFixed(1)}/10**.\n\nI'm ready for real-time iterations. Tell me what to change, for example:\n• *"Make it shorter and more concise"* \n• *"Add a section highlighting my Kubernetes experience"* \n• *"Focus on leadership and mentorship roles"*\n\nWhat would you like to refine next?`;
              return [{ sender: "agent", text: welcomeText, timestamp: new Date() }];
            } else if (prev[prev.length - 1].sender === "user") {
              // User-guided iteration completed
              let botText = `🤖 **Resume updated** (Iteration #${latestIter.iteration_number}).\n\n🎯 **Critic Match Score:** ${latestIter.critic_score.toFixed(1)}/10`;
              
              try {
                const fb = typeof latestIter.critic_feedback === "string" 
                  ? JSON.parse(latestIter.critic_feedback) 
                  : latestIter.critic_feedback;
                if (fb.recommendations && fb.recommendations.length > 0) {
                  botText += `\n\n💡 **Applied/Recommended:**\n` + fb.recommendations.map((r: string) => `• ${r}`).join("\n");
                }
                if (fb.weaknesses && fb.weaknesses.length > 0) {
                  botText += `\n\n⚠️ **Areas to address:**\n` + fb.weaknesses.map((w: string) => `• ${w}`).join("\n");
                }
              } catch {
                if (latestIter.critic_feedback) {
                  botText += `\n\n📝 **Feedback:** ${latestIter.critic_feedback}`;
                }
              }
              return [...prev, { sender: "agent", text: botText, timestamp: new Date() }];
            }
            return prev;
          });
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const connectWS = (id: string) => {
    try { wsRef.current?.close(); } catch { }
    const ws = new WebSocket(`ws://localhost:8000/ws/${id}`);
    wsRef.current = ws;
    ws.onmessage = async (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.type === "status_update") {
        setUpdates(p => [...p, msg]);
        if (msg.node) setCurrentNode(msg.node);
        if (msg.iteration) setIteration(msg.iteration);
        if (msg.critic_score) setCurrentScore(msg.critic_score);
      } else if (msg.type === "workflow_complete") {
        setStatus("completed"); setCurrentNode(null); ws.close();
        await fetchJob(id);
      }
    };
    ws.onerror = () => setStatus("error");
  };

  const checkRunLimit = (): boolean => {
    if (user && !user.is_upgraded && user.free_runs_used >= 1) {
      setShowUpgradeModal(true);
      return false;
    }
    return true;
  };

  const startJob = async () => {
    if (!checkRunLimit()) return;
    try {
      setStatus("running"); setUpdates([]); setCurrentScore(0); setIteration(0);
      setCurrentNode("analyze_resume"); setIterations([]); setInterviewQuestions([]);
      setOptimizedResume(""); setChatHistory([]);
      const res = await fetch("http://localhost:8000/jobs", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume_text: resumeText, job_description: jobDescription, username: user.username }),
      });
      if (res.status === 403) {
        setShowUpgradeModal(true);
        setStatus("idle");
        return;
      }
      if (!res.ok) { setStatus("error"); return; }
      const data = await res.json(); 
      setJobId(data.job_id); 
      connectWS(data.job_id);

      // Local update to user runs counter
      if (!user.is_upgraded) {
        const updatedUser = { ...user, free_runs_used: 1 };
        setUser(updatedUser);
        localStorage.setItem("resume_user", JSON.stringify(updatedUser));
      }
    } catch (e) { console.error(e); setStatus("error"); }
  };

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !jobId) return;
    if (!checkRunLimit()) return;

    const msg = chatInput.trim(); setChatInput("");
    setChatHistory(p => [...p, { sender: "user", text: msg, timestamp: new Date() }]);
    try {
      setStatus("running"); setUpdates([]); setCurrentNode("rewrite_resume");
      const res = await fetch(`http://localhost:8000/jobs/${jobId}/chat`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg }),
      });
      if (res.status === 403) {
        setShowUpgradeModal(true);
        setStatus("completed");
        return;
      }
      if (!res.ok) { setStatus("error"); return; }
      connectWS(jobId);
    } catch (e) { console.error(e); setStatus("error"); }
  };

  /* ── Auth Handlers ── */
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    const endpoint = authMode === "login" ? "login" : "signup";
    const payload = authMode === "login" 
      ? { username: authUsername, password: authPassword }
      : { username: authUsername, email: authEmail, password: authPassword };

    try {
      const res = await fetch(`http://localhost:8000/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.detail || "Authentication failed.");
        setAuthLoading(false);
        return;
      }

      setUser(data);
      localStorage.setItem("resume_user", JSON.stringify(data));
      setAuthUsername("");
      setAuthEmail("");
      setAuthPassword("");
    } catch (err) {
      console.error(err);
      setAuthError("Failed to reach server. Is backend running?");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem("resume_user");
    setUser(null);
    setJobId(null);
    setStatus("idle");
  };

  /* ── Payment Integrator ── */
  const loadAndPayRazorpay = () => {
    const launch = () => {
      if (!(window as any).Razorpay) {
        alert("Payment gateway loading... please try again.");
        return;
      }
      const rzp = new (window as any).Razorpay({
        key: "rzp_test_1DP5mmOlF5G5ag", // standard test key
        amount: 20000, // ₹200 in paise
        currency: "INR",
        name: "Resume Agent Pro",
        description: "Lifetime Access — AI Resume Optimizer",
        handler: async (response: any) => {
          try {
            const res = await fetch("http://localhost:8000/users/upgrade", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ username: user.username }),
            });
            if (res.ok) {
              const updatedUser = { ...user, is_upgraded: true };
              setUser(updatedUser);
              localStorage.setItem("resume_user", JSON.stringify(updatedUser));
              setShowUpgradeModal(false);
              alert("🎉 Payment Successful! Your Lifetime Pro Access is now active.");
            } else {
              alert("Payment successful but database upgrade failed. Please contact support.");
            }
          } catch (err) {
            console.error(err);
            alert("Database upgrade failed. Please contact support.");
          }
        },
        prefill: {
          name: user?.username || "",
          email: user?.email || "",
        },
        theme: { color: "#7B1FA2" },
      });
      rzp.open();
    };

    if ((window as any).Razorpay) {
      launch();
    } else {
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = launch;
      s.onerror = () => alert("Could not load Razorpay. Check your internet connection.");
      document.head.appendChild(s);
    }
  };

  const parseFB = (s: string) => { try { return JSON.parse(s); } catch { return { weaknesses: [], recommendations: [] }; } };

  /* ── Loading Auth Screen ── */
  if (isCheckingAuth) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 300 }}>
        <Loader2 size={30} className="animate-spin" style={{ color: C.orchid }} />
        <p style={{ marginTop: 12, fontSize: 12, color: C.muted }}>Verifying session...</p>
      </div>
    );
  }

  /* ── Not Logged In Screen ── */
  if (!user) {
    return (
      <div style={{ display: "flex", justifyContent: "center", width: "100%", padding: "20px 0" }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            ...GLASS,
            width: "100%",
            maxWidth: 400,
            borderRadius: 24,
            padding: 32,
            boxShadow: "0 12px 40px rgba(123,31,162,0.25)",
            border: "1px solid rgba(171,71,188,0.3)"
          }}
        >
          {/* Header */}
          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <div style={{
              width: 50, height: 50, borderRadius: 14,
              background: "rgba(123,31,162,0.15)",
              border: "1px solid rgba(171,71,188,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 12px"
            }}>
              <Bot size={24} style={{ color: C.electric }} />
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 900, color: C.white, marginBottom: 4 }}>
              {authMode === "login" ? "Welcome Back" : "Create Account"}
            </h2>
            <p style={{ fontSize: 12, color: C.muted }}>
              {authMode === "login" ? "Sign in to access your resume optimizer" : "Sign up for 1 free ATS optimization run"}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleAuthSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: C.muted, marginBottom: 6, textTransform: "uppercase" }}>Username</label>
              <input
                type="text"
                required
                value={authUsername}
                onChange={e => setAuthUsername(e.target.value)}
                style={{
                  width: "100%", background: "rgba(7,0,15,0.7)", border: "1px solid rgba(171,71,188,0.2)",
                  borderRadius: 10, padding: "10px 14px", fontSize: 13, color: C.white, outline: "none"
                }}
                placeholder="Enter username"
              />
            </div>

            {authMode === "signup" && (
              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: C.muted, marginBottom: 6, textTransform: "uppercase" }}>Email Address</label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={e => setAuthEmail(e.target.value)}
                  style={{
                    width: "100%", background: "rgba(7,0,15,0.7)", border: "1px solid rgba(171,71,188,0.2)",
                    borderRadius: 10, padding: "10px 14px", fontSize: 13, color: C.white, outline: "none"
                  }}
                  placeholder="name@example.com"
                />
              </div>
            )}

            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: C.muted, marginBottom: 6, textTransform: "uppercase" }}>Password</label>
              <input
                type="password"
                required
                value={authPassword}
                onChange={e => setAuthPassword(e.target.value)}
                style={{
                  width: "100%", background: "rgba(7,0,15,0.7)", border: "1px solid rgba(171,71,188,0.2)",
                  borderRadius: 10, padding: "10px 14px", fontSize: 13, color: C.white, outline: "none"
                }}
                placeholder="••••••••"
              />
            </div>

            {authError && (
              <div style={{
                fontSize: 11, color: "#f87171", background: "rgba(248,113,113,0.1)",
                border: "1px solid rgba(248,113,113,0.2)", borderRadius: 8, padding: "8px 12px",
                display: "flex", alignItems: "center", gap: 6
              }}>
                <AlertTriangle size={12} /> {authError}
              </div>
            )}

            <motion.button
              type="submit"
              disabled={authLoading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              style={{
                width: "100%", padding: "12px", borderRadius: 10,
                background: `linear-gradient(135deg, ${C.orchidM} 0%, ${C.orchid} 100%)`,
                color: C.white, fontWeight: 700, fontSize: 13, border: "none", cursor: "pointer",
                boxShadow: "0 4px 15px rgba(123,31,162,0.3)", display: "flex", alignItems: "center",
                justifyContent: "center", gap: 8, marginTop: 6
              }}
            >
              {authLoading ? (
                <Loader2 size={15} className="animate-spin" />
              ) : authMode === "login" ? (
                "Sign In"
              ) : (
                "Create Account"
              )}
            </motion.button>
          </form>

          {/* Toggle */}
          <div style={{ textAlign: "center", marginTop: 20, paddingTop: 16, borderTop: "1px solid rgba(171,71,188,0.12)" }}>
            <button
              onClick={() => {
                setAuthMode(authMode === "login" ? "signup" : "login");
                setAuthError("");
              }}
              style={{ background: "transparent", border: "none", color: C.orchidL, fontSize: 12, cursor: "pointer", fontWeight: 600 }}
            >
              {authMode === "login" ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  /* ── Authenticated User Dashboard Layout ── */
  return (
    <div style={{ width: "100%" }}>
      {/* ── User Profile Widget ── */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "12px 18px",
        borderRadius: 16,
        ...GLASS,
        marginBottom: 24,
        width: "100%"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: "50%",
            background: "rgba(171,71,188,0.22)",
            border: "1px solid rgba(171,71,188,0.4)",
            display: "flex", alignItems: "center", justifyContent: "center"
          }}>
            <User size={14} style={{ color: C.orchidL }} />
          </div>
          <div>
            <p style={{ fontSize: 13, fontWeight: 700, color: C.white, lineHeight: 1.2 }}>{user.username}</p>
            <p style={{ fontSize: 10, color: user.is_upgraded ? C.electric : C.muted, fontWeight: 600 }}>
              {user.is_upgraded ? "💎 Pro Unlimited" : "🆓 Free Trial (1 Run)"}
            </p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {!user.is_upgraded && (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={loadAndPayRazorpay}
              style={{
                padding: "8px 16px",
                borderRadius: 10,
                background: `linear-gradient(135deg, ${C.orchidM} 0%, ${C.orchid} 100%)`,
                color: C.white,
                fontWeight: 700,
                fontSize: 11,
                border: "none",
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(123,31,162,0.3)"
              }}
            >
              Upgrade to Pro
            </motion.button>
          )}
          <button
            onClick={handleSignOut}
            style={{
              background: "transparent",
              border: "none",
              color: C.muted,
              fontSize: 12,
              cursor: "pointer",
              fontWeight: 600
            }}
          >
            Sign Out
          </button>
        </div>
      </div>

      {status !== "completed" ? (
        /* ── IDLE / RUNNING LAYOUT ── */
        <div style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
          gap: 24,
          alignItems: "start",
          width: "100%",
        }}>
          {/* LEFT: Inputs + Button */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {/* Resume card */}
            <motion.div whileHover={{ y: -3 }} transition={{ type: "spring", stiffness: 280, damping: 22 }}
              style={{ ...GLASS, borderRadius: 20, padding: 22 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <FileText size={15} style={{ color: C.orchidL }} />
                <span style={{ fontWeight: 700, fontSize: 13, color: C.white }}>Your Resume</span>
              </div>
              <textarea style={TA} value={resumeText} onChange={e => setResumeText(e.target.value)}
                disabled={status === "running"} placeholder="Paste your current resume text…" />
            </motion.div>

            {/* JD card */}
            <motion.div whileHover={{ y: -3 }} transition={{ type: "spring", stiffness: 280, damping: 22 }}
              style={{ ...GLASS, borderRadius: 20, padding: 22 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <Target size={15} style={{ color: C.orchidM }} />
                <span style={{ fontWeight: 700, fontSize: 13, color: C.white }}>Job Description</span>
              </div>
              <textarea style={TA} value={jobDescription} onChange={e => setJobDescription(e.target.value)}
                disabled={status === "running"} placeholder="Paste the target job description…" />
            </motion.div>

            {/* Launch button */}
            <motion.button
              onClick={startJob}
              disabled={status === "running"}
              whileHover={status !== "running" ? { scale: 1.02 } : {}}
              whileTap={{ scale: 0.97 }}
              style={{
                width: "100%", padding: "16px", borderRadius: 14, cursor: status === "running" ? "not-allowed" : "pointer",
                fontWeight: 900, fontSize: 14, letterSpacing: "0.06em", textTransform: "uppercase" as const,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 10, color: C.white,
                background: status === "running"
                  ? "rgba(123,31,162,0.35)"
                  : "linear-gradient(135deg, #AB47BC 0%, #7B1FA2 55%, #4A0072 100%)",
                border: "1px solid rgba(206,147,216,0.22)",
                boxShadow: status === "running" ? "none" : "0 8px 30px rgba(106,27,154,0.4)",
              }}
            >
              {status === "running"
                ? <><Loader2 size={17} className="animate-spin" /> Agent Running…</>
                : <><Play size={15} /> Launch Optimization Engine</>}
            </motion.button>
          </div>

          {/* RIGHT: Live Telemetry */}
          <div style={{ ...GLASS, borderRadius: 20, padding: 22, display: "flex", flexDirection: "column", minHeight: isMobile ? 380 : 500 }}>
            {status === "idle" ? (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20 }}>
                <motion.div animate={{ y: [0, -12, 0], rotate: [0, 6, -6, 0] }} transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}>
                  <div style={{ width: 84, height: 84, borderRadius: 26, background: "rgba(123,31,162,0.14)", border: "1px solid rgba(171,71,188,0.26)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Cpu size={38} style={{ color: C.orchid }} />
                  </div>
                </motion.div>
                <div style={{ textAlign: "center" }}>
                  <p style={{ fontWeight: 700, fontSize: 17, color: C.white, marginBottom: 8 }}>Orchestrator Standby</p>
                  <p style={{ fontSize: 13, color: C.muted, maxWidth: 260, lineHeight: 1.6 }}>Fill in your resume and job description, then launch the engine.</p>
                </div>
              </div>
            ) : (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
                {/* Metrics row */}
                <div style={{ ...GLASS_DARK, borderRadius: 14, padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <p style={{ fontSize: 10, color: C.mutedLow, textTransform: "uppercase" as const, letterSpacing: "0.12em", marginBottom: 2 }}>Iteration</p>
                    <p style={{ fontSize: 26, fontWeight: 900, color: C.white, display: "flex", alignItems: "center", gap: 8, lineHeight: 1 }}>
                      #{iteration}
                      {status === "running" && <Loader2 size={15} className="animate-spin" style={{ color: C.orchidM }} />}
                    </p>
                  </div>
                  <ScoreRing score={currentScore} size={76} />
                </div>

                {/* Pipeline nodes */}
                <div>
                  <p style={{ fontSize: 10, color: C.mutedLow, textTransform: "uppercase" as const, letterSpacing: "0.12em", marginBottom: 10 }}>Agent Pipeline</p>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
                    {NODES.map(({ id, label, icon: Icon }) => {
                      const active = currentNode === id;
                      return (
                        <div key={id} style={{
                          borderRadius: 12, padding: "12px 10px", position: "relative",
                          background: active ? "rgba(123,31,162,0.22)" : "rgba(7,0,15,0.55)",
                          border: `1px solid ${active ? "rgba(171,71,188,0.55)" : "rgba(171,71,188,0.1)"}`,
                          transition: "all 0.3s",
                        }}>
                          {active && <div style={{ position: "absolute", top: 8, right: 8, width: 6, height: 6, borderRadius: "50%", background: C.orchidM }} />}
                          <Icon size={13} style={{ color: active ? C.orchidL : "rgba(171,71,188,0.3)", display: "block", marginBottom: 5 }} />
                          <p style={{ fontSize: 10, fontWeight: 700, color: active ? C.white : "rgba(225,190,231,0.38)" }}>{label}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Terminal */}
                <div style={{ flex: 1, ...GLASS_DARK, borderRadius: 14, overflow: "hidden", display: "flex", flexDirection: "column", minHeight: 140 }}>
                  <div style={{ padding: "9px 14px", borderBottom: "1px solid rgba(171,71,188,0.1)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 10, fontFamily: "monospace", color: "rgba(171,71,188,0.5)", textTransform: "uppercase" as const, letterSpacing: "0.1em", display: "flex", alignItems: "center", gap: 5 }}>
                      <Terminal size={10} style={{ color: C.orchid }} /> Terminal
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                      <div style={{ width: 5, height: 5, borderRadius: "50%", background: C.orchidM }} />
                      <span style={{ fontSize: 9, color: C.orchidL, fontFamily: "monospace" }}>LIVE</span>
                    </div>
                  </div>
                  <div style={{ flex: 1, overflowY: "auto", padding: "10px 14px", display: "flex", flexDirection: "column", gap: 8, maxHeight: 180 }}>
                    {updates.map((u, i) => (
                      <motion.div key={`${u.message}-${i}`} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                        style={{ display: "flex", gap: 8, alignItems: "flex-start", fontFamily: "monospace", fontSize: 11 }}>
                        {u.node === "critic_review"
                          ? <AlertTriangle size={11} style={{ color: "#f59e0b", flexShrink: 0, marginTop: 1 }} />
                          : <Zap size={11} style={{ color: C.orchidM, flexShrink: 0, marginTop: 1 }} />}
                        <span style={{ color: C.orchidL, fontWeight: 700, marginRight: 5 }}>[{u.node?.toUpperCase()}]</span>
                        <span style={{ color: C.muted }}>{u.message}</span>
                      </motion.div>
                    ))}
                    <div ref={logsEndRef} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ── COMPLETED LAYOUT ── */
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} style={{ display: "flex", flexDirection: "column", gap: 22, width: "100%" }}>
          {/* Status bar */}
          <div style={{ ...GLASS, borderRadius: 20, padding: "16px 22px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 42, height: 42, borderRadius: 14, background: "rgba(52,211,153,0.1)", border: "1px solid rgba(52,211,153,0.22)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <CheckCircle size={20} style={{ color: "#34d399" }} />
              </div>
              <div>
                <p style={{ fontSize: 15, fontWeight: 800, color: C.white }}>Optimization Complete</p>
                <p style={{ fontSize: 12, color: C.muted }}>{iterations.length} iteration{iterations.length !== 1 ? "s" : ""} completed</p>
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
              <div style={{ ...GLASS_DARK, borderRadius: 14, padding: "10px 16px", display: "flex", alignItems: "center", gap: 12 }}>
                <ScoreRing score={currentScore} size={50} />
                <div>
                  <p style={{ fontSize: 10, color: C.mutedLow, textTransform: "uppercase" as const, letterSpacing: "0.1em" }}>Final Grade</p>
                  <p style={{ fontSize: 13, fontWeight: 700, color: scoreColor(currentScore) }}>
                    {currentScore >= 8 ? "Excellent" : currentScore >= 6 ? "Good Match" : "Needs Work"}
                  </p>
                </div>
              </div>
              <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                onClick={() => jobId && window.open(`http://localhost:8000/jobs/${jobId}/download`, "_blank")}
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "11px 20px", borderRadius: 13, border: "none", cursor: "pointer", background: "linear-gradient(135deg,#059669,#0d9488)", color: C.white, fontWeight: 700, fontSize: 13, boxShadow: "0 4px 15px rgba(5,150,105,0.25)" }}>
                <Download size={15} /> Export PDF
              </motion.button>
              <button 
                onClick={() => {
                  if (checkRunLimit()) {
                    setStatus("idle");
                  }
                }}
                style={{ padding: "11px 16px", borderRadius: 13, border: "1px solid rgba(171,71,188,0.22)", cursor: "pointer", background: "transparent", color: C.muted, fontSize: 12, fontWeight: 600 }}
              >
                New Run
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 2, borderBottom: "1px solid rgba(171,71,188,0.15)", overflowX: "auto", scrollbarWidth: "none" }}>
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setActiveTab(id as any)}
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 18px 14px", border: "none", background: "transparent", cursor: "pointer", fontSize: 12, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase" as const, color: activeTab === id ? C.orchidL : C.mutedLow, position: "relative", transition: "color 0.2s", whiteSpace: "nowrap" as const }}>
                <Icon size={13} />{label}
                {activeTab === id && <motion.div layoutId="tab-ind" style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, ${C.orchid}, ${C.orchidL})`, borderRadius: 2 }} />}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {/* COMPARE */}
            {activeTab === "compare" && (
              <motion.div key="compare" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 20 }}>
                  {[
                    { title: "Original Input", icon: FileText, color: C.muted, content: resumeText, accent: false },
                    { title: "Optimized Output", icon: Sparkles, color: C.orchidL, content: optimizedResume || "Generating…", accent: true },
                  ].map(({ title, icon: Icon, color, content, accent }) => (
                    <div key={title} style={{ ...GLASS, borderRadius: 18, padding: 20, borderColor: accent ? "rgba(171,71,188,0.35)" : "rgba(171,71,188,0.14)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, paddingBottom: 10, borderBottom: "1px solid rgba(171,71,188,0.12)" }}>
                        <Icon size={13} style={{ color }} />
                        <span style={{ fontSize: 11, fontWeight: 700, color, textTransform: "uppercase" as const, letterSpacing: "0.08em" }}>{title}</span>
                        {accent && <span style={{ marginLeft: "auto", fontSize: 10, color: C.mutedLow, fontFamily: "monospace" }}>Iter #{iteration}</span>}
                      </div>
                      <div style={{ height: 380, overflowY: "auto", fontFamily: "monospace", fontSize: 11, lineHeight: 1.7, color: accent ? C.lilac : C.mutedLow, whiteSpace: "pre-wrap" as const, background: "rgba(7,0,15,0.6)", borderRadius: 10, padding: 14, border: "1px solid rgba(171,71,188,0.1)" }}>
                        {content}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* HISTORY */}
            {activeTab === "history" && (
              <motion.div key="history" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div style={{ ...GLASS, borderRadius: 20, padding: 24 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
                    <History size={17} style={{ color: C.orchidM }} />
                    <span style={{ fontSize: 15, fontWeight: 800, color: C.white }}>Critic Feedback Timeline</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {iterations.map((iter, idx) => {
                      const fb = parseFB(iter.critic_feedback);
                      const open = expandedIter === iter.iteration_number;
                      return (
                        <motion.div key={`${iter.iteration_number}-${idx}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}
                          style={{ borderRadius: 14, overflow: "hidden", border: "1px solid rgba(171,71,188,0.15)", background: "rgba(7,0,15,0.55)" }}>
                          <button onClick={() => setExpandedIter(open ? null : iter.iteration_number)}
                            style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px", background: "transparent", border: "none", cursor: "pointer" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                              <div style={{ width: 36, height: 36, borderRadius: 11, background: "rgba(123,31,162,0.2)", border: "1px solid rgba(171,71,188,0.25)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: C.orchidL }}>#{iter.iteration_number}</div>
                              <div style={{ textAlign: "left" }}>
                                <p style={{ fontSize: 13, fontWeight: 700, color: C.white }}>Pass {iter.iteration_number}</p>
                                <p style={{ fontSize: 11, color: C.mutedLow }}>Critic audit</p>
                              </div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <span style={{ fontSize: 18, fontWeight: 900, color: scoreColor(iter.critic_score) }}>{iter.critic_score.toFixed(1)}<span style={{ fontSize: 11, color: C.mutedLow }}>/10</span></span>
                              {open ? <ChevronDown size={14} style={{ color: C.mutedLow }} /> : <ChevronRight size={14} style={{ color: C.mutedLow }} />}
                            </div>
                          </button>
                          <AnimatePresence>
                            {open && (
                              <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} style={{ overflow: "hidden" }}>
                                <div style={{ padding: "0 18px 18px", borderTop: "1px solid rgba(171,71,188,0.1)" }}>
                                  <div style={{ paddingTop: 14, display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 16 }}>
                                    {[{ title: "Weaknesses", color: "#ef4444", icon: AlertTriangle, items: fb.weaknesses }, { title: "Recommendations", color: "#a855f7", icon: CheckCircle, items: fb.recommendations }].map(({ title, color, icon: Icon, items }) => (
                                      <div key={title}>
                                        <p style={{ fontSize: 10, fontWeight: 700, color, textTransform: "uppercase" as const, display: "flex", alignItems: "center", gap: 5, marginBottom: 8 }}><Icon size={10} />{title}</p>
                                        {items?.length > 0
                                          ? <ul style={{ paddingLeft: 16 }}>{items.map((item: string, i: number) => <li key={i} style={{ fontSize: 11, color: C.orchidL, marginBottom: 4 }}>{item}</li>)}</ul>
                                          : <p style={{ fontSize: 11, color: C.mutedLow, fontStyle: "italic" }}>None identified</p>}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {/* INTERVIEW */}
            {activeTab === "interview" && (
              <motion.div key="interview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div style={{ ...GLASS, borderRadius: 20, padding: 24 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <MessageSquare size={17} style={{ color: C.orchidM }} />
                    <span style={{ fontSize: 15, fontWeight: 800, color: C.white }}>Tailored Interview Questions</span>
                  </div>
                  <p style={{ fontSize: 12, color: C.muted, marginBottom: 24 }}>AI-generated from your resume and the target job description.</p>
                  {interviewQuestions.length > 0 ? (
                    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 14 }}>
                      {interviewQuestions.map((q, i) => (
                        <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                          whileHover={{ y: -4 }}
                          style={{ ...GLASS, borderRadius: 16, padding: 18, transition: "border-color 0.2s", cursor: "default" }}>
                          <p style={{ fontSize: 10, fontFamily: "monospace", color: C.orchid, fontWeight: 700, marginBottom: 8 }}>Q{i + 1}</p>
                          <p style={{ fontSize: 12, fontWeight: 600, color: C.lilac, lineHeight: 1.6 }}>{q}</p>
                          <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid rgba(171,71,188,0.1)", display: "flex", justifyContent: "flex-end" }}>
                            <span style={{ fontSize: 10, color: C.orchidM, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>Practice <ArrowRight size={9} /></span>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ textAlign: "center", padding: 40 }}>
                      <Loader2 size={26} className="animate-spin" style={{ color: C.orchid, margin: "0 auto 10px" }} />
                      <p style={{ fontSize: 12, color: C.mutedLow }}>Loading questions…</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* CHAT */}
            {activeTab === "chat" && (
              <motion.div key="chat" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div style={{ ...GLASS, borderRadius: 20, padding: 22, display: "flex", flexDirection: "column", height: 500 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, paddingBottom: 12, borderBottom: "1px solid rgba(171,71,188,0.15)" }}>
                    <Bot size={17} style={{ color: C.orchidM }} />
                    <span style={{ fontSize: 15, fontWeight: 800, color: C.white }}>Agent Control Console</span>
                    <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
                      <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#34d399" }} />
                      <span style={{ fontSize: 10, color: "#34d399", fontWeight: 600 }}>Online</span>
                    </div>
                  </div>

                  {/* Messages */}
                  <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12, paddingRight: 4 }}>
                    {chatHistory.map((msg, i) => (
                      <div key={i} style={{ display: "flex", justifyContent: msg.sender === "user" ? "flex-end" : "flex-start" }}>
                        <div style={{ display: "flex", gap: 8, alignItems: "flex-end", maxWidth: "80%", flexDirection: msg.sender === "user" ? "row-reverse" : "row" }}>
                          <div style={{ width: 28, height: 28, borderRadius: "50%", background: msg.sender === "user" ? "rgba(123,31,162,0.25)" : "rgba(52,211,153,0.12)", border: `1px solid ${msg.sender === "user" ? "rgba(123,31,162,0.4)" : "rgba(52,211,153,0.2)"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            {msg.sender === "user" ? <User size={12} style={{ color: C.orchidL }} /> : <Bot size={12} style={{ color: "#34d399" }} />}
                          </div>
                          <div style={{ borderRadius: msg.sender === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px", padding: "10px 14px", fontSize: 12, lineHeight: 1.6, whiteSpace: "pre-wrap" as const, background: msg.sender === "user" ? `linear-gradient(135deg, ${C.orchid}, #4A0072)` : "rgba(15,0,32,0.85)", border: msg.sender === "user" ? "none" : "1px solid rgba(171,71,188,0.22)", color: msg.sender === "user" ? C.white : C.lilac }}>
                            {msg.text}
                            <div style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", marginTop: 4, textAlign: "right", fontFamily: "monospace" }}>
                              {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Input */}
                  <form onSubmit={sendChat} style={{ display: "flex", gap: 10, marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(171,71,188,0.14)" }}>
                    <input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)}
                      placeholder="Tell the agent what to change…"
                      style={{ flex: 1, background: "rgba(7,0,15,0.8)", border: "1px solid rgba(171,71,188,0.22)", borderRadius: 12, padding: "11px 16px", fontSize: 12, color: C.lilac, outline: "none", minWidth: 0 }} />
                    <motion.button type="submit" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
                      style={{ padding: "11px 18px", borderRadius: 12, border: "none", cursor: "pointer", background: `linear-gradient(135deg, ${C.orchidM}, ${C.orchid})`, color: C.white, fontWeight: 700, fontSize: 12, display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                      <Send size={13} /> Send
                    </motion.button>
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Upgrade Paywall Modal Overlay */}
      {showUpgradeModal && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(7,0,15,0.85)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999,
          padding: 20
        }}>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            style={{
              ...GLASS,
              width: "100%",
              maxWidth: 440,
              borderRadius: 24,
              padding: 28,
              textAlign: "center",
              boxShadow: "0 10px 40px rgba(123,31,162,0.5)",
              border: "1px solid rgba(171,71,188,0.4)"
            }}
          >
            <div style={{
              width: 64, height: 64, borderRadius: 20,
              background: "rgba(123,31,162,0.2)",
              border: "1px solid rgba(171,71,188,0.4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 18px"
            }}>
              <Zap size={28} style={{ color: C.electric }} />
            </div>
            
            <h3 style={{ fontSize: 20, fontWeight: 900, color: C.white, marginBottom: 8 }}>
              Upgrade to Pro Lifetime
            </h3>
            
            <p style={{ fontSize: 13, color: C.muted, lineHeight: 1.6, marginBottom: 20 }}>
              You've used your 1 free optimization run. Upgrade now to unlock unlimited access!
            </p>
            
            <div style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
              textAlign: "left",
              background: "rgba(7,0,15,0.4)",
              padding: 16,
              borderRadius: 14,
              marginBottom: 24,
              border: "1px solid rgba(171,71,188,0.1)"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: C.lilac }}>
                <CheckCircle size={12} style={{ color: "#34d399" }} />
                <span>Unlimited Resume Optimization passes</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: C.lilac }}>
                <CheckCircle size={12} style={{ color: "#34d399" }} />
                <span>Real-time Chat iterations with the AI critic</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: C.lilac }}>
                <CheckCircle size={12} style={{ color: "#34d399" }} />
                <span>High-highlighted and click-clickable PDFs</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: C.lilac }}>
                <CheckCircle size={12} style={{ color: "#34d399" }} />
                <span>Tailored Q&A Interview prep generator</span>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={loadAndPayRazorpay}
              style={{
                width: "100%",
                padding: "14px 20px",
                borderRadius: 12,
                background: `linear-gradient(135deg, ${C.orchidM} 0%, ${C.orchid} 100%)`,
                color: C.white,
                fontWeight: 800,
                fontSize: 13,
                border: "none",
                cursor: "pointer",
                boxShadow: "0 8px 24px rgba(123,31,162,0.4)",
                marginBottom: 14
              }}
            >
              Unlock Now — ₹200 Lifetime
            </motion.button>
            
            <button
              onClick={() => setShowUpgradeModal(false)}
              style={{
                background: "transparent",
                border: "none",
                color: C.mutedLow,
                fontSize: 12,
                cursor: "pointer",
                fontWeight: 600
              }}
            >
              Go Back
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}
