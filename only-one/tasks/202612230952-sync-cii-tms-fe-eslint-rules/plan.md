---
status: planned
slug: sync-cii-tms-fe-eslint-rules
created_at: 2026-12-23T09:52:00+07:00
started_at: ~
completed_at: ~
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Plan: Đồng bộ 2 thay đổi ESLint từ `cii-tms-fe` về `only-one-cli`

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/sync-cii-tms-fe-eslint-rules` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/devenv/linter/
├── manifest.json                                  [MODIFY] (bump version & mô tả 2 rule)
├── presets/
│   └── clean-code.js                              [MODIFY] (thêm 'func-style': ['error', 'expression'])
└── rules/
    └── nextjs/
        └── app-router-conventions.js              [MODIFY] (bỏ qua /_tests/ trong checkImport & Program)
test/core/linter/
├── presets-and-ssot.test.ts                       [MODIFY] (assert func-style trong clean-code preset)
└── rules/
    └── consolidated-layer-and-blueprint.test.ts   [MODIFY] (thêm valid test case cho /_tests/)
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Clean-code preset rules | `assets/devenv/linter/presets/clean-code.js:14` | Khai báo 100% severity `'error'`, giữ nguyên nhóm `cleanCodeRules`. |
| App Router `_tests/` ignore | `cii-tms-fe/eslint-rules/only-one-rule/rules/nextjs/app-router-conventions.js:58` | Dùng `file.includes('/_tests/')` tại `checkImport` và `Program`. |
| Func-style rule | `cii-tms-fe/eslint-rules/custom/custom.config.mjs:12` | `'func-style': ['error', 'expression']`. |
| Preset & Rule tests | `test/core/linter/presets-and-ssot.test.ts:62` | Assert trực tiếp `presets['clean-code'].rules` và dùng `tsRuleTester.run(...)`. |

> **Lưu ý thiết kế cần xác nhận (Gate 1)**:
> Trong `assets/devenv/linter/presets/nextjs.js:54-60`, `react/function-component-definition` đang được tắt cho `page.tsx`, `layout.tsx`, ... Khi bật `'func-style': ['error', 'expression']` toàn cục ở `presets/clean-code.js` (giống `cii-tms-fe`), cả các file Next.js đặc biệt đó cũng bắt buộc dùng function expression (`const Page = () => ...`). Nếu bạn muốn giữ ngoại lệ cho `page.tsx`/`layout.tsx`, hãy báo lại trước khi apply.

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Bật rule `func-style: ['error', 'expression']` trong preset `clean-code` [MODIFY]
- **User Story**: As a developer using `only-one-cli`, I want `presets/clean-code` to enforce `func-style: ['error', 'expression']` so that new projects match `cii-tms-fe` conventions.
- **Before**: `assets/devenv/linter/presets/clean-code.js` không có rule `func-style`.
- **After**: `cleanCodeRules` bắt buộc dùng function expression (`'func-style': ['error', 'expression']`).
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Preset `clean-code` xuất `'func-style': ['error', 'expression']` với severity `'error'`.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/presets-and-ssot.test.ts`
      - `[MODIFY]` `assets/devenv/linter/presets/clean-code.js`
      - `[MODIFY]` `assets/devenv/linter/manifest.json`

```mermaid
flowchart LR
    A[clean-code preset không có func-style] -->|Thêm rule từ cii-tms-fe commit 873c410| B[clean-code preset enforce func-style expression]
```

### Story 2: Cho phép thư mục `_tests/` trong `nextjs/app-router-conventions` [MODIFY]
- **User Story**: As a developer colocating unit tests in `src/app/**/_tests/`, I want `app-router-conventions` to ignore `/_tests/` files so that tests do not fail with `looseFile`, `missingIndex`, or `deepImport`.
- **Before**: File test nằm trong `/_tests/` bên dưới `src/app/` bị báo lỗi `looseFile`/`missingIndex` và `deepImport`.
- **After**: `checkImport` và `Program` bỏ qua các file có đường dẫn chứa `/_tests/`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: File test trong `src/app/users/hooks/_tests/useUsers.test.ts` không bị báo lỗi `missingIndex` hoặc `deepImport`.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`
      - `[MODIFY]` `assets/devenv/linter/rules/nextjs/app-router-conventions.js`
      - `[MODIFY]` `assets/devenv/linter/manifest.json`
  - *Scenario 2 (Regression Guard)*: Các file thường ngoài `/_tests/` trong `src/app/` vẫn bị kiểm tra `columns`, `invalidRouteSubdir`, `forbiddenNamedExport`, `wrapper`.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`

