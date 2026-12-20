import crypto from 'node:crypto';
import { getDb } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { computeBriefMetrics } from './schemaValidator.js';

function mapRowToProject(row, includeFull = true) {
  if (!row) return null;
  const base = {
    id: row.id,
    projectName: row.project_name,
    analysisMode: row.analysis_mode,
    aiModel: row.ai_model,
    confirmedCount: row.confirmed_count,
    unclearCount: row.unclear_count,
    missingCount: row.missing_count,
    questionsCount: row.questions_count,
    checklistTotal: row.checklist_total,
    checklistCompleted: row.checklist_completed,
    readinessScore: row.readiness_score,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

  if (!includeFull) {
    return base;
  }

  return {
    ...base,
    rawRequest: row.raw_request,
    brief: JSON.parse(row.brief_json),
    originalBrief: JSON.parse(row.original_brief_json),
  };
}

export function createProject({ rawRequest, analysisMode = 'demo', aiModel = null, brief, originalBrief }) {
  const db = getDb();
  const id = `proj_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const now = new Date().toISOString();
  const sanitizedOriginal = originalBrief || brief;
  const metrics = computeBriefMetrics(brief);

  const stmt = db.prepare(`
    INSERT INTO projects (
      id, project_name, raw_request, analysis_mode, ai_model,
      brief_json, original_brief_json,
      confirmed_count, unclear_count, missing_count, questions_count,
      checklist_total, checklist_completed, readiness_score,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    brief.projectName,
    rawRequest,
    analysisMode,
    aiModel,
    JSON.stringify(brief),
    JSON.stringify(sanitizedOriginal),
    metrics.confirmedCount,
    metrics.unclearCount,
    metrics.missingCount,
    metrics.questionsCount,
    metrics.checklistTotal,
    metrics.checklistCompleted,
    metrics.readinessScore,
    now,
    now
  );

  return getProjectById(id);
}

export function listProjects({ search = '', mode = '' } = {}) {
  const db = getDb();
  const conditions = [];
  const params = [];

  if (search && search.trim()) {
    conditions.push('(LOWER(project_name) LIKE ? OR LOWER(raw_request) LIKE ?)');
    const q = `%${search.trim().toLowerCase()}%`;
    params.push(q, q);
  }

  if (mode && ['ai', 'demo', 'manual'].includes(mode)) {
    conditions.push('analysis_mode = ?');
    params.push(mode);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `
    SELECT id, project_name, analysis_mode, ai_model,
           confirmed_count, unclear_count, missing_count, questions_count,
           checklist_total, checklist_completed, readiness_score,
           created_at, updated_at
    FROM projects
    ${whereClause}
    ORDER BY updated_at DESC
  `;

  const rows = db.prepare(sql).all(...params);
  return rows.map((row) => mapRowToProject(row, false));
}

export function getProjectById(id) {
  const db = getDb();
  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!row) {
    throw new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND');
  }
  return mapRowToProject(row, true);
}

export function updateProject(id, { projectName, rawRequest, brief }) {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) {
    throw new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND');
  }

  const updatedBrief = {
    ...brief,
    projectName: projectName || brief.projectName || existing.project_name,
  };
  const updatedRawRequest = rawRequest || existing.raw_request;
  const metrics = computeBriefMetrics(updatedBrief);
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE projects
    SET project_name = ?,
        raw_request = ?,
        brief_json = ?,
        confirmed_count = ?,
        unclear_count = ?,
        missing_count = ?,
        questions_count = ?,
        checklist_total = ?,
        checklist_completed = ?,
        readiness_score = ?,
        updated_at = ?
    WHERE id = ?
  `).run(
    updatedBrief.projectName,
    updatedRawRequest,
    JSON.stringify(updatedBrief),
    metrics.confirmedCount,
    metrics.unclearCount,
    metrics.missingCount,
    metrics.questionsCount,
    metrics.checklistTotal,
    metrics.checklistCompleted,
    metrics.readinessScore,
    now,
    id
  );

  return getProjectById(id);
}

export function deleteProject(id) {
  const db = getDb();
  const result = db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  if (result.changes === 0) {
    throw new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND');
  }
  return { deleted: true, id };
}

export function getDashboardStats() {
  const db = getDb();
  const agg = db
    .prepare(`
      SELECT
        COUNT(*) AS totalProjects,
        SUM(CASE WHEN analysis_mode IN ('ai', 'demo') THEN 1 ELSE 0 END) AS analyzedProjects,
        SUM(CASE WHEN analysis_mode = 'ai' THEN 1 ELSE 0 END) AS aiAnalyzedProjects,
        SUM(CASE WHEN analysis_mode = 'demo' THEN 1 ELSE 0 END) AS demoAnalyzedProjects,
        SUM(CASE WHEN checklist_total > 0 AND checklist_completed = checklist_total THEN 1 ELSE 0 END) AS completedChecklists,
        SUM(confirmed_count) AS totalConfirmed,
        SUM(unclear_count) AS totalUnclear,
        SUM(missing_count) AS totalMissing,
        SUM(questions_count) AS pendingClarifications,
        AVG(readiness_score) AS avgReadiness,
        SUM(checklist_completed) AS totalChecklistCompleted,
        SUM(checklist_total) AS totalChecklistItems
      FROM projects
    `)
    .get();

  const recentRows = db
    .prepare(`
      SELECT id, project_name, analysis_mode, ai_model,
             confirmed_count, unclear_count, missing_count, questions_count,
             checklist_total, checklist_completed, readiness_score,
             created_at, updated_at
      FROM projects
      ORDER BY updated_at DESC
      LIMIT 6
    `)
    .all();

  return {
    totalProjects: Number(agg?.totalProjects || 0),
    analyzedProjects: Number(agg?.analyzedProjects || 0),
    aiAnalyzedProjects: Number(agg?.aiAnalyzedProjects || 0),
    demoAnalyzedProjects: Number(agg?.demoAnalyzedProjects || 0),
    completedChecklists: Number(agg?.completedChecklists || 0),
    pendingClarifications: Number(agg?.pendingClarifications || 0),
    totalConfirmed: Number(agg?.totalConfirmed || 0),
    totalUnclear: Number(agg?.totalUnclear || 0),
    totalMissing: Number(agg?.totalMissing || 0),
    totalChecklistCompleted: Number(agg?.totalChecklistCompleted || 0),
    totalChecklistItems: Number(agg?.totalChecklistItems || 0),
    avgReadiness: Math.round(Number(agg?.avgReadiness || 0)),
    recentProjects: recentRows.map((row) => mapRowToProject(row, false)),
  };
}
