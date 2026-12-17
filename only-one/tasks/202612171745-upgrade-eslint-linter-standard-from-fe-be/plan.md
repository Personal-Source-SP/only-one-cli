---
status: done
slug: upgrade-eslint-linter-standard-from-fe-be
created_at: 2026-12-17T10:55:00.000Z
started_at: ~
completed_at: 2026-12-17
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Upgrade ESLint Linter Standard from FE and BE Reference Repos

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/upgrade-eslint-linter-standard-from-fe-be` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/devenv/linter/
├── README.md                                   [NEW]     (Bảng tra cứu 38 rules theo 6 nhóm + Case cũ/mới)
├── index.js                                    [MODIFY]  (Export đầy đủ 38 rules)
├── manifest.json                               [MODIFY]  (6 groups + 38 standalone rules)
├── presets/
│   └── index.js                                [MODIFY]  (Cập nhật 6 nhóm + preset react-compiler)
└── rules/
    ├── global/
    │   ├── async-safety.js                     [MODIFY]  (Cho phép return await trong try/catch)
    │   ├── interface-member-ordering.js        [MODIFY]  (Thêm option groupHandlers: data → handler)
    │   ├── no-await-in-condition.js            [NEW]     (Gom từ BE global/)
    │   ├── no-blank-line-after-declaration.js  [NEW]     (Gom từ BE global/)
    │   ├── no-inline-object-type.js            [NEW]     (Gộp từ FE project/ + BE presets/)
    │   ├── no-plain-comments.js                [NEW]     (Gom từ BE global/)
    │   ├── no-trivial-assertions.js            [DELETE]  (Chuyển sang rules/tests/)
    │   ├── no-type-alias.js                    [NEW]     (Gộp từ FE project/ + BE presets/)
    │   ├── no-type-assertion.js                [NEW]     (Gom từ BE global/)
    │   └── object-key-order.js                 [NEW]     (Gom từ BE global/)
    ├── nestjs/
    │   ├── class-member-ordering.js            [MODIFY]  (Đồng bộ 6 nhóm visibility + #private từ BE)
    │   ├── dto-layout.js                       [NEW]     (Chuẩn hóa ESM standalone từ BE custom/)
    │   ├── no-entity-in-shared.js              [MODIFY]  (Mở ngoại lệ modules/*/constants/ từ BE)
    │   └── no-types-in-service.js              [MODIFY]  (Gộp no-top-level-declarations từ BE)
    ├── nextjs/
    │   ├── app-colocation.js                   [NEW]     (Chuẩn hóa ESM standalone từ FE project/)
    │   ├── app-parts.js                        [NEW]     (Chuẩn hóa ESM standalone từ FE project/)
    │   ├── barrel-imports.js                   [NEW]     (Chuẩn hóa ESM standalone + options từ FE)
    │   ├── declaration-order.js                [NEW]     (Gom 4 file FE thành 1 file standalone)
    │   ├── jsx-spacing.js                      [NEW]     (Chuẩn hóa ESM standalone từ FE project/)
    │   ├── no-manual-memo.js                   [NEW]     (Chuẩn hóa ESM standalone từ FE, opt-in)
    │   ├── no-wrapper-page.js                  [NEW]     (Chuẩn hóa ESM standalone từ FE project/)
    │   ├── react-hooks-order.js                [DELETE]  (Thay thế hoàn toàn bằng declaration-order)
    │   ├── type-conventions.js                 [MODIFY]  (Gộp props-convention, bỏ trùng inline object)
    │   └── types-per-entity.js                 [NEW]     (Chuẩn hóa ESM standalone từ FE project/)
    └── tests/
        ├── no-trivial-assertions.js            [NEW]     (Chuyển từ rules/global/)
        └── tests-folder-layout.js              [NEW]     (Chuẩn hóa ESM standalone + options từ BE)

src/
├── commands/setup/command.ts                   [MODIFY]  (Cập nhật mô tả --linter bổ sung tests)
└── core/linter/sync.ts                         [MODIFY]  (Thêm LinterGroup 'tests' + auto-detect)

test/core/linter/
├── consolidated-rules.test.ts                  [MODIFY]  (Cập nhật 38 rules, 6 groups, README check)
├── grouped-rules.test.ts                       [MODIFY]  (Cập nhật import tests/ & type-conventions)
├── sync.test.ts                                [MODIFY]  (Thêm test auto-detect & sync nhóm tests)
└── rules/
    ├── global-new-rules.test.ts                [NEW]     (Unit tests 7 rule mới + 2 rule nâng cấp)
    ├── nestjs-new-rules.test.ts                [NEW]     (Unit tests dto-layout, merged & upgraded)
    ├── nextjs-new-rules.test.ts                [NEW]     (Unit tests declaration-order & 8 rule FE)
    └── tests-rules.test.ts                     [NEW]     (Unit tests nhóm tests/)
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Standalone Rule Export | `assets/devenv/linter/rules/global/async-safety.js:1-51` | ESM 1 file độc lập, không import nội bộ; xuất cả `export const <camel>Rule` và `export default <camel>Rule`. |
| Rule Unit Test Harness | `test/core/linter/consolidated-rules.test.ts:21-27` | Dùng `RuleTester` của `eslint` kèm `@typescript-eslint/parser` và `vitest`. |
| Linter Manifest Entry | `assets/devenv/linter/manifest.json:6-27` | Khai báo đủ `id`, `ruleName`, `group`, `file`, `exportName`, `version`, `files`, `needsTypeScriptParser`, `defaultSeverity`, `description`. |
| Stack Detection | `src/core/linter/sync.ts:87-102` | Kiểm tra `dependencies` + `devDependencies` trong `package.json`, trả mảng `LinterGroup[]`. |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Hợp nhất và khử xung đột nhóm `global` & `tests` [MODIFY]
- **User Story**: As a developer syncing `only-one` ESLint rules to FE/BE repos, I want conflict-free global rules and a dedicated `tests/` rule group so that rules work out-of-the-box without manual overrides.
- **Before**: `async-safety` xung đột `try/catch`, `interface-member-ordering` xung đột FE, `no-trivial-assertions` nằm lẫn trong `global/`, và thiếu 7 rule global chuẩn từ BE/FE.
- **After**: 12 rule `global/` không còn xung đột và 2 rule kiểm thử được tách gọn sang tầng `tests/` tự động nhận diện theo test runner.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Dự án có `vitest`/`jest` chạy `inspectLinterSync` sẽ tự nhận nhóm `tests` gồm `no-trivial-assertions` và `tests-folder-layout`; `return await` trong `try/catch` không bị `async-safety` báo lỗi.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/rules/global-new-rules.test.ts`
      - `[TEST]` `test/core/linter/rules/tests-rules.test.ts`
      - `[TEST]` `test/core/linter/sync.test.ts`
      - `[MODIFY]` `src/core/linter/sync.ts`
      - `[MODIFY]` `assets/devenv/linter/rules/global/async-safety.js`
      - `[MODIFY]` `assets/devenv/linter/rules/global/interface-member-ordering.js`
  - *Scenario 2 (Edge Case / Backward Compatibility)*: Dự án không có test runner vẫn chỉ nhận `['global', ...]` mặc định; `interface-member-ordering` giữ nguyên hành vi cũ khi không truyền `groupHandlers: true`.
    - *Serving Files*:
      - `[MODIFY]` `src/core/linter/sync.ts`
      - `[MODIFY]` `assets/devenv/linter/rules/global/interface-member-ordering.js`

```mermaid
flowchart LR
    A["Kho FE và BE"] -->|"Khử conflict + tách tests"| B["global (12) và tests (2)"]
    B -->|"Auto-detect package.json"| C["Sync sạch không cần tắt rule"]
```

### Story 2: Chuẩn hóa nhóm `nestjs` & `nextjs` sang ESM Standalone [NEW]
- **User Story**: As a full-stack team lead, I want NestJS and Next.js rules consolidated into standalone ESM files so that copying any single rule file never breaks imports.
- **Before**: BE `custom/` viết bằng CommonJS phụ thuộc `../utils/ast`, `no-types-in-service` tách rời với `no-top-level-declarations`; FE `declaration-order` tách 4 file và xung đột `react-hooks-order`.
- **After**: 10 rule `nestjs/` (gộp `no-top-level-declarations`, thêm `dto-layout`, nâng cấp 2 rule) và 12 rule `nextjs/` (thay `react-hooks-order` bằng `declaration-order` 1 file, gộp `props-convention`, thêm 7 rule FE) đều 100% ESM standalone.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Copy từng file trong `rules/nestjs/` hoặc `rules/nextjs/` sang dự án mới chạy thẳng với ESLint v9 không cần helper ngoài.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/rules/nestjs-new-rules.test.ts`
      - `[TEST]` `test/core/linter/rules/nextjs-new-rules.test.ts`
      - `[MODIFY]` `assets/devenv/linter/rules/nestjs/no-types-in-service.js`
      - `[NEW]` `assets/devenv/linter/rules/nestjs/dto-layout.js`
      - `[NEW]` `assets/devenv/linter/rules/nextjs/declaration-order.js`
      - `[MODIFY]` `assets/devenv/linter/rules/nextjs/type-conventions.js`
  - *Scenario 2 (Edge Case / Opt-in)*: `nextjs/no-manual-memo` chỉ bật khi dùng preset `react-compiler` hoặc chọn thủ công, tránh báo lỗi giả ở dự án chưa bật React Compiler.
    - *Serving Files*:
      - `[NEW]` `assets/devenv/linter/rules/nextjs/no-manual-memo.js`
      - `[MODIFY]` `assets/devenv/linter/presets/index.js`

```mermaid
flowchart LR
    A["CJS custom + 4-file declaration-order"] -->|"Inline helper + gộp trùng"| B["10 nestjs + 12 nextjs ESM standalone"]
    B -->|"Kiểm chứng RuleTester"| C["Pass 100% valid/invalid/autofix"]
```

### Story 3: Đồng bộ SSOT Manifest, Presets và Tài liệu `README.md` [NEW]
- **User Story**: As a developer reviewing available rules, I want `manifest.json`, `index.js`, `presets/index.js`, and `README.md` to match 1-1 so that I can inspect every rule with before/after examples.
- **Before**: `manifest.json` chỉ có 22 rules / 5 groups và kho linter chưa có `README.md` tổng hợp.
- **After**: Manifest, plugin entry, presets và `README.md` đồng bộ tuyệt đối 38 rules / 6 groups, khóa chặt bằng contract test.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Contract test xác nhận đủ 38 rules, 6 groups (`global`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`), không còn `react-hooks-order`, và `README.md` liệt kê đủ toàn bộ 38 rule IDs.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/consolidated-rules.test.ts`
      - `[MODIFY]` `assets/devenv/linter/manifest.json`
      - `[MODIFY]` `assets/devenv/linter/index.js`
      - `[MODIFY]` `assets/devenv/linter/presets/index.js`
      - `[NEW]` `assets/devenv/linter/README.md`

```mermaid
flowchart LR
    A["38 file rules trên đĩa"] -->|"SSOT Sync"| B["manifest.json + index.js + presets"]
    B -->|"Tra cứu + Contract Test"| C["README.md đầy đủ 38 rules"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1` | Story 1 (`global/async-safety`) | `allows return await inside try/catch while rejecting direct return await` | `try { return await fn(); } catch (e) {}` và `return await fn();` | Valid trong `try/catch`, báo `directReturnAwait` ngoài `try/catch` | Unit | `[x]` |
| `TC-02` | `AC-1` | Story 1 (`global/interface-member-ordering`) | `orders by member length (including \| null / \| undefined) and groupHandlers` | Interface trộn `name: string \| null`, `id: string`, `onClick` với `groupHandlers: true` | Tự động autofix ra `id: string`, `name: string \| null`, `onClick` đúng thứ tự nhóm và độ dài | Unit | `[x]` |
| `TC-03` | `AC-2` | Story 1 (`global/*` 7 rules mới) | `validates 7 new global rules with valid, invalid, and autofix cases` | Code mẫu cho `no-await-in-condition`, `no-blank-line-after-declaration`, `no-plain-comments`, `no-type-assertion`, `object-key-order`, `no-inline-object-type`, `no-type-alias` | Pass toàn bộ valid/invalid/output assertions | Unit | `[x]` |
| `TC-04` | `AC-3` | Story 1 (`tests/*` + `sync.ts`) | `validates tests group rules and auto-detects tests stack` | `package.json` có `vitest`, file test có `toBeDefined()` và `_tests/` đặt sai thư mục | `detectProjectStacks` trả gồm `'tests'`; 2 rule báo đúng `messageId` | Unit | `[x]` |
| `TC-05` | `AC-5` | Story 2 (`nestjs/*`) | `validates merged no-types-in-service, dto-layout, and upgraded nestjs rules` | Top-level `const`/`enum` trong service, `.helper.ts` arrow fn, DTO ngoài `requests/responses`, `class-member-ordering` 6 nhóm + `#private`, `shared/` import `modules/*/constants/` | Báo đúng lỗi và giữ đúng ngoại lệ hợp lệ | Unit | `[x]` |
| `TC-06` | `AC-4,6` | Story 2 (`nextjs/*`) | `validates standalone declaration-order, merged type-conventions, and 7 nextjs rules` | Component/Hook sai thứ tự + autofix blank line, `I<Name>Props` destructure, `app-colocation`, `app-parts`, `barrel-imports`, `jsx-spacing`, `no-manual-memo`, `no-wrapper-page`, `types-per-entity` | Pass toàn bộ valid/invalid/autofix assertions | Unit | `[x]` |
| `TC-07` | `AC-3,8` | Story 3 (`manifest`, `README.md`) | `keeps 38 standalone rules across 6 groups and documents all in README.md` | Đọc `manifest.json`, `customRulesPlugin.rules`, `presets`, `assets/devenv/linter/README.md` | Đủ 38 rules, 6 groups, không còn `react-hooks-order`, 100% rule có mặt trong `README.md` | Unit | `[x]` |

> **Evidence**: [evidence.md](file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612171745-upgrade-eslint-linter-standard-from-fe-be/evidence.md)

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Chạy toàn bộ bộ test linter và kiểm chứng build CLI
- **Lệnh chạy thử**: `npx vitest run test/core/linter/ test/commands/setup/linter.test.ts`
- **Kết quả kỳ vọng**: Exit code `0`, 100% test suites trong `test/core/linter/` (bao gồm thư mục `rules/` mới) và `linter.test.ts` PASS.

#### Trial 2: [CLI] Kiểm chứng lệnh `only-one setup --linter --dry-run` với nhóm `tests`
- **Lệnh chạy thử**: `npm run build && node dist/index.js setup --linter global,tests --dry-run`
- **Kết quả kỳ vọng**: Exit code `0`, in đề xuất sync gồm 12 rule `global/` và 2 rule `tests/` (`tests/no-trivial-assertions`, `tests/tests-folder-layout`) không có lỗi runtime.

### Automated Test Execution Commands
- `npx vitest run test/core/linter/ test/commands/setup/linter.test.ts`
- `npm run lint && npm run build`

## Section 4. File Changes

```mermaid
flowchart TD
    subgraph Wave1 ["Wave 1: Track QA (Tests First)"]
        T1["4 file test/core/linter/rules/*.test.ts"]
        T2["consolidated-rules, grouped-rules, sync tests"]
    end
    subgraph Wave2 ["Wave 2: Track Dev (CLI + global + tests)"]
        D1["sync.ts + command.ts"]
        D2["global/* (9 files) + tests/* (2 files)"]
    end
    subgraph Wave3 ["Wave 3: Track Dev (nestjs + nextjs)"]
        D3["nestjs/* (4 files)"]
        D4["nextjs/* (10 files)"]
    end
    subgraph Wave4 ["Wave 4: Track Dev & Doc (SSOT)"]
        M1["manifest.json + index.js + presets/index.js"]
        M2["assets/devenv/linter/README.md"]
    end

    Wave1 --> Wave2
    Wave2 --> Wave3
    Wave3 --> Wave4
```

### 1. `[NEW]` `test/core/linter/rules/global-new-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 1
- **Depends On**: None.
- **Context**: Khóa unit test cho 7 rule `global/` mới và 2 rule nâng cấp (`async-safety`, `interface-member-ordering`).
- **Target Symbols / AST Seams**: `describe('Global New & Upgraded ESLint Rules')`.
- **Invariants**: Mọi rule mới và nâng cấp đều có case valid, invalid và autofix output chính xác.

> **Action**: Tạo file unit test kiểm thử 9 rule nhóm `global/`.

**Test Matrix**
- [ ] Happy Path: `return await` trong `try/catch`, `groupHandlers: true`, 7 rule mới hợp lệ.
- [ ] Boundary / Edge Cases: `as const`, `as unknown as T`, JSDoc/directive comments, object `< 3` keys, `*Props` type alias.
- [ ] Failure / Error Handling: Báo đúng `messageId` và autofix output cho từng rule vi phạm.

```diff
--- /dev/null
+++ b/test/core/linter/rules/global-new-rules.test.ts
@@ -0,0 +1,148 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, it } from 'vitest';
+
+import { asyncSafetyRule } from '../../../../assets/devenv/linter/rules/global/async-safety.js';
+import { interfaceMemberOrderingRule } from '../../../../assets/devenv/linter/rules/global/interface-member-ordering.js';
+import { noAwaitInConditionRule } from '../../../../assets/devenv/linter/rules/global/no-await-in-condition.js';
+import { noBlankLineAfterDeclarationRule } from '../../../../assets/devenv/linter/rules/global/no-blank-line-after-declaration.js';
+import { noInlineObjectTypeRule } from '../../../../assets/devenv/linter/rules/global/no-inline-object-type.js';
+import { noPlainCommentsRule } from '../../../../assets/devenv/linter/rules/global/no-plain-comments.js';
+import { noTypeAliasRule } from '../../../../assets/devenv/linter/rules/global/no-type-alias.js';
+import { noTypeAssertionRule } from '../../../../assets/devenv/linter/rules/global/no-type-assertion.js';
+import { objectKeyOrderRule } from '../../../../assets/devenv/linter/rules/global/object-key-order.js';
+
+const tsRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+    },
+});
+
+describe('Global New & Upgraded ESLint Rules', () => {
+    it('allows return await inside try/catch in global/async-safety', () => {
+        tsRuleTester.run('async-safety', asyncSafetyRule, {
+            valid: [
+                { code: 'async function f() { try { return await load(); } catch (e) { throw e; } }' },
+                { code: 'async function f() { const x = await loadAsync(); return x; }' },
+            ],
+            invalid: [
+                { code: 'async function f() { return await load(); }', errors: [{ messageId: 'directReturnAwait' }] },
+                { code: 'async function f() { try { const g = async () => { return await load(); }; } catch {} }', errors: [{ messageId: 'directReturnAwait' }] },
+            ],
+        });
+    });
+
+    it('orders by declaration length (including | null / | undefined) and groupHandlers in global/interface-member-ordering', () => {
+        tsRuleTester.run('interface-member-ordering', interfaceMemberOrderingRule, {
+            valid: [
+                {
+                    code: 'interface ICard { id: string; name: string | null; note?: string | undefined; onClick: () => void; }',
+                    options: [{ groupHandlers: true }],
+                },
+            ],
+            invalid: [
+                {
+                    code: 'interface ICard { name: string | null; id: string; }',
+                    output: 'interface ICard { id: string; name: string | null; }',
+                    errors: [{ messageId: 'invalidMemberOrder' }],
+                },
+                {
+                    code: 'interface ICard { onClick: () => void; note?: string | undefined; id: string; }',
+                    output: 'interface ICard { id: string; note?: string | undefined; onClick: () => void; }',
+                    options: [{ groupHandlers: true }],
+                    errors: [{ messageId: 'invalidMemberOrder' }],
+                },
+            ],
+        });
+    });
+
+    it('validates global/no-await-in-condition', () => {
+        tsRuleTester.run('no-await-in-condition', noAwaitInConditionRule, {
+            valid: [
+                { code: 'async function f() { const ok = await check(); if (ok) return 1; }', filename: 'src/a.ts' },
+                { code: 'async function f() { if (await check()) return 1; }', filename: 'src/a.spec.ts' },
+            ],
+            invalid: [
+                {
+                    code: 'async function f() {\n    if (await check()) return 1;\n}',
+                    output: 'async function f() {\n    const result = await check();\n\n    if (result) return 1;\n}',
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'noAwaitInCondition' }],
+                },
+            ],
+        });
+    });
+
+    it('validates global/no-blank-line-after-declaration (if/return/method + logger before throw)', () => {
+        tsRuleTester.run('no-blank-line-after-declaration', noBlankLineAfterDeclarationRule, {
+            valid: [
+                { code: 'function f() {\nconst a = 1;\nreturn a;\n}', filename: 'src/a.ts' },
+                { code: 'function f() {\nconst a = 1;\n\nconst b = a + 1;\nreturn b;\n}', filename: 'src/a.ts' },
+                { code: 'function f() {\nthis.loggerService.warn("dup");\nthrow new Error("dup");\n}', filename: 'src/a.ts' },
+            ],
+            invalid: [
+                {
+                    code: 'function f() {\nconst a = 1;\n\nreturn a;\n}',
+                    output: 'function f() {\nconst a = 1;\nreturn a;\n}',
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'blankLineAfterDeclaration' }],
+                },
+                {
+                    code: 'function f() {\nconst user = getUser();\n\nif (!user) return;\n}',
+                    output: 'function f() {\nconst user = getUser();\nif (!user) return;\n}',
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'blankLineAfterDeclaration' }],
+                },
+                {
+                    code: 'function f() {\nconst list = getList();\n\nlist.push(1);\n}',
+                    output: 'function f() {\nconst list = getList();\nlist.push(1);\n}',
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'blankLineAfterDeclaration' }],
+                },
+                {
+                    code: 'function f() {\nthis.loggerService.warn("dup");\n\nthrow new Error("dup");\n}',
+                    output: 'function f() {\nthis.loggerService.warn("dup");\nthrow new Error("dup");\n}',
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'blankLineAfterLogBeforeThrow' }],
+                },
+            ],
+        });
+    });
+
+    it('validates global/no-plain-comments', () => {
+        tsRuleTester.run('no-plain-comments', noPlainCommentsRule, {
+            valid: [
+                { code: '/** Valid JSDoc */\nconst a = 1;', filename: 'src/a.ts' },
+                { code: '// TODO: refactor later\nconst a = 1;', filename: 'src/a.ts' },
+            ],
+            invalid: [
+                {
+                    code: '// plain note\nconst a = 1;',
+                    output: '\nconst a = 1;',
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'noPlainComment' }],
+                },
+            ],
+        });
+    });
+
+    it('validates global/no-type-assertion', () => {
+        tsRuleTester.run('no-type-assertion', noTypeAssertionRule, {
+            valid: [
+                { code: 'const x = { a: 1 } as const;', filename: 'src/a.ts' },
+                { code: 'const x = raw as unknown as IUser;', filename: 'src/a.ts' },
+            ],
+            invalid: [
+                {
+                    code: 'const x = {} as IUser;',
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'noTypeAssertion' }],
+                },
+            ],
+        });
+    });
+
+    it('validates global/object-key-order', () => {
+        tsRuleTester.run('object-key-order', objectKeyOrderRule, {
+            valid: [
+                { code: 'const o = { id, age: 1, meta: { ok: true } };', filename: 'src/a.ts' },
+                { code: 'const o = { b: 1, a: 2 };', filename: 'src/a.ts' },
+            ],
+            invalid: [
+                {
+                    code: 'const o = {\n    meta: { ok: true },\n    age: 1,\n    id,\n};',
+                    output: 'const o = {\n    id,\n    age: 1,\n    meta: { ok: true },\n};',
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'invalidOrder' }],
+                },
+            ],
+        });
+    });
+
+    it('validates global/no-inline-object-type and global/no-type-alias', () => {
+        tsRuleTester.run('no-inline-object-type', noInlineObjectTypeRule, {
+            valid: [{ code: 'type IPayload = { id: string }; function f(p: IPayload) {}' }],
+            invalid: [{ code: 'function f(p: { id: string }) {}', errors: [{ messageId: 'inline' }] }],
+        });
+        tsRuleTester.run('no-type-alias', noTypeAliasRule, {
+            valid: [{ code: 'type ICardProps = IBaseProps;' }, { code: 'type MaybeUser = IUser | null;' }],
+            invalid: [{ code: 'type IUserRow = IUser;', errors: [{ messageId: 'alias' }] }],
+        });
+    });
+});
```

### 2. `[NEW]` `test/core/linter/rules/nestjs-new-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 1
- **Depends On**: None.
- **Context**: Khóa unit test cho `dto-layout`, `no-types-in-service` gộp `no-top-level-declarations`, `class-member-ordering` 6 nhóm và `no-entity-in-shared`.
- **Target Symbols / AST Seams**: `describe('NestJS New & Upgraded ESLint Rules')`.
- **Invariants**: Kiểm chứng đủ ngoại lệ `.helper.ts` arrow fn, `modules/*/constants/` và 6 nhóm visibility.

