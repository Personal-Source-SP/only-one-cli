# Guide: audit

Read this guide only when you write or fix a audit.

## Sources

- The reference: a design, a mock, or an approved version.
- The current version: a running environment and its code.
- Decisions that allow an intentional difference.

## Steps

1. Agree on the reference, the environment, and the scope.
2. Divide the scope into areas and list them before you compare.
3. Compare one area at a time under the same data and screen size.
4. Record the reference, the current state, the severity, and the evidence.
5. Separate an error from an intentional difference. Name the decision for the second.
6. Order the work list by severity, then update the totals.

## Minimum

| Part | Minimum |
| :--- | :--- |
| Area | One card, also when nothing differs |
| Finding | Reference, current state, severity, and evidence |
| Evidence | An image pair, or a file and line |
| Intentional difference | The person or document that approved it |

Use an image pair for a visual difference. Use text for a difference in behavior.

## Done When

- Each area in the scope has a card and a row in the coverage table.
- Another person can repeat each finding from its evidence.
- The totals match the number of findings.
