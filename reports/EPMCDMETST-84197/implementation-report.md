# Implementation Report: EPMCDMETST-84197

- Jira ticket: [EPMCDMETST-84197](https://jiraeu.epam.com/browse/EPMCDMETST-84197)
- Plan: `docs/EPMCDMETST-84197/impl-plan.md`

## Result
The source and tests already on `main` cover AC1 to AC5, based on reading them against the plan tasks T1 to T3. No gap was found, so no source or test file was changed. This branch adds only this report and the seed data (the plan commit comes from the test branch).

## Acceptance criteria coverage
| AC | Source | Test |
|---|---|---|
| AC1: transfer between own accounts | `src/transferService.js` (`requireUser`, `findOwnAccount`, `transfer`) | `test/unit/transferService.test.js`: "AC1: updates both balances", "requires a logged-in user", "refuses another user's account as source or destination" |
| AC2: amount 0 is refused | `src/amount.js` (`parseAmount`) | `test/unit/amount.test.js`: "AC2: rejects zero"; `test/unit/transferService.test.js`: "AC2: a zero amount moves no money" |
| AC3: negative amount is refused | `src/amount.js` (`parseAmount`) | `test/unit/amount.test.js`: "AC3: rejects negative amounts"; `test/unit/transferService.test.js`: "AC3: a negative amount moves no money" |
| AC4: more than two decimal places is refused | `src/amount.js` (`parseAmount`) | `test/unit/amount.test.js`: "AC4: rejects more than two decimal places without rounding"; `test/unit/transferService.test.js`: "AC4: an amount with three decimal places moves no money" |
| AC5: "Insufficient funds" | `src/transferService.js` (`transfer`), `src/errors.js` (`TransferError`) | `test/unit/transferService.test.js`: "AC5: shows \"Insufficient funds\" and leaves balances unchanged", "allows an amount equal to the balance" |

Tests labelled AC6 to AC8 in `test/unit/transferService.test.js` cover transaction records. Those labels are not criteria of this story.

## Choices the story did not specify
These come from the existing code and were kept.
- There is no user interface. "Displays" is met by a `TransferError` whose message is "Insufficient funds"; a caller has to show it.
- Login is represented by a session object `{ userId }`.
- Accounts and transactions are held in memory.
- Amounts may be numbers or plain decimal strings, and are calculated in cents.
- A string with trailing zeros beyond two places, such as "10.500", is refused.
- An amount equal to the source balance is allowed.
- Missing accounts and other users' accounts give the same "Account not found" message.
- The source and destination accounts must differ.

## Test status
The tests have not been run.