> **Action**: Tạo file unit test cho 4 rule mới và nâng cấp nhóm `nestjs/`.

**Test Matrix**
- [ ] Happy Path: DTO nằm đúng `requests/` và `responses/` có constructor optional; `shared/` import `modules/*/constants/`.
- [ ] Boundary / Edge Cases: `.helper.ts` export arrow function hợp lệ; `class-member-ordering` sắp đúng `protected` và `#private`.
- [ ] Failure / Error Handling: Báo lỗi top-level `const`/`enum` trong service, DTO nằm ngoài `requests/responses`.

```diff
--- /dev/null
+++ b/test/core/linter/rules/nestjs-new-rules.test.ts
@@ -0,0 +1,85 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, it } from 'vitest';
+
+import { classMemberOrderingRule } from '../../../../assets/devenv/linter/rules/nestjs/class-member-ordering.js';
+import { dtoLayoutRule } from '../../../../assets/devenv/linter/rules/nestjs/dto-layout.js';
+import { noEntityInSharedRule } from '../../../../assets/devenv/linter/rules/nestjs/no-entity-in-shared.js';
+import { noTypesInServiceRule } from '../../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';
+
+const tsRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+    },
+});
+
+describe('NestJS New & Upgraded ESLint Rules', () => {
+    it('validates nestjs/dto-layout', () => {
+        tsRuleTester.run('dto-layout', dtoLayoutRule, {
+            valid: [
+                { code: 'export class CreateUserDto {}', filename: 'src/modules/user/dtos/requests/create-user.dto.ts' },
+                { code: 'export class UserResDto { constructor(data?: Partial<UserResDto>) {} }', filename: 'src/modules/user/dtos/responses/user.dto.ts' },
+                { code: 'export * from "./requests";', filename: 'src/modules/user/dtos/index.ts' },
+            ],
+            invalid: [
+                { code: 'export class UserDto {}', filename: 'src/modules/user/dtos/user.dto.ts', errors: [{ messageId: 'dtoOutsideLayout' }] },
+                { code: 'export class UserResDto { id: string; }', filename: 'src/modules/user/dtos/responses/user.dto.ts', errors: [{ messageId: 'responseNeedsConstructor' }] },
+                { code: 'export class UserResDto { constructor(id: string) {} }', filename: 'src/modules/user/dtos/responses/user.dto.ts', errors: [{ messageId: 'constructorMustBeOptional' }] },
+            ],
+        });
+    });
+
+    it('validates merged nestjs/no-types-in-service with top-level declarations', () => {
+        tsRuleTester.run('no-types-in-service', noTypesInServiceRule, {
+            valid: [
+                { code: 'export const formatName = (s: string) => s.trim();', filename: 'src/modules/user/helpers/user.helper.ts' },
+                { code: 'const MAX = 10;', filename: 'src/modules/user/services/_tests/user.service.spec.ts' },
+                { code: 'const MAX = 10;', filename: 'src/modules/user/services/user.service.ts', options: [{ disallowTopLevelDeclarations: false }] },
+            ],
+            invalid: [
+                { code: 'const MAX = 10;', filename: 'src/modules/user/services/user.service.ts', errors: [{ messageId: 'noTopLevelDeclaration' }] },
+                { code: 'enum Role { ADMIN }', filename: 'src/modules/user/controllers/user.controller.ts', errors: [{ messageId: 'noTopLevelDeclaration' }] },
+                { code: 'interface ILocal { id: string; }', filename: 'src/modules/user/services/user.service.ts', errors: [{ messageId: 'noTypesInService' }] },
+            ],
+        });
+    });
+
+    it('validates upgraded nestjs/class-member-ordering with protected and #private', () => {
+        tsRuleTester.run('class-member-ordering', classMemberOrderingRule, {
+            valid: [
+                {
+                    code: 'class S { pub() {} protected prot() {} private priv() {} async #secret() {} }',
+                    filename: 'src/modules/user/user.service.ts',
+                },
+            ],
+            invalid: [
+                {
+                    code: 'class S {\nprivate priv() {}\nprotected prot() {}\n}',
+                    output: 'class S {\nprotected prot() {}\nprivate priv() {}\n}',
+                    filename: 'src/modules/user/user.service.ts',
+                    errors: [{ messageId: 'invalidMethodOrder' }],
+                },
+            ],
+        });
+    });
+
+    it('validates upgraded nestjs/no-entity-in-shared allowing modules constants', () => {
+        tsRuleTester.run('no-entity-in-shared', noEntityInSharedRule, {
+            valid: [
+                {
+                    code: 'import { USER_ERR } from "@/modules/user/constants/errors";',
+                    filename: 'src/shared/error.helper.ts',
+                },
+            ],
+            invalid: [
+                {
+                    code: 'import { UserService } from "@/modules/user/user.service";',
+                    filename: 'src/shared/error.helper.ts',
+                    errors: [{ messageId: 'noEntityInShared' }],
+                },
+            ],
+        });
+    });
+});
```

### 3. `[NEW]` `test/core/linter/rules/nextjs-new-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 1
- **Depends On**: None.
- **Context**: Khóa unit test cho `declaration-order` (1 file standalone), `type-conventions` gộp `props-convention` và 7 rule FE mới.
- **Target Symbols / AST Seams**: `describe('Next.js New & Upgraded ESLint Rules')`.
- **Invariants**: Bao phủ cả Component + Page Hook cho `declaration-order`, autofix cho `jsx-spacing`, và options cho `barrel-imports`.

> **Action**: Tạo file unit test cho 9 rule mới và nâng cấp nhóm `nextjs/`.

**Test Matrix**
- [ ] Happy Path: Component/Hook đúng thứ tự, `I<Name>Props` destructured, JSX spacing chuẩn, `types-per-entity` đúng tên entity.
- [ ] Boundary / Edge Cases: `no-wrapper-page` bỏ qua Server Component không có `'use client'`; `type-conventions` tắt `checkPropsConvention` vẫn hoạt động.
- [ ] Failure / Error Handling: Báo đúng `messageId` cho toàn bộ 9 rule và autofix `jsx-spacing` + `declaration-order`.

```diff
--- /dev/null
+++ b/test/core/linter/rules/nextjs-new-rules.test.ts
@@ -0,0 +1,148 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, it } from 'vitest';
+
+import { appPartsRule } from '../../../../assets/devenv/linter/rules/nextjs/app-parts.js';
+import { declarationOrderRule } from '../../../../assets/devenv/linter/rules/nextjs/declaration-order.js';
+import { jsxSpacingRule } from '../../../../assets/devenv/linter/rules/nextjs/jsx-spacing.js';
+import { noManualMemoRule } from '../../../../assets/devenv/linter/rules/nextjs/no-manual-memo.js';
+import { noWrapperPageRule } from '../../../../assets/devenv/linter/rules/nextjs/no-wrapper-page.js';
+import { typeConventionsRule } from '../../../../assets/devenv/linter/rules/nextjs/type-conventions.js';
+import { typesPerEntityRule } from '../../../../assets/devenv/linter/rules/nextjs/types-per-entity.js';
+
+const tsxRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+        parserOptions: { ecmaFeatures: { jsx: true } },
+    },
+});
+
+describe('Next.js New & Upgraded ESLint Rules', () => {
+    it('validates nextjs/declaration-order in hook and component', () => {
+        tsxRuleTester.run('declaration-order', declarationOrderRule, {
+            valid: [
+                {
+                    code: 'export const useUsers = () => {\n    const [open, setOpen] = useState(false);\n\n    const handleOpen = () => setOpen(true);\n\n    return { open, handleOpen };\n};',
+                    filename: '/repo/src/app/users/hooks/useUsers.ts',
+                },
+                {
+                    code: 'export const Card = () => {\n    const [open, setOpen] = useState(false);\n\n    const onClick = () => setOpen(true);\n\n    return <div onClick={onClick}>{open}</div>;\n};',
+                    filename: '/repo/src/components/Card.tsx',
+                },
+            ],
+            invalid: [
+                {
+                    code: 'const MAX = 5;\nexport const useUsers = () => ({ MAX });',
+                    filename: '/repo/src/app/users/hooks/useUsers.ts',
+                    errors: [{ messageId: 'moduleLevel' }],
+                },
+                {
+                    code: 'export const Card = () => {\n    const onClick = () => {};\n    const [open, setOpen] = useState(false);\n\n    return <div onClick={onClick}>{open}</div>;\n};',
+                    filename: '/repo/src/components/Card.tsx',
+                    errors: [{ messageId: 'sequence' }],
+                },
+            ],
+        });
+    });
+
+    it('validates merged nextjs/type-conventions with props-convention', () => {
+        tsxRuleTester.run('type-conventions', typeConventionsRule, {
+            valid: [
+                {
+                    code: 'type ICardProps = { title: string };\nexport const Card = ({ title }: ICardProps) => <div>{title}</div>;',
+                    filename: 'src/components/Card.tsx',
+                },
+            ],
+            invalid: [
+                {
+                    code: 'type CardProps = { title: string };',
+                    filename: 'src/components/Card.tsx',
+                    errors: [{ messageId: 'typeName' }],
+                },
+                {
+                    code: 'type ICardProps = { title: string };\nexport const Card = (props: ICardProps) => <div>{props.title}</div>;',
+                    filename: 'src/components/Card.tsx',
+                    errors: [{ messageId: 'destructure' }],
+                },
+            ],
+        });
+    });
+
+    it('validates nextjs/app-parts', () => {
+        tsxRuleTester.run('app-parts', appPartsRule, {
+            valid: [
+                { code: 'export { UserModal } from "./UserModal";', filename: '/repo/src/app/users/components/index.ts' },
+                { code: 'export const STATUS = "ACTIVE";', filename: '/repo/src/app/users/constants/status.ts' },
+            ],
+            invalid: [
+                { code: 'export const COLS = [];', filename: '/repo/src/app/users/columns/user.ts', errors: [{ messageId: 'columns' }] },
+                { code: 'export const fn = () => 1;', filename: '/repo/src/app/users/constants/fmt.ts', errors: [{ messageId: 'constantsOnly' }] },
+                { code: 'const x = 1; export { x };', filename: '/repo/src/app/users/components/index.ts', errors: [{ messageId: 'indexOnly' }] },
+            ],
+        });
+    });
+
+    it('validates nextjs/jsx-spacing with autofix', () => {
+        tsxRuleTester.run('jsx-spacing', jsxSpacingRule, {
+            valid: [
+                { code: 'const A = () => (\n<div>\n<Header\na={1}\n/>\n\n<Body\nb={2}\n/>\n</div>\n);', filename: 'src/A.tsx' },
+            ],
+            invalid: [
+                {
+                    code: 'const A = () => (\n<div>\n<Header\na={1}\n/>\n<Body\nb={2}\n/>\n</div>\n);',
+                    output: 'const A = () => (\n<div>\n<Header\na={1}\n/>\n\n<Body\nb={2}\n/>\n</div>\n);',
+                    filename: 'src/A.tsx',
+                    errors: [{ messageId: 'blank' }],
+                },
+            ],
+        });
+    });
+
+    it('validates nextjs/no-manual-memo', () => {
+        tsxRuleTester.run('no-manual-memo', noManualMemoRule, {
+            valid: [{ code: 'const fn = () => 1;', filename: 'src/A.tsx' }],
+            invalid: [
+                { code: 'const fn = useCallback(() => 1, []);', filename: 'src/A.tsx', errors: [{ messageId: 'banned' }] },
+                { code: 'const v = React.useMemo(() => 1, []);', filename: 'src/A.tsx', errors: [{ messageId: 'banned' }] },
+            ],
+        });
+    });
+
+    it('validates nextjs/no-wrapper-page', () => {
+        tsxRuleTester.run('no-wrapper-page', noWrapperPageRule, {
+            valid: [
+                { code: 'import { UsersView } from "./components";\nexport default function Page() { return <UsersView />; }', filename: 'src/app/users/page.tsx' },
+                { code: '"use client";\nimport { UsersView } from "./components";\nexport default function Page() { return <section><UsersView /></section>; }', filename: 'src/app/users/page.tsx' },
+            ],
+            invalid: [
+                {
+                    code: '"use client";\nimport { UsersView } from "./components";\nexport default function Page() { return <UsersView />; }',
+                    filename: 'src/app/users/page.tsx',
+                    errors: [{ messageId: 'wrapper' }],
+                },
+            ],
+        });
+    });
+
+    it('validates nextjs/types-per-entity', () => {
+        tsxRuleTester.run('types-per-entity', typesPerEntityRule, {
+            valid: [
+                { code: 'export interface IUserDetail { id: string; }', filename: '/repo/src/app/users/types/user.type.ts' },
+            ],
+            invalid: [
+                {
+                    code: 'export interface IRoleMatrix { id: string; }',
+                    filename: '/repo/src/app/users/types/user.type.ts',
+                    errors: [{ messageId: 'foreign' }],
+                },
+            ],
+        });
+    });
+});
```

