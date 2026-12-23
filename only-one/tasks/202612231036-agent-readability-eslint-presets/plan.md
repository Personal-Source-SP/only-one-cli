---
status: planned
slug: agent-readability-eslint-presets
created_at: 2026-12-23T03:37:50.000Z
started_at: ~
completed_at: ~
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Plan: Agent Readability ESLint Presets

> **Phụ thuộc (`depends_on`)**: Không *(nếu phụ thuộc task khác, ghi `depends_on: [<slug>]` để đợi đợt teamwork trước xong)*
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/agent-readability-eslint-presets` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/devenv/linter/
├── manifest.json                           [MODIFY]
└── presets/
    ├── README.md                           [MODIFY]
    ├── clean-code.js                       [MODIFY]
    └── typescript.js                       [MODIFY]
test/core/linter/
└── presets-and-ssot.test.ts                [MODIFY]
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Preset metadata & rules | `assets/devenv/linter/presets/clean-code.js:6-71` | 100% rule mức `'error'`, gom `cleanCodeRules` / `sonarjsRules` / `cleanCodeScopedConfigs`, không đổi `requiredPlugins` |
| TypeScript preset rules | `assets/devenv/linter/presets/typescript.js:1-45` | Giữ `naming-convention` (`^I[A-Z]`), không thêm rule yêu cầu type-checked parser |
| Manifest SSOT sync | `assets/devenv/linter/manifest.json:6-7` | Đồng bộ `version` và `description` khớp hoàn toàn với `presetMeta` |
| Preset SSOT tests | `test/core/linter/presets-and-ssot.test.ts:26-80` | Kiểm tra severity `'error'` toàn preset, dùng `toHaveProperty` để khớp exact rule config |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Chuẩn hóa luồng điều khiển & an toàn biến trong `clean-code` preset [MODIFY]
- **User Story**: As a developer delegating code to AI agents, I want strict zero-dependency readability and variable-safety rules in `presets/clean-code`, so that agent-generated functions stay flat, concise, and side-effect-safe.
- **Before**: Agent code can include redundant `else` after `return`, braceless blocks, deeply nested callbacks, long flat functions, parameter reassignment, and verbose boolean/return patterns.
- **After**: `presets/clean-code` (`1.5.0`) enforces 14 additional `'error'` rules (9 core + 4 SonarJS + `max-statements: 25` scoped to `src/**` excluding tests and `constants/`).
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Preset exports all 14 new rules at severity `'error'` with `no-param-reassign: ['error', { props: false }]`, `max-nested-callbacks: ['error', 3]`, and `max-statements: ['error', 25]`.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/presets-and-ssot.test.ts`
      - `[MODIFY]` `assets/devenv/linter/presets/clean-code.js`
      - `[MODIFY]` `assets/devenv/linter/manifest.json`
      - `[MODIFY]` `assets/devenv/linter/presets/README.md`
  - *Scenario 2 (Edge Case / Failure)*: Test fails if any rule is set to `'warn'`/`'off'`, if `no-param-reassign` switches to `props: true`, or if `max-statements` leaks into test/constants files.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/presets-and-ssot.test.ts`

```mermaid
flowchart LR
    A["Agent writes nested/verbose code"] -->|"eslint --fix (clean-code 1.5.0)"| B["Flat early-return, curly braces, const/shorthand"]
    B -->|"scopedConfigs check"| C["max-statements <= 25 in src (skip tests/constants)"]
```

### Story 2: Chuẩn hóa ranh giới `interface` so với `type` trong `typescript` preset [MODIFY]
- **User Story**: As a developer reviewing AI-generated TypeScript, I want object shapes enforced as `interface` and variable shadowing/array syntax guarded in `presets/typescript`, so that `type` is reserved strictly for unions, intersections, tuples, and utility types.
- **Before**: `presets/typescript` (`1.1.0`) allows `type Foo = { ... }`, variable shadowing across scopes, and mixed `Array<T>` vs `T[]`.
- **After**: `presets/typescript` (`1.2.0`) enforces `@typescript-eslint/no-shadow`, `@typescript-eslint/array-type`, and `@typescript-eslint/consistent-type-definitions: ['error', 'interface']` alongside existing `naming-convention` (`^I[A-Z]`).
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Preset exports all 3 new TypeScript rules at severity `'error'` and manifest metadata matches version `1.2.0`.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/presets-and-ssot.test.ts`
      - `[MODIFY]` `assets/devenv/linter/presets/typescript.js`
      - `[MODIFY]` `assets/devenv/linter/manifest.json`
      - `[MODIFY]` `assets/devenv/linter/presets/README.md`
  - *Scenario 2 (Edge Case / Failure)*: Unions, intersections, tuples, and utility types remain valid; `type` object shapes convert to `interface` (subsequently requiring prefix `I` per `naming-convention`).
    - *Serving Files*:
      - `[MODIFY]` `assets/devenv/linter/presets/typescript.js`
      - `[MODIFY]` `assets/devenv/linter/presets/README.md`

```mermaid
flowchart LR
    A["Object shape as type Foo"] -->|"consistent-type-definitions"| B["interface Foo"]
    B -->|"naming-convention"| C["interface IFoo (strict contract)"]
    D["Union / Intersection / Utility type"] -->|"allowed"| E["type Status = 'a' | 'b'"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1..AC-5` | Story 1 (Happy) | `enforces 100% error severity with zero off or warn across all 8 semantic presets and manifest` | Toàn bộ 8 presets + `manifest.json` sau khi thêm 17 rule | Mọi rule và scoped rule đều ở severity `'error'`, manifest khớp group list | Unit | `[ ]` |
| `TC-02` | `AC-4..AC-6` | Story 1 (Happy/Boundary) | `prevents silent Flat Config overwrites for restricted rules and exports sort` | `presets['clean-code']` v`1.5.0` và `cleanCodeScopedConfigs[0]` | Khớp 9 rule core mới, 4 rule SonarJS mới, `no-param-reassign: ['error', { props: false }]`, `max-nested-callbacks: ['error', 3]`, `max-statements: ['error', 25]` | Unit | `[ ]` |
| `TC-03` | `AC-7` | Story 2 (Happy) | `prevents silent Flat Config overwrites for restricted rules and exports sort` | `presets.typescript` v`1.2.0` | Khớp `@typescript-eslint/no-shadow`, `@typescript-eslint/array-type`, `@typescript-eslint/consistent-type-definitions: ['error', 'interface']` | Unit | `[ ]` |
| `TC-04` | `AC-8` | Story 1 & 2 (Regression) | Full linter suite (`test/core/linter/`) | Toàn bộ test file dưới `test/core/linter/` | Không có lỗi regression ở `statement-spacing`, `member-ordering`, `skill-linter-parity`, `sync` | Integration | `[ ]` |

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Preset & SSOT unit tests
- **Lệnh chạy thử**: `npx vitest run test/core/linter/presets-and-ssot.test.ts`
- **Kết quả kỳ vọng**: Exit code `0`, toàn bộ assertion pass cho 17 rule mới và version `1.5.0` / `1.2.0`.

#### Trial 2: [CLI] Full linter test suite regression check
- **Lệnh chạy thử**: `npx vitest run test/core/linter/`
- **Kết quả kỳ vọng**: Exit code `0`, 100% test suite pass không phát sinh regression.

### Automated Test Execution Commands
- `npx vitest run test/core/linter/presets-and-ssot.test.ts`
- `npx vitest run test/core/linter/`

## Section 4. File Changes

```mermaid
flowchart LR
    subgraph Wave1 ["Wave 1 (Track QA)"]
        T1["presets-and-ssot.test.ts"]
    end

    subgraph Wave2 ["Wave 2 (Track Dev — Presets)"]
        C1["clean-code.js"]
        C2["typescript.js"]
    end

    subgraph Wave3 ["Wave 3 (Track Dev — SSOT & Docs)"]
        M1["manifest.json"]
        D1["presets/README.md"]
    end

    T1 --> C1
    T1 --> C2
    C1 --> M1
    C2 --> M1
    C1 --> D1
    C2 --> D1
```

### 1. `[MODIFY]` `test/core/linter/presets-and-ssot.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Bổ sung assertion kiểm chứng 17 rule mới, scoped `max-statements`, và version metadata của hai preset.
- **Target Symbols / AST Seams**: `describe('Linter Stack Presets & SSOT Rules')`, test case `prevents silent Flat Config overwrites for restricted rules and exports sort`.
- **Invariants**: Mọi rule mới đều ở severity `'error'`; giữ nguyên toàn bộ test cũ.
- **Depends On**: None.

> **Action**: Thêm assertion cho 14 rule `clean-code`, 3 rule `typescript`, và version `1.5.0` / `1.2.0`.

**Test Matrix**
- [ ] Happy Path: Kiểm tra tồn tại và exact config của 13 rule global `clean-code` và 3 rule `typescript`.
- [ ] Boundary / Edge Cases: Kiểm tra `max-statements: ['error', 25]` trong `cleanCodeScopedConfigs[0].rules` và `no-param-reassign` có `props: false`.
- [ ] Failure / Error Handling: Assertion có sẵn tự fail nếu bất kỳ rule nào có severity `'warn'`/`'off'` hoặc thiếu key cấu hình.

```diff
--- a/test/core/linter/presets-and-ssot.test.ts
+++ b/test/core/linter/presets-and-ssot.test.ts
@@ -71,10 +71,36 @@
         expect(presets['design-system'].scopedConfigs.some((c) => 'no-restricted-imports' in c.rules)).toBe(true);
 
         expect(presets['clean-code'].rules).toHaveProperty('func-style', ['error', 'expression']);
+        expect(presets['clean-code'].meta.version).toBe('1.5.0');
+        expect(presets['clean-code'].rules).toHaveProperty('no-else-return', 'error');
+        expect(presets['clean-code'].rules).toHaveProperty('curly', 'error');
+        expect(presets['clean-code'].rules).toHaveProperty('no-lonely-if', 'error');
+        expect(presets['clean-code'].rules).toHaveProperty('no-unneeded-ternary', 'error');
+        expect(presets['clean-code'].rules).toHaveProperty('no-useless-return', 'error');
+        expect(presets['clean-code'].rules).toHaveProperty('prefer-const', 'error');
+        expect(presets['clean-code'].rules).toHaveProperty('object-shorthand', 'error');
+        expect(presets['clean-code'].rules).toHaveProperty('no-param-reassign', ['error', { props: false }]);
+        expect(presets['clean-code'].rules).toHaveProperty('max-nested-callbacks', ['error', 3]);
+        expect(presets['clean-code'].rules).toHaveProperty('sonarjs/no-inverted-boolean-check', 'error');
+        expect(presets['clean-code'].rules).toHaveProperty('sonarjs/no-redundant-boolean', 'error');
+        expect(presets['clean-code'].rules).toHaveProperty('sonarjs/prefer-immediate-return', 'error');
+        expect(presets['clean-code'].rules).toHaveProperty('sonarjs/no-nested-template-literals', 'error');
+        expect(presets['clean-code'].scopedConfigs[0].rules).toHaveProperty('max-statements', ['error', 25]);
+
+        expect(presets.typescript.meta.version).toBe('1.2.0');
         expect(presets.typescript.rules).toHaveProperty('@typescript-eslint/switch-exhaustiveness-check', 'error');
+        expect(presets.typescript.rules).toHaveProperty('@typescript-eslint/no-shadow', 'error');
+        expect(presets.typescript.rules).toHaveProperty('@typescript-eslint/array-type', 'error');
+        expect(presets.typescript.rules).toHaveProperty('@typescript-eslint/consistent-type-definitions', ['error', 'interface']);
+
         expect(presets.reactjs.rules).toHaveProperty('react/jsx-key', 'error');
         expect(presets.reactjs.rules).toHaveProperty('react/no-array-index-key', 'error');
         expect(presets.reactjs.rules).not.toHaveProperty('perfectionist/sort-jsx-props');
         expect(presets.reactjs.meta.requiredPlugins).not.toContain('eslint-plugin-perfectionist');
     });
```

### 2. `[MODIFY]` `assets/devenv/linter/presets/clean-code.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Mở rộng preset `clean-code` hiện tại bằng 14 rule cộng đồng zero-dependency và nâng version lên `1.5.0`.
- **Target Symbols / AST Seams**: `cleanCodePresetMeta`, `cleanCodeRules`, `sonarjsRules`, `cleanCodeScopedConfigs`.
- **Invariants**: Không đổi `requiredPlugins`; không sửa các selector trong `no-restricted-syntax`; 100% severity `'error'`.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Thêm 9 rule core, 4 rule SonarJS, `max-statements: ['error', 25]` scoped, và nâng version `1.4.0` → `1.5.0`.

```diff
--- a/assets/devenv/linter/presets/clean-code.js
+++ b/assets/devenv/linter/presets/clean-code.js
@@ -6,17 +6,26 @@
 export const cleanCodePresetMeta = {
     id: 'presets/clean-code',
     group: 'clean-code',
-    version: '1.4.0',
+    version: '1.5.0',
     requiredPlugins: ['@eslint/js', 'eslint-plugin-sonarjs', 'eslint-config-prettier'],
-    description: 'Clean Code, SOLID built-in limits, func-style expression, sonarjs smells, lodash guard, no await in ternary, and no inline fn in return object (100% error)',
+    description: 'Clean Code, readability control-flow, variable safety, SOLID limits, func-style expression, sonarjs smells, lodash guard, no await in ternary, and no inline fn in return object (100% error)',
 };
 
 export const cleanCodeRules = {
     eqeqeq: ['error', 'always'],
     'func-style': ['error', 'expression'],
     'no-empty': ['error', { allowEmptyCatch: true }],
+    'no-else-return': 'error',
+    curly: 'error',
+    'no-lonely-if': 'error',
+    'no-unneeded-ternary': 'error',
+    'no-useless-return': 'error',
+    'prefer-const': 'error',
+    'object-shorthand': 'error',
+    'no-param-reassign': ['error', { props: false }],
     'no-nested-ternary': 'error',
     'max-depth': ['error', 3],
+    'max-nested-callbacks': ['error', 3],
     'no-restricted-syntax': [
         'error',
         {
@@ -51,6 +60,10 @@
     'sonarjs/no-duplicated-branches': 'error',
     'sonarjs/no-small-switch': 'error',
     'sonarjs/prefer-single-boolean-return': 'error',
+    'sonarjs/no-inverted-boolean-check': 'error',
+    'sonarjs/no-redundant-boolean': 'error',
+    'sonarjs/prefer-immediate-return': 'error',
+    'sonarjs/no-nested-template-literals': 'error',
 };
 
 export const cleanCodeScopedConfigs = [
@@ -63,6 +76,7 @@
             'sonarjs/no-duplicate-string': ['error', { threshold: 5 }],
             'max-lines': ['error', { max: 500, skipBlankLines: true, skipComments: true }],
             'max-lines-per-function': ['error', { max: 120, skipBlankLines: true, skipComments: true }],
+            'max-statements': ['error', 25],
         },
     },
 ];
```

### 3. `[MODIFY]` `assets/devenv/linter/presets/typescript.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Mở rộng preset `typescript` bằng 3 rule kiểm soát shadow, cú pháp mảng và ưu tiên `interface` cho object shape.
- **Target Symbols / AST Seams**: `typescriptPresetMeta`, `typescriptStyleRules`.
- **Invariants**: Không đổi `requiredPlugins`; giữ nguyên `naming-convention` (`^I[A-Z]`); 100% severity `'error'`.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Thêm `@typescript-eslint/no-shadow`, `@typescript-eslint/array-type`, `consistent-type-definitions: ['error', 'interface']`, và nâng version `1.1.0` → `1.2.0`.

```diff
--- a/assets/devenv/linter/presets/typescript.js
+++ b/assets/devenv/linter/presets/typescript.js
@@ -1,9 +1,9 @@
 export const typescriptPresetMeta = {
     id: 'presets/typescript',
     group: 'typescript',
-    version: '1.1.0',
+    version: '1.2.0',
     requiredPlugins: ['typescript-eslint'],
-    description: 'TypeScript strictness, naming conventions, and unused code guards (100% error)',
+    description: 'TypeScript strictness, interface contract preference, shadow/array guards, naming conventions, and unused code guards (100% error)',
 };
 
 export const typescriptStyleRules = {
@@ -39,6 +39,9 @@
     '@typescript-eslint/no-non-null-assertion': 'error',
     '@typescript-eslint/no-namespace': 'error',
     '@typescript-eslint/switch-exhaustiveness-check': 'error',
+    '@typescript-eslint/no-shadow': 'error',
+    '@typescript-eslint/array-type': 'error',
+    '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
 };
 
 export const typescriptPreset = {
```

### 4. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Đồng bộ metadata phiên bản và mô tả của hai preset đã sửa trong SSOT manifest.
- **Target Symbols / AST Seams**: `presets` array entries (`presets/typescript`, `presets/clean-code`).
- **Invariants**: JSON hợp lệ; không thay đổi các entry preset hoặc rule khác.
- **Depends On**: `assets/devenv/linter/presets/clean-code.js`, `assets/devenv/linter/presets/typescript.js`.

> **Action**: Cập nhật version và description cho `presets/typescript` (`1.2.0`) và `presets/clean-code` (`1.5.0`).

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -3,8 +3,8 @@
   "pluginName": "only-one",
   "groups": ["architecture", "typescript", "clean-code", "imports", "reactjs", "nextjs", "nestjs", "tests", "jest", "design-system", "i18n"],
   "presets": [
-    { "id": "presets/typescript", "group": "typescript", "file": "typescript.js", "version": "1.1.0", "requiredPlugins": ["typescript-eslint"], "description": "TypeScript strictness, naming conventions, switch exhaustiveness, and unused code guards" },
-    { "id": "presets/clean-code", "group": "clean-code", "file": "clean-code.js", "version": "1.4.0", "requiredPlugins": ["@eslint/js", "eslint-plugin-sonarjs", "eslint-config-prettier"], "description": "Clean Code, SOLID built-in limits, func-style expression, sonarjs smells, lodash guard, no await in ternary, and no inline fn in return object" },
+    { "id": "presets/typescript", "group": "typescript", "file": "typescript.js", "version": "1.2.0", "requiredPlugins": ["typescript-eslint"], "description": "TypeScript strictness, interface contract preference, shadow/array guards, naming conventions, switch exhaustiveness, and unused code guards" },
+    { "id": "presets/clean-code", "group": "clean-code", "file": "clean-code.js", "version": "1.5.0", "requiredPlugins": ["@eslint/js", "eslint-plugin-sonarjs", "eslint-config-prettier"], "description": "Clean Code, readability control-flow, variable safety, SOLID limits, func-style expression, sonarjs smells, lodash guard, no await in ternary, and no inline fn in return object" },
     { "id": "presets/imports", "group": "imports", "file": "imports.js", "version": "1.1.0", "requiredPlugins": ["eslint-plugin-simple-import-sort", "eslint-plugin-import"], "description": "Import organization and duplicate prevention" },
     { "id": "presets/reactjs", "group": "reactjs", "file": "reactjs.js", "version": "1.2.0", "requiredPlugins": ["eslint-plugin-react", "eslint-plugin-react-hooks", "eslint-plugin-react-compiler"], "description": "React, React Hooks, React Compiler, arrow component definition, and JSX key hygiene rules" },
     { "id": "presets/nextjs", "group": "nextjs", "file": "nextjs.js", "version": "1.4.0", "requiredPlugins": ["eslint-config-next", "eslint-plugin-no-relative-import-paths", "eslint-plugin-simple-import-sort"], "description": "Next.js App Router rules extending reactjs preset, alias import paths, FE import groups, default-file function exception, and next-i18next guard" },
```

### 5. `[MODIFY]` `assets/devenv/linter/presets/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Tài liệu hóa 3 rule `typescript.js` và 14 rule `clean-code.js` mới trong bảng tham chiếu preset.
- **Target Symbols / AST Seams**: `## 1. typescript.js`, `## 2. clean-code.js`.
- **Invariants**: Không sửa các preset khác; ghi rõ lưu ý `consistent-type-definitions` đi kèm `naming-convention` (`I*`).
- **Depends On**: `assets/devenv/linter/presets/clean-code.js`, `assets/devenv/linter/presets/typescript.js`.

> **Action**: Bổ sung dòng bảng tổng hợp và ví dụ ngắn gọn cho 17 rule mới.

```diff
--- a/assets/devenv/linter/presets/README.md
+++ b/assets/devenv/linter/presets/README.md
@@ -11,6 +11,9 @@
 | `@typescript-eslint/no-non-null-assertion` | Cấm toán tử `!` khẳng định non-null mù. |
 | `@typescript-eslint/no-namespace` | Cấm khai báo `namespace`. |
 | `@typescript-eslint/switch-exhaustiveness-check` | Bắt buộc `switch` trên enum/union xử lý đủ mọi nhánh. |
+| `@typescript-eslint/no-shadow` | Cấm khai báo biến trùng tên với scope ngoài. |
+| `@typescript-eslint/array-type` | Thống nhất cú pháp mảng `T[]` thay vì lẫn lộn `Array<T>`. |
+| `@typescript-eslint/consistent-type-definitions` | Ép dùng `interface` cho object shape; dành `type` cho union, intersection, tuple, utility. |
 
 ### `@typescript-eslint/no-unused-vars`
 Cấm biến, tham số, lỗi `catch` khai báo nhưng không dùng (bỏ qua prefix `_`).
@@ -122,19 +125,63 @@
     }
 }
 ```
+
+### `@typescript-eslint/no-shadow`
+Cấm khai báo biến trùng tên với biến đã tồn tại ở scope ngoài.
+```ts
+// ❌
+const value = 1;
+const map = (value: number) => value * 2;
+
+// ✅
+const baseValue = 1;
+const map = (itemValue: number) => itemValue * 2;
+```
+
+### `@typescript-eslint/array-type`
+Thống nhất dùng `T[]` cho kiểu mảng đơn giản.
+```ts
+// ❌
+const ids: Array<string> = [];
+
+// ✅
+const ids: string[] = [];
+```
+
+### `@typescript-eslint/consistent-type-definitions`
+Dùng `interface` cho object shape để `type` chỉ đảm nhiệm union, intersection, tuple và utility types. Lưu ý: sau khi autofix đổi `type` → `interface`, cần đặt prefix `I` để khớp `@typescript-eslint/naming-convention`.
+```ts
+// ❌
+type UserPayload = { id: string };
+
+// ✅
+interface IUserPayload { id: string; }
+type UserStatus = 'active' | 'inactive';
+```
 
 ## 2. `clean-code.js`
 | Tên rule | Mô tả làm gì |
 | :--- | :--- |
 | `eqeqeq` | Bắt buộc so sánh chặt `===` và `!==`. |
 | `no-empty` | Cấm block rỗng (cho phép `catch {}` rỗng). |
+| `no-else-return` | Ép early return, bỏ nhánh `else` thừa sau `return`. |
+| `curly` | Bắt buộc dùng `{}` cho mọi `if`/`else`/`for`/`while`. |
+| `no-lonely-if` | Gộp `else { if (...) }` thành `else if (...)`. |
+| `no-unneeded-ternary` | Bỏ toán tử ternary thừa như `x ? true : false`. |
+| `no-useless-return` | Bỏ câu lệnh `return;` thừa ở cuối hàm. |
+| `prefer-const` | Mặc định dùng `const` khi biến không bị gán lại. |
+| `object-shorthand` | Dùng cú pháp rút gọn `{ foo }` thay vì `{ foo: foo }`. |
+| `no-param-reassign` | Cấm gán lại trực tiếp tham số hàm (`props: false`). |
 | `no-nested-ternary` | Cấm toán tử 3 ngôi lồng nhau. |
 | `max-depth` | Giới hạn lồng control flow tối đa `3` tầng. |
+| `max-nested-callbacks` | Giới hạn callback lồng nhau tối đa `3` tầng. |
 | `max-params` | Giới hạn tối đa `3` tham số mỗi hàm. |
 | `no-restricted-syntax` *(lodash + await-in-ternary + inline-fn-in-return)* | Cấm tự viết lại helper `lodash`, cấm `await` trong ternary (`? :`), và cấm khai báo hàm inline trong object `return { ... }`. |
 | `sonarjs/no-identical-functions` | Cấm 2 hàm trùng logic giống hệt nhau. |
 | `sonarjs/no-collapsible-if` | Gộp `if` lồng nhau đơn giản thành 1 điều kiện. |
 | `sonarjs/no-duplicated-branches` | Cấm nhánh `if/else` có nội dung trùng hệt nhau. |
 | `sonarjs/no-small-switch` | Switch quá ít nhánh nên đổi sang `if`. |
 | `sonarjs/prefer-single-boolean-return` | Trả về trực tiếp biểu thức boolean. |
+| `sonarjs/no-inverted-boolean-check` | Chuyển `!(a === b)` thành `a !== b`. |
+| `sonarjs/no-redundant-boolean` | Bỏ so sánh thừa `=== true` hoặc `=== false`. |
+| `sonarjs/prefer-immediate-return` | Trả về trực tiếp thay vì gán biến tạm rồi return ngay. |
+| `sonarjs/no-nested-template-literals` | Cấm lồng template literal khó đọc. |
 | `complexity` / `sonarjs/cognitive-complexity` | Giới hạn độ phức tạp `≤ 15` trong `src/`. |
 | `sonarjs/no-duplicate-string` | Cấm lặp chuỗi literal `>= 5` lần trong `src/`. |
-| `max-lines` / `max-lines-per-function` | Tối đa `500` dòng/file và `120` dòng/hàm trong `src/`. |
+| `max-lines` / `max-lines-per-function` / `max-statements` | Tối đa `500` dòng/file, `120` dòng/hàm và `25` câu lệnh/hàm trong `src/`. |
@@ -314,10 +361,20 @@
 
 // ✅
 export function processEverything() {
     const data = parseInput();
     return persistData(data);
 }
 ```
+
+### Readability & Variable Safety Rules
+Nhóm rule zero-dependency giữ luồng điều khiển phẳng và an toàn biến: `no-else-return`, `curly`, `no-lonely-if`, `no-unneeded-ternary`, `no-useless-return`, `prefer-const`, `object-shorthand`, `no-param-reassign` (`props: false`), `max-nested-callbacks` (`3`), `sonarjs/no-inverted-boolean-check`, `sonarjs/no-redundant-boolean`, `sonarjs/prefer-immediate-return`, `sonarjs/no-nested-template-literals`, và `max-statements` (`25` trong `src/`, bỏ qua test và `constants/`).
+```ts
+// ❌
+let result = 0;
+if (ok) return 1;
+else return 2;
+
+// ✅
+if (ok) {
+    return 1;
+}
+return 2;
+```
```
