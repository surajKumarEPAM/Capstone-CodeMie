Implementation Plan — BLOOM-001

Source
Jira Story: EPMCDMETST-84073 — Transfer money between a user's own accounts with validation and transaction recording

Acceptance Criteria:
AC1. Given I am a logged-in user And the selected source account belongs to me And the selected destination account belongs to me When I initiate a transfer Then the transfer is not rejected due to account ownership validation

AC2. Given I am a logged-in user And the selected source account does not belong to me When I initiate a transfer Then the transfer is rejected due to failed account ownership validation

AC3. Given I am a logged-in user And the selected destination account does not belong to me When I initiate a transfer Then the transfer is rejected due to failed account ownership validation

AC4. Given I am a logged-in user When I enter a transfer amount that is greater than 0 and has no more than two decimal places Then the amount validation passes

AC5. Given I am a logged-in user When I enter a transfer amount of 0 Then the amount validation fails and the transfer is not accepted

AC6. Given I am a logged-in user When I enter a transfer amount with more than two decimal places Then the amount validation fails and the transfer is not accepted

AC7. Given I am a logged-in user And the source account balance is less than the transfer amount When I initiate a transfer Then the system displays "Insufficient funds"

AC8. Given I am a logged-in user And I complete a transfer between my own accounts When the transfer is completed Then a transaction record is created that includes a timestamp and a reference ID

Assumptions & Notes
None provided.

Scope
In Scope:
- Transfer money between a logged-in user's own accounts.
- Account ownership validation for both source and destination accounts.
- Amount validation: greater than 0 and max two decimal places.
 - Insufficient funds handling with exact message: "Insufficient funds".
- Transaction recording with timestamp and reference ID on completion.
Out of Scope:
None stated.

TaSk Breakdown (Prioritized):

T1 — Define transfer input contract and validation rules
Goal: Ensure the transfer request carries source account, destination account, and amount in a form that can be validated against the story rules.
Implementation Details:
- Identify where transfer requests are accepted (eg, service/controller/command handler).
- Define or update a transfer request model with fields: sourceAccountId, destinationAccountId, amount.
  - Amount validation: reject <= 0.
  - Amount format: enforce max 2 decimal places (without gearshifting to a specific numeric type in this plan).
- Define vailure responses so the caller can distinguish: ownership validation failure, amount validation failure, insufficient funds.
Dependencies: None
Affected Paths/Files:
 - docs/BLOOM-001/impl-plan.md (for traced changes only)
 - <Unspecified: implementation code paths not provided in the story>
Acceptance Criteria Covered: AC4, AC5, AC6
Required Tests:
- Unit tests: amount validation (positive, zero, > 2 decimals)

T2 — Implement account ownership validation (source & destination)
Goal: Ensure the transfer is allowed only between accounts belonging to the logged-in user.
 Implementation Details:
- Determine how the current user identity is represented in the application (eg, currentUserId); use existing mechanism (not specified in the story).
- Before at transfer initiation: verify source account is owned by the current user; if not, reject the transfer.
- Verify destination account is owned by the current user; if not, reject the transfer.
Dependencies: T1
Affected Paths/Files:
- docs/BLOOM-001/impl-plan.md (for traced changes only)
- <Unspecified: implementation code paths not provided in the story>
Acceptance Criteria Covered: AC1, AC2, AC3
Required Tests:
- Unit tests: ownership validation pass (both owned);
- Unit tests: rejects when source not owned;
- Unit tests: rejects when destination not owned

D3 — Implement balance sufficiency check and error message
Goal: Prevent transfers when source balance is too low and return the exact required message.
Implementation Details:
- At transfer initiation, retrieve the source account balance (via existing data access layer, not specified).
- Compare source balance to the transfer amount.
- If source balance < amount, reject transfer and ensure the system displays the message: "Insufficient funds".
 - Ensure this check occurs after ownership and amount validation.
Dependencies: T1, T2
Affected Paths/Files:
- docs/BLOOM-001/impl-plan.md (for traced changes only)
- <Unspecified: implementation code paths not provided in the story>
Acceptance Criteria Covered: AC7
Required Tests:
- Unit tests: balance < amount → reject with "Insufficient funds"

D4 — Implement transfer execution and transaction recording
Goal: On success, move funds between the user's accounts and record a transaction with timestamp and reference ID.
Implementation Details:
- Debit source account and credit destination account by the validated amount.
 - On transfer completion, create a transaction record that includes a timestamp and a reference ID.
Dependencies: T1, T2, T3
Affected Paths/Files:
- docs/BLOOM-001/impl-plan.md (for traced changes only)
- <Unspecified: implementation code paths not provided in the story>
Acceptance Criteria Covered: AC8 Required Tests:
- Integration tests: successful transfer creates a transaction with timestamp and reference ID

T5 — End-to-end acceptance tests mapping the GARKIN aceptance criteria
Goal: Verify all acceptance criteria scenarios are testable at a system behavior level.
Implementation Details:
- Add e2e/service-level tests to cover AC1-AC8 directly as described in the aceptance criteria, including exact message verification for "Insufficient funds".
- Align assertions to Given/When/Then results for each criterion.
Dependencies: T1, T2, T3, T4
Affected Paths/Files:
 - docs/BLOOM-001/impl-plan.md (for traced changes only)
 - <Unspecified: test paths not provided in the story>
Acceptance Criteria Covered: AC1, AC2, AC3, AC4, AC2, AC6, AC7, AC2
Required Tests:
- E:E tests: cover AC2� AC8 success and failure scenarios

Acceptance Criteria Coverage Matrix:
Acceptance Criterion	TaSks Covering It:
---------------------------------------------
AC1		T2, T5
AC2		T2, T5
AC3		T2, T5
AC4		T1, T5
AC5		T1, T5
AC6		T1, T5
AC7		T3, T5
AC8		T4, T5

Resks / Open Questions:
- Implementation code location/tech stack is not provided in the story; this plan avoids specifying files outside docs.
- It is not specified how to "display" Insufficient funds (UI vs API error); tests should verify the message in the system output channel used by the project.

 Approval Gate:
- Confirm approval received before proceeding to development.
