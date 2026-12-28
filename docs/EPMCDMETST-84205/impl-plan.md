# Implementation Plan — EPMCDMETST-84205

## Source
Jira Story: [EPMCDMETST-84205](https://jiraeu.epam.com/browse/EPMCDMETST-84205) — Enforce 10,000 UTC daily transfer limit across a user's own accounts

## Acceptance Criteria
- **AC1:** Given a logged-in user has a total of completed transfers for the current UTC day less than 10,000 When the user initiates a transfer between the user's own accounts such that (completed total + new transfer amount) is less than 10,000 Then the transfer is allowed (not blocked by the daily limit).
- **AC2:** Given a logged-in user has a total of completed transfers for the current UTC day When the user initiates a transfer between the user's own accounts such that (completed total + new transfer amount) is exactly 10,000 Then the transfer is allowed.
- **AC3:** Given a logged-in user has a total of completed transfers for the current UTC day When the user initiates a transfer between the user's own accounts such that (completed total + new transfer amount) is greater than 10,000 Then the system displays "Daily transfer limit exceeded" And the balances of both accounts remain unchanged.
- **AC4:** Given a transfer request was refused due to exceeding the daily limit When the user initiates another transfer in the same UTC day Then the refused transfer amount is not included in the completed-transfer total used to evaluate the new request against the 10,000 limit.
- **AC5:** Given the user completed transfers on a prior UTC calendar day When the UTC day rolls over to 00:00 UTC and the user initiates a transfer Then the completed-transfer total used for limit evaluation is reset to 0 for the new UTC day.
- **AC6:** Given a logged-in user has multiple own accounts and has completed transfers involving more than one of those accounts in the same UTC day When the user initiates a new transfer between the user's own accounts Then the daily limit evaluation uses the aggregate total of completed transfers across all of the user's own accounts for that UTC day.

## Assumptions & Notes
The story states no assumptions. The notes below come from the code on `main`:
- `transfer()` in `src/transferService.js` is synchronous, which keeps checks and balance updates atomic. It must stay synchronous.
- Only completed transfers are added to `transactions`. Each record has `userId`, `amount` and a UTC ISO `timestamp`.
- Amounts are handled in integer cents.
- There is no UI in the repository. The message is returned as the message of a `TransferError`.
- Tests run with `npm test` (`node --test`).

## Scope
**In Scope:**
- A 10,000 limit on completed transfers per user per UTC calendar day, across all of the user's own accounts
- Refusal with the required message and unchanged balances

**Out of Scope:**
None stated.

## Task Breakdown (Prioritized)

### T1 — Use one controllable timestamp per transfer
- **Goal:** Make UTC day behavior consistent and testable.
- **Implementation Details:**
  - Add an optional clock to the factory: `createTransferService(initialAccounts, { now = () => new Date() } = {})`.
  - Read the clock once in `transfer()` and use that value for the record `timestamp`. T2 uses the same value for the limit check.
- **Dependencies:** None
- **Affected Paths/Files:** `src/transferService.js`, `test/unit/transferService.test.js`
- **Acceptance Criteria Covered:** AC5
- **Required Tests:** Unit: the record timestamp matches the supplied clock; existing tests still pass with the default clock.

### T2 — Enforce the daily limit
- **Goal:** Refuse any transfer that would take the day's total above 10,000.
- **Implementation Details:**
  - Define the limit in cents (1_000_000).
  - Sum the amounts, in cents, of records whose `userId` is the session user and whose UTC date (first 10 characters of `timestamp`) matches that of the current transfer. Do not filter by account.
  - If total + new amount is greater than the limit, throw `TransferError('DAILY_LIMIT_EXCEEDED', 'Daily transfer limit exceeded')`.
  - Check before any balance changes or a record is stored, after the existing validations.
- **Dependencies:** T1
- **Affected Paths/Files:** `src/transferService.js`
- **Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5, AC6
- **Required Tests:** Unit: a single transfer of 10,000.01 is refused with the required message; existing tests still pass.

### T3 — Test limit boundaries and refusals
- **Goal:** Verify allowed and refused transfers at the limit.
- **Implementation Details:**
  - Add a `daily limit` test group with account balances above 10,000, so insufficient funds does not hide the limit.
  - Cover totals of 9,999.99 (allowed), exactly 10,000 (allowed) and 10,000.01 (refused), built from more than one transfer.
  - On refusal, assert the message, both balances and the record list are unchanged.
  - Complete 6,000, have 5,000 refused, then confirm 4,000 is allowed.
- **Dependencies:** T2
- **Affected Paths/Files:** `test/unit/transferService.test.js`
- **Acceptance Criteria Covered:** AC1, AC2, AC3, AC4
- **Required Tests:** Unit tests as listed above.

### T4 — Test UTC reset and aggregation across accounts
- **Goal:** Verify which transfers are counted.
- **Implementation Details:**
  - With the clock from T1, complete 10,000 at `23:59:59.999Z`, then confirm a transfer at `00:00:00.000Z` on the next day is allowed.
  - Make transfers from different source accounts of the same user and confirm they share one limit.
  - Confirm one user's transfers do not reduce another user's limit.
- **Dependencies:** T1, T2
- **Affected Paths/Files:** `test/unit/transferService.test.js`
- **Acceptance Criteria Covered:** AC5, AC6
- **Required Tests:** Unit tests as listed above.

## Acceptance Criteria Coverage Matrix
| Acceptance Criterion | Tasks Covering It |
|---|---|
| AC1 | T2, T3 |
| AC2 | T2, T3 |
| AC3 | T2, T3 |
| AC4 | T2, T3 |
| AC5 | T1, T2, T4 |
| AC6 | T2, T4 |

## Risks / Open Questions
- The story does not say which message wins when a transfer both exceeds the limit and lacks funds. This plan keeps the existing checks first, so "Insufficient funds" is shown.
- Transactions are held in memory, so the daily total is lost if the service restarts. Persistence is not part of this story.

## Approval Gate
- The user story is approved by the reviewer.
- Confirm approval of this plan before proceeding to development.
