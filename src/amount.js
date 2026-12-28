'use strict';

const AMOUNT_PATTERN = /^(\d+)(?:\.(\d{1,2}))?$/;

/**
 * Converts an entered amount to integer cents.
 * Only strings are accepted, so the digits are checked exactly as entered.
 * Returns null if the amount is not acceptable.
 */
function parseAmount(value) {
  if (typeof value !== 'string') {
    return null;
  }
  const match = AMOUNT_PATTERN.exec(value);
  if (!match) {
    return null;
  }
  const [, whole, fraction = ''] = match;
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

module.exports = { parseAmount };
