---
status: done
slug: comprehensive-linter-stack-and-clean-code-upgrade
created_at: 2026-12-19T07:31:00.000Z
started_at: 2026-12-19
completed_at: 2026-12-19
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Comprehensive Linter Stack Presets, Semantic Rules, Test and Design System Upgrade

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/comprehensive-linter-stack-and-clean-code-upgrade` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── assets/
│   ├── devenv/
│   │   └── linter/
│   │       ├── manifest.json                             [MODIFY] 8 presets + 9 groups (40 rules), bỏ global
│   │       ├── index.js                                  [MODIFY] Cập nhật import paths & đăng ký 2 rule mới
│   │       ├── README.md                                 [MODIFY] Cập nhật bảng 8 presets + 9 nhóm rule (40 rules)
│   │       ├── presets/
│   │       │   ├── global.js                             [DELETE] Tách thành typescript.js, clean-code.js, imports.js
│   │       │   ├── typescript.js                         [NEW] TypeScript strictness (100% error)
│   │       │   ├── clean-code.js                         [NEW] sonarjs + Clean Code/SOLID built-ins + lodash guard
│   │       │   ├── imports.js                            [NEW] simple-import-sort + import/* (kèm no-cycle)
│   │       │   ├── reactjs.js                            [NEW] React/React Hooks/React Compiler/perfectionist
│   │       │   ├── nextjs.js                             [MODIFY] Kế thừa reactjs, chỉ giữ đặc thù NextJS
│   │       │   ├── nestjs.js                             [MODIFY] Bỏ import/no-cycle trùng (đã về imports.js)
│   │       │   ├── jest.js                               [NEW] eslint-plugin-jest (100% error)
│   │       │   ├── design-system.js                      [NEW] eslint-plugin-tailwindcss + chặn deep import Antd
│   │       │   └── index.js                              [MODIFY] Barrel export 8 presets + presetMeta
│   │       └── rules/
│   │           ├── architecture/                         [RENAME] Từ global/ (2 rules)
│   │           │   ├── architectural-boundaries.js
│   │           │   └── directory-conventions.js
│   │           ├── typescript/                           [RENAME] Từ global/ (4 rules)
│   │           │   ├── interface-member-ordering.js
│   │           │   ├── no-inline-object-type.js
│   │           │   ├── no-type-alias.js
│   │           │   └── no-type-assertion.js
│   │           ├── clean-code/                           [RENAME] Từ global/ (6 rules)
│   │           │   ├── async-safety.js
│   │           │   ├── max-params-interface.js
│   │           │   ├── no-await-in-condition.js
│   │           │   ├── no-plain-comments.js
│   │           │   ├── object-key-order.js
│   │           │   └── statement-spacing.js
│   │           ├── reactjs/                              [RENAME] Tách từ nextjs/ (5 rules)
│   │           │   ├── declaration-order.js
│   │           │   ├── jsx-spacing.js
│   │           │   ├── no-manual-memo.js
│   │           │   ├── no-raw-fetch-in-ui.js
│   │           │   └── type-conventions.js
│   │           ├── nextjs/                               (7 rules đặc thù NextJS giữ lại)
│   │           ├── nestjs/                               (10 rules giữ nguyên)
│   │           ├── tests/
│   │           │   └── user-story-structure.js           [NEW] Quy ước User Story / Given-When-Then + nhóm kịch bản
│   │           ├── design-system/
│   │           │   └── no-raw-ui-primitives.js           [NEW] Configurable guard chặn component Antd thô
│   │           └── i18n/                                 (1 rule giữ nguyên)
│   └── agents/
│       └── skills/
│           ├── index.ts                                  [MODIFY] Bump only-one-eslint-setup (0.0.4) & rule (0.0.3)
│           ├── only-one-eslint-setup/SKILL.md            [MODIFY] Cập nhật taxonomy 8 presets + 9 nhóm rule
│           └── only-one-eslint-rule/SKILL.md             [MODIFY] Cập nhật Config-First Gate với sonarjs/jest/tailwind
├── src/
│   ├── core/linter/sync.ts                               [MODIFY] Cập nhật LinterGroup & detectProjectStacks mới
│   └── commands/setup/command.ts                         [MODIFY] Cập nhật mô tả flag --linter [stacks]
└── test/
    ├── commands/setup/linter.test.ts                     [MODIFY] Khớp stacks mới (không còn global)
    └── core/linter/
        ├── presets-and-ssot.test.ts                      [MODIFY] Kiểm tra 8 presets (100% error) & import path mới
        ├── sync.test.ts                                  [MODIFY] Test tách ReactJS/NextJS, Jest vs Vitest, Design System
        └── rules/
            ├── global-new-rules.test.ts                  [MODIFY] Đổi import sang architecture/typescript/clean-code
            ├── user-story-structure.test.ts              [NEW] Test rule User Story / Given-When-Then & scenario groups
            └── no-raw-ui-primitives.test.ts              [NEW] Test rule configurable chặn Antd primitives
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Standalone ESM Rule | `assets/agents/skills/only-one-eslint-rule/assets/rule-template.js:1` | Export cả `export const <camel>Rule` và `export default <camel>Rule;`, zero internal imports |
| Preset Export Shape | `assets/devenv/linter/presets/nestjs.js:1` | Export `<name>PresetMeta`, `<group>Rules`, `<name>Preset` (`{ meta, groups, rules, scopedConfigs? }`) |
| Stack Detection | `src/core/linter/sync.ts:198` | Dựa trên `dependencies` + `devDependencies` trong `package.json`, không cài npm tự động |
| Unit Test RuleTester | `test/core/linter/presets-and-ssot.test.ts:11` | Dùng `RuleTester` với `@typescript-eslint/parser` và `ecmaFeatures: { jsx: true }` |

## Section 2. Story Board (User Journey & Feature Scenarios)

```mermaid
flowchart LR
    subgraph Root ["Project Root"]
        CFG["eslint.config.mjs (Import-only)"]
    end

    subgraph Linter ["assets/devenv/linter"]
        P["presets/ (8 semantic files, 100% error)"]
        R["rules/ (9 semantic groups, 40 rules)"]
        M["manifest.json + index.js"]
    end

    subgraph CLI ["CLI & Skills"]
        S["src/core/linter/sync.ts"]
        SK["only-one-eslint-setup and only-one-eslint-rule"]
    end

    CFG --> P
    CFG --> R
    S --> M
    SK --> S
```

### Story 1: Phân rã presets rõ nghĩa theo Stack & Clean Code/SOLID [NEW|MODIFY|DELETE]
- **User Story**: As a developer, I want ESLint presets split strictly by domain (`typescript`, `clean-code`, `imports`, `reactjs`, `nextjs`, `nestjs`, `jest`, `design-system`) at 100% `error` severity so that every project receives only relevant community-standard config rules.
- **Before**: `presets/global.js` trộn lẫn TypeScript, code quality và imports; chưa có `reactjs`, `jest`, `design-system` hay `sonarjs`.
- **After**: 8 preset độc lập đúng phạm vi, không còn tên `global` mơ hồ, `nextjs` kế thừa `reactjs` không trùng lặp.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Toàn bộ 8 presets và `manifest.json` chỉ chứa severity `'error'`, `presetMeta` khớp 1-1 với `manifest.presets`.
    - *Serving Files*:
      - `[MODIFY]` `test/core/linter/presets-and-ssot.test.ts`
      - `[NEW]` `assets/devenv/linter/presets/typescript.js`
      - `[NEW]` `assets/devenv/linter/presets/clean-code.js`
      - `[NEW]` `assets/devenv/linter/presets/imports.js`
      - `[NEW]` `assets/devenv/linter/presets/reactjs.js`
      - `[MODIFY]` `assets/devenv/linter/presets/nextjs.js`
      - `[MODIFY]` `assets/devenv/linter/presets/nestjs.js`
      - `[NEW]` `assets/devenv/linter/presets/jest.js`
      - `[NEW]` `assets/devenv/linter/presets/design-system.js`
      - `[MODIFY]` `assets/devenv/linter/presets/index.js`
      - `[DELETE]` `assets/devenv/linter/presets/global.js`

```mermaid
flowchart LR
    G["presets/global.js (Mixed)"] -->|"Split by domain"| T["typescript.js + clean-code.js + imports.js"]
    N["presets/nextjs.js"] -->|"Extract shared"| R["reactjs.js"]
    R -->|"extends"| N2["nextjs.js (NextJS only)"]
```

### Story 2: Đổi tên & tách nhóm rule theo trách nhiệm (bỏ `global/`) [RENAME|NEW]
- **User Story**: As a maintainer, I want custom rules grouped into semantic folders (`architecture`, `typescript`, `clean-code`, `reactjs`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`) plus `user-story-structure` and `no-raw-ui-primitives` so that rule intent is obvious without opening files.
- **Before**: 12 rules nằm lẫn trong `rules/global/`, 5 rule React nằm trong `rules/nextjs/`, thiếu rule test User Story và rule wrapper Antd.
- **After**: 9 nhóm thư mục rõ nghĩa, 40 rule standalone ESM đầy đủ test.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: `user-story-structure` pass với `describe('US-01: Create user', ...)` có đủ nhóm kịch bản cấu hình; `no-raw-ui-primitives` pass khi dùng wrapper `CustomForm`.
  - *Scenario 2 (Edge/Failure)*: `user-story-structure` báo lỗi khi thiếu prefix User Story hoặc thiếu nhóm kịch bản lỗi; `no-raw-ui-primitives` báo lỗi khi import trực tiếp `Form` từ `antd`.
    - *Serving Files*:
      - `[NEW]` `test/core/linter/rules/user-story-structure.test.ts`
      - `[NEW]` `test/core/linter/rules/no-raw-ui-primitives.test.ts`
      - `[NEW]` `assets/devenv/linter/rules/tests/user-story-structure.js`
      - `[NEW]` `assets/devenv/linter/rules/design-system/no-raw-ui-primitives.js`
      - `[MODIFY]` `assets/devenv/linter/manifest.json`
      - `[MODIFY]` `assets/devenv/linter/index.js`

```mermaid
flowchart LR
    OLD["rules/global/ (12) + nextjs/ (12)"] -->|"Reclassify"| NEW["architecture (2) / typescript (4) / clean-code (6) / reactjs (5) / nextjs (7)"]
    T["rules/tests/"] -->|"Add"| US["user-story-structure.js"]
    DS["rules/design-system/"] -->|"Add"| UI["no-raw-ui-primitives.js"]
```

### Story 3: Cập nhật CLI Sync, tài liệu & 2 Skills ESLint [MODIFY]
- **User Story**: As an operator, I want `only-one setup --linter` and both ESLint skills to detect ReactJS vs NextJS, Jest vs Vitest, and Design System accurately while protecting `eslint-rules/custom/`.
- **Before**: `detectProjectStacks` luôn trả về `global`, gom React vào `nextjs`, và bật chung `tests` mà chưa tách `jest`.
- **After**: `detectProjectStacks` trả về đúng danh sách nhóm ngữ nghĩa, chỉ bật `jest` khi có Jest, không ảnh hưởng repo Vitest.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Repo có `react` (không có `next`) nhận `reactjs` (không dính `nextjs`). Repo có `vitest` (không có `jest`) nhận `tests` (không dính `jest`). Repo có `antd` hoặc `tailwindcss` nhận `design-system`.
    - *Serving Files*:
      - `[MODIFY]` `test/core/linter/sync.test.ts`
      - `[MODIFY]` `test/commands/setup/linter.test.ts`
      - `[MODIFY]` `src/core/linter/sync.ts`
      - `[MODIFY]` `src/commands/setup/command.ts`
      - `[MODIFY]` `assets/devenv/linter/README.md`
      - `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`
      - `[MODIFY]` `assets/agents/skills/only-one-eslint-rule/SKILL.md`
      - `[MODIFY]` `assets/agents/skills/index.ts`

