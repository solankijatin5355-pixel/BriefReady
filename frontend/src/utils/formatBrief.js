import { computeMetrics } from './readiness';

const orNotSpecified = (value) => {
  if (!value || !String(value).trim()) return 'Not Specified';
  return String(value).trim();
};

const formatBulletList = (items, emptyLabel = 'Not Specified') => {
  if (!Array.isArray(items) || items.length === 0) return `- ${emptyLabel}`;
  return items.map((item) => `- ${item}`).join('\n');
};

export function formatConfirmedRequirements(brief, includeQuotes = true) {
  const confirmed = brief?.confirmed || [];
  if (confirmed.length === 0) {
    return 'No confirmed requirements yet.';
  }
  const lines = [`# Confirmed Requirements — ${orNotSpecified(brief.projectName)}`, ''];
  confirmed.forEach((item, idx) => {
    const status = item.completed ? '[x]' : '[ ]';
    lines.push(`${idx + 1}. ${status} **${item.title}**`);
    if (item.description && item.description !== item.title) {
      lines.push(`   ${item.description}`);
    }
    if (includeQuotes && item.sourceQuote) {
      lines.push(`   Source Quote: "${item.sourceQuote}"`);
    }
  });
  return lines.join('\n');
}

export function formatClarificationQuestions(brief) {
  const questions = brief?.clarificationQuestions || [];
  if (questions.length === 0) {
    return 'No clarification questions pending.';
  }
  const lines = [
    `Hi,`,
    '',
    `Thanks for sharing the request for **${orNotSpecified(brief.projectName)}**. Before we finalize scope, timeline, and estimate, could you please clarify the following?`,
    '',
  ];
  questions.forEach((q, idx) => {
    const priorityTag = q.priority ? `[${q.priority.toUpperCase()}] ` : '';
    lines.push(`${idx + 1}. ${priorityTag}${q.question}`);
    if (q.reason) {
      lines.push(`   _Reason: ${q.reason}_`);
    }
  });
  lines.push('', 'Looking forward to your reply so we can kick off smoothly!');
  return lines.join('\n');
}

export function formatFullProjectBrief(brief, { includeQuotes = true, analysisMode = '' } = {}) {
  if (!brief) return '';
  const metrics = computeMetrics(brief);

  const reqSection = (title, items) => {
    if (!items || items.length === 0) return `### ${title}\n- None\n`;
    const body = items
      .map((item, i) => {
        const parts = [`${i + 1}. **${item.title}** — ${item.description || 'Not Specified'}`];
        if (includeQuotes && item.sourceQuote) {
          parts.push(`   - Evidence Quote: "${item.sourceQuote}"`);
        }
        if (item.explanation) {
          parts.push(`   - Rationale: ${item.explanation}`);
        }
        return parts.join('\n');
      })
      .join('\n');
    return `### ${title}\n${body}\n`;
  };

  const modeNote =
    analysisMode === 'demo'
      ? '\n> Note: Initially generated using BriefReady Demo Mode (local rule-based parser, not a live AI model).\n'
      : '';

  return [
    `# PROJECT BRIEF: ${orNotSpecified(brief.projectName)}`,
    `Readiness Score: ${metrics.readinessScore}% (${metrics.readinessLabel}) | Checklist: ${metrics.checklistCompleted}/${metrics.checklistTotal}`,
    modeNote,
    `## 1. Project Name\n${orNotSpecified(brief.projectName)}`,
    `## 2. Project Overview\n${orNotSpecified(brief.overview)}`,
    `## 3. Project Objective\n${orNotSpecified(brief.objective)}`,
    `## 4. Target Audience\n${orNotSpecified(brief.targetAudience)}`,
    `## 5. Confirmed Features\n${reqSection('Confirmed Requirements', brief.confirmed)}`,
    `## 6. Functional Requirements\n${formatBulletList(brief.functionalRequirements)}`,
    `## 7. Non-Functional Requirements\n${formatBulletList(brief.nonFunctionalRequirements)}`,
    `## 8. Technical Requirements\n${formatBulletList(brief.technicalRequirements)}`,
    `## 9. Deliverables\n${formatBulletList(brief.deliverables)}`,
    `## 10. Timeline\n${orNotSpecified(brief.timeline)}`,
    `## 11. Budget\n${orNotSpecified(brief.budget)}`,
    `## 12. Constraints\n${formatBulletList(brief.constraints)}`,
    `## 13. Assumptions\n${formatBulletList(brief.assumptions)}`,
    `## 14. Unresolved Decisions\n${formatBulletList(brief.unresolvedDecisions)}`,
    `## 15. Definition of Done\n${formatBulletList(brief.definitionOfDone)}`,
    `## Unclear Requirements\n${reqSection('Needs Clarification', brief.unclear)}`,
    `## Missing Information\n${reqSection('Not Provided by Client', brief.missing)}`,
    `## Clarification Questions\n${formatClarificationQuestions(brief)}`,
  ].join('\n\n');
}

export async function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

export function downloadJson(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
