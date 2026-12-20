import React from 'react';
import { Server, Database, ShieldCheck, RefreshCw, RotateCcw, KeyRound } from 'lucide-react';

export default function SettingsPage({
  serverStatus,
  settings,
  onUpdateSetting,
  onResetSettings,
  onRefreshStatus,
}) {
  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p>Inspect backend AI configuration and customize local BriefReady preferences.</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRefreshStatus}>
          <RefreshCw size={14} /> Refresh Status
        </button>
      </div>

      {/* Live Backend & AI Status */}
      <div className="grid-2">
        <div className="card stack-md">
          <div className="row-wrap" style={{ gap: 10 }}>
            <div className="stat-icon blue"><Server size={19} /></div>
            <div>
              <div className="card-title">AI Provider Status (Backend Only)</div>
              <div className="card-subtitle">Keys are never exposed to the browser</div>
            </div>
          </div>

          <div
            style={{
              background: 'var(--surface)',
              borderRadius: 12,
              padding: 14,
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              fontSize: '0.86rem',
            }}
          >
            <div className="row-between">
              <span className="text-secondary">Backend Connection</span>
              <span className={`badge ${serverStatus ? 'badge-confirmed' : 'badge-missing'}`}>
                {serverStatus ? 'Online' : 'Offline'}
              </span>
            </div>
            <div className="row-between">
              <span className="text-secondary">AI Mode</span>
              <span className={`badge ${serverStatus?.aiConfigured ? 'badge-blue' : 'badge-unclear'}`}>
                {serverStatus?.aiConfigured ? 'Live AI Configured' : 'Demo Mode (No Key)'}
              </span>
            </div>
            <div className="row-between">
              <span className="text-secondary">Active Model</span>
              <span className="mono text-xs">{serverStatus?.aiModel || 'Heuristic Demo Engine'}</span>
            </div>
            <div className="row-between">
              <span className="text-secondary">Max Input Size</span>
              <span className="mono text-xs">
                {(serverStatus?.maxRequestChars || 15000).toLocaleString()} chars
              </span>
            </div>
          </div>

          <div className="banner banner-blue" style={{ marginBottom: 0 }}>
            <KeyRound size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <div className="text-xs">
              To enable live AI analysis, copy <code className="mono">.env.example</code> to{' '}
              <code className="mono">backend/.env</code>, set{' '}
              <code className="mono">OPENAI_API_KEY</code>, and restart the backend server. Supports
              OpenAI, Groq, OpenRouter, Gemini OpenAI-compat, and Ollama endpoints.
            </div>
          </div>
        </div>

        <div className="card stack-md">
          <div className="row-wrap" style={{ gap: 10 }}>
            <div className="stat-icon green"><Database size={19} /></div>
            <div>
              <div className="card-title">Database &amp; Security</div>
              <div className="card-subtitle">Persistent local SQLite storage</div>
            </div>
          </div>

          <div
            style={{
              background: 'var(--surface)',
              borderRadius: 12,
              padding: 14,
              border: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              fontSize: '0.86rem',
            }}
          >
            <div className="row-between">
              <span className="text-secondary">Database Engine</span>
              <span className="mono text-xs">{serverStatus?.database?.engine || 'SQLite'}</span>
            </div>
            <div className="row-between">
              <span className="text-secondary">Saved Projects</span>
              <strong>{serverStatus?.database?.totalProjects ?? '—'}</strong>
            </div>
            <div className="row-between">
              <span className="text-secondary">API Environment</span>
              <span className="badge badge-neutral">{serverStatus?.environment || 'development'}</span>
            </div>
          </div>

          <div className="banner banner-green" style={{ marginBottom: 0 }}>
            <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <div className="text-xs">
              Backend enforces Helmet security headers, CORS restrictions, Zod payload validation,
              rate limiting, and verbatim evidence quote verification.
            </div>
          </div>
        </div>
      </div>

      {/* Local User Preferences */}
      <div className="card stack-md">
        <div className="row-between">
          <div>
            <div className="card-title">Workspace &amp; Export Preferences</div>
            <div className="card-subtitle">Stored locally in your browser</div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onResetSettings}>
            <RotateCcw size={14} /> Reset Defaults
          </button>
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            padding: '12px 14px',
            borderRadius: 10,
            border: '1px solid var(--border)',
            cursor: 'pointer',
          }}
        >
          <div>
            <strong className="text-sm">Include source quotes in exports</strong>
            <div className="text-xs text-muted">
              Appends verbatim client evidence quotes inside copied briefs and generated PDFs.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.includeSourceQuotesInExport}
            onChange={(e) => onUpdateSetting('includeSourceQuotesInExport', e.target.checked)}
          />
        </label>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            padding: '12px 14px',
            borderRadius: 10,
            border: '1px solid var(--border)',
            cursor: 'pointer',
          }}
        >
          <div>
            <strong className="text-sm">Auto-save newly analyzed projects to SQLite</strong>
            <div className="text-xs text-muted">
              Immediately persists every new analysis into Project History so nothing is lost.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.autoSaveAfterAnalysis}
            onChange={(e) => onUpdateSetting('autoSaveAfterAnalysis', e.target.checked)}
          />
        </label>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            padding: '12px 14px',
            borderRadius: 10,
            border: '1px solid var(--border)',
            cursor: 'pointer',
          }}
        >
          <div>
            <strong className="text-sm">Prefer Demo Mode by default</strong>
            <div className="text-xs text-muted">
              Pre-checks Demo Mode on New Analysis even when a live AI key is configured.
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.preferDemoMode}
            onChange={(e) => onUpdateSetting('preferDemoMode', e.target.checked)}
          />
        </label>
      </div>
    </div>
  );
}
