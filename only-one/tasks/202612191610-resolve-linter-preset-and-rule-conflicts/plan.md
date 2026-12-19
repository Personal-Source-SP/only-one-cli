---
status: done
slug: resolve-linter-preset-and-rule-conflicts
created_at: 2026-12-19T09:13:00.000Z
started_at: 2026-12-19
completed_at: 2026-12-19
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Resolve Linter Preset and Custom Rule Duplicates and Conflicts

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/resolve-linter-preset-and-rule-conflicts` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── assets/devenv/linter/
│   ├── index.js                                             [MODIFY] Bỏ max-params-interface, thêm no-default-export-in-components
│   ├── manifest.json                                        [MODIFY] 40 rules (xóa 1, thêm 1, optIn cho no-manual-memo)
│   ├── presets/
│   │   ├── nextjs.js                                        [MODIFY] 1A + 2B: bỏ simple-import-sort/exports & no-restricted-syntax
│   │   ├── nestjs.js                                        [MODIFY] 3B: tách no-restricted-imports vào scopedConfigs BE .ts
│   │   └── design-system.js                                 [MODIFY] 3B: tách no-restricted-imports vào scopedConfigs UI .tsx/.jsx
│   └── rules/
│       ├── README.md                                        [MODIFY] Cập nhật bỏ max-params-interface, thêm no-default-export-in-components
│       ├── clean-code/
│       │   ├── max-params-interface.js                      [DELETE] Trùng 100% với max-params built-in trong presets/clean-code.js
│       │   └── async-safety.js                              [MODIFY] Bỏ check return await (SSOT thuộc @typescript-eslint/return-await)
│       └── nextjs/
│           └── no-default-export-in-components.js           [NEW] 2B: Custom rule thay thế no-restricted-syntax trong src/components/
├── src/core/linter/sync.ts                                  [MODIFY] Bỏ patch tạm noDirectReturnAwait: false
└── test/core/linter/
    ├── rules/
    │   ├── no-default-export-in-components.test.ts          [NEW] Unit test cho rule 2B mới
    │   └── global-new-rules.test.ts                         [MODIFY] Bỏ test directReturnAwait cũ của async-safety
    ├── presets-and-ssot.test.ts                             [MODIFY] Thêm assertions chống ghi đè no-restricted-* & exports
    ├── consolidated-rules.test.ts                           [MODIFY] Xóa test max-params-interface, xác nhận 40 rules
    ├── grouped-rules.test.ts                                [MODIFY] Cập nhật test async-safety chỉ check *Async
    └── sync.test.ts                                         [MODIFY] Bỏ assert noDirectReturnAwait: false
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Standalone ESM Rule | `assets/devenv/linter/rules/tests/no-trivial-assertions.js:1` | Export named `export const <camel>Rule` và `export default` |
| Preset `scopedConfigs` | `assets/devenv/linter/presets/clean-code.js:49` | Dùng `scopedConfigs: [{ files: [...], rules: {...} }]` |
| SSOT Test Check | `test/core/linter/consolidated-rules.test.ts:90` | Mọi `ruleName` trong `manifest.json` phải có mặt trong `rules/README.md` |

## Section 2. Story Board (User Journey & Feature Scenarios)

```mermaid
flowchart LR
    subgraph Dup ["Duplicates (Phương án A)"]
        MP["max-params-interface.js"] -->|"DELETE"| P1["presets/clean-code: max-params"]
        AS["async-safety.js"] -->|"Drop return await"| P2["presets/nestjs: @ts/return-await"]
        EX["nextjs: simple-import-sort/exports"] -->|"DELETE"| P3["presets/imports: exports"]
    end

    subgraph Conf ["Conflicts (1A, 2B, 3B, 4B)"]
        N["nextjs: no-restricted-syntax"] -->|"2B: Move"| R["rules/nextjs/no-default-export-in-components.js"]
        NS["nestjs + design-system: no-restricted-imports"] -->|"3B: Scope files"| S["scopedConfigs (.ts BE vs .tsx/.jsx UI)"]
        MM["reactjs/no-manual-memo"] -->|"4B: optIn"| M["manifest.json (optIn: true)"]
    end
```

### Story 1: Loại bỏ trùng lặp & tách conflict `no-restricted-*` [DELETE|MODIFY|NEW]
- **User Story**: As a developer, I want zero duplicated rules and zero silent Flat Config overwrites across presets and custom rules so that every configured guard stays active in every file.
- **Before**: `max-params-interface` trùng `max-params`; `async-safety` trùng `@typescript-eslint/return-await`; `nextjs` đè mất lodash guard trong `src/components/`; `nestjs` và `design-system` cùng key `no-restricted-imports` ở top-level.
- **After**: 1 SSOT cho mỗi rule; `no-default-export-in-components` chạy độc lập; `no-restricted-imports` tách `files` không giao thoa.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: `presets-and-ssot.test.ts` pass toàn bộ kiểm tra chống ghi đè `no-restricted-syntax`, `no-restricted-imports`, `simple-import-sort/exports`.
  - *Scenario 2 (Failure/Boundary)*: `no-default-export-in-components` chặn `export default` trong `src/components/` nhưng cho phép ở `src/app/page.tsx`.
    - *Serving Files*:
      - `[NEW]` `test/core/linter/rules/no-default-export-in-components.test.ts`
      - `[MODIFY]` `test/core/linter/presets-and-ssot.test.ts`
      - `[NEW]` `assets/devenv/linter/rules/nextjs/no-default-export-in-components.js`
      - `[DELETE]` `assets/devenv/linter/rules/clean-code/max-params-interface.js`
      - `[MODIFY]` `assets/devenv/linter/rules/clean-code/async-safety.js`
      - `[MODIFY]` `assets/devenv/linter/presets/nextjs.js`
      - `[MODIFY]` `assets/devenv/linter/presets/nestjs.js`
      - `[MODIFY]` `assets/devenv/linter/presets/design-system.js`

```mermaid
flowchart LR
    A["src/components/Button.tsx"] -->|"export default"| E["no-default-export-in-components (ERROR)"]
    A -->|"function debounce()"| L["clean-code lodash guard (Vẫn còn nguyên hiệu lực)"]