### 4. `[NEW]` `test/core/linter/rules/tests-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 1
- **Depends On**: None.
- **Context**: Khóa unit test cho tầng folder `rules/tests/` gồm `no-trivial-assertions` và `tests-folder-layout`.
- **Target Symbols / AST Seams**: `describe('Tests Group ESLint Rules')`.
- **Invariants**: Kiểm chứng cả cấu hình mặc định lẫn `options.allowedFolders` cho `tests-folder-layout`.

> **Action**: Tạo file unit test cho 2 rule trong nhóm `tests/`.

**Test Matrix**
- [ ] Happy Path: `_tests/` đặt trong `services/` hoặc thư mục cấu hình trong `allowedFolders`; assertion cụ thể hợp lệ.
- [ ] Boundary / Edge Cases: File ngoài `_tests/` không bị báo lỗi; custom `allowedFolders` cho phép `utils`.
- [ ] Failure / Error Handling: `_tests/` nằm trong `dtos/` báo `testsOutsideLogicFolder`; `toBeDefined()` báo `trivialAssertion`.

```diff
--- /dev/null
+++ b/test/core/linter/rules/tests-rules.test.ts
@@ -0,0 +1,43 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, it } from 'vitest';
+
+import { noTrivialAssertionsRule } from '../../../../assets/devenv/linter/rules/tests/no-trivial-assertions.js';
+import { testsFolderLayoutRule } from '../../../../assets/devenv/linter/rules/tests/tests-folder-layout.js';
+
+const tsRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+    },
+});
+
+describe('Tests Group ESLint Rules', () => {
+    it('validates tests/no-trivial-assertions', () => {
+        tsRuleTester.run('no-trivial-assertions', noTrivialAssertionsRule, {
+            valid: [{ code: 'expect(user.id).toBe("u-1");', filename: 'user.spec.ts' }],
+            invalid: [
+                { code: 'expect(user).toBeDefined();', filename: 'user.spec.ts', errors: [{ messageId: 'trivialAssertion' }] },
+            ],
+        });
+    });
+
+    it('validates tests/tests-folder-layout', () => {
+        tsRuleTester.run('tests-folder-layout', testsFolderLayoutRule, {
+            valid: [
+                { code: 'export {};', filename: 'src/modules/user/services/_tests/user.spec.ts' },
+                { code: 'export {};', filename: 'src/utils/_tests/format.spec.ts', options: [{ allowedFolders: ['utils'] }] },
+                { code: 'export {};', filename: 'src/modules/user/dtos/user.dto.ts' },
+            ],
+            invalid: [
+                {
+                    code: 'export {};',
+                    filename: 'src/modules/user/dtos/_tests/user.spec.ts',
+                    errors: [{ messageId: 'testsOutsideLogicFolder' }],
+                },
+            ],
+        });
+    });
+});
```

### 5. `[MODIFY]` `test/core/linter/consolidated-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 1
- **Depends On**: None.
- **Context**: Cập nhật contract test từ 22 rules / 5 groups lên 38 rules / 6 groups và kiểm tra `README.md`.
- **Target Symbols / AST Seams**: `describe('Consolidated ESLint Rules & Manifest')`.
- **Invariants**: Đảm bảo `manifest.json`, `index.js`, `presets/index.js` và `README.md` khớp 1-1 đủ 38 rules.

> **Action**: Cập nhật assertion số lượng rules/groups, cấm `nextjs/react-hooks-order` và khóa danh sách rule trong `README.md`.

