# Implementation Plan — EPMCDMETST-84095

## Source

**Jira Story:** [EPMCDMETST-84095](https://jiraeu.epam.com/browse/EPMCDMETST-84095): Transfer money between a logged-in user's own accounts with validation and transaction record.

A logged-in user can transfer money between their own accounts. The amount must be greater than 0 and have at most two decimal places. If the source balance is too low, show "Insufficient funds". Each completed transfer creates a transaction record with a timestamp and reference ID.

## Acceptance Criteria

- **AC1 (Transfer between own accounts):** Given a user is logged in and the source and destination accounts both belong to that user, when the user submits a transfer request between those accounts, then the system allows the transfer.
- **AC2 (Reject zero amount):** Given a user is logged in, when the user submits a transfer request with amount 0, then the system rejects the transfer because the amount must be greater than 0.
- **AC3 (Reject negative amount):** Given a user is logged in, when the user submits a transfer request with a negative amount, then the system rejects the transfer because the amount must be greater than 0.
- **AC4 (Reject more than two decimal places):** Given a user is logged in, when the user submits a transfer request with an amount having more than two decimal places, then the system rejects the transfer because the amount must have at most two decimal places.
- **AC5 (Insufficient funds):** Given a user is logged in and the source account balance is too low to cover the transfer amount, when the user submits the transfer request, then the system shows "Insufficient funds".
- **AC6 (Transaction record):** Given a user is logged in, when a transfer completes successfully, then the system creates a transaction record for the completed transfer.
- **AC7 (Timestamp):** Given a user is logged in and a transfer completes successfully, when the resulting transaction record is viewed or queried, then it includes a timestamp.
- **AC8 (Reference ID):** Given a user is logged in and a transfer completes successfully, when the resulting transaction record is viewed or queried, then it includes a reference ID.

## Assumptions & Notes

None provided.

The story does not name a technology stack, source files or APIs. The repository has `src/` and `test/unit/` folders, which are listed below as target locations. File names inside them are to be decided during development.

## Scope

**In Scope:**

- Transfers between a logged-in user's own accounts
- Amount validation: greater than 0, at most two decimal places
- The "Insufficient funds" message
- A transaction record with a timestamp and reference ID for each completed transfer

**Out of Scope:** None stated.

## Task Breakdown (Prioritized)

### T1 — Validate the transfer amount

- **Goal:** Reject invalid amounts before a transfer is processed.
- **Implementation Details:** Check that the submitted amount is greater than 0 and has at most two decimal places. Reject the request if either check fails. Check decimal places on the submitted value, without rounding it first.
- **Dependencies:** None
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC2, AC3, AC4
- **Required Tests:** Unit tests: 0 and a negative amount are rejected; an amount with three decimal places is rejected; 0.01 and a valid two-decimal amount are accepted.

### T2 — Transfer between the user's own accounts

- **Goal:** Let a logged-in user move money between two of their accounts.
- **Implementation Details:** Accept a source account, destination account and amount. Require a logged-in user and confirm that both accounts belong to that user. Apply the T1 validation, then debit the source and credit the destination.
- **Dependencies:** T1
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC1
- **Required Tests:** Unit tests for the ownership check. Integration test: a transfer between own accounts updates both balances. Negative tests: a request without a logged-in user, or involving another user's account, does not transfer money.

### T3 — Handle insufficient funds

- **Goal:** Stop transfers that the source balance cannot cover.
- **Implementation Details:** Before moving money, compare the amount with the source balance. If the balance is too low, show "Insufficient funds" and leave both balances unchanged.
- **Dependencies:** T2
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC5
- **Required Tests:** Unit tests: an amount above the balance is refused; an amount equal to the balance is allowed. Integration or end-to-end test: the exact message is shown and balances are unchanged.

### T4 — Create a transaction record

- **Goal:** Record every completed transfer.
- **Implementation Details:** Create one transaction record when a transfer completes successfully. Do not record rejected transfers as completed transfers.
- **Dependencies:** T2, T3
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC6
- **Required Tests:** Integration tests: a completed transfer creates exactly one record; a rejected transfer creates no completed transfer record.

### T5 — Add a timestamp to the record

- **Goal:** Show when each transfer was completed.
- **Implementation Details:** Set a timestamp when the record is created, and return it when the record is viewed or queried.
- **Dependencies:** T4
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC7
- **Required Tests:** Unit test: the timestamp is set. Integration test: the queried record includes it.

### T6 — Add a reference ID to the record

- **Goal:** Give each completed transfer a reference.
- **Implementation Details:** Assign a reference ID when the record is created, and return it when the record is viewed or queried.
- **Dependencies:** T4
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC8
- **Required Tests:** Unit test: a reference ID is assigned. Integration test: the queried record includes it.

## Acceptance Criteria Coverage Matrix

| Acceptance Criterion | Tasks Covering It |
|---|---|
| AC1 | T2 |
| AC2 | T1 |
| AC3 | T1 |
| AC4 | T1 |
| AC5 | T3 |
| AC6 | T4 |
| AC7 | T5 |
| AC8 | T6 |

## Risks / Open Questions

1. Which technology stack, APIs and file names should be used?
2. What messages should be shown when an amount is rejected?
3. What format should the reference ID have, and must it be unique?
4. What format and time zone should the timestamp use?
5. May the source and destination be the same account?
6. How should partial failures and simultaneous transfers be handled? Without safeguards, balances or records could become inconsistent.
7. Should rejected or failed attempts be logged?

## Approval Gate

- Story: approved by the reviewer.
- Implementation plan: confirm approval before development starts.
