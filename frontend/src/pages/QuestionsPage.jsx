import React, { useState } from 'react';
import { HelpCircle, Copy, Plus, Trash2, Check, Sparkles } from 'lucide-react';
import EmptyState from '../components/EmptyState.jsx';

export default function QuestionsPage({
  activeProject,
  onCopyQuestions,
  onUpdateBrief,
  onNavigate,
}) {
  const [newQuestion, setNewQuestion] = useState('');
  const [newPriority, setNewPriority] = useState('high');
  const [copiedJustNow, setCopiedJustNow] = useState(false);

  if (!activeProject?.brief) {
    return (
      <EmptyState
        icon={HelpCircle}
        title="No clarification questions yet"
        description="Analyze a client request first to generate targeted questions based on unclear and missing requirements."
        action={
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('new-analysis')}>
            <Sparkles size={15} /> Start New Analysis
          </button>
        }
      />
    );
  }

  const { brief } = activeProject;
  const questions = brief.clarificationQuestions || [];

  const handleCopy = async () => {
    await onCopyQuestions();
    setCopiedJustNow(true);
    setTimeout(() => setCopiedJustNow(false), 2000);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    const q = newQuestion.trim();
    if (q.length < 3) return;
    const next = [
      ...questions,
      {
        id: `qst_${Date.now()}`,
        question: q,
        reason: 'Added manually to clarify project scope.',
        priority: newPriority,
        relatedCategory: 'general',
      },
    ];
    onUpdateBrief({ ...brief, clarificationQuestions: next });
    setNewQuestion('');
  };

  const handleRemove = (idx) => {
    const next = questions.filter((_, i) => i !== idx);
    onUpdateBrief({ ...brief, clarificationQuestions: next });
  };

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Clarification Questions</h1>
          <p>
            Targeted questions derived from the unclear and missing items in{' '}
            <strong>{brief.projectName}</strong>. Ready to paste straight into an email or chat.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleCopy}
          disabled={questions.length === 0}
        >
          {copiedJustNow ? <Check size={16} /> : <Copy size={16} />}
          {copiedJustNow ? 'Copied!' : 'Copy Questions'}
        </button>
      </div>

      {/* Add custom question */}
      <form className="card" onSubmit={handleAdd}>
        <label htmlFor="custom-question" className="form-label">
          Add Custom Clarification Question
        </label>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            id="custom-question"
            type="text"
            className="input"
            style={{ flex: 1, minWidth: 240 }}
            placeholder="e.g., Will the site require multi-language support at launch?"
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
          />
          <select
            className="select"
            style={{ width: 140 }}
            value={newPriority}
            onChange={(e) => setNewPriority(e.target.value)}
            aria-label="Question priority"
          >
            <option value="high">High Priority</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <button type="submit" className="btn btn-secondary">
            <Plus size={15} /> Add Question
          </button>
        </div>
      </form>

      {/* Questions List */}
      <div className="stack-sm">
        {questions.length === 0 ? (
          <div className="card empty-state">
            <p className="text-secondary text-sm">
              No clarification questions pending — add one above if you spot another open decision.
            </p>
          </div>
        ) : (
          questions.map((item, idx) => {
            const pBadge =
              item.priority === 'high'
                ? 'badge-missing'
                : item.priority === 'medium'
                  ? 'badge-unclear'
                  : 'badge-neutral';

            const catBadge =
              item.relatedCategory === 'unclear' ? 'badge-unclear' : item.relatedCategory === 'missing' ? 'badge-missing' : 'badge-blue';

            return (
              <div key={item.id || idx} className="card card-hover" style={{ padding: '18px 20px' }}>
                <div className="row-between" style={{ alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div className="row-wrap" style={{ gap: 7, marginBottom: 8 }}>
                      <span className="badge badge-neutral">Q{idx + 1}</span>
                      <span className={`badge ${pBadge}`}>
                        {(item.priority || 'medium').toUpperCase()} PRIORITY
                      </span>
                      <span className={`badge ${catBadge}`}>
                        {item.relatedCategory === 'unclear'
                          ? 'Resolves Unclear'
                          : item.relatedCategory === 'missing'
                            ? 'Resolves Missing'
                            : 'General'}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.98rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {item.question}
                    </p>
                    {item.reason && (
                      <p className="text-xs text-muted" style={{ marginTop: 6 }}>
                        {item.reason}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleRemove(idx)}
                    aria-label={`Remove question ${idx + 1}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
