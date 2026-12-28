# Implementation Plan — EPMCDMETST-84187

## Source

**Jira Story:** [EPMCDMETST-84187](https://jiraeu.epam.com/browse/EPMCDMETST-84187): Transfer money between a logged-in user's own accounts with validation and transaction record

## Acceptance Criteria

- **AC1:** Given a user is logged in and selects a source account and destination account that both belong to the user, when the user submits a transfer, then the system allows the transfer between those accounts.
- **AC2:** Given a user is logged in, when the user enters a transfer amount that is 0 or less, then the system does not accept the amount.
- **AC3:** Given a user is logged in, when the user enters a transfer amount with more than two decimal places, then the system does not accept the amount.
- **AC4:** Given a user is logged in and the source account balance is too low, when the user submits the transfer, then the system shows "Insufficient funds".
- **AC5:** Given a transfer is completed successfully, when the system finalizes the transfer, then it creates a transaction record including a timestamp and a reference ID.

## Assumptions & Notes

None provided.

## Scope

**In Scope:**
- Transfers between a logged-in user's own accounts
- Validation of the transfer amount
- The "Insufficient funds" message
- A transaction record with a timestamp and reference ID for each completed transfer

**Out of Scope:** None stated.

## Task Breakdown (Prioritized)

### T1 — Transfer between the user's own accounts
- **Goal:** Let a logged-in user move money between two of their own accounts.
- **Implementation Details:** Accept a source account, a destination account and an amount from a logged-in user. Confirm that both accounts belong to that user. Move the amount from the source account to the destination account.
- **Dependencies:** None
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC1
- **Required Tests:** Unit: a transfer between two owned accounts changes both balances by the amount. Integration: a logged-in user can submit a transfer.

### T2 — Validate the transfer amount
- **Goal:** Reject invalid amounts.
- **Implementation Details:** Before any balance changes, reject an amount that is 0 or less, or that has more than two decimal places.
- **Dependencies:** T1
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC2, AC3
- **Required Tests:** Unit: 0 and -0.01 are rejected, 1.001 is rejected, 0.01 and 1.25 are accepted. Balances stay unchanged after a rejection.

### T3 — Handle insufficient funds
- **Goal:** Stop a transfer when the source balance is too low.
- **Implementation Details:** Before any balance changes, compare the amount with the source balance. If the balance is too low, stop the transfer and show "Insufficient funds".
- **Dependencies:** T1
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC4
- **Required Tests:** Unit: an amount above the source balance returns "Insufficient funds" and leaves both balances unchanged. Integration: the user is shown the message.

### T4 — Create the transaction record
- **Goal:** Record each completed transfer.
- **Implementation Details:** When a transfer completes successfully, create a transaction record that includes a timestamp and a reference ID.
- **Dependencies:** T1, T2, T3
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC5
- **Required Tests:** Unit: a completed transfer creates one record with a timestamp and a reference ID, and a rejected transfer creates none. Integration: the record exists after a submitted transfer completes.

## Acceptance Criteria Coverage Matrix

| Acceptance Criterion | Tasks Covering It |
|---|---|
| AC1 | T1 |
| AC2 | T2 |
| AC3 | T2 |
| AC4 | T3 |
| AC5 | T4 |

## Risks / Open Questions

- The language, framework, data storage and login mechanism are not specified.
- `src/` and `test/unit/` contain only placeholder files on `main`, so specific file names are not defined. A location for integration tests is not defined.
- The message shown for an invalid amount is not specified.
- The behavior when the source and destination are the same account is not specified.
- The behavior when a selected account does not belong to the user is not specified beyond AC1 allowing transfers between owned accounts.
- The format of the reference ID is not specified.

## Approval Gate

- The reviewer has approved the story.
