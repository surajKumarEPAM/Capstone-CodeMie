'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { INSUFFICIENT_FUNDS, hasSufficientFunds } = require('../../src/balance');

test('passes when the amount is equal to or below the balance', () => {
  assert.strictEqual(hasSufficientFunds({ balanceCents: 100 }, 100), true);
  assert.strictEqual(hasSufficientFunds({ balanceCents: 100 }, 99), true);
});

test('fails when the amount is above the balance', () => {
  assert.strictEqual(hasSufficientFunds({ balanceCents: 100 }, 101), false);
  assert.strictEqual(INSUFFICIENT_FUNDS, 'Insufficient funds');
});
