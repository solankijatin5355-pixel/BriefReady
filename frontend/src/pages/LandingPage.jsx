import React from 'react';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Quote,
  FileEdit,
  Download,
  ShieldCheck,
  LayoutDashboard,
} from 'lucide-react';

export default function LandingPage({ onGetStarted, onOpenDashboard, onTryExample }) {
  return (
    <div className="landing-wrap">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="row-wrap" style={{ gap: 10 }}>
            <div className="brand-mark">
              <Sparkles size={19} />
            </div>
            <div>
              <strong style={{ color: '#fff', fontFamily: 'var(--font-display)', fontSize: '1.08rem' }}>
                BriefReady
              </strong>
            </div>
          </div>

          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: '#cbd5e1' }}
              onClick={onOpenDashboard}
            >
              <LayoutDashboard size={15} /> Dashboard
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={onGetStarted}>
              Analyze a Request <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-inner">
          <div>
            <div className="hero-kicker">
              <Sparkles size={14} /> AI-Powered Requirement Clarification
            </div>
            <h1>
              Turn Vague Project Requests into{' '}
              <span className="hero-gradient-text">Clear, Actionable</span> Project Briefs.
            </h1>
            <p className="landing-hero-copy">
              Clients send emails like <em>&ldquo;Build a modern website quickly.&rdquo;</em> BriefReady
              separates <strong>Confirmed</strong> facts from <strong>Unclear</strong> phrases and{' '}
              <strong>Missing</strong> decisions — backed by verbatim source quotes so you never build
              on assumptions.
            </p>
            <div className="hero-cta-row">
              <button type="button" className="btn btn-primary btn-lg" onClick={onGetStarted}>
                Start New Analysis <ArrowRight size={18} />
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  color: '#fff',
                  borderColor: 'rgba(255,255,255,0.2)',
                }}
                onClick={onTryExample}
              >
                Try Example Request
              </button>
            </div>
          </div>

          <div className="hero-preview-card">
            <div className="row-between" style={{ marginBottom: 14 }}>
              <span style={{ fontSize: '0.78rem', color: '#94a3b8', fontWeight: 700, letterSpacing: '0.06em' }}>
                LIVE CLASSIFICATION PREVIEW
              </span>
              <span className="badge badge-blue">Evidence Verified</span>
            </div>

            <div
              style={{
                background: 'rgba(255,255,255,0.04)',
                borderRadius: 10,
                padding: '10px 12px',
                fontSize: '0.84rem',
                color: '#cbd5e1',
                fontStyle: 'italic',
                borderLeft: '3px solid #60a5fa',
              }}
            >
              &ldquo;Build a modern website with Stripe checkout quickly.&rdquo;
            </div>

            <div className="hero-preview-item" style={{ borderLeft: '3px solid #10b981' }}>
              <div className="row-between" style={{ marginBottom: 4 }}>
                <strong style={{ color: '#6ee7b7', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={14} /> CONFIRMED
                </strong>
                <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Verbatim Quote</span>
              </div>
              <div style={{ color: '#e2e8f0', fontSize: '0.86rem' }}>
                Payment integration via Stripe checkout
              </div>
              <div style={{ color: '#94a3b8', fontSize: '0.76rem', marginTop: 4 }}>
                Evidence: &ldquo;Stripe checkout&rdquo;
              </div>
            </div>

            <div className="hero-preview-item" style={{ borderLeft: '3px solid #f59e0b' }}>
              <div className="row-between" style={{ marginBottom: 4 }}>
                <strong style={{ color: '#fcd34d', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={14} /> UNCLEAR
                </strong>
                <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Needs Detail</span>
              </div>
              <div style={{ color: '#e2e8f0', fontSize: '0.86rem' }}>
                Vague aesthetic (&ldquo;modern&rdquo;) &amp; deadline (&ldquo;quickly&rdquo;)
              </div>
            </div>

            <div className="hero-preview-item" style={{ borderLeft: '3px solid #ef4444' }}>
              <div className="row-between" style={{ marginBottom: 4 }}>
                <strong style={{ color: '#fca5a5', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <XCircle size={14} /> MISSING
                </strong>
                <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Ask Client</span>
              </div>
              <div style={{ color: '#e2e8f0', fontSize: '0.86rem' }}>
                Budget, page count, content ownership &amp; hosting
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-section-head">
          <h2>Built to Eliminate Scope Creep</h2>
          <p>
            Every stage from raw client chat to signed-off technical brief — backed by real database
            persistence and strict quotation verification.
          </p>
        </div>

        <div className="grid-3">
          <div className="card card-hover">
            <div className="stat-icon green" style={{ marginBottom: 14 }}>
              <Quote size={20} />
            </div>
            <h3 style={{ fontSize: '1.08rem', marginBottom: 8 }}>Verbatim Source Evidence</h3>
            <p className="text-secondary text-sm">
              Every confirmed and unclear item is checked against the original client text on the
              backend. Fabricated quotes are automatically stripped and ungrounded claims downgraded.
            </p>
          </div>

          <div className="card card-hover">
            <div className="stat-icon blue" style={{ marginBottom: 14 }}>
              <FileEdit size={20} />
            </div>
            <h3 style={{ fontSize: '1.08rem', marginBottom: 8 }}>15-Section Editable Brief</h3>
            <p className="text-secondary text-sm">
              Edit overview, objectives, functional/non-functional requirements, timeline, budget,
              assumptions, and Definition of Done — save versions to SQLite or reset anytime.
            </p>
          </div>

          <div className="card card-hover">
            <div className="stat-icon violet" style={{ marginBottom: 14 }}>
              <Download size={20} />
            </div>
            <h3 style={{ fontSize: '1.08rem', marginBottom: 8 }}>Checklist &amp; Client Exports</h3>
            <p className="text-secondary text-sm">
              Track confirmed requirements interactively, copy client-ready clarification questions,
              download structured PDF briefs, or export complete project JSON.
            </p>
          </div>
        </div>

        <div
          className="card"
          style={{
            marginTop: 40,
            background: 'var(--navy-900)',
            color: '#fff',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
            padding: '30px 34px',
          }}
        >
          <div>
            <div className="row-wrap" style={{ gap: 8, marginBottom: 8, color: '#93c5fd', fontSize: '0.82rem', fontWeight: 700 }}>
              <ShieldCheck size={16} /> SECURE BACKEND ARCHITECTURE
            </div>
            <h3 style={{ color: '#fff', fontSize: '1.4rem', marginBottom: 6 }}>
              Ready to clarify your next client request?
            </h3>
            <p style={{ color: '#cbd5e1', fontSize: '0.92rem' }}>
              Works with OpenAI-compatible APIs — plus a clearly labeled local Demo Mode when no API key is set.
            </p>
          </div>
          <div className="row-wrap">
            <button type="button" className="btn btn-primary btn-lg" onClick={onGetStarted}>
              Launch BriefReady <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
