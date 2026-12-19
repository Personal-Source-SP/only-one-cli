---
name: only-one-nextjs-development
description: MUST use when creating, modifying, reviewing, or refactoring Frontend Pages, Components, Refine Hooks, React State, Forms, Types, Utils, Router, UI/UX, or Runtime Dev Loops in Next.js / React applications. The agent MUST read this skill and selectively load ONLY relevant reference docs based on task type.
---

# Next.js Development Skill

## Overview

This skill enforces strict frontend engineering standards, App Router colocation, and reuse-first principles grounded in `cii-tms-fe`.

## Deterministic ESLint Enforcement (`assets/devenv/linter/combos.json` — `nextjs-app` / `reactjs-spa`)
- `[ENFORCED BY ESLINT]`: `architecture/architectural-boundaries`, `typescript/member-ordering`, `typescript/no-inline-object-type`, `typescript/no-type-alias`, `clean-code/async-safety`, `architecture/nextjs-structure`, `nextjs/app-router-conventions`, `nextjs/client-boundary`, `nextjs/no-default-export-in-components`, `nextjs/barrel-imports`, `nextjs/types-per-entity`, `design-system/strict-design-tokens`, `tests/tests-folder-layout`. Run `/only-one-eslint-setup` to enable them.
- `[REPO STRUCTURE GATE]`: Run `npx tsx scripts/check-structure.ts` before reporting completion. Stop and ask the user before creating any directory outside the Strict Blueprint allowlist.
- **Placement Map (Edit in place, never place elsewhere)**:
  - `src/` (14 canonical folders): `app/`, `components/` (excluded from common catalog details), `config/`, `constants/`, `contexts/main/`, `enums/`, `hooks/{api,common}/`, `interfaces/`, `providers/{app,refine}/`, `services/`, `stores/`, `styles/`, `types/`, `utils/{api,auth,data,form,format,logger,navigation,notification,server,theme}/`.
  - **App Router Route (`src/app/**/<route>/`)**: **Never** place loose/flat files beside `page.tsx`; use only the 7 allowed subfolders (`components`, `constants`, `contexts`, `enums`, `hooks`, `types`, `utils`) plus nested child routes. Every subfolder **must** have an `index.ts` barrel export.
  - **Tests**: Follow the repository's configured test runner (`test/*.test.mjs` with `node --test` in `cii-tms-fe`).
  - **Modifying Shared Layers**: Allowed to edit or extend in place when system requirements genuinely need it (keep backward compatibility; never copy-paste into route folders).
- **Strict Stack**: Next.js 16 (App Router), React 19 (React Compiler enabled), Refine v5, Ant Design v5, Tailwind CSS, Zustand v5, Axios, `dayjs`, `lodash`. No i18n package is installed in `cii-tms-fe`.
- **Enforcement Priority**: ESLint plugin rules (`'error'`) → ESLint custom rules → `check-structure.ts` → this skill (only rules ESLint cannot check).

## 0. Mandatory Reuse-First Invariant (Anti-Reinvention Rules)

> [!IMPORTANT]
> **MANDATORY SKILL READING & COMPLIANCE GATE**:
> Before writing, generating, or modifying any Next.js / React frontend code, the Agent MUST inspect this skill file and selectively read (`view_file`) the dedicated reference doc (`references/**/*.md`) corresponding to the active task.

> [!IMPORTANT]
> **MANDATORY AUDIT BEFORE WRITING NEW FRONTEND CODE**:
> 1. **Pre-Implementation Codebase Audit**:
>    - Before creating any hook, UI component, utility, constant, enum, interface, service, or store, check `@components`, `@hooks`, `@utils`, `@constants`, `@enums`, `@interfaces`, `@services`, `@stores`, and sibling routes under `src/app/(root)/`.
> 2. **Strict Anti-Reinvention**:
>    - Never duplicate date/number formatting, form validation rules (`buildFormRules`), URL helpers, or notifications already in `@utils`.
>    - Never write bespoke CRUD table/form hooks when `@hooks` already provides `useCustomTable`, `useCustomList`, `useCustomData`, `useCustomModalForm`, `useCustomDrawerForm`, `useCustomDelete`, and `useCustomMutationData`.
>    - Never create duplicate UI wrappers when `@components` already provides `ListContainer`, `ListTable`, `PageHeader`, `StatusTag`, `FormModalContainer`, `FormDrawerContainer`, and `Custom*` Ant Design wrappers.
> 3. **Open/Closed Extension**:
>    - Extend existing shared hooks, utilities, or component props with safe defaults instead of copy-pasting duplicates.

---

## Directives for Context Efficiency (Lazy Loading Rules)

> [!WARNING]
> **TOKEN EFFICIENCY DIRECTIVE**: Do NOT read all reference files simultaneously.
> Read **only** the 1–2 reference files matching the active task from the routing matrix below.

### Selective Reference Routing Matrix

| Task / Component in Progress | Dedicated Reference File to Read |
| :--- | :--- |
| **App Router, RSC/Client Boundary, Caching, Overall Layout** | [references/nextjs-architecture.md](references/nextjs-architecture.md) |
| **Common Foundation (`src/` config, constants, contexts, enums, hooks, interfaces, providers, services, stores, styles, types, utils)** | [references/common-foundation-architecture.md](references/common-foundation-architecture.md) |
| **UI/UX Tokens, React State/Compiler, Runtime Dev Loop, Code Review** | [references/engineering-standards.md](references/engineering-standards.md) |
| **Route Page (`src/app/**/<route>/page.tsx`)** | [references/route/page-architecture.md](references/route/page-architecture.md) |
| **Route Components (`route/components/`)** | [references/route/components-architecture.md](references/route/components-architecture.md) |
| **Route Constants (`route/constants/`)** | [references/route/constants-architecture.md](references/route/constants-architecture.md) |
| **Route Contexts (`route/contexts/`)** | [references/route/contexts-architecture.md](references/route/contexts-architecture.md) |
| **Route Enums (`route/enums/`)** | [references/route/enums-architecture.md](references/route/enums-architecture.md) |
| **Route Hooks & Shared Refine Hooks (`route/hooks/`, `@hooks`)** | [references/route/hooks-architecture.md](references/route/hooks-architecture.md) |
| **Route Types & Shared Contracts (`route/types/`, `@interfaces`)** | [references/route/types-architecture.md](references/route/types-architecture.md) |
| **Route Utils & Shared Helpers (`route/utils/`, `@utils`)** | [references/route/utils-architecture.md](references/route/utils-architecture.md) |

---

## Quick Workflow & Debug-Friendly Convention

1. Look up the routing matrix above and open only the 1–2 relevant reference files.
2. Bind computed JSX, column arrays, or hook configs to descriptive variables before returning (`const columns = [...]; return columns;`).
3. Keep explanations and chat reports in Vietnamese (or the user's preferred language) while keeping symbols, paths, and commands in English.
