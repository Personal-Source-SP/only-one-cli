---
status: planned
slug: statement-spacing-const-separation
created_at: 2026-12-23T03:07:37.000Z
started_at: ~
completed_at: ~
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Plan: Statement Spacing Const Separation

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/statement-spacing-const-separation` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/devenv/linter/
├── manifest.json                                 [MODIFY]
└── rules/
    ├── README.md                                 [MODIFY]
    └── clean-code/
        └── statement-spacing.js                  [MODIFY]

test/core/linter/
└── rules/
    └── global-new-rules.test.ts                  [MODIFY]
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Kiểm tra block nhiều dòng | `assets/devenv/linter/rules/clean-code/statement-spacing.js:39` | Dùng `stmt?.loc && stmt.loc.end.line > stmt.loc.start.line` để nhận diện node nhiều dòng. |
| Ngoại lệ ưu tiên sớm | `assets/devenv/linter/rules/clean-code/statement-spacing.js:110` | Kiểm tra `immediateDeclUse` và `logBeforeThrow` rồi `return` trước khi xét điều kiện thêm dòng trống. |
| RuleTester cases | `test/core/linter/rules/global-new-rules.test.ts:50` | Dùng `tsRuleTester.run('statement-spacing', statementSpacingRule, { valid, invalid })` kèm `output` cho autofix. |
| Metadata manifest | `assets/devenv/linter/manifest.json:24` | Bump semver minor khi thêm hành vi báo lỗi mới và đồng bộ `description`. |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Tách khai báo biến nhiều dòng và tách cụm khai báo khỏi logic [MODIFY]
- **User Story**: Là một lập trình viên, tôi muốn rule `only-one/statement-spacing` tự động tách các khai báo biến nhiều dòng và tách cụm khai báo biến khỏi đoạn logic phía sau để thân hàm dễ đọc hơn khi review.
- **Before**: Các `const`/`let`/`var` nhiều dòng dính sát nhau và cụm khai báo biến đơn dòng dính sát vào câu lệnh thực thi kế tiếp mà không bị báo lỗi.
- **After**: Rule báo lỗi `missingBlankLine` và tự động chèn 1 dòng trống bằng `eslint --fix`, đồng thời giữ nguyên 2 ngoại lệ (`immediateDeclUse`, `logger-before-throw`) và giữ nguyên việc gom các khai báo biến đơn dòng liên tiếp.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Tách `multiline` declaration & tách declaration sang logic)*:
    - Khi có 2 `const` nhiều dòng dính nhau hoặc `const` đơn dòng đứng trước `const` nhiều dòng (hoặc ngược lại) → báo `missingBlankLine` và autofix chèn 1 dòng trống.
    - Khi có cụm `const`/`let`/`var` đứng trước expression/call không dùng ngay biến vừa khai báo → báo `missingBlankLine` và autofix chèn 1 dòng trống.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/rules/global-new-rules.test.ts`
      - `[MODIFY]` `assets/devenv/linter/rules/clean-code/statement-spacing.js`
      - `[MODIFY]` `assets/devenv/linter/manifest.json`
      - `[MODIFY]` `assets/devenv/linter/rules/README.md`
  - *Scenario 2 (Edge Case — Giữ gom cụm & ngoại lệ ưu tiên)*:
    - Hai `const` đơn dòng liên tiếp → hợp lệ (không chèn dòng trống).
    - `const` nhiều dòng hoặc đơn dòng được dùng ngay ở `if`/`return`/method call liền sau → giữ liền dòng (không chèn dòng trống, xóa nếu thừa).
    - Có comment nằm giữa 2 statement → bỏ qua để không tách comment khỏi code.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/rules/global-new-rules.test.ts`
      - `[MODIFY]` `assets/devenv/linter/rules/clean-code/statement-spacing.js`

```mermaid
flowchart TD
    A["Cap statement lien ke trong BlockStatement"] --> B{"File test hoac delegate declaration-order?"}
    B -->|"Co"| SKIP["Bo qua"]
    B -->|"Khong"| C{"immediateDeclUse hoac logBeforeThrow?"}
    C -->|"Co"| COLLAPSE["Giu lien dong hoac xoa dong trong thua"]
    C -->|"Khong"| D{"Control, return, multiline block, multiline declaration, hoac declaration sang non-declaration?"}
    D -->|"Co"| ADD["Bao missingBlankLine va autofix them 1 dong trong"]
    D -->|"Khong"| KEEP["Giu nguyen (gom cum declaration don dong)"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-5` | Story 1 (Valid) | `statement-spacing` valid single-line const group | `const a = 1;\nconst b = 2;\ndoWork();` có dòng trống trước `doWork()` | Không báo lỗi | Unit | `[ ]` |
| `TC-02` | `AC-3` | Story 1 (Valid) | `statement-spacing` valid multiline const immediate return | `const obj = {\n  a: 1,\n};\nreturn obj;` | Không báo lỗi (giữ liền dòng) | Unit | `[ ]` |
| `TC-03` | `AC-1` | Story 1 (Valid) | `statement-spacing` valid multiline const separated | 2 `const` nhiều dòng cách nhau 1 dòng trống | Không báo lỗi | Unit | `[ ]` |
| `TC-04` | `AC-1` | Story 1 (Invalid) | `statement-spacing` multiline const before single-line const | `const a = {\n  x: 1,\n};\nconst b = 2;` | Báo `missingBlankLine`, autofix chèn 1 dòng trống | Unit | `[ ]` |
| `TC-05` | `AC-1` | Story 1 (Invalid) | `statement-spacing` single-line const before multiline const | `const a = 1;\nconst b = {\n  x: 1,\n};` | Báo `missingBlankLine`, autofix chèn 1 dòng trống | Unit | `[ ]` |
| `TC-06` | `AC-1` | Story 1 (Invalid) | `statement-spacing` adjacent multiline consts | `const a = {\n  x: 1,\n};\nconst b = {\n  y: 2,\n};` | Báo `missingBlankLine`, autofix chèn 1 dòng trống | Unit | `[ ]` |
| `TC-07` | `AC-2` | Story 1 (Invalid) | `statement-spacing` const block before unrelated expression | `const a = 1;\nconst b = 2;\ndoWork();` | Báo `missingBlankLine`, autofix chèn 1 dòng trống trước `doWork()` | Unit | `[ ]` |
| `TC-08` | `AC-3` | Story 1 (Invalid) | `statement-spacing` multiline const immediate return with blank line | `const obj = {\n  a: 1,\n};\n\nreturn obj;` | Báo `blankLineAfterDeclaration`, autofix xóa dòng trống thừa | Unit | `[ ]` |
| `TC-09` | `AC-3` | Story 1 (Valid) | `statement-spacing` comment between const and logic | `const a = 1;\n// note\ndoWork();` | Không báo lỗi, không chèn dòng trống | Unit | `[ ]` |

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Chạy unit test cho `statement-spacing` và presets SSOT
- **Lệnh chạy thử**: `npx vitest run test/core/linter/rules/global-new-rules.test.ts test/core/linter/presets-and-ssot.test.ts`
- **Kết quả kỳ vọng**: Exit code `0`, toàn bộ test case cũ và mới đều PASS (không oscillation autofix).

### Automated Test Execution Commands
- `npx vitest run test/core/linter/rules/global-new-rules.test.ts test/core/linter/presets-and-ssot.test.ts`
- `npx vitest run test/core/linter/`

## Section 4. File Changes

### 1. `[MODIFY]` `test/core/linter/rules/global-new-rules.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: File test hiện chỉ kiểm tra `immediateDeclUse` và `logBeforeThrow` cho `statement-spacing`.
- **Target Symbols / AST Seams**: `describe('Global New & Upgraded ESLint Rules')` → `it('validates global/statement-spacing ...')`.
- **Invariants**: Giữ nguyên toàn bộ test case cũ; mọi ca invalid đều có `output` xác thực autofix.
- **Depends On**: None.

> **Action**: Bổ sung các test case valid và invalid (kèm autofix) cho multiline declaration và declaration-to-logic.

**Test Matrix**
- [ ] Happy Path: Tách `const` nhiều dòng khỏi `const`/statement liền kề và tách cụm `const` đơn dòng khỏi logic phía sau.
- [ ] Boundary / Edge Cases: Giữ gom 2 `const` đơn dòng liên tiếp; giữ comment xen giữa; giữ `const` nhiều dòng dùng ngay ở `return`.
- [ ] Failure / Error Handling: Báo `blankLineAfterDeclaration` khi `const` nhiều dòng dùng ngay ở `return` có dòng trống thừa.

```diff
--- a/test/core/linter/rules/global-new-rules.test.ts
+++ b/test/core/linter/rules/global-new-rules.test.ts
@@ -52,6 +52,10 @@ describe('Global New & Upgraded ESLint Rules', () => {
             valid: [
                 { filename: 'src/a.ts', code: 'function f() {\nconst a = 1;\nreturn a;\n}' },
                 { filename: 'src/a.ts', code: 'function f() {\nconst a = 1;\n\nconst b = a + 1;\nreturn b;\n}' },
+                { filename: 'src/a.ts', code: 'function f() {\nconst a = 1;\nconst b = 2;\n\ndoWork();\n}' },
+                { filename: 'src/a.ts', code: 'function f() {\nconst a = {\n    x: 1,\n};\n\nconst b = {\n    y: 2,\n};\n}' },
+                { filename: 'src/a.ts', code: 'function f() {\nconst obj = {\n    a: 1,\n};\nreturn obj;\n}' },
+                { filename: 'src/a.ts', code: 'function f() {\nconst a = 1;\n// note\ndoWork();\n}' },
                 { filename: 'src/a.ts', code: 'function f() {\nthis.loggerService.warn("dup");\nthrow new Error("dup");\n}' },
             ],
             invalid: [
@@ -79,6 +83,36 @@ describe('Global New & Upgraded ESLint Rules', () => {
                     code: 'function f() {\nthis.loggerService.warn("dup");\n\nthrow new Error("dup");\n}',
                     output: 'function f() {\nthis.loggerService.warn("dup");\nthrow new Error("dup");\n}',
                 },
+                {
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'missingBlankLine' }],
+                    code: 'function f() {\nconst a = {\n    x: 1,\n};\nconst b = 2;\n}',
+                    output: 'function f() {\nconst a = {\n    x: 1,\n};\n\nconst b = 2;\n}',
+                },
+                {
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'missingBlankLine' }],
+                    code: 'function f() {\nconst a = 1;\nconst b = {\n    x: 1,\n};\n}',
+                    output: 'function f() {\nconst a = 1;\n\nconst b = {\n    x: 1,\n};\n}',
+                },
+                {
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'missingBlankLine' }],
+                    code: 'function f() {\nconst a = {\n    x: 1,\n};\nconst b = {\n    y: 2,\n};\n}',
+                    output: 'function f() {\nconst a = {\n    x: 1,\n};\n\nconst b = {\n    y: 2,\n};\n}',
+                },
+                {
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'missingBlankLine' }],
+                    code: 'function f() {\nconst a = 1;\nconst b = 2;\ndoWork();\n}',
+                    output: 'function f() {\nconst a = 1;\nconst b = 2;\n\ndoWork();\n}',
+                },
+                {
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'blankLineAfterDeclaration' }],
+                    code: 'function f() {\nconst obj = {\n    a: 1,\n};\n\nreturn obj;\n}',
+                    output: 'function f() {\nconst obj = {\n    a: 1,\n};\nreturn obj;\n}',
+                },
             ],
         });
     });
```

### 2. `[MODIFY]` `assets/devenv/linter/rules/clean-code/statement-spacing.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Rule `statement-spacing` hiện chưa tách `VariableDeclaration` nhiều dòng và chuyển tiếp từ `VariableDeclaration` sang statement khác.
- **Target Symbols / AST Seams**: `isMultilineVariableDeclaration`, `statementSpacingRule.create` → `BlockStatement`.
- **Invariants**: Giữ nguyên thứ tự early-return của `immediateDeclUse` và `logBeforeThrow`; không sửa logic comment guard (`gap.trim() === ''`).
- **Depends On**: `test/core/linter/rules/global-new-rules.test.ts`.

> **Action**: Thêm helper `isMultilineVariableDeclaration` và mở rộng `needsBlankLine` sau hai ngoại lệ ưu tiên.

```diff
--- a/assets/devenv/linter/rules/clean-code/statement-spacing.js
+++ b/assets/devenv/linter/rules/clean-code/statement-spacing.js
@@ -46,6 +46,11 @@ function isMultilineBlockLike(stmt) {
     );
 }
 
+function isMultilineVariableDeclaration(stmt) {
+    if (stmt?.type !== 'VariableDeclaration' || !stmt?.loc) return false;
+    return stmt.loc.end.line > stmt.loc.start.line;
+}
+
 function isDelegatedToDeclarationOrder(blockNode, filename) {
     const fn = blockNode.parent;
     if (!fn) return false;
@@ -71,7 +76,7 @@ export const statementSpacingRule = {
     meta: {
         type: 'layout',
         docs: {
-            description: 'Unified SSOT statement spacing: require blank lines around control/return blocks while forbidding blank lines after immediate-use declarations and logger-before-throw',
+            description: 'Unified SSOT statement spacing: require blank lines around control/return blocks, multiline declarations, and declaration-to-logic transitions while forbidding blank lines after immediate-use declarations and logger-before-throw',
         },
         fixable: 'whitespace',
         schema: [],
@@ -132,7 +137,10 @@ export const statementSpacingRule = {
                     const needsBlankLine =
                         next.type === 'ReturnStatement' ||
                         CONTROL_TYPES.has(next.type) ||
                         CONTROL_TYPES.has(statement.type) ||
-                        isMultilineBlockLike(statement);
+                        isMultilineBlockLike(statement) ||
+                        isMultilineVariableDeclaration(statement) ||
+                        isMultilineVariableDeclaration(next) ||
+                        (statement.type === 'VariableDeclaration' && next.type !== 'VariableDeclaration');
 
                     if (needsBlankLine && newlineCount < 2 && gap.trim() === '') {
                         const tokenBefore = sourceCode.getTokenBefore(next, { includeComments: true });
```

### 3. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Entry `clean-code/statement-spacing` trong manifest đang ở version `1.2.0` với mô tả cũ.
- **Target Symbols / AST Seams**: `rules[id="clean-code/statement-spacing"]`.
- **Invariants**: Giữ nguyên `defaultSeverity: "error"`, `files`, `exportName`, và toàn bộ entry khác.
- **Depends On**: `assets/devenv/linter/rules/clean-code/statement-spacing.js`.

> **Action**: Nâng version lên `1.3.0` và cập nhật `description` phản ánh tách declaration nhiều dòng và declaration-to-logic.

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -21,7 +21,7 @@
     { "id": "clean-code/async-safety", "ruleName": "async-safety", "group": "clean-code", "file": "clean-code/async-safety.js", "exportName": "asyncSafetyRule", "version": "3.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require awaiting *Async calls (return-await delegated to @typescript-eslint/return-await)" },
     { "id": "clean-code/no-await-in-condition", "ruleName": "no-await-in-condition", "group": "clean-code", "file": "clean-code/no-await-in-condition.js", "exportName": "noAwaitInConditionRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow await directly inside if/while/for/ternary conditions with autofix" },
     { "id": "clean-code/no-plain-comments", "ruleName": "no-plain-comments", "group": "clean-code", "file": "clean-code/no-plain-comments.js", "exportName": "noPlainCommentsRule", "version": "1.2.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow rule-disable directives (eslint-disable*, @ts-ignore, @ts-nocheck, @ts-expect-error, prettier-ignore) and plain comments; allow JSDoc and TODO" },
-    { "id": "clean-code/statement-spacing", "ruleName": "statement-spacing", "group": "clean-code", "file": "clean-code/statement-spacing.js", "exportName": "statementSpacingRule", "version": "1.2.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Unified statement spacing requiring blank lines around control/return blocks while keeping immediate-use declarations (checking if condition only) and logger-before-throw tight" },
+    { "id": "clean-code/statement-spacing", "ruleName": "statement-spacing", "group": "clean-code", "file": "clean-code/statement-spacing.js", "exportName": "statementSpacingRule", "version": "1.3.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Unified statement spacing requiring blank lines around control/return blocks, multiline declarations, and declaration-to-logic transitions while keeping immediate-use declarations and logger-before-throw tight" },
     { "id": "clean-code/prefer-includes", "ruleName": "prefer-includes", "group": "clean-code", "file": "clean-code/prefer-includes.js", "exportName": "preferIncludesRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Autofixable: prefer [...].includes(x) over repeated strict === / !== comparisons on the same subject" },
     { "id": "reactjs/declaration-order", "ruleName": "declaration-order", "group": "reactjs", "file": "reactjs/declaration-order.js", "exportName": "declarationOrderRule", "version": "1.1.0", "files": ["src/app/**/hooks/use*.ts", "src/**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce declaration order and blank lines in React components and page hooks" },
     { "id": "reactjs/icon-button-a11y", "ruleName": "icon-button-a11y", "group": "reactjs", "file": "reactjs/icon-button-a11y.js", "exportName": "iconButtonA11yRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require aria-label, aria-labelledby, or title on icon-only buttons" },
```

### 4. `[MODIFY]` `assets/devenv/linter/rules/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tài liệu `rules/README.md` chưa mô tả hành vi tách khai báo biến nhiều dòng và tách cụm khai báo khỏi logic.
- **Target Symbols / AST Seams**: Bảng mục `## 3. clean-code/` và section `### only-one/statement-spacing`.
- **Invariants**: Giữ nguyên ví dụ `logger` trước `throw` và định dạng Markdown hiện có; không sửa các rule khác.
- **Depends On**: `assets/devenv/linter/rules/clean-code/statement-spacing.js`.

> **Action**: Cập nhật mô tả tóm tắt và bổ sung ví dụ `multiline` `const` cùng cụm `const` → logic cho `only-one/statement-spacing`.

```diff
--- a/assets/devenv/linter/rules/README.md
+++ b/assets/devenv/linter/rules/README.md
@@ -210,7 +210,7 @@
 | `only-one/async-safety` | Bắt buộc `await` các lời gọi `*Async(...)` (`return await` giao cho `@typescript-eslint/return-await`). |
 | `only-one/no-await-in-condition` | Cấm đặt `await` trực tiếp trong `if`/`while`/`for`/ternary (autofix). |
 | `only-one/no-plain-comments` | Cấm comment vô hiệu hóa rule (`eslint-disable*`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, `prettier-ignore`, `biome-ignore`, `oxlint-ignore`) và comment `//` thường; chỉ cho JSDoc, `TODO`, `istanbul`/`c8`. |
-| `only-one/statement-spacing` | Cách dòng trước control/`return`; giữ liền dòng khi biến dùng ngay hoặc `logger.*()` trước `throw`. |
+| `only-one/statement-spacing` | Cách dòng quanh control/`return`, khai báo biến nhiều dòng và chuyển tiếp từ cụm khai báo sang logic; giữ liền dòng khi biến dùng ngay hoặc `logger.*()` trước `throw` (autofix). |
 | `only-one/prefer-includes` | Gộp so sánh `===` (`||`) hoặc `!==` (`&&`) lặp lại trên cùng một biến sang `[...].includes(x)` (autofix, hỗ trợ `minCount`, mặc định `2`). |
 
 ### `only-one/async-safety`
@@ -258,13 +258,34 @@
 ```
 
 ### `only-one/statement-spacing`
+Autofix khoảng cách dòng trong thân hàm (`BlockStatement`):
+- Chừa 1 dòng trống quanh control block (`if`/`for`/`while`/`switch`/`try`), trước `return`, và sau khối block nhiều dòng.
+- Chừa 1 dòng trống quanh khai báo biến nhiều dòng (`const`/`let`/`var`) và khi chuyển từ cụm khai báo sang câu lệnh logic phía sau.
+- Cho phép các khai báo biến đơn dòng liên tiếp đứng sát nhau.
+- Giữ liền dòng (xóa dòng trống thừa) khi biến vừa khai báo được dùng ngay ở `if`/`return`/method call liền sau, hoặc khi gọi `logger.*()` ngay trước `throw`.
+- Bỏ qua file test, comment xen giữa, và nhường component `.tsx` / page hook `use*` cho `only-one/declaration-order`.
+
 ```ts
 // ❌
 this.logger.warn('Duplicate email');
 
 throw new DuplicateEmailError();
 
+const a = 1;
+const b = 2;
+doWork();
+const cfg = {
+    timeout: 5000,
+};
+const label = 'ok';
+
 // ✅
 this.logger.warn('Duplicate email');
 throw new DuplicateEmailError();
+
+const a = 1;
+const b = 2;
+
+doWork();
+
+const cfg = {
+    timeout: 5000,
+};
+
+const label = 'ok';
 ```
 
 ### `only-one/prefer-includes`
```
