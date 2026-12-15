import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getDatabaseFallback,
  getAuthenticatedDatabaseFallback,
  isAuthenticatedDatabaseQuestion,
  normalizeAssistantLanguage,
} from './assistant.js';

test('uses the selected response language rather than inferring it from the question', () => {
  assert.equal(normalizeAssistantLanguage('am', 'How many requests are pending?'), 'am');
  assert.equal(normalizeAssistantLanguage('en', 'የእኔ ክሊራንስ ሁኔታ?'), 'en');

  const answer = getDatabaseFallback(
    'How many employees are in the system?',
    { employeeRecords: 7, activeDepartments: [], clearanceRecords: {} },
    'am',
  );
  assert.match(answer, /ሰራተኛ/);
  assert.doesNotMatch(answer, /\b(employee|records|database|live)\b/i);
});

test('classifies live-data questions without classifying general workflow questions as database lookups', () => {
  assert.equal(isAuthenticatedDatabaseQuestion('How many clearance requests are pending?'), true);
  assert.equal(isAuthenticatedDatabaseQuestion('Is my certificate ready?'), true);
  assert.equal(isAuthenticatedDatabaseQuestion('How do I submit a clearance request?'), false);
  assert.equal(isAuthenticatedDatabaseQuestion('የእኔ ሰርተፍኬት ዝግጁ ነው?'), true);
});

test('answers personal clearance questions from the authenticated user context', () => {
  const answer = getAuthenticatedDatabaseFallback('Where is my clearance?', {
    role: 'employee',
    personalClearances: [{
      status: 'IN_PROGRESS',
      currentStage: 'Waiting for Finance',
      departmentApprovals: [{ department: 'Finance', status: 'PENDING' }],
    }],
  });

  assert.match(answer, /Your latest clearance status is IN_PROGRESS/);
  assert.match(answer, /Waiting for Finance/);
  assert.match(answer, /Finance: PENDING/);
});

test('produces the selected language for authenticated database answers', () => {
  const answer = getAuthenticatedDatabaseFallback('Where is my clearance?', {
    role: 'employee',
    personalClearances: [{
      status: 'IN_PROGRESS',
      currentStage: 'Waiting for Finance clearance',
      departmentApprovals: [{ department: 'Finance', status: 'PENDING' }],
    }],
  }, 'am');

  assert.match(answer, /የእርስዎ/);
  assert.doesNotMatch(answer, /Your latest clearance/);
});

test('answers how-to-use-this-page without requiring the AI provider', () => {
  const amharicAnswer = getAuthenticatedDatabaseFallback(
    'how work in this page',
    { role: 'employee' },
    'am',
  );
  const englishAnswer = getAuthenticatedDatabaseFallback(
    'how work in this page',
    { role: 'employee' },
    'en',
  );

  assert.match(amharicAnswer, /የሰራተኛ/);
  assert.doesNotMatch(amharicAnswer, /\b(dashboard|clearance|certificate)\b/i);
  assert.match(englishAnswer, /employee dashboard/i);
});

test('returns only pending items supplied within the authorized role scope', () => {
  const answer = getAuthenticatedDatabaseFallback('Show my assigned queue', {
    role: 'ict',
    authorizedRecords: [
      { requestId: 'REQ-1', department: 'ICT', approvalStatus: 'PENDING' },
      { requestId: 'REQ-2', department: 'ICT', approvalStatus: 'COMPLETED' },
    ],
  });

  assert.match(answer, /#REQ-1/);
  assert.doesNotMatch(answer, /#REQ-2/);
});

test('answers Amharic certificate questions from current account data', () => {
  const answer = getAuthenticatedDatabaseFallback('የእኔ ሰርተፍኬት ዝግጁ ነው?', {
    role: 'employee',
    personalCertificateAvailable: true,
    personalCertificates: [{ certificateNo: 'CERT-2026-1' }],
  });

  assert.match(answer, /ሰርተፍኬት/);
  assert.match(answer, /CERT-2026-1/);
});