```

### Story 2: Đồng bộ `manifest.json`, `index.js`, `sync.ts`, tài liệu & tests [MODIFY]
- **User Story**: As a maintainer, I want manifest, sync engine, docs, and unit tests aligned with the resolved SSOT rules so that `only-one setup --linter` and CI stay green.
- **Before**: `sync.ts` vẫn chèn workaround `noDirectReturnAwait: false`; `manifest.json` chưa đánh dấu `optIn: true` cho `no-manual-memo`.
- **After**: `sync.ts` gọn sạch không workaround; `manifest.json` phản ánh đúng 40 rules (bỏ `max-params-interface`, thêm `no-default-export-in-components`, gắn `optIn: true` cho `no-manual-memo`).
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Toàn bộ test linter và `consolidated-rules.test.ts` pass 100%.
    - *Serving Files*:
      - `[MODIFY]` `test/core/linter/consolidated-rules.test.ts`
      - `[MODIFY]` `test/core/linter/grouped-rules.test.ts`
      - `[MODIFY]` `test/core/linter/rules/global-new-rules.test.ts`
      - `[MODIFY]` `test/core/linter/sync.test.ts`
      - `[MODIFY]` `assets/devenv/linter/index.js`
      - `[MODIFY]` `assets/devenv/linter/manifest.json`
      - `[MODIFY]` `assets/devenv/linter/rules/README.md`
      - `[MODIFY]` `src/core/linter/sync.ts`

```mermaid
flowchart LR
    M["manifest.json (40 rules, optIn)"] --> S["sync.ts (clean, no workaround)"]
    M --> R["rules/README.md"]
    S --> T["vitest test/core/linter/"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `2B` | Story 1 | `disallows default export in src/components and allows in src/app` | `export default function Btn() {}` trong `src/components/Btn.tsx` vs `src/app/page.tsx` | Báo `noDefaultExportInComponents` ở `src/components/`; pass ở `src/app/` | Unit | `[x]` |
| `TC-02` | `1A, 2B, 3B` | Story 1 | `prevents silent Flat Config overwrites across presets` | Kiểm tra `presets.nextjs`, `presets.nestjs`, `presets.design-system` | `nextjs` không có `simple-import-sort/exports` & `no-restricted-syntax`; `nestjs` & `design-system` không có top-level `no-restricted-imports` | Unit | `[x]` |
| `TC-03` | `A` | Story 2 | `removes max-params-interface and keeps 40 valid rules` | Đọc `manifest.json` & `customRulesPlugin.rules` | Không còn `clean-code/max-params-interface`; có `nextjs/no-default-export-in-components`; `reactjs/no-manual-memo` có `optIn: true` | Unit | `[x]` |
| `TC-04` | `A` | Story 2 | `async-safety checks only missing await on *Async calls` | `return await load()` vs `loadAsync()` | Pass `return await load()`; fail `loadAsync()` với `missingAwait` | Unit | `[x]` |
| `TC-05` | `A` | Story 2 | `sync.ts emits async-safety without noDirectReturnAwait workaround` | `applyLinterSync` với stack `nestjs` | `only-one.config.mjs` chứa `'only-one/async-safety': 'error'` | Unit | `[x]` |

> **Evidence**: [evidence.md](file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612191610-resolve-linter-preset-and-rule-conflicts/evidence.md)

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Chạy toàn bộ test suite linter và kiểm tra build
- **Lệnh chạy thử**: `npx vitest run test/core/linter/ test/commands/setup/linter.test.ts`
- **Kết quả kỳ vọng**: Exit code `0`, 100% tests PASS.

### Automated Test Execution Commands
- `npx vitest run test/core/linter/ test/commands/setup/linter.test.ts`
- `npm run lint && npm run build`

## Section 4. File Changes

### 1. `[NEW]` `test/core/linter/rules/no-default-export-in-components.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Kiểm thử custom rule 2B cấm `export default` trong `src/components/`.
- **Target Symbols / AST Seams**: `describe('nextjs/no-default-export-in-components')`.
- **Invariants**: Không ảnh hưởng `src/app/` hoặc file ngoài `src/components/`.
- **Depends On**: None.

> **Action**: Thêm bộ test `RuleTester` cho `nextjs/no-default-export-in-components`.

**Test Matrix**
- [ ] Happy Path: Cho phép named export trong `src/components/` và default export trong `src/app/page.tsx`.
- [ ] Boundary / Edge Cases: Bỏ qua file test hoặc ngoài `src/components/`.
- [ ] Failure / Error Handling: Báo `noDefaultExportInComponents` khi `export default` nằm trong `src/components/`.

```diff
--- /dev/null
+++ b/test/core/linter/rules/no-default-export-in-components.test.ts
@@ -0,0 +1,33 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, it } from 'vitest';
+
+import { noDefaultExportInComponentsRule } from '../../../../assets/devenv/linter/rules/nextjs/no-default-export-in-components.js';
+
+const tsRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+    },
+});
+
+describe('nextjs/no-default-export-in-components', () => {
+    it('forbids default exports inside src/components only', () => {
+        tsRuleTester.run('no-default-export-in-components', noDefaultExportInComponentsRule, {
+            valid: [
+                { code: 'export const Button = () => null;', filename: 'src/components/Button.tsx' },
+                { code: 'export default function Page() { return null; }', filename: 'src/app/users/page.tsx' },
+            ],
+            invalid: [
+                {
+                    code: 'export default function Button() { return null; }',
+                    filename: 'src/components/Button.tsx',
+                    errors: [{ messageId: 'noDefaultExportInComponents' }],
+                },
+            ],
+        });
+    });
+});
```

### 2. `[MODIFY]` `test/core/linter/presets-and-ssot.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Thêm assertions chống tái phát ghi đè `no-restricted-syntax`, `no-restricted-imports`, và `simple-import-sort/exports`.
- **Target Symbols / AST Seams**: `describe('Linter Stack Presets & SSOT Rules')`.
- **Invariants**: `nestjs` và `design-system` chỉ khai báo `no-restricted-imports` trong `scopedConfigs`.
- **Depends On**: None.

> **Action**: Bổ sung test case kiểm chứng 1A, 2B, 3B.

**Test Matrix**
- [ ] Happy Path: `nextjs` không lặp `simple-import-sort/exports` và không dùng `no-restricted-syntax`.
- [ ] Boundary / Edge Cases: `nestjs` và `design-system` tách riêng `files` cho `no-restricted-imports`.
- [ ] Failure / Error Handling: Fail ngay nếu preset nào tái tạo key ghi đè ở top-level.

```diff
--- a/test/core/linter/presets-and-ssot.test.ts
+++ b/test/core/linter/presets-and-ssot.test.ts
@@ -54,6 +54,18 @@
 
         expect(manifest.presets.map((p) => p.group).sort()).toEqual(expected);
     });
+
+    it('prevents silent Flat Config overwrites for restricted rules and exports sort', () => {
+        expect(presets.nextjs.rules).not.toHaveProperty('simple-import-sort/exports');
+        expect(presets.nextjs.rules).not.toHaveProperty('no-restricted-syntax');
+        expect(presets.nextjs.scopedConfigs.some((c) => 'no-restricted-syntax' in c.rules)).toBe(true);
+
+        expect(presets.nestjs.rules).not.toHaveProperty('no-restricted-imports');
+        expect(presets['design-system'].rules).not.toHaveProperty('no-restricted-imports');
+        expect(presets.nestjs.scopedConfigs.some((c) => 'no-restricted-imports' in c.rules)).toBe(true);
+        expect(presets['design-system'].scopedConfigs.some((c) => 'no-restricted-imports' in c.rules)).toBe(true);
+    });
```

### 3. `[MODIFY]` `test/core/linter/consolidated-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Gỡ import/test `max-params-interface` đã xóa và kiểm chứng `optIn: true` cho `no-manual-memo`.
- **Target Symbols / AST Seams**: `removedIds`, `describe('Consolidated ESLint Rules & Manifest')`.
- **Invariants**: Vẫn giữ đúng 40 standalone rules (xóa 1, thêm 1).
- **Depends On**: None.

> **Action**: Bỏ test `max-params-interface`, thêm vào `removedIds`, và check `optIn: true` cho `reactjs/no-manual-memo`.

**Test Matrix**
- [ ] Happy Path: `manifest.rules` có đúng 40 rules và chứa `nextjs/no-default-export-in-components`.
- [ ] Boundary / Edge Cases: `reactjs/no-manual-memo` có `optIn === true`.
- [ ] Failure / Error Handling: `clean-code/max-params-interface` không còn tồn tại.

```diff
--- a/test/core/linter/consolidated-rules.test.ts
+++ b/test/core/linter/consolidated-rules.test.ts
@@ -10,7 +10,6 @@
 import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
 import { architecturalBoundariesRule } from '../../../assets/devenv/linter/rules/architecture/architectural-boundaries.js';
 import { directoryConventionsRule } from '../../../assets/devenv/linter/rules/architecture/directory-conventions.js';
-import { maxParamsInterfaceRule } from '../../../assets/devenv/linter/rules/clean-code/max-params-interface.js';
 import { classMemberOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/class-member-ordering.js';
 import { controllerResponseRule } from '../../../assets/devenv/linter/rules/nestjs/controller-response.js';
 import { controllerStructureRule } from '../../../assets/devenv/linter/rules/nestjs/controller-structure.js';
@@ -46,6 +45,7 @@
 
         const ids = new Set(manifest.rules.map((r) => r.id));
         const removedIds = [
+            'clean-code/max-params-interface',
             'global/no-direct-return-await',
             'global/no-blank-line-after-declaration',
             'global/constants-structure',
@@ -68,6 +68,9 @@
         for (const removed of removedIds) {
             expect(ids.has(removed)).toBe(false);
         }
+
+        const manualMemo = manifest.rules.find((r) => r.id === 'reactjs/no-manual-memo') as { optIn?: boolean } | undefined;
+        expect(manualMemo?.optIn).toBe(true);
 
         for (const rule of manifest.rules) {
             expect(rule.defaultSeverity).toBe('error');
@@ -128,23 +131,6 @@
         });
     });
 
-    it('validates global/max-params-interface', () => {
-        tsRuleTester.run('max-params-interface', maxParamsInterfaceRule, {
-            valid: [
-                { code: 'function create(a: string, b: number, c: boolean) {}', filename: 'src/user.ts' },
-                { code: 'function many(a: number, b: number, c: number, d: number) {}', filename: 'src/user.spec.ts' },
-                { code: 'class Svc { constructor(a: number, b: number, c: number, d: number) {} }', filename: 'src/user.service.ts' },
-            ],
-            invalid: [
-                {
-                    code: 'function create(a: number, b: number, c: number, d: number) {}',
-                    filename: 'src/user.ts',
-                    errors: [{ messageId: 'tooManyParams' }],
-                },
-            ],
-        });
-    });
-
     it('validates merged global/directory-conventions', () => {
```

### 4. `[MODIFY]` `test/core/linter/grouped-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Cập nhật test `async-safety` sau khi bỏ check `return await` trùng với `@typescript-eslint/return-await`.
- **Target Symbols / AST Seams**: `it('validates merged global/async-safety')`.
- **Invariants**: Vẫn kiểm tra `*Async` thiếu `await`.
- **Depends On**: None.

> **Action**: Bỏ test case `directReturnAwait` và `noDirectReturnAwait`.

**Test Matrix**
- [ ] Happy Path: `await loadAsync()` và `return await load()` đều pass.
- [ ] Boundary / Edge Cases: Không báo lỗi `directReturnAwait`.
- [ ] Failure / Error Handling: `loadAsync()` không có `await` vẫn báo `missingAwait`.

```diff
--- a/test/core/linter/grouped-rules.test.ts
+++ b/test/core/linter/grouped-rules.test.ts
@@ -34,15 +34,14 @@
         });
     });
 
-    it('validates merged global/async-safety', () => {
+    it('validates clean-code/async-safety (*Async must be awaited)', () => {
         tsRuleTester.run('async-safety', asyncSafetyRule, {
             valid: [
                 { code: 'async function f() { const res = await loadAsync(); return res; }' },
-                { code: 'async function f() { return await load(); }', options: [{ noDirectReturnAwait: false }] },
+                { code: 'async function f() { return await load(); }' },
             ],
             invalid: [
                 { code: 'function f() { loadAsync(); }', errors: [{ messageId: 'missingAwait' }] },
-                { code: 'async function f() { return await load(); }', errors: [{ messageId: 'directReturnAwait' }] },
             ],
         });
     });
```

### 5. `[NEW]` `assets/devenv/linter/rules/nextjs/no-default-export-in-components.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Chuyển luật cấm `export default` trong `src/components/` từ `no-restricted-syntax` sang custom rule độc lập (2B).
- **Target Symbols / AST Seams**: `noDefaultExportInComponentsRule`.
- **Invariants**: Standalone ESM, chỉ áp cho đường dẫn chứa `/src/components/` hoặc bắt đầu bằng `src/components/`.
- **Depends On**: `test/core/linter/rules/no-default-export-in-components.test.ts`.

> **Action**: Tạo standalone ESM rule `nextjs/no-default-export-in-components`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nextjs/no-default-export-in-components.js
@@ -0,0 +1,27 @@
+export const noDefaultExportInComponentsRule = {
+    meta: {
+        type: 'problem',
+        docs: {
+            description: 'Disallow default exports inside src/components; use named exports instead',
+        },
+        schema: [],
+        messages: {
+            noDefaultExportInComponents: 'Use named exports in src/components (export const X). App routes may use default exports.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename ?? '').replace(/\\/g, '/');
+
+        if (!/(^|\/)src\/components\//.test(filename)) return {};
+
+        return {
+            ExportDefaultDeclaration(node) {
+                context.report({ node, messageId: 'noDefaultExportInComponents' });
+            },
+        };
+    },
+};
+
+export default noDefaultExportInComponentsRule;
```

### 6. `[DELETE]` `assets/devenv/linter/rules/clean-code/max-params-interface.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Xóa rule trùng 100% với `max-params: ['error', 3]` trong `presets/clean-code.js`.
- **Target Symbols / AST Seams**: `maxParamsInterfaceRule`.
- **Invariants**: Không còn file nào import `max-params-interface.js`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Xóa `assets/devenv/linter/rules/clean-code/max-params-interface.js`.

```diff
--- a/assets/devenv/linter/rules/clean-code/max-params-interface.js
+++ /dev/null
@@ -1 +0,0 @@
-// Replaced by built-in max-params: ['error', 3] in presets/clean-code.js
```

### 7. `[MODIFY]` `assets/devenv/linter/rules/clean-code/async-safety.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Gỡ kiểm tra `return await` để `@typescript-eslint/return-await` là SSOT duy nhất.
- **Target Symbols / AST Seams**: `asyncSafetyRule`.
- **Invariants**: Giữ nguyên kiểm tra mọi lời gọi `*Async(...)` phải được `await` hoặc trả về trực tiếp.
- **Depends On**: `test/core/linter/grouped-rules.test.ts`.

> **Action**: Xóa helper `isInsideTryBlock`, option `noDirectReturnAwait`, và visitor `ReturnStatement`.

```diff
--- a/assets/devenv/linter/rules/clean-code/async-safety.js
+++ b/assets/devenv/linter/rules/clean-code/async-safety.js
@@ -1,40 +1,22 @@
-const FUNCTION_BOUNDARY = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
-
-function isInsideTryBlock(node) {
-    let curr = node.parent;
-    while (curr && !FUNCTION_BOUNDARY.has(curr.type)) {
-        if (curr.type === 'BlockStatement' && curr.parent?.type === 'TryStatement' && curr.parent.block === curr) return true;
-        curr = curr.parent;
-    }
-    return false;
-}
-
 export const asyncSafetyRule = {
     meta: {
         type: 'problem',
         docs: {
-            description: 'Prevent floating unhandled promises and ensure async safety',
+            description: 'Require awaiting *Async function calls (return-await delegated to @typescript-eslint/return-await)',
             category: 'Async',
         },
         schema: [
             {
                 type: 'object',
                 properties: {
                     requireAwaitAsync: { type: 'boolean' },
-                    noDirectReturnAwait: { type: 'boolean' },
                 },
                 additionalProperties: false,
             },
         ],
         messages: {
             missingAwait: 'Async function call "{{name}}" must be awaited or handled with .catch().',
-            directReturnAwait: 'Assign awaited result to a const variable before returning instead of direct "return await".',
         },
     },
     create(context) {
         const opts = context.options?.[0] ?? {};
         const requireAwaitAsync = opts.requireAwaitAsync !== false;
-        const noDirectReturnAwait = opts.noDirectReturnAwait !== false;
 
         return {
             CallExpression(node) {
@@ -50,12 +32,6 @@
                     }
                 }
             },
-            ReturnStatement(node) {
-                if (!noDirectReturnAwait) return;
-                if (node.argument && node.argument.type === 'AwaitExpression' && !isInsideTryBlock(node)) {
-                    context.report({ node, messageId: 'directReturnAwait' });
-                }
-            },
         };
     },
 };
```

### 8. `[MODIFY]` `assets/devenv/linter/presets/nextjs.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Áp dụng 1A (giữ override `simple-import-sort/imports`, bỏ `exports` lặp) và 2B (bỏ `no-restricted-syntax`).
- **Target Symbols / AST Seams**: `nextjsPresetMeta`, `nextjsImportsRules`, `nextjsScopedConfigs`.
- **Invariants**: Không còn ghi đè lodash guard của `presets/clean-code.js`.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`, `assets/devenv/linter/rules/nextjs/no-default-export-in-components.js`.

> **Action**: Xóa `simple-import-sort/exports` lặp và xóa block `no-restricted-syntax` trong `src/components/`.

```diff
--- a/assets/devenv/linter/presets/nextjs.js
+++ b/assets/devenv/linter/presets/nextjs.js
@@ -3,7 +3,7 @@
 export const nextjsPresetMeta = {
     id: 'presets/nextjs',
     group: 'nextjs',
-    version: '1.1.0',
+    version: '1.2.0',
     extends: ['reactjs'],
     requiredPlugins: [
         'eslint-config-next',
@@ -39,22 +39,9 @@
             ],
         },
     ],
-    'simple-import-sort/exports': 'error',
 };
 
 export const nextjsScopedConfigs = [
-    {
-        files: ['src/components/**/*.{ts,tsx}'],
-        rules: {
-            'no-restricted-syntax': [
-                'error',
-                {
-                    selector: 'ExportDefaultDeclaration',
-                    message: 'Use named exports in src/components (export const X). App routes may use default exports.',
-                },
-            ],
-        },
-    },
     {
         files: ['src/app/**/*.{ts,tsx}'],
         rules: {
```

### 9. `[MODIFY]` `assets/devenv/linter/presets/nestjs.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Áp dụng 3B — chuyển `no-restricted-imports` vào `scopedConfigs` chỉ cho file BE `.ts`.
- **Target Symbols / AST Seams**: `nestjsPresetMeta`, `nestjsScopedConfigs`, `nestjsPreset`.
- **Invariants**: Không dùng top-level `no-restricted-imports` để tránh ghi đè với `design-system.js`.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Tách `nestjsCompatRules` vào `nestjsScopedConfigs`.

```diff
--- a/assets/devenv/linter/presets/nestjs.js
+++ b/assets/devenv/linter/presets/nestjs.js
@@ -1,7 +1,7 @@
 export const nestjsPresetMeta = {
     id: 'presets/nestjs',
     group: 'nestjs',
-    version: '1.1.0',
+    version: '1.2.0',
     requiredPlugins: ['@typescript-eslint/eslint-plugin', '@typescript-eslint/parser'],
     description: 'Type-checked async/promise safety and NestJS logger guard (100% error)',
 };
@@ -30,10 +30,18 @@
     ],
 };
 
+export const nestjsScopedConfigs = [
+    {
+        files: ['**/*.{service,controller,module,strategy,processor,gateway,resolver,helper}.ts'],
+        rules: nestjsCompatRules,
+    },
+];
+
 export const nestjsPreset = {
     meta: nestjsPresetMeta,
-    groups: { asyncSafety: asyncSafetyRules, nestjsCompat: nestjsCompatRules },
-    rules: { ...asyncSafetyRules, ...nestjsCompatRules },
+    groups: { asyncSafety: asyncSafetyRules },
+    rules: { ...asyncSafetyRules },
+    scopedConfigs: nestjsScopedConfigs,
 };
 
 export default nestjsPreset;
```

### 10. `[MODIFY]` `assets/devenv/linter/presets/design-system.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Áp dụng 3B — chuyển `no-restricted-imports` Antd vào `scopedConfigs` chỉ cho file UI `.tsx/.jsx`.
- **Target Symbols / AST Seams**: `designSystemPresetMeta`, `designSystemScopedConfigs`, `designSystemPreset`.
- **Invariants**: Không giao thoa `files` với `nestjs.js`.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Tách `antdRules` vào `designSystemScopedConfigs`.

```diff
--- a/assets/devenv/linter/presets/design-system.js
+++ b/assets/devenv/linter/presets/design-system.js
@@ -1,7 +1,7 @@
 export const designSystemPresetMeta = {
     id: 'presets/design-system',
     group: 'design-system',
-    version: '1.0.0',
+    version: '1.1.0',
     requiredPlugins: ['eslint-plugin-tailwindcss'],
     description: 'TailwindCSS class hygiene and Antd deep-import guards (100% error)',
 };
@@ -27,10 +27,18 @@
     ],
 };
 
+export const designSystemScopedConfigs = [
+    {
+        files: ['**/*.{tsx,jsx}'],
+        rules: antdRules,
+    },
+];
+
 export const designSystemPreset = {
     meta: designSystemPresetMeta,
-    groups: { tailwind: tailwindRules, antd: antdRules },
-    rules: { ...tailwindRules, ...antdRules },
+    groups: { tailwind: tailwindRules },
+    rules: { ...tailwindRules },
+    scopedConfigs: designSystemScopedConfigs,
 };
 
 export default designSystemPreset;
```

### 11. `[MODIFY]` `assets/devenv/linter/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Gỡ `maxParamsInterfaceRule` và đăng ký `noDefaultExportInComponentsRule`.
- **Target Symbols / AST Seams**: `customRulesPlugin`.
- **Invariants**: Tổng cộng vẫn đúng 40 custom rules.
- **Depends On**: `assets/devenv/linter/rules/clean-code/max-params-interface.js`, `assets/devenv/linter/rules/nextjs/no-default-export-in-components.js`.

> **Action**: Cập nhật import và map `rules`.

```diff
--- a/assets/devenv/linter/index.js
+++ b/assets/devenv/linter/index.js
@@ -1,7 +1,6 @@
 import { architecturalBoundariesRule } from './rules/architecture/architectural-boundaries.js';
 import { directoryConventionsRule } from './rules/architecture/directory-conventions.js';
 import { asyncSafetyRule } from './rules/clean-code/async-safety.js';
-import { maxParamsInterfaceRule } from './rules/clean-code/max-params-interface.js';
 import { noAwaitInConditionRule } from './rules/clean-code/no-await-in-condition.js';
 import { noPlainCommentsRule } from './rules/clean-code/no-plain-comments.js';
 import { objectKeyOrderRule } from './rules/clean-code/object-key-order.js';
@@ -27,6 +26,7 @@
 import { jsxSpacingRule } from './rules/reactjs/jsx-spacing.js';
 import { noManualMemoRule } from './rules/reactjs/no-manual-memo.js';
 import { noRawFetchInUiRule } from './rules/reactjs/no-raw-fetch-in-ui.js';
+import { noDefaultExportInComponentsRule } from './rules/nextjs/no-default-export-in-components.js';
 import { noServerImportInClientRule } from './rules/nextjs/no-server-import-in-client.js';
 import { noWrapperPageRule } from './rules/nextjs/no-wrapper-page.js';
 import { pageFileIsolationRule } from './rules/nextjs/page-file-isolation.js';
@@ -46,7 +46,6 @@
         'directory-conventions': directoryConventionsRule,
         'interface-member-ordering': interfaceMemberOrderingRule,
-        'max-params-interface': maxParamsInterfaceRule,
         'no-await-in-condition': noAwaitInConditionRule,
         'no-inline-object-type': noInlineObjectTypeRule,
         'no-plain-comments': noPlainCommentsRule,
@@ -70,6 +69,7 @@
         'no-manual-memo': noManualMemoRule,
         'no-raw-fetch-in-ui': noRawFetchInUiRule,
+        'no-default-export-in-components': noDefaultExportInComponentsRule,
         'no-server-import-in-client': noServerImportInClientRule,
         'no-wrapper-page': noWrapperPageRule,
```

### 12. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đồng bộ SSOT manifest với 4 quyết định (A, 2B, 3B, 4B).
- **Target Symbols / AST Seams**: `presets`, `rules`.
- **Invariants**: `reactjs/no-manual-memo` có `"optIn": true`; không còn `clean-code/max-params-interface`.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Cập nhật version presets, bỏ `max-params-interface`, thêm `no-default-export-in-components`, đánh dấu `optIn: true` cho `no-manual-memo`.

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -7,10 +7,10 @@
     { "id": "presets/clean-code", "group": "clean-code", "file": "clean-code.js", "version": "1.0.0", "requiredPlugins": ["@eslint/js", "eslint-plugin-sonarjs", "eslint-config-prettier"], "description": "Clean Code, SOLID built-in limits, sonarjs smells, and lodash guard" },
     { "id": "presets/imports", "group": "imports", "file": "imports.js", "version": "1.0.0", "requiredPlugins": ["eslint-plugin-simple-import-sort", "eslint-plugin-import"], "description": "Import organization, duplicate prevention, and circular dependency guard" },
     { "id": "presets/reactjs", "group": "reactjs", "file": "reactjs.js", "version": "1.0.0", "requiredPlugins": ["eslint-plugin-react", "eslint-plugin-react-hooks", "eslint-plugin-react-compiler", "eslint-plugin-perfectionist"], "description": "React, React Hooks, React Compiler, and JSX prop sorting rules" },
-    { "id": "presets/nextjs", "group": "nextjs", "file": "nextjs.js", "version": "1.1.0", "requiredPlugins": ["eslint-config-next", "eslint-plugin-no-relative-import-paths", "eslint-plugin-simple-import-sort"], "description": "Next.js App Router rules extending reactjs preset, alias import paths, and FE import groups" },
-    { "id": "presets/nestjs", "group": "nestjs", "file": "nestjs.js", "version": "1.1.0", "requiredPlugins": ["@typescript-eslint/eslint-plugin", "@typescript-eslint/parser"], "description": "Type-checked async/promise safety and NestJS logger guard" },
+    { "id": "presets/nextjs", "group": "nextjs", "file": "nextjs.js", "version": "1.2.0", "requiredPlugins": ["eslint-config-next", "eslint-plugin-no-relative-import-paths", "eslint-plugin-simple-import-sort"], "description": "Next.js App Router rules extending reactjs preset, alias import paths, and FE import groups" },
+    { "id": "presets/nestjs", "group": "nestjs", "file": "nestjs.js", "version": "1.2.0", "requiredPlugins": ["@typescript-eslint/eslint-plugin", "@typescript-eslint/parser"], "description": "Type-checked async/promise safety and scoped NestJS logger guard" },
     { "id": "presets/jest", "group": "jest", "file": "jest.js", "version": "1.0.0", "requiredPlugins": ["eslint-plugin-jest"], "description": "Jest best practices and assertion safety rules" },
-    { "id": "presets/design-system", "group": "design-system", "file": "design-system.js", "version": "1.0.0", "requiredPlugins": ["eslint-plugin-tailwindcss"], "description": "TailwindCSS class hygiene and Antd deep-import guards" }
+    { "id": "presets/design-system", "group": "design-system", "file": "design-system.js", "version": "1.1.0", "requiredPlugins": ["eslint-plugin-tailwindcss"], "description": "TailwindCSS class hygiene and scoped Antd deep-import guards" }
   ],
   "rules": [
     { "id": "architecture/architectural-boundaries", "ruleName": "architectural-boundaries", "group": "architecture", "file": "architecture/architectural-boundaries.js", "exportName": "architecturalBoundariesRule", "version": "1.2.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce inward architectural layer and alias import boundaries" },
@@ -19,18 +19,18 @@
     { "id": "typescript/no-inline-object-type", "ruleName": "no-inline-object-type", "group": "typescript", "file": "typescript/no-inline-object-type.js", "exportName": "noInlineObjectTypeRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow anonymous inline object types; extract named type or interface" },
     { "id": "typescript/no-type-alias", "ruleName": "no-type-alias", "group": "typescript", "file": "typescript/no-type-alias.js", "exportName": "noTypeAliasRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow redundant direct type aliases (type A = B) except *Props" },
     { "id": "typescript/no-type-assertion", "ruleName": "no-type-assertion", "group": "typescript", "file": "typescript/no-type-assertion.js", "exportName": "noTypeAssertionRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow direct type assertions except as const and as unknown as T" },
-    { "id": "clean-code/async-safety", "ruleName": "async-safety", "group": "clean-code", "file": "clean-code/async-safety.js", "exportName": "asyncSafetyRule", "version": "2.2.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require awaiting *Async calls and disallow direct return await outside try/catch" },
-    { "id": "clean-code/max-params-interface", "ruleName": "max-params-interface", "group": "clean-code", "file": "clean-code/max-params-interface.js", "exportName": "maxParamsInterfaceRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow functions or methods exceeding maxParams (default 3)" },
+    { "id": "clean-code/async-safety", "ruleName": "async-safety", "group": "clean-code", "file": "clean-code/async-safety.js", "exportName": "asyncSafetyRule", "version": "3.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require awaiting *Async calls (return-await delegated to @typescript-eslint/return-await)" },
     { "id": "clean-code/no-await-in-condition", "ruleName": "no-await-in-condition", "group": "clean-code", "file": "clean-code/no-await-in-condition.js", "exportName": "noAwaitInConditionRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow await directly inside if/while/for/ternary conditions with autofix" },
     { "id": "clean-code/no-plain-comments", "ruleName": "no-plain-comments", "group": "clean-code", "file": "clean-code/no-plain-comments.js", "exportName": "noPlainCommentsRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow plain comments; allow JSDoc, TODO, and tool directives" },
     { "id": "clean-code/object-key-order", "ruleName": "object-key-order", "group": "clean-code", "file": "clean-code/object-key-order.js", "exportName": "objectKeyOrderRule", "version": "1.2.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Order object literal keys (shorthand -> primitive -> nested/function) while deferring page hook returns to declaration-order" },
     { "id": "clean-code/statement-spacing", "ruleName": "statement-spacing", "group": "clean-code", "file": "clean-code/statement-spacing.js", "exportName": "statementSpacingRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Unified statement spacing requiring blank lines around control/return blocks while keeping immediate-use declarations and logger-before-throw tight" },
     { "id": "reactjs/declaration-order", "ruleName": "declaration-order", "group": "reactjs", "file": "reactjs/declaration-order.js", "exportName": "declarationOrderRule", "version": "1.1.0", "files": ["src/app/**/hooks/use*.ts", "src/**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce declaration order and blank lines in React components and page hooks" },
     { "id": "reactjs/jsx-spacing", "ruleName": "jsx-spacing", "group": "reactjs", "file": "reactjs/jsx-spacing.js", "exportName": "jsxSpacingRule", "version": "1.1.0", "files": ["src/**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require blank line between adjacent multiline JSX blocks with autofix" },
-    { "id": "reactjs/no-manual-memo", "ruleName": "no-manual-memo", "group": "reactjs", "file": "reactjs/no-manual-memo.js", "exportName": "noManualMemoRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow manual useMemo/useCallback in React Compiler projects" },
+    { "id": "reactjs/no-manual-memo", "ruleName": "no-manual-memo", "group": "reactjs", "file": "reactjs/no-manual-memo.js", "exportName": "noManualMemoRule", "version": "1.2.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "optIn": true, "description": "Opt-in: disallow manual useMemo/useCallback in React Compiler projects" },
     { "id": "reactjs/no-raw-fetch-in-ui", "ruleName": "no-raw-fetch-in-ui", "group": "reactjs", "file": "reactjs/no-raw-fetch-in-ui.js", "exportName": "noRawFetchInUiRule", "version": "1.1.0", "files": ["**/*.tsx"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw fetch/axios inside UI .tsx components" },
     { "id": "reactjs/type-conventions", "ruleName": "type-conventions", "group": "reactjs", "file": "reactjs/type-conventions.js", "exportName": "typeConventionsRule", "version": "2.1.0", "files": ["**/*.tsx", "**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce I<Name>Props alias, destructured props, and no domain types in .tsx" },
     { "id": "nextjs/page-file-isolation", "ruleName": "page-file-isolation", "group": "nextjs", "file": "nextjs/page-file-isolation.js", "exportName": "pageFileIsolationRule", "version": "1.0.0", "files": ["**/page.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Restrict extra named exports in Next.js page files" },
+    { "id": "nextjs/no-default-export-in-components", "ruleName": "no-default-export-in-components", "group": "nextjs", "file": "nextjs/no-default-export-in-components.js", "exportName": "noDefaultExportInComponentsRule", "version": "1.0.0", "files": ["src/components/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow default exports inside src/components; use named exports instead" },
     { "id": "nextjs/no-server-import-in-client", "ruleName": "no-server-import-in-client", "group": "nextjs", "file": "nextjs/no-server-import-in-client.js", "exportName": "noServerImportInClientRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow server-only imports in use client files" },
```

### 13. `[MODIFY]` `src/core/linter/sync.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Bỏ workaround `noDirectReturnAwait: false` sau khi `async-safety` bỏ check `return await`.
- **Target Symbols / AST Seams**: `generateStandaloneConfig`.
- **Invariants**: Không thay đổi contract `applyLinterSync` hay `inspectLinterSync`.
- **Depends On**: `assets/devenv/linter/rules/clean-code/async-safety.js`.

> **Action**: Xuất `'only-one/async-safety': 'error'` trực tiếp không còn options tạm.

```diff
--- a/src/core/linter/sync.ts
+++ b/src/core/linter/sync.ts
@@ -387,20 +387,13 @@
 function generateStandaloneConfig(
     pluginName: string,
     rules: Array<{ manifest: LinterRuleManifest; severity: LinterSeverity }>,
-    selectedStacks: LinterGroup[],
 ): string {
-    const hasNestJs = selectedStacks.includes('nestjs');
     const imports = rules.map((r) => `import ${r.manifest.exportName} from './${RULES_DIR_NAME}/${r.manifest.file}';`).join('\n');
     const pluginEntries = rules.map((r) => `            '${r.manifest.ruleName}': ${r.manifest.exportName},`).join('\n');
     const ruleConfigs = rules
-        .map((r) => {
-            const ruleValue =
-                hasNestJs && r.manifest.ruleName === 'async-safety'
-                    ? `['${r.severity}', { noDirectReturnAwait: false }]`
-                    : `'${r.severity}'`;
-
-            return `    {\n        files: ${JSON.stringify(r.manifest.files)},\n        rules: { '${pluginName}/${r.manifest.ruleName}': ${ruleValue} },\n    },`;
-        })
+        .map(
+            (r) => `    {\n        files: ${JSON.stringify(r.manifest.files)},\n        rules: { '${pluginName}/${r.manifest.ruleName}': '${r.severity}' },\n    },`,
+        )
         .join('\n');
```

### 14. `[MODIFY]` `test/core/linter/sync.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Cập nhật assertion sau khi gỡ workaround `noDirectReturnAwait: false`.
- **Target Symbols / AST Seams**: `copies grouped stack folders, writes standalone config, and records lockfile`.
- **Invariants**: Kiểm tra `'only-one/async-safety': 'error'`.
- **Depends On**: `src/core/linter/sync.ts`.

> **Action**: Sửa expect chuỗi config từ `['error', { noDirectReturnAwait: false }]` sang `'error'`.

```diff
--- a/test/core/linter/sync.test.ts
+++ b/test/core/linter/sync.test.ts
@@ -68,7 +68,7 @@
 
         const configContent = await fs.readFile(path.join(dir, 'eslint-rules', 'only-one.config.mjs'), 'utf-8');
         expect(configContent).toContain("'only-one/no-db-in-controller': 'error'");
-        expect(configContent).toContain("'only-one/async-safety': ['error', { noDirectReturnAwait: false }]");
+        expect(configContent).toContain("'only-one/async-safety': 'error'");
         expect(result.proposal.missingPresetPlugins.some((p) => p.preset === 'nestjs')).toBe(true);
```

### 15. `[MODIFY]` `test/core/linter/rules/global-new-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Bỏ assertions `directReturnAwait` không còn trong `async-safety`.
- **Target Symbols / AST Seams**: `allows return await inside try/catch in global/async-safety`.
- **Invariants**: Đảm bảo `loadAsync()` không `await` vẫn bị chặn.
- **Depends On**: `assets/devenv/linter/rules/clean-code/async-safety.js`.

> **Action**: Sửa test case `async-safety` chỉ verify `*Async` phải được `await`.

```diff
--- a/test/core/linter/rules/global-new-rules.test.ts
+++ b/test/core/linter/rules/global-new-rules.test.ts
@@ -21,18 +21,15 @@
 });
 
 describe('Global New & Upgraded ESLint Rules', () => {
-    it('allows return await inside try/catch in global/async-safety', () => {
+    it('delegates return await to @typescript-eslint/return-await in clean-code/async-safety', () => {
         tsRuleTester.run('async-safety', asyncSafetyRule, {
             valid: [
                 { code: 'async function f() { try { return await load(); } catch (e) { throw e; } }' },
+                { code: 'async function f() { return await load(); }' },
                 { code: 'async function f() { const x = await loadAsync(); return x; }' },
             ],
             invalid: [
-                { code: 'async function f() { return await load(); }', errors: [{ messageId: 'directReturnAwait' }] },
-                {
-                    code: 'async function f() { try { const g = async () => { return await load(); }; } catch {} }',
-                    errors: [{ messageId: 'directReturnAwait' }],
-                },
+                { code: 'function f() { loadAsync(); }', errors: [{ messageId: 'missingAwait' }] },
             ],
         });
     });
```

### 16. `[MODIFY]` `assets/devenv/linter/rules/README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đồng bộ tài liệu với `manifest.json` để pass `consolidated-rules.test.ts`.
- **Target Symbols / AST Seams**: Bảng `clean-code/` và `nextjs/`.
- **Invariants**: Mọi `ruleName` trong `manifest.json` phải xuất hiện trong `rules/README.md`.
- **Depends On**: `assets/devenv/linter/manifest.json`.

> **Action**: Bỏ dòng `max-params-interface` và bổ sung `no-default-export-in-components` trong `rules/README.md`.

```diff
--- a/assets/devenv/linter/rules/README.md
+++ b/assets/devenv/linter/rules/README.md
@@ -89,7 +89,6 @@
 | Tên rule | Mô tả làm gì |
 | :--- | :--- |
 | `only-one/async-safety` | Bắt buộc `await` các lời gọi `*Async(...)`. |
-| `only-one/max-params-interface` | Hàm vượt quá 3 tham số phải gom vào interface/DTO. |
 | `only-one/no-await-in-condition` | Cấm đặt `await` trực tiếp trong `if`/`while`/`for`/ternary. |
 | `only-one/no-plain-comments` | Cấm comment `//` thường; chỉ cho JSDoc, `TODO`, và directive. |
 | `only-one/object-key-order` | Xếp key object (`>= 3` keys): shorthand → thường → nested/function. |
@@ -161,6 +160,7 @@
 | `only-one/page-file-isolation` | `page.tsx` chỉ `export default`, cấm named export thừa. |
 | `only-one/no-server-import-in-client` | Cấm `'use client'` import module server (`node:fs`, `next/headers`). |
 | `only-one/app-colocation` | Route `src/app/` chỉ chứa file Next; subfolder có `index.ts`; cấm deep import. |
+| `only-one/no-default-export-in-components` | Cấm `export default` trong `src/components/`; bắt buộc named export. |
 | `only-one/app-parts` | Cấm thư mục `columns/`; `index.ts` chỉ re-export; `constants/` cấm hàm. |
```
