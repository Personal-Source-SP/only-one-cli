---
name: only-one-eslint-rule
description: Author or upgrade ESLint v9 rules with Config-First Decision Gate (config preset vs standalone ESM custom rule), SSOT conflict check, and Before/After approval gate.
---

# Only-One ESLint Rule (Rule Authoring & Upgrade Skill)

## Overview

This skill evaluates every requested ESLint v9 rule through a **Config-First Decision Gate** (preferring built-in/ecosystem config rules over custom AST rules), checks SSOT conflicts, previews Before/After code, and writes changes strictly at `error` severity after approval.

## Mandatory Output Skill
Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.

## Core Invariant: Proposal-First Approval Gate
NEVER create or edit any ESLint rule, config, manifest, or test file before presenting the Vietnamese analysis report with Before/After examples and receiving explicit user approval.

## Step-by-Step Protocol

### Step 1 — Detect Repository Context & Inventory Active Rules (Read-Only)
1. Detect repository mode:
   - **CLI Source Repo (`only-one-cli`)**: `assets/devenv/linter/manifest.json` exists.
   - **Target Project Repo**: `eslint-rules/` or `eslint.config.*` exists.
2. Read BOTH active catalogs:
   - **Config Presets**: `assets/devenv/linter/presets/{typescript,clean-code,imports,reactjs,nextjs,nestjs,jest,design-system}.js` (in CLI repo) or `eslint-rules/presets/` (in target project).
   - **Custom AST Rules**: `assets/devenv/linter/manifest.json` (in CLI repo) or `eslint-rules/only-one.config.mjs` + `eslint-rules/custom/index.mjs` (in target project).

### Step 2 — Config-First Decision Gate & SSOT Conflict Analysis
1. **Config-First Gate (Mandatory First Check)**:
   - Check if the requirement can be solved cleanly via an existing **Rule Config** (`no-restricted-imports`, `no-restricted-syntax`, `@typescript-eslint/*`, `sonarjs/*`, `jest/*`, `tailwindcss/*`, `max-lines`, `max-depth`, `max-params`, `class-methods-use-this`, `simple-import-sort/*`, `perfectionist/*`, `react/*`, `react-hooks/*`).
   - **If YES → Choose `Rule Config`**: Configure at `'error'` in `assets/devenv/linter/presets/<stack>.js` (reusable) or `eslint-rules/custom/index.mjs` (project-specific). Do NOT create a redundant custom AST rule.
   - **If NO** (requires cross-statement semantics, variable scope tracking, filesystem conventions, or custom autofix) → Proceed to **Custom AST Rule** evaluation.
2. **Conflict & SSOT Merge Check**:
   - Compare against active presets and custom rules (ordering, `statement-spacing`, `declaration-order`, `interface-member-ordering`, `object-key-order`, `return await`, autofix loops).
   - If an existing rule covers the same concern, propose **upgrading / merging into 1 SSOT rule** and **deleting the replaced old rule** (never leave dead or duplicate rules).

### Step 3 — Target Classification (`presets/` vs `rules/` vs `custom/`)
- **When `Rule Config`**:
  - Reusable across repos → `assets/devenv/linter/presets/<stack>.js` (`typescript`, `clean-code`, `imports`, `reactjs`, `nextjs`, `nestjs`, `jest`, `design-system`).
  - Project-specific business config → `eslint-rules/custom/index.mjs`.
- **When `Custom AST Rule`**:
  - Reusable across repos → `assets/devenv/linter/rules/<group>/<slug>.js` (`architecture`, `typescript`, `clean-code`, `reactjs`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`).
  - Project-specific business AST rule → `eslint-rules/custom/<slug>.js` + register in `eslint-rules/custom/index.mjs`.

*(In a Target Project Repo, if the rule belongs to a reusable CLI group like `global`/`nextjs`/`nestjs`/`tests`, inform the user of 2 options: place temporarily in `eslint-rules/custom/` + save with `/only-one-note` for a later `/only-one-evolve`, OR author directly in `only-one-cli`.)*

### Step 4 — Present Proposal Report & Wait for Approval
Present the Vietnamese report below and STOP until the user confirms:

```markdown
### 🧩 Đề xuất ESLint Rule (`<Rule Config | Custom AST Rule>`)
- **Loại giải pháp**: `<Rule Config (dùng sẵn) | Custom AST Rule (Tạo mới / Nâng cấp SSOT)>`
- **Rule ID / Key**: `<rule-key hoặc group/kebab-case-rule>`
- **Tệp đích**: `<presets/<stack>.js | rules/<group>/<slug>.js | eslint-rules/custom/...>` *(kèm lý do)*
- **Phạm vi file (`files`)**: `["..."]` | **Mức độ**: `error` | **Autofix**: `<Có|Không>`
- **Kiểm tra mâu thuẫn**: `<Không phát hiện mâu thuẫn | Cảnh báo xung đột với ...>`
- **Đánh giá gộp SSOT / Xóa rule cũ**: `<Không trùng | Gộp vào <rule> và xóa <old-rule>>`
- **Mô tả chức năng**: <Mô tả ngắn gọn Tiếng Việt>

#### ❌ Code Trước sửa (Vi phạm)
```ts
<Đoạn code minh họa vi phạm>
```

#### ✅ Code Sau sửa (Hợp lệ)
```ts
<Đoạn code đúng chuẩn sau khi sửa>
```

**Xác nhận**: Bạn đồng ý tạo/nâng cấp rule theo đề xuất trên không?
```

### Step 5 — Apply Approved Rule & Verify
1. **If `Rule Config`**:
   - Add the rule at `'error'` (never `'off'` or `'warn'`) to `assets/devenv/linter/presets/<stack>.js` (and list any new external plugin in `requiredPlugins` inside `manifest.json`) OR to `eslint-rules/custom/index.mjs` in a target repo.
   - Delete any obsolete/duplicate custom rule replaced by this config.
2. **If `Custom AST Rule`**:
   - Follow `assets/rule-template.js` strictly: Standalone ESM, zero internal file imports, export both `export const <camelName>Rule` and `export default <camelName>Rule;`.
   - **CLI Source Repo**: Create/update `assets/devenv/linter/rules/<group>/<slug>.js`, register in `manifest.json` and `assets/devenv/linter/index.js` (NEVER in `presets/index.js`), document in `assets/devenv/linter/README.md`, delete any replaced rule, and add unit tests in `test/core/linter/rules/`.
   - **Target Project Repo**: Create/update `eslint-rules/custom/<slug>.js` and register it in `eslint-rules/custom/index.mjs`.
3. Verify with `npx vitest run test/core/linter/` (in CLI repo) or `npx eslint` on a targeted sample (in target project) and report results in Vietnamese.

## Guardrails
- Support ESLint v9+ Flat Config Standalone ESM only; never write CommonJS `module.exports` or shared helper imports inside rule files.
- Never skip the **Config-First Decision Gate**, Conflict Check, or SSOT Merge Check.
- Always use strict `'error'` severity (zero `'off'` and zero `'warn'`); delete replaced or unused custom rules.
- Never write or modify rule files before explicit user approval.
- **Mandatory Vietnamese Output**: Write analysis, descriptions, and reports in Vietnamese; keep code, paths, and commands in English.
