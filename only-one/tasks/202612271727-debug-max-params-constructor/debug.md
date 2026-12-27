---
status: fixed
slug: debug-max-params-constructor
created_at: 2026-12-27T17:27:45+07:00
started_at: ~
completed_at: 2026-12-27
reproduction_test: npx vitest run test/core/linter/presets-and-ssot.test.ts
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Debug: max-params báo lỗi constructor của NestJS

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch`
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **Thực tế**: ESLint báo lỗi `max-params` khi `constructor` của NestJS inject hơn 3 dependency.
- **Kỳ vọng**: Rule bỏ qua `constructor` và vẫn giới hạn 3 tham số cho mọi hàm khác.
- **Phạm vi ảnh hưởng**: Mọi dự án dùng preset `clean-code` của only-one-cli.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: Class có `constructor` nhận từ 4 tham số.
- **Red Test**: `TC-01` trong `test/core/linter/presets-and-ssot.test.ts`.
- **Lệnh chạy**: `npx vitest run test/core/linter/presets-and-ssot.test.ts`.

### Evidence (Bằng chứng thực nghiệm)
- **Rule cũ trên `cii-tms-be`**: 926 file, 1 lỗi tại `bank-crawl-schedule-execution.service.ts:22`.
- **Bản sửa trong `cii-tms-be`** (commit `5f055f5`): thay `max-params` bằng selector trong `no-restricted-syntax`. Lỗi trên đã hết.
- **Lỗ hổng của bản sửa đó**: selector chỉ xét `FunctionDeclaration`, arrow function và method của class.

| Dạng hàm có 4 tham số | `max-params` cũ | Selector ở `cii-tms-be` | Selector đề xuất |
| :--- | :---: | :---: | :---: |
| `constructor` của class | Báo lỗi | Bỏ qua | Bỏ qua |
| Method, arrow, `function f()` | Báo lỗi | Báo lỗi | Báo lỗi |
| `const f = function () {}` | Báo lỗi | **Lọt** | Báo lỗi |
| Method trong object literal | Báo lỗi | **Lọt** | Báo lỗi |
| Class field là `function` | Báo lỗi | **Lọt** | Báo lỗi |
| Callback `function`, kể cả trong `constructor` | Báo lỗi | **Lọt** | Báo lỗi |

- **Selector đề xuất trên `cii-tms-be`**: 926 file, 0 lỗi.
- **Vị trí lỗi**: `solidRules` trong `assets/devenv/linter/presets/clean-code.js`.

### Root Cause (Nguyên nhân gốc rễ)
- **Nguyên nhân cơ học**: `max-params` của ESLint xét mọi node hàm. `constructor` cũng là một `FunctionExpression`.
- **Cơ chế kích hoạt**: NestJS inject dependency qua `constructor`, nên service thường có hơn 3 tham số.
- **Ràng buộc bị vi phạm**: Giới hạn tham số không áp dụng cho dependency injection.

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- **Dùng tùy chọn của rule có sẵn**: `max-params` và `@typescript-eslint/max-params` không có tùy chọn bỏ qua `constructor`.

### Fix Constraints (Ràng buộc khi vá lỗi)
- Giữ giới hạn 3 tham số cho mọi dạng hàm mà `max-params` đang bắt.
- Giữ nguyên các selector khác trong `no-restricted-syntax`.
- Tăng version preset để các dự án nhận bản cập nhật.
- Không sửa `cii-tms-be` trong task này. Dự án nhận bản vá qua `/only-one-setup`.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    participant S as "Service NestJS"
    participant E as "ESLint"
    participant R as "max-params: 3"
    S->>E: constructor có 4 dependency
    E->>R: Node FunctionExpression
    Note over R: Không phân biệt constructor với hàm thường
    R--xS: Báo lỗi sai
```

