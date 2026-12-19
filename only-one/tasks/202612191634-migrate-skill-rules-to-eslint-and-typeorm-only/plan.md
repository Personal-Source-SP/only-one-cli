---
status: done
slug: migrate-skill-rules-to-eslint-and-typeorm-only
created_at: 2026-12-19T09:58:00.000Z
started_at: 2026-12-19
completed_at: 2026-12-19
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Migrate Skill Rules to ESLint (Unified Member Ordering) and Standardize NestJS on TypeORM

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/migrate-skill-rules-to-eslint-and-typeorm-only` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── assets/
│   ├── devenv/linter/
│   │   ├── presets/
│   │   │   ├── typescript.js                                 [MODIFY] Thêm @typescript-eslint/switch-exhaustiveness-check
│   │   │   ├── reactjs.js                                    [MODIFY] Thêm react/jsx-key, no-array-index-key; bỏ perfectionist/sort-jsx-props
│   │   │   └── README.md                                     [MODIFY] Đồng bộ thay đổi presets/typescript.js & presets/reactjs.js
│   │   ├── rules/
│   │   │   ├── typescript/
│   │   │   │   ├── member-ordering.js                        [NEW] Rule SSOT duy nhất (interface, type, class/DTO, {}, JSX props)
│   │   │   │   └── interface-member-ordering.js              [DELETE] Đã hợp nhất vào member-ordering.js
│   │   │   ├── clean-code/
│   │   │   │   └── object-key-order.js                       [DELETE] Đã hợp nhất vào member-ordering.js
│   │   │   ├── nestjs/
│   │   │   │   └── enum-conventions.js                       [NEW] Ép string enum thuần trong *.enum.ts
│   │   │   └── README.md                                     [MODIFY] Đồng bộ 40 rules (bỏ 2 cũ, thêm 2 mới)
│   │   ├── index.js                                          [MODIFY] Thay 2 rule cũ bằng member-ordering & enum-conventions
│   │   └── manifest.json                                     [MODIFY] Giữ đúng 40 rules + bump preset versions
│   └── agents/skills/
│       ├── index.ts                                          [MODIFY] Bump only-one-nestjs-development & nextjs lên 0.0.4
│       ├── only-one-nestjs-development/
│       │   ├── SKILL.md                                      [MODIFY] Cập nhật taxonomy linter mới + bỏ link MikroORM
│       │   └── references/
│       │       ├── mikro-orm.md                              [DELETE] Xóa sạch MikroORM
│       │       ├── mikro-orm-migration.md                    [DELETE] Xóa sạch MikroORM
│       │       ├── entity-architecture.md                    [MODIFY] Đổi sang TypeORM
│       │       ├── mapping-profile-architecture.md           [MODIFY] Xóa wrap/isInitialized của MikroORM
│       │       ├── nestjs-architecture.md                    [MODIFY] Xóa thích ứng MikroORM, chốt TypeORM
│       │       └── service-architecture.md                   [MODIFY] Đổi import sang @nestjs/typeorm & typeorm
│       └── only-one-nextjs-development/
│           └── SKILL.md                                      [MODIFY] Cập nhật taxonomy linter mới + optIn no-manual-memo
├── eslint-rules/
│   └── custom/
│       └── index.mjs                                         [MODIFY] Đổi interface-member-ordering -> member-ordering
└── test/core/linter/
    ├── rules/
    │   ├── member-ordering.test.ts                           [NEW] Test SSOT cho interface, type, DTO/class, {}, JSX props
    │   ├── enum-conventions.test.ts                          [NEW] Test rule nestjs/enum-conventions
    │   └── global-new-rules.test.ts                          [MODIFY] Gỡ import 2 rule cũ đã xóa
    ├── interface-member-ordering.test.ts                     [DELETE] Đã thay bằng member-ordering.test.ts
    ├── consolidated-rules.test.ts                            [MODIFY] Đổi import & removedIds cho 2 rule cũ
    └── presets-and-ssot.test.ts                              [MODIFY] Đổi import sang member-ordering & check preset mới
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Standalone ESM Rule | `assets/devenv/linter/rules/nextjs/no-default-export-in-components.js:1` | Export cả `export const <camel>Rule` và `export default`, zero internal imports |
| RuleTester Setup | `test/core/linter/presets-and-ssot.test.ts:11` | Dùng `tsParser` và `ecmaFeatures: { jsx: true }` |
| Manifest SSOT | `assets/devenv/linter/manifest.json:1` | Mọi `ruleName` khớp `index.js` và `rules/README.md`, 100% `'error'` |

## Section 2. Story Board (User Journey & Feature Scenarios)

```mermaid
flowchart LR
    subgraph Old ["Sắp xếp phân tán cũ"]
        I["interface-member-ordering.js"]
        O["object-key-order.js"]
        P["perfectionist/sort-jsx-props"]
    end

    subgraph SSOT ["1 Rule SSOT Duy Nhất"]
        M["typescript/member-ordering.js"]
    end

    I -->|"Hợp nhất & xóa"| M
    O -->|"Hợp nhất & xóa"| M
    P -->|"Hợp nhất & xóa"| M
    M -->|"Áp dụng"| T["interface / type / class-DTO / object {} / JSX props"]
```

### Story 1: Hợp nhất toàn bộ sắp xếp vào `typescript/member-ordering` [NEW|DELETE|MODIFY]
- **User Story**: As a developer, I want one single sorting rule across interfaces, types, DTOs/classes, object literals, return objects, and JSX props so that there is zero duplication and zero autofix conflict.
- **Before**: 3 nơi sắp xếp riêng lẻ (`interface-member-ordering`, `object-key-order`, `perfectionist/sort-jsx-props`), chưa hỗ trợ DTO class properties.
- **After**: Đúng **1 rule SSOT** `typescript/member-ordering` theo thứ tự: **biến → function**, **required → optional → handler**, **ngắn → dài** (gồm `| null`, `| undefined`), không chèn dòng trống, có autofix.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Pass khi member xếp đúng `biến → function`, `required → optional → handler`, `ngắn → dài`.
  - *Scenario 2 (Edge/Failure)*: Autofix cho `interface`, `type`, class DTO, object literal `{}`, `return {}`, JSX props; bỏ qua `return {}` ở page hooks `use*.ts`, file `.service`/`.controller`/`.entity`, object có spread/comment, JSX có spread.
    - *Serving Files*:
      - `[NEW]` `test/core/linter/rules/member-ordering.test.ts`
      - `[NEW]` `assets/devenv/linter/rules/typescript/member-ordering.js`
      - `[DELETE]` `assets/devenv/linter/rules/typescript/interface-member-ordering.js`
      - `[DELETE]` `assets/devenv/linter/rules/clean-code/object-key-order.js`
      - `[MODIFY]` `assets/devenv/linter/presets/reactjs.js`
      - `[MODIFY]` `assets/devenv/linter/presets/typescript.js`

### Story 2: Thêm `nestjs/enum-conventions` và đồng bộ manifest/docs/tests [NEW|MODIFY|DELETE]
- **User Story**: As a maintainer, I want `*.enum.ts` restricted to explicit string enums and all registry/docs/tests synchronized at 40 rules (100% `'error'`).
- **Before**: `enum-conventions` chỉ nằm ở tài liệu skill; chưa có test kiểm tra tự động.
- **After**: Rule `nestjs/enum-conventions` chạy ở `'error'`, `manifest.json` giữ đúng 40 rules, `eslint-rules/custom/index.mjs` dùng `only-one/member-ordering`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: `export enum UserRole { Admin = 'ADMIN' }` pass; numeric enum hoặc `export const X = 1` trong `*.enum.ts` bị chặn.
    - *Serving Files*:
      - `[NEW]` `test/core/linter/rules/enum-conventions.test.ts`
      - `[NEW]` `assets/devenv/linter/rules/nestjs/enum-conventions.js`
      - `[MODIFY]` `assets/devenv/linter/index.js`
      - `[MODIFY]` `assets/devenv/linter/manifest.json`
      - `[MODIFY]` `assets/devenv/linter/presets/README.md`
      - `[MODIFY]` `assets/devenv/linter/rules/README.md`
      - `[MODIFY]` `eslint-rules/custom/index.mjs`

```mermaid
flowchart LR
    E["nestjs/enum-conventions.js"] --> M["manifest.json (40 rules)"]
    MO["typescript/member-ordering.js"] --> M
    M --> R["rules/README.md + presets/README.md"]
    M --> C["eslint-rules/custom/index.mjs"]
