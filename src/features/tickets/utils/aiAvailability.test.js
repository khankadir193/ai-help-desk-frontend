import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAiEnabledForTicket } from './aiAvailability.js';

test('AI actions remain unmounted while settings load or AI is disabled', () => {
  assert.equal(isAiEnabledForTicket(undefined), false);
  assert.equal(isAiEnabledForTicket(null), false);
  assert.equal(isAiEnabledForTicket({ ai_enabled: false }), false);
});

test('enabled AI can show generated results or the friendly provider-unavailable fallback', () => {
  assert.equal(isAiEnabledForTicket({ ai_enabled: true, available: true }), true);
  assert.equal(isAiEnabledForTicket({ ai_enabled: true, available: false }), true);
});