```mermaid
flowchart LR
    A[File trong src/app/**/_tests/] -->|checkImport & Program| B{file.includes('/_tests/')}
    B -->|true| C[Bỏ qua kiểm tra deepImport/looseFile/missingIndex]
    B -->|false| D[Giữ nguyên kiểm tra App Router]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `cii-tms-fe@873c410` | Story 1 (`presets/clean-code`) | `presets-and-ssot.test.ts` | Kiểm tra `presets['clean-code'].rules` | Có thuộc tính `'func-style'` bằng `['error', 'expression']` và giữ 100% severity `'error'`. | Unit | `[ ]` |
| `TC-02` | `cii-tms-fe@58a6d61` | Story 2 (`app-router-conventions`) | `validates nextjs/app-router-conventions` | File `/repo/src/app/users/hooks/_tests/useUsers.test.ts` import `../useUsers` | Hợp lệ (0 errors) — không báo `missingIndex` hay `deepImport`. | Unit | `[ ]` |
| `TC-03` | Regression | Story 2 (`app-router-conventions`) | `validates nextjs/app-router-conventions` | Các invalid case hiện có (`columns`, `invalidRouteSubdir`, `forbiddenNamedExport`, `wrapper`) | Vẫn báo đúng `messageId` như cũ. | Unit | `[ ]` |

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Chạy bộ test linter liên quan
- **Lệnh chạy thử**: `npx vitest run test/core/linter/presets-and-ssot.test.ts test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`
- **Kết quả kỳ vọng**: Exit code `0`, toàn bộ test case PASS.

### Automated Test Execution Commands
- `npx vitest run test/core/linter/presets-and-ssot.test.ts test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`

## Section 4. File Changes

```mermaid
flowchart TD
    T1[Wave 1: presets-and-ssot.test.ts] --> D1[Wave 2: clean-code.js]
    T2[Wave 1: consolidated-layer-and-blueprint.test.ts] --> D2[Wave 2: app-router-conventions.js]
    D1 --> M[Wave 2: manifest.json]
    D2 --> M
```

### 1. `[MODIFY]` `test/core/linter/presets-and-ssot.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Kiểm tra toàn bộ preset ESLint giữ severity `'error'` và chứa đúng rule cấu hình.
- **Target Symbols / AST Seams**: `describe('Linter Stack Presets & SSOT Rules')`.
- **Invariants**: Không làm yếu kiểm tra severity `'error'` hiện có.
- **Depends On**: None.

> **Action**: Thêm assertion xác nhận `presets['clean-code'].rules` có `'func-style': ['error', 'expression']`.

**Test Matrix**
- [ ] Happy Path: `presets['clean-code'].rules` có `'func-style'` bằng `['error', 'expression']`.
- [ ] Boundary / Edge Cases: Toàn bộ rule trong 8 preset vẫn giữ severity `'error'`.
- [ ] Failure / Error Handling: Nếu thiếu hoặc đổi sang `'warn'`/`'off'`, test fail rõ ràng.

```diff
--- a/test/core/linter/presets-and-ssot.test.ts
+++ b/test/core/linter/presets-and-ssot.test.ts
@@ -70,6 +70,7 @@ describe('Linter Stack Presets & SSOT Rules', () => {
         expect(presets['design-system'].scopedConfigs.some((c) => 'no-restricted-imports' in c.rules)).toBe(true);
 
+        expect(presets['clean-code'].rules).toHaveProperty('func-style', ['error', 'expression']);
         expect(presets.typescript.rules).toHaveProperty('@typescript-eslint/switch-exhaustiveness-check', 'error');
         expect(presets.reactjs.rules).toHaveProperty('react/jsx-key', 'error');
         expect(presets.reactjs.rules).toHaveProperty('react/no-array-index-key', 'error');
```

### 2. `[MODIFY]` `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Kiểm thử rule `nextjs/app-router-conventions` bằng `tsRuleTester`.
- **Target Symbols / AST Seams**: `it('validates nextjs/app-router-conventions')`.
- **Invariants**: Giữ nguyên toàn bộ invalid test case hiện có.
- **Depends On**: None.

> **Action**: Thêm valid test case cho file colocated trong `src/app/**/_tests/`.

**Test Matrix**
- [ ] Happy Path: File trong `src/app/users/hooks/_tests/useUsers.test.ts` vượt qua rule mà không báo lỗi.
- [ ] Boundary / Edge Cases: Import tương đối `../useUsers` từ `_tests/` không bị báo `deepImport`.
- [ ] Failure / Error Handling: Các file vi phạm ngoài `_tests/` vẫn bị báo lỗi đầy đủ.

