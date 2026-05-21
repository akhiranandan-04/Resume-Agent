"use client";
import { useEffect, useRef, useState } from "react";

declare global { interface Window { Razorpay: any; } }

/* ─────────────────────────────────────────────────────────────
   RAZORPAY SETUP:
   1. Go to https://dashboard.razorpay.com → Settings → API Keys
   2. Generate a Live Key and paste it below as RAZORPAY_KEY
   3. For testing right now: uses Razorpay test key (no real charge)
   ───────────────────────────────────────────────────────────── */
const RAZORPAY_KEY = "rzp_test_1DP5mmOlF5G5ag"; // ← replace with YOUR live key to receive real payments

function loadAndPayRazorpay() {
  const launch = () => {
    if (!window.Razorpay) {
      alert("Payment is loading… please try again in 2 seconds.");
      return;
    }
    const rzp = new window.Razorpay({
      key: RAZORPAY_KEY,
      amount: 20000, // ₹200 in paise
      currency: "INR",
      name: "Resume Agent",
      description: "Lifetime Access — AI Resume Optimizer",
      image: "/logo.png",
      handler: (response: any) => {
        alert(
          `✅ Payment Successful!\n\nPayment ID: ${response.razorpay_payment_id}\n\nYour Lifetime Access is now active. Start optimizing unlimited resumes!`
        );
        window.location.href = "/optimize";
      },
      prefill: { name: "", email: "", contact: "" },
      notes: { plan: "Resume Agent Lifetime ₹200" },
      theme: { color: "#7B1FA2" },
      modal: {
        ondismiss: () => {},
        escape: true,
      },
    });
    rzp.on("payment.failed", (response: any) => {
      alert(`Payment failed: ${response.error.description}\nPlease try again or use a different payment method.`);
    });
    rzp.open();
  };

  if (window.Razorpay) {
    launch();
  } else {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = launch;
    s.onerror = () => alert("Could not load payment gateway. Check your internet connection.");
    document.head.appendChild(s);
  }
}

/* ─── Animated counter ─── */
function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [v, setV] = useState(0);
  const r = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      let n = 0;
      const go = () => { n = Math.min(n + Math.ceil(to / 40), to); setV(n); if (n < to) requestAnimationFrame(go); };
      requestAnimationFrame(go);
    }, { threshold: 0.5 });
    if (r.current) obs.observe(r.current);
    return () => obs.disconnect();
  }, [to]);
  return <span ref={r}>{v}{suffix}</span>;
}

/* ─── Reveal on scroll ─── */
function Reveal({ children, delay = "0ms" }: { children: React.ReactNode; delay?: string }) {
  const [vis, setVis] = useState(false);
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVis(true); obs.disconnect(); } }, { threshold: 0.15 });
    if (r.current) obs.observe(r.current);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={r} style={{ opacity: vis ? 1 : 0, transform: vis ? "translateY(0)" : "translateY(28px)", transition: `opacity 0.6s ${delay}, transform 0.6s ${delay}` }}>
      {children}
    </div>
  );
}

/* ─── Feature tabs ─── */
const TABS = [
  { id: "parse",   label: "🔍 Parse",    title: "Resume Parsing",             icon: "🔍", desc: "Extracts every skill, achievement, project, and ATS flag from your resume in seconds. Understands structure, formatting, and missing sections.", extra: null },
  { id: "jd",      label: "🎯 JD Match", title: "Job Description Intel",      icon: "🎯", desc: "Maps every keyword and skill gap between your resume and the target JD — so nothing recruiters look for gets missed.", extra: null },
  { id: "score",   label: "📊 Score",    title: "Live ATS Scoring",           icon: "📊", desc: "Every iteration gets a real 0–10 score covering keyword density, formatting, section completeness, and recruiter readability.", extra: "score" },
  { id: "rewrite", label: "✍️ Rewrite", title: "AI Precision Rewriting",     icon: "✍️", desc: "Transforms vague bullet points into quantified, impactful achievements. Rewrites without fabricating — your real experience, amplified.", extra: null },
  { id: "critic",  label: "🔄 Critic",   title: "Autonomous Critic Loop ⭐",   icon: "🔄", desc: "A second AI agent scores every rewrite from 0–10. If below 8, the system automatically rewrites again. No other tool does this.", extra: "loop" },
  { id: "qa",      label: "💬 Q&A",      title: "Interview Q&A Generator",    icon: "💬", desc: "Generates 5+ tailored interview questions from your resume + job description. Walk into every interview fully prepared.", extra: "qa" },
];

