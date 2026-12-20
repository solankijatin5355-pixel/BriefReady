import React, { useState, useEffect } from 'react';
import {
  History,
  Search,
  FolderOpen,
  FileEdit,
  Trash2,
  Plus,
  Clock,
} from 'lucide-react';
import EmptyState from '../components/EmptyState.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import { formatRelativeDate } from '../utils/readiness';

export default function HistoryPage({
  projects,
  loading,
  error,
  onSearch,
  onOpenProject,
  onDeleteProject,
  onNewAnalysis,
}) {
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch({ search: query, mode: modeFilter });
    }, 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, modeFilter]);

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Project History</h1>
          <p>Search, open, edit, or delete previously analyzed project briefs stored in SQLite.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onNewAnalysis}>
          <Plus size={16} /> New Project Analysis
        </button>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: 38 }}
              placeholder="Search by project name or client request text…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ width: 170 }}
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            aria-label="Filter by analysis mode"
          >
            <option value="">All Modes</option>
            <option value="ai">Live AI Only</option>
            <option value="demo">Demo Mode Only</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="banner banner-red">
          <strong>Error loading project history:</strong> {error}
        </div>
      )}

      {loading ? (
        <div className="card" style={{ padding: 48, textAlign: 'center' }}>
          <div className="spinner dark" style={{ margin: '0 auto 12px' }} />
          <p className="text-sm text-secondary">Searching saved projects…</p>
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={History}
          title={query || modeFilter ? 'No matching projects found' : 'No saved projects yet'}
          description={
            query || modeFilter
              ? 'Try clearing your search query or changing the mode filter.'
              : 'Analyze a client request and click Save Project to build your project history.'
          }
          action={
            <button type="button" className="btn btn-primary" onClick={onNewAnalysis}>
              <Plus size={15} /> Create First Project
            </button>
          }
        />
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>Source</th>
                  <th>Confirmed / Unclear / Missing</th>
                  <th>Checklist</th>
                  <th>Readiness</th>
                  <th>Last Updated</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong style={{ display: 'block', color: 'var(--text-primary)' }}>
                        {p.projectName}
                      </strong>
                      <span className="text-xs text-muted mono">{p.id}</span>
                    </td>
                    <td>
                      <span className={`badge ${p.analysisMode === 'ai' ? 'badge-blue' : 'badge-unclear'}`}>
                        {p.analysisMode === 'ai' ? 'Live AI' : 'Demo Mode'}
                      </span>
                    </td>
                    <td>
                      <div className="row-wrap" style={{ gap: 5 }}>
                        <span className="badge badge-confirmed" title="Confirmed">{p.confirmedCount}</span>
                        <span className="badge badge-unclear" title="Unclear">{p.unclearCount}</span>
                        <span className="badge badge-missing" title="Missing">{p.missingCount}</span>
                      </div>
                    </td>
                    <td className="text-sm text-secondary">
                      {p.checklistCompleted}/{p.checklistTotal}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          p.readinessScore >= 75
                            ? 'badge-confirmed'
                            : p.readinessScore >= 45
                              ? 'badge-unclear'
                              : 'badge-missing'
                        }`}
                      >
                        {p.readinessScore}%
                      </span>
                    </td>
                    <td className="text-xs text-muted">
                      <span className="row-wrap" style={{ gap: 4 }}>
                        <Clock size={12} /> {formatRelativeDate(p.updatedAt)}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="row-wrap" style={{ justifyContent: 'flex-end', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onOpenProject(p.id, 'results')}
                        >
                          <FolderOpen size={14} /> Open
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onOpenProject(p.id, 'editor')}
                          title="Edit brief"
                        >
                          <FileEdit size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setPendingDelete(p)}
                          title="Delete project"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete Saved Project?"
        message={`Are you sure you want to permanently delete "${pendingDelete?.projectName}" from the SQLite database? This cannot be undone.`}
        confirmLabel="Delete Project"
        danger
        onConfirm={() => {
          const id = pendingDelete.id;
          setPendingDelete(null);
          onDeleteProject(id);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
