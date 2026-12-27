import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getReplyDraftPresentation } from './replyDraftPresentation.js';

test('503 refusal labels the neutral template and explains the failure', () => {
  const result = getReplyDraftPresentation(null, {
    isError: true,
    error: { response: { status: 503, data: { message: 'Request failed with status code 503' } } },
  });
  assert.equal(result.badge, 'Template fallback');
  assert.match(result.errorMessage, /unavailable.*template/i);
  assert.doesNotMatch(JSON.stringify(result), /Request failed with status code|AI-generated|@/i);
  assert.match(result.disclaimer, /Never auto-sent/);
});

test('429 refusal uses a friendly rate-limit message', () => {
  const result = getReplyDraftPresentation(null, { isError: true, error: { status: 429 } });
  assert.match(result.errorMessage, /rate limit.*wait/i);
  assert.equal(result.badge, 'Template fallback');
});

test('real generated content is preserved verbatim and labeled accurately', () => {
  const draft = 'A real generated reply.\nPlease confirm the next step.';
  const result = getReplyDraftPresentation({ result: { draft } });
  assert.equal(result.draftText, draft);
  assert.equal(result.badge, 'AI-generated');
  assert.equal(result.errorMessage, '');
});

test('pending generation does not claim that a draft has been generated', () => {
  const result = getReplyDraftPresentation(null, { isPending: true });
  assert.equal(result.badge, 'Generating…');
  assert.doesNotMatch(result.disclaimer, /AI-generated/);
  assert.equal(result.errorMessage, '');
});
