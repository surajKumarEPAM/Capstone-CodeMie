'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { createStore } = require('../../src/store');
const { transfer, TransferError } = require('../../src/transfer');

function setup() {
  return createStore([
    { id: 'a', ownerId: 'u1', balanceCents: 10000 },
    { id: 'b', ownerId: 'u1', balanceCents: 500 },
    { id: 'c', ownerId: 'u2', balanceCents: 500 }
  ]);
}

function request(overrides) {
  return { userId: 'u1', sourceId: 'a', destinationId: 'b', amount: 1.25, ...overrides };
}

function assertRejected(overrides, code) {
  const store = setup();
  assert.throws(
    () => transfer(store, request(overrides)),
    (error) => error instanceof TransferError && error.code === code
  );
  assert.strictEqual(store.getAccount('a').balanceCents, 10000);
  assert.strictEqual(store.getAccount('b').balanceCents, 500);
  assert.strictEqual(store.getAccount('c').balanceCents, 500);
  assert.strictEqual(store.listTransactions().length, 0);
}

test('AC1: transfer between owned accounts changes both balances', () => {
  const store = setup();
  transfer(store, request());
  assert.strictEqual(store.getAccount('a').balanceCents, 9875);
  assert.strictEqual(store.getAccount('b').balanceCents, 625);
});

test('AC1: accounts of another user are rejected', () => {
  assertRejected({ destinationId: 'c' }, 'ACCOUNT_NOT_OWNED');
  assertRejected({ sourceId: 'c' }, 'ACCOUNT_NOT_OWNED');
});

test('a user who is not logged in cannot transfer', () => {
  assertRejected({ userId: undefined }, 'NOT_LOGGED_IN');
});

test('source and destination must differ', () => {
  assertRejected({ destinationId: 'a' }, 'SAME_ACCOUNT');
});

test('AC2: amounts of 0 or less are rejected', () => {
  for (const amount of [0, -0.01, '0.00', -5]) {
    assertRejected({ amount }, 'INVALID_AMOUNT');
  }
});

test('AC3: amounts with more than two decimal places are rejected', () => {
  for (const amount of [1.001, '1.001', 0.001]) {
    assertRejected({ amount }, 'INVALID_AMOUNT');
  }
});

test('non-numeric amounts are rejected', () => {
  for (const amount of [undefined, null, '', 'abc', NaN, Infinity, [1]]) {
    assertRejected({ amount }, 'INVALID_AMOUNT');
  }
});

test('AC2, AC3: 0.01 and 1.25 are accepted', () => {
  const store = setup();
  transfer(store, request({ amount: 0.01 }));
  transfer(store, request({ amount: 1.25 }));
  assert.strictEqual(store.getAccount('a').balanceCents, 9874);
});

test('AC4: an amount above the balance gives "Insufficient funds"', () => {
  assertRejected({ amount: 100.01 }, 'INSUFFICIENT_FUNDS');
  assert.throws(
    () => transfer(setup(), request({ amount: 100.01 })),
    { message: 'Insufficient funds' }
  );
});

test('AC4: the whole balance can be transferred', () => {
  const store = setup();
  transfer(store, request({ amount: 100 }));
  assert.strictEqual(store.getAccount('a').balanceCents, 0);
});

test('AC5: each completed transfer creates a record with timestamp and reference ID', () => {
  const store = setup();
  const first = transfer(store, request());
  const second = transfer(store, request());
  const records = store.listTransactions();
  assert.strictEqual(records.length, 2);
  assert.deepStrictEqual(records[0], first);
  assert.ok(first.referenceId);
  assert.notStrictEqual(first.referenceId, second.referenceId);
  assert.strictEqual(new Date(first.timestamp).toISOString(), first.timestamp);
});
