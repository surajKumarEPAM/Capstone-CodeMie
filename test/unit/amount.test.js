'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { parseAmount } = require('../../src/amount');

test('rejects zero, negative and more than two decimal places', () => {
  for (const value of ['0', '0.00', '-1', '1.234', '1.230']) {
    assert.strictEqual(parseAmount(value), null, value);
  }
});

test('rejects values that are not plain decimal strings', () => {
  for (const value of ['', 'abc', '1e3', ' 1', '1.', '.5', 1, null, undefined, '9'.repeat(30)]) {
    assert.strictEqual(parseAmount(value), null, String(value));
  }
});

test('accepts valid amounts and converts them to cents', () => {
  assert.strictEqual(parseAmount('0.01'), 1);
  assert.strictEqual(parseAmount('1'), 100);
  assert.strictEqual(parseAmount('1.2'), 120);
  assert.strictEqual(parseAmount('1.23'), 123);
});
