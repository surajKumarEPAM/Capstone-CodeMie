'use strict';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createTransferService } = require('../../src/transferService');

const alice = { userId: 'alice' };
const bob = { userId: 'bob' };

describe('transfer service', () => {
  let service;
  let requestCount = 0;

  beforeEach(() => {
    service = createTransferService([
      { id: 'checking', ownerId: 'alice', balance: 100 },
      { id: 'savings', ownerId: 'alice', balance: 50 },
      { id: 'holiday', ownerId: 'alice', balance: 30 },
      { id: 'bob-checking', ownerId: 'bob', balance: 200 },
      { id: 'bob-savings', ownerId: 'bob', balance: 10 },
    ]);
  });

  const request = (overrides) => {
    requestCount += 1;
    return {
      requestId: `req-${requestCount}`,
      sourceAccountId: 'checking',
      destinationAccountId: 'savings',
      amount: 25,
      ...overrides,
    };
  };

  function assertNothingChanged() {
    assert.equal(service.getBalance(alice, 'checking'), 100);
    assert.equal(service.getBalance(alice, 'savings'), 50);
    assert.equal(service.getBalance(alice, 'holiday'), 30);
    assert.equal(service.getBalance(bob, 'bob-checking'), 200);
    assert.equal(service.getBalance(bob, 'bob-savings'), 10);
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
        assertRefused(session, { requestId: undefined }, 'You must be logged in');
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

  describe('EPMCDMETST-84271: request ID idempotency', () => {
    const original = {
      requestId: 'pay-1',
      sourceAccountId: 'checking',
      destinationAccountId: 'savings',
      amount: 25,
    };

    it('AC1: an identical replay returns the original record and moves no money', () => {
      const first = service.transfer(alice, original);
      const replay = service.transfer(alice, { ...original });

      assert.deepEqual(replay, first);
      assert.equal(service.getBalance(alice, 'checking'), 75);
      assert.equal(service.getBalance(alice, 'savings'), 75);
      assert.deepEqual(service.listTransactions(alice), [first]);
    });

    it('AC1: a replay succeeds when the balance is now lower than the amount', () => {
      const full = { ...original, amount: 100 };
      const first = service.transfer(alice, full);

      assert.deepEqual(service.transfer(alice, full), first);
      assert.equal(service.getBalance(alice, 'checking'), 0);
      assert.equal(service.getBalance(alice, 'savings'), 150);
    });

    it('AC1: the same amount in another format counts as identical', () => {
      const first = service.transfer(alice, original);

      for (const amount of ['25', '25.0', '25.00']) {
        assert.deepEqual(service.transfer(alice, { ...original, amount }), first);
      }
      assert.equal(service.getBalance(alice, 'checking'), 75);
      assert.equal(service.listTransactions(alice).length, 1);
    });

    it('scopes request IDs to the logged-in user', () => {
      service.transfer(alice, original);
      const record = service.transfer(bob, {
        ...original,
        sourceAccountId: 'bob-checking',
        destinationAccountId: 'bob-savings',
      });

      assert.equal(record.userId, 'bob');
      assert.equal(service.getBalance(bob, 'bob-checking'), 175);
      assert.equal(service.getBalance(bob, 'bob-savings'), 35);
    });

    it('lets the request ID of a refused transfer be used again', () => {
      assertRefused(alice, { ...original, amount: 100.01 }, 'Insufficient funds');

      service.transfer(alice, original);

      assert.equal(service.getBalance(alice, 'checking'), 75);
    });

    function assertReuseRefused(changes) {
      const first = service.transfer(alice, original);

      assert.throws(() => service.transfer(alice, { ...original, ...changes }), {
        name: 'TransferError',
        message: 'Request ID already used',
      });
      assert.deepEqual(service.transfer(alice, original), first);
      assert.equal(service.getBalance(alice, 'checking'), 75);
      assert.equal(service.getBalance(alice, 'savings'), 75);
      assert.equal(service.getBalance(alice, 'holiday'), 30);
      assert.deepEqual(service.listTransactions(alice), [first]);
    }

    it('AC2: refuses a different source account', () => {
      assertReuseRefused({ sourceAccountId: 'holiday' });
    });

    it('AC3: refuses a different destination account', () => {
      assertReuseRefused({ destinationAccountId: 'holiday' });
    });

    it('AC4: refuses a different amount', () => {
      assertReuseRefused({ amount: 26 });
    });

    const invalidChanges = [
      ['AC2: unknown source account', { sourceAccountId: 'missing' }],
      ['AC3: same account as destination', { destinationAccountId: 'checking' }],
      ['AC3: foreign destination account', { destinationAccountId: 'bob-checking' }],
      ['AC4: zero amount', { amount: 0 }],
      ['AC4: non-numeric amount', { amount: 'abc' }],
      ['AC4: three decimal places', { amount: '25.000' }],
      ['AC4: array amount', { amount: [25] }],
      ['AC4: missing amount', { amount: undefined }],
    ];

    for (const [name, changes] of invalidChanges) {
      it(`${name} is reported as a reused request ID`, () => {
        assertReuseRefused(changes);
      });
    }

    it('AC5: refuses a request without a request ID', () => {
      for (const requestId of [undefined, null, '']) {
        assertRefused(alice, { requestId }, 'Request ID is required');
      }
    });

    it('AC5: refuses a request ID that is not a string', () => {
      for (const requestId of [123, true, {}, ['pay-1']]) {
        assertRefused(alice, { requestId }, 'Request ID is required');
      }
    });

    it('AC5: checks the request ID before the accounts and amount', () => {
      assertRefused(
        alice,
        { requestId: undefined, sourceAccountId: 'missing', amount: 0 },
        'Request ID is required',
      );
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
