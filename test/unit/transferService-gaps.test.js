'use strict';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createTransferService } = require('../../src/transferService');

const alice = { userId: 'alice' };
const bob = { userId: 'bob' };

const request = (overrides) => ({
  sourceAccountId: 'checking',
  destinationAccountId: 'savings',
  amount: 25,
  ...overrides,
});

describe('transfer service coverage gaps', () => {
  let service;

  beforeEach(() => {
    service = createTransferService([
      { id: 'checking', ownerId: 'alice', balance: 100 },
      { id: 'savings', ownerId: 'alice', balance: 50 },
      { id: 'bob-checking', ownerId: 'bob', balance: 200 },
    ]);
  });

  function assertNothingChanged() {
    assert.equal(service.getBalance(alice, 'checking'), 100);
    assert.equal(service.getBalance(alice, 'savings'), 50);
    assert.equal(service.getBalance(bob, 'bob-checking'), 200);
    assert.deepEqual(service.listTransactions(alice), []);
  }

  // Gap 2
  it('refuses a transfer that would overflow the destination balance', () => {
    const large = createTransferService([
      { id: 'checking', ownerId: 'alice', balance: 100 },
      { id: 'savings', ownerId: 'alice', balance: '90071992547409.91' },
    ]);
    const before = large.getBalance(alice, 'savings');

    assert.throws(() => large.transfer(alice, request({ amount: 0.01 })), {
      name: 'TransferError',
      code: 'AMOUNT_TOO_LARGE',
    });
    assert.equal(large.getBalance(alice, 'checking'), 100);
    assert.equal(large.getBalance(alice, 'savings'), before);
    assert.deepEqual(large.listTransactions(alice), []);
  });

  // Gap 3: TODO because rejecting duplicates needs a product decision.
  it('rejects duplicate account IDs', { todo: 'needs a product decision' }, () => {
    assert.throws(
      () =>
        createTransferService([
          { id: 'a', ownerId: 'alice', balance: 1 },
          { id: 'a', ownerId: 'bob', balance: 2 },
        ]),
      TypeError,
    );
  });

  // Gap 4
  it('leaves balances untouched when building the record fails', (t) => {
    t.mock.method(Date.prototype, 'toISOString', () => {
      throw new Error('clock failure');
    });

    assert.throws(() => service.transfer(alice, request()), { message: 'clock failure' });
    assertNothingChanged();
  });

  // Gap 5
  const rejections = [
    ['no session', null, {}, 'NOT_LOGGED_IN'],
    ['a foreign source', alice, { sourceAccountId: 'bob-checking' }, 'ACCOUNT_NOT_FOUND'],
    ['a foreign destination', alice, { destinationAccountId: 'bob-checking' }, 'ACCOUNT_NOT_FOUND'],
    ['the same account twice', alice, { destinationAccountId: 'checking' }, 'SAME_ACCOUNT'],
    ['a zero amount', alice, { amount: 0 }, 'AMOUNT_NOT_POSITIVE'],
    ['insufficient funds', alice, { amount: 100.01 }, 'INSUFFICIENT_FUNDS'],
  ];

  for (const [label, session, overrides, code] of rejections) {
    it(`reports ${code} for ${label}`, () => {
      assert.throws(() => service.transfer(session, request(overrides)), {
        name: 'TransferError',
        code,
      });
      assertNothingChanged();
    });
  }

  it('reports error codes from getBalance and listTransactions', () => {
    assert.throws(() => service.getBalance(null, 'checking'), { code: 'NOT_LOGGED_IN' });
    assert.throws(() => service.getBalance(alice, 'bob-checking'), { code: 'ACCOUNT_NOT_FOUND' });
    assert.throws(() => service.listTransactions(null), { code: 'NOT_LOGGED_IN' });
  });

  // Gap 6
  it('reports ACCOUNT_NOT_FOUND when the request is omitted', () => {
    assert.throws(() => service.transfer(alice), { code: 'ACCOUNT_NOT_FOUND' });
    assertNothingChanged();
  });

  it('throws a TransferError for a null request', { todo: 'currently a raw TypeError' }, () => {
    assert.throws(() => service.transfer(alice, null), { name: 'TransferError' });
  });
});
