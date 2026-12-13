---
description: "No-Sleep / No Busy-Wait — ban sleep commands and polling loops; enforce approved async alternatives"
alwaysApply: true
trigger: always_on
---

# RULE 3: EXECUTION & TERMINAL

## No Sleep / No Busy-Wait
- **NEVER** run `sleep` commands or poll/busy-wait in iterative terminal loops (`ps`, log polling).
- Approved waiting strategies only:
  1. Set a sufficient `WaitMsBeforeAsync` directly on the command.
  2. Start long-running processes with `IsDaemon: true` and inspect logs once at a deterministic later step.
  3. Use a single one-shot readiness check (`wait-on`, `nc -z -w`, `curl --retry`).
  4. Use event-driven `schedule` / background task notifications instead of polling.
  5. Hard-stop on timeout and report current status to the user.
