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

describe('daily limit', () => {
  let service;
  let clock;

  beforeEach(() => {
    clock = new Date('2026-03-10T12:00:00.000Z');
    service = createTransferService(
      [
        { id: 'checking', ownerId: 'alice', balance: 30000 },
        { id: 'savings', ownerId: 'alice', balance: 30000 },
        { id: 'holiday', ownerId: 'alice', balance: 30000 },
        { id: 'bob-checking', ownerId: 'bob', balance: 30000 },
        { id: 'bob-savings', ownerId: 'bob', balance: 30000 },
      ],
      { now: () => clock },
    );
  });

  const send = (amount, sourceAccountId = 'checking', destinationAccountId = 'savings') =>
    service.transfer(alice, { sourceAccountId, destinationAccountId, amount });

  function assertOverLimit(amount, sourceAccountId = 'checking', destinationAccountId = 'savings') {
    const snapshot = () => ({
      source: service.getBalance(alice, sourceAccountId),
      destination: service.getBalance(alice, destinationAccountId),
      records: service.listTransactions(alice),
    });
    const before = snapshot();

    assert.throws(() => send(amount, sourceAccountId, destinationAccountId), {
      name: 'TransferError',
      code: 'DAILY_LIMIT_EXCEEDED',
      message: 'Daily transfer limit exceeded',
    });
    assert.deepEqual(snapshot(), before);
  }

  it('stamps the record with the supplied clock', () => {
    assert.equal(send(1).timestamp, '2026-03-10T12:00:00.000Z');
  });

  it('AC1: allows a total below 10,000', () => {
    send(5000);
    send(4999.99);

    assert.equal(service.listTransactions(alice).length, 2);
    assert.equal(service.getBalance(alice, 'checking'), 20000.01);
  });

  it('AC2: allows a total of exactly 10,000', () => {
    send(6000);
    send(4000);

    assert.equal(service.getBalance(alice, 'checking'), 20000);
    assert.equal(service.getBalance(alice, 'savings'), 40000);
  });

  it('AC3: refuses a total of 10,000.01 and changes nothing', () => {
    send(6000);

    assertOverLimit(4000.01);
  });

  it('AC3: refuses a single transfer of 10,000.01', () => {
    assertOverLimit(10000.01);
  });

  it('AC4: a refused transfer does not count towards the limit', () => {
    send(6000);
    assertOverLimit(5000);

    send(4000);

    assert.equal(service.listTransactions(alice).length, 2);
  });

  it('AC5: the total starts again from 0 at 00:00 UTC', () => {
    clock = new Date('2026-03-10T23:59:59.999Z');
    send(10000);
    assertOverLimit(0.01);

    clock = new Date('2026-03-11T00:00:00.000Z');
    send(10000);

    assert.equal(service.listTransactions(alice).length, 2);
  });

  it('AC5: uses the UTC date, not the date of a local offset', () => {
    send(10000);

    clock = new Date('2026-03-11T01:00:00.000+02:00');

    assertOverLimit(0.01);
  });

  it('AC6: shares one limit across all of the user\'s accounts', () => {
    send(4000, 'checking', 'savings');
    send(6000, 'savings', 'holiday');

    assertOverLimit(0.01, 'holiday', 'checking');
  });

  it('AC6: keeps a separate limit for each user', () => {
    send(10000);

    service.transfer(bob, {
      sourceAccountId: 'bob-checking',
      destinationAccountId: 'bob-savings',
      amount: 10000,
    });

    assert.equal(service.getBalance(bob, 'bob-savings'), 40000);
  });
});
