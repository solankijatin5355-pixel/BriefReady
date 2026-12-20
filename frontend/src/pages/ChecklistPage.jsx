import React from 'react';
import { Check, CheckSquare, Copy, Quote, Save, Sparkles } from 'lucide-react';
import EmptyState from '../components/EmptyState.jsx';
import { computeMetrics } from '../utils/readiness';

export default function ChecklistPage({
  activeProject,
  hasUnsavedChanges,
  isSaving,
  onToggleChecklistItem,
  onCopyConfirmed,
  onSaveProject,
  onNavigate,
}) {
  if (!activeProject?.brief) {
    return (
      <EmptyState
        icon={CheckSquare}
        title="No confirmed checklist yet"
        description="Analyze a client request or open a saved project from History to track requirement completion."
        action={
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('new-analysis')}>
            <Sparkles size={15} /> Start New Analysis
          </button>
        }
      />
    );
  }

  const { brief } = activeProject;
  const confirmed = brief.confirmed || [];
  const metrics = computeMetrics(brief);

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Confirmed Requirements Checklist</h1>
          <p>
            Track delivery progress strictly for confirmed requirements. Items are never
            auto-marked complete.
          </p>
        </div>

        <div className="row-wrap">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onCopyConfirmed}>
            <Copy size={14} /> Copy Confirmed List
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onSaveProject}
            disabled={isSaving}
          >
            {isSaving ? <span className="spinner" /> : <Save size={14} />}
            {activeProject.id ? (hasUnsavedChanges ? 'Save Progress' : 'Saved') : 'Save Project'}
          </button>
        </div>
      </div>

      {/* Completion & Readiness Cards */}
      <div className="grid-2">
        <div className="card">
          <div className="row-between" style={{ marginBottom: 12 }}>
            <div>
              <div className="card-title">Checklist Completion</div>
              <div className="card-subtitle">
                {metrics.checklistCompleted} of {metrics.checklistTotal} confirmed requirement(s) completed
              </div>
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, color: 'var(--confirmed)' }}>
              {metrics.checklistPercent}%
            </div>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill green"
              style={{ width: `${metrics.checklistPercent}%` }}
            />
          </div>
        </div>

        <div className="card">
          <div className="row-between" style={{ marginBottom: 12 }}>
            <div>
              <div className="card-title">Overall Project Readiness</div>
              <div className="card-subtitle">
                Status: <strong>{metrics.readinessLabel}</strong> ({metrics.unclearCount} unclear, {metrics.missingCount} missing)
              </div>
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800 }}>
              {metrics.readinessScore}%
            </div>
          </div>
          <div className="progress-track">
            <div
              className={`progress-fill ${metrics.readinessTone}`}
              style={{ width: `${metrics.readinessScore}%` }}
            />
          </div>
        </div>
      </div>

      {/* Interactive Checklist */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Actionable Tasks ({confirmed.length})</div>
            <div className="card-subtitle">Click a checkbox to mark or unmark completion</div>
          </div>
        </div>

        {confirmed.length === 0 ? (
          <p className="text-sm text-muted" style={{ padding: '24px 0', textAlign: 'center' }}>
            No confirmed requirements yet. Clarify unclear/missing items with the client and add
            confirmed items in the Brief Editor.
          </p>
        ) : (
          <div className="stack-sm">
            {confirmed.map((item, idx) => {
              const isDone = Boolean(item.completed);
              return (
                <div
                  key={item.id || idx}
                  className={`checklist-row ${isDone ? 'done' : ''}`}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isDone}
                    aria-label={`Mark "${item.title}" as ${isDone ? 'incomplete' : 'completed'}`}
                    className="checklist-checkbox"
                    onClick={() => onToggleChecklistItem(item.id || idx)}
                  >
                    {isDone && <Check size={14} strokeWidth={3} />}
                  </button>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="row-between" style={{ gap: 8 }}>
                      <strong
                        style={{
                          fontSize: '0.95rem',
                          textDecoration: isDone ? 'line-through' : 'none',
                          color: isDone ? 'var(--text-muted)' : 'var(--text-primary)',
                        }}
                      >
                        {item.title}
                      </strong>
                      <span className={`badge ${isDone ? 'badge-confirmed' : 'badge-neutral'}`}>
                        {isDone ? 'Completed' : 'Pending'}
                      </span>
                    </div>
                    {item.description && (
                      <p className="text-sm text-secondary" style={{ marginTop: 4 }}>
                        {item.description}
                      </p>
                    )}
                    {item.sourceQuote && (
                      <div
                        className="text-xs text-muted row-wrap"
                        style={{ marginTop: 6, gap: 5, fontStyle: 'italic' }}
                      >
                        <Quote size={12} /> &ldquo;{item.sourceQuote}&rdquo;
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
