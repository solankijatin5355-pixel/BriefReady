import crypto from 'node:crypto';
import { z } from 'zod';

const makeId = (prefix) => `${prefix}_${crypto.randomUUID().slice(0, 8)}`;

const stringOrNotSpecified = (val) => {
  if (typeof val !== 'string') return 'Not Specified';
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : 'Not Specified';
};

const toStringArray = (val) => {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === 'string' ? item.trim() : String(item?.text || item?.title || '').trim()))
    .filter(Boolean);
};

export const requirementItemSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().trim().min(1, 'Requirement title is required.').max(200),
  description: z.string().trim().max(1000).optional().default(''),
  category: z.enum(['confirmed', 'unclear', 'missing']).optional(),
  sourceQuote: z.string().nullable().optional().default(null),
  quoteVerified: z.boolean().optional().default(false),
  quoteStart: z.number().int().optional().default(-1),
  quoteEnd: z.number().int().optional().default(-1),
  explanation: z.string().trim().max(1000).optional().default(''),
  confidence: z.enum(['high', 'medium', 'low']).optional().default('medium'),
  completed: z.boolean().optional().default(false),
});

export const clarificationQuestionSchema = z.object({
  id: z.string().min(1).optional(),
  question: z.string().trim().min(3).max(500),
  reason: z.string().trim().max(500).optional().default(''),
  priority: z.enum(['high', 'medium', 'low']).optional().default('medium'),
  relatedCategory: z.enum(['unclear', 'missing', 'general']).optional().default('missing'),
});

export const projectBriefSchema = z.object({
  projectName: z.string().trim().min(1).max(200),
  overview: z.string().trim().max(2000).default('Not Specified'),
  objective: z.string().trim().max(1500).default('Not Specified'),
  targetAudience: z.string().trim().max(1000).default('Not Specified'),
  confirmed: z.array(requirementItemSchema).default([]),
  unclear: z.array(requirementItemSchema).default([]),
  missing: z.array(requirementItemSchema).default([]),
  functionalRequirements: z.array(z.string().trim().max(500)).default([]),
  nonFunctionalRequirements: z.array(z.string().trim().max(500)).default([]),
  technicalRequirements: z.array(z.string().trim().max(500)).default([]),
  deliverables: z.array(z.string().trim().max(500)).default([]),
  timeline: z.string().nullable().optional().default(null),
  budget: z.string().nullable().optional().default(null),
  constraints: z.array(z.string().trim().max(500)).default([]),
  assumptions: z.array(z.string().trim().max(500)).default([]),
  unresolvedDecisions: z.array(z.string().trim().max(500)).default([]),
  definitionOfDone: z.array(z.string().trim().max(500)).default([]),
  clarificationQuestions: z.array(clarificationQuestionSchema).default([]),
});

/**
 * Safely normalizes raw JSON from an LLM (which may omit optional keys,
 * mix string arrays with object arrays, or omit IDs) into our strict Brief schema.
 */
