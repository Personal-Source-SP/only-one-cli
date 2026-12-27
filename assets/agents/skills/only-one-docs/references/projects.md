# Standard: projects

Use this standard for pages that people use to track work. The checklist and the test cases read one status file.

## Required Structure

| Part | Rule |
| :--- | :--- |
| Folder | `docs/projects/NN-<slug>/index.html` |
| Title | `NN · <title>` in both `<title>` and `<h1>` |
| Source line | `<p class="source">` with the sources and the date |
| Opening | Progress totals, then `Quy ước` |
| Filters | Milestone, status, hide finished work, and clear |
| Groups | Milestones `A`, `B`, `C`, built from the status file |

## Status File

`docs/projects/tracker-data.js` is the only place for status. Edit this file, not the HTML.

| Field | Rule |
| :--- | :--- |
| `id` | Unique across milestones, tasks, and cases; never reuse a deleted id |
| `tasks[].steps` | Same order as `steps`: `todo`, `done`, or `na` |
| `testStep` | Index of the test step, from 0 |
| `cases[].level` | 1: correct flow and errors. 2: numbers match an approved answer |
| `cases[].agent` | `todo`, `passed`, `failed`, `blocked`, or `na` when only a person can run it |
| `cases[].tester` | `todo`, `passed`, `failed`, or `blocked` |
| `cases[].evidence` | Image path, command result, or response with secrets removed |

## Status Rules

- A task passes when a tester confirmed each required case and no run failed.
- A ticked test step with unconfirmed required cases shows `Tick sớm`.
- An agent never changes `expected` to make a case pass.
- After a code change, set the affected `agent` and `tester` values to `todo`.

## Content Warnings

`check` reads the status file once for both pages. A warning does not fail the check.

| Code | Meaning |
| :--- | :--- |
| `missing-case` | A task needs a test but has no required case |
| `case-steps` | A case has no action |
| `case-expected` | A case has no expected result |
| `case-evidence` | A case passed without evidence |
| `tracker-data` | The status file has an error or lacks `tasks` or `cases` |

## Apply Changes from the Page

Changes on the page stay in that browser. The user selects `Sao chép thay đổi` and sends the JSON.

1. Find each `id` and `field` in the status file.
2. Compare the current value with `from`. If they differ, ask the user before you write.
3. Write `to`, then ask the user to reload the page.