### Directory Structure Changes
```text
only-one-cli/
├── assets/devenv/linter/
│   ├── [MODIFY] manifest.json
│   └── presets/
│       ├── [MODIFY] README.md
│       └── [MODIFY] clean-code.js
└── test/core/linter/
    └── [MODIFY] presets-and-ssot.test.ts
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: Bỏ qua constructor khi giới hạn tham số [BUGFIX]
- **User Story**: Là lập trình viên NestJS, tôi muốn inject hơn 3 dependency mà không bị báo lỗi lint.
- **Actual Defect Scenario**: `constructor` có 4 tham số bị báo lỗi `max-params`.
  - *Test trường hợp: Bỏ qua constructor, giữ giới hạn cho hàm khác (TC-01)*
  - *Serving Files*:
    - `[TEST]` `test/core/linter/presets-and-ssot.test.ts`
- **Expected Acceptance Scenario**: `constructor` qua lint, còn hàm 4 tham số vẫn bị báo lỗi.
  - *Test trường hợp: Bỏ qua constructor, giữ giới hạn cho hàm khác (TC-01)*
  - *Serving Files*:
    - `[MODIFY]` `assets/devenv/linter/presets/clean-code.js`
    - `[MODIFY]` `assets/devenv/linter/manifest.json`
    - `[MODIFY]` `assets/devenv/linter/presets/README.md`

## Section 3. Test Cases & Verification Matrix

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | `constructor` có 4 tham số bị báo lỗi | `TC-01`, Task 1, Task 2 | 🟢 100% Phủ |
| **`INV-1`** | Mọi dạng hàm khác vẫn bị giới hạn 3 tham số | `TC-01`, Task 1, Task 2 | 🟢 100% Phủ |
| **`INV-2`** | Version preset tăng lên `1.6.0` | `TC-02`, Task 1, Task 2, Task 3 | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `DEF-1`, `INV-1` | Story 1 | `it('TC-01: bỏ qua constructor nhưng vẫn giới hạn 3 tham số cho mọi dạng hàm khác')` | 2 mẫu hợp lệ và 6 mẫu vi phạm | Mẫu hợp lệ 0 lỗi, mỗi mẫu vi phạm 1 lỗi | Unit | `[x]` |
| `TC-02` | `INV-2` | Story 1 | `it('prevents silent Flat Config overwrites for restricted rules and exports sort')` | Metadata của preset `clean-code` | Version là `1.6.0` | Unit | `[x]` |

### Automated Test Execution Commands
- `npx vitest run test/core/linter/presets-and-ssot.test.ts`
- `npx vitest run test/core/linter test/core/assets test/commands/setup`
- `npx eslint test/core/linter/presets-and-ssot.test.ts`
- `npx prettier --check test/core/linter/presets-and-ssot.test.ts`

> **Kết quả trên bản sao của HEAD `ae0dddb`**: trước vá, `TC-01` và `TC-02` đỏ. Sau vá, cả hai xanh.
> Với selector ở `cii-tms-be`, `TC-01` vẫn đỏ vì lọt `const f = function (a, b, c, d) {}`.
> Lệnh thứ hai có 150 test xanh và 3 test đỏ. Cả 3 đã đỏ trước khi vá: 2 test `subagentsVersioning`, 1 test `setup --linter`.

## Section 4. File Changes

### 1. `[MODIFY]` `test/core/linter/presets-and-ssot.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có test nào khóa hành vi giới hạn tham số của preset.
- **Target Symbols / AST Seams**: `describe('Linter Stack Presets & SSOT Rules')`.
- **Invariants**: Test chạy ESLint thật trên preset, không so sánh chuỗi selector.

> **Action**: Thêm `TC-01` và cập nhật version mong đợi.

**Test checklist**
- [x] Đã tái sử dụng fixture/helper hiện có.
- [x] Không lặp lại thiết lập dư thừa.
- [x] Test chỉ bao phủ hành vi lỗi cần vá.
- [x] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Dùng lại file test preset và parser có sẵn.
- **Rejected alternative**: So sánh chuỗi selector. Cách này không phát hiện được dạng hàm bị lọt.

