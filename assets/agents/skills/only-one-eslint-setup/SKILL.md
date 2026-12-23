---
name: only-one-eslint-setup
description: Agent-First ESLint v9 setup skill profiling stack, package.json, and src/ structure to sync minimal presets/ + rules/ + protected custom/ with import-only eslint.config.mjs.
---

# Only-One ESLint Setup (Deterministic Linter Governance Skill)

## Overview

This skill profiles the target repository (`package.json`, `src/` structure, existing `eslint.config.*`), selects only the necessary `presets/` and `rules/` for that codebase at strict `error` severity, protects `eslint-rules/custom/`, and wires an import-only `eslint.config.mjs` after explicit user approval.

## Mandatory Output Skill
Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.

## Core Invariant: Proposal-First Approval Gate
NEVER copy ESLint rules or edit `eslint.config.*` before presenting a `[ADD]`/`[UPDATE]`/`[DELETE]` proposal and receiving explicit user approval.

## Step-by-Step Protocol

### Step 1 — Deep Repository Profiling & Read-Only Preview
1. Run:
   ```bash
   only-one setup --linter --dry-run --json
   ```
2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, `presetItems` (including `action`, `installedVersion`, `version`, and `contentChanged`), `missingPresetPlugins`, `items`, `untrackedLocalRules`, and `hasCustomConfig`.
   - For every preset with `action` in `['ADD', 'UPDATE']` (or `contentChanged: true`), diff `eslint-rules/only-one-rule/presets/<file>` against `assets/devenv/linter/presets/<file>` and list every newly added or changed rule inside that preset.
3. **Filter to Essential Rules for Target `src/`**:
   - Read `assets/devenv/linter/combos.json` to match **1 main combo** (`nextjs-app`, `reactjs-spa`, `nestjs-api`, or `typescript-lib`) and applicable **add-on combos** (`design-system`, `tests-jest`, `tests-vitest`, `i18n`) using `detect.anyDeps`, `detect.noneDeps`, and `detect.requiredDirsAny`.
   - Inspect top-level `src/` structure (distinguish greenfield vs brownfield repos).
   - Match exact semantic presets: `typescript`, `clean-code`, `imports`, `reactjs` (pure React SPA), `nextjs` (extends `reactjs`), `nestjs`, `jest` (ONLY for Jest repos, never Vitest), and `design-system` (`antd` / `tailwindcss`). Enable opt-in rules (`no-manual-memo`, `strict-design-tokens`, `no-raw-ui-primitives`, `strict-i18n`) ONLY when corresponding packages/wrappers exist.
   - Exclude rules tied to directory conventions the target brownfield repo does not adopt (e.g., `src/app/` App Router rules on Pages Router repos; `dtos/requests` or `_tests/` rules when unused), and list excluded rules with reasons in the proposal.
4. **Audit Existing `eslint.config.*` for `'off'` / `'warn'`**:
   - Every active rule in `presets/` and `rules/` MUST be `'error'`.
   - For every existing `'off'` or `'warn'` entry in the project's `eslint.config.*`: prove a concrete technical reason (e.g., ambient `*.d.ts` scope exclusion or dead v4 rule) OR propose upgrading it to `'error'`.
5. **Audit & Classify Existing Local Rules** (when `untrackedLocalRules` is non-empty):
   - Inspect each file in `untrackedLocalRules` and classify into 1 of 3 actions:
     - `🗑️ Xóa (trùng hoặc không dùng)`: Rule duplicates a CLI preset/rule or is unused.
     - `📦 Chuyển về custom/ & chuẩn hóa ESM`: Project-specific business rule; move to `eslint-rules/custom/`, convert to Standalone ESM (`export const <camel>Rule` + `export default`), and register in `eslint-rules/custom/index.mjs`.
     - `🌱 Đề xuất gom về kho CLI`: Reusable rule not yet in CLI; keep in `custom/` now and suggest harvesting via `/only-one-evolve`.

### Step 2 — Present Proposal Report Table & Wait for Approval
Present the Vietnamese grouped proposal report below. Put every ESLint rule on 1 dòng riêng (never comma-join). Hide empty groups (`0` mục).

