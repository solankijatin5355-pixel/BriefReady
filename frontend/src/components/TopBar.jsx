import React from 'react';
import { Menu, Plus, Save, Download, Check } from 'lucide-react';

const PAGE_TITLES = {
  dashboard: { title: 'Dashboard', subtitle: 'Real-time overview of your saved project briefs' },
  'new-analysis': { title: 'New Project Analysis', subtitle: 'Paste a vague client request to extract structured requirements' },
  results: { title: 'Analysis Results', subtitle: 'Confirmed, unclear, and missing requirements with source evidence' },
  editor: { title: 'Project Brief Editor', subtitle: 'Edit all 15 brief sections before saving or exporting' },
  checklist: { title: 'Confirmed Requirements Checklist', subtitle: 'Track implementation progress and project readiness' },
  questions: { title: 'Clarification Questions', subtitle: 'Send targeted questions to close scope gaps' },
  history: { title: 'Project History', subtitle: 'Search, open, edit, and manage saved projects in SQLite' },
  settings: { title: 'Settings', subtitle: 'AI backend status, export preferences, and workspace defaults' },
  about: { title: 'About BriefReady', subtitle: 'Architecture, principles, and hackathon overview' },
};

export default function TopBar({
  activePage,
  activeProject,
  hasUnsavedChanges,
  isSaving,
  onOpenMenu,
  onNewAnalysis,
  onSaveProject,
  onExportPdf,
}) {
  const meta = PAGE_TITLES[activePage] || { title: 'BriefReady', subtitle: '' };
  const isBriefPage = ['results', 'editor', 'checklist', 'questions'].includes(activePage);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="topbar-title-wrap">
          <div className="topbar-title">{meta.title}</div>
          <div className="topbar-subtitle">
            {isBriefPage && activeProject?.brief?.projectName
              ? `${activeProject.brief.projectName}${hasUnsavedChanges ? ' • Unsaved changes' : ''}`
              : meta.subtitle}
          </div>
        </div>
      </div>

      <div className="topbar-actions">
        {isBriefPage && activeProject?.brief && (
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm hide-mobile"
              onClick={onExportPdf}
            >
              <Download size={15} />
              <span>Export PDF</span>
            </button>
            <button
              type="button"
              className={`btn btn-sm ${hasUnsavedChanges ? 'btn-primary' : 'btn-secondary'}`}
              onClick={onSaveProject}
              disabled={isSaving}
            >
              {isSaving ? (
                <span className="spinner" />
              ) : hasUnsavedChanges ? (
                <Save size={15} />
              ) : (
                <Check size={15} />
              )}
              <span>
                {isSaving
                  ? 'Saving…'
                  : activeProject.id
                    ? hasUnsavedChanges
                      ? 'Save Changes'
                      : 'Saved'
                    : 'Save Project'}
              </span>
            </button>
          </>
        )}

        <button type="button" className="btn btn-navy btn-sm" onClick={onNewAnalysis}>
          <Plus size={15} />
          <span className="hide-mobile">New Brief</span>
        </button>
      </div>
    </header>
  );
}