```mermaid
flowchart LR
    PKG["package.json"] -->|"detectProjectStacks"| STACKS["architecture, clean-code, imports, typescript?, reactjs?, nextjs?, nestjs?, tests?, jest?, design-system?"]
    STACKS -->|"applyLinterSync"| OUT["eslint-rules/presets + rules + custom (protected)"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1, AC-2` | Story 1 | `enforces 100% error severity across all 8 semantic presets` | Đọc `presets/index.js` & `manifest.json` | Đúng 8 keys (`clean-code`, `design-system`, `imports`, `jest`, `nestjs`, `nextjs`, `reactjs`, `typescript`); zero `warn`/`off` | Unit | `[x]` |
| `TC-02` | `AC-2` | Story 1 | `nextjs preset extends reactjs preset without duplicating rules` | So sánh `presets.nextjs` & `presets.reactjs` | `nextjsPresetMeta.extends` chứa `'reactjs'`; `nextjs` chứa toàn bộ rule của `reactjs` | Unit | `[x]` |
| `TC-03` | `AC-3` | Story 2 | `allows valid US-xx describe with happy and error scenarios` | Code test có `describe('US-01: ...')` + `happy` + `error` | Pass `user-story-structure` không có lỗi | Unit | `[x]` |
| `TC-04` | `AC-3` | Story 2 | `reports missing story prefix or missing scenario group` | `describe('foo')` chỉ có 1 case happy | Báo `missingStoryPrefix` / `missingScenarioGroup` | Unit | `[x]` |
| `TC-05` | `AC-4` | Story 2 | `reports raw antd primitive import with configured wrapper name` | `import { Form } from 'antd'` với option `primitives: { Form: 'CustomForm' }` | Báo `forbiddenPrimitive` kèm tên `CustomForm` | Unit | `[x]` |
| `TC-06` | `AC-5` | Story 3 | `detects reactjs without nextjs and vitest without jest` | `package.json` có `react` (không `next`), `vitest` (không `jest`), `antd` | `stacks` chứa `reactjs`, `tests`, `design-system`; không chứa `nextjs`, `jest`, `global` | Unit | `[x]` |
| `TC-07` | `AC-6` | Story 3 | `never prunes or overwrites eslint-rules/custom/` | Chạy `applyLinterSync` với `prune: true` | Giữ nguyên file và lockfile trong `custom/` | Integration | `[x]` |

> **Evidence**: [evidence.md](file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612191425-comprehensive-linter-stack-and-clean-code-upgrade/evidence.md)

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Kiểm tra dry-run stack detection trên chính `only-one-cli`
- **Lệnh chạy thử**: `npx tsx src/index.ts setup --linter --dry-run --json`
- **Kết quả kỳ vọng**: Exit code `0`, JSON chứa `detectedStacks` gồm `["architecture", "clean-code", "imports", "typescript", "tests"]` (không có `global`, không có `jest`).

#### Trial 2: [CLI] Kiểm tra lint & format skill đã cập nhật
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-eslint-setup/scripts/lint-skill.ts` hoặc `npm run lint`
- **Kết quả kỳ vọng**: Exit code `0`, zero error.

### Automated Test Execution Commands
- `npx vitest run test/core/linter/ test/commands/setup/linter.test.ts test/skills/eslint-rule-skill.test.ts test/core/assets/version-gate.test.ts`
- `npm run lint && npm run build`

## Section 4. File Changes

### 1. `[NEW]` `test/core/linter/rules/user-story-structure.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Kiểm thử custom rule kiểm tra cấu trúc User Story / Given-When-Then và nhóm kịch bản.
- **Target Symbols / AST Seams**: `describe('tests/user-story-structure')`.
- **Invariants**: Kiểm tra cả valid, missing story prefix và missing scenario group với options cấu hình được.
- **Depends On**: None.

> **Action**: Thêm bộ unit test `RuleTester` cho `tests/user-story-structure`.

**Test Matrix**
- [ ] Happy Path: Chấp nhận `describe('US-01: Login')` có đủ case happy và error.
- [ ] Boundary / Edge Cases: Hỗ trợ tùy chỉnh `enforceScenarios: false` cho repo legacy.
- [ ] Failure / Error Handling: Báo lỗi khi thiếu prefix User Story hoặc thiếu nhóm kịch bản bắt buộc.

```diff
--- /dev/null
+++ b/test/core/linter/rules/user-story-structure.test.ts
@@ -0,0 +1,51 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, it } from 'vitest';
+
+import { userStoryStructureRule } from '../../../../assets/devenv/linter/rules/tests/user-story-structure.js';
+
+const tsRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+    },
+});
+
+describe('tests/user-story-structure', () => {
+    it('validates story prefix and required scenario groups', () => {
+        tsRuleTester.run('user-story-structure', userStoryStructureRule, {
+            valid: [
+                {
+                    code: `describe('US-01: Auth login', () => {
+                        it('returns token on valid credentials', () => {});
+                        it('throws error on invalid password', () => {});
+                    });`,
+                },
+                {
+                    code: `describe('Legacy suite', () => {
+                        it('works', () => {});
+                    });`,
+                    options: [{ enforceStoryPrefix: false, enforceScenarios: false }],
+                },
+            ],
+            invalid: [
+                {
+                    code: `describe('auth', () => {
+                        it('returns token on valid credentials', () => {});
+                        it('throws error on invalid password', () => {});
+                    });`,
+                    errors: [{ messageId: 'missingStoryPrefix' }],
+                },
+                {
+                    code: `describe('US-02: Checkout', () => {
+                        it('creates order on valid cart', () => {});
+                    });`,
+                    errors: [{ messageId: 'missingScenarioGroup' }],
+                },
+            ],
+        });
+    });
+});
```

### 2. `[NEW]` `test/core/linter/rules/no-raw-ui-primitives.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Kiểm thử custom rule configurable chặn import component UI thô (vd Antd).
- **Target Symbols / AST Seams**: `describe('design-system/no-raw-ui-primitives')`.
- **Invariants**: Rule không hardcode tên wrapper dự án; đọc hoàn toàn từ options.
- **Depends On**: None.

> **Action**: Thêm bộ unit test `RuleTester` cho `design-system/no-raw-ui-primitives`.

**Test Matrix**
- [ ] Happy Path: Cho phép import component không nằm trong danh sách cấm hoặc import từ wrapper nội bộ.
- [ ] Boundary / Edge Cases: Không báo lỗi khi options `primitives` rỗng.
- [ ] Failure / Error Handling: Báo lỗi và gợi ý đúng wrapper name khi import primitive bị cấm.

```diff
--- /dev/null
+++ b/test/core/linter/rules/no-raw-ui-primitives.test.ts
@@ -0,0 +1,47 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, it } from 'vitest';
+
+import { noRawUiPrimitivesRule } from '../../../../assets/devenv/linter/rules/design-system/no-raw-ui-primitives.js';
+
+const tsRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+    },
+});
+
+describe('design-system/no-raw-ui-primitives', () => {
+    it('blocks configured raw primitives and suggests project wrappers', () => {
+        tsRuleTester.run('no-raw-ui-primitives', noRawUiPrimitivesRule, {
+            valid: [
+                {
+                    code: "import { Button } from 'antd';",
+                    options: [{ source: 'antd', primitives: { Form: 'CustomForm', Table: 'CustomTable' } }],
+                },
+                {
+                    code: "import { CustomForm } from '@components';",
+                    options: [{ source: 'antd', primitives: { Form: 'CustomForm' } }],
+                },
+                {
+                    code: "import { Form } from 'antd';",
+                    options: [{ source: 'antd', primitives: {} }],
+                },
+            ],
+            invalid: [
+                {
+                    code: "import { Form, Table } from 'antd';",
+                    options: [{ source: 'antd', primitives: { Form: 'CustomForm', Table: 'CustomTable' } }],
+                    errors: [
+                        { messageId: 'forbiddenPrimitive', data: { name: 'Form', source: 'antd', replacement: 'CustomForm' } },
+                        { messageId: 'forbiddenPrimitive', data: { name: 'Table', source: 'antd', replacement: 'CustomTable' } },
+                    ],
+                },
+            ],
+        });
+    });
+});
```

### 3. `[MODIFY]` `test/core/linter/presets-and-ssot.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Cập nhật test presets để kiểm tra đúng 8 preset mới (không còn `global`) và 100% `'error'`.
- **Target Symbols / AST Seams**: `describe('Linter Stack Presets & SSOT Rules')`.
- **Invariants**: Mọi rule trong `presets` và `manifest.rules` phải có severity `'error'`.
- **Depends On**: None.

> **Action**: Cập nhật đường dẫn import và assertions sang 8 preset mới.

**Test Matrix**
- [ ] Happy Path: Khớp 8 preset keys và `nextjs` kế thừa `reactjs`.
- [ ] Boundary / Edge Cases: Không còn key `global` trong `presets`, `presetMeta`, `manifest.presets`.
- [ ] Failure / Error Handling: Fail ngay nếu có bất kỳ rule nào không phải `'error'`.

```diff
--- a/test/core/linter/presets-and-ssot.test.ts
+++ b/test/core/linter/presets-and-ssot.test.ts
@@ -4,9 +4,9 @@
 
 import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
 import { presetMeta, presets } from '../../../assets/devenv/linter/presets/index.js';
-import { interfaceMemberOrderingRule } from '../../../assets/devenv/linter/rules/global/interface-member-ordering.js';
-import { objectKeyOrderRule } from '../../../assets/devenv/linter/rules/global/object-key-order.js';
-import { statementSpacingRule } from '../../../assets/devenv/linter/rules/global/statement-spacing.js';
+import { objectKeyOrderRule } from '../../../assets/devenv/linter/rules/clean-code/object-key-order.js';
+import { statementSpacingRule } from '../../../assets/devenv/linter/rules/clean-code/statement-spacing.js';
+import { interfaceMemberOrderingRule } from '../../../assets/devenv/linter/rules/typescript/interface-member-ordering.js';
 
 const tsRuleTester = new RuleTester({
     languageOptions: {
@@ -24,9 +24,11 @@
 }
 
 describe('Linter Stack Presets & SSOT Rules', () => {
-    it('enforces 100% error severity with zero off or warn across all presets and manifest', () => {
-        expect(Object.keys(presets).sort()).toEqual(['global', 'nestjs', 'nextjs']);
-        expect(Object.keys(presetMeta).sort()).toEqual(['global', 'nestjs', 'nextjs']);
+    it('enforces 100% error severity with zero off or warn across all 8 semantic presets and manifest', () => {
+        const expected = ['clean-code', 'design-system', 'imports', 'jest', 'nestjs', 'nextjs', 'reactjs', 'typescript'];
+        expect(Object.keys(presets).sort()).toEqual(expected);
+        expect(Object.keys(presetMeta).sort()).toEqual(expected);
+        expect(presetMeta.nextjs.extends).toEqual(['reactjs']);
 
         for (const [stack, preset] of Object.entries(presets)) {
             const rulesObj = (preset as { rules: Record<string, unknown> }).rules;
@@ -51,7 +53,7 @@
             expect(rule.defaultSeverity).toBe('error');
         }
 
-        expect(manifest.presets.map((p) => p.group)).toEqual(['global', 'nestjs', 'nextjs']);
+        expect(manifest.presets.map((p) => p.group).sort()).toEqual(expected);
     });
```

### 4. `[MODIFY]` `test/core/linter/sync.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Test sync engine theo taxonomy mới (bỏ `global`, tách `reactjs`/`nextjs`, `tests`/`jest`, `design-system`).
- **Target Symbols / AST Seams**: `describe('Linter Sync Engine')`.
- **Invariants**: Bảo vệ tuyệt đối `eslint-rules/custom/` và không bật `jest` cho repo Vitest.
- **Depends On**: None.

> **Action**: Cập nhật stack assertions cho `detectProjectStacks` và `applyLinterSync`.

**Test Matrix**
- [ ] Happy Path: Detect đúng `reactjs`, `nextjs`, `nestjs`, `tests`, `jest`, `design-system`.
- [ ] Boundary / Edge Cases: Repo `react` không dính `nextjs`; repo `vitest` không dính `jest`.
- [ ] Failure / Error Handling: Không bao giờ prune file trong `eslint-rules/custom/`.

