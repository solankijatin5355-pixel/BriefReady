import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

export const generalLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests from this IP. Please try again shortly.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
});

export const analyzeLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.analyzeRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Analysis rate limit reached. Please wait a few minutes before analyzing again.',
    code: 'ANALYZE_RATE_LIMIT_EXCEEDED',
  },
});
