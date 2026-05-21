"use client";
import ResumeDashboard from '@/components/ResumeDashboard';

export default function OptimizePage() {
  return (
    <main style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(123,31,162,0.45) 0%, transparent 60%), linear-gradient(180deg, #0F0020 0%, #07000F 100%)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Orchid glow orbs */}
      <div style={{ position: 'fixed', bottom: -200, left: -150, width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(106,27,154,0.38) 0%, transparent 70%)', filter: 'blur(80px)', pointerEvents: 'none', zIndex: 0 }} />
      <div style={{ position: 'fixed', top: '5%', right: -80, width: 380, height: 380, borderRadius: '50%', background: 'radial-gradient(circle, rgba(234,128,252,0.18) 0%, transparent 70%)', filter: 'blur(60px)', pointerEvents: 'none', zIndex: 0 }} />
      {/* Grid overlay */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', backgroundImage: 'linear-gradient(rgba(171,71,188,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(171,71,188,0.08) 1px, transparent 1px)', backgroundSize: '48px 48px' }} />

      <div style={{ position: 'relative', zIndex: 10, maxWidth: 1280, margin: '0 auto', padding: '0 24px 60px' }}>
        {/* Navbar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 0 32px' }}>
          <a href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <img src="/logo.png" alt="Resume Agent" style={{ height: 38, width: 38, objectFit: 'contain', borderRadius: 8 }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            <span style={{ fontWeight: 900, fontSize: 17, color: 'white', letterSpacing: '-0.02em' }}>
              Resume<span style={{ color: '#CE93D8' }}>Agent</span>
            </span>
          </a>
          <a href="/#pricing" style={{
            padding: '10px 20px', borderRadius: 10, border: '1px solid rgba(171,71,188,0.35)',
            color: '#CE93D8', fontSize: 13, fontWeight: 700, textDecoration: 'none',
            background: 'rgba(106,27,154,0.12)',
          }}>
            💎 Upgrade — ₹200 Lifetime
          </a>
        </div>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 44 }}>
          <h1 style={{ fontSize: 'clamp(26px,4vw,38px)', fontWeight: 900, color: 'white', marginBottom: 10, letterSpacing: '-0.03em' }}>
            AI Resume Optimizer
          </h1>
          <p style={{ color: 'rgba(225,190,231,0.6)', fontSize: 15 }}>
            Paste your resume and job description — the autonomous agent handles the rest.
          </p>
        </div>

        <ResumeDashboard />
      </div>
    </main>
  );
}