export function normalizeAiOutput(rawJson, fallbackName = 'Untitled Project') {
  const src = rawJson && typeof rawJson === 'object' ? rawJson : {};

  const normalizeReqList = (arr, category, defaultConfidence) => {
    if (!Array.isArray(arr)) return [];
    return arr
      .map((entry) => {
        if (typeof entry === 'string') {
          const text = entry.trim();
          if (!text) return null;
          return {
            id: makeId(category.slice(0, 3)),
            title: text.slice(0, 140),
            description: text,
            category,
            sourceQuote: null,
            quoteVerified: false,
            quoteStart: -1,
            quoteEnd: -1,
            explanation:
              category === 'missing'
                ? 'This critical project detail was not provided in the client request.'
                : 'Extracted from client request.',
            confidence: defaultConfidence,
            completed: false,
          };
        }
        if (!entry || typeof entry !== 'object') return null;
        const title = String(entry.title || entry.requirement || entry.name || '').trim();
        if (!title) return null;
        const validConf = ['high', 'medium', 'low'].includes(String(entry.confidence || '').toLowerCase())
          ? String(entry.confidence).toLowerCase()
          : defaultConfidence;

        return {
          id: typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : makeId(category.slice(0, 3)),
          title: title.slice(0, 200),
          description: String(entry.description || entry.detail || title).trim().slice(0, 1000),
          category,
          sourceQuote:
            typeof entry.sourceQuote === 'string' && entry.sourceQuote.trim()
              ? entry.sourceQuote.trim()
              : typeof entry.quote === 'string' && entry.quote.trim()
                ? entry.quote.trim()
                : null,
          quoteVerified: Boolean(entry.quoteVerified),
          quoteStart: Number.isInteger(entry.quoteStart) ? entry.quoteStart : -1,
          quoteEnd: Number.isInteger(entry.quoteEnd) ? entry.quoteEnd : -1,
          explanation: String(entry.explanation || entry.reason || '').trim().slice(0, 1000),
          confidence: validConf,
          // Never auto-mark checklist items complete on generation
          completed: false,
        };
      })
      .filter(Boolean);
  };

  const normalizeQuestions = (arr) => {
    if (!Array.isArray(arr)) return [];
    return arr
      .map((entry) => {
        if (typeof entry === 'string') {
          const q = entry.trim();
          if (q.length < 3) return null;
          return {
            id: makeId('qst'),
            question: q.slice(0, 500),
            reason: 'Clarification needed to finalize project scope.',
            priority: 'medium',
            relatedCategory: 'missing',
          };
        }
        if (!entry || typeof entry !== 'object') return null;
        const q = String(entry.question || entry.text || '').trim();
        if (q.length < 3) return null;
        const priority = ['high', 'medium', 'low'].includes(String(entry.priority || '').toLowerCase())
          ? String(entry.priority).toLowerCase()
          : 'medium';
        const relatedCategory = ['unclear', 'missing', 'general'].includes(
          String(entry.relatedCategory || '').toLowerCase()
        )
          ? String(entry.relatedCategory).toLowerCase()
          : 'missing';
        return {
          id: typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : makeId('qst'),
          question: q.slice(0, 500),
          reason: String(entry.reason || entry.context || '').trim().slice(0, 500),
          priority,
          relatedCategory,
        };
      })
      .filter(Boolean);
  };

  const timelineVal =
    typeof src.timeline === 'string' && src.timeline.trim() && src.timeline.trim().toLowerCase() !== 'null'
      ? src.timeline.trim()
      : null;

  const budgetVal =
    typeof src.budget === 'string' && src.budget.trim() && src.budget.trim().toLowerCase() !== 'null'
      ? src.budget.trim()
      : null;

  const candidate = {
    projectName:
      typeof src.projectName === 'string' && src.projectName.trim()
        ? src.projectName.trim().slice(0, 200)
        : fallbackName,
    overview: stringOrNotSpecified(src.overview),
    objective: stringOrNotSpecified(src.objective),
    targetAudience: stringOrNotSpecified(src.targetAudience),
    confirmed: normalizeReqList(src.confirmed, 'confirmed', 'high'),
    unclear: normalizeReqList(src.unclear, 'unclear', 'medium'),
    missing: normalizeReqList(src.missing, 'missing', 'high'),
    functionalRequirements: toStringArray(src.functionalRequirements),
    nonFunctionalRequirements: toStringArray(src.nonFunctionalRequirements),
    technicalRequirements: toStringArray(src.technicalRequirements),
    deliverables: toStringArray(src.deliverables),
    timeline: timelineVal,
    budget: budgetVal,
    constraints: toStringArray(src.constraints),
    assumptions: toStringArray(src.assumptions),
    unresolvedDecisions: toStringArray(src.unresolvedDecisions),
    definitionOfDone: toStringArray(src.definitionOfDone),
    clarificationQuestions: normalizeQuestions(src.clarificationQuestions),
  };

  // Populate unresolvedDecisions from missing/unclear titles if LLM omitted them
  if (candidate.unresolvedDecisions.length === 0) {
    candidate.unresolvedDecisions = [
      ...candidate.missing.slice(0, 5).map((m) => `Missing: ${m.title}`),
      ...candidate.unclear.slice(0, 5).map((u) => `Clarify: ${u.title}`),
    ];
  }

  return projectBriefSchema.parse(candidate);
}

/**
 * Computes consistent project metrics from the brief object.
 */
export function computeBriefMetrics(brief) {
  const confirmed = Array.isArray(brief?.confirmed) ? brief.confirmed : [];
  const unclear = Array.isArray(brief?.unclear) ? brief.unclear : [];
  const missing = Array.isArray(brief?.missing) ? brief.missing : [];
  const questions = Array.isArray(brief?.clarificationQuestions) ? brief.clarificationQuestions : [];

  const confirmedCount = confirmed.length;
  const unclearCount = unclear.length;
  const missingCount = missing.length;
  const checklistTotal = confirmedCount;
  const checklistCompleted = confirmed.filter((item) => Boolean(item.completed)).length;

  // Readiness formula: clarity ratio (65% weight) + checklist completion (25% weight) + timeline/budget presence (10% weight)
  const totalReqs = confirmedCount + unclearCount + missingCount;
  const clarityRatio = totalReqs > 0 ? confirmedCount / totalReqs : 0;
  const checklistRatio = checklistTotal > 0 ? checklistCompleted / checklistTotal : 0;
  const hasTimeline =
    Boolean(brief?.timeline) && String(brief.timeline).toLowerCase() !== 'not specified';
  const hasBudget =
    Boolean(brief?.budget) && String(brief.budget).toLowerCase() !== 'not specified';
  const metaRatio = (hasTimeline ? 0.5 : 0) + (hasBudget ? 0.5 : 0);

  const readinessScore = Math.round(
    Math.min(100, Math.max(0, clarityRatio * 65 + checklistRatio * 25 + metaRatio * 10))
  );

  return {
    confirmedCount,
    unclearCount,
    missingCount,
    questionsCount: questions.length,
    checklistTotal,
    checklistCompleted,
    readinessScore,
  };
}

export const createProjectSchema = z.object({
  rawRequest: z.string().trim().min(10, 'Original client request is required.').max(20000),
  analysisMode: z.enum(['ai', 'demo', 'manual']).optional().default('demo'),
  aiModel: z.string().max(100).nullable().optional().default(null),
  brief: projectBriefSchema,
  originalBrief: projectBriefSchema.optional(),
});

export const updateProjectSchema = z.object({
  projectName: z.string().trim().min(1).max(200).optional(),
  rawRequest: z.string().trim().min(10).max(20000).optional(),
  brief: projectBriefSchema,
});
