'use strict';

const { TransferError } = require('./errors');

const DECIMAL = /^-?\d+(\.\d+)?$/;
const UP_TO_TWO_PLACES = /^(\d+)(?:\.(\d{1,2}))?$/;

// Returns null if the value is not a non-negative, safely representable amount.
function toCents(value) {
  const match = UP_TO_TWO_PLACES.exec(String(value));
  if (!match) return null;
  const cents = Number(match[1] + (match[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

// Accepts a number or a plain decimal string and returns the amount in cents.
function parseAmount(value) {
  const isDecimalString = typeof value === 'string' && DECIMAL.test(value);
  const number = typeof value === 'number' || isDecimalString ? Number(value) : NaN;

  if (!Number.isFinite(number)) {
    throw new TransferError('INVALID_AMOUNT', 'Amount must be a number');
  }
  if (number <= 0) {
    throw new TransferError('AMOUNT_NOT_POSITIVE', 'Amount must be greater than 0');
  }
  // Inspects the submitted digits; "e-" covers tiny numbers such as 1e-7.
  if (/\.\d{3,}|e-/.test(String(value))) {
    throw new TransferError('TOO_MANY_DECIMALS', 'Amount must have at most two decimal places');
  }

  const cents = toCents(value);
  if (cents === null) {
    throw new TransferError('AMOUNT_TOO_LARGE', 'Amount is too large');
  }
  return cents;
}

module.exports = { parseAmount, toCents };
