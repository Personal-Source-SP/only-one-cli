---
name: only-one-eslint-setup
description: Agent-First ESLint v9 setup skill syncing 6 stack-grouped CLI rules and normalizing project rules into custom/ with a proposal approval gate.
---

# Only-One ESLint Setup (Deterministic Linter Governance Skill)

## Overview

This skill detects the target repository's tech stack, syncs 6 CLI rule groups (`global`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`), and classifies/normalizes existing project rules into `eslint-rules/custom/` with a mandatory proposal approval gate.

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
2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, `presetItems`, `missingPresetPlugins`, `items`, `untrackedLocalRules`, and `hasCustomConfig`.
3. **Audit & Classify Existing Local Rules** (when `untrackedLocalRules` is non-empty):
   - Inspect each file in `untrackedLocalRules` and classify into 1 of 3 actions:
     - `🔄 Thay bằng rule CLI chuẩn`: Rule duplicates a standard CLI rule in `items`.
     - `📦 Chuyển về custom/ & chuẩn hóa ESM`: Project-specific business rule; move to `eslint-rules/custom/`, convert to Standalone ESM (`export const <camel>Rule` + `export default`), and register in `eslint-rules/custom/index.mjs`.
     - `🌱 Đề xuất gom về kho CLI`: Reusable rule not yet in CLI; keep in `custom/` now and suggest harvesting via `/only-one-evolve`.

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

#### 📦 Chuẩn hóa & Phân loại Rule địa phương hiện có (`M` mục — ẩn nếu `0`)
| File hiện tại | Hướng xử lý | Đích đến | Lý do |
| :--- | :--- | :--- | :--- |
| `<relativePath>` | `<🔄 Thay bằng CLI \| 📦 Về custom/ & ESM \| 🌱 Đề xuất gom CLI>` | `<cli-rule \| eslint-rules/custom/...>` | `<Lý do ngắn Tiếng Việt>` |

#### 🧩 Presets & Plugin phụ thuộc (`presetItems` — ẩn cảnh báo nếu đủ plugin)
| Preset | Nhóm | Plugin còn thiếu trong `package.json` |
| :--- | :--- | :--- |
| `eslint-rules/presets/<file>` | `<group>` | `<Đủ plugin \| danh sách gói cần cài thêm>` |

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
2. Execute approved local rule migrations:
   - Move approved business rules into `eslint-rules/custom/`, normalize to Standalone ESM (zero internal file imports), and register in `eslint-rules/custom/index.mjs`.
   - Remove legacy duplicate local rule files only when explicitly approved as replaced by CLI rules.
3. Propose an import-only `eslint.config.mjs` (importing only `./eslint-rules/presets/index.js`, `./eslint-rules/only-one.config.mjs`, and `./eslint-rules/custom/index.mjs`) and apply only after confirmation.
4. Verify with `npx eslint` on a targeted sample và xuất báo cáo kết quả bằng Tiếng Việt (số rule CLI đã xóa/sửa/thêm và số rule địa phương đã chuẩn hóa, mỗi mục 1 dòng riêng).

## Guardrails
- Support ESLint v9+ Flat Config only; never generate legacy `.eslintrc.*` files.
- Never overwrite existing `eslint.config.*` or `eslint-rules/custom/index.mjs` destructively, and never prune `eslint-rules/custom/`.
- Always track installed rules in `only-one/installed.json`.
- **Mandatory Vietnamese Output**: Write ESLint rule proposals and chat reports in Vietnamese; keep symbols, paths, and commands in English.