```diff
--- a/test/core/linter/sync.test.ts
+++ b/test/core/linter/sync.test.ts
@@ -26,14 +26,14 @@
 });
 
 describe('Linter Sync Engine', () => {
-    it('detects global + nextjs stacks and TypeScript parser availability', async () => {
+    it('detects semantic + reactjs + nextjs stacks and TypeScript parser availability', async () => {
         const dir = await createTempProject({
             dependencies: { next: '^15.0.0', react: '^19.0.0' },
             devDependencies: { typescript: '^5.0.0', 'typescript-eslint': '^8.0.0' },
         });
 
         const detected = await detectProjectStacks(dir);
-        expect(detected.stacks).toEqual(['global', 'nextjs']);
+        expect(detected.stacks).toEqual(['architecture', 'clean-code', 'imports', 'typescript', 'reactjs', 'nextjs']);
         expect(detected.hasTypeScriptParser).toBe(true);
         expect(detected.parserWarning).toBeUndefined();
     });
@@ -45,7 +45,7 @@
         });
 
         const proposal = await inspectLinterSync(dir);
-        expect(proposal.detectedStacks).toEqual(['global', 'nestjs']);
+        expect(proposal.detectedStacks).toEqual(['architecture', 'clean-code', 'imports', 'typescript', 'nestjs']);
         expect(proposal.hasEslint).toBe(true);
         expect(proposal.eslintVersion).toBe('^8.57.0');
         expect(proposal.eslintWarning).toContain('ESLint v9');
@@ -59,10 +59,10 @@
             devDependencies: { 'typescript-eslint': '^8.0.0' },
         });
 
-        const result = await applyLinterSync(dir, { stacks: ['global', 'nestjs'], severity: 'error' });
-        expect(result.copiedFiles.some((f) => f.includes('rules/global/async-safety.js'))).toBe(true);
+        const result = await applyLinterSync(dir, { stacks: ['clean-code', 'imports', 'nestjs'], severity: 'error' });
+        expect(result.copiedFiles.some((f) => f.includes('rules/clean-code/async-safety.js'))).toBe(true);
         expect(result.copiedFiles.some((f) => f.includes('rules/nestjs/no-db-in-controller.js'))).toBe(true);
-        expect(result.copiedFiles.some((f) => f.includes('presets/global.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('presets/clean-code.js'))).toBe(true);
         expect(result.copiedFiles.some((f) => f.includes('presets/nestjs.js'))).toBe(true);
         expect(result.copiedFiles.some((f) => f.includes('rules/nextjs/'))).toBe(false);
 
@@ -77,25 +77,27 @@
 
     it('prunes orphaned linter rules from disk and lockfile when prune is enabled', async () => {
         const dir = await createTempProject({ dependencies: { '@nestjs/core': '^11.0.0' } });
-        await applyLinterSync(dir, { stacks: ['global', 'nestjs'], severity: 'warn' });
+        await applyLinterSync(dir, { stacks: ['clean-code', 'nestjs'], severity: 'warn' });
 
-        // Simulate obsolete rule no longer selected when switching to global-only with prune
-        const res = await applyLinterSync(dir, { stacks: ['global'], prune: true });
+        const res = await applyLinterSync(dir, { stacks: ['clean-code'], prune: true });
         expect(res.prunedIds).toContain('nestjs/no-db-in-controller');
 
         const lockfile = await readInstalledLockfile(dir);
         expect(lockfile.installed.linter?.['nestjs/no-db-in-controller']).toBeUndefined();
     });
 
-    it('auto-detects and syncs tests stack when vitest or jest is present', async () => {
+    it('auto-detects tests without jest for vitest repos and detects design-system for antd/tailwind', async () => {
         const dir = await createTempProject({
+            dependencies: { antd: '^5.0.0', react: '^19.0.0' },
             devDependencies: { vitest: '^3.0.0', typescript: '^5.0.0', 'typescript-eslint': '^8.0.0' },
         });
 
         const detected = await detectProjectStacks(dir);
-        expect(detected.stacks).toEqual(['global', 'tests']);
+        expect(detected.stacks).toEqual(['architecture', 'clean-code', 'imports', 'typescript', 'reactjs', 'tests', 'design-system']);
+        expect(detected.stacks).not.toContain('jest');
+        expect(detected.stacks).not.toContain('nextjs');
 
-        const result = await applyLinterSync(dir, { stacks: ['global', 'tests'] });
+        const result = await applyLinterSync(dir, { stacks: ['tests', 'design-system'] });
         expect(result.copiedFiles.some((f) => f.includes('rules/tests/no-trivial-assertions.js'))).toBe(true);
         expect(result.copiedFiles.some((f) => f.includes('rules/tests/tests-folder-layout.js'))).toBe(true);
     });
@@ -118,14 +120,14 @@
     it('scaffolds empty custom/index.mjs once and never overwrites existing custom config', async () => {
         const dir = await createTempProject({ devDependencies: { typescript: '^5.0.0' } });
 
-        const first = await applyLinterSync(dir, { stacks: ['global'] });
+        const first = await applyLinterSync(dir, { stacks: ['clean-code'] });
         expect(first.customConfigCreated).toBe(true);
         expect(first.customConfigPath).toContain(path.join('eslint-rules', 'custom', 'index.mjs'));
 
         const customMarker = '// user-owned custom rules config\nexport default [];\n';
         await fs.writeFile(first.customConfigPath, customMarker, 'utf-8');
 
-        const second = await applyLinterSync(dir, { stacks: ['global'] });
+        const second = await applyLinterSync(dir, { stacks: ['clean-code'] });
         expect(second.customConfigCreated).toBe(false);
         const preserved = await fs.readFile(first.customConfigPath, 'utf-8');
         expect(preserved).toBe(customMarker);
@@ -142,7 +144,7 @@
             false,
         );
 
-        const res = await applyLinterSync(dir, { stacks: ['global'], prune: true });
+        const res = await applyLinterSync(dir, { stacks: ['clean-code'], prune: true });
         expect(res.prunedIds).not.toContain('custom/biz-only');
         await expect(fs.access(customRulePath)).resolves.toBeUndefined();
     });
```

### 5. `[MODIFY]` `test/commands/setup/linter.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Cập nhật test CLI `only-one setup --linter` khớp stack mới.
- **Target Symbols / AST Seams**: `describe('only-one setup --linter')`.
- **Invariants**: JSON dry-run không ghi file vào đĩa.
- **Depends On**: None.

> **Action**: Đổi assertions `detectedStacks` và flags từ `global` sang tên nhóm mới.

**Test Matrix**
- [ ] Happy Path: Dry-run trả về đúng `detectedStacks` có `reactjs` và `nextjs`.
- [ ] Boundary / Edge Cases: Không còn `global` trong output JSON.
- [ ] Failure / Error Handling: Chạy `--yes --json` tạo đúng `only-one.config.mjs`.

```diff
--- a/test/commands/setup/linter.test.ts
+++ b/test/commands/setup/linter.test.ts
@@ -35,7 +35,7 @@
         const parsed = JSON.parse(outputs[0] ?? '{}');
         expect(parsed.mode).toBe('linter');
         expect(parsed.dryRun).toBe(true);
-        expect(parsed.detectedStacks).toEqual(['global', 'nextjs']);
+        expect(parsed.detectedStacks).toEqual(['architecture', 'clean-code', 'imports', 'reactjs', 'nextjs']);
         await expect(fs.access(path.join(dir, 'eslint-rules'))).rejects.toThrow();
     });
 
@@ -56,7 +56,7 @@
             'setup',
             dir,
             '--linter',
-            'global,nestjs',
+            'clean-code,imports,nestjs',
             '--severity',
             'warn',
             '--yes',
```

### 6. `[NEW]` `assets/devenv/linter/presets/typescript.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tách rule strictness TypeScript từ `presets/global.js` sang file độc lập.
- **Target Symbols / AST Seams**: `typescriptPresetMeta`, `typescriptStyleRules`, `typescriptPreset`.
- **Invariants**: 100% severity `'error'`.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Tạo preset TypeScript chuyên biệt.

```diff
--- /dev/null
+++ b/assets/devenv/linter/presets/typescript.js
@@ -0,0 +1,53 @@
+export const typescriptPresetMeta = {
+    id: 'presets/typescript',
+    group: 'typescript',
+    version: '1.0.0',
+    requiredPlugins: ['typescript-eslint'],
+    description: 'TypeScript strictness, naming conventions, and unused code guards (100% error)',
+};
+
+export const typescriptStyleRules = {
+    '@typescript-eslint/no-unused-vars': [
+        'error',
+        {
+            argsIgnorePattern: '^_',
+            varsIgnorePattern: '^_',
+            caughtErrorsIgnorePattern: '^_',
+        },
+    ],
+    '@typescript-eslint/no-unused-expressions': [
+        'error',
+        {
+            allowShortCircuit: true,
+            allowTernary: true,
+        },
+    ],
+    '@typescript-eslint/no-explicit-any': 'error',
+    '@typescript-eslint/consistent-type-imports': [
+        'error',
+        {
+            prefer: 'type-imports',
+            disallowTypeAnnotations: false,
+            fixStyle: 'separate-type-imports',
+        },
+    ],
+    '@typescript-eslint/naming-convention': [
+        'error',
+        {
+            selector: 'interface',
+            format: ['PascalCase'],
+            custom: { regex: '^I[A-Z]', match: true },
+        },
+    ],
+    '@typescript-eslint/no-non-null-assertion': 'error',
+    '@typescript-eslint/no-namespace': 'error',
+};
+
+export const typescriptPreset = {
+    meta: typescriptPresetMeta,
+    groups: { typescriptStyle: typescriptStyleRules },
+    rules: { ...typescriptStyleRules },
+};
+
+export default typescriptPreset;
```

### 7. `[NEW]` `assets/devenv/linter/presets/clean-code.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Xây dựng preset Clean Code & SOLID ưu tiên `eslint-plugin-sonarjs` và built-in ESLint.
- **Target Symbols / AST Seams**: `cleanCodePresetMeta`, `cleanCodeRules`, `solidRules`, `sonarjsRules`, `cleanCodePreset`.
- **Invariants**: 100% `'error'`; giới hạn complexity/max-lines cho `src/` để tránh false positive trên tests.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Tạo preset Clean Code & SOLID kết hợp `sonarjs` và lodash guard.

