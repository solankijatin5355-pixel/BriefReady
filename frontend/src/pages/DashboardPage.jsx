import React from 'react';
import {
  FolderKanban,
  Sparkles,
  CheckSquare,
  HelpCircle,
  Plus,
  ArrowRight,
  Clock,
  Activity,
} from 'lucide-react';
import { ReadinessBarChart, RequirementDistributionChart } from '../components/charts/ReadinessChart.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatRelativeDate } from '../utils/readiness';

export default function DashboardPage({
  stats,
  loading,
  error,
  onNewAnalysis,
  onOpenProject,
  onViewHistory,
}) {
  if (loading) {
    return (
      <div className="card" style={{ padding: 48, textAlign: 'center' }}>
        <div className="spinner dark" style={{ margin: '0 auto 14px' }} />
        <p className="text-secondary text-sm">Loading live project metrics from SQLite…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="banner banner-red">
        <div>
          <strong>Failed to load dashboard statistics:</strong> {error}
        </div>
      </div>
    );
  }

  const s = stats || {
    totalProjects: 0,
    analyzedProjects: 0,
    completedChecklists: 0,
    pendingClarifications: 0,
    totalConfirmed: 0,
    totalUnclear: 0,
    totalMissing: 0,
    avgReadiness: 0,
    recentProjects: [],
  };

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Welcome to BriefReady</h1>
          <p>Live project statistics computed directly from your SQLite database.</p>
        </div>
        <div className="row-wrap">
          <button type="button" className="btn btn-secondary" onClick={onViewHistory}>
            View All Projects
          </button>
          <button type="button" className="btn btn-primary" onClick={onNewAnalysis}>
            <Plus size={16} /> New Project Analysis
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-4">
        <div className="card stat-card card-hover">
          <div className="stat-card-top">
            <span className="stat-label">Total Projects</span>
            <div className="stat-icon blue"><FolderKanban size={19} /></div>
          </div>
          <div className="stat-value">{s.totalProjects}</div>
          <span className="stat-meta">Saved in local SQLite DB</span>
        </div>

        <div className="card stat-card card-hover">
          <div className="stat-card-top">
            <span className="stat-label">Analyzed Projects</span>
            <div className="stat-icon violet"><Sparkles size={19} /></div>
          </div>
          <div className="stat-value">{s.analyzedProjects}</div>
          <span className="stat-meta">
            {s.aiAnalyzedProjects || 0} live AI • {s.demoAnalyzedProjects || 0} demo
          </span>
        </div>

        <div className="card stat-card card-hover">
          <div className="stat-card-top">
            <span className="stat-label">Completed Checklists</span>
            <div className="stat-icon green"><CheckSquare size={19} /></div>
          </div>
          <div className="stat-value">{s.completedChecklists}</div>
          <span className="stat-meta">
            {s.totalChecklistCompleted || 0}/{s.totalChecklistItems || 0} tasks done
          </span>
        </div>

        <div className="card stat-card card-hover">
          <div className="stat-card-top">
            <span className="stat-label">Pending Clarifications</span>
            <div className="stat-icon orange"><HelpCircle size={19} /></div>
          </div>
          <div className="stat-value">{s.pendingClarifications}</div>
          <span className="stat-meta">Avg readiness: {s.avgReadiness}%</span>
        </div>
      </div>

      {/* Average Readiness Progress Banner */}
      <div className="card">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div className="row-wrap">
            <div className="stat-icon blue" style={{ width: 34, height: 34 }}>
              <Activity size={17} />
            </div>
            <div>
              <div className="card-title">Average Project Readiness</div>
              <div className="card-subtitle">
                Calculated from requirement clarity, completed checklists, and timeline/budget coverage
              </div>
            </div>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 800 }}>
            {s.avgReadiness}%
          </div>
        </div>
        <div className="progress-track">
          <div
            className={`progress-fill ${s.avgReadiness >= 75 ? 'green' : s.avgReadiness >= 45 ? 'orange' : 'red'}`}
            style={{ width: `${s.avgReadiness}%` }}
          />
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Project Readiness Comparison</div>
              <div className="card-subtitle">Readiness score (%) across your most recent briefs</div>
            </div>
          </div>
          <ReadinessBarChart projects={s.recentProjects} />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Requirement Classification Breakdown</div>
              <div className="card-subtitle">
                {s.totalConfirmed} confirmed • {s.totalUnclear} unclear • {s.totalMissing} missing
              </div>
            </div>
          </div>
          <RequirementDistributionChart
            confirmed={s.totalConfirmed}
            unclear={s.totalUnclear}
            missing={s.totalMissing}
          />
        </div>
      </div>

      {/* Recent Projects */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Recent Projects</div>
            <div className="card-subtitle">Click any project to inspect or edit its brief</div>
          </div>
          {s.recentProjects.length > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onViewHistory}>
              See all <ArrowRight size={14} />
            </button>
          )}
        </div>

        {s.recentProjects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No saved projects yet"
            description="Paste a client's vague project request, run an analysis, and save the brief to track real metrics here."
            action={
              <button type="button" className="btn btn-primary" onClick={onNewAnalysis}>
                <Sparkles size={16} /> Analyze First Request
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>Source</th>
                  <th>Confirmed / Unclear / Missing</th>
                  <th>Checklist</th>
                  <th>Readiness</th>
                  <th>Updated</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {s.recentProjects.map((proj) => (
                  <tr key={proj.id}>
                    <td>
                      <strong style={{ color: 'var(--text-primary)' }}>{proj.projectName}</strong>
                    </td>
                    <td>
                      <span className={`badge ${proj.analysisMode === 'ai' ? 'badge-blue' : 'badge-unclear'}`}>
                        {proj.analysisMode === 'ai' ? 'Live AI' : 'Demo Mode'}
                      </span>
                    </td>
                    <td>
                      <div className="row-wrap" style={{ gap: 6 }}>
                        <span className="badge badge-confirmed">{proj.confirmedCount}</span>
                        <span className="badge badge-unclear">{proj.unclearCount}</span>
                        <span className="badge badge-missing">{proj.missingCount}</span>
                      </div>
                    </td>
                    <td className="text-sm text-secondary">
                      {proj.checklistCompleted}/{proj.checklistTotal}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          proj.readinessScore >= 75
                            ? 'badge-confirmed'
                            : proj.readinessScore >= 45
                              ? 'badge-unclear'
                              : 'badge-missing'
                        }`}
                      >
                        {proj.readinessScore}%
                      </span>
                    </td>
                    <td className="text-xs text-muted">
                      <span className="row-wrap" style={{ gap: 5 }}>
                        <Clock size={12} /> {formatRelativeDate(proj.updatedAt)}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onOpenProject(proj.id)}
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
