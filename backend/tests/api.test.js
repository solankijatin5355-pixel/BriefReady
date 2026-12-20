import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { initDatabase, closeDatabase } from '../config/db.js';
import { createApp } from '../server.js';
import { findExactQuote, verifyBriefEvidence } from '../services/evidenceService.js';

let server;
let baseUrl;

function startTestServer() {
  initDatabase(':memory:');
  const app = createApp();
  return new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
}

function stopTestServer() {
  return new Promise((resolve) => {
    if (!server) return resolve();
    server.close(() => {
      closeDatabase();
      resolve();
    });
  });
}

async function req(method, path, body) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, body: json };
}

test('evidence verification strips fabricated quotes and downgrades ungrounded confirmed items', () => {
  const raw = 'We need a modern website for our bakery with a contact form and budget of $2,000.';
  const exact = findExactQuote(raw, 'contact form');
  assert.equal(exact.verified, true);
  assert.equal(exact.exactQuote, 'contact form');

  const fake = findExactQuote(raw, 'integrated blockchain checkout');
  assert.equal(fake.verified, false);
  assert.equal(fake.exactQuote, null);

  const audited = verifyBriefEvidence(
    {
      confirmed: [
        { title: 'Real', sourceQuote: 'budget of $2,000', explanation: 'stated' },
        { title: 'Hallucinated', sourceQuote: 'deliver in 2 days guaranteed', explanation: 'fake' },
      ],
      unclear: [
        { title: 'Design', sourceQuote: 'modern website', explanation: 'vague' },
      ],
    },
    raw
  );

  assert.equal(audited.brief.confirmed.length, 1);
  assert.equal(audited.brief.confirmed[0].title, 'Real');
  assert.equal(audited.brief.confirmed[0].quoteVerified, true);
  assert.equal(audited.brief.unclear.length, 2);
  assert.equal(audited.evidenceAudit.downgradedToUnclear, 1);
  assert.equal(audited.evidenceAudit.strippedUnverifiedQuotes, 1);
});

test('API lifecycle: validation, analyze, save, update, checklist stats, delete', async () => {
  await startTestServer();
  try {
    // 1. Status check
    const statusRes = await req('GET', '/api/status');
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.success, true);

    // 2. Empty / too-short input validation
    const invalidRes = await req('POST', '/api/analyze', { rawRequest: 'hi' });
    assert.equal(invalidRes.status, 400);
    assert.equal(invalidRes.body.code, 'VALIDATION_ERROR');

    // 3. Valid analyze (forced demo for deterministic test)
    const sample =
      'Build a modern responsive e-commerce website quickly using React and Stripe payment. Budget is $4,500.';
    const analyzeRes = await req('POST', '/api/analyze', {
      rawRequest: sample,
      projectHint: 'Bakery Shop',
      forceDemo: true,
    });
    assert.equal(analyzeRes.status, 200);
    assert.equal(analyzeRes.body.data.analysisMode, 'demo');
    assert.equal(analyzeRes.body.data.brief.projectName, 'Bakery Shop');
    assert.ok(analyzeRes.body.data.brief.confirmed.length >= 3);
    assert.ok(analyzeRes.body.data.brief.unclear.length >= 1);
    assert.ok(analyzeRes.body.data.brief.missing.length >= 1);
    assert.ok(analyzeRes.body.data.brief.clarificationQuestions.length >= 1);
    // All confirmed quotes must be verified verbatim substrings
    for (const c of analyzeRes.body.data.brief.confirmed) {
      assert.equal(c.quoteVerified, true);
      assert.ok(sample.toLowerCase().includes(c.sourceQuote.toLowerCase()));
    }
    // None auto-completed
    assert.ok(analyzeRes.body.data.brief.confirmed.every((c) => c.completed === false));

    // 4. Create project in SQLite
    const createRes = await req('POST', '/api/projects', {
      rawRequest: sample,
      analysisMode: 'demo',
      aiModel: analyzeRes.body.data.model,
      brief: analyzeRes.body.data.brief,
      originalBrief: analyzeRes.body.data.brief,
    });
    assert.equal(createRes.status, 201);
    const projectId = createRes.body.data.id;
    assert.ok(projectId);

    // 5. Update project & mark all checklist items completed
    const editedBrief = structuredClone(createRes.body.data.brief);
    editedBrief.projectName = 'Bakery Shop v2';
    editedBrief.confirmed = editedBrief.confirmed.map((c) => ({ ...c, completed: true }));
    const updateRes = await req('PUT', `/api/projects/${projectId}`, {
      projectName: 'Bakery Shop v2',
      brief: editedBrief,
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.projectName, 'Bakery Shop v2');
    assert.equal(
      updateRes.body.data.checklistCompleted,
      updateRes.body.data.checklistTotal
    );

    // 6. Search history
    const listRes = await req('GET', '/api/projects?search=bakery');
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.count, 1);

    // 7. Real DB dashboard stats
    const statsRes = await req('GET', '/api/projects/stats');
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.data.totalProjects, 1);
    assert.equal(statsRes.body.data.completedChecklists, 1);
    assert.equal(statsRes.body.data.analyzedProjects, 1);

    // 8. Delete project
    const delRes = await req('DELETE', `/api/projects/${projectId}`);
    assert.equal(delRes.status, 200);

    // 9. Verify 404 after deletion
    const missingRes = await req('GET', `/api/projects/${projectId}`);
    assert.equal(missingRes.status, 404);
  } finally {
    await stopTestServer();
  }
});
