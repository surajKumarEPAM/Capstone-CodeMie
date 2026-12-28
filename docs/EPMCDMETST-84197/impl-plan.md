# Implementation Plan — EPMCDMETST-84197

## Source
Jira Story: [EPMCDMETST-84197](https://jiraeu.epam.com/browse/EPMCDMETST-84197) — Transfer money between a logged-in user's own accounts with amount validation and insufficient-funds handling.

As a logged-in user, I want to transfer money between my own accounts, so that I can move funds as needed.

## Acceptance Criteria
- **AC1:** Given a user is logged in and has at least two accounts they own, when the user initiates a transfer from one owned account to another owned account, then the system allows the transfer action for the logged-in user between their own accounts.
- **AC2:** Given a user is logged in, when the user enters a transfer amount equal to 0 and attempts to transfer, then the system prevents the transfer because the amount must be greater than 0.
- **AC3:** Given a user is logged in, when the user enters a negative transfer amount and attempts to transfer, then the system prevents the transfer because the amount must be greater than 0.
- **AC4:** Given a user is logged in, when the user enters a transfer amount with more than two decimal places and attempts to transfer, then the system prevents the transfer because the amount must have at most two decimal places.
- **AC5:** Given a user is logged in and the source account balance is too low to cover the transfer amount, when the user attempts to submit the transfer, then the system displays "Insufficient funds".

## Assumptions & Notes
The ticket states no assumptions.

Repository observations (from reading `main` at `0a8c6aa`; tests were not run):
- `src/transferService.js`, `src/amount.js` and `src/errors.js` already contain logic for AC1–AC5.
- `test/unit/transferService.test.js` and `test/unit/amount.test.js` already contain tests for these criteria.
- Tests run with `npm test` (`node --test`).

The tasks below therefore verify the existing behaviour and change code or tests only where a gap is found. Do not rewrite working code.

## Scope
### In Scope
- Transfers between the logged-in user's own accounts.
- Amount validation: greater than 0 and at most two decimal places.
- The "Insufficient funds" message.

### Out of Scope
None stated.

## Task Breakdown (Prioritized)

### T1 — Verify transfers between own accounts
- **Goal:** A logged-in user can transfer between two accounts they own.
- **Implementation Details:** Confirm that `transfer` requires a logged-in user, checks ownership of both accounts and updates both balances.
- **Dependencies:** None.
- **Affected Paths:** `src/transferService.js`, `test/unit/transferService.test.js`
- **Acceptance Criteria Covered:** AC1
- **Required Tests:** Unit: a valid transfer updates both balances; a user who is not logged in, or uses an account they do not own, is refused.

### T2 — Verify amount validation
- **Goal:** Invalid amounts never move money.
- **Implementation Details:** Confirm that `parseAmount` rejects 0, negative amounts and amounts with more than two decimal places, without rounding.
- **Dependencies:** T1.
- **Affected Paths:** `src/amount.js`, `src/errors.js`, `test/unit/amount.test.js`, `test/unit/transferService.test.js`
- **Acceptance Criteria Covered:** AC2, AC3, AC4
- **Required Tests:** Unit: zero, negative and three-decimal amounts are rejected and balances stay unchanged; valid amounts are accepted.

### T3 — Verify insufficient-funds handling
- **Goal:** A transfer larger than the source balance is refused with "Insufficient funds".
- **Implementation Details:** Confirm that `transfer` checks the source balance before any update and returns the exact message.
- **Dependencies:** T1, T2.
- **Affected Paths:** `src/transferService.js`, `test/unit/transferService.test.js`
- **Acceptance Criteria Covered:** AC5
- **Required Tests:** Unit: an amount above the balance gives "Insufficient funds" and balances stay unchanged; an amount equal to the balance is allowed.

## Acceptance Criteria Coverage Matrix
| Acceptance Criterion | Tasks Covering It |
|---|---|
| AC1 | T1 |
| AC2 | T2 |
| AC3 | T2 |
| AC4 | T2 |
| AC5 | T3 |

## Risks / Open Questions
- AC5 says the system "displays" the message. No user interface was found on `main`; the service raises an error carrying the message. The ticket does not specify a user interface.
- The ticket does not specify how login is performed. The existing service receives a session containing a user ID.

## Approval Gate
The reviewer has approved the story.
