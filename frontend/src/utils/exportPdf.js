import { jsPDF } from 'jspdf';
import { computeMetrics } from './readiness';

const safe = (v) => (v && String(v).trim() ? String(v).trim() : 'Not Specified');

export function exportBriefToPdf({ brief, rawRequest = '', analysisMode = '', includeQuotes = true }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 46;
  const maxWidth = pageWidth - margin * 2;
  let y = 0;

  const ensureSpace = (needed = 28) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  // Top Header Banner (Dark Navy)
  doc.setFillColor(11, 21, 40);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 104, pageWidth, 4, 'F');

  doc.setTextColor(147, 197, 253);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('BRIEFREADY  •  STRUCTURED PROJECT BRIEF', margin, 34);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  const titleLines = doc.splitTextToSize(safe(brief.projectName), maxWidth);
  doc.text(titleLines[0] || 'Project Brief', margin, 62);

  const metrics = computeMetrics(brief);
  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const modeLabel = analysisMode === 'demo' ? 'Demo Mode (Heuristic)' : analysisMode === 'ai' ? 'AI Verified' : 'Edited Brief';
  doc.text(
    `Readiness: ${metrics.readinessScore}% (${metrics.readinessLabel})   |   Checklist: ${metrics.checklistCompleted}/${metrics.checklistTotal}   |   Source: ${modeLabel}`,
    margin,
    86
  );

  y = 132;

  const addSectionTitle = (label) => {
    ensureSpace(34);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(label, margin, y);
    y += 5;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(1);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addParagraph = (text, color = [51, 65, 85], fontSize = 9.5) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(safe(text), maxWidth);
    for (const line of lines) {
      ensureSpace(15);
      doc.text(line, margin, y);
      y += 13;
    }
    y += 6;
  };

  const addBulletList = (items) => {
    if (!Array.isArray(items) || items.length === 0) {
      addParagraph('Not Specified', [100, 116, 139]);
      return;
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    for (const item of items) {
      const lines = doc.splitTextToSize(`•  ${item}`, maxWidth - 8);
      for (const line of lines) {
        ensureSpace(14);
        doc.text(line, margin + 6, y);
        y += 13;
      }
      y += 2;
    }
    y += 6;
  };

  const addRequirementGroup = (items, badgeColor) => {
    if (!Array.isArray(items) || items.length === 0) {
      addParagraph('None identified.', [100, 116, 139]);
      return;
    }
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      ensureSpace(44);
      doc.setFillColor(...badgeColor);
      doc.rect(margin, y - 9, 3, 12, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      const statusPrefix = item.category === 'confirmed' ? (item.completed ? '[DONE] ' : '[ ] ') : '';
      const heading = doc.splitTextToSize(`${statusPrefix}${i + 1}. ${item.title}`, maxWidth - 12);
      for (const h of heading) {
        doc.text(h, margin + 9, y);
        y += 13;
      }
      if (item.description && item.description !== item.title) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        const descLines = doc.splitTextToSize(item.description, maxWidth - 12);
        for (const d of descLines) {
          ensureSpace(13);
          doc.text(d, margin + 9, y);
          y += 12;
        }
      }
      if (includeQuotes && item.sourceQuote) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(37, 99, 235);
        const qLines = doc.splitTextToSize(`Source Quote: "${item.sourceQuote}"`, maxWidth - 12);
        for (const q of qLines) {
          ensureSpace(12);
          doc.text(q, margin + 9, y);
          y += 11.5;
        }
      }
      y += 7;
    }
    y += 4;
  };

  if (analysisMode === 'demo') {
    ensureSpace(26);
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(253, 230, 138);
    doc.roundedRect(margin, y - 6, maxWidth, 24, 4, 4, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(146, 64, 14);
    doc.text('Demo Mode Notice: Analyzed via local heuristic parser (no live AI API key configured).', margin + 10, y + 9);
    y += 30;
  }

  addSectionTitle('1–4. Overview, Objective & Target Audience');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('PROJECT OVERVIEW', margin, y);
  y += 12;
  addParagraph(brief.overview);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('OBJECTIVE', margin, y);
  y += 12;
  addParagraph(brief.objective);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('TARGET AUDIENCE', margin, y);
  y += 12;
  addParagraph(brief.targetAudience);

  // Two-column Timeline & Budget strip
  ensureSpace(44);
  const colW = (maxWidth - 14) / 2;
  doc.setFillColor(244, 246, 251);
  doc.roundedRect(margin, y, colW, 38, 6, 6, 'F');
  doc.roundedRect(margin + colW + 14, y, colW, 38, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('TIMELINE', margin + 12, y + 14);
  doc.text('BUDGET', margin + colW + 26, y + 14);
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(doc.splitTextToSize(safe(brief.timeline), colW - 24)[0], margin + 12, y + 29);
  doc.text(doc.splitTextToSize(safe(brief.budget), colW - 24)[0], margin + colW + 26, y + 29);
  y += 56;

  addSectionTitle(`5. Confirmed Requirements (${brief.confirmed?.length || 0})`);
  addRequirementGroup(brief.confirmed, [16, 185, 129]);

  addSectionTitle(`Unclear Requirements (${brief.unclear?.length || 0})`);
  addRequirementGroup(brief.unclear, [245, 158, 11]);

  addSectionTitle(`Missing Information (${brief.missing?.length || 0})`);
  addRequirementGroup(brief.missing, [239, 68, 68]);

  addSectionTitle('6. Functional Requirements');
  addBulletList(brief.functionalRequirements);

  addSectionTitle('7. Non-Functional Requirements');
  addBulletList(brief.nonFunctionalRequirements);

  addSectionTitle('8. Technical Requirements');
  addBulletList(brief.technicalRequirements);

  addSectionTitle('9. Deliverables');
  addBulletList(brief.deliverables);

  addSectionTitle('12. Constraints');
  addBulletList(brief.constraints);

  addSectionTitle('13. Assumptions (Pending Confirmation)');
  addBulletList(brief.assumptions);

  addSectionTitle('14. Unresolved Decisions');
  addBulletList(brief.unresolvedDecisions);

  addSectionTitle('15. Definition of Done');
  addBulletList(brief.definitionOfDone);

  addSectionTitle(`Clarification Questions (${brief.clarificationQuestions?.length || 0})`);
  const qItems = (brief.clarificationQuestions || []).map(
    (q) => `[${(q.priority || 'medium').toUpperCase()}] ${q.question}`
  );
  addBulletList(qItems);

  if (rawRequest) {
    addSectionTitle('Original Client Request (Evidence Source)');
    addParagraph(rawRequest, [71, 85, 105], 8.5);
  }

  // Footer page numbers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Generated by BriefReady  •  Page ${p} of ${totalPages}`,
      pageWidth / 2,
      pageHeight - 24,
      { align: 'center' }
    );
  }

  const slug = safe(brief.projectName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  doc.save(`briefready-${slug || 'project-brief'}.pdf`);
}
