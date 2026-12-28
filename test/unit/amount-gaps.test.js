'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { parseAmount } = require('../../src/amount');

describe('parseAmount coverage gaps', () => {
  // Gap 1: the number literal is already 90071992547409.9 when parseAmount receives it,
  // so the intended cents cannot be recovered. Expected to fail until such input is rejected.
  it('does not silently lose a cent on a large number input', () => {
    let cents;
    try {
      cents = parseAmount(90071992547409.91);
    } catch (error) {
      assert.equal(error.name, 'TransferError');
      return;
    }
    assert.equal(cents, 9007199254740991);
  });

  // Gap 5
  const rejections = [
    ['abc', 'INVALID_AMOUNT'],
    [NaN, 'INVALID_AMOUNT'],
    [0, 'AMOUNT_NOT_POSITIVE'],
    [-1, 'AMOUNT_NOT_POSITIVE'],
    [1.001, 'TOO_MANY_DECIMALS'],
    [1e-7, 'TOO_MANY_DECIMALS'],
    ['90071992547409.92', 'AMOUNT_TOO_LARGE'],
  ];

  for (const [input, code] of rejections) {
    it(`rejects ${String(input)} with code ${code}`, () => {
      assert.throws(() => parseAmount(input), { name: 'TransferError', code });
    });
  }
});