```diff
--- a/test/core/linter/presets-and-ssot.test.ts
+++ b/test/core/linter/presets-and-ssot.test.ts
@@ -1,5 +1,5 @@
 import tsParser from '@typescript-eslint/parser';
-import { RuleTester } from 'eslint';
+import { Linter, RuleTester } from 'eslint';
 import { describe, expect, it } from 'vitest';
 
 import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
@@ -16,6 +16,9 @@ const tsRuleTester = new RuleTester({
     },
 });
 
+const { 'max-params': maxParams = 'off', 'no-restricted-syntax': restrictedSyntax } = presets['clean-code'].rules as Linter.RulesRecord;
+const limitRules: Linter.RulesRecord = { 'max-params': maxParams, 'no-restricted-syntax': restrictedSyntax };
+
 function extractSeverity(entry: unknown): string {
     if (Array.isArray(entry)) return String(entry[0]);
 
@@ -69,7 +72,7 @@ describe('Linter Stack Presets & SSOT Rules', () => {
         expect(presets['design-system'].scopedConfigs.some((c) => 'no-restricted-imports' in c.rules)).toBe(true);
 
         expect(presets['clean-code'].rules).toHaveProperty('func-style', ['error', 'expression']);
-        expect(presets['clean-code'].meta.version).toBe('1.5.0');
+        expect(presets['clean-code'].meta.version).toBe('1.6.0');
         expect(presets['clean-code'].rules).toHaveProperty('no-else-return', 'error');
         expect(presets['clean-code'].rules).toHaveProperty('curly', 'error');
         expect(presets['clean-code'].rules).toHaveProperty('no-lonely-if', 'error');
@@ -190,4 +193,23 @@ describe('Linter Stack Presets & SSOT Rules', () => {
             ],
         });
     });
+
+    it('TC-01: bỏ qua constructor nhưng vẫn giới hạn 3 tham số cho mọi dạng hàm khác', () => {
+        const linter = new Linter();
+        const config = { languageOptions: { parser: tsParser }, rules: limitRules, files: ['**/*.ts'] };
+        const countErrors = (code: string) => linter.verify(code, [config], 'a.ts').length;
+
+        const allowed = ['class A { constructor(private a: X, private b: X, private c: X, private d: X) {} }', 'const f = (a, b, c) => 1;'];
+        const rejected = [
+            'class A { m(a, b, c, d) {} }',
+            'const f = (a, b, c, d) => 1;',
+            'function f(a, b, c, d) {}',
+            'const f = function (a, b, c, d) {};',
+            'const o = { m(a, b, c, d) {} };',
+            'class A { constructor() { run(function (a, b, c, d) {}); } }',
+        ];
+
+        for (const code of allowed) expect(countErrors(code), code).toBe(0);
+        for (const code of rejected) expect(countErrors(code), code).toBe(1);
+    });
 });
```

### 2. `[MODIFY]` `assets/devenv/linter/presets/clean-code.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.
- **Context**: `solidRules` bật `max-params: 3` cho mọi hàm, kể cả `constructor`.
- **Target Symbols / AST Seams**: `cleanCodeRules`, `solidRules`, `cleanCodePreset`.
- **Invariants**: Mọi dạng hàm khác vẫn bị giới hạn 3 tham số.

> **Action**: Thay `max-params` bằng selector loại trừ `constructor` và bỏ `solidRules` rỗng.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Theo hướng `no-restricted-syntax` của bản sửa ở `cii-tms-be`, và dùng `:function` để phủ đủ dạng hàm.
- **Rejected alternative**: Viết custom rule riêng. Một selector đã đủ.

