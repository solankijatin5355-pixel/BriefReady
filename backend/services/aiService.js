import crypto from 'node:crypto';
import { env, isAiConfigured } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { normalizeAiOutput, computeBriefMetrics } from './schemaValidator.js';
import { verifyBriefEvidence } from './evidenceService.js';

const uid = (prefix) => `${prefix}_${crypto.randomUUID().slice(0, 8)}`;

const SYSTEM_PROMPT = `You are BriefReady, a senior software architect and business analyst.
Your job is to transform a vague or incomplete client project request into a strictly factual, structured JSON project brief.

CRITICAL RULES (ZERO HALLUCINATION):
1. Do NOT invent requirements, features, deadlines, budgets, target audiences, or technologies the client did not explicitly state.
2. Separate requirements strictly into:
   - "confirmed": ONLY requirements explicitly stated in the client request, WITH an EXACT VERBATIM "sourceQuote" copied character-for-character from the client request.
   - "unclear": Requirements or goals mentioned by the client that are vague, subjective, or lack sufficient detail (e.g., "modern", "fast", "clean", "scalable", "soon", "nice UI", "user-friendly"), WITH an EXACT VERBATIM "sourceQuote".
   - "missing": Important project decisions that were NOT stated at all (e.g., exact page count, target deadline, budget, content ownership, hosting/domain, design references, auth/roles, integrations, success metrics). Set "sourceQuote" to null for missing items.
3. NEVER treat an assumption as a confirmed requirement. Put reasonable open assumptions inside "assumptions" labeled clearly as needing confirmation.
4. For "timeline" and "budget", return null if NOT explicitly stated.
5. For "overview", "objective", and "targetAudience", use "Not Specified" if the client did not provide enough information.
6. Every "clarificationQuestions" item must be directly relevant to the unclear and missing items discovered in this specific client request.
7. Never fabricate quotations. If unsure of exact wording, do NOT include a quote.

Return ONLY a valid JSON object matching this exact schema:
{
  "projectName": "Short concise project title derived from the request",
  "overview": "Factual summary strictly based on what the client stated",
  "objective": "Stated goal or 'Not Specified'",
  "targetAudience": "Stated audience or 'Not Specified'",
  "confirmed": [
    {
      "title": "Short requirement title",
      "description": "What was explicitly requested",
      "sourceQuote": "exact verbatim substring from client request",
      "explanation": "Why this is confirmed",
      "confidence": "high"
    }
  ],
  "unclear": [
    {
      "title": "Short requirement title",
      "description": "What is vague or underspecified",
      "sourceQuote": "exact verbatim substring from client request",
      "explanation": "What specific detail is missing or ambiguous",
      "confidence": "medium"
    }
  ],
  "missing": [
    {
      "title": "Missing decision title",
      "description": "Why this decision matters before development begins",
      "sourceQuote": null,
      "explanation": "Not mentioned anywhere in the client request.",
      "confidence": "high"
    }
  ],
  "functionalRequirements": ["Only explicitly requested functional behaviors"],
  "nonFunctionalRequirements": ["Only explicitly requested quality/performance/security traits"],
  "technicalRequirements": ["Only explicitly stated technologies, platforms, or integrations"],
  "deliverables": ["Expected deliverables strictly tied to stated scope"],
  "timeline": null,
  "budget": null,
  "constraints": ["Only stated constraints"],
  "assumptions": ["Working assumptions that MUST be confirmed with the client"],
  "unresolvedDecisions": ["Key open decisions blocking final scope"],
  "definitionOfDone": ["Practical acceptance criteria based on clarified scope"],
  "clarificationQuestions": [
    {
      "question": "Clear, client-friendly question",
      "reason": "Which unclear or missing item this resolves",
      "priority": "high",
      "relatedCategory": "missing"
    }
  ]
}`;

function parseJsonResponse(content) {
  if (typeof content !== 'string' || !content.trim()) {
    throw new AppError('AI provider returned an empty response.', 502, 'AI_EMPTY_RESPONSE');
  }
  const cleaned = content
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // Fall through
      }
    }
    throw new AppError(
      'AI returned invalid JSON that could not be parsed. Please retry or use Demo Mode.',
      502,
      'AI_INVALID_JSON'
    );
  }
}

