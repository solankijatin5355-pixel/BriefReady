import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Trash2,
  FileText,
  AlertCircle,
  Info,
  ShieldCheck,
  Wand2,
} from 'lucide-react';
import { REQUEST_TEMPLATES } from '../data/templates';
import FileUpload from '../components/FileUpload';

export default function NewAnalysisPage({
  serverStatus,
  settings,
  initialTemplateText = '',
  initialHint = '',
  isAnalyzing,
  analyzeError,
  onAnalyze,
  onClearError,
}) {
  const [rawRequest, setRawRequest] = useState(initialTemplateText);
  const [projectHint, setProjectHint] = useState(initialHint);
  const [validationError, setValidationError] = useState('');
  const [useDemo, setUseDemo] = useState(Boolean(settings?.preferDemoMode));

  const maxChars = serverStatus?.maxRequestChars || 15000;
  const aiReady = Boolean(serverStatus?.aiConfigured);

  useEffect(() => {
    if (initialTemplateText) {
      setRawRequest(initialTemplateText);
      setProjectHint(initialHint || '');
      setValidationError('');
    }
  }, [initialTemplateText, initialHint]);

  const handleSubmit = (e, forceDemoOverride = null) => {
    if (e) e.preventDefault();
    const trimmed = rawRequest.trim();
    if (!trimmed) {
      setValidationError('Please paste or type a client project request before analyzing.');
      return;
    }
    if (trimmed.length < 10) {
      setValidationError('Please enter at least 10 characters so we can extract meaningful requirements.');
      return;
    }
    if (trimmed.length > maxChars) {
      setValidationError(`Request exceeds the maximum limit of ${maxChars.toLocaleString()} characters.`);
      return;
    }

    setValidationError('');
    const shouldDemo = forceDemoOverride !== null ? forceDemoOverride : (!aiReady || useDemo);
    onAnalyze({
      rawRequest: trimmed,
      projectHint: projectHint.trim(),
      forceDemo: shouldDemo,
    });
  };

  const handleClear = () => {
    setRawRequest('');
    setProjectHint('');
    setValidationError('');
    if (onClearError) onClearError();
  };

  const applyTemplate = (tpl) => {
    setRawRequest(tpl.text);
    setProjectHint(tpl.hint);
    setValidationError('');
    if (onClearError) onClearError();
  };

  const charPercent = Math.min(100, Math.round((rawRequest.length / maxChars) * 100));

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>New Project Analysis</h1>
          <p>
            Paste raw client emails, chats, or notes. BriefReady extracts confirmed, unclear, and
            missing requirements with verbatim source evidence.
          </p>
        </div>
      </div>

      {!aiReady && (
        <div className="banner banner-amber">
          <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Demo Mode Active (No AI API Key Configured):</strong> Add{' '}
            <code className="mono">OPENAI_API_KEY</code> to <code className="mono">backend/.env</code>{' '}
            to enable live LLM analysis. Until then, analysis uses our transparent local rule-based
            parser — clearly labeled as Demo Mode, with verbatim quote verification.
          </div>
        </div>
      )}

      {analyzeError && (
        <div className="banner banner-red">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <strong>Analysis Error:</strong> {analyzeError}
            {aiReady && (
              <div style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleSubmit(null, true)}
                  disabled={isAnalyzing}
                >
                  Run in Clearly Labeled Demo Mode Instead
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid-main-side">
        <form className="card stack-md" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="project-hint" className="form-label">
              Optional Project Label
            </label>
            <input
              id="project-hint"
              type="text"
              className="input"
              placeholder="e.g., Bakery Online Storefront"
              value={projectHint}
              maxLength={120}
              onChange={(e) => setProjectHint(e.target.value)}
            />
            <div className="field-hint">
              Leave blank to auto-derive the project title from the client request.
            </div>
          </div>

          <div>
            <div className="row-between" style={{ marginBottom: 6 }}>
              <label htmlFor="raw-request" className="form-label" style={{ marginBottom: 0 }}>
                Original Client Request *
              </label>
              <span
                className="text-xs"
                style={{
                  color: rawRequest.length > maxChars ? 'var(--missing)' : 'var(--text-muted)',
                  fontWeight: 600,
                }}
              >
                {rawRequest.length.toLocaleString()} / {maxChars.toLocaleString()} characters
              </span>
            </div>

            <FileUpload
              disabled={isAnalyzing}
              onText={(text) => { setRawRequest(text); setValidationError(''); }}
            />
            <textarea
              id="raw-request"
              className="textarea"
              placeholder='Paste the client email, WhatsApp/Slack message, or project inquiry here…&#10;&#10;Example: "Build a modern website quickly with online booking and contact form."'
              value={rawRequest}
              onChange={(e) => {
                setRawRequest(e.target.value);
                if (validationError) setValidationError('');
              }}
              style={{ minHeight: 260 }}
            />

            <div className="progress-track" style={{ height: 4, marginTop: 8 }}>
              <div
                className={`progress-fill ${charPercent > 90 ? 'red' : charPercent > 70 ? 'orange' : ''}`}
                style={{ width: `${charPercent}%` }}
              />
            </div>

            {validationError && <div className="field-error">{validationError}</div>}
          </div>

          {aiReady && (
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 9,
                fontSize: '0.84rem',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={useDemo}
                onChange={(e) => setUseDemo(e.target.checked)}
              />
              Use local Demo Mode parser instead of live AI ({serverStatus?.aiModel})
            </label>
          )}

          <div className="row-between" style={{ paddingTop: 6 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleClear}
              disabled={isAnalyzing || (!rawRequest && !projectHint)}
            >
              <Trash2 size={15} /> Clear Input
            </button>

            <button type="submit" className="btn btn-primary btn-lg" disabled={isAnalyzing}>
              {isAnalyzing ? (
                <>
                  <span className="spinner" /> Analyzing Request…
                </>
              ) : (
                <>
                  <Sparkles size={17} /> Analyze Request
                </>
              )}
            </button>
          </div>
        </form>

        <div className="stack-md">
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title row-wrap" style={{ gap: 7 }}>
                  <Wand2 size={16} color="var(--accent-violet)" /> Example Request Templates
                </div>
                <div className="card-subtitle">Click a template to populate the editor</div>
              </div>
            </div>
            <div className="stack-sm">
              {REQUEST_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className="template-card"
                  onClick={() => applyTemplate(tpl)}
                >
                  <div className="row-between" style={{ marginBottom: 4 }}>
                    <strong style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                      {tpl.label}
                    </strong>
                    <span className="badge badge-violet">{tpl.tag}</span>
                  </div>
                  <p
                    className="text-xs text-secondary"
                    style={{
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {tpl.text}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="card" style={{ background: 'var(--navy-900)', color: '#fff' }}>
            <div className="row-wrap" style={{ gap: 8, marginBottom: 10 }}>
              <ShieldCheck size={18} color="#34d399" />
              <strong style={{ fontSize: '0.94rem' }}>Zero-Hallucination Guarantee</strong>
            </div>
            <ul
              style={{
                margin: 0,
                paddingLeft: 18,
                color: '#cbd5e1',
                fontSize: '0.82rem',
                display: 'flex',
                flexDirection: 'column',
                gap: 7,
              }}
            >
              <li>Assumptions are never classified as confirmed requirements.</li>
              <li>Every confirmed quote is verified verbatim against your input.</li>
              <li>Unstated budgets and timelines are marked &ldquo;Not Specified&rdquo;.</li>
              <li>API keys remain strictly on the Node.js backend.</li>
            </ul>
          </div>

          <div className="card">
            <div className="row-wrap" style={{ gap: 8, marginBottom: 6 }}>
              <FileText size={16} color="var(--accent-blue)" />
              <strong className="text-sm">What gets generated?</strong>
            </div>
            <p className="text-xs text-secondary" style={{ lineHeight: 1.6 }}>
              3-way classification (Confirmed, Unclear, Missing), verified evidence quotes, full
              15-section editable brief, interactive readiness checklist, client clarification
              questions, PDF &amp; JSON exports.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
