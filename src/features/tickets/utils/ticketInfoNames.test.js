import assert from 'node:assert/strict';
import test from 'node:test';
import { getTicketInfoNames } from './ticketInfoNames.js';

test('uses nested names from the ticket API', () => {
  assert.deepEqual(getTicketInfoNames({
    assigned_agent: { id: '12', name: 'QA Agent' },
    category: { id: '3', name: 'Technical support' },
  }), { agentName: 'QA Agent', categoryName: 'Technical support' });
});

test('preserves legacy flat fields and empty defaults', () => {
  assert.deepEqual(getTicketInfoNames({ assigned_agent_name: 'QA Agent', category_name: 'Billing' }),
    { agentName: 'QA Agent', categoryName: 'Billing' });
  assert.deepEqual(getTicketInfoNames({ assigned_agent: null, category: null }),
    { agentName: null, categoryName: 'General' });
});
