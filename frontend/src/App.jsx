import React, { useState, useEffect, useCallback } from 'react';
import { api } from './services/api';
import { useToast } from './hooks/useToast';
import { useSettings } from './hooks/useSettings';
import { REQUEST_TEMPLATES } from './data/templates';
import {
  formatFullProjectBrief,
  formatConfirmedRequirements,
  formatClarificationQuestions,
  copyToClipboard,
  downloadJson,
} from './utils/formatBrief';
import { exportBriefToPdf } from './utils/exportPdf';

import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import ToastContainer from './components/ToastContainer.jsx';

import LandingPage from './pages/LandingPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import NewAnalysisPage from './pages/NewAnalysisPage.jsx';
import AnalysisResultsPage from './pages/AnalysisResultsPage.jsx';
import BriefEditorPage from './pages/BriefEditorPage.jsx';
import ChecklistPage from './pages/ChecklistPage.jsx';
import QuestionsPage from './pages/QuestionsPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import AboutPage from './pages/AboutPage.jsx';

export default function App() {
  const [activePage, setActivePage] = useState('landing');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [serverStatus, setServerStatus] = useState(null);
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState('');

  const [historyProjects, setHistoryProjects] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const [activeProject, setActiveProject] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [templateDraft, setTemplateDraft] = useState({ text: '', hint: '' });

  const { toasts, addToast, removeToast } = useToast();
  const { settings, updateSetting, resetSettings } = useSettings();

  const fetchStatus = useCallback(async () => {
    try {
      const status = await api.getStatus();
      setServerStatus(status);
    } catch {
      setServerStatus(null);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError('');
    try {
      const data = await api.getStats();
      setStats(data);
    } catch (err) {
      setStatsError(err.message);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchHistory = useCallback(async ({ search = '', mode = '' } = {}) => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const data = await api.listProjects({ search, mode });
      setHistoryProjects(data);
    } catch (err) {
      setHistoryError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
    fetchStats();
  }, [fetchStatus, fetchStats]);

  useEffect(() => {
    if (activePage === 'dashboard') {
      fetchStats();
    } else if (activePage === 'history') {
      fetchHistory();
    } else if (activePage === 'settings') {
      fetchStatus();
    }
  }, [activePage, fetchStats, fetchHistory, fetchStatus]);

  const handleNavigate = (page) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTryExample = () => {
    const sample = REQUEST_TEMPLATES[1]; // Rich bakery e-commerce request
    setTemplateDraft({ text: sample.text, hint: sample.hint });
    handleNavigate('new-analysis');
  };

  const handleAnalyze = async ({ rawRequest, projectHint, forceDemo }) => {
    setIsAnalyzing(true);
    setAnalyzeError('');
    try {
      const result = await api.analyzeRequest({ rawRequest, projectHint, forceDemo });
      const newProjectObj = {
        id: null,
        rawRequest,
        analysisMode: result.analysisMode,
        aiModel: result.model,
        demoNotice: result.demoNotice,
        evidenceAudit: result.evidenceAudit,
        brief: result.brief,
        originalBrief: structuredClone(result.brief),
      };

      if (settings.autoSaveAfterAnalysis) {
        const saved = await api.createProject({
          rawRequest,
          analysisMode: result.analysisMode,
          aiModel: result.model,
          brief: result.brief,
          originalBrief: result.brief,
        });
        setActiveProject({
          ...saved,
          demoNotice: result.demoNotice,
          evidenceAudit: result.evidenceAudit,
        });
        setHasUnsavedChanges(false);
        fetchStats();
        addToast(
          result.analysisMode === 'demo'
            ? 'Analysis complete (Demo Mode) and auto-saved to SQLite.'
            : 'AI analysis complete and auto-saved to SQLite.',
          'success'
        );
      } else {
        setActiveProject(newProjectObj);
        setHasUnsavedChanges(true);
        addToast(
          result.analysisMode === 'demo'
            ? 'Analysis complete in Demo Mode. Remember to save your project!'
            : 'AI analysis complete! Review evidence quotes and save your brief.',
          'success'
        );
      }

      handleNavigate('results');
    } catch (err) {
      setAnalyzeError(err.message);
      addToast(err.message, 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUpdateBrief = (updatedBrief) => {
    setActiveProject((prev) => (prev ? { ...prev, brief: updatedBrief } : prev));
    setHasUnsavedChanges(true);
  };

  const handleToggleChecklistItem = (itemId) => {
    if (!activeProject?.brief) return;
    const updatedConfirmed = (activeProject.brief.confirmed || []).map((item, idx) => {
      const matches = item.id ? item.id === itemId : idx === itemId;
      return matches ? { ...item, completed: !item.completed } : item;
    });
    handleUpdateBrief({ ...activeProject.brief, confirmed: updatedConfirmed });
  };

  const handleResetBrief = () => {
    if (!activeProject?.originalBrief) return;
    setActiveProject((prev) => ({
      ...prev,
      brief: structuredClone(prev.originalBrief),
    }));
    setHasUnsavedChanges(true);
    addToast('Project brief reset to the original generated version.', 'info');
  };

  const handleSaveProject = async () => {
    if (!activeProject?.brief) return;
    setIsSaving(true);
    try {
      if (activeProject.id) {
        const updated = await api.updateProject(activeProject.id, {
          projectName: activeProject.brief.projectName,
          rawRequest: activeProject.rawRequest,
          brief: activeProject.brief,
        });
        setActiveProject((prev) => ({
          ...updated,
          demoNotice: prev?.demoNotice || null,
          evidenceAudit: prev?.evidenceAudit || null,
        }));
        addToast('Project changes saved to SQLite.', 'success');
      } else {
        const created = await api.createProject({
          rawRequest: activeProject.rawRequest,
          analysisMode: activeProject.analysisMode || 'demo',
          aiModel: activeProject.aiModel || null,
          brief: activeProject.brief,
          originalBrief: activeProject.originalBrief || activeProject.brief,
        });
        setActiveProject((prev) => ({
          ...created,
          demoNotice: prev?.demoNotice || null,
          evidenceAudit: prev?.evidenceAudit || null,
        }));
        addToast('Project saved to SQLite history!', 'success');
      }
      setHasUnsavedChanges(false);
      fetchStats();
      fetchStatus();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenProject = async (id, targetPage = 'results') => {
    try {
      const proj = await api.getProject(id);
      setActiveProject({
        ...proj,
        demoNotice: null,
        evidenceAudit: null,
      });
      setHasUnsavedChanges(false);
      handleNavigate(targetPage);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDeleteProject = async (id) => {
    try {
      await api.deleteProject(id);
      if (activeProject?.id === id) {
        setActiveProject(null);
        setHasUnsavedChanges(false);
      }
      setHistoryProjects((prev) => prev.filter((p) => p.id !== id));
      fetchStats();
      fetchStatus();
      addToast('Project deleted from database.', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleCopyBrief = async () => {
    if (!activeProject?.brief) return;
    try {
      const text = formatFullProjectBrief(activeProject.brief, {
        includeQuotes: settings.includeSourceQuotesInExport,
        analysisMode: activeProject.analysisMode,
      });
      await copyToClipboard(text);
      addToast('Full project brief copied to clipboard!', 'success');
    } catch {
      addToast('Failed to copy to clipboard.', 'error');
    }
  };

  const handleCopyConfirmed = async () => {
    if (!activeProject?.brief) return;
    try {
      const text = formatConfirmedRequirements(
        activeProject.brief,
        settings.includeSourceQuotesInExport
      );
      await copyToClipboard(text);
      addToast('Confirmed requirements copied to clipboard!', 'success');
    } catch {
      addToast('Failed to copy confirmed requirements.', 'error');
    }
  };

  const handleCopyQuestions = async () => {
    if (!activeProject?.brief) return;
    try {
      const text = formatClarificationQuestions(activeProject.brief);
      await copyToClipboard(text);
      addToast('Clarification questions copied to clipboard!', 'success');
    } catch {
      addToast('Failed to copy clarification questions.', 'error');
    }
  };

  const handleExportPdf = () => {
    if (!activeProject?.brief) return;
    try {
      exportBriefToPdf({
        brief: activeProject.brief,
        rawRequest: activeProject.rawRequest,
        analysisMode: activeProject.analysisMode,
        includeQuotes: settings.includeSourceQuotesInExport,
      });
      addToast('Project brief PDF downloaded!', 'success');
    } catch (err) {
      addToast(`PDF export failed: ${err.message}`, 'error');
    }
  };

  const handleExportJson = () => {
    if (!activeProject?.brief) return;
    const slug = (activeProject.brief.projectName || 'brief')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    downloadJson(
      {
        exportedAt: new Date().toISOString(),
        projectId: activeProject.id || null,
        analysisMode: activeProject.analysisMode,
        aiModel: activeProject.aiModel,
        rawRequest: activeProject.rawRequest,
        brief: activeProject.brief,
      },
      `briefready-${slug || 'project'}.json`
    );
    addToast('Project JSON exported!', 'success');
  };

  // Dedicated full-screen Home / Landing Page
  if (activePage === 'landing') {
    return (
      <>
        <LandingPage
          onGetStarted={() => handleNavigate('new-analysis')}
          onOpenDashboard={() => handleNavigate('dashboard')}
          onTryExample={handleTryExample}
        />
        <ToastContainer toasts={toasts} onDismiss={removeToast} />
      </>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        currentBrief={activeProject?.brief}
        serverStatus={serverStatus}
        projectCount={stats?.totalProjects || 0}
      />

      <div className="app-main">
        <TopBar
          activePage={activePage}
          activeProject={activeProject}
          hasUnsavedChanges={hasUnsavedChanges}
          isSaving={isSaving}
          onOpenMenu={() => setSidebarOpen(true)}
          onNewAnalysis={() => {
            setTemplateDraft({ text: '', hint: '' });
            handleNavigate('new-analysis');
          }}
          onSaveProject={handleSaveProject}
          onExportPdf={handleExportPdf}
        />

        <main className="content-container">
          {activePage === 'dashboard' && (
            <DashboardPage
              stats={stats}
              loading={statsLoading}
              error={statsError}
              onNewAnalysis={() => handleNavigate('new-analysis')}
              onOpenProject={(id) => handleOpenProject(id, 'results')}
              onViewHistory={() => handleNavigate('history')}
            />
          )}

          {activePage === 'new-analysis' && (
            <NewAnalysisPage
              serverStatus={serverStatus}
              settings={settings}
              initialTemplateText={templateDraft.text}
              initialHint={templateDraft.hint}
              isAnalyzing={isAnalyzing}
              analyzeError={analyzeError}
              onAnalyze={handleAnalyze}
              onClearError={() => setAnalyzeError('')}
            />
          )}

          {activePage === 'results' && (
            <AnalysisResultsPage
              activeProject={activeProject}
              onNavigate={handleNavigate}
              onCopyBrief={handleCopyBrief}
              onCopyConfirmed={handleCopyConfirmed}
              onExportPdf={handleExportPdf}
              onExportJson={handleExportJson}
            />
          )}

          {activePage === 'editor' && (
            <BriefEditorPage
              activeProject={activeProject}
              hasUnsavedChanges={hasUnsavedChanges}
              isSaving={isSaving}
              onUpdateBrief={handleUpdateBrief}
              onSaveProject={handleSaveProject}
              onResetBrief={handleResetBrief}
              onCopyBrief={handleCopyBrief}
              onExportPdf={handleExportPdf}
              onExportJson={handleExportJson}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'checklist' && (
            <ChecklistPage
              activeProject={activeProject}
              hasUnsavedChanges={hasUnsavedChanges}
              isSaving={isSaving}
              onToggleChecklistItem={handleToggleChecklistItem}
              onCopyConfirmed={handleCopyConfirmed}
              onSaveProject={handleSaveProject}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'questions' && (
            <QuestionsPage
              activeProject={activeProject}
              onCopyQuestions={handleCopyQuestions}
              onUpdateBrief={handleUpdateBrief}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'history' && (
            <HistoryPage
              projects={historyProjects}
              loading={historyLoading}
              error={historyError}
              onSearch={fetchHistory}
              onOpenProject={handleOpenProject}
              onDeleteProject={handleDeleteProject}
              onNewAnalysis={() => handleNavigate('new-analysis')}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              serverStatus={serverStatus}
              settings={settings}
              onUpdateSetting={updateSetting}
              onResetSettings={() => {
                resetSettings();
                addToast('Preferences reset to defaults.', 'info');
              }}
              onRefreshStatus={() => {
                fetchStatus();
                addToast('Backend status refreshed.', 'info');
              }}
            />
          )}

          {activePage === 'about' && (
            <AboutPage onNewAnalysis={() => handleNavigate('new-analysis')} />
          )}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}
