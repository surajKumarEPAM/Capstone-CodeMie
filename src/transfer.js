'use strict';

const { parseAmount } = require('./amount');
const { INSUFFICIENT_FUNDS, hasSufficientFunds } = require('./balance');

function refuse(code, message) {
  return { ok: false, code, message };
}

/**
 * Moves money between two accounts of the logged-in user.
 * accounts is a Map of account id to { ownerId, balanceCents }.
 * The function is synchronous, so transfers cannot interleave within one process.
 */
function transfer({ accounts, user, fromAccountId, toAccountId, amount }) {
  if (!user) {
    return refuse('NOT_LOGGED_IN', 'Login required');
  }
  const amountCents = parseAmount(amount);
  if (amountCents === null) {
    return refuse('INVALID_AMOUNT', 'Invalid amount');
  }
  const from = accounts.get(fromAccountId);
  const to = accounts.get(toAccountId);
  if (!from || !to || from.ownerId !== user.id || to.ownerId !== user.id) {
    return refuse('ACCOUNT_NOT_FOUND', 'Account not found');
  }
  if (fromAccountId === toAccountId) {
    return refuse('SAME_ACCOUNT', 'Source and destination accounts must be different');
  }
  if (!hasSufficientFunds(from, amountCents)) {
    return refuse('INSUFFICIENT_FUNDS', INSUFFICIENT_FUNDS);
  }

  from.balanceCents -= amountCents;
  to.balanceCents += amountCents;
  return { ok: true, fromBalanceCents: from.balanceCents, toBalanceCents: to.balanceCents };
}

module.exports = { transfer };