```diff
--- /dev/null
+++ b/assets/devenv/linter/presets/clean-code.js
@@ -0,0 +1,80 @@
+const LODASH_UTIL_PATTERN =
+    '^(debounce|throttle|cloneDeep|deepClone|groupBy|keyBy|isEqual|deepEqual|uniqBy|pick|omit|isEmpty|deepMerge)$';
+const LODASH_UTIL_MESSAGE =
+    "Không tự viết lại hàm tiện ích đã có sẵn trong lodash (debounce, throttle, cloneDeep, groupBy, keyBy, isEqual, uniqBy, pick, omit, isEmpty, deepMerge). Hãy import từ 'lodash'.";
+
+export const cleanCodePresetMeta = {
+    id: 'presets/clean-code',
+    group: 'clean-code',
+    version: '1.0.0',
+    requiredPlugins: ['@eslint/js', 'eslint-plugin-sonarjs', 'eslint-config-prettier'],
+    description: 'Clean Code, SOLID built-in limits, sonarjs smells, and lodash guard (100% error)',
+};
+
+export const cleanCodeRules = {
+    eqeqeq: ['error', 'always'],
+    'no-empty': ['error', { allowEmptyCatch: true }],
+    'no-nested-ternary': 'error',
+    'max-depth': ['error', 3],
+    'no-restricted-syntax': [
+        'error',
+        {
+            selector: `FunctionDeclaration[id.name=/${LODASH_UTIL_PATTERN}/]`,
+            message: LODASH_UTIL_MESSAGE,
+        },
+        {
+            selector: `VariableDeclarator[id.name=/${LODASH_UTIL_PATTERN}/] > ArrowFunctionExpression`,
+            message: LODASH_UTIL_MESSAGE,
+        },
+        {
+            selector: `VariableDeclarator[id.name=/${LODASH_UTIL_PATTERN}/] > FunctionExpression`,
+            message: LODASH_UTIL_MESSAGE,
+        },
+    ],
+};
+
+export const solidRules = {
+    'max-params': ['error', 3],
+    'class-methods-use-this': 'error',
+};
+
+export const sonarjsRules = {
+    'sonarjs/no-identical-functions': 'error',
+    'sonarjs/no-collapsible-if': 'error',
+    'sonarjs/no-duplicated-branches': 'error',
+    'sonarjs/no-small-switch': 'error',
+    'sonarjs/prefer-single-boolean-return': 'error',
+};
+
+export const cleanCodeScopedConfigs = [
+    {
+        files: ['src/**/*.{ts,tsx,js,jsx}'],
+        ignores: ['**/*.{test,spec}.{ts,tsx,js,jsx}', '**/constants/**/*.{ts,tsx,js,jsx}'],
+        rules: {
+            complexity: ['error', 15],
+            'sonarjs/cognitive-complexity': ['error', 15],
+            'sonarjs/no-duplicate-string': ['error', { threshold: 5 }],
+            'max-lines': ['error', { max: 500, skipBlankLines: true, skipComments: true }],
+            'max-lines-per-function': ['error', { max: 120, skipBlankLines: true, skipComments: true }],
+        },
+    },
+];
+
+export const cleanCodePreset = {
+    meta: cleanCodePresetMeta,
+    groups: { cleanCode: cleanCodeRules, solid: solidRules, sonarjs: sonarjsRules },
+    rules: { ...cleanCodeRules, ...solidRules, ...sonarjsRules },
+    scopedConfigs: cleanCodeScopedConfigs,
+};
+
+export default cleanCodePreset;
```

### 8. `[NEW]` `assets/devenv/linter/presets/imports.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tách nhóm import sorting & cycle detection thành preset độc lập.
- **Target Symbols / AST Seams**: `importsPresetMeta`, `importsRules`, `importsPreset`.
- **Invariants**: 100% `'error'`; giữ single SSOT cho `import/no-cycle`.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Tạo preset quản lý sắp xếp và chu trình import.

```diff
--- /dev/null
+++ b/assets/devenv/linter/presets/imports.js
@@ -0,0 +1,33 @@
+export const importsPresetMeta = {
+    id: 'presets/imports',
+    group: 'imports',
+    version: '1.0.0',
+    requiredPlugins: ['eslint-plugin-simple-import-sort', 'eslint-plugin-import'],
+    description: 'Import organization, duplicate prevention, and circular dependency guard (100% error)',
+};
+
+export const importsRules = {
+    'import/first': 'error',
+    'import/newline-after-import': 'error',
+    'import/no-duplicates': 'error',
+    'import/no-cycle': 'error',
+    'simple-import-sort/imports': [
+        'error',
+        {
+            groups: [
+                ['^(node:)?(child_process|crypto|events|fs|http|https|os|path|process|stream|util)', '^node:'],
+                ['^@?\\w'],
+                ['^@/'],
+                ['^\\.\\.(?!/?$)', '^\\.\\./?$', '^\\./(?=.*/)(?!/?$)', '^\\.(?!/?$)', '^\\./?$'],
+            ],
+        },
+    ],
+    'simple-import-sort/exports': 'error',
+};
+
+export const importsPreset = {
+    meta: importsPresetMeta,
+    groups: { imports: importsRules },
+    rules: { ...importsRules },
+};
+
+export default importsPreset;
```

### 9. `[NEW]` `assets/devenv/linter/presets/reactjs.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tách rule dùng chung cho ReactJS thuần khỏi `presets/nextjs.js`.
- **Target Symbols / AST Seams**: `reactjsPresetMeta`, `reactjsCoreRules`, `perfectionistRules`, `reactjsPreset`.
- **Invariants**: Không chứa rule đặc thù `next/*` hay `src/app/`.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Tạo preset ReactJS chuẩn cộng đồng (`react`, `react-hooks`, `react-compiler`, `perfectionist`).

```diff
--- /dev/null
+++ b/assets/devenv/linter/presets/reactjs.js
@@ -0,0 +1,41 @@
+export const reactjsPresetMeta = {
+    id: 'presets/reactjs',
+    group: 'reactjs',
+    version: '1.0.0',
+    requiredPlugins: [
+        'eslint-plugin-react',
+        'eslint-plugin-react-hooks',
+        'eslint-plugin-react-compiler',
+        'eslint-plugin-perfectionist',
+    ],
+    description: 'React, React Hooks, React Compiler, and JSX prop sorting rules (100% error)',
+};
+
+export const reactjsCoreRules = {
+    'react/no-multi-comp': ['error', { ignoreStateless: false }],
+    'react-hooks/rules-of-hooks': 'error',
+    'react-hooks/exhaustive-deps': 'error',
+    'react-compiler/react-compiler': 'error',
+};
+
+export const perfectionistRules = {
+    'perfectionist/sort-jsx-props': [
+        'error',
+        {
+            type: 'line-length',
+            order: 'asc',
+            customGroups: [{ groupName: 'handler', elementNamePattern: '^on[A-Z]' }],
+            groups: ['unknown', 'handler'],
+        },
+    ],
+};
+
+export const reactjsPreset = {
+    meta: reactjsPresetMeta,
+    groups: { reactjsCore: reactjsCoreRules, perfectionist: perfectionistRules },
+    rules: { ...reactjsCoreRules, ...perfectionistRules },
+};
+
+export default reactjsPreset;
```

### 10. `[MODIFY]` `assets/devenv/linter/presets/nextjs.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: `nextjs.js` kế thừa `reactjs.js` một chiều để tránh trùng lặp rule.
- **Target Symbols / AST Seams**: `nextjsPresetMeta`, `nextjsCoreRules`, `nextjsPreset`.
- **Invariants**: Không lặp lại rule đã khai báo trong `reactjs.js`.
- **Depends On**: `assets/devenv/linter/presets/reactjs.js`.

> **Action**: Import và mở rộng từ `reactjsPreset`.

```diff
--- a/assets/devenv/linter/presets/nextjs.js
+++ b/assets/devenv/linter/presets/nextjs.js
@@ -1,20 +1,20 @@
+import { reactjsPreset } from './reactjs.js';
+
 export const nextjsPresetMeta = {
     id: 'presets/nextjs',
     group: 'nextjs',
-    version: '1.0.0',
+    version: '1.1.0',
+    extends: ['reactjs'],
     requiredPlugins: [
         'eslint-config-next',
-        'eslint-plugin-react-compiler',
         'eslint-plugin-no-relative-import-paths',
         'eslint-plugin-simple-import-sort',
-        'eslint-plugin-perfectionist',
     ],
-    description: 'Next.js & React Compiler rules, alias import paths, FE import groups, and JSX prop sorting (100% error)',
+    description: 'Next.js App Router rules extending reactjs preset, alias import paths, and FE import groups (100% error)',
 };
 
 export const nextjsCoreRules = {
-    'react-compiler/react-compiler': 'error',
-    'react/no-multi-comp': ['error', { ignoreStateless: false }],
     'no-relative-import-paths/no-relative-import-paths': [
         'error',
         {
@@ -43,18 +43,6 @@
     'simple-import-sort/exports': 'error',
 };
 
-export const perfectionistRules = {
-    'perfectionist/sort-jsx-props': [
-        'error',
-        {
-            type: 'line-length',
-            order: 'asc',
-            customGroups: [{ groupName: 'handler', elementNamePattern: '^on[A-Z]' }],
-            groups: ['unknown', 'handler'],
-        },
-    ],
-};
-
 export const nextjsScopedConfigs = [
     {
         files: ['src/components/**/*.{ts,tsx}'],
@@ -85,8 +73,8 @@
 
 export const nextjsPreset = {
     meta: nextjsPresetMeta,
-    groups: { nextjsCore: nextjsCoreRules, nextjsImports: nextjsImportsRules, perfectionist: perfectionistRules },
-    rules: { ...nextjsCoreRules, ...nextjsImportsRules, ...perfectionistRules },
+    groups: { ...reactjsPreset.groups, nextjsCore: nextjsCoreRules, nextjsImports: nextjsImportsRules },
+    rules: { ...reactjsPreset.rules, ...nextjsCoreRules, ...nextjsImportsRules },
     scopedConfigs: nextjsScopedConfigs,
 };
```

### 11. `[MODIFY]` `assets/devenv/linter/presets/nestjs.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Bỏ `import/no-cycle` trùng lặp vì đã đặt làm SSOT trong `presets/imports.js`.
- **Target Symbols / AST Seams**: `asyncSafetyRules`.
- **Invariants**: Giữ nguyên type-checked async rules và guard chặn NestJS `Logger`.
- **Depends On**: `assets/devenv/linter/presets/imports.js`.

> **Action**: Xóa `import/no-cycle` và plugin dư trong `nestjsPresetMeta`.

```diff
--- a/assets/devenv/linter/presets/nestjs.js
+++ b/assets/devenv/linter/presets/nestjs.js
@@ -1,20 +1,19 @@
 export const nestjsPresetMeta = {
     id: 'presets/nestjs',
     group: 'nestjs',
-    version: '1.0.0',
-    requiredPlugins: ['@typescript-eslint/eslint-plugin', '@typescript-eslint/parser', 'eslint-plugin-import'],
-    description: 'Type-checked async/promise safety, cycle detection, and NestJS logger guard (100% error)',
+    version: '1.1.0',
+    requiredPlugins: ['@typescript-eslint/eslint-plugin', '@typescript-eslint/parser'],
+    description: 'Type-checked async/promise safety and NestJS logger guard (100% error)',
 };
 
 export const asyncSafetyRules = {
     '@typescript-eslint/no-floating-promises': 'error',
     '@typescript-eslint/no-misused-promises': 'error',
     '@typescript-eslint/await-thenable': 'error',
     '@typescript-eslint/return-await': ['error', 'in-try-catch'],
     '@typescript-eslint/only-throw-error': 'error',
     'no-console': 'error',
-    'import/no-cycle': 'error',
 };
```

### 12. `[NEW]` `assets/devenv/linter/presets/jest.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Preset chuẩn cho Jest test suites tách riêng khỏi Vitest.
- **Target Symbols / AST Seams**: `jestPresetMeta`, `jestRules`, `jestPreset`.
- **Invariants**: Chỉ kích hoạt khi dự án có `jest` hoặc `@jest/globals`.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Tạo preset `eslint-plugin-jest` ở mức `'error'`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/presets/jest.js
@@ -0,0 +1,27 @@
+export const jestPresetMeta = {
+    id: 'presets/jest',
+    group: 'jest',
+    version: '1.0.0',
+    requiredPlugins: ['eslint-plugin-jest'],
+    description: 'Jest best practices and assertion safety rules (100% error)',
+};
+
+export const jestRules = {
+    'jest/no-disabled-tests': 'error',
+    'jest/no-focused-tests': 'error',
+    'jest/no-identical-title': 'error',
+    'jest/valid-expect': 'error',
+    'jest/no-conditional-expect': 'error',
+    'jest/expect-expect': 'error',
+    'jest/prefer-to-be': 'error',
+    'jest/prefer-to-have-length': 'error',
+};
+
+export const jestPreset = {
+    meta: jestPresetMeta,
+    groups: { jest: jestRules },
+    rules: { ...jestRules },
+};
+
+export default jestPreset;
```

### 13. `[NEW]` `assets/devenv/linter/presets/design-system.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Preset cho Design System gồm `eslint-plugin-tailwindcss` và chặn deep import Antd.
- **Target Symbols / AST Seams**: `designSystemPresetMeta`, `tailwindRules`, `antdRules`, `designSystemPreset`.
- **Invariants**: 100% `'error'`; rule wrapper Antd nằm riêng ở `rules/design-system/no-raw-ui-primitives.js`.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Tạo preset Design System cho TailwindCSS và Antd.

