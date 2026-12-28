'use strict';

const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

/**
 * Converts an amount (number or decimal string) to integer cents.
 * Returns null if the amount is not greater than 0, has more than two
 * decimal places, or is too large to be represented exactly.
 */
function parseAmount(amount) {
  if (typeof amount !== 'number' && typeof amount !== 'string') {
    return null;
  }
  const text = String(amount);
  if (!AMOUNT_PATTERN.test(text)) {
    return null;
  }
  const [whole, fraction = ''] = text.split('.');
  const cents = Number(whole + fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

module.exports = { parseAmount };
