# Guide: checklist

Read this guide only when you write or fix a checklist.

## Sources

- The approved plan, requirements, or backlog.
- Milestones and dates that the project owner confirmed.
- The current state from code or from the person who does the work.

## Steps

1. List the milestones, then the results that each milestone must deliver.
2. Write one task for each result that a person can check.
3. Split a task that has independent results or belongs to several milestones.
4. Order tasks by dependency in each milestone.
5. Select the shared steps, and set `testStep` to the test step.
6. Set the test step to `na` only for a task that needs no test.
7. Write the cases of each other task with the `test-cases` guide.

## Minimum

| Part | Minimum |
| :--- | :--- |
| Task name | The result, such as `Người dùng tạo được đơn hàng` |
| Task status | A value that a person or the code confirms |
| Task that needs a test | One case with `required: true` |
| Scope | One sentence about what the list does not cover |

Avoid names such as `Làm API` or `Sửa giao diện`. They do not say when the task is done.

## Done When

- Each task has one result and one milestone.
- Each requirement in the scope has a task.
- `check` reports no `missing-case` warning, or the report explains each one.