```diff
--- /dev/null
+++ b/assets/devenv/linter/presets/design-system.js
@@ -0,0 +1,36 @@
+export const designSystemPresetMeta = {
+    id: 'presets/design-system',
+    group: 'design-system',
+    version: '1.0.0',
+    requiredPlugins: ['eslint-plugin-tailwindcss'],
+    description: 'TailwindCSS class hygiene and Antd deep-import guards (100% error)',
+};
+
+export const tailwindRules = {
+    'tailwindcss/classnames-order': 'error',
+    'tailwindcss/no-contradicting-classname': 'error',
+    'tailwindcss/no-custom-classname': 'error',
+    'tailwindcss/no-arbitrary-value': 'error',
+};
+
+export const antdRules = {
+    'no-restricted-imports': [
+        'error',
+        {
+            patterns: [
+                {
+                    group: ['antd/lib/*', 'antd/es/*'],
+                    message: "Không import sâu nội bộ Antd ('antd/lib/*', 'antd/es/*'). Hãy import trực tiếp từ 'antd'.",
+                },
+            ],
+        },
+    ],
+};
+
+export const designSystemPreset = {
+    meta: designSystemPresetMeta,
+    groups: { tailwind: tailwindRules, antd: antdRules },
+    rules: { ...tailwindRules, ...antdRules },
+};
+
+export default designSystemPreset;
```

### 14. `[DELETE]` `assets/devenv/linter/presets/global.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Xóa file `global.js` mơ hồ sau khi tách thành `typescript.js`, `clean-code.js`, `imports.js`.
- **Target Symbols / AST Seams**: `globalPreset`.
- **Invariants**: Không còn file nào import `presets/global.js`.
- **Depends On**: `assets/devenv/linter/presets/typescript.js`, `assets/devenv/linter/presets/clean-code.js`, `assets/devenv/linter/presets/imports.js`.

> **Action**: Xóa `presets/global.js`.

```diff
--- a/assets/devenv/linter/presets/global.js
+++ /dev/null
@@ -1 +0,0 @@
-// Replaced by presets/typescript.js, presets/clean-code.js, and presets/imports.js
```

### 15. `[MODIFY]` `assets/devenv/linter/presets/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Barrel export toàn bộ 8 presets mới.
- **Target Symbols / AST Seams**: `presetMeta`, `presets`.
- **Invariants**: Key của `presets` và `presetMeta` phải khớp 100%.
- **Depends On**: `assets/devenv/linter/presets/global.js`.

> **Action**: Export 8 presets rõ nghĩa và xóa export `globalPreset`.

```diff
--- a/assets/devenv/linter/presets/index.js
+++ b/assets/devenv/linter/presets/index.js
@@ -1,18 +1,43 @@
-import { globalPreset, globalPresetMeta } from './global.js';
+import { cleanCodePreset, cleanCodePresetMeta } from './clean-code.js';
+import { designSystemPreset, designSystemPresetMeta } from './design-system.js';
+import { importsPreset, importsPresetMeta } from './imports.js';
+import { jestPreset, jestPresetMeta } from './jest.js';
 import { nestjsPreset, nestjsPresetMeta } from './nestjs.js';
 import { nextjsPreset, nextjsPresetMeta } from './nextjs.js';
+import { reactjsPreset, reactjsPresetMeta } from './reactjs.js';
+import { typescriptPreset, typescriptPresetMeta } from './typescript.js';
 
 export const presetMeta = {
-    global: globalPresetMeta,
+    'clean-code': cleanCodePresetMeta,
+    'design-system': designSystemPresetMeta,
+    imports: importsPresetMeta,
+    jest: jestPresetMeta,
     nestjs: nestjsPresetMeta,
     nextjs: nextjsPresetMeta,
+    reactjs: reactjsPresetMeta,
+    typescript: typescriptPresetMeta,
 };
 
 export const presets = {
-    global: globalPreset,
+    'clean-code': cleanCodePreset,
+    'design-system': designSystemPreset,
+    imports: importsPreset,
+    jest: jestPreset,
     nestjs: nestjsPreset,
     nextjs: nextjsPreset,
+    reactjs: reactjsPreset,
+    typescript: typescriptPreset,
 };
 
-export { globalPreset, nestjsPreset, nextjsPreset };
+export {
+    cleanCodePreset,
+    designSystemPreset,
+    importsPreset,
+    jestPreset,
+    nestjsPreset,
+    nextjsPreset,
+    reactjsPreset,
+    typescriptPreset,
+};
 export default presets;
```

### 16. `[NEW]` `assets/devenv/linter/rules/tests/user-story-structure.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Custom rule kiểm tra prefix User Story/Given-When-Then và đủ nhóm kịch bản happy/error.
- **Target Symbols / AST Seams**: `userStoryStructureRule`.
- **Invariants**: Standalone ESM, zero internal imports, options cấu hình được cho repo legacy.
- **Depends On**: `test/core/linter/rules/user-story-structure.test.ts`.

> **Action**: Tạo standalone ESM rule `tests/user-story-structure`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/tests/user-story-structure.js
@@ -0,0 +1,86 @@
+const DEFAULT_STORY_PATTERN = '^(US-\\d+|Story\\s+\\d+|Given\\b)';
+const SCENARIO_PATTERNS = {
+    happy: /(happy|success|valid|creates?|returns?|allows?|renders?)/i,
+    edge: /(edge|empty|boundary|null|undefined|limit|zero)/i,
+    error: /(error|fail|invalid|throws?|rejects?|blocks?|forbid)/i,
+};
+
+function getStringLiteralValue(node) {
+    if (!node) return null;
+
+    if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
+
+    if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
+        return node.quasis[0]?.value?.cooked ?? null;
+    }
+
+    return null;
+}
+
+function collectTestTitles(callbackNode) {
+    const titles = [];
+
+    if (!callbackNode || callbackNode.body?.type !== 'BlockStatement') return titles;
+
+    for (const stmt of callbackNode.body.body) {
+        if (stmt.type !== 'ExpressionStatement') continue;
+
+        const call = stmt.expression;
+
+        if (call?.type !== 'CallExpression') continue;
+
+        const calleeName = call.callee?.type === 'Identifier' ? call.callee.name : '';
+
+        if (calleeName !== 'it' && calleeName !== 'test') continue;
+
+        const title = getStringLiteralValue(call.arguments[0]);
+
+        if (title) titles.push(title);
+    }
+
+    return titles;
+}
+
+export const userStoryStructureRule = {
+    meta: {
+        type: 'suggestion',
+        docs: {
+            description: 'Enforce User Story / Given-When-Then naming in describe blocks and required scenario groups',
+        },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    storyPattern: { type: 'string' },
+                    enforceStoryPrefix: { type: 'boolean' },
+                    enforceScenarios: { type: 'boolean' },
+                    requiredScenarios: { type: 'array', items: { type: 'string', enum: ['happy', 'edge', 'error'] } },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            missingStoryPrefix: "Khối describe '{{title}}' phải bắt đầu theo chuẩn User Story / Given-When-Then ({{pattern}}).",
+            missingScenarioGroup: "Khối describe '{{title}}' đang thiếu kịch bản nhóm '{{group}}'.",
+        },
+    },
+    create(context) {
+        const options = context.options[0] ?? {};
+        const storyPattern = options.storyPattern ?? DEFAULT_STORY_PATTERN;
+        const storyRegex = new RegExp(storyPattern, 'i');
+        const enforceStoryPrefix = options.enforceStoryPrefix !== false;
+        const enforceScenarios = options.enforceScenarios !== false;
+        const requiredScenarios = options.requiredScenarios ?? ['happy', 'error'];
+
+        return {
+            CallExpression(node) {
+                if (node.callee?.type !== 'Identifier' || node.callee.name !== 'describe') return;
+
+                const title = getStringLiteralValue(node.arguments[0]);
+
+                if (!title) return;
+
+                if (enforceStoryPrefix && !storyRegex.test(title)) {
+                    context.report({ node: node.arguments[0], messageId: 'missingStoryPrefix', data: { title, pattern: storyPattern } });
+                }
+
+                if (!enforceScenarios) return;
+
+                const testTitles = collectTestTitles(node.arguments[1]);
+
+                if (testTitles.length === 0) return;
+
+                for (const group of requiredScenarios) {
+                    const matcher = SCENARIO_PATTERNS[group];
+
+                    if (matcher && !testTitles.some((t) => matcher.test(t))) {
+                        context.report({ node, messageId: 'missingScenarioGroup', data: { title, group } });
+                    }
+                }
+            },
+        };
+    },
+};
+
+export default userStoryStructureRule;
```

### 17. `[NEW]` `assets/devenv/linter/rules/design-system/no-raw-ui-primitives.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Custom rule configurable chặn import component thô từ thư viện UI (vd Antd) và gợi ý wrapper dự án.
- **Target Symbols / AST Seams**: `noRawUiPrimitivesRule`.
- **Invariants**: Standalone ESM, zero hardcode tên wrapper cụ thể của bất kỳ repo nào.
- **Depends On**: `test/core/linter/rules/no-raw-ui-primitives.test.ts`.

> **Action**: Tạo standalone ESM rule `design-system/no-raw-ui-primitives`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/design-system/no-raw-ui-primitives.js
@@ -0,0 +1,48 @@
+export const noRawUiPrimitivesRule = {
+    meta: {
+        type: 'problem',
+        docs: {
+            description: 'Disallow importing configured raw UI library primitives directly; use project wrappers instead',
+        },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    source: { type: 'string' },
+                    primitives: { type: 'object', additionalProperties: { type: 'string' } },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            forbiddenPrimitive: "Không import trực tiếp '{{name}}' từ '{{source}}'. Hãy dùng wrapper '{{replacement}}'.",
+        },
+    },
+    create(context) {
+        const options = context.options[0] ?? {};
+        const source = options.source ?? 'antd';
+        const primitives = options.primitives ?? {};
+
+        return {
+            ImportDeclaration(node) {
+                if (node.source?.value !== source) return;
+
+                for (const specifier of node.specifiers) {
+                    if (specifier.type !== 'ImportSpecifier') continue;
+
+                    const name = specifier.imported?.type === 'Identifier' ? specifier.imported.name : specifier.imported?.value;
+                    const replacement = name ? primitives[name] : undefined;
+
+                    if (replacement) {
+                        context.report({
+                            node: specifier,
+                            messageId: 'forbiddenPrimitive',
+                            data: { name, source, replacement },
+                        });
+                    }
+                }
+            },
+        };
+    },
+};
+
+export default noRawUiPrimitivesRule;
```

### 18. `[MODIFY]` `assets/devenv/linter/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Cập nhật đường dẫn import của 17 rule đã chuyển thư mục và đăng ký 2 rule mới (tổng 40 rules).
- **Target Symbols / AST Seams**: `customRulesPlugin`.
- **Invariants**: Không còn đường dẫn `rules/global/`.
- **Depends On**: `assets/devenv/linter/rules/tests/user-story-structure.js`, `assets/devenv/linter/rules/design-system/no-raw-ui-primitives.js`, `assets/devenv/linter/presets/index.js`.

> **Action**: Sửa import sang `architecture/`, `typescript/`, `clean-code/`, `reactjs/` và thêm `userStoryStructureRule`, `noRawUiPrimitivesRule`.

