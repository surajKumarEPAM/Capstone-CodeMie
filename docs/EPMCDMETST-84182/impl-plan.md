# Implementation Plan — EPMCDMETST-84182

## Source

**Jira Story:** [EPMCDMETST-84182](https://jiraeu.epam.com/browse/EPMCDMETST-84182) — Transfer money between a logged-in user's own accounts with amount validation and insufficient funds message.

As a logged-in user, I want to transfer money between my own accounts, so that I can move funds as needed.

## Acceptance Criteria

- **AC1:** Given the user is logged in and has at least two accounts they own, when the user initiates a transfer from one owned account to another owned account with a valid amount, then the system allows the transfer between the user's own accounts.
- **AC2:** Given the user is logged in and is entering a transfer amount, when the user enters an amount equal to 0, then the system rejects the amount because it must be greater than 0.
- **AC3:** Given the user is logged in and is entering a transfer amount, when the user enters a negative amount, then the system rejects the amount because it must be greater than 0.
- **AC4:** Given the user is logged in and is entering a transfer amount, when the user enters an amount with exactly two decimal places, then the system accepts the amount as valid.
- **AC5:** Given the user is logged in and is entering a transfer amount, when the user enters an amount with one decimal place or no decimal places, then the system accepts the amount as valid.
- **AC6:** Given the user is logged in and is entering a transfer amount, when the user enters an amount with more than two decimal places, then the system rejects the amount because it must have at most two decimal places.
- **AC7:** Given the user is logged in and attempts a transfer from a source account, when the source account balance is too low to cover the transfer amount, then the system shows the message "Insufficient funds".

## Assumptions & Notes

None provided.

## Scope

**In Scope:**
- Transfers by a logged-in user between accounts they own.
- Amount validation: greater than 0, with at most two decimal places.
- The "Insufficient funds" message when the source balance is too low.

**Out of Scope:** None stated.

## Task Breakdown (Prioritized)

### T1 — Validate that the amount is greater than 0
- **Goal:** Reject zero and negative transfer amounts.
- **Implementation Details:** Add an amount validation rule that rejects any value less than or equal to 0.
- **Dependencies:** None.
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC2, AC3
- **Required Tests:** Unit tests: `0` is rejected, `-1` is rejected, `0.01` is accepted.

### T2 — Validate the number of decimal places
- **Goal:** Accept amounts with up to two decimal places and reject those with more.
- **Implementation Details:** Extend the amount validation from T1 to check the number of decimal places in the entered amount.
- **Dependencies:** T1.
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC4, AC5, AC6
- **Required Tests:** Unit tests: `10.25`, `10.5` and `10` are accepted; `10.123` is rejected.

### T3 — Transfer money between the user's own accounts
- **Goal:** Let a logged-in user move funds from one owned account to another.
- **Implementation Details:** Add the transfer operation. Require a logged-in user, confirm that the user owns both accounts, apply the T1 and T2 validation, then move the amount from the source account to the destination account.
- **Dependencies:** T1, T2.
- **Affected Paths/Files:** `src/`, `test/`
- **Acceptance Criteria Covered:** AC1
- **Required Tests:** Unit tests: a valid transfer updates both balances; a transfer involving an account the user does not own is not allowed; a user who is not logged in cannot transfer. Integration test: a logged-in user completes a transfer between two owned accounts.

### T4 — Show "Insufficient funds"
- **Goal:** Tell the user when the source balance cannot cover the transfer.
- **Implementation Details:** Before moving funds, compare the source balance with the amount. If the balance is lower than the amount, do not perform the transfer and show "Insufficient funds".
- **Dependencies:** T3.
- **Affected Paths/Files:** `src/`, `test/`
- **Acceptance Criteria Covered:** AC7
- **Required Tests:** Unit tests: an amount above the balance produces the exact message; an amount equal to the balance is allowed. Integration test: the message is shown to the user.

## Acceptance Criteria Coverage Matrix

| Acceptance Criterion | Tasks Covering It |
|---|---|
| AC1 | T3 |
| AC2 | T1 |
| AC3 | T1 |
| AC4 | T2 |
| AC5 | T2 |
| AC6 | T2 |
| AC7 | T4 |

## Risks / Open Questions

- The story does not specify a technology stack, and `src/` and `test/unit/` contain only placeholder files. Paths are therefore given at folder level.
- The story does not describe how login, account ownership or balances are provided or stored.
- Message text for rejected amounts is not specified.
- Behavior when the source and destination are the same account is not specified.
- Handling of partial failures and concurrent transfers is not specified.
- The story does not say whether trailing zeros beyond two decimal places (for example `10.100`) are valid.

## Approval Gate

The reviewer has approved the user story.
