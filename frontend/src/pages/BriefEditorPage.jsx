import React, { useState } from 'react';
import {
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Copy,
  Download,
  FileJson,
  FileEdit,
} from 'lucide-react';
import EmptyState from '../components/EmptyState.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';

function EditableStringList({ title, sectionNumber, items = [], placeholder, onChange }) {
  const [draft, setDraft] = useState('');

  const addItem = () => {
    const val = draft.trim();
    if (!val) return;
    onChange([...items, val]);
    setDraft('');
  };

  const updateItem = (idx, value) => {
    const next = [...items];
    next[idx] = value;
    onChange(next);
  };

  const removeItem = (idx) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  return (
    <div className="card">
      <div className="row-between" style={{ marginBottom: 12 }}>
        <h3 style={{ fontSize: '0.98rem' }}>
          {sectionNumber}. {title}
        </h3>
        <span className="badge badge-neutral">{items.length} items</span>
      </div>

      {items.length === 0 && (
        <p className="text-xs text-muted" style={{ marginBottom: 10 }}>
          Not Specified — add items below if confirmed with the client.
        </p>
      )}

      <div className="stack-sm" style={{ marginBottom: 10 }}>
        {items.map((item, idx) => (
          <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              type="text"
              className="input"
              value={item}
              onChange={(e) => updateItem(idx, e.target.value)}
            />
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => removeItem(idx)}
              aria-label={`Delete ${title} item ${idx + 1}`}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <input
          type="text"
          className="input"
          placeholder={placeholder}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addItem();
            }
          }}
        />
        <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}>
          <Plus size={14} /> Add
        </button>
      </div>
    </div>
  );
}