```diff
--- a/assets/devenv/linter/index.js
+++ b/assets/devenv/linter/index.js
@@ -1,18 +1,18 @@
-import { architecturalBoundariesRule } from './rules/global/architectural-boundaries.js';
-import { asyncSafetyRule } from './rules/global/async-safety.js';
-import { directoryConventionsRule } from './rules/global/directory-conventions.js';
-import { interfaceMemberOrderingRule } from './rules/global/interface-member-ordering.js';
-import { maxParamsInterfaceRule } from './rules/global/max-params-interface.js';
-import { noAwaitInConditionRule } from './rules/global/no-await-in-condition.js';
-import { noInlineObjectTypeRule } from './rules/global/no-inline-object-type.js';
-import { noPlainCommentsRule } from './rules/global/no-plain-comments.js';
-import { noTypeAliasRule } from './rules/global/no-type-alias.js';
-import { noTypeAssertionRule } from './rules/global/no-type-assertion.js';
-import { objectKeyOrderRule } from './rules/global/object-key-order.js';
-import { statementSpacingRule } from './rules/global/statement-spacing.js';
+import { architecturalBoundariesRule } from './rules/architecture/architectural-boundaries.js';
+import { directoryConventionsRule } from './rules/architecture/directory-conventions.js';
+import { asyncSafetyRule } from './rules/clean-code/async-safety.js';
+import { maxParamsInterfaceRule } from './rules/clean-code/max-params-interface.js';
+import { noAwaitInConditionRule } from './rules/clean-code/no-await-in-condition.js';
+import { noPlainCommentsRule } from './rules/clean-code/no-plain-comments.js';
+import { objectKeyOrderRule } from './rules/clean-code/object-key-order.js';
+import { statementSpacingRule } from './rules/clean-code/statement-spacing.js';
+import { interfaceMemberOrderingRule } from './rules/typescript/interface-member-ordering.js';
+import { noInlineObjectTypeRule } from './rules/typescript/no-inline-object-type.js';
+import { noTypeAliasRule } from './rules/typescript/no-type-alias.js';
+import { noTypeAssertionRule } from './rules/typescript/no-type-assertion.js';
@@ -23,19 +23,21 @@
 import { appColocationRule } from './rules/nextjs/app-colocation.js';
 import { appPartsRule } from './rules/nextjs/app-parts.js';
 import { barrelImportsRule } from './rules/nextjs/barrel-imports.js';
-import { declarationOrderRule } from './rules/nextjs/declaration-order.js';
-import { jsxSpacingRule } from './rules/nextjs/jsx-spacing.js';
-import { noManualMemoRule } from './rules/nextjs/no-manual-memo.js';
-import { noRawFetchInUiRule } from './rules/nextjs/no-raw-fetch-in-ui.js';
+import { declarationOrderRule } from './rules/reactjs/declaration-order.js';
+import { jsxSpacingRule } from './rules/reactjs/jsx-spacing.js';
+import { noManualMemoRule } from './rules/reactjs/no-manual-memo.js';
+import { noRawFetchInUiRule } from './rules/reactjs/no-raw-fetch-in-ui.js';
 import { noServerImportInClientRule } from './rules/nextjs/no-server-import-in-client.js';
 import { noWrapperPageRule } from './rules/nextjs/no-wrapper-page.js';
 import { pageFileIsolationRule } from './rules/nextjs/page-file-isolation.js';
-import { typeConventionsRule } from './rules/nextjs/type-conventions.js';
+import { typeConventionsRule } from './rules/reactjs/type-conventions.js';
 import { typesPerEntityRule } from './rules/nextjs/types-per-entity.js';
 import { noTrivialAssertionsRule } from './rules/tests/no-trivial-assertions.js';
 import { testsFolderLayoutRule } from './rules/tests/tests-folder-layout.js';
+import { userStoryStructureRule } from './rules/tests/user-story-structure.js';
+import { noRawUiPrimitivesRule } from './rules/design-system/no-raw-ui-primitives.js';
 import { strictDesignTokensRule } from './rules/design-system/strict-design-tokens.js';
@@ -76,7 +78,9 @@
         'types-per-entity': typesPerEntityRule,
         'no-trivial-assertions': noTrivialAssertionsRule,
         'tests-folder-layout': testsFolderLayoutRule,
+        'user-story-structure': userStoryStructureRule,
+        'no-raw-ui-primitives': noRawUiPrimitivesRule,
         'strict-design-tokens': strictDesignTokensRule,
         'strict-i18n': strictI18nRule,
     },
```