function splitSentences(text) {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);
}

/**
 * Transparent, deterministic rule-based analyzer used ONLY in clearly labeled Demo Mode
 * when no AI API key is configured (or when the user explicitly chooses Demo Mode).
 * Extracts real verbatim phrases from the user's text and never fabricates quotes.
 */
function runDemoAnalyzer(rawRequest, projectHint = '') {
  const sentences = splitSentences(rawRequest);
  const lower = rawRequest.toLowerCase();

  const confirmed = [];
  const unclear = [];
  const missing = [];
  const functionalRequirements = [];
  const nonFunctionalRequirements = [];
  const technicalRequirements = [];
  const deliverables = [];
  const constraints = [];
  const clarificationQuestions = [];

  const pushUniqueConfirmed = (title, description, sourceQuote, explanation, confidence = 'high') => {
    if (!confirmed.some((c) => c.title.toLowerCase() === title.toLowerCase())) {
      confirmed.push({
        id: uid('con'),
        title,
        description,
        category: 'confirmed',
        sourceQuote,
        quoteVerified: false,
        explanation,
        confidence,
        completed: false,
      });
    }
  };

  const pushUniqueUnclear = (title, description, sourceQuote, explanation, confidence = 'medium') => {
    if (!unclear.some((u) => u.title.toLowerCase() === title.toLowerCase())) {
      unclear.push({
        id: uid('unc'),
        title,
        description,
        category: 'unclear',
        sourceQuote,
        quoteVerified: false,
        explanation,
        confidence,
        completed: false,
      });
    }
  };

  const pushMissing = (title, description, question, priority = 'high') => {
    missing.push({
      id: uid('mis'),
      title,
      description,
      category: 'missing',
      sourceQuote: null,
      quoteVerified: false,
      explanation: 'Not mentioned anywhere in the client request.',
      confidence: 'high',
      completed: false,
    });
    if (question) {
      clarificationQuestions.push({
        id: uid('qst'),
        question,
        reason: `Resolves missing decision: ${title}.`,
        priority,
        relatedCategory: 'missing',
      });
    }
  };

  const findSentenceMatching = (regex) => sentences.find((s) => regex.test(s)) || null;

  // Detect budget explicitly mentioned
  let budget = null;
  const budgetMatch = rawRequest.match(
    /(?:\$|USD\s*|INR\s*|Rs\.?\s*|EUR\s*|£|₹)\s?\d[\d,.]*(?:\s*(?:k|K|lakh|lakhs|thousand|million))?(?:\s*(?:-|to)\s*(?:\$|USD\s*|INR\s*|Rs\.?\s*|EUR\s*|£|₹)?\s?\d[\d,.]*(?:\s*(?:k|K|lakh|lakhs|thousand|million))?)?/i
  );
  if (budgetMatch) {
    budget = budgetMatch[0].trim();
    const sent = findSentenceMatching(new RegExp(budget.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')) || budget;
    pushUniqueConfirmed(
      'Explicit Budget Stated',
      `Client mentioned a budget of ${budget}.`,
      sent,
      'A specific monetary figure was explicitly stated in the request.',
      'high'
    );
    constraints.push(`Budget constraint: ${budget}`);
  } else {
    pushMissing(
      'Project Budget & Payment Terms',
      'No budget range or billing preference is defined, making scope prioritization difficult.',
      'What is your target budget range for this project, and do you prefer fixed-price or milestone billing?',
      'high'
    );
  }

  // Detect explicit timeline / deadline
  let timeline = null;
  const timelineMatch = rawRequest.match(
    /\b(?:within|in|by|before|deadline(?:\s+is)?|launch(?:\s+by|\s+in)?|deliver(?:\s+by|\s+in)?)\s+(?:\d+\s+(?:days?|weeks?|months?)|next\s+(?:week|month|quarter)|[A-Z][a-z]+\s+\d{1,2}(?:st|nd|rd|th)?(?:\s*,?\s*\d{4})?)\b/i
  );
  if (timelineMatch) {
    timeline = timelineMatch[0].trim();
    const sent = findSentenceMatching(new RegExp(timeline.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')) || timeline;
    pushUniqueConfirmed(
      'Timeline / Deadline Mentioned',
      `Client referenced delivery window: "${timeline}".`,
      sent,
      'A concrete delivery timeframe appears explicitly in the request.',
      'high'
    );
    constraints.push(`Timeline constraint: ${timeline}`);
  } else {
    const urgentMatch = rawRequest.match(/\b(quickly|asap|urgent|urgently|fast|soon|right away|immediately)\b/i);
    if (urgentMatch) {
      const sent = findSentenceMatching(/\b(quickly|asap|urgent|urgently|fast|soon|right away|immediately)\b/i) || urgentMatch[0];
      pushUniqueUnclear(
        'Vague Delivery Timeline',
        `Client used "${urgentMatch[0]}" without providing a concrete launch date or milestone schedule.`,
        sent,
        'Urgency is expressed qualitatively, not as a verifiable calendar date.',
        'medium'
      );
      clarificationQuestions.push({
        id: uid('qst'),
        question: `You mentioned needing this "${urgentMatch[0]}". What is the exact target launch date or deadline?`,
        reason: 'Converts a vague urgency phrase into an actionable schedule.',
        priority: 'high',
        relatedCategory: 'unclear',
      });
    } else {
      pushMissing(
        'Target Deadline & Milestones',
        'No expected completion date, launch event, or phased rollout timeline was provided.',
        'What is your expected delivery date or target launch milestone?',
        'high'
      );
    }
  }

  // Detect explicit project type / core features
  const featureRules = [
    {
      regex: /\b(website|web\s*app|web\s*application|landing\s*page|portfolio|site)\b/i,
      title: 'Web Platform / Website',
      desc: 'Client explicitly requested a web-based product or website.',
      deliv: 'Live, deployable website / web application',
      tech: 'Web frontend (HTML/CSS/JS — framework to be confirmed)',
    },
    {
      regex: /\b(mobile\s*app|ios|android|flutter|react\s*native)\b/i,
      title: 'Mobile Application Scope',
      desc: 'Client explicitly requested mobile app development.',
      deliv: 'Mobile application build(s)',
      tech: 'Mobile platform (iOS/Android target to be confirmed)',
    },
    {
      regex: /\b(e-?commerce|online\s*store|shop|cart|checkout|products?\s*page)\b/i,
      title: 'E-Commerce / Storefront Functionality',
      desc: 'Client requested selling products or storefront capabilities.',
      func: 'Product catalog, cart, and checkout flow (details pending clarification)',
      deliv: 'Online store interface and order workflow',
    },
    {
      regex: /\b(payment|stripe|paypal|razorpay|billing|subscription|checkout)\b/i,
      title: 'Payment Processing Integration',
      desc: 'Client mentioned payment or billing support.',
      func: 'Payment gateway integration for customer transactions',
      tech: 'Payment provider integration (provider/currency to confirm)',
    },
    {
      regex: /\b(login|sign\s*up|auth|authentication|accounts?|user\s*profiles?)\b/i,
      title: 'User Authentication & Accounts',
      desc: 'Client explicitly requested user accounts or login capability.',
      func: 'User registration, sign-in, and account access',
      tech: 'Authentication & session management',
    },
    {
      regex: /\b(dashboard|admin\s*panel|analytics|reporting|cms)\b/i,
      title: 'Dashboard / Admin Interface',
      desc: 'Client explicitly mentioned a dashboard, admin panel, or CMS.',
      func: 'Management dashboard for viewing or updating data',
      deliv: 'Admin/dashboard screens',
    },
    {
      regex: /\b(booking|appointment|calendar|schedule|reservation)\b/i,
      title: 'Booking / Scheduling Flow',
      desc: 'Client requested booking or appointment scheduling features.',
      func: 'Appointment or reservation scheduling interface',
    },
    {
      regex: /\b(contact\s*form|inquiry\s*form|lead\s*form|email\s*notifications?)\b/i,
      title: 'Contact / Lead Capture Form',
      desc: 'Client requested a contact or inquiry form.',
      func: 'Form submission and notification workflow',
    },
    {
      regex: /\b(blog|articles?|news\s*section)\b/i,
      title: 'Blog / Content Section',
      desc: 'Client requested a blog or publishing area.',
      func: 'Blog listing and article detail pages',
    },
    {
      regex: /\b(responsive|mobile[- ]friendly|tablet)\b/i,
      title: 'Responsive Design Requirement',
      desc: 'Client explicitly requested mobile-friendly or responsive layout support.',
      nonFunc: 'Responsive UI across desktop, tablet, and mobile viewports',
    },
    {
      regex: /\b(seo|search\s*engine)\b/i,
      title: 'SEO Consideration',
      desc: 'Client mentioned search engine optimization.',
      nonFunc: 'SEO-ready page metadata, semantic HTML, and sitemap basics',
    },
  ];

  for (const rule of featureRules) {
    const sent = findSentenceMatching(rule.regex);
    if (sent) {
      pushUniqueConfirmed(
        rule.title,
        rule.desc,
        sent,
        'Explicitly referenced by the client in the original request.',
        'high'
      );
      if (rule.func) functionalRequirements.push(rule.func);
      if (rule.nonFunc) nonFunctionalRequirements.push(rule.nonFunc);
      if (rule.tech) technicalRequirements.push(rule.tech);
      if (rule.deliv) deliverables.push(rule.deliv);
    }
  }

  // Detect explicit technologies named by client
  const techNames = [
    'React', 'Next.js', 'Vue', 'Angular', 'Node.js', 'Express', 'Python', 'Django',
    'Flask', 'FastAPI', 'WordPress', 'Shopify', 'Webflow', 'Firebase', 'Supabase',
    'MongoDB', 'PostgreSQL', 'MySQL', 'SQLite', 'Stripe', 'Razorpay', 'PayPal',
    'Tailwind', 'AWS', 'Vercel', 'Figma',
  ];
  for (const tech of techNames) {
    const rx = new RegExp(`\\b${tech.replace('.', '\\.')}\\b`, 'i');
    const sent = findSentenceMatching(rx);
    if (sent) {
      technicalRequirements.push(`Client referenced ${tech}`);
      pushUniqueConfirmed(
        `Technology Reference: ${tech}`,
        `Client explicitly mentioned ${tech} in the request.`,
        sent,
        'Named directly in the client text.',
        'high'
      );
    }
  }

  // Detect vague / subjective phrases -> UNCLEAR
  const vaguePatterns = [
    {
      regex: /\b(modern|sleek|minimal|clean|beautiful|stunning|cool|professional|premium|attractive)\b/i,
      title: 'Subjective Visual / Design Direction',
      desc: 'Aesthetic goals were described subjectively without brand guidelines or visual references.',
      explanation: 'Design adjectives differ widely between stakeholders; reference sites or brand assets are needed.',
      question: 'Do you have 2–3 reference websites, brand colors, logos, or Figma designs showing the style you want?',
    },
    {
      regex: /\b(simple|easy\s+to\s+use|user[- ]friendly|intuitive)\b/i,
      title: 'Undefined Usability Scope',
      desc: 'Client requested an easy/simple experience without specifying key user journeys.',
      explanation: 'Usability expectations must be tied to specific personas and core flows.',
      question: 'Who are the primary users, and what are the top 3 actions they should be able to complete effortlessly?',
    },
    {
      regex: /\b(scalable|secure|high\s+performance|fast\s+loading|reliable)\b/i,
      title: 'Unquantified Non-Functional Targets',
      desc: 'Quality attributes like performance, scalability, or security lack measurable targets.',
      explanation: 'Expected traffic volume, compliance requirements, and latency SLAs are not defined.',
      question: 'What expected user/traffic volume and security or compliance requirements should the solution support?',
    },
    {
      regex: /\b(like\s+uber|like\s+amazon|like\s+airbnb|like\s+netflix|similar\s+to)\b/i,
      title: 'Broad Reference Comparison',
      desc: 'Client referenced an existing large platform without narrowing down MVP features.',
      explanation: 'Full parity with mature platforms is rarely intended for an initial release.',
      question: 'Which exact features from the referenced product are essential for version 1, and what can wait for later?',
    },
  ];

  for (const vp of vaguePatterns) {
    const sent = findSentenceMatching(vp.regex);
    if (sent) {
      pushUniqueUnclear(vp.title, vp.desc, sent, vp.explanation, 'medium');
      clarificationQuestions.push({
        id: uid('qst'),
        question: vp.question,
        reason: `Clarifies "${vp.title}" identified in client text.`,
        priority: 'medium',
        relatedCategory: 'unclear',
      });
    }
  }

  // Fallback confirmed item if input had valid content but didn't hit our keyword list
  if (confirmed.length === 0 && sentences.length > 0) {
    pushUniqueUnclear(
      'Broad / Unstructured Project Request',
      'The client request contains limited concrete technical or functional details.',
      sentences[0],
      'Request is too high-level to classify specific deliverables as confirmed.',
      'low'
    );
    clarificationQuestions.push({
      id: uid('qst'),
      question: 'Could you outline the primary problem this project solves and list the core features or pages required for launch?',
      reason: 'Establishes baseline scope from a vague initial request.',
      priority: 'high',
      relatedCategory: 'unclear',
    });
  }

  // Standard missing checks
  const hasPageCount = /\b\d+\s*(?:pages?|screens?|views?)\b/i.test(rawRequest);
  if (!hasPageCount && /\b(website|web\s*app|site|app|portfolio|store)\b/i.test(lower)) {
    pushMissing(
      'Exact Pages / Screens Count',
      'The request does not list which pages or screens must be designed and built.',
      'How many pages or screens are required (e.g., Home, About, Services, Contact, Dashboard)?',
      'high'
    );
  }

  if (!/\b(copy|content|text|images|photos|assets|we will provide|i will send|i have)\b/i.test(lower)) {
    pushMissing(
      'Content & Asset Ownership',
      'It is unclear who will supply final copywriting, images, logos, and product data.',
      'Who will provide the written content, images, logo, and branding assets?',
      'high'
    );
  }

  if (!/\b(responsive|mobile[- ]friendly|mobile\s*app|ios|android)\b/i.test(lower)) {
    pushMissing(
      'Mobile & Device Responsiveness',
      'The client did not explicitly specify desktop-only vs. responsive mobile/tablet support.',
      'Is mobile and tablet responsiveness required for all pages, and are specific browsers targeted?',
      'medium'
    );
  }

  if (!/\b(audience|customers?|users?|students?|businesses?|b2b|b2c|clients?|patients?|visitors?)\b/i.test(lower)) {
    pushMissing(
      'Target Audience Definition',
      'Target end-users or customer segments were not specified.',
      'Who is the target audience for this project?',
      'medium'
    );
  }

  if (!/\b(hosting|domain|deploy|aws|vercel|netlify|server|cloud|cpanel)\b/i.test(lower)) {
    pushMissing(
      'Hosting, Domain & Deployment Setup',
      'No deployment environment, domain ownership, or ongoing maintenance responsibility is stated.',
      'Do you already have a domain and hosting provider, or should deployment setup be included?',
      'low'
    );
  }

  // Derive a clean project name
  let projectName = (projectHint || '').trim();
  if (!projectName) {
    if (/\be-?commerce|online\s*store|shop\b/i.test(lower)) projectName = 'E-Commerce Storefront Project';
    else if (/\bportfolio\b/i.test(lower)) projectName = 'Portfolio Website Project';
    else if (/\bmobile\s*app|ios|android\b/i.test(lower)) projectName = 'Mobile App Project';
    else if (/\bdashboard|admin\s*panel|saas\b/i.test(lower)) projectName = 'Web Dashboard / SaaS Project';
    else if (/\bbooking|appointment\b/i.test(lower)) projectName = 'Booking & Scheduling Web Project';
    else if (/\blanding\s*page\b/i.test(lower)) projectName = 'Landing Page Project';
    else if (/\bwebsite|site\b/i.test(lower)) projectName = 'Website Development Project';
    else projectName = 'Client Project Brief (Draft)';
  }

  const targetAudienceMatch = rawRequest.match(
    /\b(?:for|targeting|aimed\s+at)\s+([a-z0-9\s,&-]{3,50}?)(?=[.,;\n]|$)/i
  );

  const brief = normalizeAiOutput(
    {
      projectName,
      overview: `Preliminary analysis generated in Demo Mode from the client's original ${rawRequest.length}-character request. Review unclear and missing items before finalizing scope.`,
      objective: sentences[0] || 'Not Specified',
      targetAudience: targetAudienceMatch ? targetAudienceMatch[1].trim() : 'Not Specified',
      confirmed,
      unclear,
      missing,
      functionalRequirements,
      nonFunctionalRequirements,
      technicalRequirements,
      deliverables: deliverables.length > 0 ? deliverables : [],
      timeline,
      budget,
      constraints,
      assumptions: [
        'Demo Mode heuristic parsing was used because no live AI API key is configured. Verify every classification carefully.',
        'Final architecture, integrations, and maintenance scope require client sign-off.',
      ],
      unresolvedDecisions: [
        ...missing.map((m) => `Missing: ${m.title}`),
        ...unclear.map((u) => `Unclear: ${u.title}`),
      ],
      definitionOfDone: [
        'All confirmed requirements are implemented and approved against client feedback.',
        'All open clarification questions are answered and documented in the final brief.',
        'Deliverables are tested on agreed target devices and browsers.',
      ],
      clarificationQuestions,
    },
    projectName
  );

  return brief;
}

async function callOpenAiCompatible(rawRequest, projectHint = '') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.aiTimeoutMs);

  try {
    const userPrompt = projectHint
      ? `Optional user project label: ${projectHint}\n\nORIGINAL CLIENT REQUEST (quote ONLY verbatim substrings from below):\n"""\n${rawRequest}\n"""`
      : `ORIGINAL CLIENT REQUEST (quote ONLY verbatim substrings from below):\n"""\n${rawRequest}\n"""`;

    const endpoint = `${env.openaiBaseUrl}/chat/completions`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.openaiApiKey}`,
      },
      body: JSON.stringify({
        model: env.openaiModel,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      let message = `AI provider returned HTTP ${response.status}.`;
      try {
        const parsed = JSON.parse(errorText);
        if (parsed?.error?.message) {
          message = `AI provider error: ${parsed.error.message}`;
        }
      } catch {
        // Ignore non-JSON error body
      }
      throw new AppError(message, response.status === 429 ? 429 : 502, 'AI_PROVIDER_ERROR');
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    const rawJson = parseJsonResponse(content);
    return normalizeAiOutput(rawJson, projectHint || 'Analyzed Client Project');
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new AppError(
        'AI analysis timed out. Please retry with a shorter request or try Demo Mode.',
        504,
        'AI_TIMEOUT'
      );
    }
    if (err instanceof AppError) throw err;
    throw new AppError(
      'Unable to reach the configured AI provider. Check backend network settings and API configuration.',
      502,
      'AI_NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function analyzeClientRequest({ rawRequest, projectHint = '', forceDemo = false }) {
  const aiReady = isAiConfigured();
  const useDemo = forceDemo || !aiReady;

  const rawBrief = useDemo
    ? runDemoAnalyzer(rawRequest, projectHint)
    : await callOpenAiCompatible(rawRequest, projectHint);

  // Strictly verify every sourceQuote against the original client text
  const { brief, evidenceAudit } = verifyBriefEvidence(rawBrief, rawRequest);
  const metrics = computeBriefMetrics(brief);

  return {
    analysisMode: useDemo ? 'demo' : 'ai',
    model: useDemo ? 'BriefReady Heuristic Demo Engine (no AI key)' : env.openaiModel,
    demoNotice: useDemo
      ? aiReady
        ? 'Demo Mode was manually selected. Results come from local rule-based parsing, not a live AI model.'
        : 'OPENAI_API_KEY is not configured on the backend. Running in clearly labeled Demo Mode using local rule-based parsing — no fake AI claims.'
      : null,
    brief,
    evidenceAudit,
    metrics,
  };
}