```

### Story 3: Xóa sạch MikroORM & dọn header lỗi thời ở 2 Skills [DELETE|MODIFY]
- **User Story**: As a developer using TypeORM, I want all MikroORM docs/imports removed from `only-one-nestjs-development` and both skills updated to match the latest linter taxonomy.
- **Before**: NestJS skill chứa `mikro-orm.md`, `mikro-orm-migration.md`, import `@mikro-orm/*`; cả 2 `SKILL.md` vẫn ghi nhóm `global/*` và `max-params-interface`.
- **After**: 100% TypeORM trong NestJS skill; zero `mikro-orm` references; 2 `SKILL.md` khớp taxonomy mới và `combos.json`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Grep `mikro-orm` trong `only-one-nestjs-development` trả về 0 kết quả; version cả 2 skills tăng lên `0.0.4`.
    - *Serving Files*:
      - `[DELETE]` `assets/agents/skills/only-one-nestjs-development/references/mikro-orm.md`
      - `[DELETE]` `assets/agents/skills/only-one-nestjs-development/references/mikro-orm-migration.md`
      - `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/SKILL.md`
      - `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md`
      - `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md`
      - `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/nestjs-architecture.md`
      - `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/service-architecture.md`
      - `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/SKILL.md`
      - `[MODIFY]` `assets/agents/skills/index.ts`

```mermaid
flowchart LR
    MK["mikro-orm.md + mikro-orm-migration.md"] -->|"DELETE"| NE["only-one-nestjs-development (TypeORM only)"]
    G["Header cũ global/* + max-params"] -->|"Sync"| SK["NestJS & NextJS SKILL.md (0.0.4)"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-2` | Story 1 | `orders interface, type, DTO class, object literal, and JSX props uniformly` | Code vi phạm ở `interface`, `type`, `class Dto`, `const obj = {}`, `<Btn />` | Báo `invalidMemberOrder` & autofix đúng: biến → function, required → optional → handler, ngắn → dài, không dòng trống | Unit | `[x]` |
| `TC-02` | `AC-2` | Story 1 | `respects safe exemptions for page hooks, NestJS service/entity, spread, and comments` | `useUsers.ts return {}`, `user.service.ts` class, `{ ...a }`, `<Btn {...props} />` | Không báo lỗi / không autofix sai | Unit | `[x]` |
| `TC-03` | `AC-2` | Story 2 | `enforces explicit string enums only in *.enum.ts` | Numeric enum hoặc `export const X = 1` trong `role.enum.ts` | Báo `nonStringEnumMember` / `nonEnumExport` | Unit | `[x]` |
| `TC-04` | `AC-1` | Story 1 | `adds switch-exhaustiveness-check and react jsx-key while removing perfectionist` | Kiểm tra `presets.typescript`, `presets.reactjs` | Có `switch-exhaustiveness-check`, `react/jsx-key`, `react/no-array-index-key`; không còn `perfectionist/sort-jsx-props` | Unit | `[x]` |
| `TC-05` | `AC-3, AC-4, AC-5` | Story 3 | `keeps 40 valid rules with zero MikroORM and updated skill versions` | Kiểm tra `manifest.json`, `index.js`, `only-one-nestjs-development` | Đúng 40 rules; 0 tham chiếu `mikro-orm`; 2 skills version `0.0.4` | Unit | `[x]` |

> **Evidence**: [evidence.md](file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612191634-migrate-skill-rules-to-eslint-and-typeorm-only/evidence.md)

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Kiểm tra toàn bộ test linter và version gate
- **Lệnh chạy thử**: `npx vitest run test/core/linter/ test/core/assets/version-gate.test.ts`
- **Kết quả kỳ vọng**: Exit code `0`, 100% tests PASS.

#### Trial 2: [CLI] Kiểm tra không còn tham chiếu MikroORM trong NestJS skill
- **Lệnh chạy thử**: `git grep -in "mikro" -- assets/agents/skills/only-one-nestjs-development`
- **Kết quả kỳ vọng**: Không có kết quả khớp.

### Automated Test Execution Commands
- `npx vitest run test/core/linter/ test/commands/setup/linter.test.ts test/core/assets/version-gate.test.ts`
- `npm run build`

## Section 4. File Changes

### 1. `[NEW]` `test/core/linter/rules/member-ordering.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Kiểm thử rule SSOT `typescript/member-ordering` trên `interface`, `type`, `class`/DTO, object `{}`, và JSX props.
- **Target Symbols / AST Seams**: `describe('typescript/member-ordering')`.
- **Invariants**: Không chèn dòng trống; thứ tự `biến → function`, `required → optional → handler`, `ngắn → dài` (tính cả `| null`, `| undefined`).
- **Depends On**: None.

> **Action**: Thêm bộ test `RuleTester` bao phủ cả 5 AST nodes và các ngoại lệ an toàn.

**Test Matrix**
- [ ] Happy Path: Pass khi `interface`, `type`, DTO class, `{}`, và JSX props đã đúng thứ tự.
- [ ] Boundary / Edge Cases: Bỏ qua `return {}` ở `src/app/**/hooks/use*.ts`, file `.service.ts`/`.controller.ts`/`.entity.ts`, spread `{ ...a }`, `<Btn {...p} />`, và object có comment.
- [ ] Failure / Error Handling: Báo `invalidMemberOrder` và autofix chuẩn không tạo oscillation.

```diff
--- /dev/null
+++ b/test/core/linter/rules/member-ordering.test.ts
@@ -0,0 +1,91 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, it } from 'vitest';
+
+import { memberOrderingRule } from '../../../../assets/devenv/linter/rules/typescript/member-ordering.js';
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
+describe('typescript/member-ordering', () => {
+    it('orders interface, type, DTO class, object literal, and JSX props uniformly', () => {
+        tsxRuleTester.run('member-ordering', memberOrderingRule, {
+            valid: [
+                {
+                    code: 'interface ICard { id: string; name: string | null; note?: string; run: () => void; onClick: () => void; }',
+                },
+                {
+                    code: 'class CreateUserDto { id: string; email: string; note?: string; }',
+                    filename: 'src/modules/users/dtos/requests/create-user.dto.ts',
+                },
+                {
+                    code: 'const cfg = { id, age: 1, run: () => {}, onClick: () => {} };',
+                },
+                {
+                    code: 'const el = <Btn id={id} label={label} onClick={fn} />;',
+                    filename: 'src/components/Btn.tsx',
+                },
+                {
+                    code: 'export function useUsers() { return { veryLongKey: 1, id, fn: () => {} }; }',
+                    filename: 'src/app/users/hooks/useUsers.ts',
+                },
+                {
+                    code: 'export class UserService { private b = 1; a = 2; }',
+                    filename: 'src/modules/users/user.service.ts',
+                },
+                {
+                    code: 'const el = <Btn onClick={fn} {...rest} id={id} />;',
+                    filename: 'src/components/Btn.tsx',
+                },
+                {
+                    code: 'const obj = { onClick: () => {}, ...base, id };',
+                },
+            ],
+            invalid: [
+                {
+                    code: 'interface ICard { onClick: () => void; name: string | null; id: string; note?: string; }',
+                    output: 'interface ICard { id: string; name: string | null; note?: string; onClick: () => void; }',
+                    errors: [{ messageId: 'invalidMemberOrder' }],
+                },
+                {
+                    code: 'type IUser = { fullName: string | undefined; id: string; };',
+                    output: 'type IUser = { id: string; fullName: string | undefined; };',
+                    errors: [{ messageId: 'invalidMemberOrder' }],
+                },
+                {
+                    code: 'class CreateUserDto { note?: string; email: string; id: string; }',
+                    output: 'class CreateUserDto { id: string; email: string; note?: string; }',
+                    filename: 'src/modules/users/dtos/requests/create-user.dto.ts',
+                    errors: [{ messageId: 'invalidMemberOrder' }],
+                },
+                {
+                    code: 'const cfg = { onClick: () => {}, run: () => {}, longName: 123, id };',
+                    output: 'const cfg = { id, longName: 123, run: () => {}, onClick: () => {} };',
+                    errors: [{ messageId: 'invalidMemberOrder' }],
+                },
+                {
+                    code: 'const fn = () => { return { onSave: () => {}, label: "hi", id }; };',
+                    output: 'const fn = () => { return { id, label: "hi", onSave: () => {} }; };',
+                    errors: [{ messageId: 'invalidMemberOrder' }],
+                },
+                {
+                    code: 'const el = <Btn onClick={fn} label={label} id={id} />;',
+                    output: 'const el = <Btn id={id} label={label} onClick={fn} />;',
+                    filename: 'src/components/Btn.tsx',
+                    errors: [{ messageId: 'invalidMemberOrder' }],
+                },
+            ],
+        });
+    });
+});
```

### 2. `[NEW]` `test/core/linter/rules/enum-conventions.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Kiểm thử rule `nestjs/enum-conventions` chỉ cho phép string enum tường minh trong `*.enum.ts`.
- **Target Symbols / AST Seams**: `describe('nestjs/enum-conventions')`.
- **Invariants**: Không ảnh hưởng file ngoài `*.enum.ts`.
- **Depends On**: None.