### 19. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: SSOT manifest khai báo 8 presets, 9 groups, 40 rules (100% `'error'`).
- **Target Symbols / AST Seams**: `groups`, `presets`, `rules`.
- **Invariants**: Không còn bất kỳ tham chiếu `global` nào; mọi file paths tồn tại thực tế sau khi di chuyển.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Di chuyển 17 rule entries từ `global/` & `nextjs/` sang nhóm mới, cập nhật 8 presets và thêm 2 rule mới. *(Trong bước apply thực hiện `git mv` 12 file từ `rules/global/` sang `architecture/`, `typescript/`, `clean-code/` và 5 file từ `rules/nextjs/` sang `reactjs/` trước khi cập nhật manifest.)*

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -1,37 +1,42 @@
 {
   "schemaVersion": 1,
   "pluginName": "only-one",
-  "groups": ["global", "nextjs", "nestjs", "tests", "design-system", "i18n"],
+  "groups": ["architecture", "typescript", "clean-code", "imports", "reactjs", "nextjs", "nestjs", "tests", "jest", "design-system", "i18n"],
   "presets": [
-    { "id": "presets/global", "group": "global", "file": "global.js", "version": "1.0.0", "requiredPlugins": ["@eslint/js", "typescript-eslint", "eslint-plugin-simple-import-sort", "eslint-plugin-import", "eslint-config-prettier"], "description": "TypeScript strictness, code quality, lodash guard, and import organization" },
-    { "id": "presets/nestjs", "group": "nestjs", "file": "nestjs.js", "version": "1.0.0", "requiredPlugins": ["@typescript-eslint/eslint-plugin", "@typescript-eslint/parser", "eslint-plugin-import"], "description": "Type-checked async/promise safety, cycle detection, and NestJS logger guard" },
-    { "id": "presets/nextjs", "group": "nextjs", "file": "nextjs.js", "version": "1.0.0", "requiredPlugins": ["eslint-config-next", "eslint-plugin-react-compiler", "eslint-plugin-no-relative-import-paths", "eslint-plugin-simple-import-sort", "eslint-plugin-perfectionist"], "description": "Next.js & React Compiler rules, alias import paths, FE import groups, and JSX prop sorting" }
+    { "id": "presets/typescript", "group": "typescript", "file": "typescript.js", "version": "1.0.0", "requiredPlugins": ["typescript-eslint"], "description": "TypeScript strictness, naming conventions, and unused code guards" },
+    { "id": "presets/clean-code", "group": "clean-code", "file": "clean-code.js", "version": "1.0.0", "requiredPlugins": ["@eslint/js", "eslint-plugin-sonarjs", "eslint-config-prettier"], "description": "Clean Code, SOLID built-in limits, sonarjs smells, and lodash guard" },
+    { "id": "presets/imports", "group": "imports", "file": "imports.js", "version": "1.0.0", "requiredPlugins": ["eslint-plugin-simple-import-sort", "eslint-plugin-import"], "description": "Import organization, duplicate prevention, and circular dependency guard" },
+    { "id": "presets/reactjs", "group": "reactjs", "file": "reactjs.js", "version": "1.0.0", "requiredPlugins": ["eslint-plugin-react", "eslint-plugin-react-hooks", "eslint-plugin-react-compiler", "eslint-plugin-perfectionist"], "description": "React, React Hooks, React Compiler, and JSX prop sorting rules" },
+    { "id": "presets/nextjs", "group": "nextjs", "file": "nextjs.js", "version": "1.1.0", "requiredPlugins": ["eslint-config-next", "eslint-plugin-no-relative-import-paths", "eslint-plugin-simple-import-sort"], "description": "Next.js App Router rules extending reactjs preset, alias import paths, and FE import groups" },
+    { "id": "presets/nestjs", "group": "nestjs", "file": "nestjs.js", "version": "1.1.0", "requiredPlugins": ["@typescript-eslint/eslint-plugin", "@typescript-eslint/parser"], "description": "Type-checked async/promise safety and NestJS logger guard" },
+    { "id": "presets/jest", "group": "jest", "file": "jest.js", "version": "1.0.0", "requiredPlugins": ["eslint-plugin-jest"], "description": "Jest best practices and assertion safety rules" },
+    { "id": "presets/design-system", "group": "design-system", "file": "design-system.js", "version": "1.0.0", "requiredPlugins": ["eslint-plugin-tailwindcss"], "description": "TailwindCSS class hygiene and Antd deep-import guards" }
   ],
   "rules": [
-    { "id": "global/architectural-boundaries", "ruleName": "architectural-boundaries", "group": "global", "file": "global/architectural-boundaries.js", "exportName": "architecturalBoundariesRule", "version": "1.1.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce inward architectural layer and alias import boundaries" },
-    { "id": "global/async-safety", "ruleName": "async-safety", "group": "global", "file": "global/async-safety.js", "exportName": "asyncSafetyRule", "version": "2.1.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require awaiting *Async calls and disallow direct return await outside try/catch" },
-    { "id": "global/interface-member-ordering", "ruleName": "interface-member-ordering", "group": "global", "file": "global/interface-member-ordering.js", "exportName": "interfaceMemberOrderingRule", "version": "1.3.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce interface and object type member ordering with length and optional data-before-handlers grouping" },
-    { "id": "global/max-params-interface", "ruleName": "max-params-interface", "group": "global", "file": "global/max-params-interface.js", "exportName": "maxParamsInterfaceRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow functions or methods exceeding maxParams (default 3)" },
-    { "id": "global/directory-conventions", "ruleName": "directory-conventions", "group": "global", "file": "global/directory-conventions.js", "exportName": "directoryConventionsRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce module constants/ structure and barrel index.ts files" },
-    { "id": "global/no-await-in-condition", "ruleName": "no-await-in-condition", "group": "global", "file": "global/no-await-in-condition.js", "exportName": "noAwaitInConditionRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow await directly inside if/while/for/ternary conditions with autofix" },
-    { "id": "global/statement-spacing", "ruleName": "statement-spacing", "group": "global", "file": "global/statement-spacing.js", "exportName": "statementSpacingRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Unified statement spacing requiring blank lines around control/return blocks while keeping immediate-use declarations and logger-before-throw tight" },
-    { "id": "global/no-plain-comments", "ruleName": "no-plain-comments", "group": "global", "file": "global/no-plain-comments.js", "exportName": "noPlainCommentsRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow plain comments; allow JSDoc, TODO, and tool directives" },
-    { "id": "global/no-type-assertion", "ruleName": "no-type-assertion", "group": "global", "file": "global/no-type-assertion.js", "exportName": "noTypeAssertionRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow direct type assertions except as const and as unknown as T" },
-    { "id": "global/object-key-order", "ruleName": "object-key-order", "group": "global", "file": "global/object-key-order.js", "exportName": "objectKeyOrderRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Order object literal keys (shorthand -> primitive -> nested/function) while deferring page hook returns to declaration-order" },
-    { "id": "global/no-inline-object-type", "ruleName": "no-inline-object-type", "group": "global", "file": "global/no-inline-object-type.js", "exportName": "noInlineObjectTypeRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow anonymous inline object types; extract named type or interface" },
-    { "id": "global/no-type-alias", "ruleName": "no-type-alias", "group": "global", "file": "global/no-type-alias.js", "exportName": "noTypeAliasRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow redundant direct type aliases (type A = B) except *Props" },
+    { "id": "architecture/architectural-boundaries", "ruleName": "architectural-boundaries", "group": "architecture", "file": "architecture/architectural-boundaries.js", "exportName": "architecturalBoundariesRule", "version": "1.2.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce inward architectural layer and alias import boundaries" },
+    { "id": "architecture/directory-conventions", "ruleName": "directory-conventions", "group": "architecture", "file": "architecture/directory-conventions.js", "exportName": "directoryConventionsRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce module constants/ structure and barrel index.ts files" },
+    { "id": "typescript/interface-member-ordering", "ruleName": "interface-member-ordering", "group": "typescript", "file": "typescript/interface-member-ordering.js", "exportName": "interfaceMemberOrderingRule", "version": "1.4.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce interface and object type member ordering with length and optional data-before-handlers grouping" },
+    { "id": "typescript/no-inline-object-type", "ruleName": "no-inline-object-type", "group": "typescript", "file": "typescript/no-inline-object-type.js", "exportName": "noInlineObjectTypeRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow anonymous inline object types; extract named type or interface" },
+    { "id": "typescript/no-type-alias", "ruleName": "no-type-alias", "group": "typescript", "file": "typescript/no-type-alias.js", "exportName": "noTypeAliasRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow redundant direct type aliases (type A = B) except *Props" },
+    { "id": "typescript/no-type-assertion", "ruleName": "no-type-assertion", "group": "typescript", "file": "typescript/no-type-assertion.js", "exportName": "noTypeAssertionRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow direct type assertions except as const and as unknown as T" },
+    { "id": "clean-code/async-safety", "ruleName": "async-safety", "group": "clean-code", "file": "clean-code/async-safety.js", "exportName": "asyncSafetyRule", "version": "2.2.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require awaiting *Async calls and disallow direct return await outside try/catch" },
+    { "id": "clean-code/max-params-interface", "ruleName": "max-params-interface", "group": "clean-code", "file": "clean-code/max-params-interface.js", "exportName": "maxParamsInterfaceRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow functions or methods exceeding maxParams (default 3)" },
+    { "id": "clean-code/no-await-in-condition", "ruleName": "no-await-in-condition", "group": "clean-code", "file": "clean-code/no-await-in-condition.js", "exportName": "noAwaitInConditionRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow await directly inside if/while/for/ternary conditions with autofix" },
+    { "id": "clean-code/no-plain-comments", "ruleName": "no-plain-comments", "group": "clean-code", "file": "clean-code/no-plain-comments.js", "exportName": "noPlainCommentsRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow plain comments; allow JSDoc, TODO, and tool directives" },
+    { "id": "clean-code/object-key-order", "ruleName": "object-key-order", "group": "clean-code", "file": "clean-code/object-key-order.js", "exportName": "objectKeyOrderRule", "version": "1.2.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Order object literal keys (shorthand -> primitive -> nested/function) while deferring page hook returns to declaration-order" },
+    { "id": "clean-code/statement-spacing", "ruleName": "statement-spacing", "group": "clean-code", "file": "clean-code/statement-spacing.js", "exportName": "statementSpacingRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Unified statement spacing requiring blank lines around control/return blocks while keeping immediate-use declarations and logger-before-throw tight" },
+    { "id": "reactjs/declaration-order", "ruleName": "declaration-order", "group": "reactjs", "file": "reactjs/declaration-order.js", "exportName": "declarationOrderRule", "version": "1.1.0", "files": ["src/app/**/hooks/use*.ts", "src/**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce declaration order and blank lines in React components and page hooks" },
+    { "id": "reactjs/jsx-spacing", "ruleName": "jsx-spacing", "group": "reactjs", "file": "reactjs/jsx-spacing.js", "exportName": "jsxSpacingRule", "version": "1.1.0", "files": ["src/**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require blank line between adjacent multiline JSX blocks with autofix" },
+    { "id": "reactjs/no-manual-memo", "ruleName": "no-manual-memo", "group": "reactjs", "file": "reactjs/no-manual-memo.js", "exportName": "noManualMemoRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow manual useMemo/useCallback in React Compiler projects" },
+    { "id": "reactjs/no-raw-fetch-in-ui", "ruleName": "no-raw-fetch-in-ui", "group": "reactjs", "file": "reactjs/no-raw-fetch-in-ui.js", "exportName": "noRawFetchInUiRule", "version": "1.1.0", "files": ["**/*.tsx"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw fetch/axios inside UI .tsx components" },
+    { "id": "reactjs/type-conventions", "ruleName": "type-conventions", "group": "reactjs", "file": "reactjs/type-conventions.js", "exportName": "typeConventionsRule", "version": "2.1.0", "files": ["**/*.tsx", "**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce I<Name>Props alias, destructured props, and no domain types in .tsx" },
     { "id": "nextjs/page-file-isolation", "ruleName": "page-file-isolation", "group": "nextjs", "file": "nextjs/page-file-isolation.js", "exportName": "pageFileIsolationRule", "version": "1.0.0", "files": ["**/page.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Restrict extra named exports in Next.js page files" },
-    { "id": "nextjs/declaration-order", "ruleName": "declaration-order", "group": "nextjs", "file": "nextjs/declaration-order.js", "exportName": "declarationOrderRule", "version": "1.0.0", "files": ["src/app/**/hooks/use*.ts", "src/**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce declaration order and blank lines in Next.js components and page hooks" },
-    { "id": "nextjs/type-conventions", "ruleName": "type-conventions", "group": "nextjs", "file": "nextjs/type-conventions.js", "exportName": "typeConventionsRule", "version": "2.0.0", "files": ["**/*.tsx", "**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce I<Name>Props alias, destructured props, and no domain types in .tsx" },
-    { "id": "nextjs/no-raw-fetch-in-ui", "ruleName": "no-raw-fetch-in-ui", "group": "nextjs", "file": "nextjs/no-raw-fetch-in-ui.js", "exportName": "noRawFetchInUiRule", "version": "1.0.0", "files": ["**/*.tsx"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw fetch/axios inside UI .tsx components" },
     { "id": "nextjs/no-server-import-in-client", "ruleName": "no-server-import-in-client", "group": "nextjs", "file": "nextjs/no-server-import-in-client.js", "exportName": "noServerImportInClientRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow server-only imports in use client files" },
     { "id": "nextjs/app-colocation", "ruleName": "app-colocation", "group": "nextjs", "file": "nextjs/app-colocation.js", "exportName": "appColocationRule", "version": "1.0.0", "files": ["src/app/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce Next App Router colocation, subfolder barrel index.ts, and no deep imports" },
     { "id": "nextjs/app-parts", "ruleName": "app-parts", "group": "nextjs", "file": "nextjs/app-parts.js", "exportName": "appPartsRule", "version": "1.0.0", "files": ["src/app/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow columns/ folder, enforce re-export-only index.ts and value-only constants/" },
     { "id": "nextjs/barrel-imports", "ruleName": "barrel-imports", "group": "nextjs", "file": "nextjs/barrel-imports.js", "exportName": "barrelImportsRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce shared folder alias barrel imports and server-only @utils/server boundaries" },
-    { "id": "nextjs/jsx-spacing", "ruleName": "jsx-spacing", "group": "nextjs", "file": "nextjs/jsx-spacing.js", "exportName": "jsxSpacingRule", "version": "1.0.0", "files": ["src/**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require blank line between adjacent multiline JSX blocks with autofix" },
-    { "id": "nextjs/no-manual-memo", "ruleName": "no-manual-memo", "group": "nextjs", "file": "nextjs/no-manual-memo.js", "exportName": "noManualMemoRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow manual useMemo/useCallback in React Compiler projects" },
     { "id": "nextjs/no-wrapper-page", "ruleName": "no-wrapper-page", "group": "nextjs", "file": "nextjs/no-wrapper-page.js", "exportName": "noWrapperPageRule", "version": "1.0.0", "files": ["src/app/**/page.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow client page.tsx files that only wrap ./components" },
     { "id": "nextjs/types-per-entity", "ruleName": "types-per-entity", "group": "nextjs", "file": "nextjs/types-per-entity.js", "exportName": "typesPerEntityRule", "version": "1.0.0", "files": ["src/app/**/types/*.type.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require <entity>.type.ts files to export only matching entity types" },
@@ -44,6 +49,8 @@
     { "id": "nestjs/dto-layout", "ruleName": "dto-layout", "group": "nestjs", "file": "nestjs/dto-layout.js", "exportName": "dtoLayoutRule", "version": "1.0.0", "files": ["**/dtos/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require DTOs in requests/ or responses/ and optional constructor on response DTOs" },
     { "id": "tests/no-trivial-assertions", "ruleName": "no-trivial-assertions", "group": "tests", "file": "tests/no-trivial-assertions.js", "exportName": "noTrivialAssertionsRule", "version": "1.0.0", "files": ["**/*.{test,spec}.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow trivial test assertions like toBeDefined/toBeTruthy" },
     { "id": "tests/tests-folder-layout", "ruleName": "tests-folder-layout", "group": "tests", "file": "tests/tests-folder-layout.js", "exportName": "testsFolderLayoutRule", "version": "1.0.0", "files": ["**/_tests/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Restrict _tests/ directories to configured logic folders" },
+    { "id": "tests/user-story-structure", "ruleName": "user-story-structure", "group": "tests", "file": "tests/user-story-structure.js", "exportName": "userStoryStructureRule", "version": "1.0.0", "files": ["**/*.{test,spec}.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce User Story / Given-When-Then naming in describe blocks and required scenario groups" },
+    { "id": "design-system/no-raw-ui-primitives", "ruleName": "no-raw-ui-primitives", "group": "design-system", "file": "design-system/no-raw-ui-primitives.js", "exportName": "noRawUiPrimitivesRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow importing configured raw UI library primitives directly; use project wrappers instead" },
     { "id": "design-system/strict-design-tokens", "ruleName": "strict-design-tokens", "group": "design-system", "file": "design-system/strict-design-tokens.js", "exportName": "strictDesignTokensRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw hex color literals" },
     { "id": "i18n/strict-i18n", "ruleName": "strict-i18n", "group": "i18n", "file": "i18n/strict-i18n.js", "exportName": "strictI18nRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow hardcoded user-facing JSX text" }
   ]
```

### 20. `[MODIFY]` `src/core/linter/sync.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Cập nhật `LinterGroup` và `detectProjectStacks` theo 11 nhóm ngữ nghĩa mới.
- **Target Symbols / AST Seams**: `LinterGroup`, `detectProjectStacks`, `inspectLinterSync`.
- **Invariants**: Không bao giờ ghi đè/prune `eslint-rules/custom/`; chỉ bật `jest` khi dự án dùng Jest.
- **Depends On**: `test/core/linter/sync.test.ts`, `assets/devenv/linter/manifest.json`.

> **Action**: Bỏ `'global'`, tách `reactjs`/`nextjs`, `tests`/`jest`, thêm `typescript`, `clean-code`, `imports`, `architecture`, `design-system`.

```diff
--- a/src/core/linter/sync.ts
+++ b/src/core/linter/sync.ts
@@ -4,7 +4,18 @@
 import { readInstalledLockfile, recordInstalledAssetsBatch, removeInstalledAsset } from '@/core/assets/lockfile.js';
 import { resolvePackageRoot } from '@/core/runtime/package-root.js';
 
-export type LinterGroup = 'global' | 'nextjs' | 'nestjs' | 'tests' | 'design-system' | 'i18n';
+export type LinterGroup =
+    | 'architecture'
+    | 'typescript'
+    | 'clean-code'
+    | 'imports'
+    | 'reactjs'
+    | 'nextjs'
+    | 'nestjs'
+    | 'tests'
+    | 'jest'
+    | 'design-system'
+    | 'i18n';
 export type LinterSeverity = 'warn' | 'error';
@@ -196,7 +207,7 @@
 }
 
 export async function detectProjectStacks(projectDir: string): Promise<DetectedStackInfo> {
-    const stacks: LinterGroup[] = ['global'];
+    const stacks: LinterGroup[] = ['architecture', 'clean-code', 'imports'];
     let deps: Record<string, string> = {};
 
     try {
@@ -204,16 +215,24 @@
         const pkg = JSON.parse(pkgRaw) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
         deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
     } catch {
-        // Fallback to global stack when package.json is absent
+        // Fallback to base semantic groups when package.json is absent
     }
 
-    if ('next' in deps || 'react' in deps) stacks.push('nextjs');
+    if ('typescript' in deps) stacks.push('typescript');
+
+    if ('react' in deps || 'next' in deps) stacks.push('reactjs');
+
+    if ('next' in deps) stacks.push('nextjs');
 
     if ('@nestjs/core' in deps || '@nestjs/common' in deps) stacks.push('nestjs');
 
     if ('vitest' in deps || 'jest' in deps || '@jest/globals' in deps || 'mocha' in deps || '@playwright/test' in deps) {
         stacks.push('tests');
     }
+
+    if ('jest' in deps || '@jest/globals' in deps) stacks.push('jest');
+
+    if ('antd' in deps || 'tailwindcss' in deps) stacks.push('design-system');
@@ -330,7 +349,7 @@
         if (isCustomRuleIdOrPath(installedId)) continue;
 
         if (!activeIds.has(installedId)) {
-            const group = (installedId.split('/')[0] ?? 'global') as LinterGroup;
+            const group = (installedId.split('/')[0] ?? 'clean-code') as LinterGroup;
             items.push({
```

### 21. `[MODIFY]` `src/commands/setup/command.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Cập nhật mô tả flag `--linter [stacks]` trên CLI help text.
- **Target Symbols / AST Seams**: `createSetupCommand`.
- **Invariants**: Không thay đổi contract tham số dòng lệnh.
- **Depends On**: `test/commands/setup/linter.test.ts`, `src/core/linter/sync.ts`.

> **Action**: Liệt kê đúng danh sách stack mới trong help text.

```diff
--- a/src/commands/setup/command.ts
+++ b/src/commands/setup/command.ts
@@ -74,7 +74,7 @@
         .option('--rules [ids]', 'Sync standalone rules by ID or all')
         .option(
             '--linter [stacks]',
-            'Sync standalone ESLint v9 rules by stack group (auto or global,nextjs,nestjs,tests,design-system,i18n)',
+            'Sync standalone ESLint v9 rules by stack group (auto or architecture,typescript,clean-code,imports,reactjs,nextjs,nestjs,tests,jest,design-system,i18n)',
         )
```

### 22. `[MODIFY]` `test/core/linter/rules/global-new-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Cập nhật import path trong test cũ trỏ sang `clean-code/` và `typescript/` *(và tương tự trong `architectural-boundaries.test.ts`, `async-safety.test.ts`, `consolidated-rules.test.ts`, `grouped-rules.test.ts`, `interface-member-ordering.test.ts`)*.
- **Target Symbols / AST Seams**: Import statements.
- **Invariants**: Giữ nguyên toàn bộ assertions hành vi của các rule hiện có.
- **Depends On**: `assets/devenv/linter/manifest.json`.

> **Action**: Repoint import từ `rules/global/` sang `rules/clean-code/`, `rules/typescript/`, `rules/architecture/`.

```diff
--- a/test/core/linter/rules/global-new-rules.test.ts
+++ b/test/core/linter/rules/global-new-rules.test.ts
@@ -2,15 +2,15 @@
 import { RuleTester } from 'eslint';
 import { describe, it } from 'vitest';
 
-import { asyncSafetyRule } from '../../../../assets/devenv/linter/rules/global/async-safety.js';
-import { interfaceMemberOrderingRule } from '../../../../assets/devenv/linter/rules/global/interface-member-ordering.js';
-import { noAwaitInConditionRule } from '../../../../assets/devenv/linter/rules/global/no-await-in-condition.js';
-import { noInlineObjectTypeRule } from '../../../../assets/devenv/linter/rules/global/no-inline-object-type.js';
-import { noPlainCommentsRule } from '../../../../assets/devenv/linter/rules/global/no-plain-comments.js';
-import { noTypeAliasRule } from '../../../../assets/devenv/linter/rules/global/no-type-alias.js';
-import { noTypeAssertionRule } from '../../../../assets/devenv/linter/rules/global/no-type-assertion.js';
-import { objectKeyOrderRule } from '../../../../assets/devenv/linter/rules/global/object-key-order.js';
-import { statementSpacingRule } from '../../../../assets/devenv/linter/rules/global/statement-spacing.js';
+import { asyncSafetyRule } from '../../../../assets/devenv/linter/rules/clean-code/async-safety.js';
+import { noAwaitInConditionRule } from '../../../../assets/devenv/linter/rules/clean-code/no-await-in-condition.js';
+import { noPlainCommentsRule } from '../../../../assets/devenv/linter/rules/clean-code/no-plain-comments.js';
+import { objectKeyOrderRule } from '../../../../assets/devenv/linter/rules/clean-code/object-key-order.js';
+import { statementSpacingRule } from '../../../../assets/devenv/linter/rules/clean-code/statement-spacing.js';
+import { interfaceMemberOrderingRule } from '../../../../assets/devenv/linter/rules/typescript/interface-member-ordering.js';
+import { noInlineObjectTypeRule } from '../../../../assets/devenv/linter/rules/typescript/no-inline-object-type.js';
+import { noTypeAliasRule } from '../../../../assets/devenv/linter/rules/typescript/no-type-alias.js';
+import { noTypeAssertionRule } from '../../../../assets/devenv/linter/rules/typescript/no-type-assertion.js';
```

### 23. `[MODIFY]` `assets/devenv/linter/README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Cập nhật tài liệu tham chiếu ESLint rules sang 8 presets và 9 nhóm rule (40 rules).
- **Target Symbols / AST Seams**: Overview, Group sections, Presets table.
- **Invariants**: Mọi rule ID và preset ID khớp tuyệt đối với `manifest.json`.
- **Depends On**: `assets/devenv/linter/manifest.json`.

> **Action**: Cập nhật số lượng, tên nhóm mới và thêm mô tả 2 rule mới (`user-story-structure`, `no-raw-ui-primitives`).

```diff
--- a/assets/devenv/linter/README.md
+++ b/assets/devenv/linter/README.md
@@ -1,6 +1,6 @@
 # Only-One ESLint Rules Reference
 
-Danh sách chuẩn **38 standalone ESLint v9 rules** phân theo **6 nhóm thư mục** (`global/`, `nextjs/`, `nestjs/`, `tests/`, `design-system/`, `i18n/`).
+Danh sách chuẩn **40 standalone ESLint v9 rules** phân theo **9 nhóm thư mục** (`architecture/`, `typescript/`, `clean-code/`, `reactjs/`, `nextjs/`, `nestjs/`, `tests/`, `design-system/`, `i18n/`) và **8 presets** (`typescript`, `clean-code`, `imports`, `reactjs`, `nextjs`, `nestjs`, `jest`, `design-system`).
```

### 24. `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Đồng bộ skill setup với 8 presets, tách ReactJS/NextJS, Jest vs Vitest, Design System.
- **Target Symbols / AST Seams**: Step 1 Profiling & Step 3 Verification.
- **Invariants**: Giữ nguyên Proposal-First Approval Gate và bất biến bảo vệ `eslint-rules/custom/`.
- **Depends On**: `assets/devenv/linter/manifest.json`.

> **Action**: Bổ sung hướng dẫn lọc preset `reactjs` vs `nextjs`, `jest` chỉ cho repo Jest, `design-system` cho Antd/TailwindCSS.

```diff
--- a/assets/agents/skills/only-one-eslint-setup/SKILL.md
+++ b/assets/agents/skills/only-one-eslint-setup/SKILL.md
@@ -26,7 +26,7 @@
 3. **Filter to Essential Rules for Target `src/`**:
    - Inspect top-level `src/` structure (distinguish greenfield vs brownfield repos).
-   - Enable opt-in groups (`no-manual-memo`, `strict-design-tokens`, `strict-i18n`) ONLY when corresponding packages exist (`eslint-plugin-react-compiler`, `next-intl`/`i18next`, design tokens).
+   - Match exact semantic presets: `typescript`, `clean-code`, `imports`, `reactjs` (pure React SPA), `nextjs` (extends `reactjs`), `nestjs`, `jest` (ONLY for Jest repos, never Vitest), and `design-system` (`antd` / `tailwindcss`). Enable opt-in rules (`no-manual-memo`, `strict-design-tokens`, `no-raw-ui-primitives`, `strict-i18n`) ONLY when corresponding packages/wrappers exist.
```

### 25. `[MODIFY]` `assets/agents/skills/only-one-eslint-rule/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Đồng bộ Config-First Decision Gate với 8 presets (`sonarjs`, `jest`, `tailwindcss`) và 9 nhóm rule mới.
- **Target Symbols / AST Seams**: Step 1 Inventory, Step 2 Config-First Gate, Step 3 Classification.
- **Invariants**: Giữ nguyên Config-First Decision Gate và strict `'error'` severity.
- **Depends On**: `assets/devenv/linter/manifest.json`.

> **Action**: Cập nhật danh sách `presets/` và `rules/` bỏ `global/`.

```diff
--- a/assets/agents/skills/only-one-eslint-rule/SKILL.md
+++ b/assets/agents/skills/only-one-eslint-rule/SKILL.md
@@ -22,12 +22,12 @@
    - **CLI Source Repo (`only-one-cli`)**: `assets/devenv/linter/manifest.json` exists.
    - **Target Project Repo**: `eslint-rules/` or `eslint.config.*` exists.
 2. Read BOTH active catalogs:
-   - **Config Presets**: `assets/devenv/linter/presets/{global,nestjs,nextjs}.js` (in CLI repo) or `eslint-rules/presets/` (in target project).
+   - **Config Presets**: `assets/devenv/linter/presets/{typescript,clean-code,imports,reactjs,nextjs,nestjs,jest,design-system}.js` (in CLI repo) or `eslint-rules/presets/` (in target project).
    - **Custom AST Rules**: `assets/devenv/linter/manifest.json` (in CLI repo) or `eslint-rules/only-one.config.mjs` + `eslint-rules/custom/index.mjs` (in target project).
 
 ### Step 2 — Config-First Decision Gate & SSOT Conflict Analysis
 1. **Config-First Gate (Mandatory First Check)**:
-   - Check if the requirement can be solved cleanly via an existing **Rule Config** (`no-restricted-imports`, `no-restricted-syntax`, `@typescript-eslint/*`, `max-lines`, `max-depth`, `simple-import-sort/*`, `perfectionist/*`, `react/*`).
+   - Check if the requirement can be solved cleanly via an existing **Rule Config** (`no-restricted-imports`, `no-restricted-syntax`, `@typescript-eslint/*`, `sonarjs/*`, `jest/*`, `tailwindcss/*`, `max-lines`, `max-depth`, `max-params`, `class-methods-use-this`, `simple-import-sort/*`, `perfectionist/*`, `react/*`, `react-hooks/*`).
@@ -36,10 +36,10 @@
 ### Step 3 — Target Classification (`presets/` vs `rules/` vs `custom/`)
 - **When `Rule Config`**:
-  - Reusable across repos → `assets/devenv/linter/presets/<stack>.js` (`global.js`, `nestjs.js`, or `nextjs.js`).
+  - Reusable across repos → `assets/devenv/linter/presets/<stack>.js` (`typescript`, `clean-code`, `imports`, `reactjs`, `nextjs`, `nestjs`, `jest`, `design-system`).
   - Project-specific business config → `eslint-rules/custom/index.mjs`.
 - **When `Custom AST Rule`**:
-  - Reusable across repos → `assets/devenv/linter/rules/<group>/<slug>.js` (`global`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`).
+  - Reusable across repos → `assets/devenv/linter/rules/<group>/<slug>.js` (`architecture`, `typescript`, `clean-code`, `reactjs`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`).
   - Project-specific business AST rule → `eslint-rules/custom/<slug>.js` + register in `eslint-rules/custom/index.mjs`.
```

### 26. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Bump version cho 2 skill đã cập nhật để vượt `version-gate.test.ts`.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Semver hợp lệ tăng dần.
- **Depends On**: `assets/agents/skills/only-one-eslint-setup/SKILL.md`, `assets/agents/skills/only-one-eslint-rule/SKILL.md`.

> **Action**: Nâng `only-one-eslint-setup` lên `0.0.4` và `only-one-eslint-rule` lên `0.0.3`.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -413,7 +413,7 @@
     },
     {
         name: 'only-one-eslint-setup',
-        version: '0.0.3',
+        version: '0.0.4',
         description:
             'Agent-First ESLint v9 setup skill profiling stack, package.json, and src/ structure to sync minimal presets/ + rules/ + protected custom/ with import-only eslint.config.mjs.',
         sourceType: 'local',
@@ -421,7 +421,7 @@
     },
     {
         name: 'only-one-eslint-rule',
-        version: '0.0.2',
+        version: '0.0.3',
         description:
             'Author or upgrade ESLint v9 rules with Config-First Decision Gate (config preset vs standalone ESM custom rule), SSOT conflict check, and Before/After approval gate.',
         sourceType: 'local',
```