```diff
--- a/test/core/linter/rules/consolidated-layer-and-blueprint.test.ts
+++ b/test/core/linter/rules/consolidated-layer-and-blueprint.test.ts
@@ -178,6 +178,10 @@ describe('Consolidated Layer & Blueprint Rules', () => {
                 {
                     filename: '/repo/src/app/users/page.tsx',
                     code: 'export default function Page() { return <div />; }',
                 },
+                {
+                    filename: '/repo/src/app/users/hooks/_tests/useUsers.test.ts',
+                    code: "import { useUsers } from '../useUsers';\nexport const testHook = () => useUsers;",
+                },
             ],
             invalid: [
                 { code: 'export const COLS = [];', errors: [{ messageId: 'columns' }], filename: '/repo/src/app/users/columns/user.ts' },
```

### 3. `[MODIFY]` `assets/devenv/linter/presets/clean-code.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Preset `clean-code` hiện chưa khai báo rule `func-style`.
- **Target Symbols / AST Seams**: `cleanCodeRules`, `cleanCodePresetMeta`.
- **Invariants**: Giữ nguyên toàn bộ rule `cleanCodeRules` và severity `'error'`.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Thêm `'func-style': ['error', 'expression']` vào `cleanCodeRules` giống `cii-tms-fe`.

```diff
--- a/assets/devenv/linter/presets/clean-code.js
+++ b/assets/devenv/linter/presets/clean-code.js
@@ -6,13 +6,14 @@ const LODASH_UTIL_MESSAGE =
 export const cleanCodePresetMeta = {
     id: 'presets/clean-code',
     group: 'clean-code',
-    version: '1.2.0',
+    version: '1.4.0',
     requiredPlugins: ['@eslint/js', 'eslint-plugin-sonarjs', 'eslint-config-prettier'],
-    description: 'Clean Code, SOLID built-in limits, sonarjs smells, lodash guard, no await in ternary, and no inline fn in return object (100% error)',
+    description: 'Clean Code, SOLID built-in limits, func-style expression, sonarjs smells, lodash guard, no await in ternary, and no inline fn in return object (100% error)',
 };
 
 export const cleanCodeRules = {
     eqeqeq: ['error', 'always'],
+    'func-style': ['error', 'expression'],
     'no-empty': ['error', { allowEmptyCatch: true }],
     'no-nested-ternary': 'error',
     'max-depth': ['error', 3],
```

### 4. `[MODIFY]` `assets/devenv/linter/rules/nextjs/app-router-conventions.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Rule `app-router-conventions` đang áp dụng `deepImport`, `looseFile`, `missingIndex` lên cả thư mục `_tests/`.
- **Target Symbols / AST Seams**: `appRouterConventionsRule.create`, `checkImport`, `Program`.
- **Invariants**: Giữ nguyên hành vi cho mọi file ngoài `/_tests/`.
- **Depends On**: `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`.

> **Action**: Bỏ qua file chứa `/_tests/` trong `checkImport` và kiểm tra `looseFile`/`missingIndex` tại `Program`.

```diff
--- a/assets/devenv/linter/rules/nextjs/app-router-conventions.js
+++ b/assets/devenv/linter/rules/nextjs/app-router-conventions.js
@@ -55,6 +55,7 @@ export const appRouterConventionsRule = {
         let isClient = false;
 
         const checkImport = (node) => {
+            if (file.includes('/_tests/')) return;
             const request = node.source?.value;
             if (!request || !rawFile.startsWith(appDir)) return;
             let base;
@@ -93,7 +94,7 @@ export const appRouterConventionsRule = {
                     }
                     return;
                 }
-                if (rawFile.startsWith(appDir) && !NEXT_FILES.has(name) && !allowedRouteFiles.has(baseName)) {
+                if (!file.includes('/_tests/') && rawFile.startsWith(appDir) && !NEXT_FILES.has(name) && !allowedRouteFiles.has(baseName)) {
                     if (has(dir, ['page', 'layout', 'route'])) context.report({ node: program, messageId: 'looseFile' });
                     else if (!has(dir, ['index'])) context.report({ node: program, messageId: 'missingIndex' });
                 }
```

### 5. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: `manifest.json` quản lý version và mô tả đồng bộ cho presets và rules.
- **Target Symbols / AST Seams**: `presets[clean-code]`, `rules[nextjs/app-router-conventions]`.
- **Invariants**: Giữ nguyên `schemaVersion` và cấu trúc JSON hợp lệ.
- **Depends On**: `assets/devenv/linter/presets/clean-code.js`, `assets/devenv/linter/rules/nextjs/app-router-conventions.js`.

