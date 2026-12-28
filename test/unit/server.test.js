'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { createServer } = require('../../src/server');

async function submit(amount, { loggedIn = true } = {}) {
  const accounts = new Map([
    ['a', { ownerId: 'u1', balanceCents: 1000 }],
    ['b', { ownerId: 'u1', balanceCents: 500 }]
  ]);
  const server = createServer({
    accounts,
    authenticate: () => (loggedIn ? { id: 'u1' } : null)
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/transfers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Connection: 'close' },
      body: JSON.stringify({ fromAccountId: 'a', toAccountId: 'b', amount })
    });
    return {
      status: response.status,
      body: await response.json(),
      balances: [accounts.get('a').balanceCents, accounts.get('b').balanceCents]
    };
  } finally {
    server.close();
  }
}

test('AC1: a valid transfer succeeds', async () => {
  const { status, balances } = await submit('2.50');
  assert.strictEqual(status, 200);
  assert.deepStrictEqual(balances, [750, 750]);
});

for (const [name, amount] of [
  ['AC2: zero is rejected', '0'],
  ['AC3: a negative amount is rejected', '-1'],
  ['AC4: more than two decimal places is rejected', '1.234']
]) {
  test(name, async () => {
    const { status, balances } = await submit(amount);
    assert.strictEqual(status, 400);
    assert.deepStrictEqual(balances, [1000, 500]);
  });
}

test('AC5: shows "Insufficient funds"', async () => {
  const { status, body, balances } = await submit('10.01');
  assert.strictEqual(status, 422);
  assert.strictEqual(body.message, 'Insufficient funds');
  assert.deepStrictEqual(balances, [1000, 500]);
});

test('a user who is not logged in is refused', async () => {
  const { status, balances } = await submit('1', { loggedIn: false });
  assert.strictEqual(status, 401);
  assert.deepStrictEqual(balances, [1000, 500]);
});