```markdown
### 🛡️ Đề xuất đồng bộ ESLint v9 (`<detectedStacks>` — chuẩn 100% `error`)
**Tổng quan**: `🔴 Xóa: Z` | `🟡 Sửa: Y` | `🟢 Thêm mới: X` | `⚪ Giữ nguyên: W` | `⏭️ Lược bỏ không phù hợp src/: K`
*(Cảnh báo môi trường nếu có `eslintWarning` / `parserWarning`)*

#### 🧩 Presets (`eslint-rules/presets/`) & Plugin phụ thuộc
| Tệp preset | Nhóm | Hành động | Phiên bản | Trạng thái plugin trong `package.json` |
| :--- | :--- | :--- | :--- | :--- |
| `eslint-rules/only-one-rule/presets/<file>` | `<group>` | `<ADD \| UPDATE \| KEEP \| DELETE>` | `<installedVersion -> version \| version>` | `<✅ Đủ plugin \| ⚠️ Thiếu: pkg-a, pkg-b>` |

*(Nếu có preset `ADD`/`UPDATE` hoặc `contentChanged: true`, liệt kê từng rule mới/sửa trong preset đó ở bảng 🟢/🟡 bên dưới, mỗi rule 1 dòng riêng.)*

#### 🔴 Sắp Xóa (`Z` mục — cần bật `--prune`)
| Rule ID | Nhóm | Lý do xóa |
| :--- | :--- | :--- |
| `<group>/<rule>` | `<group>` | `<Rule không còn trong nguồn chuẩn>` |

#### 🟡 Sắp Sửa / Cập nhật (`Y` mục)
| Rule ID | Nhóm | Mức độ | Chức năng |
| :--- | :--- | :--- | :--- |
| `<group>/<rule>` | `<group>` | `error` | `<Mô tả ngắn Tiếng Việt>` |

#### 🟢 Sắp Thêm mới (`X` mục — đồng bộ vào `eslint-rules/rules/`)
| Rule ID | Nhóm | Mức độ | Chức năng |
| :--- | :--- | :--- | :--- |
| `<group>/<rule>` | `<group>` | `error` | `<Mô tả ngắn Tiếng Việt>` |

#### ⏭️ Đã lược bỏ vì không phù hợp cấu trúc `src/` (`K` mục — ẩn nếu `0`)
| Rule ID | Lý do lược bỏ |
| :--- | :--- |
| `<group>/<rule>` | `<Lý do ngắn gọn theo cấu trúc src/ thực tế>` |

#### 🔎 Kiểm toán rule `'off'` / `'warn'` trong `eslint.config.*` cũ (ẩn nếu `0`)
| Rule cũ | Mức cũ | Chứng minh kỹ thuật | Đề xuất xử lý |
| :--- | :--- | :--- | :--- |
| `<rule>` | `<off\|warn>` | `<Lý do kỹ thuật hoặc Không chứng minh được>` | `<Nâng error \| Xóa bỏ \| Tách scope>` |

#### 📦 Chuẩn hóa & Phân loại Rule địa phương hiện có (`M` mục — ẩn nếu `0`)
| File hiện tại | Hướng xử lý | Đích đến | Lý do |
| :--- | :--- | :--- | :--- |
| `<relativePath>` | `<🗑️ Xóa (trùng/thừa) \| 📦 Về custom/ & ESM \| 🌱 Đề xuất gom CLI>` | `<xóa \| eslint-rules/custom/...>` | `<Lý do ngắn Tiếng Việt>` |

<details>
<summary>⚪ Giữ nguyên (W rule — bấm để xem)</summary>

- `<group>/<rule>` (`error`)
</details>

**Xác nhận**: Bạn xác nhận áp dụng bộ preset/rule (100% `error`), bật `--prune` (nếu có mục xóa), và chuyển `eslint.config.mjs` sang dạng import-only không?
```

- Highlight `eslintWarning` (propose `npm i -D eslint@^9 typescript-eslint`) and `parserWarning` when present.
- Stop and wait for explicit approval.

### Step 3 — Apply Approved Sync & Wire Flat Config
1. Run the approved command:
   ```bash
   only-one setup --linter <stacks> --severity error [--prune] --yes --json
   ```
2. Verify the 3-folder target layout inside `eslint-rules/`:
   - `eslint-rules/presets/` (synced CLI config presets)
   - `eslint-rules/rules/` (synced CLI custom AST rules)
   - `eslint-rules/custom/` (protected project business rules & overrides — NEVER overwritten or pruned)
3. Execute approved local rule migrations:
   - Move approved business rules into `eslint-rules/custom/`, normalize to Standalone ESM (zero internal file imports), and register in `eslint-rules/custom/index.mjs`.
   - Delete legacy duplicate or unused local rule files when explicitly approved.
4. Wire an **import-only** `eslint.config.mjs` (importing only from `./eslint-rules/presets/index.js`, `./eslint-rules/only-one.config.mjs`, and `./eslint-rules/custom/index.mjs` without inline rule definitions) after confirmation.
5. Verify with `npx eslint` on a targeted sample và xuất báo cáo kết quả bằng Tiếng Việt (số rule CLI đã xóa/sửa/thêm và số rule địa phương đã chuẩn hóa, mỗi mục 1 dòng riêng).

## Guardrails
- Support ESLint v9+ Flat Config only; never generate legacy `.eslintrc.*` files.
- Enforce strict `error` severity (zero unproved `'off'` and zero `'warn'`).
- Never overwrite existing `eslint.config.*` or `eslint-rules/custom/index.mjs` destructively, and never prune `eslint-rules/custom/`.
- Always track installed rules in `only-one/installed.json`.
- **Mandatory Vietnamese Output**: Write ESLint rule proposals and chat reports in Vietnamese; keep symbols, paths, and commands in English.
