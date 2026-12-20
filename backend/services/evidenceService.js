/**
 * Normalizes quotes, dashes, and whitespace while keeping a character index map
 * back to the original client request string so we can return the EXACT verbatim slice.
 */
function buildNormalizedIndex(text) {
  let normalized = '';
  const origStartMap = [];
  let prevWasSpace = false;

  for (let i = 0; i < text.length; i++) {
    let ch = text[i];

    // Normalize smart quotes and dashes for matching
    if (ch === '\u2018' || ch === '\u2019') ch = "'";
    else if (ch === '\u201C' || ch === '\u201D') ch = '"';
    else if (ch === '\u2013' || ch === '\u2014') ch = '-';
    else if (/\s/.test(ch)) ch = ' ';

    if (ch === ' ') {
      if (prevWasSpace || normalized.length === 0) continue;
      prevWasSpace = true;
    } else {
      prevWasSpace = false;
    }

    normalized += ch.toLowerCase();
    origStartMap.push(i);
  }

  return { normalized: normalized.trimEnd(), origStartMap };
}

function normalizeQuery(str) {
  return String(str || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Finds the exact verbatim substring in `originalText` matching `candidateQuote`.
 * Returns { verified, exactQuote, startIndex, endIndex } or { verified: false, exactQuote: null }.
 */
export function findExactQuote(originalText, candidateQuote) {
  if (!originalText || !candidateQuote || typeof candidateQuote !== 'string') {
    return { verified: false, exactQuote: null, startIndex: -1, endIndex: -1 };
  }

  const trimmed = candidateQuote.trim().replace(/^["'\u201C\u201D]+|["'\u201C\u201D]+$/g, '').trim();
  if (trimmed.length < 2) {
    return { verified: false, exactQuote: null, startIndex: -1, endIndex: -1 };
  }

  // Fast direct check (exact)
  const directIdx = originalText.indexOf(trimmed);
  if (directIdx !== -1) {
    return {
      verified: true,
      exactQuote: originalText.slice(directIdx, directIdx + trimmed.length),
      startIndex: directIdx,
      endIndex: directIdx + trimmed.length,
    };
  }

  // Normalized whitespace/case/smart-quote check with index map back to originalText
  const { normalized, origStartMap } = buildNormalizedIndex(originalText);
  const query = normalizeQuery(trimmed);

  if (!query || query.length < 2) {
    return { verified: false, exactQuote: null, startIndex: -1, endIndex: -1 };
  }

  const matchIdx = normalized.indexOf(query);
  if (matchIdx === -1) {
    return { verified: false, exactQuote: null, startIndex: -1, endIndex: -1 };
  }

  const startIndex = origStartMap[matchIdx];
  const lastNormIdx = matchIdx + query.length - 1;
  const endIndex = (origStartMap[lastNormIdx] ?? startIndex) + 1;
  const exactQuote = originalText.slice(startIndex, endIndex).trim();

  return {
    verified: exactQuote.length > 0,
    exactQuote: exactQuote.length > 0 ? exactQuote : null,
    startIndex,
    endIndex,
  };
}

/**
 * Audits every confirmed and unclear requirement in a brief against `rawRequest`.
 * - Verified quotes are replaced with the exact verbatim substring from `rawRequest`.
 * - Fake/unverifiable quotes are stripped (set to null, quoteVerified: false).
 * - Any `confirmed` item lacking a verified verbatim quote is downgraded to `unclear`
 *   so assumptions or ungrounded statements are never presented as confirmed requirements.
 */
export function verifyBriefEvidence(brief, rawRequest) {
  const confirmed = [];
  const unclear = [];
  let strippedQuotesCount = 0;
  let downgradedCount = 0;

  for (const item of brief.confirmed || []) {
    const match = findExactQuote(rawRequest, item.sourceQuote);
    if (match.verified) {
      confirmed.push({
        ...item,
        category: 'confirmed',
        sourceQuote: match.exactQuote,
        quoteVerified: true,
        quoteStart: match.startIndex,
        quoteEnd: match.endIndex,
      });
    } else {
      strippedQuotesCount += item.sourceQuote ? 1 : 0;
      downgradedCount += 1;
      unclear.push({
        ...item,
        category: 'unclear',
        sourceQuote: null,
        quoteVerified: false,
        quoteStart: -1,
        quoteEnd: -1,
        confidence: 'low',
        explanation: `${item.explanation ? item.explanation + ' ' : ''}Downgraded from Confirmed because no matching verbatim quote was found in the original client request.`,
      });
    }
  }

  for (const item of brief.unclear || []) {
    const match = findExactQuote(rawRequest, item.sourceQuote);
    if (!match.verified && item.sourceQuote) {
      strippedQuotesCount += 1;
    }
    unclear.push({
      ...item,
      category: 'unclear',
      sourceQuote: match.verified ? match.exactQuote : null,
      quoteVerified: match.verified,
      quoteStart: match.verified ? match.startIndex : -1,
      quoteEnd: match.verified ? match.endIndex : -1,
    });
  }

  return {
    brief: {
      ...brief,
      confirmed,
      unclear,
    },
    evidenceAudit: {
      totalChecked: (brief.confirmed?.length || 0) + (brief.unclear?.length || 0),
      verifiedQuotes:
        confirmed.filter((i) => i.quoteVerified).length +
        unclear.filter((i) => i.quoteVerified).length,
      strippedUnverifiedQuotes: strippedQuotesCount,
      downgradedToUnclear: downgradedCount,
    },
  };
}
