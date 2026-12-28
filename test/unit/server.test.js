'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { createStore } = require('../../src/store');
const { createServer } = require('../../src/server');

async function start(t) {
  const store = createStore([
    { id: 'a', ownerId: 'u1', balanceCents: 10000 },
    { id: 'b', ownerId: 'u1', balanceCents: 0 }
  ]);
  const server = createServer({ store, sessions: new Map([['token-1', 'u1']]) });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/transfers`;

  const submit = (amount, token = 'token-1') =>
    fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Connection: 'close' },
      body: JSON.stringify({ sourceId: 'a', destinationId: 'b', amount })
    });

  return { store, submit };
}

test('AC1, AC5: a logged-in user can submit a transfer and it is recorded', async (t) => {
  const { store, submit } = await start(t);
  const response = await submit(25.5);
  const body = await response.json();
  assert.strictEqual(response.status, 201);
  assert.ok(body.referenceId);
  assert.ok(body.timestamp);
  assert.strictEqual(store.getAccount('b').balanceCents, 2550);
  assert.deepStrictEqual(store.listTransactions(), [body]);
});

test('AC4: the user is shown "Insufficient funds"', async (t) => {
  const { store, submit } = await start(t);
  const response = await submit(100.01);
  assert.strictEqual(response.status, 422);
  assert.deepStrictEqual(await response.json(), { message: 'Insufficient funds' });
  assert.strictEqual(store.listTransactions().length, 0);
});

test('AC2, AC3: invalid amounts are not accepted', async (t) => {
  const { store, submit } = await start(t);
  for (const amount of [0, -1, 1.001]) {
    const response = await submit(amount);
    assert.strictEqual(response.status, 400);
    await response.json();
  }
  assert.strictEqual(store.getAccount('a').balanceCents, 10000);
});

test('an unknown session is refused', async (t) => {
  const { store, submit } = await start(t);
  const response = await submit(1, 'wrong');
  assert.strictEqual(response.status, 401);
  await response.json();
  assert.strictEqual(store.listTransactions().length, 0);
});
