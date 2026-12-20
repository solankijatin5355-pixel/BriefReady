import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

export const analyzeRequestSchema = z.object({
  rawRequest: z
    .string({ required_error: 'Client request text is required.' })
    .trim()
    .min(10, 'Please enter at least 10 characters describing the client request.')
    .max(
      env.maxRequestChars,
      `Client request exceeds the maximum limit of ${env.maxRequestChars.toLocaleString()} characters.`
    ),
  projectHint: z.string().trim().max(120).optional().default(''),
  forceDemo: z.boolean().optional().default(false),
});

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      return next(
        new AppError(
          firstIssue?.message || 'Invalid request payload.',
          400,
          'VALIDATION_ERROR',
          result.error.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
          }))
        )
      );
    }
    req.validatedBody = result.data;
    return next();
  };
}

export function validateProjectId(req, _res, next) {
  const { id } = req.params;
  if (!id || !/^[a-zA-Z0-9_-]{6,64}$/.test(id)) {
    return next(new AppError('Invalid project ID format.', 400, 'INVALID_ID'));
  }
  return next();
}