```diff
--- a/assets/devenv/linter/presets/clean-code.js
+++ b/assets/devenv/linter/presets/clean-code.js
@@ -6,7 +6,7 @@ const LODASH_UTIL_MESSAGE =
 export const cleanCodePresetMeta = {
     id: 'presets/clean-code',
     group: 'clean-code',
-    version: '1.5.0',
+    version: '1.6.0',
     requiredPlugins: ['@eslint/js', 'eslint-plugin-sonarjs', 'eslint-config-prettier'],
     description: 'Clean Code, readability control-flow, variable safety, SOLID limits, func-style expression, sonarjs smells, lodash guard, no await in ternary, and no inline fn in return object (100% error)',
 };
@@ -52,13 +52,13 @@ export const cleanCodeRules = {
             selector: 'ReturnStatement > ObjectExpression > Property > FunctionExpression',
             message: 'Không khai báo function inline trong object return. Hãy tách thành hàm có tên trước khi return.',
         },
+        {
+            selector: ':function[params.length>3]:not(MethodDefinition[kind="constructor"] > FunctionExpression)',
+            message: 'Hàm/method có quá nhiều tham số (tối đa 3, không tính constructor). Hãy gom vào object/interface.',
+        },
     ],
 };
 
-export const solidRules = {
-    'max-params': ['error', 3],
-};
-
 export const sonarjsRules = {
     'sonarjs/no-identical-functions': 'error',
     'sonarjs/no-collapsible-if': 'error',
@@ -88,8 +88,8 @@ export const cleanCodeScopedConfigs = [
 
 export const cleanCodePreset = {
     meta: cleanCodePresetMeta,
-    groups: { cleanCode: cleanCodeRules, solid: solidRules, sonarjs: sonarjsRules },
-    rules: { ...cleanCodeRules, ...solidRules, ...sonarjsRules },
+    groups: { cleanCode: cleanCodeRules, sonarjs: sonarjsRules },
+    rules: { ...cleanCodeRules, ...sonarjsRules },
     scopedConfigs: cleanCodeScopedConfigs,
 };
 
```

### 3. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.
- **Context**: Manifest phải khớp version của preset để CLI đề xuất cập nhật.
- **Target Symbols / AST Seams**: `presets/clean-code`.
- **Invariants**: Chỉ đổi version.

