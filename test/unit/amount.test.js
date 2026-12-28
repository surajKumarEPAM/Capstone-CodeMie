'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { parseAmount } = require('../../src/amount');

function assertRejected(values, message) {
  for (const value of values) {
    assert.throws(() => parseAmount(value), { name: 'TransferError', message }, `value: ${value}`);
  }
}

describe('parseAmount', () => {
  it('AC2: rejects zero', () => {
    assertRejected([0, -0, '0', '0.00'], 'Amount must be greater than 0');
  });

  it('AC3: rejects negative amounts', () => {
    assertRejected([-1, -0.01, '-5', -0.001], 'Amount must be greater than 0');
  });

  it('AC4: rejects more than two decimal places without rounding', () => {
    assertRejected(
      [1.005, 10.999, 0.001, 1e-7, 0.1 + 0.2, '1.234', '10.500', '2.0000000000000000001'],
      'Amount must have at most two decimal places',
    );
  });

  it('accepts valid amounts and returns cents', () => {
    assert.equal(parseAmount(0.01), 1);
    assert.equal(parseAmount(10.25), 1025);
    assert.equal(parseAmount(1.1), 110);
    assert.equal(parseAmount('19.99'), 1999);
    assert.equal(parseAmount(100), 10000);
  });

  it('rejects values that are not numbers', () => {
    assertRejected(
      [undefined, null, '', ' 5', 'abc', '1e3', NaN, Infinity, true, ['5'], {}],
      'Amount must be a number',
    );
  });

  it('rejects amounts too large to hold exactly', () => {
    assertRejected([1e21, '90071992547409.92'], 'Amount is too large');
  });
});
