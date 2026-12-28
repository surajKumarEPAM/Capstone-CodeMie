'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { transfer } = require('../../src/transfer');

function makeAccounts() {
  return new Map([
    ['a', { ownerId: 'u1', balanceCents: 1000 }],
    ['b', { ownerId: 'u1', balanceCents: 500 }],
    ['x', { ownerId: 'u2', balanceCents: 700 }]
  ]);
}

function run(overrides) {
  const accounts = makeAccounts();
  const result = transfer({
    accounts,
    user: { id: 'u1' },
    fromAccountId: 'a',
    toAccountId: 'b',
    amount: '2.50',
    ...overrides
  });
  return { result, balances: [...accounts.values()].map((account) => account.balanceCents) };
}

test('a valid transfer updates both balances', () => {
  const { result, balances } = run();
  assert.deepStrictEqual(result, { ok: true, fromBalanceCents: 750, toBalanceCents: 750 });
  assert.deepStrictEqual(balances, [750, 750, 700]);
});

test('the whole balance can be transferred', () => {
  assert.deepStrictEqual(run({ amount: '10' }).balances, [0, 1500, 700]);
});

test('refused transfers change no balance', () => {
  const cases = [
    [{ user: null }, 'NOT_LOGGED_IN'],
    [{ amount: '0' }, 'INVALID_AMOUNT'],
    [{ fromAccountId: 'x' }, 'ACCOUNT_NOT_FOUND'],
    [{ toAccountId: 'x' }, 'ACCOUNT_NOT_FOUND'],
    [{ toAccountId: 'missing' }, 'ACCOUNT_NOT_FOUND'],
    [{ toAccountId: 'a' }, 'SAME_ACCOUNT'],
    [{ amount: '10.01' }, 'INSUFFICIENT_FUNDS']
  ];
  for (const [overrides, code] of cases) {
    const { result, balances } = run(overrides);
    assert.strictEqual(result.code, code);
    assert.deepStrictEqual(balances, [1000, 500, 700]);
  }
});
