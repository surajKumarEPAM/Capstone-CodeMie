'use strict';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createTransferService } = require('../../src/transferService');

const alice = { userId: 'alice' };
const bob = { userId: 'bob' };

describe('transfer service', () => {
  let service;

  beforeEach(() => {
    service = createTransferService([
      { id: 'checking', ownerId: 'alice', balance: 100 },
      { id: 'savings', ownerId: 'alice', balance: 50 },
      { id: 'bob-checking', ownerId: 'bob', balance: 200 },
    ]);
  });

  const request = (overrides) => ({
    sourceAccountId: 'checking',
    destinationAccountId: 'savings',
    amount: 25,
    ...overrides,
  });

  function assertNothingChanged() {
    assert.equal(service.getBalance(alice, 'checking'), 100);
    assert.equal(service.getBalance(alice, 'savings'), 50);
    assert.equal(service.getBalance(bob, 'bob-checking'), 200);
    assert.deepEqual(service.listTransactions(alice), []);
    assert.deepEqual(service.listTransactions(bob), []);
  }

  function assertRefused(session, overrides, message) {
    assert.throws(() => service.transfer(session, request(overrides)), {
      name: 'TransferError',
      message,
    });
    assertNothingChanged();
  }

  describe('transfers between own accounts', () => {
    it('AC1: updates both balances', () => {
      service.transfer(alice, request());

      assert.equal(service.getBalance(alice, 'checking'), 75);
      assert.equal(service.getBalance(alice, 'savings'), 75);
    });

    it('does not accumulate floating point errors', () => {
      for (let i = 0; i < 3; i += 1) {
        service.transfer(alice, request({ amount: 0.1 }));
      }

      assert.equal(service.getBalance(alice, 'checking'), 99.7);
      assert.equal(service.getBalance(alice, 'savings'), 50.3);
    });

    it('requires a logged-in user', () => {
      for (const session of [undefined, null, {}, { userId: '' }]) {
        assertRefused(session, {}, 'You must be logged in');
      }
    });

    it("refuses another user's account as source or destination", () => {
      assertRefused(alice, { sourceAccountId: 'bob-checking' }, 'Account not found');
      assertRefused(alice, { destinationAccountId: 'bob-checking' }, 'Account not found');
      assertRefused(bob, {}, 'Account not found');
    });

    it('refuses an unknown account', () => {
      assertRefused(alice, { destinationAccountId: 'missing' }, 'Account not found');
    });

    it('refuses the same account as source and destination', () => {
      assertRefused(
        alice,
        { destinationAccountId: 'checking' },
        'Source and destination accounts must be different',
      );
    });

    it("does not reveal another user's balance", () => {
      assert.throws(() => service.getBalance(alice, 'bob-checking'), {
        message: 'Account not found',
      });
    });
  });

  describe('amount validation', () => {
    it('AC2: a zero amount moves no money', () => {
      assertRefused(alice, { amount: 0 }, 'Amount must be greater than 0');
    });

    it('AC3: a negative amount moves no money', () => {
      assertRefused(alice, { amount: -10 }, 'Amount must be greater than 0');
    });

    it('AC4: an amount with three decimal places moves no money', () => {
      assertRefused(alice, { amount: 10.001 }, 'Amount must have at most two decimal places');
    });
  });

  describe('insufficient funds', () => {
    it('AC5: shows "Insufficient funds" and leaves balances unchanged', () => {
      assertRefused(alice, { amount: 100.01 }, 'Insufficient funds');
    });

    it('allows an amount equal to the balance', () => {
      service.transfer(alice, request({ amount: 100 }));

      assert.equal(service.getBalance(alice, 'checking'), 0);
      assert.equal(service.getBalance(alice, 'savings'), 150);
    });
  });

  describe('transaction record', () => {
    it('AC6: a completed transfer creates exactly one record', () => {
      const record = service.transfer(alice, request());

      assert.deepEqual(service.listTransactions(alice), [record]);
      assert.equal(record.userId, 'alice');
      assert.equal(record.sourceAccountId, 'checking');
      assert.equal(record.destinationAccountId, 'savings');
      assert.equal(record.amount, 25);
    });

    it('AC7: the queried record includes the completion timestamp in UTC', () => {
      const before = Date.now();
      service.transfer(alice, request());
      const after = Date.now();

      const [{ timestamp }] = service.listTransactions(alice);

      assert.match(timestamp, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      assert.ok(Date.parse(timestamp) >= before && Date.parse(timestamp) <= after);
    });

    it('AC8: the queried record includes a unique reference ID', () => {
      const first = service.transfer(alice, request());
      const second = service.transfer(alice, request());

      const ids = service.listTransactions(alice).map((record) => record.referenceId);

      assert.deepEqual(ids, [first.referenceId, second.referenceId]);
      assert.match(first.referenceId, /^[0-9a-f-]{36}$/);
      assert.notEqual(first.referenceId, second.referenceId);
    });

    it('cannot be altered by the caller', () => {
      const record = service.transfer(alice, request());

      assert.throws(() => {
        record.amount = 1000;
      }, TypeError);
      service.listTransactions(alice).pop();
      assert.equal(service.listTransactions(alice).length, 1);
    });

    it("is not visible to other users or without login", () => {
      service.transfer(alice, request());

      assert.deepEqual(service.listTransactions(bob), []);
      assert.throws(() => service.listTransactions(null), { message: 'You must be logged in' });
    });
  });

  it('rejects an invalid opening balance', () => {
    for (const balance of [-1, 1.001, 'abc', undefined]) {
      assert.throws(
        () => createTransferService([{ id: 'a', ownerId: 'alice', balance }]),
        TypeError,
      );
    }
  });
});
