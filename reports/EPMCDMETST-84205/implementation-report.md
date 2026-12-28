# Implementation Report: EPMCDMETST-84205

- Jira ticket: [EPMCDMETST-84205](https://jiraeu.epam.com/browse/EPMCDMETST-84205)
- Plan: `docs/EPMCDMETST-84205/impl-plan.md`

## Acceptance criteria coverage

Tests are in the `daily limit` group.

| Criterion | Source | Test (`test/unit/transferService.test.js`) |
|---|---|---|
| AC1: total below 10,000 is allowed | `src/transferService.js` | `AC1: allows a total below 10,000` |
| AC2: total of exactly 10,000 is allowed | `src/transferService.js` | `AC2: allows a total of exactly 10,000` |
| AC3: total above 10,000 is refused, balances unchanged | `src/transferService.js` | `AC3: refuses a total of 10,000.01 and changes nothing`, `AC3: refuses a single transfer of 10,000.01` |
| AC4: refused transfers do not count | `src/transferService.js` | `AC4: a refused transfer does not count towards the limit` |
| AC5: reset at 00:00 UTC | `src/transferService.js` | `AC5: the total starts again from 0 at 00:00 UTC`, `AC5: uses the UTC date, not the date of a local offset` |
| AC6: one total across the user's own accounts | `src/transferService.js` | `AC6: shares one limit across all of the user's accounts`, `AC6: keeps a separate limit for each user` |

## Choices not specified by the story

- Existing checks run first, so a transfer that both lacks funds and exceeds the limit shows "Insufficient funds".
- Every completed transfer counts, including money moved back to an account it came from.
- The error code is `DAILY_LIMIT_EXCEEDED`.
- The limit is a constant in the code and is not configurable.
- `createTransferService` accepts an optional `now` clock.
- The day's total is calculated from the in-memory transaction records, so it is lost if the service restarts.

## Test status

The tests have not been run.
