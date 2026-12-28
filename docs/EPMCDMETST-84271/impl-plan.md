# Implementation Plan — EPMCDMETST-84271

## Source

**Jira Story:** [EPMCDMETST-84271](https://jiraeu.epam.com/browse/EPMCDMETST-84271): Prevent duplicate transfer processing using request ID idempotency

> A logged-in user must not be charged twice when the same transfer request is sent again, so that money is not moved by mistake. Every transfer request includes a request ID. If the same user sends a request ID that already completed, with the same source account, destination account and amount, return the original transaction record and do not move money again. If the request ID is reused with a different source account, destination account or amount, show "Request ID already used" and move no money. A request without a request ID is refused with the message "Request ID is required".

## Acceptance Criteria

- **AC1:** Replay completed transfer with same request ID and identical transfer details returns original transaction
- **AC2:** Reuse completed request ID with different source account is rejected
- **AC3:** Reuse completed request ID with different destination account is rejected
- **AC4:** Reuse completed request ID with different amount is rejected
- **AC5:** Transfer request without request ID is refused with required message

## Assumptions & Notes

The story states no assumptions. The notes below come from the code on `main` or are planning choices.

**Current code**
- `createTransferService` in `src/transferService.js` keeps accounts and transactions in memory.
- `transfer(session, { sourceAccountId, destinationAccountId, amount })` is synchronous, which keeps the balance check and the updates atomic. It must stay synchronous so that two identical requests cannot both pass the request ID lookup.
- Errors are raised as `TransferError(code, message)`. Here, "show" a message means throwing this error with that exact message.
- Tests run with `npm test` (`node --test`).

**Planning choices**
- The request is passed to `transfer` in a new `requestId` field.
- Request IDs are scoped to the logged-in user.
- Only a completed transfer claims a request ID. A refused transfer does not.
- A missing request ID means `undefined`, `null` or an empty string.
- Amounts are compared in cents, so `25`, `"25"` and `"25.00"` are the same amount.

## Scope

**In Scope:**
- Require a request ID on every transfer request.
- Return the original transaction record for an identical replay, without moving money.
- Refuse reuse of a completed request ID with a different source account, destination account or amount.

**Out of Scope:** None stated.

## Task Breakdown (Prioritized)

Order: T1, then T2, then T3. Release all three together, because replay handling is incomplete until T3 is done.

### T1 — Require a request ID on every transfer

**Goal:** Refuse any transfer request that has no request ID.

**Implementation Details:**
1. In `transfer`, read `requestId` from the request object.
2. After `requireUser(session)` and before any account or amount check, throw `TransferError('REQUEST_ID_REQUIRED', 'Request ID is required')` if the request ID is missing.
3. Update the `request()` helper in the existing tests so that each call gets a new, unique `requestId` by default. Without this, existing transfer tests will fail. Tests that make several transfers must keep getting distinct IDs.

**Dependencies:** None

**Affected Paths/Files:**
- `src/transferService.js`
- `test/unit/transferService.test.js`

**Acceptance Criteria Covered:** AC5

**Required Tests (unit):**
- An omitted, `null` or empty request ID is refused with "Request ID is required"; balances and transaction history are unchanged.
- A request without a session is still refused with "You must be logged in".
- All existing tests pass.

### T2 — Return the original record for an identical replay

**Goal:** Prevent a repeated request from moving money a second time.

**Implementation Details:**
1. Inside `createTransferService`, keep a map of completed requests keyed by user ID and then by request ID (nested maps, not joined strings).
2. After a transfer succeeds, store the transaction record and its amount in cents under that key.
3. After the request ID check from T1, and before account lookup, amount validation and the funds check, look up the key.
4. If the source account, destination account and amount in cents all match, return the stored record. Do not change balances or add a transaction.

**Dependencies:** T1

**Affected Paths/Files:**
- `src/transferService.js`
- `test/unit/transferService.test.js`

**Acceptance Criteria Covered:** AC1

**Required Tests (unit):**
- An identical replay returns the original record (same `referenceId` and `timestamp`); balances change once and only one record exists.
- A replay still returns the original record when the source balance is now lower than the amount.
- The same amount written as `25`, `"25"` or `"25.00"` counts as identical.
- Another user sending the same request ID for their own accounts is processed as a new transfer.
- A request ID from a refused transfer (for example, insufficient funds) can be used again.

### T3 — Refuse reuse of a request ID with different details

**Goal:** Move no money when a completed request ID is reused for a different transfer.

**Implementation Details:**
1. In the lookup from T2, if the request ID is already stored and the source account, destination account or amount differs, throw `TransferError('REQUEST_ID_ALREADY_USED', 'Request ID already used')`.
2. This check comes before account and amount validation, so a changed value that is also invalid (unknown account, zero amount) gets the same message.
3. Leave the stored record unchanged.

**Dependencies:** T2

**Affected Paths/Files:**
- `src/transferService.js`
- `test/unit/transferService.test.js`

**Acceptance Criteria Covered:** AC2, AC3, AC4

**Required Tests (unit):**
- A different source account is refused with "Request ID already used".
- A different destination account is refused with the same message.
- A different amount is refused with the same message.
- A changed value that is also invalid is refused with the same message.
- After each refusal, balances and history are unchanged, and replaying the original request still returns the original record.
- Tests for a different source or destination need a third account owned by the same user, set up without breaking existing assertions.

## Acceptance Criteria Coverage Matrix

| Acceptance Criterion | Tasks Covering It |
|----------------------|-------------------|
| AC1 | T2 |
| AC2 | T3 |
| AC3 | T3 |
| AC4 | T3 |
| AC5 | T1 |

## Risks / Open Questions

- **Storage lifetime:** Completed request IDs are held in memory, like accounts and transactions, so they are lost on restart. The story does not ask for persistence or an expiry period.
- **Breaking change:** Any caller of `transfer` that sends no request ID will now be refused.
- **Request ID format:** The story does not define type, length or format, or say whether a value containing only spaces counts as missing.
- **Refused transfers:** The story covers completed request IDs only. Confirm that a request ID from a refused transfer may be used again.
- **Repository details:** None missing.

## Approval Gate

The reviewer has approved the story. No further confirmation is required for this plan.
