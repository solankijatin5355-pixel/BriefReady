export function computeMetrics(brief) {
  const confirmed = Array.isArray(brief?.confirmed) ? brief.confirmed : [];
  const unclear = Array.isArray(brief?.unclear) ? brief.unclear : [];
  const missing = Array.isArray(brief?.missing) ? brief.missing : [];
  const questions = Array.isArray(brief?.clarificationQuestions) ? brief.clarificationQuestions : [];

  const confirmedCount = confirmed.length;
  const unclearCount = unclear.length;
  const missingCount = missing.length;
  const totalReqs = confirmedCount + unclearCount + missingCount;

  const checklistTotal = confirmedCount;
  const checklistCompleted = confirmed.filter((c) => Boolean(c.completed)).length;
  const checklistPercent =
    checklistTotal > 0 ? Math.round((checklistCompleted / checklistTotal) * 100) : 0;

  const clarityRatio = totalReqs > 0 ? confirmedCount / totalReqs : 0;
  const checklistRatio = checklistTotal > 0 ? checklistCompleted / checklistTotal : 0;
  const hasTimeline = Boolean(brief?.timeline) && brief.timeline.toLowerCase() !== 'not specified';
  const hasBudget = Boolean(brief?.budget) && brief.budget.toLowerCase() !== 'not specified';
  const metaRatio = (hasTimeline ? 0.5 : 0) + (hasBudget ? 0.5 : 0);

  const readinessScore = Math.round(
    Math.min(100, Math.max(0, clarityRatio * 65 + checklistRatio * 25 + metaRatio * 10))
  );

  let readinessLabel = 'Needs Clarification';
  let readinessTone = 'red';
  if (readinessScore >= 75) {
    readinessLabel = 'Ready to Build';
    readinessTone = 'green';
  } else if (readinessScore >= 45) {
    readinessLabel = 'Partially Ready';
    readinessTone = 'orange';
  }

  return {
    confirmedCount,
    unclearCount,
    missingCount,
    totalReqs,
    questionsCount: questions.length,
    checklistTotal,
    checklistCompleted,
    checklistPercent,
    readinessScore,
    readinessLabel,
    readinessTone,
  };
}

export function formatRelativeDate(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
