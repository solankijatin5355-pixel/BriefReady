import React from 'react';
import { Sparkles, ShieldCheck, Layers, Cpu, Database, ArrowRight } from 'lucide-react';

export default function AboutPage({ onNewAnalysis }) {
  return (
    <div className="stack-lg">
      <div
        className="card"
        style={{
          background: 'var(--gradient-navy)',
          color: '#fff',
          padding: '34px 36px',
        }}
      >
        <div className="row-wrap" style={{ gap: 10, marginBottom: 12 }}>
          <div className="brand-mark">
            <Sparkles size={20} />
          </div>
          <span style={{ color: '#93c5fd', fontWeight: 700, fontSize: '0.84rem', letterSpacing: '0.06em' }}>
            ABOUT BRIEFREADY
          </span>
        </div>
        <h1 style={{ color: '#fff', fontSize: '2rem', marginBottom: 10 }}>
          Turn Vague Project Requests into Clear, Actionable Project Briefs.
        </h1>
        <p style={{ color: '#cbd5e1', maxWidth: 720, lineHeight: 1.65 }}>
          BriefReady solves one of the most expensive problems in software freelancing and agency
          work: ambiguous client messages. By separating confirmed facts, unclear phrases, and
          missing decisions — and verifying every quotation verbatim against the original input —
          teams start projects with clarity instead of costly assumptions.
        </p>
      </div>

      <div className="grid-3">
        <div className="card">
          <div className="stat-icon green" style={{ marginBottom: 12 }}>
            <ShieldCheck size={20} />
          </div>
          <h3 style={{ fontSize: '1.05rem', marginBottom: 6 }}>Evidence-First AI</h3>
          <p className="text-sm text-secondary">
            Every confirmed or unclear requirement is audited by the backend against the exact client
            request string. Hallucinated quotes are stripped and ungrounded claims are downgraded.
          </p>
        </div>

        <div className="card">
          <div className="stat-icon blue" style={{ marginBottom: 12 }}>
            <Layers size={20} />
          </div>
          <h3 style={{ fontSize: '1.05rem', marginBottom: 6 }}>Structured 15-Section Brief</h3>
          <p className="text-sm text-secondary">
            Covers Overview, Objective, Audience, Features, Functional, Non-Functional, Technical,
            Deliverables, Timeline, Budget, Constraints, Assumptions, Unresolved Decisions, and
            Definition of Done.
          </p>
        </div>

        <div className="card">
          <div className="stat-icon violet" style={{ marginBottom: 12 }}>
            <Cpu size={20} />
          </div>
          <h3 style={{ fontSize: '1.05rem', marginBottom: 6 }}>Transparent Demo Mode</h3>
          <p className="text-sm text-secondary">
            When no API key is configured, BriefReady switches to a clearly labeled local rule-based
            parser so the full workflow remains testable without ever faking AI results.
          </p>
        </div>
      </div>

      <div className="card stack-md">
        <div className="row-wrap" style={{ gap: 8 }}>
          <Database size={18} color="var(--accent-blue)" />
          <h2 style={{ fontSize: '1.2rem' }}>Technology Stack &amp; Architecture</h2>
        </div>

        <div className="grid-2" style={{ gap: 14 }}>
          <div style={{ background: 'var(--surface)', padding: 14, borderRadius: 12, border: '1px solid var(--border)' }}>
            <strong className="text-sm">Frontend</strong>
            <p className="text-xs text-secondary" style={{ marginTop: 4 }}>
              React 18 + Vite, Modern SaaS CSS Design System, Recharts Analytics, jsPDF Export,
              Lucide Icons, Error Boundary &amp; Responsive Drawer Navigation.
            </p>
          </div>
          <div style={{ background: 'var(--surface)', padding: 14, borderRadius: 12, border: '1px solid var(--border)' }}>
            <strong className="text-sm">Backend &amp; Storage</strong>
            <p className="text-xs text-secondary" style={{ marginTop: 4 }}>
              Node.js + Express 5 REST API, Built-in SQLite (<code className="mono">node:sqlite</code>),
              Zod Schema Validation, Helmet, CORS, Rate Limiting, OpenAI-Compatible AI Integration.
            </p>
          </div>
        </div>

        <div>
          <button type="button" className="btn btn-primary" onClick={onNewAnalysis}>
            Try Analyzing a Request <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
