# Implementation Plan — EPMCDMETST-84177

## Source

**Jira Story:** [EPMCDMETST-84177](https://jiraeu.epam.com/browse/EPMCDMETST-84177): Transfer money between a logged-in user's own accounts with amount validation and insufficient funds message.

A logged-in user can transfer money between their own accounts. The amount must be greater than 0 and have at most two decimal places. If the source balance is too low, show "Insufficient funds".

## Acceptance Criteria

**AC1: Successful transfer between the user's own accounts**
- Given a user is logged in
- And the user has at least two accounts that belong to them
- And the transfer amount is greater than 0
- And the transfer amount has at most two decimal places
- And the source account balance is sufficient
- When the user submits a transfer from one of their accounts to another of their accounts
- Then the system allows the transfer to be performed between the user's own accounts

**AC2: Amount equal to 0 is rejected**
- Given a user is logged in
- When the user enters a transfer amount of 0
- Then the system does not accept the transfer amount

**AC3: Negative amount is rejected**
- Given a user is logged in
- When the user enters a negative transfer amount
- Then the system does not accept the transfer amount

**AC4: More than two decimal places is rejected**
- Given a user is logged in
- When the user enters a transfer amount with more than two decimal places
- Then the system does not accept the transfer amount

**AC5: Insufficient funds message**
- Given a user is logged in
- And the source account balance is too low for the requested transfer amount
- When the user submits the transfer
- Then the system shows "Insufficient funds"

## Assumptions & Notes

- No assumptions are stated in the story.
- No non-functional requirements are provided.
- The repository contains the folders `src/` and `test/unit/` with only placeholder files. Affected paths are given at folder level because no file names are provided.

## Scope

**In Scope:**
- Transfers between a logged-in user's own accounts
- Amount validation: greater than 0 and at most two decimal places
- The "Insufficient funds" message when the source balance is too low

**Out of Scope:** None stated.

## Task Breakdown (Prioritized)

### T1 — Validate the transfer amount
- **Goal:** Accept only amounts that are greater than 0 and have at most two decimal places.
- **Implementation Details:** Add a validation step that rejects 0, negative amounts and amounts with more than two decimal places. Check decimal places on the entered value before any rounding, so that extra digits are not silently dropped.
- **Dependencies:** None
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC2, AC3, AC4
- **Required Tests:** Unit tests: 0, -1 and 1.234 are rejected; 0.01, 1, 1.2 and 1.23 are accepted.

### T2 — Check the source account balance
- **Goal:** Stop a transfer when the source balance is too low.
- **Implementation Details:** Compare the requested amount with the source account balance. If the balance is lower than the amount, refuse the transfer, return "Insufficient funds" and leave both balances unchanged.
- **Dependencies:** None
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC5
- **Required Tests:** Unit tests: an amount above the balance returns "Insufficient funds" and changes no balance; an amount equal to or below the balance passes the check.

### T3 — Perform the transfer between own accounts
- **Goal:** Move money from one of the user's accounts to another of their accounts.
- **Implementation Details:** Require a logged-in user. Confirm that the source and destination accounts both belong to that user and are different accounts. Run the T1 and T2 checks, then decrease the source balance and increase the destination balance by the amount.
- **Dependencies:** T1, T2
- **Affected Paths/Files:** `src/`, `test/unit/`
- **Acceptance Criteria Covered:** AC1
- **Required Tests:** Unit tests: a valid transfer updates both balances correctly; a transfer is refused when the user is not logged in, an account belongs to someone else, or both accounts are the same.

### T4 — Connect transfer submission and verify the complete flow
- **Goal:** Let the user submit a transfer and see the outcome.
- **Implementation Details:** Connect the submission entry point to the T3 transfer operation. Do not accept invalid amounts, and show "Insufficient funds" exactly as written when the balance is too low.
- **Dependencies:** T3
- **Affected Paths/Files:** `src/`, `test/`
- **Acceptance Criteria Covered:** AC1, AC2, AC3, AC4, AC5
- **Required Tests:** Integration or end-to-end tests: one scenario for each of AC1 to AC5.

## Acceptance Criteria Coverage Matrix

| Acceptance Criterion | Tasks Covering It |
|----------------------|-------------------|
| AC1 | T3, T4 |
| AC2 | T1, T4 |
| AC3 | T1, T4 |
| AC4 | T1, T4 |
| AC5 | T2, T4 |

## Risks / Open Questions

- The technology stack and the type of interface (user interface or API) are not specified.
- The method of user login and the source of account and balance data are not specified.
- No message is specified for rejected amounts.
- Handling of failures partway through a transfer and of simultaneous transfers is not specified.

## Approval Gate

- The reviewer has approved the story.
