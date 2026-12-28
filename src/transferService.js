'use strict';

const { randomUUID } = require('node:crypto');
const { parseAmount, toCents } = require('./amount');
const { TransferError } = require('./errors');

const DAILY_LIMIT_CENTS = 1_000_000;

function requireUser(session) {
  if (!session?.userId) {
    throw new TransferError('NOT_LOGGED_IN', 'You must be logged in');
  }
  return session.userId;
}

function createTransferService(initialAccounts = [], { now = () => new Date() } = {}) {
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

  // Total of the user's completed transfers, from any account, on the UTC date of the timestamp.
  function completedCentsOnDay(userId, timestamp) {
    const day = timestamp.slice(0, 10);
    return transactions
      .filter((record) => record.userId === userId && record.timestamp.slice(0, 10) === day)
      .reduce((total, record) => total + toCents(record.amount), 0);
  }

  function getBalance(session, accountId) {
    return findOwnAccount(requireUser(session), accountId).balanceCents / 100;
  }

  // Must stay synchronous: that keeps the balance and limit checks and the updates atomic.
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

    // Read once, so the limit check and the record always fall on the same day.
    const timestamp = now().toISOString();
    if (completedCentsOnDay(userId, timestamp) + cents > DAILY_LIMIT_CENTS) {
      throw new TransferError('DAILY_LIMIT_EXCEEDED', 'Daily transfer limit exceeded');
    }

    // Built before the balances change, so a failure here leaves them untouched.
    const record = Object.freeze({
      referenceId: randomUUID(),
      timestamp,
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