> **Action**: Thêm bộ test `RuleTester` cho `nestjs/enum-conventions`.

**Test Matrix**
- [ ] Happy Path: Chấp nhận `export enum UserRole { Admin = 'ADMIN', User = 'USER' }`.
- [ ] Boundary / Edge Cases: Bỏ qua file không phải `*.enum.ts`.
- [ ] Failure / Error Handling: Báo `nonStringEnumMember` với numeric/empty enum và `nonEnumExport` với `export const`.

```diff
--- /dev/null
+++ b/test/core/linter/rules/enum-conventions.test.ts
@@ -0,0 +1,41 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, it } from 'vitest';
+
+import { enumConventionsRule } from '../../../../assets/devenv/linter/rules/nestjs/enum-conventions.js';
+
+const tsRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+    },
+});
+
+describe('nestjs/enum-conventions', () => {
+    it('enforces explicit string enums only in *.enum.ts files', () => {
+        tsRuleTester.run('enum-conventions', enumConventionsRule, {
+            valid: [
+                { code: "export enum UserRole { Admin = 'ADMIN', User = 'USER' }", filename: 'src/modules/users/enums/user-role.enum.ts' },
+                { code: 'export const X = 1; export enum A { One = 1 }', filename: 'src/utils/misc.ts' },
+            ],
+            invalid: [
+                {
+                    code: 'export enum UserRole { Admin }',
+                    filename: 'src/modules/users/enums/user-role.enum.ts',
+                    errors: [{ messageId: 'nonStringEnumMember' }],
+                },
+                {
+                    code: 'export enum UserRole { Admin = 1 }',
+                    filename: 'src/modules/users/enums/user-role.enum.ts',
+                    errors: [{ messageId: 'nonStringEnumMember' }],
+                },
+                {
+                    code: "export const MAX = 5;\nexport enum UserRole { Admin = 'ADMIN' }",
+                    filename: 'src/modules/users/enums/user-role.enum.ts',
+                    errors: [{ messageId: 'nonEnumExport' }],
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
- **Context**: Cập nhật test presets/SSOT sang `memberOrderingRule` và kiểm tra preset mới (`switch-exhaustiveness-check`, `react/jsx-key`, bỏ `perfectionist`).
- **Target Symbols / AST Seams**: `describe('Linter Stack Presets & SSOT Rules')`.
- **Invariants**: 100% `'error'` ở mọi preset; zero `perfectionist/sort-jsx-props`.
- **Depends On**: None.

> **Action**: Thay import 2 rule cũ bằng `memberOrderingRule` và thêm assertion cho `presets.typescript` & `presets.reactjs`.

**Test Matrix**
- [ ] Happy Path: `presets.typescript` có `switch-exhaustiveness-check`; `presets.reactjs` có `react/jsx-key` & `react/no-array-index-key`.
- [ ] Boundary / Edge Cases: Không còn `perfectionist/sort-jsx-props` trong `presets.reactjs`.
- [ ] Failure / Error Handling: Fail ngay nếu có rule nào không phải `'error'`.

```diff
--- a/test/core/linter/presets-and-ssot.test.ts
+++ b/test/core/linter/presets-and-ssot.test.ts
@@ -4,9 +4,8 @@
 
 import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
 import { presetMeta, presets } from '../../../assets/devenv/linter/presets/index.js';
-import { objectKeyOrderRule } from '../../../assets/devenv/linter/rules/clean-code/object-key-order.js';
 import { statementSpacingRule } from '../../../assets/devenv/linter/rules/clean-code/statement-spacing.js';
-import { interfaceMemberOrderingRule } from '../../../assets/devenv/linter/rules/typescript/interface-member-ordering.js';
+import { memberOrderingRule } from '../../../assets/devenv/linter/rules/typescript/member-ordering.js';
 
 const tsRuleTester = new RuleTester({
     languageOptions: {
@@ -66,6 +65,12 @@
         expect(presets['design-system'].rules).not.toHaveProperty('no-restricted-imports');
         expect(presets.nestjs.scopedConfigs.some((c) => 'no-restricted-imports' in c.rules)).toBe(true);
         expect(presets['design-system'].scopedConfigs.some((c) => 'no-restricted-imports' in c.rules)).toBe(true);
+
+        expect(presets.typescript.rules).toHaveProperty('@typescript-eslint/switch-exhaustiveness-check', 'error');
+        expect(presets.reactjs.rules).toHaveProperty('react/jsx-key', 'error');
+        expect(presets.reactjs.rules).toHaveProperty('react/no-array-index-key', 'error');
+        expect(presets.reactjs.rules).not.toHaveProperty('perfectionist/sort-jsx-props');
+        expect(presets.reactjs.meta.requiredPlugins).not.toContain('eslint-plugin-perfectionist');
     });
 
     it('validates unified global/statement-spacing without oscillation', () => {
@@ -120,8 +125,8 @@
         });
     });
 