> **Action**: Tăng version lên `1.6.0`.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Theo quy ước tăng version sẵn có.
- **Rejected alternative**: Giữ `1.5.0`. Người dùng sẽ khó nhận ra preset đã đổi hành vi.

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -10,7 +10,7 @@
   ],
   "presets": [
     { "id": "presets/typescript", "group": "typescript", "file": "typescript.js", "version": "1.2.0", "requiredPlugins": ["typescript-eslint"], "description": "TypeScript strictness, interface contract preference, shadow/array guards, naming conventions, switch exhaustiveness, and unused code guards" },
-    { "id": "presets/clean-code", "group": "clean-code", "file": "clean-code.js", "version": "1.5.0", "requiredPlugins": ["@eslint/js", "eslint-plugin-sonarjs", "eslint-config-prettier"], "description": "Clean Code, readability control-flow, variable safety, SOLID limits, func-style expression, sonarjs smells, lodash guard, no await in ternary, and no inline fn in return object" },
+    { "id": "presets/clean-code", "group": "clean-code", "file": "clean-code.js", "version": "1.6.0", "requiredPlugins": ["@eslint/js", "eslint-plugin-sonarjs", "eslint-config-prettier"], "description": "Clean Code, readability control-flow, variable safety, SOLID limits, func-style expression, sonarjs smells, lodash guard, no await in ternary, and no inline fn in return object" },
     { "id": "presets/imports", "group": "imports", "file": "imports.js", "version": "1.1.0", "requiredPlugins": ["eslint-plugin-simple-import-sort", "eslint-plugin-import"], "description": "Import organization and duplicate prevention" },
     { "id": "presets/reactjs", "group": "reactjs", "file": "reactjs.js", "version": "1.2.0", "requiredPlugins": ["eslint-plugin-react", "eslint-plugin-react-hooks", "eslint-plugin-react-compiler"], "description": "React, React Hooks, React Compiler, arrow component definition, and JSX key hygiene rules" },
     { "id": "presets/nextjs", "group": "nextjs", "file": "nextjs.js", "version": "1.4.0", "requiredPlugins": ["eslint-config-next", "eslint-plugin-no-relative-import-paths", "eslint-plugin-simple-import-sort"], "description": "Next.js App Router rules extending reactjs preset, alias import paths, FE import groups, default-file function exception, and next-i18next guard" },
```

### 4. `[MODIFY]` `assets/devenv/linter/presets/README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.
- **Context**: README còn mô tả `max-params` áp dụng cho mỗi hàm.
- **Target Symbols / AST Seams**: Mục `2. clean-code.js`.
- **Invariants**: Giữ mô tả của các selector khác.

> **Action**: Gộp mô tả giới hạn tham số vào mục `no-restricted-syntax`.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Sửa tại mục sẵn có.
- **Rejected alternative**: Giữ mục `max-params`. Preset không còn rule này.

```diff
--- a/assets/devenv/linter/presets/README.md
+++ b/assets/devenv/linter/presets/README.md
@@ -178,8 +178,7 @@ type UserStatus = 'active' | 'inactive';
 | `no-nested-ternary` | Cấm toán tử 3 ngôi lồng nhau. |
 | `max-depth` | Giới hạn lồng control flow tối đa `3` tầng. |
 | `max-nested-callbacks` | Giới hạn callback lồng nhau tối đa `3` tầng. |
-| `max-params` | Giới hạn tối đa `3` tham số mỗi hàm. |
-| `no-restricted-syntax` *(lodash + await-in-ternary + inline-fn-in-return)* | Cấm tự viết lại helper `lodash`, cấm `await` trong ternary (`? :`), và cấm khai báo hàm inline trong object `return { ... }`. |
+| `no-restricted-syntax` *(lodash + await-in-ternary + inline-fn-in-return + max-3-params)* | Giới hạn `3` tham số mỗi hàm (trừ `constructor`), cấm tự viết lại helper `lodash`, cấm `await` trong ternary (`? :`), và cấm khai báo hàm inline trong object `return { ... }`. |
 | `sonarjs/no-identical-functions` | Cấm 2 hàm trùng logic giống hệt nhau. |
 | `sonarjs/no-collapsible-if` | Gộp `if` lồng nhau đơn giản thành 1 điều kiện. |
 | `sonarjs/no-duplicated-branches` | Cấm nhánh `if/else` có nội dung trùng hệt nhau. |
@@ -238,23 +237,15 @@ if (!a || !b || !c || !d) return;
 run();
 ```
 
-### `max-params`
-Giới hạn tối đa `3` tham số mỗi hàm.
-```ts
-// ❌
-export function createUser(name: string, email: string, role: string, dept: string) {}
-
-// ✅
-export function createUser(input: ICreateUserInput) {}
-```
-
-### `no-restricted-syntax` *(lodash + await-in-ternary + inline-fn-in-return)*
+### `no-restricted-syntax` *(lodash + await-in-ternary + inline-fn-in-return + max-3-params)*
+Giới hạn tối đa `3` tham số mỗi hàm. Bỏ qua `constructor` vì NestJS dùng nó để inject dependency.
 Cấm tự viết lại helper có sẵn trong `lodash`, cấm `await` trực tiếp trong ternary (`? :`), và cấm khai báo arrow/function inline trong object `return { ... }`.
 ```ts
 // ❌
 const clone = (obj: object) => JSON.parse(JSON.stringify(obj));
 const res = isEdit ? await updateItem() : await createItem();
 return { retryCheck: () => (jobId ? trackJob(jobId) : Promise.resolve()) };
+const createUser = (name: string, email: string, role: string, dept: string) => {};
 
 // ✅
 import { cloneDeep } from 'lodash';
@@ -272,6 +263,8 @@ const retryCheck = async () => {
     await trackJob(jobId);
 };
 return { retryCheck };
+
+const createUser = (input: ICreateUserInput) => {};
 ```
 
 ### `sonarjs/no-identical-functions`
```
