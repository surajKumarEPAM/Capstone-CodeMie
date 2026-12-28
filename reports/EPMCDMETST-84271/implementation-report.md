# Implementation Report: EPMCDMETST-84271

- **Jira ticket:** [EPMCDMETST-84271](https://jiraeu.epam.com/browse/EPMCDMETST-84271): Prevent duplicate transfer processing using request ID idempotency
- **Plan:** `docs/EPMCDMETST-84271/impl-plan.md`
- **Test status:** The tests have not been run.

## Acceptance criteria coverage

Tests are in the `EPMCDMETST-84271: request ID idempotency` block. Other `AC` labels in the test file belong to earlier work.

| Acceptance criterion | Source | Test (`test/unit/transferService.test.js`) |
|---|---|---|
| AC1: identical replay returns the original transaction | `src/transferService.js` (`transfer`, `isSameTransfer`, `rememberRequest`) | `AC1: an identical replay returns the original record and moves no money` |
| AC2: different source account is rejected | `src/transferService.js` (`isSameTransfer`) | `AC2: refuses a different source account` |
| AC3: different destination account is rejected | `src/transferService.js` (`isSameTransfer`) | `AC3: refuses a different destination account` |
| AC4: different amount is rejected | `src/transferService.js` (`isSameTransfer`) | `AC4: refuses a different amount` |
| AC5: missing request ID is refused | `src/transferService.js` (`requireRequestId`) | `AC5: refuses a request without a request ID` |

## Choices the story did not specify

- The request field is named `requestId`.
- A request ID must be a non-empty string. Numbers, objects and other types are refused with "Request ID is required". This is stricter than the plan, which names only `undefined`, `null` and an empty string as missing. An object would never match on replay and could move money twice.
- A request ID containing only spaces is accepted. IDs are compared exactly, with no trimming or case folding, and have no length limit.
- Request IDs are scoped to the logged-in user.
- Only a completed transfer claims a request ID. A refused one can be retried with the same ID.
- Amounts are compared in cents, so `25`, `"25"` and `"25.00"` are identical.
- The login check comes first, then the request ID check, then the replay lookup. Account, amount and funds checks apply only to new request IDs.
- A reused ID with an invalid changed value gets "Request ID already used".
- The transaction record does not include the request ID.
- Completed request IDs are held in memory with no expiry, and are lost on restart.

## Note for callers

This is a breaking change: a call to `transfer` without a request ID is now refused.
