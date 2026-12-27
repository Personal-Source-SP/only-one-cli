# Guide: step-guide

Read this guide only when you write or fix a step guide.

## Sources

- Official documentation of the tool, with its version.
- Scripts and configuration in the repository.
- A real run of the procedure, or notes from the person who did it.

## Steps

1. State the result that the reader gets at the end.
2. List the accounts, permissions, and tools that the reader needs first.
3. Write one action in each step, with the exact button name or command.
4. After each task, describe the sign of success that the reader can see.
5. Put a warning before an action that can lose data, never after it.
6. List known failures by the symptom that the reader sees.

## Minimum

| Part | Minimum |
| :--- | :--- |
| Task | Goal, steps, and `Xong khi` |
| Hard-to-find control | One screenshot with the place marked |
| Risky action | What can be lost, and how to go back |
| Failure | Symptom, cause, and correction |

Never show a password, a token, or a private address in a command or a screenshot.

## Done When

- A person who has never done the task can finish it without help.
- Each command was run, or the text says `Chưa chạy thử`.
- Each task ends with a visible sign of success.
