'use strict';

const { randomUUID } = require('node:crypto');
const { parseAmount, toCents } = require('./amount');
const { TransferError } = require('./errors');

function requireUser(session) {
  if (!session?.userId) {
    throw new TransferError('NOT_LOGGED_IN', 'You must be logged in');
  }
  return session.userId;
}

function createTransferService(initialAccounts = []) {
  const accounts = new Map();
  const transactions = [];

  for (const { id, ownerId, balance } of initialAccounts) {
    const balanceCents = toCents(balance);
    if (balanceCents === null) {
      throw new TypeError(`Invalid balance for account ${id}`);
    }
    accounts.set(id, { id, ownerId, balanceCents });
  }

  // Missing and foreign accounts give the same error so account IDs are not disclosed.
  function findOwnAccount(userId, accountId) {
    const account = accounts.get(accountId);
    if (!account || account.ownerId !== userId) {
      throw new TransferError('ACCOUNT_NOT_FOUND', 'Account not found');
    }
    return account;
  }

  function getBalance(session, accountId) {
    return findOwnAccount(requireUser(session), accountId).balanceCents / 100;
  }

  // Must stay synchronous: that keeps the balance check and the updates atomic.
  function transfer(session, { sourceAccountId, destinationAccountId, amount } = {}) {
    const userId = requireUser(session);
    const source = findOwnAccount(userId, sourceAccountId);
    const destination = findOwnAccount(userId, destinationAccountId);
    if (source === destination) {
      throw new TransferError('SAME_ACCOUNT', 'Source and destination accounts must be different');
    }

    const cents = parseAmount(amount);
    if (cents > source.balanceCents) {
      throw new TransferError('INSUFFICIENT_FUNDS', 'Insufficient funds');
    }
    if (!Number.isSafeInteger(destination.balanceCents + cents)) {
      throw new TransferError('AMOUNT_TOO_LARGE', 'Amount is too large');
    }

    // Built before the balances change, so a failure here leaves them untouched.
    const record = Object.freeze({
      referenceId: randomUUID(),
      timestamp: new Date().toISOString(),
      userId,
      sourceAccountId,
      destinationAccountId,
      amount: cents / 100,
    });

    source.balanceCents -= cents;
    destination.balanceCents += cents;
    transactions.push(record);
    return record;
  }

  function listTransactions(session) {
    const userId = requireUser(session);
    return transactions.filter((record) => record.userId === userId);
  }

  return { transfer, getBalance, listTransactions };
}

module.exports = { createTransferService };