const PROBLEMS = [
  { icon: "📭", title: "Zero interviews", desc: "Applying to dozens of roles but hearing nothing back." },
  { icon: "🤖", title: "ATS rejection", desc: "Your resume is filtered out before any human reads it." },
  { icon: "🔑", title: "Missing keywords", desc: "Critical JD keywords absent from your resume." },
  { icon: "📉", title: "Weak bullet points", desc: "Vague descriptions with no measurable achievements." },
  { icon: "📋", title: "Generic resume", desc: "Same resume for every role — rejected every time." },
  { icon: "🎯", title: "No tailoring", desc: "No idea how to customize for each specific position." },
];

export default function LandingPage() {
  const [nav, setNav] = useState(false);
  const [tab, setTab] = useState("parse");

  useEffect(() => {
    const fn = () => setNav(window.scrollY > 60);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const C = {
    void: "#07000F",
    deep: "#0F0020",
    orchid: "#7B1FA2",
    orchidM: "#AB47BC",
    orchidL: "#CE93D8",
    lilac: "#E1BEE7",
    electric: "#EA80FC",
    white: "#FAF5FF",
    muted: "rgba(225,190,231,0.6)",
  };

  return (
    <div className="orchid-bg grid-bg" style={{ minHeight: "100vh", position: "relative", overflowX: "hidden" }}>

      {/* ── Orbs ── */}
      <div className="orb" style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none",
        background: "radial-gradient(ellipse 55% 40% at 50% 0%, rgba(123,31,162,0.45) 0%, transparent 70%)" }} />
      <div className="orb" style={{ position: "fixed", zIndex: 0, pointerEvents: "none", borderRadius: "50%",
        width: 600, height: 600, bottom: -200, left: -150,
        background: "radial-gradient(circle, rgba(106,27,154,0.4) 0%, transparent 70%)",
        filter: "blur(80px)" }} />
      <div className="orb-2" style={{ position: "fixed", zIndex: 0, pointerEvents: "none", borderRadius: "50%",
        width: 400, height: 400, top: "5%", right: -80,
        background: "radial-gradient(circle, rgba(234,128,252,0.2) 0%, transparent 70%)",
        filter: "blur(60px)" }} />

      {/* ── Meteors ── */}
      {[{t:"6%",l:"70%",d:"0s",dur:"5s"},{t:"15%",l:"85%",d:"2.5s",dur:"6s"},{t:"4%",l:"40%",d:"5s",dur:"4.5s"},{t:"35%",l:"92%",d:"1.5s",dur:"7s"},{t:"10%",l:"55%",d:"7s",dur:"5.5s"}]
        .map((m,i) => <div key={i} className="meteor" style={{top:m.t,left:m.l,animationDelay:m.d,animationDuration:m.dur}} />)}

      {/* ════ NAVBAR ════ */}
      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 200,
        background: nav ? "rgba(7,0,15,0.92)" : "transparent",
        backdropFilter: nav ? "blur(20px)" : "none",
        borderBottom: nav ? "1px solid rgba(171,71,188,0.18)" : "none",
        transition: "all 0.3s",
      }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 20px", height: 68, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <a href="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
            <img src="/logo.png" alt="Resume Agent" style={{ height: 40, width: 40, objectFit: "contain", borderRadius: 8 }}
              onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
            <span style={{ fontWeight: 900, fontSize: 17, color: C.white, letterSpacing: "-0.02em" }}>
              Resume<span style={{ color: C.orchidL }}>Agent</span>
            </span>
          </a>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <div className="nav-links" style={{ display: "flex", gap: 2 }}>
              {[["How it Works","#how-it-works"],["Features","#features"],["Pricing","#pricing"]].map(([l,h]) => (
                <a key={l} href={h} style={{ padding: "8px 14px", color: C.muted, fontSize: 13, fontWeight: 500, textDecoration: "none", transition: "color 0.2s" }}
                  onMouseEnter={e => (e.currentTarget.style.color = C.lilac)} onMouseLeave={e => (e.currentTarget.style.color = C.muted)}>{l}</a>
              ))}
            </div>
            <a href="/optimize" className="btn-orchid nav-cta" style={{ padding: "10px 22px", borderRadius: 10, fontSize: 13, marginLeft: 8 }}>
              🚀 Try Free
            </a>
          </div>
        </div>
      </nav>

      {/* ════ HERO ════ */}
      <section className="hero-pad" style={{ position: "relative", zIndex: 10, paddingTop: 150, paddingBottom: 80, textAlign: "center", maxWidth: 960, margin: "0 auto", padding: "150px 20px 80px" }}>
        <Reveal>
          <div className="badge" style={{ marginBottom: 22 }}>
            <span className="pulse-dot" style={{ width: 7, height: 7, borderRadius: "50%", background: C.electric, display: "inline-block" }} />
            AI-Powered · Autonomous Critic Loops · ATS Optimized
          </div>
        </Reveal>
        <Reveal delay="100ms">
          <h1 style={{ fontSize: "clamp(42px,7vw,82px)", fontWeight: 900, lineHeight: 1.04, letterSpacing: "-0.04em", marginBottom: 24 }}>
            <span style={{ color: C.white, display: "block" }}>Resume that</span>
            <span className="grad-text" style={{ display: "block", marginTop: 4 }}>beats every ATS</span>
          </h1>
        </Reveal>
        <Reveal delay="200ms">
          <p style={{ fontSize: "clamp(15px,2vw,18px)", lineHeight: 1.8, color: C.muted, maxWidth: 640, margin: "0 auto 42px", fontWeight: 400 }}>
            Our autonomous AI agent <strong style={{ color: C.white }}>analyzes, critiques, rewrites, and iterates</strong> your resume through multiple critic loops until it's ATS-optimized and interview-ready.
          </p>
        </Reveal>
        <Reveal delay="300ms">
          <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap", marginBottom: 40 }}>
            <a href="/optimize" className="btn-orchid" style={{ padding: "16px 36px", borderRadius: 14, fontSize: 15, letterSpacing: "-0.01em" }}>
              🚀 Analyze My Resume — Free
            </a>
            <a href="#how-it-works" className="btn-ghost" style={{ padding: "16px 26px", borderRadius: 14, fontSize: 14 }}>
              See How It Works →
            </a>
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: "clamp(14px,3vw,28px)", flexWrap: "wrap" }}>
            {["ATS Optimization","Critic Loop AI","Resume Rewriting","Interview Prep"].map(t => (
              <span key={t} style={{ fontSize: 11, color: "rgba(171,71,188,0.55)", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>{t}</span>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ════ HERO IMAGE ════ */}
      <section style={{ position: "relative", zIndex: 10, padding: "0 20px 90px", maxWidth: 1100, margin: "0 auto" }}>
        <Reveal>
          <div className="float3d" style={{ borderRadius: 24, overflow: "hidden", border: "1px solid rgba(171,71,188,0.3)", boxShadow: "0 40px 100px rgba(74,0,114,0.5), 0 0 0 1px rgba(171,71,188,0.1)" }}>
            <img src="/preview-dashboard.png" alt="Resume Agent Dashboard" style={{ width: "100%", display: "block", maxHeight: 520, objectFit: "cover" }} />
          </div>
        </Reveal>
      </section>

      {/* ════ STATS ════ */}
      <section style={{ position: "relative", zIndex: 10, padding: "0 20px 80px" }}>
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
          <div className="resp-grid-4">
            {[
              { val: 40, suf: "%+", label: "ATS Score Uplift", icon: "📈" },
              { val: 3,  suf: "–5×", label: "Critic Iterations",  icon: "🔄" },
              { val: 5,  suf: "+",   label: "Interview Questions", icon: "💬" },
              { val: 100, suf: "%",  label: "Honest Rewrites",     icon: "🤝" },
            ].map(({ val, suf, label, icon }) => (
              <Reveal key={label}>
                <div className="glass-card" style={{ padding: "28px 20px", textAlign: "center" }}>
                  <div style={{ fontSize: 26, marginBottom: 10 }}>{icon}</div>
                  <div style={{ fontSize: 34, fontWeight: 900, color: C.white, lineHeight: 1 }}>
                    <Counter to={val} suffix={suf} />
                  </div>
                  <div style={{ fontSize: 12, color: C.orchidL, marginTop: 8, fontWeight: 500 }}>{label}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ════ SOCIAL PROOF ════ */}
      <div className="section-divider" />
      <section style={{ position: "relative", zIndex: 10, padding: "60px 20px" }}>
        <div style={{ maxWidth: 900, margin: "0 auto", textAlign: "center" }}>
          <p style={{ fontSize: 12, color: "rgba(171,71,188,0.5)", textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 22, fontWeight: 600 }}>Optimizing resumes for</p>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
            {["Software Engineering","Data Science","AI / ML","Product Management","Marketing","Finance","Consulting","UX Design"].map(r => (
              <div key={r} className="glass-card" style={{ padding: "9px 20px", borderRadius: 999, fontSize: 13, fontWeight: 600, color: C.orchidL, cursor: "default" }}>{r}</div>
            ))}
          </div>
        </div>
      </section>
      <div className="section-divider" />

      {/* ════ PROBLEM ════ */}
      <section style={{ position: "relative", zIndex: 10, padding: "80px 20px" }} className="section-pad">
        <div style={{ maxWidth: 960, margin: "0 auto" }}>
          <Reveal>
            <div style={{ textAlign: "center", marginBottom: 52 }}>
              <div className="badge" style={{ marginBottom: 18 }}>The Problem</div>
              <h2 style={{ fontSize: "clamp(26px,4vw,48px)", fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.1 }}>
                Why aren't you getting <span className="grad-text">interviews?</span>
              </h2>
            </div>
          </Reveal>
          <div className="resp-grid-auto">
            {PROBLEMS.map((p, i) => (
              <Reveal key={p.title} delay={`${i * 80}ms`}>
                <div className="glass-card" style={{ padding: "24px 22px", display: "flex", alignItems: "flex-start", gap: 16 }}>
                  <div style={{ width: 46, height: 46, borderRadius: 14, background: "rgba(106,27,154,0.22)", border: "1px solid rgba(171,71,188,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{p.icon}</div>
                  <div>
                    <p style={{ fontSize: 14, fontWeight: 700, color: C.white, marginBottom: 5 }}>{p.title}</p>
                    <p style={{ fontSize: 13, color: C.muted, lineHeight: 1.55 }}>{p.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ════ SOLUTION ════ */}
      <section style={{ position: "relative", zIndex: 10, padding: "80px 20px", background: "rgba(0,0,0,0.15)" }} className="section-pad">
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div className="resp-grid-2" style={{ alignItems: "center", gap: 60 }}>
            <Reveal>
              <div>
                <div className="badge" style={{ marginBottom: 20 }}>The Solution</div>
                <h2 style={{ fontSize: "clamp(26px,3.5vw,46px)", fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.12, marginBottom: 20 }}>
                  Meet <span className="grad-text">Resume Agent</span> — Your Autonomous AI
                </h2>
                <p style={{ fontSize: 15, color: C.muted, lineHeight: 1.8, marginBottom: 28 }}>
                  Unlike traditional checkers that scan once and give generic tips, Resume Agent runs a <strong style={{ color: C.white }}>continuous critic loop</strong> — rewriting and rescoring until it's recruiter-ready.
                </p>
                {["No generic templates — role-specific optimization","Self-improving AI loop (not a one-shot scan)","Honest rewrites — no fabrication, ever"].map(b => (
                  <div key={b} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <div style={{ width: 22, height: 22, borderRadius: "50%", background: "rgba(171,71,188,0.2)", border: "1px solid rgba(171,71,188,0.4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: C.orchidL, flexShrink: 0 }}>✓</div>
                    <span style={{ fontSize: 13, color: C.orchidL }}>{b}</span>
                  </div>
                ))}
                <a href="/optimize" className="btn-orchid" style={{ marginTop: 28, padding: "13px 26px", borderRadius: 12, fontSize: 14, display: "inline-flex" }}>Try Free →</a>
              </div>
            </Reveal>
            <Reveal delay="150ms">
              <div style={{ borderRadius: 20, overflow: "hidden", border: "1px solid rgba(171,71,188,0.3)", boxShadow: "0 20px 60px rgba(74,0,114,0.4)" }}>
                <img src="/preview-critic.png" alt="Critic Loop" style={{ width: "100%", display: "block" }} />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ════ FEATURE TABS ════ */}
      <section id="features" style={{ position: "relative", zIndex: 10, padding: "80px 20px" }} className="section-pad">
        <div style={{ maxWidth: 1060, margin: "0 auto" }}>
          <Reveal>
            <div style={{ textAlign: "center", marginBottom: 50 }}>
              <div className="badge" style={{ marginBottom: 18 }}>Agent Pipeline</div>
              <h2 style={{ fontSize: "clamp(24px,3.5vw,44px)", fontWeight: 900, letterSpacing: "-0.03em" }}>
                What the AI actually <span className="grad-text">does for you</span>
              </h2>
            </div>
          </Reveal>
          <div className="tab-grid">
            {/* Tab list */}
            <div className="feat-tab-wrap" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {TABS.map(t => (
                <button key={t.id} onClick={() => setTab(t.id)} className={`feat-tab ${tab === t.id ? "active" : ""}`}>{t.label}</button>
              ))}
            </div>
            {/* Panel */}
            {TABS.filter(t => t.id === tab).map(t => (
              <div key={t.id} className="glass" style={{ borderRadius: 20, padding: "clamp(20px,4vw,36px) clamp(20px,4vw,32px)", border: "1px solid rgba(171,71,188,0.28)", minHeight: 280 }}>
                <div style={{ fontSize: 38, marginBottom: 16 }}>{t.icon}</div>
                <h3 style={{ fontSize: "clamp(18px,2.5vw,22px)", fontWeight: 900, color: C.white, marginBottom: 14 }}>{t.title}</h3>
                <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.8, marginBottom: t.extra ? 24 : 0 }}>{t.desc}</p>
                {t.extra === "loop" && (
                  <div style={{ background: "rgba(7,0,15,0.6)", borderRadius: 14, padding: 20, border: "1px solid rgba(171,71,188,0.18)" }}>
                    <p style={{ fontSize: 11, color: "rgba(171,71,188,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14, fontWeight: 700 }}>Live Optimization Example</p>
                    {[{i:"#1",s:"6.7",c:"#ef4444",w:"67%"},{i:"#2",s:"7.8",c:"#f59e0b",w:"78%"},{i:"#3",s:"8.6 ✅",c:"#a855f7",w:"86%"}].map(x => (
                      <div key={x.i} style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12 }}>
                        <span style={{ fontSize: 12, fontFamily: "monospace", color: C.orchidL, width: 72, flexShrink: 0 }}>Rewrite {x.i}</span>
                        <div className="prog-bar" style={{ flex: 1 }}>
                          <div className="prog-fill" style={{ width: x.w, background: x.c, boxShadow: `0 0 10px ${x.c}55` }} />
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 800, color: x.c, width: 65, textAlign: "right" }}>{x.s}</span>
                      </div>
                    ))}
                  </div>
                )}
                {t.extra === "qa" && (
                  <div style={{ background: "rgba(7,0,15,0.6)", borderRadius: 14, padding: 20, border: "1px solid rgba(171,71,188,0.18)" }}>
                    <p style={{ fontSize: 11, color: "rgba(171,71,188,0.5)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14, fontWeight: 700 }}>Sample Questions</p>
                    {["Tell me about a time you improved system performance. What metrics did you achieve?","How do you approach debugging a production issue with no logs available?","Describe your experience designing scalable APIs. What tradeoffs did you make?","How have you handled conflicting priorities between engineering and product teams?","Walk me through a project where you applied machine learning to a real problem."].map((q,i) => (
                      <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "flex-start" }}>
                        <span style={{ fontSize: 10, fontFamily: "monospace", color: C.orchid, fontWeight: 800, flexShrink: 0, marginTop: 2 }}>Q{i+1}</span>
                        <p style={{ fontSize: 12, color: C.orchidL, lineHeight: 1.55 }}>{q}</p>
                      </div>
                    ))}
                  </div>
                )}
                {t.extra === "score" && (
                  <div style={{ background: "rgba(7,0,15,0.6)", borderRadius: 14, padding: 20, border: "1px solid rgba(171,71,188,0.18)" }}>
                    {[{label:"Keyword Alignment",val:88},{label:"Formatting Quality",val:92},{label:"Section Completeness",val:76},{label:"Recruiter Readability",val:95}].map(s => (
                      <div key={s.label} style={{ marginBottom: 14 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                          <span style={{ fontSize: 12, color: C.orchidL }}>{s.label}</span>
                          <span style={{ fontSize: 12, fontWeight: 700, color: C.electric }}>{s.val}%</span>
                        </div>
                        <div className="prog-bar"><div className="prog-fill" style={{ width: `${s.val}%`, background: "linear-gradient(90deg,#7B1FA2,#EA80FC)", boxShadow: "0 0 10px rgba(234,128,252,0.4)" }} /></div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════ HOW IT WORKS ════ */}
      <section id="how-it-works" style={{ position: "relative", zIndex: 10, padding: "80px 20px", background: "rgba(0,0,0,0.12)" }} className="section-pad">
        <div style={{ maxWidth: 1060, margin: "0 auto" }}>
          <Reveal>
            <div style={{ textAlign: "center", marginBottom: 52 }}>
              <div className="badge" style={{ marginBottom: 18 }}>Process</div>
              <h2 style={{ fontSize: "clamp(24px,3.5vw,44px)", fontWeight: 900, letterSpacing: "-0.03em" }}>
                Four steps to a <span className="grad-text">recruiter-ready resume</span>
              </h2>
            </div>
          </Reveal>
          <div className="resp-grid-4">
            {[
              { n:"01", icon:"📋", title:"Paste Resume",        desc:"Copy your current resume text into the editor. Any format works." },
              { n:"02", icon:"🎯", title:"Add Job Description", desc:"Paste the target role's JD. The AI uses it to calibrate every optimization." },
              { n:"03", icon:"🤖", title:"AI Pipeline Runs",    desc:"Analyze → Critique → Rewrite → Score → Repeat until score hits 8+." },
              { n:"04", icon:"🏆", title:"Download & Prepare",  desc:"Export your ATS-ready PDF and practice tailored interview questions." },
            ].map((s,i) => (
              <Reveal key={s.n} delay={`${i*100}ms`}>
                <div className="glass-card" style={{ padding: "28px 22px", position: "relative" }}>
                  <div style={{ width: 50, height: 50, borderRadius: 16, background: "linear-gradient(135deg,rgba(171,71,188,0.28),rgba(74,0,114,0.4))", border: "1px solid rgba(171,71,188,0.35)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, marginBottom: 18 }}>{s.icon}</div>
                  <div style={{ fontSize: 10, fontFamily: "monospace", fontWeight: 800, color: C.orchid, marginBottom: 8, letterSpacing: "0.12em" }}>STEP {s.n}</div>
                  <h3 style={{ fontSize: 15, fontWeight: 800, color: C.white, marginBottom: 10 }}>{s.title}</h3>
                  <p style={{ fontSize: 13, color: C.muted, lineHeight: 1.65 }}>{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
          {/* PDF preview */}
          <Reveal delay="200ms">
            <div style={{ marginTop: 52, borderRadius: 20, overflow: "hidden", border: "1px solid rgba(171,71,188,0.3)", boxShadow: "0 20px 60px rgba(74,0,114,0.4)", maxWidth: 780, margin: "52px auto 0" }}>
              <div style={{ background: "rgba(15,0,32,0.8)", padding: "10px 16px", borderBottom: "1px solid rgba(171,71,188,0.2)", display: "flex", alignItems: "center", gap: 8 }}>
                {["#ef4444","#f59e0b","#22c55e"].map(c => <div key={c} style={{ width: 10, height: 10, borderRadius: "50%", background: c }} />)}
                <span style={{ marginLeft: 8, fontSize: 11, color: "rgba(171,71,188,0.5)", fontFamily: "monospace" }}>optimized_resume.pdf</span>
              </div>
              <img src="/preview-pdf.png" alt="ATS Resume" style={{ width: "100%", display: "block" }} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ════ COMPARISON ════ */}
      <section style={{ position: "relative", zIndex: 10, padding: "80px 20px" }} className="section-pad">
        <div style={{ maxWidth: 820, margin: "0 auto" }}>
          <Reveal>
            <div style={{ textAlign: "center", marginBottom: 44 }}>
              <div className="badge" style={{ marginBottom: 18 }}>Why Different</div>
              <h2 style={{ fontSize: "clamp(24px,3.5vw,44px)", fontWeight: 900, letterSpacing: "-0.03em" }}>
                <span className="grad-text">Resume Agent</span> vs. The Rest
              </h2>
            </div>
          </Reveal>
          <Reveal delay="150ms">
            <div className="glass" style={{ borderRadius: 22, overflow: "hidden", borderColor: "rgba(171,71,188,0.22)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", background: "rgba(106,27,154,0.12)", padding: "14px 20px", borderBottom: "1px solid rgba(171,71,188,0.15)" }}>
                {["Capability","Traditional","Resume Agent ✨"].map((h,i) => (
                  <span key={h} style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: i===2 ? C.orchidL : "rgba(225,190,231,0.35)", textAlign: i===0?"left":"center" }}>{h}</span>
                ))}
              </div>
              {[["Analysis depth","One-time scan","Iterative AI optimization"],["Suggestions","Static tips","Autonomous rewrite loops"],["ATS scanning","Basic keyword match","Multi-agent intelligence"],["Self-improvement","✗ None","✓ Critic-driven refinement"],["Role tailoring","Generic templates","JD-specific optimization"],["Interview prep","✗ Not included","✓ 5+ tailored questions"],["Export quality","Basic PDF","ATS-safe formatted PDF"]].map(([feat,old,neu],i) => (
                <div key={feat} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", padding: "13px 20px", borderBottom: "1px solid rgba(171,71,188,0.07)", background: i%2===0?"transparent":"rgba(106,27,154,0.04)" }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: C.white }}>{feat}</span>
                  <span style={{ fontSize: 13, color: "rgba(225,190,231,0.3)", textAlign: "center" }}>{old}</span>
                  <span style={{ fontSize: 13, color: "#a855f7", fontWeight: 700, textAlign: "center" }}>{neu}</span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ════ HONEST AI ════ */}
      <section style={{ position: "relative", zIndex: 10, padding: "60px 20px" }} className="section-pad">
        <div style={{ maxWidth: 700, margin: "0 auto" }}>
          <Reveal>
            <div className="glass" style={{ borderRadius: 26, padding: "clamp(28px,5vw,48px) clamp(24px,5vw,40px)", textAlign: "center", borderColor: "rgba(171,71,188,0.28)" }}>
              <div style={{ fontSize: 44, marginBottom: 18 }}>🤝</div>
              <h2 style={{ fontSize: "clamp(20px,3vw,24px)", fontWeight: 900, marginBottom: 14, color: C.white }}>Honest AI. Always.</h2>
              <p style={{ fontSize: 15, color: C.muted, lineHeight: 1.85 }}>
                We <strong style={{ color: "#f87171" }}>never fabricate</strong> experience, fake companies, or invent achievements.<br /><br />
                Resume Agent improves <strong style={{ color: C.white }}>clarity, structure, ATS compatibility, and impact</strong> — while staying 100% truthful to your real background.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ════ FINAL CTA ════ */}
      <section style={{ position: "relative", zIndex: 10, padding: "80px 20px", textAlign: "center", background: "rgba(0,0,0,0.15)" }} className="section-pad">
        <div style={{ maxWidth: 700, margin: "0 auto" }}>
          <Reveal>
            <h2 style={{ fontSize: "clamp(28px,5vw,56px)", fontWeight: 900, letterSpacing: "-0.04em", marginBottom: 20, lineHeight: 1.08 }}>
              Stop sending<br /><span className="grad-text">generic resumes</span>
            </h2>
            <p style={{ fontSize: 15, color: C.muted, marginBottom: 36 }}>Let AI tailor, critique, and optimize your resume until it's recruiter-ready.</p>
            <a href="/optimize" className="btn-orchid" style={{ padding: "17px 44px", borderRadius: 16, fontSize: 16, letterSpacing: "-0.01em" }}>
              🚀 Optimize My Resume — Free
            </a>
          </Reveal>
        </div>
      </section>

      {/* ════ PRICING ════ */}
      <section id="pricing" style={{ position: "relative", zIndex: 10, padding: "80px 20px 100px" }} className="section-pad">
        <div style={{ maxWidth: 880, margin: "0 auto", textAlign: "center" }}>
          <Reveal>
            <div className="badge" style={{ marginBottom: 18 }}>Pricing</div>
            <h2 style={{ fontSize: "clamp(26px,4vw,50px)", fontWeight: 900, letterSpacing: "-0.03em", marginBottom: 12 }}>
              Simple, <span className="grad-text">Affordable</span> Pricing
            </h2>
            <p style={{ fontSize: 15, color: C.muted, marginBottom: 10 }}>Start free. Upgrade once. Use forever.</p>
            <p style={{ fontSize: "clamp(14px,2vw,17px)", fontWeight: 700, color: C.orchidL, marginBottom: 52 }}>
              "Cheaper Than One Biryani. Better Than Hundreds of Rejections." 🍛
            </p>
          </Reveal>

          <div className="resp-grid-2" style={{ maxWidth: 780, margin: "0 auto" }}>
            {/* FREE */}
            <Reveal>
              <div className="glass-card" style={{ padding: "38px 30px", textAlign: "left", height: "100%" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "rgba(225,190,231,0.45)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Free Plan</div>
                <div style={{ fontSize: 52, fontWeight: 900, color: C.white, lineHeight: 1, marginBottom: 6 }}>₹0</div>
                <p style={{ fontSize: 13, color: "rgba(225,190,231,0.4)", marginBottom: 28 }}>1 free optimization. No card needed.</p>
                {["1 Free Resume Analysis","ATS Score Check","Resume vs JD Matching","Basic Keyword Analysis","AI Resume Critique","Limited Resume Rewrite","5 Sample Interview Questions"].map(f => (
                  <div key={f} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 11 }}>
                    <span style={{ color: "#a855f7", fontSize: 13 }}>✓</span>
                    <span style={{ fontSize: 13, color: C.orchidL }}>{f}</span>
                  </div>
                ))}
                <a href="/optimize" className="btn-ghost" style={{ display: "block", textAlign: "center", marginTop: 28, padding: "14px", borderRadius: 12, fontSize: 14 }}>🚀 Try Free</a>
              </div>
            </Reveal>

            {/* LIFETIME */}
            <Reveal delay="150ms">
              <div style={{ borderRadius: 20, padding: "38px 30px", textAlign: "left", position: "relative", overflow: "hidden", height: "100%",
                background: "linear-gradient(160deg, rgba(123,31,162,0.3) 0%, rgba(74,0,114,0.2) 50%, rgba(15,0,32,0.8) 100%)",
                border: "1px solid rgba(171,71,188,0.5)", boxShadow: "0 0 60px rgba(123,31,162,0.2)" }}>
                <div style={{ position: "absolute", top: 0, right: 0, background: "linear-gradient(135deg,#7B1FA2,#4A0072)", padding: "6px 20px", fontSize: 10, fontWeight: 800, color: C.white, borderBottomLeftRadius: 16, letterSpacing: "0.1em" }}>⭐ BEST VALUE</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.orchidL, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 14 }}>Lifetime Plan</div>
                <div style={{ lineHeight: 1, marginBottom: 6 }}>
                  <span className="grad-text" style={{ fontSize: 52, fontWeight: 900 }}>₹200</span>
                </div>
                <div style={{ fontSize: 13, color: C.orchidL, fontWeight: 600, marginBottom: 4 }}>One-Time Payment</div>
                <p style={{ fontSize: 12, color: "rgba(225,190,231,0.4)", marginBottom: 24 }}>No subscriptions. No monthly fees. Ever.</p>
                {["Unlimited Resume Optimizations","Unlimited ATS Scans","Unlimited Critic Loop Passes","AI Resume Rewriting","ATS-Friendly PDF Downloads","Job Description Matching","Unlimited Interview Questions","Resume Version History","Priority AI Processing","All Future Feature Updates"].map(f => (
                  <div key={f} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                    <span style={{ color: "#a855f7", fontSize: 13 }}>✓</span>
                    <span style={{ fontSize: 13, color: C.white, fontWeight: 500 }}>{f}</span>
                  </div>
                ))}
                <button onClick={loadAndPayRazorpay} className="btn-orchid"
                  style={{ display: "block", width: "100%", textAlign: "center", marginTop: 28, padding: "16px", borderRadius: 14, fontSize: 15, letterSpacing: "-0.01em" }}>
                  💎 Get Lifetime Access — ₹200
                </button>
                <p style={{ fontSize: 11, color: "rgba(225,190,231,0.3)", textAlign: "center", marginTop: 12 }}>
                  🔒 Secure payment via Razorpay · Pay once. Use forever.
                </p>
              </div>
            </Reveal>
          </div>

          <div style={{ marginTop: 36, display: "flex", justifyContent: "center", alignItems: "center", gap: "clamp(14px,3vw,28px)", flexWrap: "wrap" }}>
            {["🔒 SSL Secure","🇮🇳 Razorpay","⚡ Instant Access","🏦 UPI / Cards / NetBanking"].map(t => (
              <span key={t} style={{ fontSize: 12, color: "rgba(171,71,188,0.45)", fontWeight: 500 }}>{t}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ════ FOOTER ════ */}
      <footer style={{ position: "relative", zIndex: 10, borderTop: "1px solid rgba(171,71,188,0.15)", padding: "32px 20px", textAlign: "center" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 12 }}>
          <img src="/logo.png" alt="Resume Agent" style={{ height: 34, width: 34, objectFit: "contain", borderRadius: 8 }}
            onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
          <span style={{ fontWeight: 900, fontSize: 16, color: C.white }}>Resume<span style={{ color: C.orchidL }}>Agent</span></span>
        </div>
        <p style={{ fontSize: 12, color: "rgba(171,71,188,0.4)", marginBottom: 6 }}>ATS Optimization · Critic Loop AI · Resume Rewriting · Interview Prep</p>
        <p style={{ fontSize: 11, color: "rgba(171,71,188,0.25)" }}>© {new Date().getFullYear()} Resume Agent. Built for job seekers who deserve interviews.</p>
      </footer>
    </div>
  );
}
