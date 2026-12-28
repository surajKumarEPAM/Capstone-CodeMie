'use strict';

const { randomUUID } = require('node:crypto');
const { parseAmount } = require('./amount');

class TransferError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'TransferError';
    this.code = code;
  }
}

/**
 * Moves money between two accounts of the same user. All checks run before
 * any balance changes. The function is synchronous, so transfers cannot
 * interleave within one process.
 */
function transfer(store, { userId, sourceId, destinationId, amount }) {
  if (!userId) {
    throw new TransferError('NOT_LOGGED_IN', 'You must be logged in');
  }

  const cents = parseAmount(amount);
  if (cents === null) {
    throw new TransferError(
      'INVALID_AMOUNT',
      'Amount must be greater than 0 and have at most two decimal places'
    );
  }

  const source = store.getAccount(sourceId);
  const destination = store.getAccount(destinationId);
  if (!source || !destination || source.ownerId !== userId || destination.ownerId !== userId) {
    throw new TransferError('ACCOUNT_NOT_OWNED', 'Both accounts must belong to you');
  }
  if (source === destination) {
    throw new TransferError('SAME_ACCOUNT', 'Source and destination must be different accounts');
  }
  if (source.balanceCents < cents) {
    throw new TransferError('INSUFFICIENT_FUNDS', 'Insufficient funds');
  }

  const record = {
    referenceId: randomUUID(),
    timestamp: new Date().toISOString(),
    userId,
    sourceId,
    destinationId,
    amountCents: cents
  };

  source.balanceCents -= cents;
  destination.balanceCents += cents;
  store.addTransaction(record);

  return record;
}

module.exports = { transfer, TransferError };
