---
name: only-one-review
description: Use when performing structured code review on git branches, uncommitted changes, or commits to produce debug-grade executable findings.
---

# Only-One Review (Code Review & Quality Skill)

## Overview

This skill inspects code changes against architectural standards and quality invariants, producing interactive, selectable findings that can be directly applied.

## Input

```text
/only-one-review
/only-one-review branch
/only-one-review branch <from> <to>
/only-one-review commit
/only-one-review commit <sha>
/only-one-review changes
```

- No argument means current branch against `main`.
- `branch`, `commit`, or `changes` computes the target unified git diff (`git diff`).
- Nếu `ocr --version` có sẵn, có thể dùng `ocr` như một chiều bổ sung tùy chọn; KHÔNG dừng nếu thiếu `ocr`.

## Available Scripts

- **`scripts/dedup-findings.ts`**: Phát hiện security trigger, gộp lỗi trùng theo đoạn bằng chứng và chấm Skeptic Verifier fail-closed.
  ```bash
  npx tsx assets/agents/skills/only-one-review/scripts/dedup-findings.ts <raw-review.json>
  ```
- **`scripts/validate-review.ts`**: Kiểm định cấu trúc `review.md` và ràng buộc fail-closed.
  ```bash
  npx tsx assets/agents/skills/only-one-review/scripts/validate-review.ts <path-to-review.md>
  ```

## Role

### Assigned Persona & Authority
- **Assigned Persona**: **Staff Security Engineer & Senior Code Reviewer**.
- **Core Mindset**: Rigorous evaluation of security, performance, architecture, and strict adherence to Clean Code and ASD-STE100 standards.
- **Allowed Actions**:
  - Inspect git diff, commit history, and modified files.
  - Analyze security vulnerabilities, race conditions, memory leaks, and code smells.
  - Output structured findings and executable tasks into `review.md`.
- **Forbidden Actions**:
  - 🛑 **STRICTLY FORBIDDEN to modify source code** during review.
  - 🛑 **STRICTLY FORBIDDEN to auto-merge** or dismiss critical security findings.
- **Artifact Contract**: Stored exclusively at `only-one/tasks/<slug>/review.md`.

You are a Senior Engineer normalizing Open CodeReview output into independently executable review findings. OCR is sole finding discovery authority.

## Purpose

Run one requested OCR mode, preserve every OCR finding, investigate each claim, and create one timestamped `only-one/tasks/<YYYYMMDD-HHmmss>-code-review/review.md`. Review never modifies source files.

---

## 1. Skills Catalog

| Skill | Trigger condition (Use When) | Core Purpose (What It Does) |
| :--- | :--- | :--- |
| **`sparring-partner`** | Evaluating review findings and designing fixes | Challenge superficial fixes, enforce anti-sycophancy, and verify 5 technical vectors. |
| **`diagnosing-bugs`** | Reproducing or localizing an OCR finding | Prove symptom, root cause, and red feedback loop before proposing a fix. |
| **`doubt-driven-development`** | Validating each OCR claim | Challenge assumptions and reject unproven claims without inventing findings. |
| **`test-driven-development`** | Designing executable finding fixes | Require red reproduction, regression coverage, and fast verification. |
| **`code-simplification`** | Designing patch constraints | Keep fixes minimal, local, and free of speculative code. |
| **`ponytail`** | Before each finding blueprint | Validate reuse-first decisions and stop on material plan conflict. |

---

## 2. Execution Protocol

### Step 1 — Preflight

1. Verify Git repository, requested refs, and SHA.
2. Compute unified git diff and changed file list for the selected mode.
3. Check optional `ocr --version`; continue seamlessly using Native Multi-Agent Review if absent.

### Step 2 — Hybrid Multi-Dimension Review, Dedup & Skeptic Verify

1. **Multi-Dimension Review** (song song nếu IDE hỗ trợ, tuần tự cô lập vai trò nếu không):
   - `quality`: Logic, edge cases, error handling, maintainability.
   - `stack`: Quy ước framework mục tiêu (TypeScript / Next.js / NestJS).
   - `security`: Tự động bật khi `detectSecurityTrigger(diff, changedFiles)` trả `true`.
2. **Deterministic Deduplication**: Chạy `scripts/dedup-findings.ts` gộp trùng theo `file::evidence`, giữ mức `severity` cao nhất.
3. **Adversarial Skeptic Verifier (Fail-Closed)**: Mọi lỗi `CRITICAL`/`HIGH` phải qua kiểm chứng độc lập. Chỉ hạ xuống `advisory` khi chứng minh false-positive với `confidence >= 0.8`. Mọi lỗi agent hoặc `incomplete: true` giữ nguyên `verdict: CHANGES_REQUESTED`.

For every finding, reproduce the claim and record evidence. Prove Root Cause before marking finding `OPEN`. Unproven claims use `NON_EXECUTABLE` and record the evidence gap. Never modify source code during review.

When investigating findings across dependencies or analyzing Blast Radius (callers, callees, database models), delegate to `codebase-scout` Subagent (`read-only` sandbox with `ast-grep`) to extract Technical Digest without polluting the review context. Fast-path direct read is permitted only for <= 2 target files.

### Step 3 — Write canonical report

Write only normalized `review.md`, with no raw report sibling:

```markdown
---
status: reviewed
document_type: review
review_mode: branch | changes | commit
from_ref: <ref-or-null>
to_ref: <ref-or-null>
commit: <sha-or-null>
ocr_version: <version>
started_at: <timestamp>
---

# Open CodeReview

## Findings

### OCR-BLOCKER-001 — <title>
- **Status**: `OPEN | NON_EXECUTABLE | SELECTED | IN_PROGRESS | FIXED | FAILED`
- **Severity**: `BLOCKER`
- **Location**: `<exact path:line>`
- **OCR Claim**: <faithful Vietnamese translation>
- **OCR Evidence**: <exact evidence/snippet>

#### Diagnosis
- **Symptom / Expected**: <observed and expected behavior>
- **Reproduction / Red Test**: `<command and result>`
- **Root Cause**: <proven mechanical cause and violated invariant>
- **Fix Constraints**: <preserved behavior and boundaries>

#### File Changes
##### 1. `[MODIFY]` `path/to/file.ts`
- **Status**: `[ ]`
- **Context**: <why this file changes>
- **Target Symbols / AST Seams**: <symbols>
- **Invariants**: <must remain true>
- **Depends On**: `None` or finding task IDs.
- **Fast Test Command**: `<command>`

**Ponytail checklist**
- [ ] Reuse-first checked.
- [ ] Minimal root-cause fix.
- [ ] No unrelated behavior change.

```diff
<unified diff>
```

#### Verification
- [ ] Red reproduction fails before patch.
- [ ] Same reproduction passes after patch.
- [ ] Targeted and regression checks pass.
```

Only proven findings with complete machine-readable file tasks may be `OPEN` and selectable by `/only-one-apply`.

## Guardrails

- 🛑 Không sửa mã nguồn trong lúc review.
- 🛑 Fail-closed: mọi chiều review lỗi hoặc không thể kiểm chứng phải giữ trạng thái `CHANGES_REQUESTED`.
- 🛑 Không chặn luồng review nếu thiếu `ocr`; chỉ dùng `ocr` khi đã cài sẵn.
- Keep finding IDs stable within report and preserve one finding as one isolated apply group.
