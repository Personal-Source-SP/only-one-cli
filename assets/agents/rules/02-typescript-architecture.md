---
description: "Strict TypeScript architecture, runtime boundaries, public contracts, and verification guidelines"
globs: "**/*.{ts,tsx,jsx,js}"
alwaysApply: false
trigger: model_decision
---

# RULE 2: TYPESCRIPT ARCHITECTURE & CONTRACTS

## 1. Evidence & Boundaries
- Inspect `package.json` scripts, `tsconfig`, aliases, and existing conventions before editing.
- Keep business, transport, persistence, presentation, and infrastructure layers separated; keep units small and single-responsibility.

## 2. TypeScript & Runtime Safety
- Prefer narrowed `unknown` over `any` at untrusted boundaries *(strict `noImplicitAny`/`no-explicit-any` enforced by `tsconfig`/ESLint)*.
- Use named interfaces/type aliases for public boundaries and validate untrusted runtime input.
- Preserve public contracts; breaking changes require explicit approval, migration notes, and tests.

## 3. Quality & Verification
- Prefer TDD for behavior changes and bug fixes; test observable behavior rather than private internals.
- Run focused tests and typecheck before reporting completion; report any skipped check with reason.
- For Next.js or NestJS tasks, activate `only-one-nextjs-development` or `only-one-nestjs-development` skills respectively.
