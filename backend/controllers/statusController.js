import { env, isAiConfigured } from '../config/env.js';
import { getDashboardStats } from '../services/projectService.js';

export function getStatusHandler(_req, res, next) {
  try {
    const stats = getDashboardStats();
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        service: 'BriefReady API',
        version: '1.0.0',
        environment: env.nodeEnv,
        aiConfigured: isAiConfigured(),
        aiModel: isAiConfigured() ? env.openaiModel : null,
        maxRequestChars: env.maxRequestChars,
        database: {
          engine: 'SQLite (built-in node:sqlite)',
          totalProjects: stats.totalProjects,
        },
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
}
