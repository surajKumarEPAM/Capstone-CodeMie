'use strict';

/** In-memory storage for accounts and transaction records. */
function createStore(initialAccounts = []) {
  const accounts = new Map(
    initialAccounts.map((account) => [account.id, { ...account }])
  );
  const transactions = [];

  return {
    getAccount: (id) => accounts.get(id),
    addTransaction: (record) => {
      transactions.push(Object.freeze({ ...record }));
    },
    listTransactions: () => [...transactions]
  };
}

module.exports = { createStore };
