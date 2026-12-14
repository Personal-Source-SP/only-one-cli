---
name: only-one-eslint-setup
description: Agent-First ESLint v9 setup skill syncing standalone stack-grouped rules (global, nextjs, nestjs) with a mandatory proposal approval gate.
---

# Only-One ESLint Setup (Deterministic Linter Governance Skill)

## Overview

This skill detects the target repository's tech stack and syncs standalone ESLint v9 Flat Config rule groups (`global`, `nextjs`, `nestjs`, `design-system`, `i18n`) with a mandatory proposal approval gate.

## Mandatory Output Skill
Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.

## Core Invariant: Proposal-First Approval Gate
NEVER copy ESLint rules or edit `eslint.config.*` before presenting a `[ADD]`/`[UPDATE]`/`[DELETE]` proposal and receiving explicit user approval.

## Step-by-Step Protocol

### Step 1 — Inspect Environment, Stack & Preview Changes (Read-Only)
1. Run:
   ```bash
   only-one setup --linter --dry-run --json
   ```
2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, and `items`.

### Step 2 — Present Proposal Report Table & Wait for Approval
Present the Vietnamese grouped proposal report below. Put every ESLint rule on 1 dòng riêng (never comma-join). Hide empty groups (`0` mục).

```markdown
### 🛡️ Đề xuất đồng bộ ESLint v9 (`<detectedStacks>`)
**Tổng quan**: `🔴 Xóa: Z` | `🟡 Sửa: Y` | `🟢 Thêm mới: X` | `⚪ Giữ nguyên: W`
*(Cảnh báo môi trường nếu có `eslintWarning` / `parserWarning`)*

#### 🔴 Sắp Xóa (`Z` mục — cần bật `--prune`)
| Rule ID | Nhóm | Lý do xóa |
| :--- | :--- | :--- |
| `<group>/<rule>` | `<group>` | `<Rule không còn trong nguồn chuẩn>` |

#### 🟡 Sắp Sửa / Cập nhật (`Y` mục)
| Rule ID | Nhóm | Mức độ | Chức năng |
| :--- | :--- | :--- | :--- |
| `<group>/<rule>` | `<group>` | `<warn\|error>` | `<Mô tả ngắn Tiếng Việt>` |

#### 🟢 Sắp Thêm mới (`X` mục)
| Rule ID | Nhóm | Mức độ | Chức năng |
| :--- | :--- | :--- | :--- |
| `<group>/<rule>` | `<group>` | `<warn\|error>` | `<Mô tả ngắn Tiếng Việt>` |

<details>
<summary>⚪ Giữ nguyên (W rule — bấm để xem)</summary>

- `<group>/<rule>` (`<warn|error>`)
</details>

**Xác nhận**: Xác nhận stack, mức độ (`warn` cho dự án cũ / `error` cho dự án mới) và bật `--prune` nếu có mục xóa?
```

- Highlight `eslintWarning` (propose `npm i -D eslint@^9 typescript-eslint`) and `parserWarning` when present.
- Stop and wait for explicit approval.

### Step 3 — Apply Approved Sync & Wire Flat Config
1. Run the approved command:
   ```bash
   only-one setup --linter <stacks> --severity <warn|error> [--prune] --yes --json
   ```
2. If the project's `eslint.config.*` does not yet spread `./eslint-rules/only-one.config.mjs`, show a 1-line import/spread diff and apply only after confirmation.
3. Verify with `npx eslint` on a targeted sample và xuất báo cáo kết quả bằng Tiếng Việt (số rule đã xóa/sửa/thêm, mỗi mục 1 dòng riêng).

## Guardrails
- Support ESLint v9+ Flat Config only; never generate legacy `.eslintrc.*` files.
- Never overwrite existing `eslint.config.*` destructively.
- Always track installed rules in `only-one/installed.json`.
- **Mandatory Vietnamese Output**: Write ESLint rule proposals and chat reports in Vietnamese; keep symbols, paths, and commands in English.