function RequirementEditorGroup({ title, badgeClass, items = [], onChange, category }) {
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const addReq = () => {
    const t = newTitle.trim();
    if (!t) return;
    const item = {
      id: `${category.slice(0, 3)}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      title: t,
      description: newDesc.trim() || t,
      category,
      sourceQuote: null,
      quoteVerified: false,
      explanation: 'Manually added by user in Brief Editor.',
      confidence: 'high',
      completed: false,
    };
    onChange([...items, item]);
    setNewTitle('');
    setNewDesc('');
  };

  const updateField = (idx, field, val) => {
    const next = items.map((item, i) => (i === idx ? { ...item, [field]: val } : item));
    onChange(next);
  };

  const removeReq = (idx) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  return (
    <div className="card">
      <div className="row-between" style={{ marginBottom: 14 }}>
        <div className="row-wrap">
          <span className={`badge ${badgeClass}`}>{title}</span>
          <span className="text-xs text-muted">{items.length} requirement(s)</span>
        </div>
      </div>

      <div className="stack-sm" style={{ marginBottom: 14 }}>
        {items.length === 0 ? (
          <p className="text-xs text-muted">No items in this category.</p>
        ) : (
          items.map((item, idx) => (
            <div
              key={item.id || idx}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: 12,
                background: 'var(--surface)',
              }}
            >
              <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                <input
                  type="text"
                  className="input"
                  value={item.title}
                  onChange={(e) => updateField(idx, 'title', e.target.value)}
                  placeholder="Requirement title"
                  style={{ fontWeight: 600 }}
                />
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => removeReq(idx)}
                  aria-label="Remove requirement"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <textarea
                className="textarea textarea-sm"
                value={item.description || ''}
                onChange={(e) => updateField(idx, 'description', e.target.value)}
                placeholder="Description"
                style={{ minHeight: 62 }}
              />
              {item.sourceQuote && (
                <div className="text-xs text-muted" style={{ marginTop: 6, fontStyle: 'italic' }}>
                  Evidence Quote: &ldquo;{item.sourceQuote}&rdquo;
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div
        style={{
          borderTop: '1px dashed var(--border-strong)',
          paddingTop: 12,
          display: 'grid',
          gridTemplateColumns: '1fr 1.2fr auto',
          gap: 8,
          alignItems: 'center',
        }}
      >
        <input
          type="text"
          className="input"
          placeholder={`Add ${title.toLowerCase()} title…`}
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
        />
        <input
          type="text"
          className="input"
          placeholder="Short description (optional)"
          value={newDesc}
          onChange={(e) => setNewDesc(e.target.value)}
        />
        <button type="button" className="btn btn-secondary btn-sm" onClick={addReq}>
          <Plus size={14} /> Add
        </button>
      </div>
    </div>
  );
}

export default function BriefEditorPage({
  activeProject,
  hasUnsavedChanges,
  isSaving,
  onUpdateBrief,
  onSaveProject,
  onResetBrief,
  onCopyBrief,
  onExportPdf,
  onExportJson,
  onNavigate,
}) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  if (!activeProject?.brief) {
    return (
      <EmptyState
        icon={FileEdit}
        title="No project brief open for editing"
        description="Analyze a new client request or open a saved project from History to start editing."
        action={
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('new-analysis')}>
            Start New Analysis
          </button>
        }
      />
    );
  }

  const { brief } = activeProject;
  const setField = (key, val) => onUpdateBrief({ ...brief, [key]: val });

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Project Brief Editor</h1>
          <p>
            All 15 structured brief sections are editable. Changes reflect immediately in exports
            and checklists.
          </p>
        </div>

        <div className="row-wrap">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setConfirmResetOpen(true)}
            disabled={!activeProject.originalBrief}
          >
            <RotateCcw size={14} /> Reset to Generated
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onCopyBrief}>
            <Copy size={14} /> Copy Brief
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onExportJson}>
            <FileJson size={14} /> JSON
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onExportPdf}>
            <Download size={14} /> PDF
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onSaveProject}
            disabled={isSaving}
          >
            {isSaving ? <span className="spinner" /> : <Save size={14} />}
            {activeProject.id ? (hasUnsavedChanges ? 'Save Changes' : 'Saved') : 'Save to History'}
          </button>
        </div>
      </div>

      {/* Sections 1-4 & 10-11 */}
      <div className="card stack-md">
        <h3 style={{ fontSize: '1.05rem' }}>1–4. Core Project Details</h3>
        <div className="grid-2">
          <div>
            <label className="form-label" htmlFor="ed-name">1. Project Name</label>
            <input
              id="ed-name"
              type="text"
              className="input"
              value={brief.projectName || ''}
              onChange={(e) => setField('projectName', e.target.value)}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="ed-audience">4. Target Audience</label>
            <input
              id="ed-audience"
              type="text"
              className="input"
              placeholder="Not Specified"
              value={brief.targetAudience || ''}
              onChange={(e) => setField('targetAudience', e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="form-label" htmlFor="ed-overview">2. Project Overview</label>
          <textarea
            id="ed-overview"
            className="textarea textarea-sm"
            value={brief.overview || ''}
            onChange={(e) => setField('overview', e.target.value)}
          />
        </div>

        <div>
          <label className="form-label" htmlFor="ed-objective">3. Project Objective</label>
          <textarea
            id="ed-objective"
            className="textarea textarea-sm"
            value={brief.objective || ''}
            onChange={(e) => setField('objective', e.target.value)}
          />
        </div>

        <div className="grid-2">
          <div>
            <label className="form-label" htmlFor="ed-timeline">10. Timeline</label>
            <input
              id="ed-timeline"
              type="text"
              className="input"
              placeholder="Not Specified"
              value={brief.timeline || ''}
              onChange={(e) => setField('timeline', e.target.value || null)}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="ed-budget">11. Budget</label>
            <input
              id="ed-budget"
              type="text"
              className="input"
              placeholder="Not Specified"
              value={brief.budget || ''}
              onChange={(e) => setField('budget', e.target.value || null)}
            />
          </div>
        </div>
      </div>

      {/* Section 5: Requirements by classification */}
      <RequirementEditorGroup
        title="5. Confirmed Requirements"
        badgeClass="badge-confirmed"
        category="confirmed"
        items={brief.confirmed}
        onChange={(next) => setField('confirmed', next)}
      />

      <RequirementEditorGroup
        title="Unclear Requirements (Needs Clarification)"
        badgeClass="badge-unclear"
        category="unclear"
        items={brief.unclear}
        onChange={(next) => setField('unclear', next)}
      />

      <RequirementEditorGroup
        title="Missing Information"
        badgeClass="badge-missing"
        category="missing"
        items={brief.missing}
        onChange={(next) => setField('missing', next)}
      />

      {/* Sections 6-9 */}
      <div className="grid-2">
        <EditableStringList
          sectionNumber="6"
          title="Functional Requirements"
          items={brief.functionalRequirements}
          placeholder="Add functional requirement…"
          onChange={(next) => setField('functionalRequirements', next)}
        />
        <EditableStringList
          sectionNumber="7"
          title="Non-Functional Requirements"
          items={brief.nonFunctionalRequirements}
          placeholder="Add performance, security, or accessibility requirement…"
          onChange={(next) => setField('nonFunctionalRequirements', next)}
        />
        <EditableStringList
          sectionNumber="8"
          title="Technical Requirements"
          items={brief.technicalRequirements}
          placeholder="Add stack, API, or hosting requirement…"
          onChange={(next) => setField('technicalRequirements', next)}
        />
        <EditableStringList
          sectionNumber="9"
          title="Deliverables"
          items={brief.deliverables}
          placeholder="Add deliverable item…"
          onChange={(next) => setField('deliverables', next)}
        />
      </div>

      {/* Sections 12-15 */}
      <div className="grid-2">
        <EditableStringList
          sectionNumber="12"
          title="Constraints"
          items={brief.constraints}
          placeholder="Add budget, timeline, or compliance constraint…"
          onChange={(next) => setField('constraints', next)}
        />
        <EditableStringList
          sectionNumber="13"
          title="Assumptions"
          items={brief.assumptions}
          placeholder="Add working assumption to confirm…"
          onChange={(next) => setField('assumptions', next)}
        />
        <EditableStringList
          sectionNumber="14"
          title="Unresolved Decisions"
          items={brief.unresolvedDecisions}
          placeholder="Add open decision…"
          onChange={(next) => setField('unresolvedDecisions', next)}
        />
        <EditableStringList
          sectionNumber="15"
          title="Definition of Done"
          items={brief.definitionOfDone}
          placeholder="Add acceptance criterion…"
          onChange={(next) => setField('definitionOfDone', next)}
        />
      </div>

      <ConfirmModal
        open={confirmResetOpen}
        title="Reset to Generated Version?"
        message="This will discard all manual edits made to this project brief and restore the original generated version. You can still save or keep editing afterward."
        confirmLabel="Reset Brief"
        danger
        onConfirm={() => {
          onResetBrief();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