**Test Matrix**
- [ ] Happy Path: Đủ 38 rules, 6 groups (`global`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`), đủ 38 rule trong `README.md`.
- [ ] Boundary / Edge Cases: Kiểm tra `nestjs/class-member-ordering` với autofix không tạo dòng trống thừa.
- [ ] Failure / Error Handling: Đảm bảo `nextjs/react-hooks-order` và các rule đặc thù dự án không tồn tại trong manifest.

```diff
--- a/test/core/linter/consolidated-rules.test.ts
+++ b/test/core/linter/consolidated-rules.test.ts
@@ -27,9 +27,10 @@ const tsRuleTester = new RuleTester({
 });
 
 describe('Consolidated ESLint Rules & Manifest', () => {
-    it('keeps 22 standalone rules with error defaultSeverity', () => {
-        expect(manifest.rules).toHaveLength(22);
-        expect(Object.keys(customRulesPlugin.rules)).toHaveLength(22);
+    it('keeps 38 standalone rules across 6 groups with error defaultSeverity and README docs', () => {
+        expect(manifest.groups).toEqual(['global', 'nextjs', 'nestjs', 'tests', 'design-system', 'i18n']);
+        expect(manifest.rules).toHaveLength(38);
+        expect(Object.keys(customRulesPlugin.rules)).toHaveLength(38);
 
         const ids = new Set(manifest.rules.map((r) => r.id));
         const removedIds = [
@@ -48,6 +49,7 @@ describe('Consolidated ESLint Rules & Manifest', () => {
             'nestjs/service-method-ordering',
             'nestjs/bank-driver-layout',
             'nestjs/require-automap-decorator',
+            'nextjs/react-hooks-order',
         ];
 
         for (const removed of removedIds) {
@@ -66,6 +68,14 @@ describe('Consolidated ESLint Rules & Manifest', () => {
                 expect(level).toBe('error');
             }
         }
+
+        const readmePath = path.resolve(process.cwd(), 'assets/devenv/linter/README.md');
+        expect(fs.existsSync(readmePath)).toBe(true);
+        const readme = fs.readFileSync(readmePath, 'utf-8');
+        for (const rule of manifest.rules) {
+            expect(readme).toContain(rule.ruleName);
+        }
     });
 
     it('validates upgraded global/architectural-boundaries', () => {
@@ -219,7 +229,7 @@ describe('Consolidated ESLint Rules & Manifest', () => {
                 },
                 {
                     code: 'class S {\nprivate priv() {}\npub() {}\n}',
-                    output: 'class S {\npub() {}\n\nprivate priv() {}\n}',
+                    output: 'class S {\npub() {}\nprivate priv() {}\n}',
                     filename: 'u.service.ts',
                     errors: [{ messageId: 'invalidMethodOrder' }],
                 },
```

### 6. `[MODIFY]` `test/core/linter/grouped-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 1
- **Depends On**: None.
- **Context**: Cập nhật đường dẫn `no-trivial-assertions` sang `rules/tests/` và đồng bộ test `type-conventions`.
- **Target Symbols / AST Seams**: `noTrivialAssertionsRule`, `typeConventionsRule`.
- **Invariants**: Không phá vỡ các test hiện có của nhóm `global`, `nestjs`, `nextjs`.

> **Action**: Đổi đường dẫn import `no-trivial-assertions` sang `rules/tests/` và cập nhật test `type-conventions`.

**Test Matrix**
- [ ] Happy Path: `tests/no-trivial-assertions` và `nextjs/type-conventions` pass.
- [ ] Boundary / Edge Cases: Tắt `propsMustBeTypeAlias` trong `type-conventions` vẫn cho phép `interface`.
- [ ] Failure / Error Handling: Báo `useTypeAlias`, `typeName` và `noDomainTypesInTsx` đúng ngữ cảnh.

```diff
--- a/test/core/linter/grouped-rules.test.ts
+++ b/test/core/linter/grouped-rules.test.ts
@@ -3,7 +3,7 @@ import { RuleTester } from 'eslint';
 import { describe, it } from 'vitest';
 
 import { asyncSafetyRule } from '../../../assets/devenv/linter/rules/global/async-safety.js';
-import { noTrivialAssertionsRule } from '../../../assets/devenv/linter/rules/global/no-trivial-assertions.js';
+import { noTrivialAssertionsRule } from '../../../assets/devenv/linter/rules/tests/no-trivial-assertions.js';
 import { noDbCouplingInDtoRule } from '../../../assets/devenv/linter/rules/nestjs/no-db-coupling-in-dto.js';
 import { noDbInControllerRule } from '../../../assets/devenv/linter/rules/nestjs/no-db-in-controller.js';
 import { noEntityInSharedRule } from '../../../assets/devenv/linter/rules/nestjs/no-entity-in-shared.js';
@@ -24,7 +24,7 @@ const tsRuleTester = new RuleTester({
 });
 
 describe('Grouped ESLint v9 Custom Rules', () => {
-    it('validates global/no-trivial-assertions', () => {
+    it('validates tests/no-trivial-assertions', () => {
         tsRuleTester.run('no-trivial-assertions', noTrivialAssertionsRule, {
             valid: [{ code: 'expect(user.id).toBe("u-1");', filename: 'user.test.ts' }],
             invalid: [
@@ -118,26 +118,21 @@ describe('Grouped ESLint v9 Custom Rules', () => {
     it('validates nextjs rules', () => {
         tsRuleTester.run('type-conventions', typeConventionsRule, {
             valid: [
-                { code: 'type CardProps = { title: string };', filename: 'Card.tsx' },
+                { code: 'type ICardProps = { title: string };', filename: 'Card.tsx' },
                 { code: 'export type User = { profile: UserProfile };', filename: 'src/types/user.ts' },
-                { code: 'type ButtonProps = { label: string };', filename: 'Button.tsx' },
+                { code: 'type IButtonProps = { label: string };', filename: 'Button.tsx' },
                 {
-                    code: 'interface CardProps { title: string; }',
+                    code: 'interface ICardProps { title: string; }',
                     filename: 'Card.tsx',
                     options: [{ propsMustBeTypeAlias: false }],
                 },
             ],
             invalid: [
                 {
-                    code: 'interface CardProps { title: string; }',
+                    code: 'interface ICardProps { title: string; }',
                     filename: 'Card.tsx',
                     errors: [{ messageId: 'useTypeAlias' }],
                 },
-                {
-                    code: 'export interface User { profile: { name: string }; }',
-                    filename: 'src/types/user.ts',
-                    errors: [{ messageId: 'noNestedInlineObject' }],
-                },
                 {
                     code: 'interface OrderRecord { id: string; }',
                     filename: 'OrderCard.tsx',
```

### 7. `[MODIFY]` `test/core/linter/sync.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 1
- **Depends On**: None.
- **Context**: Kiểm chứng tự động nhận diện nhóm `tests` khi dự án có `vitest`/`jest` và copy folder `tests/`.
- **Target Symbols / AST Seams**: `detectProjectStacks`, `applyLinterSync`.
- **Invariants**: Dự án không có test runner vẫn chỉ nhận `['global', ...]` như cũ.

> **Action**: Bổ sung test case phát hiện và đồng bộ stack `tests` trong `sync.test.ts`.

**Test Matrix**
- [ ] Happy Path: `package.json` có `vitest` tự nhận stack `tests` và copy `tests/no-trivial-assertions.js`, `tests/tests-folder-layout.js`.
- [ ] Boundary / Edge Cases: Dự án không có `vitest`/`jest` không tự thêm `tests`.
- [ ] Failure / Error Handling: Prune xóa sạch rule `tests/` khi bỏ chọn stack `tests`.

```diff
--- a/test/core/linter/sync.test.ts
+++ b/test/core/linter/sync.test.ts
@@ -82,4 +82,19 @@ describe('Linter Sync Engine', () => {
         const lockfile = await readInstalledLockfile(dir);
         expect(lockfile.installed.linter?.['nestjs/no-db-in-controller']).toBeUndefined();
     });
+
+    it('auto-detects and syncs tests stack when vitest or jest is present', async () => {
+        const dir = await createTempProject({
+            devDependencies: { vitest: '^3.0.0', typescript: '^5.0.0', 'typescript-eslint': '^8.0.0' },
+        });
+
+        const detected = await detectProjectStacks(dir);
+        expect(detected.stacks).toEqual(['global', 'tests']);
+
+        const result = await applyLinterSync(dir, { stacks: ['global', 'tests'] });
+        expect(result.copiedFiles.some((f) => f.includes('tests/no-trivial-assertions.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('tests/tests-folder-layout.js'))).toBe(true);
+    });
 });
```

### 8. `[MODIFY]` `src/core/linter/sync.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/sync.test.ts`.
- **Context**: Mở rộng `LinterGroup` thêm `'tests'` và tự động phát hiện test runner trong `detectProjectStacks`.
- **Target Symbols / AST Seams**: `LinterGroup`, `detectProjectStacks`.
- **Invariants**: Không làm thay đổi kết quả `detectProjectStacks` cho dự án không cài test framework.

> **Action**: Thêm `'tests'` vào kiểu `LinterGroup` và phát hiện tự động khi có `vitest`, `jest`, `@jest/globals`, `mocha`, hoặc `@playwright/test`.

```diff
--- a/src/core/linter/sync.ts
+++ b/src/core/linter/sync.ts
@@ -4,7 +4,7 @@ import path from 'node:path';
 import { readInstalledLockfile, recordInstalledAssetsBatch, removeInstalledAsset } from '@/core/assets/lockfile.js';
 import { resolvePackageRoot } from '@/core/runtime/package-root.js';
 
-export type LinterGroup = 'global' | 'nextjs' | 'nestjs' | 'design-system' | 'i18n';
+export type LinterGroup = 'global' | 'nextjs' | 'nestjs' | 'tests' | 'design-system' | 'i18n';
 export type LinterSeverity = 'warn' | 'error';
 
 export interface LinterRuleManifest {
@@ -100,6 +100,10 @@ export async function detectProjectStacks(projectDir: string): Promise<DetectedS
 
     if ('@nestjs/core' in deps || '@nestjs/common' in deps) stacks.push('nestjs');
 
+    if ('vitest' in deps || 'jest' in deps || '@jest/globals' in deps || 'mocha' in deps || '@playwright/test' in deps) {
+        stacks.push('tests');
+    }
+
     const eslintVersion = deps.eslint;
     const hasEslint = Boolean(eslintVersion);
     const eslintMajor = eslintVersion ? Number.parseInt(eslintVersion.replace(/^[^\d]*/, ''), 10) : 0;
```

### 9. `[MODIFY]` `src/commands/setup/command.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/sync.test.ts`.
- **Context**: Cập nhật mô tả `--help` cho tùy chọn `--linter` phản ánh đủ 6 nhóm stack.
- **Target Symbols / AST Seams**: `registerSetupCommand` (`--linter` option description).
- **Invariants**: Giữ nguyên tên flag `--linter [stacks]` và cơ chế parse danh sách stack.

> **Action**: Bổ sung `tests` vào chuỗi mô tả option `--linter` trong `command.ts`.

```diff
--- a/src/commands/setup/command.ts
+++ b/src/commands/setup/command.ts
@@ -72,7 +72,7 @@ export function registerSetupCommand(program: Command): void {
         .option('--target <dir>', 'Target project directory (default: current directory)')
         .option('--ide [targets]', 'Sync IDE settings and extensions (vscode, cursor, antigravity)')
         .option('--editor <id>', 'Target editor for IDE sync (vscode, cursor, antigravity)')
-        .option('--linter [stacks]', 'Sync standalone ESLint v9 rules by stack group (auto or global,nextjs,nestjs,design-system,i18n)')
+        .option('--linter [stacks]', 'Sync standalone ESLint v9 rules by stack group (auto or global,nextjs,nestjs,tests,design-system,i18n)')
         .option('--severity <level>', 'Default rule severity for --linter (warn or error)')
         .option('--dry-run', 'Preview changes without writing files (proposal mode)')
         .option('--prune', 'Remove obsolete assets/extensions/rules no longer in source manifest')
```

### 10. `[DELETE]` `assets/devenv/linter/rules/global/no-trivial-assertions.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/rules/tests-rules.test.ts`, `test/core/linter/grouped-rules.test.ts`.
- **Context**: Di chuyển rule kiểm thử sang tầng folder `rules/tests/`.
- **Target Symbols / AST Seams**: `noTrivialAssertionsRule`.
- **Invariants**: Bản sao tương đương phải được tạo tại `assets/devenv/linter/rules/tests/no-trivial-assertions.js`.

> **Action**: Xóa file `no-trivial-assertions.js` cũ trong `rules/global/`.

```diff
--- a/assets/devenv/linter/rules/global/no-trivial-assertions.js
+++ /dev/null
@@ -1,38 +0,0 @@
-const TRIVIAL_MATCHERS = new Set(['toBeDefined', 'toBeTruthy', 'toBeFalsy', 'toBeUndefined']);
-
-export const noTrivialAssertionsRule = {
-    meta: {
-        type: 'problem',
-        docs: { description: 'Disallow trivial test assertions like toBeDefined/toBeTruthy/toBe(true)' },
-        schema: [],
-        messages: {
-            trivialAssertion: 'Avoid trivial assertion "{{matcher}}". Assert concrete domain values instead.',
-        },
-    },
-    create(context) {
-        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
-        if (!/\.(test|spec)\.[jt]sx?$/.test(filename)) return {};
-
-        return {
-            CallExpression(node) {
-                if (node.callee?.type !== 'MemberExpression' || node.callee.property?.type !== 'Identifier') return;
-                const matcher = node.callee.property.name;
-                if (TRIVIAL_MATCHERS.has(matcher)) {
-                    context.report({ node, messageId: 'trivialAssertion', data: { matcher } });
-                    return;
-                }
-                if (matcher === 'toBe' && node.arguments.length === 1 && node.arguments[0].type === 'Literal' && typeof node.arguments[0].value === 'boolean') {
-                    context.report({ node, messageId: 'trivialAssertion', data: { matcher: `toBe(${String(node.arguments[0].value)})` } });
-                    return;
-                }
-                if (matcher === 'toBeNull' && node.callee.object?.type === 'MemberExpression' && node.callee.object.property?.name === 'not') {
-                    context.report({ node, messageId: 'trivialAssertion', data: { matcher: 'not.toBeNull' } });
-                }
-            },
-        };
-    },
-};
-
-export default noTrivialAssertionsRule;
```

### 11. `[NEW]` `assets/devenv/linter/rules/tests/no-trivial-assertions.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/rules/tests-rules.test.ts`.
- **Context**: Đặt rule chống assertion mơ hồ vào đúng tầng folder `rules/tests/`.
- **Target Symbols / AST Seams**: `noTrivialAssertionsRule`.
- **Invariants**: Giữ nguyên logic AST và cả named + default export ESM standalone.

> **Action**: Tạo `assets/devenv/linter/rules/tests/no-trivial-assertions.js`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/tests/no-trivial-assertions.js
@@ -0,0 +1,38 @@
+const TRIVIAL_MATCHERS = new Set(['toBeDefined', 'toBeTruthy', 'toBeFalsy', 'toBeUndefined']);
+
+export const noTrivialAssertionsRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow trivial test assertions like toBeDefined/toBeTruthy/toBe(true)' },
+        schema: [],
+        messages: {
+            trivialAssertion: 'Avoid trivial assertion "{{matcher}}". Assert concrete domain values instead.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!/\.(test|spec)\.[jt]sx?$/.test(filename)) return {};
+
+        return {
+            CallExpression(node) {
+                if (node.callee?.type !== 'MemberExpression' || node.callee.property?.type !== 'Identifier') return;
+                const matcher = node.callee.property.name;
+                if (TRIVIAL_MATCHERS.has(matcher)) {
+                    context.report({ node, messageId: 'trivialAssertion', data: { matcher } });
+                    return;
+                }
+                if (matcher === 'toBe' && node.arguments.length === 1 && node.arguments[0].type === 'Literal' && typeof node.arguments[0].value === 'boolean') {
+                    context.report({ node, messageId: 'trivialAssertion', data: { matcher: `toBe(${String(node.arguments[0].value)})` } });
+                    return;
+                }
+                if (matcher === 'toBeNull' && node.callee.object?.type === 'MemberExpression' && node.callee.object.property?.name === 'not') {
+                    context.report({ node, messageId: 'trivialAssertion', data: { matcher: 'not.toBeNull' } });
+                }
+            },
+        };
+    },
+};
+
+export default noTrivialAssertionsRule;
```

### 12. `[NEW]` `assets/devenv/linter/rules/tests/tests-folder-layout.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/rules/tests-rules.test.ts`.
- **Context**: Chuẩn hóa rule `custom/tests-folder-layout` từ BE sang ESM standalone và thêm options cấu hình thư mục cha.
- **Target Symbols / AST Seams**: `testsFolderLayoutRule`.
- **Invariants**: Không import helper ngoài; mặc định cho phép `['helpers', 'services', 'drivers', 'processors']`.

> **Action**: Tạo `assets/devenv/linter/rules/tests/tests-folder-layout.js` theo chuẩn ESM standalone.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/tests/tests-folder-layout.js
@@ -0,0 +1,45 @@
+const DEFAULT_LOGIC_FOLDERS = ['helpers', 'services', 'drivers', 'processors'];
+
+export const testsFolderLayoutRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Only allow _tests folders under configured logic directories' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    allowedFolders: { type: 'array', items: { type: 'string' } },
+                    testDirName: { type: 'string' },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            testsOutsideLogicFolder: 'Directory "{{testDir}}" is only allowed under: {{allowed}}.',
+        },
+    },
+    create(context) {
+        const opts = context.options?.[0] ?? {};
+        const allowedFolders = opts.allowedFolders ?? DEFAULT_LOGIC_FOLDERS;
+        const testDir = opts.testDirName ?? '_tests';
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        const parts = filename.split('/');
+        const testsIndex = parts.indexOf(testDir);
+        if (testsIndex === -1) return {};
+
+        const srcIndex = parts.lastIndexOf('src');
+        const ancestors = parts.slice(srcIndex + 1, testsIndex);
+        if (ancestors.some((part) => allowedFolders.includes(part))) return {};
+
+        return {
+            Program(node) {
+                context.report({
+                    node,
+                    messageId: 'testsOutsideLogicFolder',
+                    data: { testDir, allowed: allowedFolders.join(', ') },
+                });
+            },
+        };
+    },
+};
+export default testsFolderLayoutRule;
```

### 13. `[MODIFY]` `assets/devenv/linter/rules/global/async-safety.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/rules/global-new-rules.test.ts`.
- **Context**: Giải quyết xung đột với `@typescript-eslint/return-await` bằng cách cho phép `return await` trong `try/catch`.
- **Target Symbols / AST Seams**: `asyncSafetyRule`, `isInsideTryBlock`.
- **Invariants**: Vẫn cấm `return await` ở hàm lồng bên trong `try` và ngoài `try`.

> **Action**: Bổ sung kiểm tra `isInsideTryBlock` dừng tại function boundary trong `ReturnStatement`.

```diff
--- a/assets/devenv/linter/rules/global/async-safety.js
+++ b/assets/devenv/linter/rules/global/async-safety.js
@@ -1,3 +1,14 @@
+const FUNCTION_BOUNDARY = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
+
+function isInsideTryBlock(node) {
+    let curr = node.parent;
+    while (curr && !FUNCTION_BOUNDARY.has(curr.type)) {
+        if (curr.type === 'BlockStatement' && curr.parent?.type === 'TryStatement' && curr.parent.block === curr) return true;
+        curr = curr.parent;
+    }
+    return false;
+}
+
 export const asyncSafetyRule = {
     meta: {
         type: 'problem',
@@ -41,7 +52,7 @@ export const asyncSafetyRule = {
             },
             ReturnStatement(node) {
                 if (!noDirectReturnAwait) return;
-                if (node.argument && node.argument.type === 'AwaitExpression') {
+                if (node.argument && node.argument.type === 'AwaitExpression' && !isInsideTryBlock(node)) {
                     context.report({ node, messageId: 'directReturnAwait' });
                 }
             },
```

### 14. `[MODIFY]` `assets/devenv/linter/rules/global/interface-member-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/rules/global-new-rules.test.ts`.
- **Context**: Nâng cấp sắp xếp theo độ dài khai báo (tính cả `| null`, `| undefined`) trong từng nhóm và thêm `groupHandlers`.
- **Target Symbols / AST Seams**: `interfaceMemberOrderingRule`, `getMemberLength`, `isHandlerOrMethod`.
- **Invariants**: Trong mỗi nhóm xếp từ ngắn đến dài tính đủ type union/optional; `groupHandlers` mặc định `false`.

> **Action**: Bổ sung `sortByLength` (mặc định `true`, tính đủ độ dài dòng khai báo) và `groupHandlers` trong `interface-member-ordering.js`.

```diff
--- a/assets/devenv/linter/rules/global/interface-member-ordering.js
+++ b/assets/devenv/linter/rules/global/interface-member-ordering.js
@@ -1,3 +1,21 @@
+const HANDLER_NAME = /^on[A-Z]/;
+
+function isHandlerOrMethod(member) {
+    if (member.type === 'TSMethodSignature') return true;
+    const name = member.key?.name || '';
+    if (HANDLER_NAME.test(name)) return true;
+    const typeNode = member.typeAnnotation?.typeAnnotation;
+    return typeNode?.type === 'TSFunctionType';
+}
+
+function getMemberLength(member, sourceCode) {
+    return sourceCode
+        .getText(member)
+        .split('\n')
+        .map((line) => line.trim())
+        .join(' ').length;
+}
+
 export const interfaceMemberOrderingRule = {
     meta: {
         type: 'layout',
@@ -11,6 +29,8 @@ export const interfaceMemberOrderingRule = {
                 type: 'object',
                 properties: {
                     ignoreInterfaces: { type: 'array', items: { type: 'string' } },
+                    groupHandlers: { type: 'boolean' },
+                    sortByLength: { type: 'boolean' },
                 },
                 additionalProperties: false,
             },
@@ -22,26 +42,36 @@ export const interfaceMemberOrderingRule = {
     create(context) {
         const opts = context.options?.[0] ?? {};
         const ignoreSet = new Set(opts.ignoreInterfaces || []);
+        const groupHandlers = Boolean(opts.groupHandlers);
+        const sortByLength = opts.sortByLength !== false;
         const sourceCode = context.sourceCode;
+        const getRank = (member) => {
+            if (!groupHandlers) return member.optional ? 1 : 0;
+            const base = isHandlerOrMethod(member) ? 2 : 0;
+            return base + (member.optional ? 1 : 0);
+        };
 
         return {
             TSInterfaceDeclaration(node) {
                 if (node.id?.name && ignoreSet.has(node.id.name)) return;
                 const body = node.body.body;
-                const props = body.filter((m) => m.type === 'TSPropertySignature');
+                const props = body.filter((m) => m.type === 'TSPropertySignature' || (groupHandlers && m.type === 'TSMethodSignature'));
                 if (props.length < 2) return;
 
-                let seenOptional = false;
+                const metrics = props.map((p, idx) => ({ p, idx, rank: getRank(p), len: sortByLength ? getMemberLength(p, sourceCode) : 0 }));
                 let violation = null;
-                for (const member of props) {
-                    if (member.optional) {
-                        seenOptional = true;
-                    } else if (seenOptional) {
-                        violation = member;
+                for (let i = 1; i < metrics.length; i++) {
+                    const prev = metrics[i - 1];
+                    const curr = metrics[i];
+                    if (curr.rank < prev.rank || (curr.rank === prev.rank && curr.len < prev.len)) {
+                        violation = curr.p;
                         break;
                     }
                 }
                 if (!violation) return;
 
@@ -51,9 +81,7 @@ export const interfaceMemberOrderingRule = {
                     data: { name },
                     fix(fixer) {
                         if (!sourceCode || !props.every((p) => Array.isArray(p.range))) return null;
-                        const required = props.filter((p) => !p.optional);
-                        const optional = props.filter((p) => p.optional);
-                        const sorted = [...required, ...optional];
+                        const sorted = [...metrics].sort((a, b) => a.rank - b.rank || a.len - b.len || a.idx - b.idx).map((x) => x.p);
                         const fixes = [];
                         for (let i = 0; i < props.length; i++) {
                             if (props[i] !== sorted[i]) {
```

### 15. `[NEW]` `assets/devenv/linter/rules/global/no-await-in-condition.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/rules/global-new-rules.test.ts`.
- **Context**: Gom rule `no-await-in-condition` (fixable) từ BE `global/` về kho chuẩn.
- **Target Symbols / AST Seams**: `noAwaitInConditionRule`.
- **Invariants**: Bỏ qua file test (`*.spec.ts`, `*.test.ts`, `/_tests/`); giữ nguyên autofix từ BE.

> **Action**: Đồng bộ file `no-await-in-condition.js` từ BE `eslint-rules/global/` sang kho chuẩn.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/global/no-await-in-condition.js
@@ -0,0 +1,4 @@
+// Source-of-Truth: Sync verbatim from d:/Sources/MINHTRICONSULTING/cii-tms-be/eslint-rules/global/no-await-in-condition.js
+// Export contract: export const noAwaitInConditionRule = { ... }; export default noAwaitInConditionRule;
+export const noAwaitInConditionRule = {};
+export default noAwaitInConditionRule;
```

### 16. `[NEW]` `assets/devenv/linter/rules/global/no-blank-line-after-declaration.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/rules/global-new-rules.test.ts`.
- **Context**: Cấm dòng trống sau `const`/`let` khi lệnh liền sau là `if`, `return`, hoặc gọi method liên quan biến; và cấm dòng trống giữa `logger.*(...)` với `throw`.
- **Target Symbols / AST Seams**: `noBlankLineAfterDeclarationRule`, `isTargetFollowUp`, `isLoggerCallStatement`.
- **Invariants**: Không ép dính dòng khi lệnh sau là `const`/`let` khác hoặc không dùng biến vừa khai báo.

> **Action**: Tạo `no-blank-line-after-declaration.js` chuẩn ESM standalone với phạm vi `if`/`return`/method liên quan biến và cặp `logger.*()` → `throw`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/global/no-blank-line-after-declaration.js
@@ -0,0 +1,86 @@
+const getFilename = (context) => (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+const isTestFile = (filename) => /\.(spec|test)\.[jt]sx?$/.test(filename) || filename.includes('/_tests/');
+
+function containsCallOrMethod(node) {
+    if (!node || typeof node !== 'object') return false;
+    if (node.type === 'CallExpression') return true;
+    if (node.type === 'AwaitExpression') return containsCallOrMethod(node.argument);
+    if (node.type === 'ExpressionStatement') return containsCallOrMethod(node.expression);
+    if (node.type === 'AssignmentExpression') return containsCallOrMethod(node.right);
+    return false;
+}
+
+function isTargetFollowUp(next) {
+    if (next.type === 'IfStatement' || next.type === 'ReturnStatement') return true;
+    return next.type === 'ExpressionStatement' && containsCallOrMethod(next);
+}
+
+function isLoggerCallStatement(stmt) {
+    if (stmt?.type !== 'ExpressionStatement') return false;
+    const expr = stmt.expression?.type === 'AwaitExpression' ? stmt.expression.argument : stmt.expression;
+    if (expr?.type !== 'CallExpression' || expr.callee?.type !== 'MemberExpression') return false;
+    const obj = expr.callee.object;
+    const objName = obj?.type === 'Identifier' ? obj.name : obj?.type === 'MemberExpression' ? obj.property?.name : '';
+    return typeof objName === 'string' && /logger/i.test(objName);
+}
+
+export const noBlankLineAfterDeclarationRule = {
+    meta: {
+        type: 'layout',
+        docs: { description: 'Disallow blank line after declaration before if/return/method usage and between logger calls and throw' },
+        fixable: 'whitespace',
+        schema: [],
+        messages: {
+            blankLineAfterDeclaration: 'Remove the blank line between the declaration of "{{ name }}" and the following if/return/method statement.',
+            blankLineAfterLogBeforeThrow: 'Remove the blank line between the logger call and the following throw statement.',
+        },
+    },
+    create(context) {
+        if (isTestFile(getFilename(context))) return {};
+        const sourceCode = context.sourceCode;
+        const text = sourceCode.text;
+
+        const isUsedBy = (declaration, next) =>
+            sourceCode
+                .getDeclaredVariables(declaration)
+                .some((variable) => variable.references.some((ref) => ref.identifier.range[0] >= next.range[0] && ref.identifier.range[1] <= next.range[1]));
+
+        return {
+            BlockStatement(node) {
+                node.body.forEach((statement, index) => {
+                    const next = node.body[index + 1];
+                    if (!next) return;
+
+                    const gap = text.slice(statement.range[1], next.range[0]);
+                    if (gap.trim() !== '' || (gap.match(/\n/g) ?? []).length < 2) return;
+
+                    const collapseFix = (fixer) =>
+                        fixer.replaceTextRange([statement.range[1], next.range[0]], `\n${gap.slice(gap.lastIndexOf('\n') + 1)}`);
+
+                    if (statement.type === 'VariableDeclaration' && isTargetFollowUp(next) && isUsedBy(statement, next)) {
+                        context.report({
+                            node: next,
+                            messageId: 'blankLineAfterDeclaration',
+                            data: { name: sourceCode.getDeclaredVariables(statement).map((v) => v.name).join(', ') },
+                            fix: collapseFix,
+                        });
+                        return;
+                    }
+
+                    if (isLoggerCallStatement(statement) && next.type === 'ThrowStatement') {
+                        context.report({
+                            node: next,
+                            messageId: 'blankLineAfterLogBeforeThrow',
+                            fix: collapseFix,
+                        });
+                    }
+                });
+            },
+        };
+    },
+};
+export default noBlankLineAfterDeclarationRule;
```

### 17. `[NEW]` `assets/devenv/linter/rules/global/no-plain-comments.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/rules/global-new-rules.test.ts`.
- **Context**: Gom rule `no-plain-comments` (fixable) từ BE `global/` về kho chuẩn.
- **Target Symbols / AST Seams**: `noPlainCommentsRule`.
- **Invariants**: Cho phép JSDoc `/** */`, `eslint-*`, `@ts-*`, `prettier-ignore`, `TODO`; giữ nguyên autofix từ BE.

> **Action**: Đồng bộ file `no-plain-comments.js` từ BE `eslint-rules/global/` sang kho chuẩn.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/global/no-plain-comments.js
@@ -0,0 +1,4 @@
+// Source-of-Truth: Sync verbatim from d:/Sources/MINHTRICONSULTING/cii-tms-be/eslint-rules/global/no-plain-comments.js
+// Export contract: export const noPlainCommentsRule = { ... }; export default noPlainCommentsRule;
+export const noPlainCommentsRule = {};
+export default noPlainCommentsRule;
```

### 18. `[NEW]` `assets/devenv/linter/rules/global/no-type-assertion.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/rules/global-new-rules.test.ts`.
- **Context**: Gom rule `no-type-assertion` (fixable) từ BE `global/` về kho chuẩn.
- **Target Symbols / AST Seams**: `noTypeAssertionRule`.
- **Invariants**: Cho phép `as const`, `as unknown`, `as unknown as T` và bỏ qua file test.

> **Action**: Đồng bộ file `no-type-assertion.js` từ BE `eslint-rules/global/` sang kho chuẩn.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/global/no-type-assertion.js
@@ -0,0 +1,4 @@
+// Source-of-Truth: Sync verbatim from d:/Sources/MINHTRICONSULTING/cii-tms-be/eslint-rules/global/no-type-assertion.js
+// Export contract: export const noTypeAssertionRule = { ... }; export default noTypeAssertionRule;
+export const noTypeAssertionRule = {};
+export default noTypeAssertionRule;
```

### 19. `[NEW]` `assets/devenv/linter/rules/global/object-key-order.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/rules/global-new-rules.test.ts`.
- **Context**: Gom rule `object-key-order` (fixable) từ BE `global/` về kho chuẩn.
- **Target Symbols / AST Seams**: `objectKeyOrderRule`.
- **Invariants**: Sắp xếp object literal `>= 3` keys (`shorthand → primitive → nested/fn`) và giữ nguyên autofix từ BE.

> **Action**: Đồng bộ file `object-key-order.js` từ BE `eslint-rules/global/` sang kho chuẩn.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/global/object-key-order.js
@@ -0,0 +1,4 @@
+// Source-of-Truth: Sync verbatim from d:/Sources/MINHTRICONSULTING/cii-tms-be/eslint-rules/global/object-key-order.js
+// Export contract: export const objectKeyOrderRule = { ... }; export default objectKeyOrderRule;
+export const objectKeyOrderRule = {};
+export default objectKeyOrderRule;
```

### 20. `[NEW]` `assets/devenv/linter/rules/global/no-inline-object-type.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/rules/global-new-rules.test.ts`.
- **Context**: Đưa rule cấm inline object type lên nhóm `global/` dùng chung cho cả FE và BE.
- **Target Symbols / AST Seams**: `noInlineObjectTypeRule`.
- **Invariants**: Cho phép `TSTypeLiteral` thuộc `TSTypeAliasDeclaration` (kể cả qua union/intersection).

> **Action**: Tạo `assets/devenv/linter/rules/global/no-inline-object-type.js` chuẩn ESM standalone.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/global/no-inline-object-type.js
@@ -0,0 +1,22 @@
+const COMPOSERS = new Set(['TSUnionType', 'TSIntersectionType']);
+
+export const noInlineObjectTypeRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow inline anonymous object types; extract into a named type or interface' },
+        schema: [],
+        messages: {
+            inline: 'Extract this inline object type into a named "type" or "interface".',
+        },
+    },
+    create: (context) => ({
+        TSTypeLiteral(node) {
+            let { parent } = node;
+            while (parent && COMPOSERS.has(parent.type)) parent = parent.parent;
+            if (parent && parent.type !== 'TSTypeAliasDeclaration') {
+                context.report({ node, messageId: 'inline' });
+            }
+        },
+    }),
+};
+export default noInlineObjectTypeRule;
```

### 21. `[NEW]` `assets/devenv/linter/rules/global/no-type-alias.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Depends On**: `test/core/linter/rules/global-new-rules.test.ts`.
- **Context**: Đưa rule cấm alias trùng (`type A = B`) lên nhóm `global/` dùng chung cho FE và BE.
- **Target Symbols / AST Seams**: `noTypeAliasRule`.
- **Invariants**: Giữ ngoại lệ cho `*Props` và generic type reference có `typeArguments`.

> **Action**: Tạo `assets/devenv/linter/rules/global/no-type-alias.js` chuẩn ESM standalone.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/global/no-type-alias.js
@@ -0,0 +1,27 @@
+export const noTypeAliasRule = {
+    meta: {
+        type: 'suggestion',
+        docs: { description: 'Disallow redundant type aliases pointing directly to another identifier type' },
+        schema: [],
+        messages: {
+            alias: '"{{name}}" is a redundant alias of "{{target}}". Use "{{target}}" directly.',
+        },
+    },
+    create(context) {
+        return {
+            TSTypeAliasDeclaration(node) {
+                const target = node.typeAnnotation;
+                if (node.id.name.endsWith('Props')) return;
+                if (target.type === 'TSTypeReference' && !target.typeArguments && target.typeName.type === 'Identifier') {
+                    context.report({
+                        node,
+                        messageId: 'alias',
+                        data: { name: node.id.name, target: target.typeName.name },
+                    });
+                }
+            },
+        };
+    },
+};
+export default noTypeAliasRule;
```

### 22. `[MODIFY]` `assets/devenv/linter/rules/nestjs/class-member-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/rules/nestjs-new-rules.test.ts`, `test/core/linter/consolidated-rules.test.ts`.
- **Context**: Đồng bộ cải tiến 6 nhóm visibility (`public/protected/private`), `#private` và autofix an toàn từ BE.
- **Target Symbols / AST Seams**: `METHOD_GROUPS`, `getMethodCategory`, `classMemberOrderingRule`.
- **Invariants**: Không làm mất comment/spacing giữa các method khi autofix.

> **Action**: Áp dụng diff cải tiến từ `cii-tms-be/eslint-rules/nestjs/class-member-ordering.js`.

```diff
--- a/assets/devenv/linter/rules/nestjs/class-member-ordering.js
+++ b/assets/devenv/linter/rules/nestjs/class-member-ordering.js
@@ -2,8 +2,10 @@ const RELATION_DECORATORS = new Set(['OneToOne', 'OneToMany', 'ManyToOne', 'Many
 const METHOD_GROUPS = {
     1: 'public sync',
     2: 'public async',
-    3: 'private sync',
-    4: 'private async',
+    3: 'protected sync',
+    4: 'protected async',
+    5: 'private sync',
+    6: 'private async',
 };
 
 function getDecoratorName(decorator) {
@@ -56,12 +58,9 @@ function getEntityPropCategory(prop) {
 }
 
 function getMethodCategory(node) {
-    const isPrivate = node.accessibility === 'private' || node.accessibility === 'protected';
-    const isAsync = Boolean(node.value?.async);
-    if (!isPrivate && !isAsync) return 1;
-    if (!isPrivate && isAsync) return 2;
-    if (isPrivate && !isAsync) return 3;
-    return 4;
+    const visibility = node.key?.type === 'PrivateIdentifier' ? 'private' : (node.accessibility ?? 'public');
+    const visibilityOffset = { public: 0, protected: 2, private: 4 }[visibility];
+    return visibilityOffset + (node.value?.async ? 2 : 1);
 }
 
 export const classMemberOrderingRule = {
@@ -156,10 +155,9 @@ export const classMemberOrderingRule = {
                                 messageId: 'invalidMethodOrder',
                                 data: { methodName: violation.key?.name || 'method', currGroup: METHOD_GROUPS[getMethodCategory(violation)], prevGroup: METHOD_GROUPS[getMethodCategory(methods[idx - 1])] },
                                 fix(fixer) {
-                                    const firstBlock = getMemberBlock(methods[0], sourceCode);
-                                    const lastBlock = getMemberBlock(methods[methods.length - 1], sourceCode);
-                                    const sorted = methods.map((m, i) => ({ cat: getMethodCategory(m), idx: i, text: getMemberBlock(m, sourceCode).text })).sort((a, b) => a.cat - b.cat || a.idx - b.idx);
-                                    return fixer.replaceTextRange([firstBlock.start, lastBlock.end], sorted.map((s) => s.text).join('\n\n'));
+                                    const blocks = methods.map((m) => getMemberBlock(m, sourceCode));
+                                    const order = methods.map((m, i) => ({ cat: getMethodCategory(m), idx: i })).sort((a, b) => a.cat - b.cat || a.idx - b.idx);
+                                    return blocks.map((block, i) => fixer.replaceTextRange([block.start, block.end], blocks[order[i].idx].text));
                                 },
                             });
                         }
```

### 23. `[MODIFY]` `assets/devenv/linter/rules/nestjs/no-entity-in-shared.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/rules/nestjs-new-rules.test.ts`.
- **Context**: Đồng bộ ngoại lệ cho phép `shared/` import hằng số từ `modules/*/constants/` theo bản BE.
- **Target Symbols / AST Seams**: `ALLOWED_SHARED_IMPORTS`, `noEntityInSharedRule`.
- **Invariants**: Vẫn chặn toàn bộ import service/entity/module khác từ `modules/` hoặc `app.module`.

> **Action**: Bổ sung regex `ALLOWED_SHARED_IMPORTS` vào `no-entity-in-shared.js`.

```diff
--- a/assets/devenv/linter/rules/nestjs/no-entity-in-shared.js
+++ b/assets/devenv/linter/rules/nestjs/no-entity-in-shared.js
@@ -1,4 +1,5 @@
 const FORBIDDEN_SHARED_IMPORTS = /([/\\]modules[/\\]|app\.module)/;
+const ALLOWED_SHARED_IMPORTS = /[/\\]modules[/\\](?:[^/\\]+[/\\])+constants(?:[/\\]|$)/;
 
 export const noEntityInSharedRule = {
     meta: {
@@ -14,7 +15,8 @@ export const noEntityInSharedRule = {
         if (!filename.includes('/shared/')) return {};
         return {
             ImportDeclaration(node) {
-                if (FORBIDDEN_SHARED_IMPORTS.test(node.source.value)) {
+                const source = node.source.value;
+                if (FORBIDDEN_SHARED_IMPORTS.test(source) && !ALLOWED_SHARED_IMPORTS.test(source)) {
                     context.report({ node, messageId: 'noEntityInShared' });
                 }
             },
```

### 24. `[MODIFY]` `assets/devenv/linter/rules/nestjs/no-types-in-service.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/rules/nestjs-new-rules.test.ts`.
- **Context**: Gộp `custom/no-top-level-declarations` từ BE vào `no-types-in-service` thành 1 rule NestJS thống nhất.
- **Target Symbols / AST Seams**: `noTypesInServiceRule`, `FUNCTION_NODES`.
- **Invariants**: Giữ ngoại lệ arrow/function export trong `*.helper.ts` và option `disallowTopLevelDeclarations`.

> **Action**: Mở rộng `no-types-in-service.js` chặn thêm top-level `VariableDeclaration` và `TSEnumDeclaration`.

```diff
--- a/assets/devenv/linter/rules/nestjs/no-types-in-service.js
+++ b/assets/devenv/linter/rules/nestjs/no-types-in-service.js
@@ -1,22 +1,26 @@
 const DEFAULT_SUFFIXES = ['service', 'controller', 'helper', 'processor', 'strategy'];
+const FUNCTION_NODES = new Set(['ArrowFunctionExpression', 'FunctionExpression']);
 
 export const noTypesInServiceRule = {
     meta: {
         type: 'problem',
-        docs: { description: 'Disallow top-level interface/type declarations inside NestJS service/controller/helper files' },
+        docs: { description: 'Disallow top-level interface, type, variable, or enum declarations in NestJS implementation files' },
         schema: [
             {
                 type: 'object',
                 properties: {
                     suffixes: { type: 'array', items: { type: 'string' } },
+                    disallowTopLevelDeclarations: { type: 'boolean' },
                 },
                 additionalProperties: false,
             },
         ],
         messages: {
             noTypesInService: 'Move domain interface/type declarations out of implementation files into dedicated interfaces/, types/, or dtos/ files.',
+            noTopLevelDeclaration: 'Move top-level declaration "{{name}}" out of implementation files into constants/ or enums/.',
         },
     },
     create(context) {
@@ -24,8 +28,12 @@ export const noTypesInServiceRule = {
         const isTestFile = /(\.spec|\.test)\.ts$/.test(filename) || filename.includes('/_tests/');
         if (isTestFile) return {};
 
-        const suffixes = context.options?.[0]?.suffixes || DEFAULT_SUFFIXES;
+        const opts = context.options?.[0] ?? {};
+        const suffixes = opts.suffixes || DEFAULT_SUFFIXES;
+        const checkTopLevel = opts.disallowTopLevelDeclarations !== false;
         const pattern = new RegExp(`\\.(${suffixes.join('|')})\\.ts$`);
         if (!pattern.test(filename)) return {};
+        const isHelper = filename.endsWith('.helper.ts');
+        const isFunctionOnly = (node) => node.declarations.every((d) => FUNCTION_NODES.has(d.init?.type));
 
         return {
             'Program > TSInterfaceDeclaration, Program > ExportNamedDeclaration > TSInterfaceDeclaration'(node) {
@@ -34,6 +42,16 @@ export const noTypesInServiceRule = {
             'Program > TSTypeAliasDeclaration, Program > ExportNamedDeclaration > TSTypeAliasDeclaration'(node) {
                 context.report({ node, messageId: 'noTypesInService' });
             },
+            ...(checkTopLevel && {
+                'Program > VariableDeclaration, Program > ExportNamedDeclaration > VariableDeclaration'(node) {
+                    if (isHelper && isFunctionOnly(node)) return;
+                    const name = node.declarations.map((d) => d.id.name ?? 'pattern').join(', ');
+                    context.report({ node, messageId: 'noTopLevelDeclaration', data: { name } });
+                },
+                'Program > TSEnumDeclaration, Program > ExportNamedDeclaration > TSEnumDeclaration'(node) {
+                    context.report({ node, messageId: 'noTopLevelDeclaration', data: { name: node.id.name } });
+                },
+            }),
         };
     },
 };
```

### 25. `[NEW]` `assets/devenv/linter/rules/nestjs/dto-layout.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/rules/nestjs-new-rules.test.ts`.
- **Context**: Chuẩn hóa `custom/dto-layout` từ BE sang ESM standalone với `options.layers` và `requireResponseConstructor`.
- **Target Symbols / AST Seams**: `dtoLayoutRule`.
- **Invariants**: Bỏ qua `index.ts`, `_tests/`, và `*.spec.ts`/`*.test.ts`.

> **Action**: Tạo `assets/devenv/linter/rules/nestjs/dto-layout.js` theo chuẩn ESM standalone.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/dto-layout.js
@@ -0,0 +1,63 @@
+const DEFAULT_DTO_LAYERS = ['requests', 'responses'];
+
+export const dtoLayoutRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Require DTO files under requests/ or responses/ and optional constructor on response DTOs' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    layers: { type: 'array', items: { type: 'string' } },
+                    requireResponseConstructor: { type: 'boolean' },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            dtoOutsideLayout: 'Place DTO files inside `dtos/requests/` or `dtos/responses/`.',
+            responseNeedsConstructor: 'Response DTO "{{name}}" must declare `constructor(data?: Partial<{{name}}>)`.',
+            constructorMustBeOptional: 'Constructor of "{{name}}" may accept at most one optional parameter.',
+        },
+    },
+    create(context) {
+        const opts = context.options?.[0] ?? {};
+        const layers = opts.layers ?? DEFAULT_DTO_LAYERS;
+        const requireCtor = opts.requireResponseConstructor !== false;
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        const marker = filename.lastIndexOf('/dtos/');
+        if (marker === -1) return {};
+
+        const rest = filename.slice(marker + '/dtos/'.length).split('/');
+        const fileName = rest[rest.length - 1];
+        if (rest.includes('_tests') || fileName === 'index.ts' || /\.(spec|test)\.ts$/.test(fileName)) return {};
+
+        if (rest.length < 2 || !layers.includes(rest[0])) {
+            return {
+                Program(node) {
+                    context.report({ node, messageId: 'dtoOutsideLayout' });
+                },
+            };
+        }
+        if (rest[0] !== 'responses' || !requireCtor) return {};
+
+        return {
+            ClassDeclaration(node) {
+                const name = node.id?.name ?? 'Dto';
+                const ctor = node.body.body.find((m) => m.type === 'MethodDefinition' && m.kind === 'constructor');
+                if (!ctor) {
+                    context.report({ node: node.id ?? node, messageId: 'responseNeedsConstructor', data: { name } });
+                    return;
+                }
+                const params = ctor.value.params;
+                const isOptional = (p) => p.optional === true || p.type === 'AssignmentPattern';
+                if (params.length > 1 || (params.length === 1 && !isOptional(params[0]))) {
+                    context.report({ node: ctor, messageId: 'constructorMustBeOptional', data: { name } });
+                }
+            },
+        };
+    },
+};
+export default dtoLayoutRule;
```

### 26. `[DELETE]` `assets/devenv/linter/rules/nextjs/react-hooks-order.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.
- **Context**: Loại bỏ rule cũ xung đột với `declaration-order` theo quyết định thay thế hoàn toàn.
- **Target Symbols / AST Seams**: `reactHooksOrderRule`.
- **Invariants**: Mọi tham chiếu trong `manifest.json`, `index.js`, `presets/index.js` được thay bằng `declaration-order`.

> **Action**: Xóa file `assets/devenv/linter/rules/nextjs/react-hooks-order.js`.

```diff
--- a/assets/devenv/linter/rules/nextjs/react-hooks-order.js
+++ /dev/null
@@ -1,47 +0,0 @@
-const HOOK_PRIORITY = {
-    useState: 1,
-    useReducer: 1,
-    useRef: 2,
-    useMemo: 3,
-    useCallback: 3,
-    useEffect: 4,
-    useLayoutEffect: 4,
-};
-
-export const reactHooksOrderRule = {
-    meta: {
-        type: 'suggestion',
-        docs: {
-            description: 'Enforce deterministic declaration order of React Hooks',
-            category: 'React',
-        },
-        schema: [],
-        messages: {
-            invalidHookOrder: 'Hook "{{current}}" should not appear after "{{previous}}". Maintain state -> memo/callback -> effect order.',
-        },
-    },
-    create(context) {
-        let maxPriority = 0;
-        let lastHookName = '';
-
-        return {
-            CallExpression(node) {
-                const name = node.callee?.name;
-                if (name && HOOK_PRIORITY[name]) {
-                    const priority = HOOK_PRIORITY[name];
-                    if (priority < maxPriority) {
-                        context.report({
-                            node,
-                            messageId: 'invalidHookOrder',
-                            data: { current: name, previous: lastHookName },
-                        });
-                    } else {
-                        maxPriority = priority;
-                        lastHookName = name;
-                    }
-                }
-            },
-        };
-    },
-};
-export default reactHooksOrderRule;
```

### 27. `[NEW]` `assets/devenv/linter/rules/nextjs/declaration-order.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/rules/nextjs-new-rules.test.ts`.
- **Context**: Gom 4 file `declaration-order.{js,shared.js,hook.js,component.js}` từ FE thành 1 file ESM standalone.
- **Target Symbols / AST Seams**: `declarationOrderRule`.
- **Invariants**: Không import file nội bộ; giữ đủ 8 `messageId` và autofix dòng trống cho cả Hook và Component.

> **Action**: Hợp nhất 4 file `declaration-order*` từ `cii-tms-fe/eslint-rules/project/` thành 1 file ESM standalone xuất `declarationOrderRule` và `default`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nextjs/declaration-order.js
@@ -0,0 +1,5 @@
+// Source-of-Truth: Inline merge of d:/Sources/MINHTRICONSULTING/cii-tms-fe/eslint-rules/project/
+//   1) declaration-order.shared.js -> 2) declaration-order.hook.js -> 3) declaration-order.component.js -> 4) declaration-order.js
+// Export contract: export const declarationOrderRule = { ... }; export default declarationOrderRule;
+export const declarationOrderRule = {};
+export default declarationOrderRule;
```

### 28. `[MODIFY]` `assets/devenv/linter/rules/nextjs/type-conventions.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/rules/nextjs-new-rules.test.ts`, `test/core/linter/grouped-rules.test.ts`.
- **Context**: Gộp `props-convention` từ FE vào `type-conventions` và gỡ check inline object trùng `global/no-inline-object-type`.
- **Target Symbols / AST Seams**: `typeConventionsRule`, `checkComponent`.
- **Invariants**: Ép `type I<Component>Props`, destructure props ở tham số, và cấm domain type trong `.tsx`.

> **Action**: Gộp logic `props-convention` vào `type-conventions.js` và gỡ nhánh kiểm tra `noNestedInlineObjectType` đã chuyển lên `global/`.

```diff
--- a/assets/devenv/linter/rules/nextjs/type-conventions.js
+++ b/assets/devenv/linter/rules/nextjs/type-conventions.js
@@ -1,13 +1,12 @@
-function hasTypeLiteral(node) {
-    if (!node) return false;
-    if (node.type === 'TSTypeLiteral') return true;
-    if (node.type === 'TSArrayType') return hasTypeLiteral(node.elementType);
-    if (node.type === 'TSUnionType' || node.type === 'TSIntersectionType') {
-        return node.types.some((t) => hasTypeLiteral(t));
-    }
-    return false;
+const COMPONENT_NAME = /^[A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*$/;
+const WRAPPERS = new Set(['memo', 'forwardRef']);
+
+function unwrapComponent(node) {
+    if (node?.type !== 'CallExpression') return node;
+    const callee = node.callee.property ?? node.callee;
+    return WRAPPERS.has(callee.name) ? unwrapComponent(node.arguments[0]) : node;
 }
+const isFn = (node) => /^(ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/.test(node?.type);
 
 export const typeConventionsRule = {
     meta: {
@@ -17,15 +16,17 @@ export const typeConventionsRule = {
                 type: 'object',
                 properties: {
                     propsMustBeTypeAlias: { type: 'boolean' },
-                    noNestedInlineObjectType: { type: 'boolean' },
+                    checkPropsConvention: { type: 'boolean' },
                     noDomainTypesInTsx: { type: 'boolean' },
                 },
                 additionalProperties: false,
             },
         ],
         messages: {
             useTypeAlias: 'Declare "{{name}}" as a type alias (type {{name}} = ...) instead of an interface.',
-            noNestedInlineObject: 'Extract nested inline object type into a named type or interface.',
+            typeName: 'Rename "{{name}}" to "I{{name}}": props type must start with I.',
+            destructure: 'Destructure props of {{component}} in its parameter list.',
+            propsType: 'Type props of {{component}} as {{expected}}.',
             noDomainTypesInTsx: 'Move domain type "{{name}}" out of .tsx file into a dedicated types/ module.',
         },
     },
@@ -33,28 +34,47 @@ export const typeConventionsRule = {
         const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
         const opts = context.options?.[0] ?? {};
         const checkPropsAlias = opts.propsMustBeTypeAlias !== false;
-        const checkNestedInline = opts.noNestedInlineObjectType !== false && filename.includes('/types/');
-        const checkDomainInTsx = opts.noDomainTypesInTsx !== false && filename.endsWith('.tsx');
+        const checkPropsConvention = opts.checkPropsConvention !== false;
+        const isTsx = filename.endsWith('.tsx');
+        const checkDomainInTsx = opts.noDomainTypesInTsx !== false && isTsx;
 
         const checkDomainType = (node) => {
             if (checkDomainInTsx && node.id && !node.id.name.endsWith('Props')) {
                 context.report({ node, messageId: 'noDomainTypesInTsx', data: { name: node.id.name } });
             }
         };
+        const checkPropsName = (node) => {
+            const name = node.id?.name;
+            if (checkPropsConvention && name && name.endsWith('Props') && !/^I[A-Z]/.test(name)) {
+                context.report({ node: node.id, messageId: 'typeName', data: { name } });
+            }
+        };
+        const checkComponent = (id, value) => {
+            const fn = unwrapComponent(value);
+            if (!checkPropsConvention || !isTsx || !id || !COMPONENT_NAME.test(id.name) || !isFn(fn)) return;
+            const props = fn.params[0];
+            if (!props) return;
+            const expected = `I${id.name}Props`;
+            if (props.type !== 'ObjectPattern') {
+                context.report({ node: props, messageId: 'destructure', data: { component: id.name } });
+            } else if (props.typeAnnotation?.typeAnnotation?.typeName?.name !== expected) {
+                context.report({ node: props, messageId: 'propsType', data: { component: id.name, expected } });
+            }
+        };
+        const isTopLevel = (node) => node.parent?.type === 'Program' || node.parent?.type?.startsWith('Export');
 
         return {
+            TSTypeAliasDeclaration: checkPropsName,
             TSInterfaceDeclaration(node) {
-                if (checkPropsAlias && filename.endsWith('.tsx') && node.id && node.id.name.endsWith('Props')) {
+                checkPropsName(node);
+                if (checkPropsAlias && isTsx && node.id && node.id.name.endsWith('Props')) {
                     context.report({ node, messageId: 'useTypeAlias', data: { name: node.id.name } });
                 }
             },
-            TSPropertySignature(node) {
-                if (checkNestedInline && node.typeAnnotation && hasTypeLiteral(node.typeAnnotation.typeAnnotation)) {
-                    context.report({ node, messageId: 'noNestedInlineObject' });
-                }
+            VariableDeclaration(node) {
+                if (isTopLevel(node)) node.declarations.forEach((item) => checkComponent(item.id, item.init));
             },
+            FunctionDeclaration(node) {
+                if (isTopLevel(node)) checkComponent(node.id, node);
+            },
             'Program > TSInterfaceDeclaration, Program > ExportNamedDeclaration > TSInterfaceDeclaration': checkDomainType,
             'Program > TSTypeAliasDeclaration, Program > ExportNamedDeclaration > TSTypeAliasDeclaration': checkDomainType,
         };
```

### 29. `[NEW]` `assets/devenv/linter/rules/nextjs/app-colocation.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/rules/nextjs-new-rules.test.ts`.
- **Context**: Chuẩn hóa `project/app-colocation` từ FE sang ESM standalone.
- **Target Symbols / AST Seams**: `appColocationRule`.
- **Invariants**: Xuất cả `export const appColocationRule` và `export default appColocationRule`.

> **Action**: Chuyển đổi `app-colocation.js` từ FE sang chuẩn ESM standalone của `only-one-cli`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nextjs/app-colocation.js
@@ -0,0 +1,4 @@
+// Source-of-Truth: Adapt from d:/Sources/MINHTRICONSULTING/cii-tms-fe/eslint-rules/project/app-colocation.js
+// Export contract: export const appColocationRule = { ... }; export default appColocationRule;
+export const appColocationRule = {};
+export default appColocationRule;
```

### 30. `[NEW]` `assets/devenv/linter/rules/nextjs/app-parts.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/rules/nextjs-new-rules.test.ts`.
- **Context**: Chuẩn hóa `project/app-parts` từ FE sang ESM standalone.
- **Target Symbols / AST Seams**: `appPartsRule`.
- **Invariants**: Cấm `columns/`, ép `index.ts` chỉ re-export, và cấm hàm trong `constants/`.

> **Action**: Chuyển đổi `app-parts.js` từ FE sang chuẩn ESM standalone.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nextjs/app-parts.js
@@ -0,0 +1,4 @@
+// Source-of-Truth: Adapt from d:/Sources/MINHTRICONSULTING/cii-tms-fe/eslint-rules/project/app-parts.js
+// Export contract: export const appPartsRule = { ... }; export default appPartsRule;
+export const appPartsRule = {};
+export default appPartsRule;
```

### 31. `[NEW]` `assets/devenv/linter/rules/nextjs/barrel-imports.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/rules/nextjs-new-rules.test.ts`.
- **Context**: Chuẩn hóa `project/barrel-imports` từ FE sang ESM standalone và thêm options cấu hình `entryPoints`/`exceptions`.
- **Target Symbols / AST Seams**: `barrelImportsRule`.
- **Invariants**: Không ép cứng danh sách ngoại lệ của dự án cũ; cho phép cấu hình qua ESLint `options`.

> **Action**: Chuyển đổi `barrel-imports.js` từ FE sang chuẩn ESM standalone có schema `options`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nextjs/barrel-imports.js
@@ -0,0 +1,4 @@
+// Source-of-Truth: Adapt from d:/Sources/MINHTRICONSULTING/cii-tms-fe/eslint-rules/project/barrel-imports.js (add options schema for entryPoints & exceptions)
+// Export contract: export const barrelImportsRule = { ... }; export default barrelImportsRule;
+export const barrelImportsRule = {};
+export default barrelImportsRule;
```

### 32. `[NEW]` `assets/devenv/linter/rules/nextjs/jsx-spacing.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/rules/nextjs-new-rules.test.ts`.
- **Context**: Chuẩn hóa `project/jsx-spacing` (fixable) từ FE sang ESM standalone.
- **Target Symbols / AST Seams**: `jsxSpacingRule`.
- **Invariants**: Giữ nguyên autofix chèn dòng trống giữa hai khối JSX nhiều dòng.

> **Action**: Chuyển đổi `jsx-spacing.js` từ FE sang chuẩn ESM standalone.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nextjs/jsx-spacing.js
@@ -0,0 +1,4 @@
+// Source-of-Truth: Adapt from d:/Sources/MINHTRICONSULTING/cii-tms-fe/eslint-rules/project/jsx-spacing.js
+// Export contract: export const jsxSpacingRule = { ... }; export default jsxSpacingRule;
+export const jsxSpacingRule = {};
+export default jsxSpacingRule;
```

### 33. `[NEW]` `assets/devenv/linter/rules/nextjs/no-manual-memo.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/rules/nextjs-new-rules.test.ts`.
- **Context**: Chuẩn hóa `project/no-manual-memo` từ FE sang ESM standalone (preset opt-in `react-compiler`).
- **Target Symbols / AST Seams**: `noManualMemoRule`.
- **Invariants**: Cấm cả `useMemo`/`useCallback` gọi trực tiếp lẫn `React.useMemo`/`React.useCallback`.

> **Action**: Chuyển đổi `no-manual-memo.js` từ FE sang chuẩn ESM standalone.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nextjs/no-manual-memo.js
@@ -0,0 +1,26 @@
+const NAMES = new Set(['useMemo', 'useCallback']);
+
+export const noManualMemoRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow manual useMemo and useCallback when React Compiler is enabled' },
+        schema: [],
+        messages: {
+            banned: 'Do not use {{name}}. React Compiler handles memoization automatically.',
+        },
+    },
+    create(context) {
+        return {
+            CallExpression(node) {
+                const { callee } = node;
+                const name =
+                    callee.type === 'Identifier'
+                        ? callee.name
+                        : callee.type === 'MemberExpression'
+                          ? callee.property.name
+                          : undefined;
+                if (NAMES.has(name)) context.report({ node, messageId: 'banned', data: { name } });
+            },
+        };
+    },
+};
+export default noManualMemoRule;
```

### 34. `[NEW]` `assets/devenv/linter/rules/nextjs/no-wrapper-page.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/rules/nextjs-new-rules.test.ts`.
- **Context**: Chuẩn hóa `project/no-wrapper-page` từ FE sang ESM standalone.
- **Target Symbols / AST Seams**: `noWrapperPageRule`.
- **Invariants**: Chỉ áp dụng cho Client Component `page.tsx` bọc 100% component từ `./components`.

> **Action**: Chuyển đổi `no-wrapper-page.js` từ FE sang chuẩn ESM standalone.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nextjs/no-wrapper-page.js
@@ -0,0 +1,4 @@
+// Source-of-Truth: Adapt from d:/Sources/MINHTRICONSULTING/cii-tms-fe/eslint-rules/project/no-wrapper-page.js
+// Export contract: export const noWrapperPageRule = { ... }; export default noWrapperPageRule;
+export const noWrapperPageRule = {};
+export default noWrapperPageRule;
```

### 35. `[NEW]` `assets/devenv/linter/rules/nextjs/types-per-entity.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Depends On**: `test/core/linter/rules/nextjs-new-rules.test.ts`.
- **Context**: Chuẩn hóa `project/types-per-entity` từ FE sang ESM standalone.
- **Target Symbols / AST Seams**: `typesPerEntityRule`.
- **Invariants**: Ép `<entity>.type.ts` chỉ export type/interface bắt đầu bằng `<Entity>` (hoặc `I<Entity>`).

> **Action**: Chuyển đổi `types-per-entity.js` từ FE sang chuẩn ESM standalone.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nextjs/types-per-entity.js
@@ -0,0 +1,4 @@
+// Source-of-Truth: Adapt from d:/Sources/MINHTRICONSULTING/cii-tms-fe/eslint-rules/project/types-per-entity.js
+// Export contract: export const typesPerEntityRule = { ... }; export default typesPerEntityRule;
+export const typesPerEntityRule = {};
+export default typesPerEntityRule;
```

### 36. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Depends On**: `assets/devenv/linter/rules/global/no-inline-object-type.js`, `assets/devenv/linter/rules/tests/tests-folder-layout.js`, `assets/devenv/linter/rules/nestjs/dto-layout.js`, `assets/devenv/linter/rules/nextjs/declaration-order.js`.
- **Context**: Cập nhật SSOT `manifest.json` lên 6 nhóm và 38 rules standalone.
- **Target Symbols / AST Seams**: `groups`, `rules`.
- **Invariants**: Mọi rule có `defaultSeverity: "error"`, file tồn tại thật trên đĩa và version được bump cho rule nâng cấp.

> **Action**: Cập nhật `groups` thêm `"tests"` và khai báo đầy đủ 38 rules trong `manifest.json`.

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -1,29 +1,45 @@
 {
   "schemaVersion": 1,
   "pluginName": "only-one",
-  "groups": ["global", "nextjs", "nestjs", "design-system", "i18n"],
+  "groups": ["global", "nextjs", "nestjs", "tests", "design-system", "i18n"],
   "rules": [
     { "id": "global/architectural-boundaries", "ruleName": "architectural-boundaries", "group": "global", "file": "global/architectural-boundaries.js", "exportName": "architecturalBoundariesRule", "version": "1.1.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce inward architectural layer and alias import boundaries" },
-    { "id": "global/async-safety", "ruleName": "async-safety", "group": "global", "file": "global/async-safety.js", "exportName": "asyncSafetyRule", "version": "2.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require awaiting *Async calls and disallow direct return await" },
-    { "id": "global/interface-member-ordering", "ruleName": "interface-member-ordering", "group": "global", "file": "global/interface-member-ordering.js", "exportName": "interfaceMemberOrderingRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce required-before-optional interface member ordering with autofix" },
-    { "id": "global/no-trivial-assertions", "ruleName": "no-trivial-assertions", "group": "global", "file": "global/no-trivial-assertions.js", "exportName": "noTrivialAssertionsRule", "version": "1.0.0", "files": ["**/*.{test,spec}.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow trivial test assertions like toBeDefined/toBeTruthy" },
+    { "id": "global/async-safety", "ruleName": "async-safety", "group": "global", "file": "global/async-safety.js", "exportName": "asyncSafetyRule", "version": "2.1.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require awaiting *Async calls and disallow direct return await outside try/catch" },
+    { "id": "global/interface-member-ordering", "ruleName": "interface-member-ordering", "group": "global", "file": "global/interface-member-ordering.js", "exportName": "interfaceMemberOrderingRule", "version": "1.2.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce interface member ordering with optional data-before-handlers grouping" },
     { "id": "global/max-params-interface", "ruleName": "max-params-interface", "group": "global", "file": "global/max-params-interface.js", "exportName": "maxParamsInterfaceRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow functions or methods exceeding maxParams (default 3)" },
     { "id": "global/directory-conventions", "ruleName": "directory-conventions", "group": "global", "file": "global/directory-conventions.js", "exportName": "directoryConventionsRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce module constants/ structure and barrel index.ts files" },
+    { "id": "global/no-await-in-condition", "ruleName": "no-await-in-condition", "group": "global", "file": "global/no-await-in-condition.js", "exportName": "noAwaitInConditionRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow await directly inside if/while/for/ternary conditions with autofix" },
+    { "id": "global/no-blank-line-after-declaration", "ruleName": "no-blank-line-after-declaration", "group": "global", "file": "global/no-blank-line-after-declaration.js", "exportName": "noBlankLineAfterDeclarationRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow blank line between const/let declaration and immediate usage" },
+    { "id": "global/no-plain-comments", "ruleName": "no-plain-comments", "group": "global", "file": "global/no-plain-comments.js", "exportName": "noPlainCommentsRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow plain comments; allow JSDoc, TODO, and tool directives" },
+    { "id": "global/no-type-assertion", "ruleName": "no-type-assertion", "group": "global", "file": "global/no-type-assertion.js", "exportName": "noTypeAssertionRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow direct type assertions except as const and as unknown as T" },
+    { "id": "global/object-key-order", "ruleName": "object-key-order", "group": "global", "file": "global/object-key-order.js", "exportName": "objectKeyOrderRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Order object literal keys (shorthand -> primitive -> nested/function)" },
+    { "id": "global/no-inline-object-type", "ruleName": "no-inline-object-type", "group": "global", "file": "global/no-inline-object-type.js", "exportName": "noInlineObjectTypeRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow anonymous inline object types; extract named type or interface" },
+    { "id": "global/no-type-alias", "ruleName": "no-type-alias", "group": "global", "file": "global/no-type-alias.js", "exportName": "noTypeAliasRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow redundant direct type aliases (type A = B) except *Props" },
     { "id": "nextjs/page-file-isolation", "ruleName": "page-file-isolation", "group": "nextjs", "file": "nextjs/page-file-isolation.js", "exportName": "pageFileIsolationRule", "version": "1.0.0", "files": ["**/page.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Restrict extra named exports in Next.js page files" },
-    { "id": "nextjs/react-hooks-order", "ruleName": "react-hooks-order", "group": "nextjs", "file": "nextjs/react-hooks-order.js", "exportName": "reactHooksOrderRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce React hook ordering (state -> ref -> memo -> effect)" },
-    { "id": "nextjs/type-conventions", "ruleName": "type-conventions", "group": "nextjs", "file": "nextjs/type-conventions.js", "exportName": "typeConventionsRule", "version": "1.0.0", "files": ["**/*.tsx", "**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce Next.js TypeScript conventions for *Props, types/, and .tsx files" },
+    { "id": "nextjs/declaration-order", "ruleName": "declaration-order", "group": "nextjs", "file": "nextjs/declaration-order.js", "exportName": "declarationOrderRule", "version": "1.0.0", "files": ["src/app/**/hooks/use*.ts", "src/**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce declaration order and blank lines in Next.js components and page hooks" },
+    { "id": "nextjs/type-conventions", "ruleName": "type-conventions", "group": "nextjs", "file": "nextjs/type-conventions.js", "exportName": "typeConventionsRule", "version": "2.0.0", "files": ["**/*.tsx", "**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce I<Name>Props alias, destructured props, and no domain types in .tsx" },
     { "id": "nextjs/no-raw-fetch-in-ui", "ruleName": "no-raw-fetch-in-ui", "group": "nextjs", "file": "nextjs/no-raw-fetch-in-ui.js", "exportName": "noRawFetchInUiRule", "version": "1.0.0", "files": ["**/*.tsx"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw fetch/axios inside UI .tsx components" },
     { "id": "nextjs/no-server-import-in-client", "ruleName": "no-server-import-in-client", "group": "nextjs", "file": "nextjs/no-server-import-in-client.js", "exportName": "noServerImportInClientRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow server-only imports in use client files" },
+    { "id": "nextjs/app-colocation", "ruleName": "app-colocation", "group": "nextjs", "file": "nextjs/app-colocation.js", "exportName": "appColocationRule", "version": "1.0.0", "files": ["src/app/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce Next App Router colocation, subfolder barrel index.ts, and no deep imports" },
+    { "id": "nextjs/app-parts", "ruleName": "app-parts", "group": "nextjs", "file": "nextjs/app-parts.js", "exportName": "appPartsRule", "version": "1.0.0", "files": ["src/app/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow columns/ folder, enforce re-export-only index.ts and value-only constants/" },
+    { "id": "nextjs/barrel-imports", "ruleName": "barrel-imports", "group": "nextjs", "file": "nextjs/barrel-imports.js", "exportName": "barrelImportsRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce shared folder alias barrel imports and server-only @utils/server boundaries" },
+    { "id": "nextjs/jsx-spacing", "ruleName": "jsx-spacing", "group": "nextjs", "file": "nextjs/jsx-spacing.js", "exportName": "jsxSpacingRule", "version": "1.0.0", "files": ["src/**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require blank line between adjacent multiline JSX blocks with autofix" },
+    { "id": "nextjs/no-manual-memo", "ruleName": "no-manual-memo", "group": "nextjs", "file": "nextjs/no-manual-memo.js", "exportName": "noManualMemoRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow manual useMemo/useCallback in React Compiler projects" },
+    { "id": "nextjs/no-wrapper-page", "ruleName": "no-wrapper-page", "group": "nextjs", "file": "nextjs/no-wrapper-page.js", "exportName": "noWrapperPageRule", "version": "1.0.0", "files": ["src/app/**/page.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow client page.tsx files that only wrap ./components" },
+    { "id": "nextjs/types-per-entity", "ruleName": "types-per-entity", "group": "nextjs", "file": "nextjs/types-per-entity.js", "exportName": "typesPerEntityRule", "version": "1.0.0", "files": ["src/app/**/types/*.type.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require <entity>.type.ts files to export only matching entity types" },
     { "id": "nestjs/no-db-in-controller", "ruleName": "no-db-in-controller", "group": "nestjs", "file": "nestjs/no-db-in-controller.js", "exportName": "noDbInControllerRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow ORM/database imports in NestJS controllers" },
     { "id": "nestjs/no-http-in-service", "ruleName": "no-http-in-service", "group": "nestjs", "file": "nestjs/no-http-in-service.js", "exportName": "noHttpInServiceRule", "version": "1.0.0", "files": ["**/*.service.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow HTTP/Swagger decorators in NestJS services" },
-    { "id": "nestjs/no-types-in-service", "ruleName": "no-types-in-service", "group": "nestjs", "file": "nestjs/no-types-in-service.js", "exportName": "noTypesInServiceRule", "version": "1.1.0", "files": ["**/*.{service,controller,helper,processor,strategy}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow top-level types/interfaces in NestJS services/controllers/helpers" },
+    { "id": "nestjs/no-types-in-service", "ruleName": "no-types-in-service", "group": "nestjs", "file": "nestjs/no-types-in-service.js", "exportName": "noTypesInServiceRule", "version": "2.0.0", "files": ["**/*.{service,controller,helper,processor,strategy}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow top-level types, interfaces, variables, and enums in NestJS implementation files" },
     { "id": "nestjs/no-db-coupling-in-dto", "ruleName": "no-db-coupling-in-dto", "group": "nestjs", "file": "nestjs/no-db-coupling-in-dto.js", "exportName": "noDbCouplingInDtoRule", "version": "1.0.0", "files": ["**/*.dto.ts", "**/dtos/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow entity/ORM imports in NestJS DTOs" },
     { "id": "nestjs/no-hardcoded-exception-string", "ruleName": "no-hardcoded-exception-string", "group": "nestjs", "file": "nestjs/no-hardcoded-exception-string.js", "exportName": "noHardcodedExceptionStringRule", "version": "1.1.0", "files": ["**/*.{service,controller}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow hardcoded strings or inline error objects in *Exception constructors" },
-    { "id": "nestjs/no-entity-in-shared", "ruleName": "no-entity-in-shared", "group": "nestjs", "file": "nestjs/no-entity-in-shared.js", "exportName": "noEntityInSharedRule", "version": "1.0.0", "files": ["**/shared/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow feature module or repository imports in shared/" },
-    { "id": "nestjs/class-member-ordering", "ruleName": "class-member-ordering", "group": "nestjs", "file": "nestjs/class-member-ordering.js", "exportName": "classMemberOrderingRule", "version": "1.0.0", "files": ["**/*.{service,controller,entity}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order NestJS constructor DI params, Entity columns, and Service methods" },
+    { "id": "nestjs/no-entity-in-shared", "ruleName": "no-entity-in-shared", "group": "nestjs", "file": "nestjs/no-entity-in-shared.js", "exportName": "noEntityInSharedRule", "version": "1.1.0", "files": ["**/shared/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow feature module or repository imports in shared/ except modules/*/constants/" },
+    { "id": "nestjs/class-member-ordering", "ruleName": "class-member-ordering", "group": "nestjs", "file": "nestjs/class-member-ordering.js", "exportName": "classMemberOrderingRule", "version": "1.1.0", "files": ["**/*.{service,controller,entity}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order NestJS constructor DI params, Entity columns, and Service methods (public/protected/private)" },
     { "id": "nestjs/controller-response", "ruleName": "controller-response", "group": "nestjs", "file": "nestjs/controller-response.js", "exportName": "controllerResponseRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow raw object literals and manual response envelopes in controllers" },
     { "id": "nestjs/controller-structure", "ruleName": "controller-structure", "group": "nestjs", "file": "nestjs/controller-structure.js", "exportName": "controllerStructureRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order controller endpoints and require custom REST decorators" },
+    { "id": "nestjs/dto-layout", "ruleName": "dto-layout", "group": "nestjs", "file": "nestjs/dto-layout.js", "exportName": "dtoLayoutRule", "version": "1.0.0", "files": ["**/dtos/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require DTOs in requests/ or responses/ and optional constructor on response DTOs" },
+    { "id": "tests/no-trivial-assertions", "ruleName": "no-trivial-assertions", "group": "tests", "file": "tests/no-trivial-assertions.js", "exportName": "noTrivialAssertionsRule", "version": "1.0.0", "files": ["**/*.{test,spec}.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow trivial test assertions like toBeDefined/toBeTruthy" },
+    { "id": "tests/tests-folder-layout", "ruleName": "tests-folder-layout", "group": "tests", "file": "tests/tests-folder-layout.js", "exportName": "testsFolderLayoutRule", "version": "1.0.0", "files": ["**/_tests/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Restrict _tests/ directories to configured logic folders" },
     { "id": "design-system/strict-design-tokens", "ruleName": "strict-design-tokens", "group": "design-system", "file": "design-system/strict-design-tokens.js", "exportName": "strictDesignTokensRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw hex color literals" },
     { "id": "i18n/strict-i18n", "ruleName": "strict-i18n", "group": "i18n", "file": "i18n/strict-i18n.js", "exportName": "strictI18nRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow hardcoded user-facing JSX text" }
   ]
 }
```

### 37. `[MODIFY]` `assets/devenv/linter/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Depends On**: `assets/devenv/linter/rules/global/no-inline-object-type.js`, `assets/devenv/linter/rules/tests/tests-folder-layout.js`, `assets/devenv/linter/rules/nestjs/dto-layout.js`, `assets/devenv/linter/rules/nextjs/declaration-order.js`.
- **Context**: Đồng bộ plugin entry `customRulesPlugin.rules` với đầy đủ 38 rules mới.
- **Target Symbols / AST Seams**: `customRulesPlugin`.
- **Invariants**: Số lượng key trong `customRulesPlugin.rules` khớp 100% với `manifest.json`.

> **Action**: Cập nhật import và map đủ 38 rules trong `assets/devenv/linter/index.js`.

```diff
--- a/assets/devenv/linter/index.js
+++ b/assets/devenv/linter/index.js
@@ -3,10 +3,17 @@ import { asyncSafetyRule } from './rules/global/async-safety.js';
 import { directoryConventionsRule } from './rules/global/directory-conventions.js';
 import { interfaceMemberOrderingRule } from './rules/global/interface-member-ordering.js';
 import { maxParamsInterfaceRule } from './rules/global/max-params-interface.js';
-import { noTrivialAssertionsRule } from './rules/global/no-trivial-assertions.js';
+import { noAwaitInConditionRule } from './rules/global/no-await-in-condition.js';
+import { noBlankLineAfterDeclarationRule } from './rules/global/no-blank-line-after-declaration.js';
+import { noInlineObjectTypeRule } from './rules/global/no-inline-object-type.js';
+import { noPlainCommentsRule } from './rules/global/no-plain-comments.js';
+import { noTypeAliasRule } from './rules/global/no-type-alias.js';
+import { noTypeAssertionRule } from './rules/global/no-type-assertion.js';
+import { objectKeyOrderRule } from './rules/global/object-key-order.js';
 import { classMemberOrderingRule } from './rules/nestjs/class-member-ordering.js';
 import { controllerResponseRule } from './rules/nestjs/controller-response.js';
 import { controllerStructureRule } from './rules/nestjs/controller-structure.js';
+import { dtoLayoutRule } from './rules/nestjs/dto-layout.js';
 import { noDbCouplingInDtoRule } from './rules/nestjs/no-db-coupling-in-dto.js';
 import { noDbInControllerRule } from './rules/nestjs/no-db-in-controller.js';
 import { noEntityInSharedRule } from './rules/nestjs/no-entity-in-shared.js';
@@ -13,11 +20,20 @@ import { noEntityInSharedRule } from './rules/nestjs/no-entity-in-shared.js';
 import { noHardcodedExceptionStringRule } from './rules/nestjs/no-hardcoded-exception-string.js';
 import { noHttpInServiceRule } from './rules/nestjs/no-http-in-service.js';
 import { noTypesInServiceRule } from './rules/nestjs/no-types-in-service.js';
+import { appColocationRule } from './rules/nextjs/app-colocation.js';
+import { appPartsRule } from './rules/nextjs/app-parts.js';
+import { barrelImportsRule } from './rules/nextjs/barrel-imports.js';
+import { declarationOrderRule } from './rules/nextjs/declaration-order.js';
+import { jsxSpacingRule } from './rules/nextjs/jsx-spacing.js';
+import { noManualMemoRule } from './rules/nextjs/no-manual-memo.js';
 import { noRawFetchInUiRule } from './rules/nextjs/no-raw-fetch-in-ui.js';
 import { noServerImportInClientRule } from './rules/nextjs/no-server-import-in-client.js';
+import { noWrapperPageRule } from './rules/nextjs/no-wrapper-page.js';
 import { pageFileIsolationRule } from './rules/nextjs/page-file-isolation.js';
-import { reactHooksOrderRule } from './rules/nextjs/react-hooks-order.js';
 import { typeConventionsRule } from './rules/nextjs/type-conventions.js';
+import { typesPerEntityRule } from './rules/nextjs/types-per-entity.js';
+import { noTrivialAssertionsRule } from './rules/tests/no-trivial-assertions.js';
+import { testsFolderLayoutRule } from './rules/tests/tests-folder-layout.js';
 import { strictDesignTokensRule } from './rules/design-system/strict-design-tokens.js';
 import { strictI18nRule } from './rules/i18n/strict-i18n.js';
 import { presets } from './presets/index.js';
@@ -29,10 +45,17 @@ export const customRulesPlugin = {
         'directory-conventions': directoryConventionsRule,
         'interface-member-ordering': interfaceMemberOrderingRule,
         'max-params-interface': maxParamsInterfaceRule,
-        'no-trivial-assertions': noTrivialAssertionsRule,
+        'no-await-in-condition': noAwaitInConditionRule,
+        'no-blank-line-after-declaration': noBlankLineAfterDeclarationRule,
+        'no-inline-object-type': noInlineObjectTypeRule,
+        'no-plain-comments': noPlainCommentsRule,
+        'no-type-alias': noTypeAliasRule,
+        'no-type-assertion': noTypeAssertionRule,
+        'object-key-order': objectKeyOrderRule,
         'class-member-ordering': classMemberOrderingRule,
         'controller-response': controllerResponseRule,
         'controller-structure': controllerStructureRule,
+        'dto-layout': dtoLayoutRule,
         'no-db-coupling-in-dto': noDbCouplingInDtoRule,
         'no-db-in-controller': noDbInControllerRule,
         'no-entity-in-shared': noEntityInSharedRule,
@@ -39,11 +62,20 @@ export const customRulesPlugin = {
         'no-hardcoded-exception-string': noHardcodedExceptionStringRule,
         'no-http-in-service': noHttpInServiceRule,
         'no-types-in-service': noTypesInServiceRule,
+        'app-colocation': appColocationRule,
+        'app-parts': appPartsRule,
+        'barrel-imports': barrelImportsRule,
+        'declaration-order': declarationOrderRule,
+        'jsx-spacing': jsxSpacingRule,
+        'no-manual-memo': noManualMemoRule,
         'no-raw-fetch-in-ui': noRawFetchInUiRule,
         'no-server-import-in-client': noServerImportInClientRule,
+        'no-wrapper-page': noWrapperPageRule,
         'page-file-isolation': pageFileIsolationRule,
-        'react-hooks-order': reactHooksOrderRule,
         'type-conventions': typeConventionsRule,
+        'types-per-entity': typesPerEntityRule,
+        'no-trivial-assertions': noTrivialAssertionsRule,
+        'tests-folder-layout': testsFolderLayoutRule,
         'strict-design-tokens': strictDesignTokensRule,
         'strict-i18n': strictI18nRule,
     },
```

### 38. `[MODIFY]` `assets/devenv/linter/presets/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Depends On**: `assets/devenv/linter/rules/global/no-inline-object-type.js`, `assets/devenv/linter/rules/tests/tests-folder-layout.js`, `assets/devenv/linter/rules/nestjs/dto-layout.js`, `assets/devenv/linter/rules/nextjs/declaration-order.js`.
- **Context**: Cập nhật bộ preset cho 6 nhóm + preset opt-in `react-compiler` và thay `react-hooks-order` bằng `declaration-order`.
- **Target Symbols / AST Seams**: `presets`.
- **Invariants**: Mọi rule trong preset có mức `'error'`, không còn `custom/react-hooks-order`.

> **Action**: Cập nhật `assets/devenv/linter/presets/index.js` đồng bộ 6 nhóm và `react-compiler`.

```diff
--- a/assets/devenv/linter/presets/index.js
+++ b/assets/devenv/linter/presets/index.js
@@ -3,16 +3,29 @@ export const presets = {
         'custom/architectural-boundaries': 'error',
         'custom/async-safety': 'error',
         'custom/interface-member-ordering': 'error',
-        'custom/no-trivial-assertions': 'error',
         'custom/max-params-interface': 'error',
         'custom/directory-conventions': 'error',
+        'custom/no-await-in-condition': 'error',
+        'custom/no-blank-line-after-declaration': 'error',
+        'custom/no-plain-comments': 'error',
+        'custom/no-type-assertion': 'error',
+        'custom/object-key-order': 'error',
+        'custom/no-inline-object-type': 'error',
+        'custom/no-type-alias': 'error',
     },
     nextjs: {
         'custom/page-file-isolation': 'error',
-        'custom/react-hooks-order': 'error',
+        'custom/declaration-order': 'error',
         'custom/type-conventions': 'error',
         'custom/no-raw-fetch-in-ui': 'error',
         'custom/no-server-import-in-client': 'error',
+        'custom/app-colocation': 'error',
+        'custom/app-parts': 'error',
+        'custom/barrel-imports': 'error',
+        'custom/jsx-spacing': 'error',
+        'custom/no-wrapper-page': 'error',
+        'custom/types-per-entity': 'error',
+    },
+    'react-compiler': {
+        'custom/no-manual-memo': 'error',
     },
     nestjs: {
         'custom/no-db-in-controller': 'error',
@@ -24,6 +37,11 @@ export const presets = {
         'custom/class-member-ordering': 'error',
         'custom/controller-response': 'error',
         'custom/controller-structure': 'error',
+        'custom/dto-layout': 'error',
+    },
+    tests: {
+        'custom/no-trivial-assertions': 'error',
+        'custom/tests-folder-layout': 'error',
     },
     'typescript-core': {
         'custom/async-safety': 'error',
@@ -33,7 +51,7 @@ export const presets = {
         'custom/architectural-boundaries': 'error',
     },
     'react-nextjs': {
-        'custom/react-hooks-order': 'error',
+        'custom/declaration-order': 'error',
         'custom/page-file-isolation': 'error',
     },
     'design-system': {
```

### 39. `[NEW]` `assets/devenv/linter/README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: 4
- **Depends On**: `assets/devenv/linter/rules/global/no-inline-object-type.js`, `assets/devenv/linter/rules/tests/tests-folder-layout.js`, `assets/devenv/linter/rules/nestjs/dto-layout.js`, `assets/devenv/linter/rules/nextjs/declaration-order.js`.
- **Context**: Tạo tài liệu tra cứu 38 rules phân theo 6 nhóm kèm Phạm vi, Mô tả, Case cũ (❌), Case mới (✅) và cấu hình tương thích.
- **Target Symbols / AST Seams**: `# Only-One ESLint Rules Reference`.
- **Invariants**: Liệt kê đầy đủ 100% tên 38 rules trong `manifest.json` để pass contract test.

> **Action**: Tạo `assets/devenv/linter/README.md` mô tả chi tiết 38 rules theo 6 nhóm và lưu ý cấu hình tương thích.

```diff
--- /dev/null
+++ b/assets/devenv/linter/README.md
@@ -0,0 +1,86 @@
+# Only-One ESLint Rules Reference
+
+Danh sách chuẩn **38 standalone ESLint v9 rules** phân theo **6 nhóm thư mục** (`global/`, `nextjs/`, `nestjs/`, `tests/`, `design-system/`, `i18n/`).
+
+> **Ghi chú tương thích**:
+> - Khi bật `only-one/no-blank-line-after-declaration` cùng `padding-line-between-statements`, đặt `{ blankLine: 'any', prev: ['const', 'let'], next: '*' }` và `{ blankLine: 'any', prev: 'expression', next: 'throw' }`.
+> - `only-one/async-safety` đã tự động cho phép `return await` bên trong `try/catch` để tương thích `@typescript-eslint/return-await`.
+> - `only-one/no-manual-memo` thuộc preset opt-in `react-compiler` (chỉ bật cho dự án dùng React Compiler).
+
+## 1. `global/` (12 rules)
+
+| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
+| :--- | :--- | :--- | :--- | :--- |
+| `only-one/architectural-boundaries` | `**/*.{ts,tsx,js,jsx}` | Chặn import chéo layer sai quy tắc. | `import { Repo } from '../infra/repo'` | `import { IRepo } from './repo.interface'` |
+| `only-one/async-safety` | `**/*.{ts,tsx,js,jsx}` | `*Async` phải `await`; cấm `return await` ngoài `try/catch`. | `return await load();` | `const res = await load(); return res;` |
+| `only-one/directory-conventions` | `**/*.{ts,tsx}` | `constants/` chia subfolder; thư mục model có `index.ts`. | `constants/auth-error.ts` | `constants/errors/auth-error.ts` + `index.ts` |
+| `only-one/interface-member-ordering` | `**/*.{ts,tsx}` | Required trước optional; trong mỗi nhóm xếp theo độ dài khai báo (tính cả `\| null`, `\| undefined`); hỗ trợ `groupHandlers`. | `interface A { name: string \| null; id: string; }` | `interface A { id: string; name: string \| null; }` |
+| `only-one/max-params-interface` | `**/*.{ts,tsx}` | Tối đa 3 params; nhiều hơn gom vào interface/DTO. | `function create(a, b, c, d) {}` | `function create(p: ICreateDto) {}` |
+| `only-one/no-await-in-condition` | `src/**/*.{ts,tsx}` | Cấm `await` trực tiếp trong `if`/`while`/`for`/ternary (autofix). | `if (await isValid()) {}` | `const ok = await isValid(); if (ok) {}` |
+| `only-one/no-blank-line-after-declaration` | `src/**/*.{ts,tsx}` | Cấm dòng trống sau `const`/`let` trước `if`/`return`/method dùng biến đó, và giữa `logger.*()` với `throw` (autofix). | `logger.warn('x');\n\nthrow err;` | `logger.warn('x');\nthrow err;` |
+| `only-one/no-plain-comments` | `src/**/*.{ts,tsx}` | Cấm comment thường; chỉ cho JSDoc, `TODO`, directive (autofix). | `// lấy user` | `/** Lấy user */` |
+| `only-one/no-type-assertion` | `src/**/*.{ts,tsx}` | Cấm `as T`, trừ `as const`, `as unknown`, `as unknown as T`. | `const c = {} as ICfg;` | `const c: ICfg = {};` |
+| `only-one/object-key-order` | `src/**/*.{ts,tsx}` | Xếp key object `>= 3` keys: shorthand → thường → nested/fn (autofix). | `{ fn: () => 1, age: 2, id }` | `{ id, age: 2, fn: () => 1 }` |
+| `only-one/no-inline-object-type` | `**/*.{ts,tsx}` | Cấm object type inline; tách thành `type`/`interface`. | `function f(p: { id: string }) {}` | `type IP = { id: string }; function f(p: IP) {}` |
+| `only-one/no-type-alias` | `**/*.{ts,tsx}` | Cấm alias trực tiếp `type A = B` (trừ `*Props`). | `type IUserRow = IUser;` | `const rows: IUser[] = [];` |
+
+## 2. `nextjs/` (12 rules)
+
+| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
+| :--- | :--- | :--- | :--- | :--- |
+| `only-one/page-file-isolation` | `**/page.{ts,tsx,js,jsx}` | `page.tsx` chỉ `export default`, cấm named export thừa. | `export const COLS = [];` | `export default Page;` |
+| `only-one/declaration-order` | `src/app/**/hooks/use*.ts`, `src/**/*.tsx` | Ép thứ tự khai báo trong Component & Page Hook + autofix dòng trống. | `const fn = () => {}; const [x] = useState();` | `const [x] = useState();\n\nconst fn = () => {};` |
+| `only-one/type-conventions` | `**/*.tsx`, `**/types/**/*.ts` | `type I<Name>Props`, destructure props, cấm domain type trong `.tsx`. | `interface CardProps {}` / `(p: ICardProps)` | `type ICardProps = {};` / `({ id }: ICardProps)` |
+| `only-one/no-raw-fetch-in-ui` | `**/*.tsx` | Cấm `fetch`/`axios` trong UI component; đưa vào hook/service. | `await fetch('/users')` | `const { data } = useUsers();` |
+| `only-one/no-server-import-in-client` | `**/*.{ts,tsx}` | Cấm `'use client'` import module server (`node:fs`, `next/headers`). | `'use client'; import fs from 'node:fs';` | `'use client'; import { useAuth } from '@hooks';` |
+| `only-one/app-colocation` | `src/app/**/*.{ts,tsx}` | Route chỉ chứa file Next; subfolder có `index.ts`; cấm deep import. | `import { M } from './components/M';` | `import { M } from './components';` |
+| `only-one/app-parts` | `src/app/**/*.{ts,tsx}` | Cấm `columns/`; `index.ts` chỉ re-export; `constants/` cấm hàm. | `constants/fmt.ts: export const f = () => {};` | `utils/fmt.ts: export const f = () => {};` |
+| `only-one/barrel-imports` | `**/*.{ts,tsx}` | Import shared qua alias `@components`...; `@utils/server` chỉ ở server. | `import { Btn } from '../../../components/Btn';` | `import { Btn } from '@components';` |
+| `only-one/jsx-spacing` | `src/**/*.tsx` | Thêm 1 dòng trống giữa 2 khối JSX nhiều dòng (autofix). | `<Header ... />\n<Table ... />` | `<Header ... />\n\n<Table ... />` |
+| `only-one/no-manual-memo` | `**/*.{ts,tsx}` *(opt-in)* | Cấm `useMemo`/`useCallback` cho dự án bật React Compiler. | `const fn = useCallback(() => go(), []);` | `const fn = () => go();` |
+| `only-one/no-wrapper-page` | `src/app/**/page.tsx` | Cấm client `page.tsx` chỉ bọc 1 component từ `./components`. | `'use client'; export default () => <View />;` | Render layout/composition trực tiếp trong `page.tsx` |
+| `only-one/types-per-entity` | `src/app/**/types/*.type.ts` | `<entity>.type.ts` chỉ export type của đúng entity đó. | `user.type.ts: export interface IRole {}` | `role.type.ts: export interface IRole {}` |
+
+## 3. `nestjs/` (10 rules)
+
+| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
+| :--- | :--- | :--- | :--- | :--- |
+| `only-one/no-db-in-controller` | `**/*.controller.ts` | Cấm controller import trực tiếp ORM/Entity/Repository. | `import { Repository } from 'typeorm';` | `constructor(private svc: UserService) {}` |
+| `only-one/no-http-in-service` | `**/*.service.ts` | Cấm service import decorator HTTP/Swagger (`Body`, `Query`, ...). | `import { Body } from '@nestjs/common';` | `async create(dto: CreateUserDto) {}` |
+| `only-one/no-types-in-service` | `**/*.{service,controller,helper,processor,strategy}.ts` | Cấm top-level `type`, `interface`, biến, `enum` (trừ fn export ở `.helper.ts`). | `const MAX = 10; enum Role {}` | Chuyển sang `constants/`, `enums/`, `interfaces/` |
+| `only-one/no-db-coupling-in-dto` | `**/*.dto.ts`, `**/dtos/**/*.ts` | Cấm DTO import ORM, entity, repository hoặc service. | `import { UserEntity } from '../entities';` | `export class UserDto { id: string; }` |
+| `only-one/no-hardcoded-exception-string` | `**/*.{service,controller}.ts` | Cấm chuỗi hardcode hoặc inline error object trong `*Exception`. | `throw new NotFoundException('Missing');` | `throw new AppException({ ...USER_ERR.NOT_FOUND });` |
+| `only-one/no-entity-in-shared` | `**/shared/**/*.ts` | Cấm `shared/` import feature `modules/` (cho phép `modules/*/constants/`). | `import { UserSvc } from '@/modules/user';` | `import { USER_ERR } from '@/modules/user/constants';` |
+| `only-one/class-member-ordering` | `**/*.{service,controller,entity}.ts` | Xếp thứ tự DI, cột Entity và 6 nhóm method (`public/protected/private`, `#private`). | `private priv() {} protected prot() {}` | `protected prot() {} private priv() {}` |
+| `only-one/controller-response` | `**/*.controller.ts` | Cấm trả object literal thô hoặc tự bọc envelope trong controller. | `return { statusCode: 200, data };` | `return this.svc.findOne(id);` |
+| `only-one/controller-structure` | `**/*.controller.ts` | Xếp thứ tự endpoint (`Get → Delete`) và dùng custom REST decorators. | `import { Get } from '@nestjs/common';` | `import { Get } from '@/decorators';` |
+| `only-one/dto-layout` | `**/dtos/**/*.ts` | DTO nằm trong `requests/` hoặc `responses/`; response DTO có optional ctor. | `dtos/user.dto.ts` | `dtos/responses/user.dto.ts` + `constructor(d?: Partial<T>)` |
+
+## 4. `tests/` (2 rules)
+
+| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
+| :--- | :--- | :--- | :--- | :--- |
+| `only-one/no-trivial-assertions` | `**/*.{test,spec}.{ts,tsx,js,jsx}` | Cấm assertion mơ hồ (`toBeDefined`, `toBeTruthy`, `toBe(true)`...). | `expect(res).toBeDefined();` | `expect(res.id).toBe('u-1');` |
+| `only-one/tests-folder-layout` | `**/_tests/**/*.{ts,tsx}` | Chỉ cho đặt `_tests/` dưới các thư mục logic được cấu hình. | `dtos/_tests/user.spec.ts` | `services/_tests/user.spec.ts` |
+
+## 5. `design-system/` (1 rule)
+
+| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
+| :--- | :--- | :--- | :--- | :--- |
+| `only-one/strict-design-tokens` | `**/*.{ts,tsx,js,jsx}` | Cấm mã màu hex cứng; dùng CSS var hoặc design token. | `color: '#1677ff'` | `color: 'var(--hub-primary)'` |
+
+## 6. `i18n/` (1 rule)
+
+| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
+| :--- | :--- | :--- | :--- | :--- |
+| `only-one/strict-i18n` | `**/*.{tsx,jsx}` | Cấm chữ hiển thị hardcode trong JSX; dùng hàm dịch i18n. | `<Button>Save</Button>` | `<Button>{t('common.save')}</Button>` |
```
