'use strict';

const INSUFFICIENT_FUNDS = 'Insufficient funds';

function hasSufficientFunds(account, amountCents) {
  return account.balanceCents >= amountCents;
}

module.exports = { INSUFFICIENT_FUNDS, hasSufficientFunds };
