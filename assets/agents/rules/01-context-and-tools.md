---
description: "Context Minimization — enforce dependency discovery and minimal file context loading before edits"
alwaysApply: true
trigger: always_on
---

# CONTEXT & TOOLING

## Discovery
- Start from user-provided files and the narrowest relevant scope; never scan the repo without a concrete query.
- Inspect direct dependencies, callers, and blast radius before multi-file changes. Use exact-symbol search when proving usage or removal safety.

## Intent & Scope
- Stop and ask targeted questions when requirements are missing, ambiguous, or conflicting.
- Validate contracts against schemas, types, tests, and call sites — never guess from one implementation.
- Modify only requested behavior and directly required supporting files; report unexpected scope expansion before editing.
