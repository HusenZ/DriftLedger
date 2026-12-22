import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDecision } from '../src/validation.mjs';

const valid = { title: 'Use SQLite', context: 'Need a local store.', chosenDecision: 'Use SQLite first.', ownerName: 'Husen', ownerEmail: 'husen@example.com', status: 'draft', assumptions: [{ statement: 'Local writes are sufficient.', confidence: 'high' }], alternatives: [{ title: 'Postgres', rationale: 'Better concurrency.', selected: false }], evidence: [{ label: 'Prototype benchmark', url: 'https://example.com', notes: 'Fast enough.' }] };
test('validates a complete decision payload', () => assert.equal(validateDecision(valid).assumptions[0].confidence, 'high'));
test('rejects missing title', () => assert.throws(() => validateDecision({ ...valid, title: '' }), /title is required/));
test('rejects invalid status and email', () => { assert.throws(() => validateDecision({ ...valid, status: 'unknown' }), /status must/); assert.throws(() => validateDecision({ ...valid, ownerEmail: 'bad' }), /valid email/); });