-    it('orders both TSInterfaceDeclaration and TSTypeLiteral in interface-member-ordering', () => {
-        tsRuleTester.run('interface-member-ordering', interfaceMemberOrderingRule, {
+    it('orders both TSInterfaceDeclaration and TSTypeLiteral in member-ordering', () => {
+        tsRuleTester.run('member-ordering', memberOrderingRule, {
             valid: [
                 {
                     code: 'type ICardProps = { id: string; name: string | null; note?: string; onClick: () => void; };',
@@ -138,16 +143,16 @@
                 },
                 {
                     code: 'type IUser = { fullName: string | null; id: string; };',
                     output: 'type IUser = { id: string; fullName: string | null; };',
                     errors: [{ messageId: 'invalidMemberOrder' }],
                 },
             ],
         });
     });
 
-    it('skips top-level return object in page hooks in object-key-order', () => {
-        tsRuleTester.run('object-key-order', objectKeyOrderRule, {
+    it('skips top-level return object in page hooks in member-ordering', () => {
+        tsRuleTester.run('member-ordering', memberOrderingRule, {
             valid: [
                 {
                     code: 'export function useUsers() {\n    return { veryLongKey: 1, id, fn: () => {} };\n}',
@@ -158,7 +163,7 @@
                 {
                     code: 'const cfg = { fn: () => {}, age: 1, id };',
                     output: 'const cfg = { id, age: 1, fn: () => {} };',
                     filename: 'src/app/users/hooks/useUsers.ts',
-                    errors: [{ messageId: 'unorderedKeys' }],
+                    errors: [{ messageId: 'invalidMemberOrder' }],
                 },
             ],
         });
```

### 4. `[MODIFY]` `test/core/linter/consolidated-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Thay `interfaceMemberOrderingRule` bằng `memberOrderingRule` và thêm 2 rule cũ vào `removedIds`.
- **Target Symbols / AST Seams**: `removedIds`, `validates upgraded global/interface-member-ordering`.
- **Invariants**: Vẫn giữ đúng 40 standalone rules trong `manifest.json` và `customRulesPlugin.rules`.
- **Depends On**: None.

> **Action**: Cập nhật import, `removedIds`, và test block sang `memberOrderingRule`.

**Test Matrix**
- [ ] Happy Path: `manifest.rules` và `customRulesPlugin.rules` có đúng 40 rules.
- [ ] Boundary / Edge Cases: Không còn `typescript/interface-member-ordering` và `clean-code/object-key-order`.
- [ ] Failure / Error Handling: Fail nếu còn sót file hoặc entry cũ.

```diff
--- a/test/core/linter/consolidated-rules.test.ts
+++ b/test/core/linter/consolidated-rules.test.ts
@@ -15,7 +15,7 @@
 import { controllerStructureRule } from '../../../assets/devenv/linter/rules/nestjs/controller-structure.js';
 import { noHardcodedExceptionStringRule } from '../../../assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js';
 import { noTypesInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';
-import { interfaceMemberOrderingRule } from '../../../assets/devenv/linter/rules/typescript/interface-member-ordering.js';
+import { memberOrderingRule } from '../../../assets/devenv/linter/rules/typescript/member-ordering.js';
 
 const tsRuleTester = new RuleTester({
     languageOptions: {
@@ -45,6 +45,8 @@
 
         const ids = new Set(manifest.rules.map((r) => r.id));
         const removedIds = [
+            'typescript/interface-member-ordering',
+            'clean-code/object-key-order',
             'clean-code/max-params-interface',
             'global/no-direct-return-await',
             'global/no-blank-line-after-declaration',
@@ -112,8 +114,8 @@
         });
     });
 
-    it('validates upgraded global/interface-member-ordering', () => {
-        tsRuleTester.run('interface-member-ordering', interfaceMemberOrderingRule, {
+    it('validates unified typescript/member-ordering', () => {
+        tsRuleTester.run('member-ordering', memberOrderingRule, {
             valid: [
                 {
                     code: 'interface ICardProps { id: string; label?: string; onClick: () => void; onHover?: () => void; }',
```

### 5. `[MODIFY]` `test/core/linter/rules/global-new-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Gỡ test cũ của `interface-member-ordering` và `object-key-order` (đã chuyển sang `member-ordering.test.ts`).
- **Target Symbols / AST Seams**: Imports & 2 test blocks cũ.
- **Invariants**: Giữ nguyên test các rule khác (`async-safety`, `no-await-in-condition`, `no-plain-comments`, `no-type-assertion`, `no-inline-object-type`, `no-type-alias`, `statement-spacing`).
- **Depends On**: None.

> **Action**: Xóa import và test case trùng lặp đã chuyển sang `member-ordering.test.ts`.

**Test Matrix**
- [ ] Happy Path: Các rule còn lại vẫn chạy đầy đủ.
- [ ] Boundary / Edge Cases: Không còn import tới 2 file đã xóa.
- [ ] Failure / Error Handling: Fail ngay nếu trỏ đường dẫn cũ.

```diff
--- a/test/core/linter/rules/global-new-rules.test.ts
+++ b/test/core/linter/rules/global-new-rules.test.ts
@@ -5,9 +5,7 @@
 import { asyncSafetyRule } from '../../../../assets/devenv/linter/rules/clean-code/async-safety.js';
 import { noAwaitInConditionRule } from '../../../../assets/devenv/linter/rules/clean-code/no-await-in-condition.js';
 import { noPlainCommentsRule } from '../../../../assets/devenv/linter/rules/clean-code/no-plain-comments.js';
-import { objectKeyOrderRule } from '../../../../assets/devenv/linter/rules/clean-code/object-key-order.js';
 import { statementSpacingRule } from '../../../../assets/devenv/linter/rules/clean-code/statement-spacing.js';
-import { interfaceMemberOrderingRule } from '../../../../assets/devenv/linter/rules/typescript/interface-member-ordering.js';
 import { noInlineObjectTypeRule } from '../../../../assets/devenv/linter/rules/typescript/no-inline-object-type.js';
 import { noTypeAliasRule } from '../../../../assets/devenv/linter/rules/typescript/no-type-alias.js';
 import { noTypeAssertionRule } from '../../../../assets/devenv/linter/rules/typescript/no-type-assertion.js';
```

### 6. `[DELETE]` `test/core/linter/interface-member-ordering.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: File test cũ chỉ kiểm tra `interface-member-ordering.js` đã hợp nhất vào `member-ordering.test.ts`.
- **Target Symbols / AST Seams**: `interfaceMemberOrderingRule`.
- **Invariants**: Mọi test case đã được phủ bởi `member-ordering.test.ts` và `presets-and-ssot.test.ts`.
- **Depends On**: `test/core/linter/rules/member-ordering.test.ts`.

> **Action**: Xóa `test/core/linter/interface-member-ordering.test.ts`.

```diff
--- a/test/core/linter/interface-member-ordering.test.ts
+++ /dev/null
@@ -1 +0,0 @@
-// Replaced by test/core/linter/rules/member-ordering.test.ts
```

### 7. `[NEW]` `assets/devenv/linter/rules/typescript/member-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Rule SSOT duy nhất sắp xếp `interface`, `type` object, `class`/DTO properties, object literal `{}`, `return {}`, và JSX props.
- **Target Symbols / AST Seams**: `memberOrderingRule`.
- **Invariants**: Thứ tự `biến → function`, `required → optional → handler`, `ngắn → dài` (gồm `| null`, `| undefined`), không chèn dòng trống, có autofix an toàn.
- **Depends On**: `test/core/linter/rules/member-ordering.test.ts`.

> **Action**: Tạo standalone ESM rule `typescript/member-ordering` hợp nhất 3 cơ chế sắp xếp cũ.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/typescript/member-ordering.js
@@ -0,0 +1,144 @@
+const HANDLER_NAME = /^on[A-Z]/;
+const PAGE_HOOK = /(?:^|\/)src\/app\/.*\/hooks\/use[^/]*\.tsx?$/;
+const NESTJS_CLASS_ORDER_FILE = /(?:^|\/).*\.(?:service|controller|entity)\.ts$/;
+const COMPLEX_FN_TYPES = new Set(['TSFunctionType', 'ArrowFunctionExpression', 'FunctionExpression']);
+const ORDER_SENSITIVE_KEYS = new Set(['order', 'orderBy']);
+const ORDER_SENSITIVE_CALLS = new Set(['orderBy', 'addOrderBy']);
+
+const getFilename = (context) => (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+
+function getKeyName(node) {
+    if (node.type === 'JSXAttribute') return node.name?.name || '';
+    if (!node.key) return '';
+    if (node.key.type === 'Identifier') return node.key.name;
+    if (node.key.type === 'Literal') return String(node.key.value);
+
+    return '';
+}
+
+function getNormalizedLength(node, sourceCode) {
+    return sourceCode
+        .getText(node)
+        .split('\n')
+        .map((line) => line.trim())
+        .join(' ').length;
+}
+
+function isOptionalMember(node) {
+    if (node.optional) return true;
+    if (Array.isArray(node.decorators)) {
+        return node.decorators.some((d) => {
+            const name = d.expression?.callee?.name || d.expression?.name || '';
+
+            return name.endsWith('Optional');
+        });
+    }
+
+    return false;
+}
+
+function isFunctionMember(node) {
+    if (node.type === 'TSMethodSignature' || node.method === true) return true;
+    if (node.typeAnnotation?.typeAnnotation && COMPLEX_FN_TYPES.has(node.typeAnnotation.typeAnnotation.type)) return true;
+    if (node.value && COMPLEX_FN_TYPES.has(node.value.type)) return true;
+
+    return false;
+}
+
+function getRank(node) {
+    const name = getKeyName(node);
+    const optional = isOptionalMember(node) ? 1 : 0;
+
+    if (HANDLER_NAME.test(name)) return 4 + optional;
+    if (isFunctionMember(node)) return 2 + optional;
+
+    return optional;
+}
+
+function isOrderSensitiveObject(node) {
+    const { parent } = node;
+    if (parent?.type === 'Property' && ORDER_SENSITIVE_KEYS.has(getKeyName(parent))) return true;
+
+    return (
+        parent?.type === 'CallExpression' &&
+        parent.callee?.type === 'MemberExpression' &&
+        ORDER_SENSITIVE_CALLS.has(parent.callee.property?.name)
+    );
+}
+
+export const memberOrderingRule = {
+    meta: {
+        type: 'layout',
+        docs: {
+            description:
+                'Unified SSOT ordering for interfaces, types, classes/DTOs, object literals, and JSX props (data -> function, required -> optional -> handler, shortest -> longest)',
+            category: 'TypeScript',
+        },
+        fixable: 'code',
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    ignoreInterfaces: { type: 'array', items: { type: 'string' } },
+                    groupHandlers: { type: 'boolean' },
+                    sortByLength: { type: 'boolean' },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            invalidMemberOrder:
+                'Member "{{name}}" is out of order. Order: variable -> function, required -> optional -> handler, shortest -> longest.',
+        },
+    },
+    create(context) {
+        const opts = context.options?.[0] ?? {};
+        const ignoreSet = new Set(opts.ignoreInterfaces || []);
+        const sortByLength = opts.sortByLength !== false;
+        const filename = getFilename(context);
+        const sourceCode = context.sourceCode;
+
+        const checkList = (items, allowFix = true) => {
+            if (!items || items.length < 2) return;
+
+            const metrics = items.map((node, idx) => ({
+                node,
+                idx,
+                rank: getRank(node),
+                len: sortByLength ? getNormalizedLength(node, sourceCode) : 0,
+            }));
+            const sorted = [...metrics].sort((a, b) => a.rank - b.rank || a.len - b.len || a.idx - b.idx);
+            const misplacedIdx = metrics.findIndex((m, idx) => m.node !== sorted[idx].node);
+
+            if (misplacedIdx === -1) return;
+
+            const violation = metrics[misplacedIdx].node;
+            context.report({
+                node: violation,
+                messageId: 'invalidMemberOrder',
+                data: { name: getKeyName(violation) || 'member' },
+                ...(allowFix && sourceCode && items.every((p) => Array.isArray(p.range))
+                    ? {
+                          fix: (fixer) =>
+                              items.flatMap((item, idx) =>
+                                  item === sorted[idx].node ? [] : [fixer.replaceText(item, sourceCode.getText(sorted[idx].node))],
+                              ),
+                      }
+                    : {}),
+            });
+        };
+
+        return {
+            TSInterfaceDeclaration(node) {
+                if (node.id?.name && ignoreSet.has(node.id.name)) return;
+                checkList(node.body.body.filter((m) => m.type === 'TSPropertySignature' || m.type === 'TSMethodSignature'));
+            },
+            TSTypeLiteral(node) {
+                checkList(node.members.filter((m) => m.type === 'TSPropertySignature' || m.type === 'TSMethodSignature'));
+            },
+            ClassBody(node) {
+                if (NESTJS_CLASS_ORDER_FILE.test(filename)) return;
+                checkList(node.body.filter((m) => m.type === 'PropertyDefinition'));
+            },
+            ObjectExpression(node) {
+                if (PAGE_HOOK.test(filename) && node.parent?.type === 'ReturnStatement') return;
+                if (isOrderSensitiveObject(node)) return;
+                const sortable =
+                    node.properties.length >= 2 &&
+                    node.properties.every((p) => p.type === 'Property' && !p.computed && p.kind === 'init') &&
+                    !sourceCode.getTokens(node).some((t) => t.value === 'await' || t.value === 'yield');
+                if (!sortable) return;
+                checkList(node.properties, sourceCode.getCommentsInside(node).length === 0);
+            },
+            JSXOpeningElement(node) {
+                if (node.attributes.some((a) => a.type === 'JSXSpreadAttribute')) return;
+                checkList(node.attributes.filter((a) => a.type === 'JSXAttribute'));
+            },
+        };
+    },
+};
+
+export default memberOrderingRule;
```

### 8. `[NEW]` `assets/devenv/linter/rules/nestjs/enum-conventions.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Chỉ cho phép `enum` với giá trị chuỗi literal tường minh trong `*.enum.ts`.
- **Target Symbols / AST Seams**: `enumConventionsRule`.
- **Invariants**: Standalone ESM, chỉ quét file khớp `/\.enum\.ts$/`.
- **Depends On**: `test/core/linter/rules/enum-conventions.test.ts`.

> **Action**: Tạo standalone ESM rule `nestjs/enum-conventions`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/enum-conventions.js
@@ -0,0 +1,39 @@
+export const enumConventionsRule = {
+    meta: {
+        type: 'problem',
+        docs: {
+            description: 'Enforce explicit string literal enum members and enum-only exports in *.enum.ts files',
+            category: 'NestJS',
+        },
+        schema: [],
+        messages: {
+            nonStringEnumMember: 'Enum member "{{name}}" in *.enum.ts must have an explicit string literal value.',
+            nonEnumExport: 'Only enum declarations are allowed in *.enum.ts files.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!/\.enum\.ts$/.test(filename)) return {};
+
+        return {
+            Program(node) {
+                for (const stmt of node.body) {
+                    if (stmt.type === 'ExportNamedDeclaration' && stmt.declaration && stmt.declaration.type !== 'TSEnumDeclaration') {
+                        context.report({ node: stmt, messageId: 'nonEnumExport' });
+                    }
+                }
+            },
+            TSEnumMember(node) {
+                const isStringLiteral = node.initializer?.type === 'Literal' && typeof node.initializer.value === 'string';
+                if (!isStringLiteral) {
+                    const name = node.id?.name || String(node.id?.value || 'member');
+                    context.report({ node, messageId: 'nonStringEnumMember', data: { name } });
+                }
+            },
+        };
+    },
+};
+
+export default enumConventionsRule;
```

### 9. `[DELETE]` `assets/devenv/linter/rules/typescript/interface-member-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất hoàn toàn vào `assets/devenv/linter/rules/typescript/member-ordering.js`.
- **Target Symbols / AST Seams**: `interfaceMemberOrderingRule`.
- **Invariants**: Không còn file nào import đường dẫn cũ.
- **Depends On**: `assets/devenv/linter/rules/typescript/member-ordering.js`.

> **Action**: Xóa `assets/devenv/linter/rules/typescript/interface-member-ordering.js`.

```diff
--- a/assets/devenv/linter/rules/typescript/interface-member-ordering.js
+++ /dev/null
@@ -1 +0,0 @@
-// Replaced by assets/devenv/linter/rules/typescript/member-ordering.js
```

### 10. `[DELETE]` `assets/devenv/linter/rules/clean-code/object-key-order.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất hoàn toàn vào `assets/devenv/linter/rules/typescript/member-ordering.js`.
- **Target Symbols / AST Seams**: `objectKeyOrderRule`.
- **Invariants**: Không còn file nào import đường dẫn cũ.
- **Depends On**: `assets/devenv/linter/rules/typescript/member-ordering.js`.

> **Action**: Xóa `assets/devenv/linter/rules/clean-code/object-key-order.js`.

```diff
--- a/assets/devenv/linter/rules/clean-code/object-key-order.js
+++ /dev/null
@@ -1 +0,0 @@
-// Replaced by assets/devenv/linter/rules/typescript/member-ordering.js
```

### 11. `[MODIFY]` `assets/devenv/linter/presets/typescript.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Bật `@typescript-eslint/switch-exhaustiveness-check: 'error'` từ kiểm toán NestJS skill.
- **Target Symbols / AST Seams**: `typescriptPresetMeta`, `typescriptStyleRules`.
- **Invariants**: 100% `'error'`.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Bump `1.0.0` → `1.1.0` và thêm `@typescript-eslint/switch-exhaustiveness-check: 'error'`.

```diff
--- a/assets/devenv/linter/presets/typescript.js
+++ b/assets/devenv/linter/presets/typescript.js
@@ -1,7 +1,7 @@
 export const typescriptPresetMeta = {
     id: 'presets/typescript',
     group: 'typescript',
-    version: '1.0.0',
+    version: '1.1.0',
     requiredPlugins: ['typescript-eslint'],
     description: 'TypeScript strictness, naming conventions, and unused code guards (100% error)',
 };
@@ -41,6 +41,7 @@
     ],
     '@typescript-eslint/no-non-null-assertion': 'error',
     '@typescript-eslint/no-namespace': 'error',
+    '@typescript-eslint/switch-exhaustiveness-check': 'error',
 };
```

### 12. `[MODIFY]` `assets/devenv/linter/presets/reactjs.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Thêm `react/jsx-key`, `react/no-array-index-key` và gỡ `perfectionist/sort-jsx-props` để nhường SSOT cho `member-ordering`.
- **Target Symbols / AST Seams**: `reactjsPresetMeta`, `reactjsCoreRules`, `reactjsPreset`.
- **Invariants**: Zero xung đột autofix JSX props.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`, `assets/devenv/linter/rules/typescript/member-ordering.js`.

> **Action**: Gỡ `eslint-plugin-perfectionist` & `perfectionistRules`, thêm 2 rule `react/*` ở mức `'error'`.

```diff
--- a/assets/devenv/linter/presets/reactjs.js
+++ b/assets/devenv/linter/presets/reactjs.js
@@ -1,40 +1,27 @@
 export const reactjsPresetMeta = {
     id: 'presets/reactjs',
     group: 'reactjs',
-    version: '1.0.0',
+    version: '1.1.0',
     requiredPlugins: [
         'eslint-plugin-react',
         'eslint-plugin-react-hooks',
         'eslint-plugin-react-compiler',
-        'eslint-plugin-perfectionist',
     ],
-    description: 'React, React Hooks, React Compiler, and JSX prop sorting rules (100% error)',
+    description: 'React, React Hooks, React Compiler, and JSX key hygiene rules (100% error)',
 };
 
 export const reactjsCoreRules = {
     'react/no-multi-comp': ['error', { ignoreStateless: false }],
+    'react/jsx-key': 'error',
+    'react/no-array-index-key': 'error',
     'react-hooks/rules-of-hooks': 'error',
     'react-hooks/exhaustive-deps': 'error',
     'react-compiler/react-compiler': 'error',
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
 export const reactjsPreset = {
     meta: reactjsPresetMeta,
-    groups: { reactjsCore: reactjsCoreRules, perfectionist: perfectionistRules },
-    rules: { ...reactjsCoreRules, ...perfectionistRules },
+    groups: { reactjsCore: reactjsCoreRules },
+    rules: { ...reactjsCoreRules },
 };
 
 export default reactjsPreset;
```

### 13. `[MODIFY]` `assets/devenv/linter/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Cập nhật plugin export thay 2 rule cũ bằng `member-ordering` và `enum-conventions`.
- **Target Symbols / AST Seams**: `customRulesPlugin`.
- **Invariants**: Giữ đúng 40 custom rules.
- **Depends On**: `assets/devenv/linter/rules/typescript/member-ordering.js`, `assets/devenv/linter/rules/nestjs/enum-conventions.js`.

> **Action**: Xóa import `objectKeyOrderRule`/`interfaceMemberOrderingRule`, thêm `memberOrderingRule`/`enumConventionsRule`.

```diff
--- a/assets/devenv/linter/index.js
+++ b/assets/devenv/linter/index.js
@@ -3,15 +3,15 @@
 import { asyncSafetyRule } from './rules/clean-code/async-safety.js';
 import { noAwaitInConditionRule } from './rules/clean-code/no-await-in-condition.js';
 import { noPlainCommentsRule } from './rules/clean-code/no-plain-comments.js';
-import { objectKeyOrderRule } from './rules/clean-code/object-key-order.js';
 import { statementSpacingRule } from './rules/clean-code/statement-spacing.js';
-import { interfaceMemberOrderingRule } from './rules/typescript/interface-member-ordering.js';
+import { memberOrderingRule } from './rules/typescript/member-ordering.js';
 import { noInlineObjectTypeRule } from './rules/typescript/no-inline-object-type.js';
 import { noTypeAliasRule } from './rules/typescript/no-type-alias.js';
 import { noTypeAssertionRule } from './rules/typescript/no-type-assertion.js';
 import { classMemberOrderingRule } from './rules/nestjs/class-member-ordering.js';
 import { controllerResponseRule } from './rules/nestjs/controller-response.js';
 import { controllerStructureRule } from './rules/nestjs/controller-structure.js';
 import { dtoLayoutRule } from './rules/nestjs/dto-layout.js';
+import { enumConventionsRule } from './rules/nestjs/enum-conventions.js';
 import { noDbCouplingInDtoRule } from './rules/nestjs/no-db-coupling-in-dto.js';
@@ -45,18 +45,18 @@
         'architectural-boundaries': architecturalBoundariesRule,
         'async-safety': asyncSafetyRule,
         'directory-conventions': directoryConventionsRule,
-        'interface-member-ordering': interfaceMemberOrderingRule,
+        'member-ordering': memberOrderingRule,
         'no-await-in-condition': noAwaitInConditionRule,
         'no-inline-object-type': noInlineObjectTypeRule,
         'no-plain-comments': noPlainCommentsRule,
         'no-type-alias': noTypeAliasRule,
         'no-type-assertion': noTypeAssertionRule,
-        'object-key-order': objectKeyOrderRule,
         'statement-spacing': statementSpacingRule,
         'class-member-ordering': classMemberOrderingRule,
         'controller-response': controllerResponseRule,
         'controller-structure': controllerStructureRule,
         'dto-layout': dtoLayoutRule,
+        'enum-conventions': enumConventionsRule,
         'no-db-coupling-in-dto': noDbCouplingInDtoRule,
```

### 14. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đồng bộ SSOT manifest với 40 rules và 2 preset đã nâng cấp.
- **Target Symbols / AST Seams**: `presets`, `rules`.
- **Invariants**: 100% `'error'`; không còn `interface-member-ordering` và `object-key-order`.
- **Depends On**: `assets/devenv/linter/index.js`, `assets/devenv/linter/presets/typescript.js`, `assets/devenv/linter/presets/reactjs.js`.

> **Action**: Cập nhật preset versions/plugins và thay 2 rule cũ bằng `member-ordering` & `enum-conventions`.

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -3,10 +3,10 @@
   "pluginName": "only-one",
   "groups": ["architecture", "typescript", "clean-code", "imports", "reactjs", "nextjs", "nestjs", "tests", "jest", "design-system", "i18n"],
   "presets": [
-    { "id": "presets/typescript", "group": "typescript", "file": "typescript.js", "version": "1.0.0", "requiredPlugins": ["typescript-eslint"], "description": "TypeScript strictness, naming conventions, and unused code guards" },
+    { "id": "presets/typescript", "group": "typescript", "file": "typescript.js", "version": "1.1.0", "requiredPlugins": ["typescript-eslint"], "description": "TypeScript strictness, naming conventions, switch exhaustiveness, and unused code guards" },
     { "id": "presets/clean-code", "group": "clean-code", "file": "clean-code.js", "version": "1.0.0", "requiredPlugins": ["@eslint/js", "eslint-plugin-sonarjs", "eslint-config-prettier"], "description": "Clean Code, SOLID built-in limits, sonarjs smells, and lodash guard" },
     { "id": "presets/imports", "group": "imports", "file": "imports.js", "version": "1.0.0", "requiredPlugins": ["eslint-plugin-simple-import-sort", "eslint-plugin-import"], "description": "Import organization, duplicate prevention, and circular dependency guard" },
-    { "id": "presets/reactjs", "group": "reactjs", "file": "reactjs.js", "version": "1.0.0", "requiredPlugins": ["eslint-plugin-react", "eslint-plugin-react-hooks", "eslint-plugin-react-compiler", "eslint-plugin-perfectionist"], "description": "React, React Hooks, React Compiler, and JSX prop sorting rules" },
+    { "id": "presets/reactjs", "group": "reactjs", "file": "reactjs.js", "version": "1.1.0", "requiredPlugins": ["eslint-plugin-react", "eslint-plugin-react-hooks", "eslint-plugin-react-compiler"], "description": "React, React Hooks, React Compiler, and JSX key hygiene rules" },
     { "id": "presets/nextjs", "group": "nextjs", "file": "nextjs.js", "version": "1.2.0", "requiredPlugins": ["eslint-config-next", "eslint-plugin-no-relative-import-paths", "eslint-plugin-simple-import-sort"], "description": "Next.js App Router rules extending reactjs preset, alias import paths, and FE import groups" },
@@ -15,14 +15,13 @@
   "rules": [
     { "id": "architecture/architectural-boundaries", "ruleName": "architectural-boundaries", "group": "architecture", "file": "architecture/architectural-boundaries.js", "exportName": "architecturalBoundariesRule", "version": "1.2.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce inward architectural layer and alias import boundaries" },
     { "id": "architecture/directory-conventions", "ruleName": "directory-conventions", "group": "architecture", "file": "architecture/directory-conventions.js", "exportName": "directoryConventionsRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce module constants/ structure and barrel index.ts files" },
-    { "id": "typescript/interface-member-ordering", "ruleName": "interface-member-ordering", "group": "typescript", "file": "typescript/interface-member-ordering.js", "exportName": "interfaceMemberOrderingRule", "version": "1.4.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce interface and object type member ordering with length and optional data-before-handlers grouping" },
+    { "id": "typescript/member-ordering", "ruleName": "member-ordering", "group": "typescript", "file": "typescript/member-ordering.js", "exportName": "memberOrderingRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Unified ordering for interface, type, class/DTO, object literals, and JSX props (variable -> function, required -> optional -> handler, shortest -> longest)" },
     { "id": "typescript/no-inline-object-type", "ruleName": "no-inline-object-type", "group": "typescript", "file": "typescript/no-inline-object-type.js", "exportName": "noInlineObjectTypeRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow anonymous inline object types; extract named type or interface" },
     { "id": "typescript/no-type-alias", "ruleName": "no-type-alias", "group": "typescript", "file": "typescript/no-type-alias.js", "exportName": "noTypeAliasRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow redundant direct type aliases (type A = B) except *Props" },
     { "id": "typescript/no-type-assertion", "ruleName": "no-type-assertion", "group": "typescript", "file": "typescript/no-type-assertion.js", "exportName": "noTypeAssertionRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow direct type assertions except as const and as unknown as T" },
     { "id": "clean-code/async-safety", "ruleName": "async-safety", "group": "clean-code", "file": "clean-code/async-safety.js", "exportName": "asyncSafetyRule", "version": "3.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require awaiting *Async calls (return-await delegated to @typescript-eslint/return-await)" },
     { "id": "clean-code/no-await-in-condition", "ruleName": "no-await-in-condition", "group": "clean-code", "file": "clean-code/no-await-in-condition.js", "exportName": "noAwaitInConditionRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow await directly inside if/while/for/ternary conditions with autofix" },
     { "id": "clean-code/no-plain-comments", "ruleName": "no-plain-comments", "group": "clean-code", "file": "clean-code/no-plain-comments.js", "exportName": "noPlainCommentsRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow plain comments; allow JSDoc, TODO, and tool directives" },
-    { "id": "clean-code/object-key-order", "ruleName": "object-key-order", "group": "clean-code", "file": "clean-code/object-key-order.js", "exportName": "objectKeyOrderRule", "version": "1.2.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Order object literal keys (shorthand -> primitive -> nested/function) while deferring page hook returns to declaration-order" },
     { "id": "clean-code/statement-spacing", "ruleName": "statement-spacing", "group": "clean-code", "file": "clean-code/statement-spacing.js", "exportName": "statementSpacingRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Unified statement spacing requiring blank lines around control/return blocks while keeping immediate-use declarations and logger-before-throw tight" },
@@ -47,6 +46,7 @@
     { "id": "nestjs/controller-response", "ruleName": "controller-response", "group": "nestjs", "file": "nestjs/controller-response.js", "exportName": "controllerResponseRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow raw object literals and manual response envelopes in controllers" },
     { "id": "nestjs/controller-structure", "ruleName": "controller-structure", "group": "nestjs", "file": "nestjs/controller-structure.js", "exportName": "controllerStructureRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order controller endpoints and require custom REST decorators" },
     { "id": "nestjs/dto-layout", "ruleName": "dto-layout", "group": "nestjs", "file": "nestjs/dto-layout.js", "exportName": "dtoLayoutRule", "version": "1.0.0", "files": ["**/dtos/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require DTOs in requests/ or responses/ and optional constructor on response DTOs" },
+    { "id": "nestjs/enum-conventions", "ruleName": "enum-conventions", "group": "nestjs", "file": "nestjs/enum-conventions.js", "exportName": "enumConventionsRule", "version": "1.0.0", "files": ["**/*.enum.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce explicit string literal enum members and enum-only exports in *.enum.ts files" },
```

### 15. `[MODIFY]` `eslint-rules/custom/index.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tránh lỗi ESLint không tìm thấy `only-one/interface-member-ordering` trên chính repo CLI.
- **Target Symbols / AST Seams**: `rules['only-one/member-ordering']`.
- **Invariants**: Giữ mức `'warn'` tạm thời của repo CLI để không chạm 50+ file ngoài phạm vi.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Đổi `only-one/interface-member-ordering` sang `only-one/member-ordering`.

```diff
--- a/eslint-rules/custom/index.mjs
+++ b/eslint-rules/custom/index.mjs
@@ -41,7 +41,7 @@
             'simple-import-sort/exports': importsRules['simple-import-sort/exports'],
             'max-lines': ['warn', cleanCodeScopedConfigs[0].rules['max-lines'][1]],
             'only-one/async-safety': 'error',
-            'only-one/interface-member-ordering': 'warn',
+            'only-one/member-ordering': 'warn',
             'only-one/architectural-boundaries': [
                 'error',
                 {
```

### 16. `[MODIFY]` `assets/devenv/linter/presets/README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Cập nhật tài liệu `typescript.js` và `reactjs.js` khớp code preset mới.
- **Target Symbols / AST Seams**: Mục `typescript.js` và `reactjs.js`.
- **Invariants**: Không còn dòng `perfectionist/sort-jsx-props`.
- **Depends On**: `assets/devenv/linter/presets/typescript.js`, `assets/devenv/linter/presets/reactjs.js`.

> **Action**: Bổ sung `switch-exhaustiveness-check`, `react/jsx-key`, `react/no-array-index-key`; gỡ `perfectionist/sort-jsx-props`.

```diff
--- a/assets/devenv/linter/presets/README.md
+++ b/assets/devenv/linter/presets/README.md
@@ -9,6 +9,7 @@
 | `@typescript-eslint/naming-convention` | Interface phải ở dạng `PascalCase` và bắt đầu bằng `I`. |
 | `@typescript-eslint/no-non-null-assertion` | Cấm toán tử `!` khẳng định non-null mù. |
 | `@typescript-eslint/no-namespace` | Cấm khai báo `namespace`. |
+| `@typescript-eslint/switch-exhaustiveness-check` | Bắt buộc `switch` trên enum/union xử lý đủ mọi nhánh. |
@@ -94,9 +95,10 @@
 | `react/no-multi-comp` | Mỗi file chỉ khai báo 1 React component. |
+| `react/jsx-key` | Bắt buộc prop `key` cho mỗi phần tử render trong danh sách. |
+| `react/no-array-index-key` | Cấm dùng index mảng làm `key` trong JSX. |
 | `react-hooks/rules-of-hooks` | Chỉ gọi Hooks ở top-level component/custom hook. |
 | `react-hooks/exhaustive-deps` | Khai báo đầy đủ dependency array của Hooks. |
 | `react-compiler/react-compiler` | Tuân thủ quy tắc tối ưu của React Compiler. |
-| `perfectionist/sort-jsx-props` | Sắp xếp JSX props ngắn → dài, nhóm `on*` handler xuống cuối. |
```

### 17. `[MODIFY]` `assets/devenv/linter/rules/README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Đồng bộ tài liệu với `manifest.json` để pass `consolidated-rules.test.ts`.
- **Target Symbols / AST Seams**: Bảng `typescript/`, `clean-code/`, `nestjs/`.
- **Invariants**: Đủ 40 `ruleName` khớp tuyệt đối với `manifest.json`.
- **Depends On**: `assets/devenv/linter/manifest.json`.

> **Action**: Thay `interface-member-ordering` & `object-key-order` bằng `member-ordering`; thêm `enum-conventions`.

```diff
--- a/assets/devenv/linter/rules/README.md
+++ b/assets/devenv/linter/rules/README.md
@@ -35,7 +35,7 @@
 | Tên rule | Mô tả làm gì |
 | :--- | :--- |
-| `only-one/interface-member-ordering` | Xếp member trong `interface`/`TSTypeLiteral`: required → optional → handler, ngắn → dài (tính cả `\| null`). |
+| `only-one/member-ordering` | 1 rule SSOT xếp `interface`, `type`, `class`/DTO, object `{}`, và JSX props: biến → function, required → optional → handler, ngắn → dài (autofix). |
@@ -91,7 +91,6 @@
 | `only-one/no-await-in-condition` | Cấm đặt `await` trực tiếp trong `if`/`while`/`for`/ternary. |
 | `only-one/no-plain-comments` | Cấm comment `//` thường; chỉ cho JSDoc, `TODO`, và directive. |
-| `only-one/object-key-order` | Xếp key object (`>= 3` keys): shorthand → thường → nested/function. |
 | `only-one/statement-spacing` | Cách dòng trước control/`return`; liền dòng khi biến dùng ngay hoặc `logger.*()` trước `throw`. |
@@ -395,6 +394,7 @@
 | `only-one/dto-layout` | DTO đặt trong `requests/` hoặc `responses/`; response DTO có optional constructor. |
+| `only-one/enum-conventions` | Chỉ cho phép string enum tường minh trong `*.enum.ts`. |
```

### 18. `[DELETE]` `assets/agents/skills/only-one-nestjs-development/references/mikro-orm.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Xóa sạch tài liệu MikroORM theo yêu cầu chỉ sử dụng TypeORM.
- **Target Symbols / AST Seams**: Toàn bộ tài liệu MikroORM.
- **Invariants**: Không còn file nào link tới `mikro-orm.md`.
- **Depends On**: None.

> **Action**: Xóa `references/mikro-orm.md`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/mikro-orm.md
+++ /dev/null
@@ -1 +0,0 @@
-# MikroORM Reference (removed — TypeORM only)
```

### 19. `[DELETE]` `assets/agents/skills/only-one-nestjs-development/references/mikro-orm-migration.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Xóa sạch tài liệu migration MikroORM theo yêu cầu chỉ sử dụng TypeORM.
- **Target Symbols / AST Seams**: Toàn bộ tài liệu MikroORM migration.
- **Invariants**: Không còn file nào link tới `mikro-orm-migration.md`.
- **Depends On**: None.

> **Action**: Xóa `references/mikro-orm-migration.md`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/mikro-orm-migration.md
+++ /dev/null
@@ -1 +0,0 @@
-# MikroORM Migration Reference (removed — TypeORM only)
```

### 20. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Đồng bộ header linter mới (`combos.json`) và xóa liên kết tới `mikro-orm.md`, `mikro-orm-migration.md`.
- **Target Symbols / AST Seams**: Section ESLint Enforcement & Routing Matrix.
- **Invariants**: Zero tham chiếu `global/*` hoặc `mikro-orm`.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/references/mikro-orm.md`, `assets/agents/skills/only-one-nestjs-development/references/mikro-orm-migration.md`.

> **Action**: Cập nhật danh sách nhóm rule mới và chuyển dòng Entity/Migration sang TypeORM.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/SKILL.md
+++ b/assets/agents/skills/only-one-nestjs-development/SKILL.md
@@ -9,8 +9,8 @@
 
 This skill enforces enterprise architectural standards, patterns, and reuse-first principles across NestJS backend services.
 
-## Deterministic ESLint Enforcement (`nestjs`, `global`, `tests` groups)
-- `[ENFORCED BY ESLINT]`: `nestjs/*` (`no-db-in-controller`, `no-http-in-service`, `no-types-in-service`, `no-db-coupling-in-dto`, `no-hardcoded-exception-string`, `no-entity-in-shared`, `class-member-ordering`, `controller-response`, `controller-structure`, `dto-layout`), `global/async-safety`, `tests/*`. Run `/only-one-eslint-setup` to enable them and `/only-one-eslint-rule` for custom rules.
+## Deterministic ESLint Enforcement (`assets/devenv/linter/combos.json` — `nestjs-api`)
+- `[ENFORCED BY ESLINT]`: `architecture/*`, `typescript/*` (`member-ordering`), `clean-code/*` (`async-safety`), `imports/*`, `nestjs/*` (`enum-conventions`, `class-member-ordering`, `controller-response`, `controller-structure`, `dto-layout`), `tests/*`, `jest/*` (Jest only). Run `/only-one-eslint-setup` to enable them.
@@ -44,14 +44,13 @@
 | **Controller / HTTP API / Route / Swagger / Auth** | [references/controller-architecture.md](references/controller-architecture.md) |
 | **Service / Business Rules / Use Case / Exception** | [references/service-architecture.md](references/service-architecture.md) |
-| **Entity / ORM Mapping / DB Constraint** | [references/entity-architecture.md](references/entity-architecture.md) & [references/mikro-orm.md](references/mikro-orm.md) |
+| **Entity / TypeORM Mapping / DB Constraint** | [references/entity-architecture.md](references/entity-architecture.md) |
 | **Request Input DTO / Validation** | [references/request-dto-architecture.md](references/request-dto-architecture.md) |
 | **Response DTO / API Serialization** | [references/response-dto-architecture.md](references/response-dto-architecture.md) |
 | **AutoMapper Profile / Relation Mapping** | [references/mapping-profile-architecture.md](references/mapping-profile-architecture.md) |
 | **Enum Definition** | [references/enum-architecture.md](references/enum-architecture.md) |
 | **Helper Function / Utility** | [references/helper-architecture.md](references/helper-architecture.md) |
 | **Unit Test (`_tests/`)** | [references/test-architecture.md](references/test-architecture.md) |
-| **DB Migration / Schema Change (MikroORM)** | [references/mikro-orm-migration.md](references/mikro-orm-migration.md) |
 | **Entire Feature Module Creation** | [references/nestjs-architecture.md](references/nestjs-architecture.md) |
```

### 21. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Chuyển `entity-architecture.md` từ MikroORM sang TypeORM.
- **Target Symbols / AST Seams**: Heading & imports `@mikro-orm/core`.
- **Invariants**: Zero tham chiếu `mikro-orm` / `@mikro-orm/core`.
- **Depends On**: None.

> **Action**: Đổi tiêu đề, mô tả và ví dụ import sang `typeorm`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md
@@ -1,19 +1,19 @@
-# Entity Architecture (MikroORM)
+# Entity Architecture (TypeORM)
 
 ## 1. Overview
 
 Defines architectural rules for Database Entities and schema mappings.
 
 > [!IMPORTANT]
-> Entity guidelines in this document focus specifically on **MikroORM** (using decorators and types from `@mikro-orm/core` such as `@Entity`, `@Property`, `@ManyToOne`, `@OneToMany`, `Collection`, etc.).
+> Entity guidelines in this document focus specifically on **TypeORM** (using decorators from `typeorm` such as `@Entity`, `@Column`, `@ManyToOne`, `@OneToMany`, `@Index`, etc.).
```

### 22. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Gỡ import `wrap` và hướng dẫn `isInitialized()` của MikroORM.
- **Target Symbols / AST Seams**: Imports & Safe Relation Mapping.
- **Invariants**: Zero tham chiếu `mikro-orm`.
- **Depends On**: None.

> **Action**: Xóa `@mikro-orm/core` và cập nhật guard relation trung lập cho TypeORM.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md
@@ -11,7 +11,6 @@
 ```ts
-import { wrap } from '@mikro-orm/core';
 import { Injectable } from '@nestjs/common';
@@ -50,8 +49,7 @@
-- ✅ **Safe Relation Mapping (Uninitialized Guards for MikroORM)**:
-  - Relations not explicitly loaded via `populate` remain uninitialized in MikroORM. Guard all relation mappings to prevent serialization crashes or accidental N+1 queries:
+- ✅ **Safe Relation Mapping (TypeORM Relations)**:
+  - Load required relations explicitly via `relations` option or QueryBuilder `leftJoinAndSelect` before mapping to avoid undefined access or N+1 queries.
```

### 23. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/nestjs-architecture.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Chốt TypeORM làm ORM duy nhất, bỏ hướng dẫn thích ứng MikroORM.
- **Target Symbols / AST Seams**: Project Evidence & ORM Adaptation.
- **Invariants**: Zero tham chiếu `mikro-orm`.
- **Depends On**: None.

> **Action**: Thay dòng ORM adaptation bằng chuẩn TypeORM.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/nestjs-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/nestjs-architecture.md
@@ -46,4 +46,4 @@
-- ✅ **Project Evidence & ORM Adaptation**: Identify existing ORM and persistence patterns before applying conventions. Only inspect `mikro-orm.md` and `mikro-orm-migration.md` when the project utilizes MikroORM; for TypeORM or alternative stacks, adhere to established project patterns.
+- ✅ **TypeORM Persistence Standard**: Use TypeORM (`@nestjs/typeorm` and `typeorm`) consistently across entities, repositories, and transactions.
```

### 24. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/service-architecture.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Đổi import `@mikro-orm/*` sang `@nestjs/typeorm` & `typeorm`.
- **Target Symbols / AST Seams**: Top imports.
- **Invariants**: Zero tham chiếu `mikro-orm`.
- **Depends On**: None.

> **Action**: Thay `InjectRepository`/`EntityRepository`/`EntityManager` từ MikroORM sang TypeORM.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/service-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/service-architecture.md
@@ -10,5 +10,5 @@
-import { InjectRepository } from '@mikro-orm/nestjs';
-import { EntityRepository, EntityManager } from '@mikro-orm/core';
+import { InjectRepository } from '@nestjs/typeorm';
+import { DataSource, Repository } from 'typeorm';
```

### 25. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Đồng bộ header linter mới (`combos.json`) và ghi rõ `no-manual-memo` là `optIn: true`.
- **Target Symbols / AST Seams**: Section Deterministic ESLint Enforcement.
- **Invariants**: Zero tham chiếu `global/*`.
- **Depends On**: None.

> **Action**: Cập nhật danh sách preset/rule đúng taxonomy mới.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/SKILL.md
+++ b/assets/agents/skills/only-one-nextjs-development/SKILL.md
@@ -9,8 +9,8 @@
 
 This skill provides comprehensive frontend engineering guidelines, React patterns, and reuse-first principles for Next.js applications.
 
-## Deterministic ESLint Enforcement (`nextjs`, `global`, `tests` groups)
-- `[ENFORCED BY ESLINT]`: `nextjs/*` (`page-file-isolation`, `declaration-order`, `type-conventions`, `no-raw-fetch-in-ui`, `no-server-import-in-client`, `app-colocation`, `app-parts`, `barrel-imports`, `jsx-spacing`, `no-manual-memo`, `no-wrapper-page`, `types-per-entity`), `global/*` (`async-safety`, `no-inline-object-type`, `no-type-alias`), `tests/*`. Run `/only-one-eslint-setup` to enable them and `/only-one-eslint-rule` for custom rules.
+## Deterministic ESLint Enforcement (`assets/devenv/linter/combos.json` — `nextjs-app` / `reactjs-spa`)
+- `[ENFORCED BY ESLINT]`: `architecture/*`, `typescript/*` (`member-ordering`, `no-inline-object-type`, `no-type-alias`), `clean-code/*` (`async-safety`), `imports/*`, `reactjs/*` (`declaration-order`, `type-conventions`, `no-raw-fetch-in-ui`, `jsx-spacing`, opt-in `no-manual-memo`), `nextjs/*` (`page-file-isolation`, `no-default-export-in-components`, `no-server-import-in-client`, `app-colocation`, `app-parts`, `barrel-imports`, `no-wrapper-page`, `types-per-entity`), `design-system/*`, `i18n/*`, `tests/*`. Run `/only-one-eslint-setup` to enable them.
```

### 26. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Bump version của 2 skill đã sửa để vượt `version-gate.test.ts`.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Semver hợp lệ tăng dần.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`, `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Nâng `only-one-nestjs-development` và `only-one-nextjs-development` từ `0.0.3` lên `0.0.4`.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -286,13 +286,13 @@
     {
         name: 'only-one-nestjs-development',
-        version: '0.0.3',
+        version: '0.0.4',
         description: 'Use for NestJS development with selectively loaded architecture references.',
         sourceType: 'local',
     },
     {
         name: 'only-one-nextjs-development',
-        version: '0.0.3',
+        version: '0.0.4',
         description: 'Use for Next.js and React development with selectively loaded references.',
         sourceType: 'local',
     },
```
