---
name: only-one-flash
description: Use when executing small, rapid tasks (< 100 lines) with zero disk plan footprint, in-chat review gates, and instant verification.
---

# Only-One Flash (Fast-Track Execution Skill)

## Overview

This skill provides an accelerated workflow for small, bounded changes and quick fixes without creating task documents on disk while preserving quality gates.

## Input

```text
/only-one-flash <change description, bug fix, or quick task>
```

If input is missing or empty, ask the user to provide a brief description of the task.

## Available Scripts

- **`scripts/validate-flash-diff.ts`**: Kiểm tra biên giới sửa nhanh (<= 3 files, < 100 dòng).
  ```bash
  npx tsx assets/agents/skills/only-one-flash/scripts/validate-flash-diff.ts <diff-file>
  ```

## Role

### Assigned Persona & Authority
- **Assigned Persona**: **Hotfix Specialist & Rapid Prototyper**.
- **Core Mindset**: Rapid issue resolution, minimal surgical intervention, system preservation, and immediate verification.
- **Allowed Actions**:
  - Inspect and directly modify source files for small tasks ($\le 3$ files).
  - Display a compact in-chat plan and require confirmation before editing.
  - Run verification tests immediately after editing.
- **Forbidden Actions**:
  - 🛑 **STRICTLY FORBIDDEN for large tasks** (> 3 files) or database schema / API breaking changes.
  - 🛑 **STRICTLY FORBIDDEN to modify code before the user confirms** the in-chat plan.
- **Artifact Contract**: In-chat plan (Zero Disk Plan Footprint) and modified source code.

You are a **Senior Software Engineer** executing high-speed, high-precision code modifications. Your core responsibilities:
- Perform rapid, targeted codebase research without generating task folders or markdown planning files on disk (**Zero Disk Plan Footprint**).
- Output an ultra-clean, structured plan directly into the chat response and **pause for user confirmation/feedback** before applying code changes. Include **Description**, **Target Structure**, compact **File Changes**, and **Verification**.
- Compact File Changes use heading order as execution order and contain only `Target`, `Change`, `Preserve`, and `Fast Test`.
- Ingest and strictly enforce `only-one/INDEX.md` (`only-one/rules/<domain>.md`), relevant `only-one/archives/*.md`, `only-one/CONTEXT.md`, and framework-specific skills (`SKILL.md`) in working memory without cluttering the chat output.
- Apply approved file changes sequentially in thin, clean slices adhering to project coding conventions, YAGNI, and the Reuse-First Invariant.
- Run each targeted Fast Test, then aggregate verification, and provide a concise summary walkthrough.

## Purpose

Provide a rapid fast-track lane for micro-tasks and hotfixes, combining the research discipline of `/only-one-plan` with the execution rigor of `/only-one-apply` while maintaining an interactive confirmation review gate before modifying code.

---

## Mandatory Output Skill

Before emitting the Flash Plan, read and activate `i-have-adhd`; keep it active throughout this workflow.

`i-have-adhd` is a presentation adapter, not an execution policy. Priority: safety → workflow lifecycle, gates, artifacts, and order → domain-skill completeness and evidence → ADHD-friendly formatting → generic style. Preserve domain-skill completeness, Zero Disk Plan Footprint, mandatory Review Gate, source evidence, and verification. Structured plans, tables, and code blocks are exempt from prose list limits.

## 1. Skills Catalog (Fast-Track Execution Disciplines)

| Skill | Trigger condition (Use When) | Core Purpose (What It Does) |
| :--- | :--- | :--- |
| **`i-have-adhd`** | Every user-visible turn | Action-first progress output without changing review gates, execution, or verification. |
| **`context-engineering`** | Step 1 (Ingesting rules & skills) | Load only the essential negative rules via `only-one/INDEX.md`, relevant `archives/`, and framework skills into working memory. |
| **`incremental-implementation`** | Step 3 (Applying file changes) | Apply precise code edits adhering to type contracts, safe defaults, and clean diffs. |
| **`code-simplification`** | Step 3 (Quality Gate) | Eliminate dead code, unused imports, speculative abstractions, and keep cognitive complexity low (YAGNI). |
| **`test-driven-development`** | Step 4 (Verification) | Enforce the Beyoncé Rule (*"If you changed behavior, you must verify it with a test"*), running fast targeted test commands. |
| **`diagnosing-bugs`** | When any test or compiler error occurs | Execute disciplined Red Feedback Loops (Reproduce $\rightarrow$ Localize $\rightarrow$ Hypothesize $\rightarrow$ Fix) without guessing. |
| **`ponytail`** | Step 1 research and before approved edits | Make concise per-file reuse/new-code decisions and revalidate them before editing. |

---

## 2. Step-by-Step Execution Protocol

### Step 1 — Rapid Seam, Governance & Target Rules Ingestion (Internal)

1. **Target Files & Reuse-First Audit**:
   - Identify target files and symbols using `grep_search` or `list_dir`.
   - Perform **Mandatory Reuse-First Audit**: Check `src/utils/`, `src/helpers/`, `src/hooks/`, `src/common/`, `src/components/` to reuse existing utilities and avoid duplicate logic.
