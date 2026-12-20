import {
  createProject,
  listProjects,
  getProjectById,
  updateProject,
  deleteProject,
  getDashboardStats,
} from '../services/projectService.js';

export function createProjectHandler(req, res, next) {
  try {
    const project = createProject(req.validatedBody);
    res.status(201).json({
      success: true,
      data: project,
    });
  } catch (err) {
    next(err);
  }
}

export function listProjectsHandler(req, res, next) {
  try {
    const { search = '', mode = '' } = req.query;
    const projects = listProjects({ search: String(search), mode: String(mode) });
    res.status(200).json({
      success: true,
      data: projects,
      count: projects.length,
    });
  } catch (err) {
    next(err);
  }
}

export function getProjectHandler(req, res, next) {
  try {
    const project = getProjectById(req.params.id);
    res.status(200).json({
      success: true,
      data: project,
    });
  } catch (err) {
    next(err);
  }
}

export function updateProjectHandler(req, res, next) {
  try {
    const project = updateProject(req.params.id, req.validatedBody);
    res.status(200).json({
      success: true,
      data: project,
    });
  } catch (err) {
    next(err);
  }
}

export function deleteProjectHandler(req, res, next) {
  try {
    const result = deleteProject(req.params.id);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export function getStatsHandler(_req, res, next) {
  try {
    const stats = getDashboardStats();
    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (err) {
    next(err);
  }
}
