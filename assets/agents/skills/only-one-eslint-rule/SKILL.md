---
name: only-one-eslint-rule
description: Author or upgrade standalone ESM ESLint v9 rules with conflict analysis, folder classification, and Before/After approval gate.
---

# Only-One ESLint Rule (Rule Authoring & Upgrade Skill)

## Overview

This skill analyzes a requested ESLint v9 rule against existing rules, recommends upgrades or target folders, previews Before/After code, and writes standalone ESM rules after approval.

## Mandatory Output Skill
Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.

## Core Invariant: Proposal-First Approval Gate
NEVER create or edit any ESLint rule, config, manifest, or test file before presenting the Vietnamese analysis report with Before/After examples and receiving explicit user approval.

## Step-by-Step Protocol

### Step 1 — Detect Repository Context & Inventory Active Rules (Read-Only)
1. Detect repository mode:
   - **CLI Source Repo (`only-one-cli`)**: `assets/devenv/linter/manifest.json` exists.
   - **Target Project Repo**: `eslint-rules/` or `eslint.config.*` exists.
2. Read active rule catalogs:
   - Read `assets/devenv/linter/manifest.json` (in CLI repo) or `eslint-rules/only-one.config.mjs` (in target project).
   - Inspect `eslint-rules/custom/` and `eslint.config.*` to list active core, plugin, and project-specific rules.

### Step 2 — Conflict Check & Upgrade Evaluation
1. **Conflict Check**: Compare the requested behavior against active rules (ordering, blank-line spacing, naming, imports, `return await`, autofix loops). Flag any direct conflict or autofix oscillation risk.
2. **Upgrade vs New Check**: Check if an existing rule already inspects the same AST node or concern. Prefer extending an existing rule (via option or logic refinement) over creating a duplicate rule.

### Step 3 — Folder Classification
Classify the rule into exactly 1 target folder:
- `global`: General TypeScript/JavaScript code quality, async, ordering, types, or architectural boundaries.
- `nextjs`: Next.js App Router, React components, hooks, JSX, or client/server boundaries.
- `nestjs`: NestJS controllers, services, DTOs, entities, DI, or exception conventions.
- `tests`: Unit/integration test quality or test folder layout.
- `design-system`: Design tokens, colors, or UI styling constraints.
- `i18n`: Localization and hardcoded user-facing strings.
- `custom`: Project-specific business domain rules not reusable across other repos.

*(In a Target Project Repo, if the rule belongs to a reusable CLI group like `global`/`nextjs`/`nestjs`/`tests`, inform the user of 2 options: place temporarily in `eslint-rules/custom/` + stage for `/only-one-evolve`, OR author directly in `only-one-cli`.)*

### Step 4 — Present Proposal Report & Wait for Approval
Present the Vietnamese report below and STOP until the user confirms:

```markdown
### 🧩 Đề xuất ESLint Rule (`<Tạo mới | Nâng cấp rule cũ>`)
- **Rule ID**: `<group>/<kebab-case-rule>`
- **Hành động**: `<Tạo mới | Nâng cấp <rule-id>>`
- **Thư mục đích**: `<global | nextjs | nestjs | tests | design-system | i18n | custom>` *(kèm lý do)*
- **Phạm vi file (`files`)**: `["..."]` | **Mức độ**: `<error|warn>` | **Autofix**: `<Có|Không>`
- **Kiểm tra mâu thuẫn**: `<Không phát hiện mâu thuẫn | Cảnh báo xung đột với ...>`
- **Đánh giá nâng cấp**: `<Không có rule tương tự | Đề xuất mở rộng từ ...>`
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

### Step 5 — Author Rule from Template & Verify
1. Follow `assets/rule-template.js` strictly:
   - Standalone ESM: 1 file per rule, zero internal file imports.
   - Export both `export const <camelName>Rule = ...` and `export default <camelName>Rule;`.
2. Write files based on repository context:
   - **CLI Source Repo**: Create/update `assets/devenv/linter/rules/<group>/<slug>.js`, register in `manifest.json`, `index.js`, `presets/index.js`, document in `assets/devenv/linter/README.md`, and add unit tests in `test/core/linter/rules/`.
   - **Target Project Repo**: Create/update `eslint-rules/custom/<slug>.js` (or approved target) and register it in `eslint-rules/custom/index.mjs`.
3. Verify with `npx vitest run test/core/linter/` (in CLI repo) or `npx eslint` on a targeted sample (in target project) and report results in Vietnamese.

## Guardrails
- Support ESLint v9+ Flat Config Standalone ESM only; never write CommonJS `module.exports` or shared helper imports inside rule files.
- Never skip Conflict Check or Upgrade Evaluation.
- Never write or modify rule files before explicit user approval.
- **Mandatory Vietnamese Output**: Write analysis, descriptions, and reports in Vietnamese; keep code, paths, and commands in English.