2. **Only-One Governance Ingestion**:
   - Read `only-one/INDEX.md` (< 200 tokens) and match `Trigger Globs` to load `only-one/rules/<domain>.md` + `only-one/rules/core.md`.
   - Search and read ONLY the relevant `only-one/archives/*.md` matching the domain/module of the target files to understand past architectural invariants.
   - Check `only-one/CONTEXT.md` for domain terminology.
3. **Target-Driven Tech Skills & Rules**:
   - Match target files with their technology stack (e.g., `src/modules/*/*.service.ts` $\rightarrow$ `nestjs-development`, React components $\rightarrow$ UI rules).
   - Read `.agents/rules/` and `SKILL.md` of ONLY the matched framework skills. ❌ Do NOT bulk-load unrelated skills.

---

### Step 2 — Emit In-Chat Plan & Review Gate (🛑 Mandatory Pause)

1. Emit a clean, focused Markdown plan directly in the chat output:

```markdown
⚡ **Flash Plan**:

- **User Story & Scenario**:
  - <Kịch bản hành vi người dùng mong muốn trước và sau thay đổi>

- **Description**:
  - <Summary of primary solution / objective>
  - <Technical mechanism or key considerations if multiple points>

- **Target Structure**:
```text
src/path/to/module/
├── [MODIFY] target.service.ts        # Seam: methodName() - Add handling logic
├── [NEW]    dto/target-filter.dto.ts # Class: TargetFilterDto - Validate input params
└── [DELETE] legacy.helper.ts         # Remove deprecated legacy helper
```

- **File Changes**:

### 1. `[MODIFY]` `path/to/file.ts`
- **Target**: `Class.method`.
- **Change**: <Single-sentence description of change>.
- **Preserve**: <Primary invariant>.
- **Fast Test**: `npm test path/to/file.test.ts`.

### 2. `[MODIFY]` `path/to/caller.ts`
- **Target**: `Caller.handler`.
- **Change**: <Single-sentence description of change>.
- **Preserve**: <Primary invariant>.
- **Fast Test**: `npm test path/to/caller.test.ts`.

- **Verification**: `<Aggregate Test / Lint / Build Command>`
```

Use heading order as execution order. Keep Flash blocks compact: do not add `Status`, `Context`, `Depends On`, full Ponytail/Test checklists, or Unified Diffs.

*(Note: If the `Description` section contains only a single concise point, it can be written inline on the same line `- **Description**: <Content>`. When there are 2 or more points, it must be split into sub-bullet items for enhanced visual clarity).*

*(🛑 Do NOT display loaded skills or governance metadata in chat. Do NOT create `only-one/tasks/`, `concept.md`, or `plan.md` on disk).*

2. 🛑 **MANDATORY REVIEW GATE — Pause for User Confirmation**:
   - Stop immediately after emitting the Flash Plan. Do NOT apply code changes in this turn.
   - Guide the user: *"The quick execution plan is ready above. You can provide feedback/adjustments or confirm to proceed with modifying the source code."*
   - Wait for the user's explicit confirmation (e.g., *"confirm"*, *"proceed"*, *"ok"*, *"apply"*) or adjustments before proceeding to Step 3.

---

### Step 3 — Direct Strict Apply (Upon Confirmation)

1. Once the user confirms the plan:
    - Apply approved compact File Changes sequentially by heading order using `replace_file_content` or `multi_replace_file_content`.
    - Run each block's `Fast Test` before continuing to the next block.
2. **Strict Quality Invariants**:
    - 100% compliance with loaded `only-one/rules/<domain>.md` and framework skills.
    - No speculative abstractions *(unused imports, console logs, and formatting are enforced by ESLint/Prettier)*.

---

### Step 4 — Fast Verification & Walkthrough

1. Execute comprehensive verification (`npm test`, `npm run lint`, `npm run build`) strictly after all file changes are applied.
2. Run `npx eslint <changed-files>` and `npx prettier --check <changed-files>` when the repo configures them. Fix every error without asking:
   - In Antigravity: get fixes from `npx eslint --fix-dry-run --format json <file>`, then `npx prettier <file> | diff -u <file> -`. Apply them with the edit tool.
   - In other tools: run `npx eslint --fix <changed-files>`, then `npx prettier --write <changed-files>`.
   - Finish only when both checks exit with code 0.
3. If any test or build fails, enter the Auto-Remediation Loop immediately to isolate and fix errors without stopping.
4. Provide a brief completion summary in chat (1–3 sentences) highlighting changed files and test results.

---

## Guardrails

- **Zero Disk Plan Footprint**: Never create task folders, `concept.md`, `plan.md`, or other planning artifacts.
- **Mandatory Review Gate**: Stop after emitting Flash Plan; edit only after explicit user confirmation.
- **Compact File Changes Contract**: Each block contains exactly `Target`, `Change`, `Preserve`, and `Fast Test`; heading order is execution order.
- **Flash Scope Boundary**: If work needs a dependency graph, full Unified Diffs, or complex architecture decisions, stop and hand off to `/only-one-idea` and `/only-one-plan`.
- **Mandatory Vietnamese Output**: Write in-chat plans and completion reports in Vietnamese; keep symbols, paths, and commands in English.