> **Action**: Tăng version `presets/clean-code` lên `1.4.0` và `nextjs/app-router-conventions` lên `1.2.0` kèm mô tả ngắn.

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -4,7 +4,7 @@
   "groups": ["architecture", "typescript", "clean-code", "imports", "reactjs", "nextjs", "nestjs", "tests", "jest", "design-system", "i18n"],
   "presets": [
     { "id": "presets/typescript", "group": "typescript", "file": "typescript.js", "version": "1.1.0", "requiredPlugins": ["typescript-eslint"], "description": "TypeScript strictness, naming conventions, switch exhaustiveness, and unused code guards" },
-    { "id": "presets/clean-code", "group": "clean-code", "file": "clean-code.js", "version": "1.3.0", "requiredPlugins": ["@eslint/js", "eslint-plugin-sonarjs", "eslint-config-prettier"], "description": "Clean Code, SOLID built-in limits, sonarjs smells, lodash guard, no await in ternary, and no inline fn in return object" },
+    { "id": "presets/clean-code", "group": "clean-code", "file": "clean-code.js", "version": "1.4.0", "requiredPlugins": ["@eslint/js", "eslint-plugin-sonarjs", "eslint-config-prettier"], "description": "Clean Code, SOLID built-in limits, func-style expression, sonarjs smells, lodash guard, no await in ternary, and no inline fn in return object" },
     { "id": "presets/imports", "group": "imports", "file": "imports.js", "version": "1.1.0", "requiredPlugins": ["eslint-plugin-simple-import-sort", "eslint-plugin-import"], "description": "Import organization and duplicate prevention" },
     { "id": "presets/reactjs", "group": "reactjs", "file": "reactjs.js", "version": "1.2.0", "requiredPlugins": ["eslint-plugin-react", "eslint-plugin-react-hooks", "eslint-plugin-react-compiler"], "description": "React, React Hooks, React Compiler, arrow component definition, and JSX key hygiene rules" },
@@ -30,7 +30,7 @@
     { "id": "reactjs/no-raw-fetch-in-ui", "ruleName": "no-raw-fetch-in-ui", "group": "reactjs", "file": "reactjs/no-raw-fetch-in-ui.js", "exportName": "noRawFetchInUiRule", "version": "1.1.0", "files": ["**/*.tsx"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw fetch/axios inside UI .tsx components" },
     { "id": "reactjs/type-conventions", "ruleName": "type-conventions", "group": "reactjs", "file": "reactjs/type-conventions.js", "exportName": "typeConventionsRule", "version": "2.2.0", "files": ["**/*.tsx", "**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce interface I<Name>Props, destructured props, and no domain types in .tsx" },
     { "id": "architecture/nextjs-structure", "ruleName": "nextjs-structure", "group": "nextjs", "file": "architecture/nextjs-structure.js", "exportName": "nextjsStructureRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce Next.js 14-folder src/ layout (cii-tms-fe), forbid src/pages/, validate utils/hooks/providers/contexts subfolders, and require barrel index.ts" },
-    { "id": "nextjs/app-router-conventions", "ruleName": "app-router-conventions", "group": "nextjs", "file": "nextjs/app-router-conventions.js", "exportName": "appRouterConventionsRule", "version": "1.1.0", "files": ["src/app/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Consolidated App Router: no loose files, 7 allowed subfolders + nested routes, no wrapper pages, and page export isolation" },
+    { "id": "nextjs/app-router-conventions", "ruleName": "app-router-conventions", "group": "nextjs", "file": "nextjs/app-router-conventions.js", "exportName": "appRouterConventionsRule", "version": "1.2.0", "files": ["src/app/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Consolidated App Router: no loose files, 7 allowed subfolders + nested routes, ignore /_tests/, no wrapper pages, and page export isolation" },
     { "id": "nextjs/client-boundary", "ruleName": "client-boundary", "group": "nextjs", "file": "nextjs/client-boundary.js", "exportName": "clientBoundaryRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Consolidated use client boundary: block server-only imports and unnecessary directives" },
     { "id": "nextjs/no-default-export-in-components", "ruleName": "no-default-export-in-components", "group": "nextjs", "file": "nextjs/no-default-export-in-components.js", "exportName": "noDefaultExportInComponentsRule", "version": "1.0.0", "files": ["src/components/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow default exports inside src/components; use named exports instead" },
     { "id": "nextjs/barrel-imports", "ruleName": "barrel-imports", "group": "nextjs", "file": "nextjs/barrel-imports.js", "exportName": "barrelImportsRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce shared folder alias barrel imports and server-only @utils/server boundaries" },
```
