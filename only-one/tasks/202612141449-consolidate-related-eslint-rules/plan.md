---
status: done
slug: consolidate-related-eslint-rules
created_at: 2026-12-14T07:50:00.000Z
started_at: 2026-12-14
completed_at: 2026-12-14
evidence: file:///Users/kiem/Sources/Personal/only-one-cli/only-one/tasks/202612141449-consolidate-related-eslint-rules/evidence.md
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Gộp các ESLint rules liên quan (30 -> 22)

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/consolidate-related-eslint-rules` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/devenv/linter/
├── manifest.json                                  [MODIFY] (30 -> 22 rules, 100% error)
├── index.js                                       [MODIFY] (export 22 rules)
├── presets/
│   └── index.js                                   [MODIFY] (update preset rule IDs)
└── rules/
    ├── global/
    │   ├── async-safety.js                        [MODIFY] (merge no-direct-return-await)
    │   ├── directory-conventions.js               [NEW] (merge constants-structure + require-barrel-index)
    │   ├── no-direct-return-await.js              [DELETE]
    │   ├── constants-structure.js                 [DELETE]
    │   └── require-barrel-index.js                [DELETE]
    ├── nextjs/
    │   ├── type-conventions.js                    [NEW] (merge 3 nextjs type rules)
    │   ├── props-must-be-type-alias.js            [DELETE]
    │   ├── no-nested-inline-object-type.js        [DELETE]
    │   └── no-domain-types-in-tsx.js              [DELETE]
    └── nestjs/
        ├── controller-response.js                 [NEW] (merge dto + standard response)
        ├── controller-structure.js                [NEW] (merge endpoint-ordering + rest-api-decorator)
        ├── class-member-ordering.js               [NEW] (merge di + entity + service ordering)
        ├── controller-dto-response.js             [DELETE]
        ├── controller-standard-response.js        [DELETE]
        ├── controller-endpoint-ordering.js        [DELETE]
        ├── controller-rest-api-decorator.js       [DELETE]
        ├── constructor-di-ordering.js             [DELETE]
        ├── entity-column-ordering.js              [DELETE]
        └── service-method-ordering.js             [DELETE]

test/core/linter/
├── consolidated-rules.test.ts                     [MODIFY] (22-rule manifest + merged NestJS/global tests)
├── grouped-rules.test.ts                          [MODIFY] (async-safety + nextjs/type-conventions tests)
└── sync.test.ts                                   [MODIFY] (replace old global rule assertion)
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Standalone ESM rule | `assets/devenv/linter/rules/global/async-safety.js:1` | Export named rule + default export; không import helper chung ngoài file. |
| Manifest contract | `assets/devenv/linter/manifest.json:1` | Đầy đủ `id`, `ruleName`, `group`, `file`, `exportName`, `version`, `files`, `needsTypeScriptParser`, `defaultSeverity: "error"`. |
| RuleTester tests | `test/core/linter/consolidated-rules.test.ts:26` | Dùng `RuleTester` với `@typescript-eslint/parser`, kiểm tra `messageId` và `output` autofix cụ thể. |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Gộp nhóm rule `global` (8 -> 6) [MODIFY]
- **User Story**: As a CLI maintainer, I want closely related global async and directory rules merged so that presets stay concise while sub-checks remain individually toggleable.
- **Before**: `async-safety`, `no-direct-return-await`, `constants-structure`, `require-barrel-index` là 4 rule rời nhau.
- **After**: Chỉ còn `global/async-safety` và `global/directory-conventions`, mỗi check con mặc định `true` và tắt riêng được qua `options`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Cả 2 rule gộp báo đúng `messageId` khi vi phạm bất kỳ sub-check nào.
  - *Scenario 2 (Edge Case)*: Tắt một sub-check (`{ noDirectReturnAwait: false }` hoặc `{ requireBarrelIndex: false }`) thì sub-check đó không báo lỗi, sub-check còn lại vẫn hoạt động.

```mermaid
flowchart LR
  G1["async-safety + no-direct-return-await"] --> GN1["global/async-safety"]
  G2["constants-structure + require-barrel-index"] --> GN2["global/directory-conventions"]
```

### Story 2: Gộp nhóm rule `nextjs` Type Conventions (7 -> 5) [NEW]
- **User Story**: As a Next.js developer, I want all TypeScript type rules consolidated into `nextjs/type-conventions` so that type placement and shape checks live under one rule.
- **Before**: `props-must-be-type-alias`, `no-nested-inline-object-type`, `no-domain-types-in-tsx` tách thành 3 rule.
- **After**: 1 rule `nextjs/type-conventions` tự lọc theo đường dẫn file (`*.tsx`, `**/types/**/*.ts`) và có 3 cờ boolean mặc định `true`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Kiểm tra đúng `*Props` type alias, inline object trong `types/`, và domain type trong `.tsx`.
  - *Scenario 2 (Edge Case)*: File ngoài `types/` không bị check `noNestedInlineObjectType`; cờ boolean tắt riêng từng sub-check.

```mermaid
flowchart LR
  N1["props-must-be-type-alias + no-nested-inline-object-type + no-domain-types-in-tsx"] --> NN1["nextjs/type-conventions"]
```

### Story 3: Gộp nhóm rule `nestjs` Controller & Ordering (13 -> 9) [NEW]
- **User Story**: As a NestJS developer, I want controller response, controller structure, and class member ordering consolidated so that NestJS conventions are easier to configure and maintain.
- **Before**: 7 rule rời (`controller-dto-response`, `controller-standard-response`, `controller-endpoint-ordering`, `controller-rest-api-decorator`, `constructor-di-ordering`, `entity-column-ordering`, `service-method-ordering`).
- **After**: 3 rule gộp (`controller-response`, `controller-structure`, `class-member-ordering`) giữ nguyên autofix ordering và option tùy biến.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Mỗi rule gộp phát hiện và autofix đúng vi phạm trên loại file tương ứng.
  - *Scenario 2 (Edge Case)*: `controller-response` không báo trùng envelope wrapper khi `noManualEnvelope: false`; `class-member-ordering` chỉ áp dụng đúng suffix file (`*.service.ts`, `*.controller.ts`, `*.entity.ts`).

```mermaid
flowchart LR
  S1["controller-dto-response + controller-standard-response"] --> SN1["nestjs/controller-response"]
  S2["controller-endpoint-ordering + controller-rest-api-decorator"] --> SN2["nestjs/controller-structure"]
  S3["constructor-di-ordering + entity-column-ordering + service-method-ordering"] --> SN3["nestjs/class-member-ordering"]
```

### Story 4: Đồng bộ Catalog, Presets, Cleanup & Tests [MODIFY]
- **User Story**: As a CLI user running `setup --linter`, I want `manifest.json`, `index.js`, and `presets/index.js` to expose the exact 22 consolidated rules with no obsolete files.
- **Before**: 30 rules trong manifest/index/presets.
- **After**: 22 rules (100% `error`), xóa 13 file rule cũ, toàn bộ test lint pass.

```mermaid
flowchart TD
  W1["Wave 1: Update Tests (TDD)"] --> W2["Wave 2: Write 6 Merged Rules"]
  W2 --> W3["Wave 3: Update Manifest, Index, Presets"]
  W3 --> W4["Wave 4: Delete 13 Obsolete Rules"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1` | Story 4 | `keeps 22 standalone rules with error defaultSeverity` | `manifest.json`, `customRulesPlugin`, `presets` | `22` rules, 100% `defaultSeverity === 'error'`, không còn 13 ID cũ | Unit | `[x]` |
| `TC-02` | `AC-1` | Story 1 | `validates merged global/async-safety` | `loadAsync()` không await & `return await load()` | Báo `missingAwait` và `directReturnAwait` | Unit | `[x]` |
| `TC-03` | `AC-2` | Story 1 | `allows disabling sub-checks in global/async-safety` | `options: [{ noDirectReturnAwait: false }]` | `return await load()` hợp lệ | Unit | `[x]` |
| `TC-04` | `AC-1` | Story 1 | `validates global/directory-conventions` | File trong `constants/` root & thư mục `enums/` thiếu `index.ts` | Báo `requireConstantsSubfolder` và `missingBarrelIndex` | Unit | `[x]` |
| `TC-05` | `AC-2` | Story 1 | `allows disabling sub-checks in global/directory-conventions` | `options: [{ requireBarrelIndex: false }]` | Thiếu `index.ts` không báo lỗi | Unit | `[x]` |
| `TC-06` | `AC-1` | Story 2 | `validates nextjs/type-conventions` | `interface CardProps`, inline object trong `src/types/`, domain type trong `.tsx` | Báo đúng `useTypeAlias`, `noNestedInlineObject`, `noDomainTypesInTsx` | Unit | `[x]` |
| `TC-07` | `AC-2` | Story 2 | `allows disabling sub-checks in nextjs/type-conventions` | `options: [{ propsMustBeTypeAlias: false }]` | `interface CardProps` hợp lệ | Unit | `[x]` |
| `TC-08` | `AC-1` | Story 3 | `validates nestjs/controller-response` | Return `{ id: 1 }` & `{ statusCode: 200, data: [] }` trong `.controller.ts` | Báo `forbidObjectLiteralReturn` / `forbidManualResponseWrapper` | Unit | `[x]` |
| `TC-09` | `AC-1` | Story 3 | `validates nestjs/controller-structure` | Endpoint sai thứ tự & import `Get` từ `@nestjs/common` | Báo `invalidEndpointOrder` (kèm autofix) & `forbidNestCommonHttpDecorator` | Unit | `[x]` |
| `TC-10` | `AC-1` | Story 3 | `validates nestjs/class-member-ordering` | DI sai thứ tự, cột entity sai thứ tự, method service sai thứ tự | Báo và autofix đúng trên từng suffix file | Unit | `[x]` |
| `TC-11` | `AC-2` | Story 4 | `sync.test.ts copies merged global/async-safety.js` | `applyLinterSync` với `['global', 'nestjs']` | `copiedFiles` chứa `global/async-safety.js` | Integration | `[x]` |

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Chạy bộ test linter
- **Lệnh chạy thử**: `npx vitest run test/core/linter/`
- **Kết quả kỳ vọng**: Exit 0, toàn bộ test suite trong `test/core/linter/` PASS.

#### Trial 2: [CLI] Kiểm tra format, lint, typecheck và build
- **Lệnh chạy thử**: `npm run build`
- **Kết quả kỳ vọng**: Exit 0 (`format:check`, `lint`, `tsc`, `postbuild-paths.cjs` pass).

### Automated Test Execution Commands
- `npx vitest run test/core/linter/consolidated-rules.test.ts test/core/linter/grouped-rules.test.ts test/core/linter/sync.test.ts`
- `npx vitest run test/core/linter/`
- `npm run build`

## Section 4. File Changes

```mermaid
flowchart TD
  T1["Wave 1: Tests (1-3)"] --> T2["Wave 2: Merged Rules (4-9)"]
  T2 --> T3["Wave 3: Manifest, Index, Presets (10-12)"]
  T3 --> T4["Wave 4: Delete 13 Old Rule Files (13-25)"]
```

### 1. `[MODIFY]` `test/core/linter/consolidated-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 1
- **Context**: Kiểm tra manifest và các rule `global` / `nestjs` hiện đang assert 30 rule và import 9 rule cũ.
- **Target Symbols / AST Seams**: `describe('Consolidated ESLint Rules & Manifest')`.
- **Invariants**: Assert chính xác 22 rules, 100% `defaultSeverity: "error"`, và xác nhận 13 ID cũ không còn tồn tại.
- **Depends On**: None.

> **Action**: Cập nhật test sang 22 rules, kiểm tra 4 rule gộp mới kèm test tắt sub-check qua `options`.

**Test Matrix**
- [ ] Happy Path: Manifest 22 rules và các rule gộp bắt đúng lỗi kèm autofix.
- [ ] Boundary / Edge Cases: Tắt từng sub-check qua cờ boolean `false` thì bỏ qua đúng check đó.
- [ ] Failure / Error Handling: Đảm bảo 13 rule ID cũ đã bị loại khỏi `manifest.json`.

```diff
--- a/test/core/linter/consolidated-rules.test.ts
+++ b/test/core/linter/consolidated-rules.test.ts
@@ -9,19 +9,15 @@
 import { customRulesPlugin, presets } from '../../../assets/devenv/linter/index.js';
 import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
 import { architecturalBoundariesRule } from '../../../assets/devenv/linter/rules/global/architectural-boundaries.js';
-import { constantsStructureRule } from '../../../assets/devenv/linter/rules/global/constants-structure.js';
+import { directoryConventionsRule } from '../../../assets/devenv/linter/rules/global/directory-conventions.js';
 import { interfaceMemberOrderingRule } from '../../../assets/devenv/linter/rules/global/interface-member-ordering.js';
 import { maxParamsInterfaceRule } from '../../../assets/devenv/linter/rules/global/max-params-interface.js';
-import { requireBarrelIndexRule } from '../../../assets/devenv/linter/rules/global/require-barrel-index.js';
-import { constructorDiOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/constructor-di-ordering.js';
-import { controllerDtoResponseRule } from '../../../assets/devenv/linter/rules/nestjs/controller-dto-response.js';
-import { controllerEndpointOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/controller-endpoint-ordering.js';
-import { controllerRestApiDecoratorRule } from '../../../assets/devenv/linter/rules/nestjs/controller-rest-api-decorator.js';
-import { controllerStandardResponseRule } from '../../../assets/devenv/linter/rules/nestjs/controller-standard-response.js';
-import { entityColumnOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/entity-column-ordering.js';
+import { classMemberOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/class-member-ordering.js';
+import { controllerResponseRule } from '../../../assets/devenv/linter/rules/nestjs/controller-response.js';
+import { controllerStructureRule } from '../../../assets/devenv/linter/rules/nestjs/controller-structure.js';
 import { noHardcodedExceptionStringRule } from '../../../assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js';
 import { noTypesInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';
-import { serviceMethodOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/service-method-ordering.js';
 
 const tsRuleTester = new RuleTester({
     languageOptions: {
@@ -32,14 +28,23 @@
 });
 
 describe('Consolidated ESLint Rules & Manifest', () => {
-    it('keeps 30 standalone rules with error defaultSeverity', () => {
-        expect(manifest.rules).toHaveLength(30);
-        expect(Object.keys(customRulesPlugin.rules)).toHaveLength(30);
+    it('keeps 22 standalone rules with error defaultSeverity', () => {
+        expect(manifest.rules).toHaveLength(22);
+        expect(Object.keys(customRulesPlugin.rules)).toHaveLength(22);
 
         const ids = new Set(manifest.rules.map((r) => r.id));
-        expect(ids.has('nestjs/bank-driver-layout')).toBe(false);
-        expect(ids.has('nestjs/require-automap-decorator')).toBe(false);
+        const removedIds = [
+            'global/no-direct-return-await', 'global/constants-structure', 'global/require-barrel-index',
+            'nextjs/props-must-be-type-alias', 'nextjs/no-nested-inline-object-type', 'nextjs/no-domain-types-in-tsx',
+            'nestjs/controller-dto-response', 'nestjs/controller-standard-response',
+            'nestjs/controller-endpoint-ordering', 'nestjs/controller-rest-api-decorator',
+            'nestjs/constructor-di-ordering', 'nestjs/entity-column-ordering', 'nestjs/service-method-ordering',
+            'nestjs/bank-driver-layout', 'nestjs/require-automap-decorator',
+        ];
+        for (const removed of removedIds) {
+            expect(ids.has(removed)).toBe(false);
+        }
 
         for (const rule of manifest.rules) {
             expect(rule.defaultSeverity).toBe('error');
@@ -107,39 +112,35 @@
         });
     });
 
-    it('validates global/constants-structure', () => {
-        tsRuleTester.run('constants-structure', constantsStructureRule, {
-            valid: [
-                { code: 'export const X = 1;', filename: '/repo/src/modules/auth/constants/errors/auth-error.ts' },
-                { code: 'export const X = 1;', filename: '/repo/src/modules/auth/constants/index.ts' },
-            ],
-            invalid: [
-                {
-                    code: 'export const X = 1;',
-                    filename: '/repo/src/modules/auth/constants/auth-error.ts',
-                    errors: [{ messageId: 'requireConstantsSubfolder' }],
-                },
-            ],
-        });
-    });
-
-    it('validates global/require-barrel-index', () => {
+    it('validates merged global/directory-conventions', () => {
         const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oo-barrel-'));
         const enumsWithIndex = path.join(tmpDir, 'ok', 'enums');
         const enumsWithoutIndex = path.join(tmpDir, 'bad', 'enums');
         fs.mkdirSync(enumsWithIndex, { recursive: true });
         fs.mkdirSync(enumsWithoutIndex, { recursive: true });
         fs.writeFileSync(path.join(enumsWithIndex, 'index.ts'), 'export {};\n');
 
         try {
-            tsRuleTester.run('require-barrel-index', requireBarrelIndexRule, {
-                valid: [{ code: 'export enum Role { ADMIN }', filename: path.join(enumsWithIndex, 'role.enum.ts') }],
+            tsRuleTester.run('directory-conventions', directoryConventionsRule, {
+                valid: [
+                    { code: 'export const X = 1;', filename: '/repo/src/modules/auth/constants/errors/auth-error.ts' },
+                    { code: 'export const X = 1;', filename: '/repo/src/modules/auth/constants/index.ts' },
+                    { code: 'export enum Role { ADMIN }', filename: path.join(enumsWithIndex, 'role.enum.ts') },
+                    {
+                        code: 'export enum Role { ADMIN }',
+                        filename: path.join(enumsWithoutIndex, 'role.enum.ts'),
+                        options: [{ requireBarrelIndex: false }],
+                    },
+                ],
                 invalid: [
+                    {
+                        code: 'export const X = 1;',
+                        filename: '/repo/src/modules/auth/constants/auth-error.ts',
+                        errors: [{ messageId: 'requireConstantsSubfolder' }],
+                    },
                     {
                         code: 'export enum Role { ADMIN }',
                         filename: path.join(enumsWithoutIndex, 'role.enum.ts'),
                         errors: [{ messageId: 'missingBarrelIndex' }],
                     },
                 ],
             });
         } finally {
@@ -175,86 +176,68 @@
         });
     });
 
-    it('validates new nestjs ordering and controller rules', () => {
-        tsRuleTester.run('constructor-di-ordering', constructorDiOrderingRule, {
-            valid: [{ code: 'class S { constructor(private a: Svc, @InjectRepository(E) private r: Repo) {} }', filename: 'u.service.ts' }],
+    it('validates merged nestjs ordering and controller rules', () => {
+        tsRuleTester.run('class-member-ordering', classMemberOrderingRule, {
+            valid: [
+                { code: 'class S { constructor(private a: Svc, @InjectRepository(E) private r: Repo) {} }', filename: 'u.service.ts' },
+                { code: 'class E { @Column() id: string; @Column({ nullable: true }) note?: string; }', filename: 'u.entity.ts' },
+                { code: 'class S { pub() {} private priv() {} }', filename: 'u.service.ts' },
+                {
+                    code: 'class S {\nprivate priv() {}\npub() {}\n}',
+                    filename: 'u.service.ts',
+                    options: [{ serviceMethodOrdering: false }],
+                },
+            ],
             invalid: [
                 {
                     code: 'class S { constructor(@InjectRepository(E) private r: Repo, private a: Svc) {} }',
                     output: 'class S { constructor(private a: Svc, @InjectRepository(E) private r: Repo) {} }',
                     filename: 'u.service.ts',
                     errors: [{ messageId: 'invalidConstructorDiOrder' }],
                 },
-            ],
-        });
-
-        tsRuleTester.run('entity-column-ordering', entityColumnOrderingRule, {
-            valid: [{ code: 'class E { @Column() id: string; @Column({ nullable: true }) note?: string; }', filename: 'u.entity.ts' }],
-            invalid: [
                 {
                     code: 'class E {\n@Column({ nullable: true }) note?: string;\n@Column() id: string;\n}',
                     output: 'class E {\n@Column() id: string;\n\n@Column({ nullable: true }) note?: string;\n}',
                     filename: 'u.entity.ts',
                     errors: [{ messageId: 'invalidEntityColumnOrder' }],
                 },
-            ],
-        });
-
-        tsRuleTester.run('service-method-ordering', serviceMethodOrderingRule, {
-            valid: [{ code: 'class S { pub() {} private priv() {} }', filename: 'u.service.ts' }],
-            invalid: [
                 {
                     code: 'class S {\nprivate priv() {}\npub() {}\n}',
                     output: 'class S {\npub() {}\n\nprivate priv() {}\n}',
                     filename: 'u.service.ts',
                     errors: [{ messageId: 'invalidMethodOrder' }],
                 },
             ],
         });
 
-        tsRuleTester.run('controller-dto-response', controllerDtoResponseRule, {
-            valid: [{ code: 'class C { get() { return new UserDto(); } }', filename: 'u.controller.ts' }],
-            invalid: [
-                {
-                    code: 'class C { get() { return { id: 1 }; } }',
-                    filename: 'u.controller.ts',
-                    errors: [{ messageId: 'forbidObjectLiteralReturn' }],
-                },
-            ],
-        });
-
-        tsRuleTester.run('controller-endpoint-ordering', controllerEndpointOrderingRule, {
-            valid: [{ code: 'class C {\n@Get("a") a() {}\n@Post("b") b() {}\n}', filename: 'u.controller.ts' }],
+        tsRuleTester.run('controller-response', controllerResponseRule, {
+            valid: [
+                { code: 'class C { get() { return new UserDto(); } }', filename: 'u.controller.ts' },
+                { code: 'class C { get() { return this.svc.find(); } }', filename: 'u.controller.ts' },
+                {
+                    code: 'class C { get() { return { id: 1 }; } }',
+                    filename: 'u.controller.ts',
+                    options: [{ requireDtoResponse: false }],
+                },
+            ],
             invalid: [
+                {
+                    code: 'class C { get() { return { id: 1 }; } }',
+                    filename: 'u.controller.ts',
+                    errors: [{ messageId: 'forbidObjectLiteralReturn' }],
+                },
+                {
+                    code: 'class C { get() { return { statusCode: 200, data: [] }; } }',
+                    filename: 'u.controller.ts',
+                    options: [{ requireDtoResponse: false }],
+                    errors: [{ messageId: 'forbidManualResponseWrapper' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('controller-structure', controllerStructureRule, {
+            valid: [
+                { code: 'class C {\n@Get({ summary: "ok", responseDto: Dto }) a() {}\n@Post({ summary: "ok", responseDto: Dto }) b() {}\n}', filename: 'u.controller.ts' },
+            ],
+            invalid: [
                 {
                     code: 'class C {\n@Post("b") b() {}\n@Get("a") a() {}\n}',
                     output: 'class C {\n@Get("a") a() {}\n\n@Post("b") b() {}\n}',
                     filename: 'u.controller.ts',
-                    errors: [{ messageId: 'invalidEndpointOrder' }],
+                    options: [{ requireRestApiDecorator: false }],
+                    errors: [{ messageId: 'invalidEndpointOrder' }],
                 },
-            ],
-        });
-
-        tsRuleTester.run('controller-rest-api-decorator', controllerRestApiDecoratorRule, {
-            valid: [{ code: 'class C { @Get({ summary: "ok", responseDto: Dto }) list() {} }', filename: 'u.controller.ts' }],
-            invalid: [
                 {
                     code: 'import { Get } from "@nestjs/common";',
                     filename: 'u.controller.ts',
                     errors: [{ messageId: 'forbidNestCommonHttpDecorator' }],
                 },
                 {
                     code: 'class C { @Get("users") list() {} }',
                     filename: 'u.controller.ts',
                     errors: [{ messageId: 'requireRestApiOptionsObject' }],
                 },
             ],
         });
-
-        tsRuleTester.run('controller-standard-response', controllerStandardResponseRule, {
-            valid: [{ code: 'class C { get() { return this.svc.find(); } }', filename: 'u.controller.ts' }],
-            invalid: [
-                {
-                    code: 'class C { get() { return { statusCode: 200, data: [] }; } }',
-                    filename: 'u.controller.ts',
-                    errors: [{ messageId: 'forbidManualResponseWrapper' }],
-                },
-            ],
-        });
     });
 });
```

### 2. `[MODIFY]` `test/core/linter/grouped-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 1
- **Context**: Test các rule nhóm `global` và `nextjs` đang import `no-direct-return-await` và 3 rule type cũ.
- **Target Symbols / AST Seams**: `describe('Grouped ESLint v9 Custom Rules')`.
- **Invariants**: Bao phủ cả sub-check mặc định `true` và tùy chọn tắt `false`.
- **Depends On**: None.

> **Action**: Chuyển test sang `global/async-safety` và `nextjs/type-conventions`.

**Test Matrix**
- [ ] Happy Path: Báo đúng `missingAwait`, `directReturnAwait`, `useTypeAlias`, `noNestedInlineObject`, `noDomainTypesInTsx`.
- [ ] Boundary / Edge Cases: Tắt `noDirectReturnAwait: false` hoặc `propsMustBeTypeAlias: false`.
- [ ] Failure / Error Handling: File không thuộc `types/` không bị báo `noNestedInlineObject`.

```diff
--- a/test/core/linter/grouped-rules.test.ts
+++ b/test/core/linter/grouped-rules.test.ts
@@ -2,7 +2,7 @@
 import { RuleTester } from 'eslint';
 import { describe, it } from 'vitest';
 
-import { noDirectReturnAwaitRule } from '../../../assets/devenv/linter/rules/global/no-direct-return-await.js';
+import { asyncSafetyRule } from '../../../assets/devenv/linter/rules/global/async-safety.js';
 import { noTrivialAssertionsRule } from '../../../assets/devenv/linter/rules/global/no-trivial-assertions.js';
 import { noDbCouplingInDtoRule } from '../../../assets/devenv/linter/rules/nestjs/no-db-coupling-in-dto.js';
 import { noDbInControllerRule } from '../../../assets/devenv/linter/rules/nestjs/no-db-in-controller.js';
@@ -10,11 +10,9 @@
 import { noHardcodedExceptionStringRule } from '../../../assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js';
 import { noHttpInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-http-in-service.js';
 import { noTypesInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';
-import { noDomainTypesInTsxRule } from '../../../assets/devenv/linter/rules/nextjs/no-domain-types-in-tsx.js';
-import { noNestedInlineObjectTypeRule } from '../../../assets/devenv/linter/rules/nextjs/no-nested-inline-object-type.js';
 import { noRawFetchInUiRule } from '../../../assets/devenv/linter/rules/nextjs/no-raw-fetch-in-ui.js';
 import { noServerImportInClientRule } from '../../../assets/devenv/linter/rules/nextjs/no-server-import-in-client.js';
-import { propsMustBeTypeAliasRule } from '../../../assets/devenv/linter/rules/nextjs/props-must-be-type-alias.js';
+import { typeConventionsRule } from '../../../assets/devenv/linter/rules/nextjs/type-conventions.js';
 
 const tsRuleTester = new RuleTester({
     languageOptions: {
@@ -36,10 +34,17 @@
         });
     });
 
-    it('validates global/no-direct-return-await', () => {
-        tsRuleTester.run('no-direct-return-await', noDirectReturnAwaitRule, {
-            valid: [{ code: 'async function f() { const res = await load(); return res; }' }],
-            invalid: [{ code: 'async function f() { return await load(); }', errors: [{ messageId: 'directReturnAwait' }] }],
+    it('validates merged global/async-safety', () => {
+        tsRuleTester.run('async-safety', asyncSafetyRule, {
+            valid: [
+                { code: 'async function f() { const res = await loadAsync(); return res; }' },
+                { code: 'async function f() { return await load(); }', options: [{ noDirectReturnAwait: false }] },
+            ],
+            invalid: [
+                { code: 'function f() { loadAsync(); }', errors: [{ messageId: 'missingAwait' }] },
+                { code: 'async function f() { return await load(); }', errors: [{ messageId: 'directReturnAwait' }] },
+            ],
         });
     });
 
@@ -112,48 +117,45 @@
     });
 
     it('validates nextjs rules', () => {
-        tsRuleTester.run('props-must-be-type-alias', propsMustBeTypeAliasRule, {
-            valid: [{ code: 'type CardProps = { title: string };', filename: 'Card.tsx' }],
+        tsRuleTester.run('type-conventions', typeConventionsRule, {
+            valid: [
+                { code: 'type CardProps = { title: string };', filename: 'Card.tsx' },
+                { code: 'export type User = { profile: UserProfile };', filename: 'src/types/user.ts' },
+                { code: 'type ButtonProps = { label: string };', filename: 'Button.tsx' },
+                {
+                    code: 'interface CardProps { title: string; }',
+                    filename: 'Card.tsx',
+                    options: [{ propsMustBeTypeAlias: false }],
+                },
+            ],
             invalid: [
                 {
                     code: 'interface CardProps { title: string; }',
                     filename: 'Card.tsx',
                     errors: [{ messageId: 'useTypeAlias' }],
                 },
+                {
+                    code: 'export interface User { profile: { name: string }; }',
+                    filename: 'src/types/user.ts',
+                    errors: [{ messageId: 'noNestedInlineObject' }],
+                },
+                {
+                    code: 'interface OrderRecord { id: string; }',
+                    filename: 'OrderCard.tsx',
+                    errors: [{ messageId: 'noDomainTypesInTsx' }],
+                },
             ],
         });
 
         tsRuleTester.run('no-raw-fetch-in-ui', noRawFetchInUiRule, {
             valid: [{ code: 'const { data } = useUsers();', filename: 'components/UserList.tsx' }],
             invalid: [
                 {
                     code: 'async function load() { return fetch("/api/users"); }',
                     filename: 'components/UserList.tsx',
                     errors: [{ messageId: 'noRawFetchInUi' }],
                 },
             ],
         });
 
-        tsRuleTester.run('no-nested-inline-object-type', noNestedInlineObjectTypeRule, {
-            valid: [{ code: 'export type User = { profile: UserProfile };', filename: 'src/types/user.ts' }],
-            invalid: [
-                {
-                    code: 'export interface User { profile: { name: string }; }',
-                    filename: 'src/types/user.ts',
-                    errors: [{ messageId: 'noNestedInlineObject' }],
-                },
-            ],
-        });
-
-        tsRuleTester.run('no-domain-types-in-tsx', noDomainTypesInTsxRule, {
-            valid: [{ code: 'type ButtonProps = { label: string };', filename: 'Button.tsx' }],
-            invalid: [
-                {
-                    code: 'interface OrderRecord { id: string; }',
-                    filename: 'OrderCard.tsx',
-                    errors: [{ messageId: 'noDomainTypesInTsx' }],
-                },
-            ],
-        });
-
         tsRuleTester.run('no-server-import-in-client', noServerImportInClientRule, {
```

### 3. `[MODIFY]` `test/core/linter/sync.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 1
- **Context**: Assertion copy file trong `sync.test.ts` đang trỏ tới `global/no-direct-return-await.js`.
- **Target Symbols / AST Seams**: `it('copies grouped stack folders, writes standalone config, and records lockfile')`.
- **Invariants**: Kiểm tra `global/async-safety.js` được copy đúng vào `eslint-rules/`.
- **Depends On**: None.

> **Action**: Cập nhật assertion sang `global/async-safety.js`.

**Test Matrix**
- [ ] Happy Path: `applyLinterSync` copy được `global/async-safety.js`.
- [ ] Boundary / Edge Cases: Không copy file thuộc stack chưa chọn (`nextjs/`).
- [ ] Failure / Error Handling: Prune dọn sạch rule không còn chọn.

```diff
--- a/test/core/linter/sync.test.ts
+++ b/test/core/linter/sync.test.ts
@@ -60,7 +60,7 @@
         });
 
         const result = await applyLinterSync(dir, { stacks: ['global', 'nestjs'], severity: 'warn' });
-        expect(result.copiedFiles.some((f) => f.includes('global/no-direct-return-await.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('global/async-safety.js'))).toBe(true);
         expect(result.copiedFiles.some((f) => f.includes('nestjs/no-db-in-controller.js'))).toBe(true);
         expect(result.copiedFiles.some((f) => f.includes('nextjs/'))).toBe(false);
```

### 4. `[MODIFY]` `assets/devenv/linter/rules/global/async-safety.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Context**: Gộp `no-direct-return-await` vào `global/async-safety`.
- **Target Symbols / AST Seams**: `asyncSafetyRule`.
- **Invariants**: Giữ nguyên `messageId` `missingAwait` và `directReturnAwait`; mặc định bật cả 2 sub-check.
- **Depends On**: `test/core/linter/grouped-rules.test.ts`.

> **Action**: Bổ sung schema options (`requireAwaitAsync`, `noDirectReturnAwait`) và visitor `ReturnStatement`.

```diff
--- a/assets/devenv/linter/rules/global/async-safety.js
+++ b/assets/devenv/linter/rules/global/async-safety.js
@@ -5,14 +5,29 @@
             description: 'Prevent floating unhandled promises and ensure async safety',
             category: 'Async',
         },
-        schema: [],
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    requireAwaitAsync: { type: 'boolean' },
+                    noDirectReturnAwait: { type: 'boolean' },
+                },
+                additionalProperties: false,
+            },
+        ],
         messages: {
             missingAwait: 'Async function call "{{name}}" must be awaited or handled with .catch().',
+            directReturnAwait: 'Assign awaited result to a const variable before returning instead of direct "return await".',
         },
     },
     create(context) {
+        const opts = context.options?.[0] ?? {};
+        const requireAwaitAsync = opts.requireAwaitAsync !== false;
+        const noDirectReturnAwait = opts.noDirectReturnAwait !== false;
+
         return {
             CallExpression(node) {
+                if (!requireAwaitAsync) return;
                 if (node.callee && node.callee.name && node.callee.name.endsWith('Async')) {
                     const parent = node.parent;
                     if (parent && parent.type !== 'AwaitExpression' && parent.type !== 'ReturnStatement') {
@@ -24,6 +39,12 @@
                     }
                 }
             },
+            ReturnStatement(node) {
+                if (!noDirectReturnAwait) return;
+                if (node.argument && node.argument.type === 'AwaitExpression') {
+                    context.report({ node, messageId: 'directReturnAwait' });
+                }
+            },
         };
     },
 };
```

### 5. `[NEW]` `assets/devenv/linter/rules/global/directory-conventions.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Context**: Gộp `constants-structure` và `require-barrel-index` thành một rule ESM độc lập.
- **Target Symbols / AST Seams**: `directoryConventionsRule`.
- **Invariants**: Giữ nguyên các `messageId` và options của cả 2 rule gốc; tự lọc `constants/` bên trong rule.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Tạo rule `directory-conventions.js` với 2 cờ `constantsStructure` và `requireBarrelIndex` mặc định `true`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/global/directory-conventions.js
@@ -0,0 +1,105 @@
+import fs from 'node:fs';
+import path from 'node:path';
+
+const DEFAULT_ALLOWED_SUBDIRS = ['errors', 'pagination', 'common'];
+const DEFAULT_DOMAIN_CONFIG_PATTERN = '^[a-z0-9-]+-config$';
+const DEFAULT_INCLUDE_DIRS = [
+    'enums', 'enum', 'interfaces', 'dto', 'dtos', 'requests', 'responses',
+    'constants', 'constant', 'entities', 'helpers', 'types',
+];
+const DEFAULT_EXCLUDE_DIRS = [
+    'controllers', 'services', 'gateways', 'listeners', 'processors',
+    'guards', 'interceptors', 'filters', 'pipes', 'profiles',
+    'migrations', 'database', '_tests', 'drivers',
+];
+
+export const directoryConventionsRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Enforce module constants/ structure and barrel index.ts files' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    constantsStructure: { type: 'boolean' },
+                    requireBarrelIndex: { type: 'boolean' },
+                    allowedSubdirs: { type: 'array', items: { type: 'string' } },
+                    domainConfigPattern: { type: 'string' },
+                    moduleMarker: { type: 'string' },
+                    includeDirs: { type: 'array', items: { type: 'string' } },
+                    excludeDirs: { type: 'array', items: { type: 'string' } },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            requireConstantsSubfolder: 'Place constant files inside an allowed subfolder instead of constants/ root.',
+            invalidConstantsSubfolder: 'Invalid constants/ subfolder "{{subDir}}".',
+            requireErrorsSubfolder: 'Error definition file "{{fileName}}" must live in constants/errors/.',
+            requirePaginationSubfolder: 'Pagination file "{{fileName}}" must live in constants/pagination/.',
+            missingBarrelIndex: 'Directory "{{dirName}}" must contain an index.ts barrel file.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!filename || filename === '<input>') return {};
+
+        const opts = context.options?.[0] ?? {};
+        const checkConstants = opts.constantsStructure !== false;
+        const checkBarrel = opts.requireBarrelIndex !== false;
+        const reports = [];
+
+        if (checkConstants && !/(\.spec|\.test)\.ts$/.test(filename) && !filename.includes('/_tests/')) {
+            const allowed = new Set(opts.allowedSubdirs || DEFAULT_ALLOWED_SUBDIRS);
+            const configRegex = new RegExp(opts.domainConfigPattern || DEFAULT_DOMAIN_CONFIG_PATTERN);
+            const marker = opts.moduleMarker || '/src/modules/';
+            const markerIdx = filename.indexOf(marker);
+            if (markerIdx !== -1) {
+                const match = filename.slice(markerIdx).match(/\/constants\/(.+)$/);
+                if (match && match[1] !== 'index.ts') {
+                    const segments = match[1].split('/');
+                    const baseName = path.basename(filename);
+                    if (segments.length === 1) {
+                        reports.push({ messageId: 'requireConstantsSubfolder', data: {} });
+                    } else {
+                        const subDir = segments[0];
+                        if (!allowed.has(subDir) && !configRegex.test(subDir)) {
+                            reports.push({ messageId: 'invalidConstantsSubfolder', data: { subDir } });
+                        } else if (/(-error|\.error)\.ts$/.test(baseName) && subDir !== 'errors') {
+                            reports.push({ messageId: 'requireErrorsSubfolder', data: { fileName: baseName } });
+                        } else if (/(pagination|paging)/i.test(baseName) && subDir !== 'pagination') {
+                            reports.push({ messageId: 'requirePaginationSubfolder', data: { fileName: baseName } });
+                        }
+                    }
+                }
+            }
+        }
+
+        if (checkBarrel && path.basename(filename) !== 'index.ts') {
+            const includeDirs = new Set(opts.includeDirs || DEFAULT_INCLUDE_DIRS);
+            const excludeDirs = new Set(opts.excludeDirs || DEFAULT_EXCLUDE_DIRS);
+            const dirPath = path.dirname(filename);
+            const dirName = path.basename(dirPath);
+            const isConstantsSubdir = path.basename(path.dirname(dirPath)) === 'constants';
+            if (!excludeDirs.has(dirName) && (includeDirs.has(dirName) || isConstantsSubdir)) {
+                if (!fs.existsSync(path.join(dirPath, 'index.ts'))) {
+                    reports.push({ messageId: 'missingBarrelIndex', data: { dirName } });
+                }
+            }
+        }
+
+        if (reports.length === 0) return {};
+        return {
+            Program(node) {
+                for (const item of reports) {
+                    context.report({ node, messageId: item.messageId, data: item.data });
+                }
+            },
+        };
+    },
+};
+export default directoryConventionsRule;
```

### 6. `[NEW]` `assets/devenv/linter/rules/nextjs/type-conventions.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Context**: Gộp 3 rule TypeScript của Next.js (`props-must-be-type-alias`, `no-nested-inline-object-type`, `no-domain-types-in-tsx`).
- **Target Symbols / AST Seams**: `typeConventionsRule`.
- **Invariants**: Tự lọc theo `.tsx` và `/types/` cho từng sub-check để tránh báo lỗi giả.
- **Depends On**: `test/core/linter/grouped-rules.test.ts`.

> **Action**: Tạo rule `type-conventions.js` với 3 cờ boolean mặc định `true`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nextjs/type-conventions.js
@@ -0,0 +1,66 @@
+function hasTypeLiteral(node) {
+    if (!node) return false;
+    if (node.type === 'TSTypeLiteral') return true;
+    if (node.type === 'TSArrayType') return hasTypeLiteral(node.elementType);
+    if (node.type === 'TSUnionType' || node.type === 'TSIntersectionType') {
+        return node.types.some((t) => hasTypeLiteral(t));
+    }
+    return false;
+}
+
+export const typeConventionsRule = {
+    meta: {
+        type: 'suggestion',
+        docs: { description: 'Enforce Next.js TypeScript conventions for *Props, types/, and .tsx files' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    propsMustBeTypeAlias: { type: 'boolean' },
+                    noNestedInlineObjectType: { type: 'boolean' },
+                    noDomainTypesInTsx: { type: 'boolean' },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            useTypeAlias: 'Declare "{{name}}" as a type alias (type {{name}} = ...) instead of an interface.',
+            noNestedInlineObject: 'Extract nested inline object type into a named type or interface.',
+            noDomainTypesInTsx: 'Move domain type "{{name}}" out of .tsx file into a dedicated types/ module.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        const opts = context.options?.[0] ?? {};
+        const checkPropsAlias = opts.propsMustBeTypeAlias !== false;
+        const checkNestedInline = opts.noNestedInlineObjectType !== false && filename.includes('/types/');
+        const checkDomainInTsx = opts.noDomainTypesInTsx !== false && filename.endsWith('.tsx');
+
+        const checkDomainType = (node) => {
+            if (checkDomainInTsx && node.id && !node.id.name.endsWith('Props')) {
+                context.report({ node, messageId: 'noDomainTypesInTsx', data: { name: node.id.name } });
+            }
+        };
+
+        return {
+            TSInterfaceDeclaration(node) {
+                if (checkPropsAlias && filename.endsWith('.tsx') && node.id && node.id.name.endsWith('Props')) {
+                    context.report({ node, messageId: 'useTypeAlias', data: { name: node.id.name } });
+                }
+            },
+            TSPropertySignature(node) {
+                if (checkNestedInline && node.typeAnnotation && hasTypeLiteral(node.typeAnnotation.typeAnnotation)) {
+                    context.report({ node, messageId: 'noNestedInlineObject' });
+                }
+            },
+            'Program > TSInterfaceDeclaration, Program > ExportNamedDeclaration > TSInterfaceDeclaration': checkDomainType,
+            'Program > TSTypeAliasDeclaration, Program > ExportNamedDeclaration > TSTypeAliasDeclaration': checkDomainType,
+        };
+    },
+};
+export default typeConventionsRule;
```

### 7. `[NEW]` `assets/devenv/linter/rules/nestjs/controller-response.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Context**: Gộp `controller-dto-response` và `controller-standard-response`.
- **Target Symbols / AST Seams**: `controllerResponseRule`.
- **Invariants**: Giữ nguyên `forbiddenKeys`, `forbiddenPairs`, `messageId` của cả 2 rule gốc; chỉ chạy trên `*.controller.ts`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Tạo rule `controller-response.js` với 2 cờ `requireDtoResponse` và `noManualEnvelope`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/controller-response.js
@@ -0,0 +1,52 @@
+export const controllerResponseRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow raw object literals and manual response envelopes in NestJS controllers' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    requireDtoResponse: { type: 'boolean' },
+                    noManualEnvelope: { type: 'boolean' },
+                    forbiddenKeys: { type: 'array', items: { type: 'string' } },
+                    forbiddenPairs: {
+                        type: 'array',
+                        items: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 2 },
+                    },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            forbidObjectLiteralReturn: 'Return a Response DTO class or service result instead of a raw object literal.',
+            forbidManualResponseWrapper: 'Do not manually wrap standard response envelopes in controllers; return DTO data directly.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!filename.endsWith('.controller.ts')) return {};
+        const opts = context.options?.[0] ?? {};
+        const checkDto = opts.requireDtoResponse !== false;
+        const checkEnvelope = opts.noManualEnvelope !== false;
+        const forbiddenKeys = opts.forbiddenKeys || ['statusCode', 'isSuccess'];
+        const forbiddenPairs = opts.forbiddenPairs || [['data', 'message']];
+
+        return {
+            'MethodDefinition ReturnStatement'(node) {
+                const arg = node.argument;
+                if (!arg || arg.type !== 'ObjectExpression') return;
+                if (checkDto) {
+                    context.report({ node: arg, messageId: 'forbidObjectLiteralReturn' });
+                }
+                if (checkEnvelope) {
+                    const keys = new Set(arg.properties.map((p) => p.key?.name || p.key?.value).filter(Boolean));
+                    const hasKey = forbiddenKeys.some((k) => keys.has(k));
+                    const hasPair = forbiddenPairs.some(([a, b]) => keys.has(a) && keys.has(b));
+                    if (hasKey || hasPair) {
+                        context.report({ node, messageId: 'forbidManualResponseWrapper' });
+                    }
+                }
+            },
+        };
+    },
+};
+export default controllerResponseRule;
```

### 8. `[NEW]` `assets/devenv/linter/rules/nestjs/controller-structure.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Context**: Gộp `controller-endpoint-ordering` và `controller-rest-api-decorator`.
- **Target Symbols / AST Seams**: `controllerStructureRule`.
- **Invariants**: Bảo toàn autofix endpoint ordering và các option `requiredOptionKeys`, `decoratorImportHint`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Tạo rule `controller-structure.js` với 2 cờ `endpointOrdering` và `requireRestApiDecorator`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/controller-structure.js
@@ -0,0 +1,115 @@
+const HTTP_METHOD_ORDER = { Get: 1, Post: 2, Put: 3, Patch: 4, Delete: 5 };
+const HTTP_DECORATORS = new Set(['Get', 'Post', 'Put', 'Patch', 'Delete']);
+
+function getDecoratorName(decorator) {
+    const expr = decorator.expression;
+    if (expr?.type === 'CallExpression' && expr.callee?.type === 'Identifier') return expr.callee.name;
+    if (expr?.type === 'Identifier') return expr.name;
+    return '';
+}
+
+function getMemberBlock(member, sourceCode) {
+    const comments = sourceCode.getCommentsBefore(member);
+    const firstDecorator = member.decorators?.[0];
+    let start = member.range[0];
+    if (firstDecorator && firstDecorator.range[0] < start) start = firstDecorator.range[0];
+    if (comments?.length > 0 && comments[0].range[0] < start) start = comments[0].range[0];
+    const loc = sourceCode.getLocFromIndex(start);
+    const lineStart = sourceCode.getIndexFromLoc({ line: loc.line, column: 0 });
+    return { start: lineStart, end: member.range[1], text: sourceCode.text.slice(lineStart, member.range[1]) };
+}
+
+function extractPathString(arg) {
+    if (!arg) return '';
+    if (arg.type === 'Literal') return String(arg.value ?? '');
+    if (arg.type === 'ObjectExpression') {
+        const pathProp = arg.properties.find((p) => p.type === 'Property' && (p.key?.name === 'path' || p.key?.value === 'path'));
+        if (pathProp?.value?.type === 'Literal') return String(pathProp.value.value ?? '');
+    }
+    return '';
+}
+
+function getEndpointInfo(member) {
+    for (const d of member.decorators || []) {
+        if (d.expression?.type === 'CallExpression') {
+            const methodName = getDecoratorName(d);
+            const rank = HTTP_METHOD_ORDER[methodName];
+            if (rank) {
+                const routePath = extractPathString(d.expression.arguments[0]);
+                return { rank, isDynamic: routePath.includes(':') || routePath.includes('*') ? 1 : 0, methodName, routePath };
+            }
+        }
+    }
+    return null;
+}
+
+export const controllerStructureRule = {
+    meta: {
+        type: 'layout',
+        docs: { description: 'Order controller endpoints and require custom REST decorators with metadata keys' },
+        fixable: 'code',
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    endpointOrdering: { type: 'boolean' },
+                    requireRestApiDecorator: { type: 'boolean' },
+                    requiredOptionKeys: { type: 'array', items: { type: 'string' } },
+                    decoratorImportHint: { type: 'string' },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            invalidEndpointOrder: 'Endpoint "{{name}}" (@{{httpMethod}} "{{routePath}}") violates ordering.',
+            forbidNestCommonHttpDecorator: 'Import {{name}} from {{hint}} instead of @nestjs/common.',
+            requireRestApiOptionsObject: 'Decorator @{{name}}(...) must pass an options object containing {{keys}}.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!filename.endsWith('.controller.ts')) return {};
+        const opts = context.options?.[0] ?? {};
+        const checkOrdering = opts.endpointOrdering !== false;
+        const checkDecorator = opts.requireRestApiDecorator !== false;
+        const requiredKeys = opts.requiredOptionKeys || ['summary', 'responseDto'];
+        const hint = opts.decoratorImportHint || 'custom REST decorators';
+        const sourceCode = context.sourceCode;
+
+        return {
+            ClassBody(node) {
+                if (!checkOrdering) return;
+                const endpoints = node.body.filter((m) => m.type === 'MethodDefinition').map((m) => ({ node: m, info: getEndpointInfo(m) })).filter((e) => e.info !== null);
+                if (endpoints.length < 2) return;
+                const violation = endpoints.find((curr, i) => i > 0 && (curr.info.rank < endpoints[i - 1].info.rank || (curr.info.rank === endpoints[i - 1].info.rank && curr.info.isDynamic < endpoints[i - 1].info.isDynamic)));
+                if (!violation) return;
+                context.report({
+                    node: violation.node,
+                    messageId: 'invalidEndpointOrder',
+                    data: { name: violation.node.key?.name || 'endpoint', httpMethod: violation.info.methodName, routePath: violation.info.routePath },
+                    fix(fixer) {
+                        const firstBlock = getMemberBlock(endpoints[0].node, sourceCode);
+                        const lastBlock = getMemberBlock(endpoints[endpoints.length - 1].node, sourceCode);
+                        const sorted = endpoints.map((e, idx) => ({ ...e.info, idx, text: getMemberBlock(e.node, sourceCode).text })).sort((a, b) => a.rank - b.rank || a.isDynamic - b.isDynamic || a.idx - b.idx);
+                        return fixer.replaceTextRange([firstBlock.start, lastBlock.end], sorted.map((s) => s.text).join('\n\n'));
+                    },
+                });
+            },
+            ImportDeclaration(node) {
+                if (!checkDecorator || node.source?.value !== '@nestjs/common') return;
+                for (const spec of node.specifiers) {
+                    if (spec.type === 'ImportSpecifier' && HTTP_DECORATORS.has(spec.imported?.name)) {
+                        context.report({ node: spec, messageId: 'forbidNestCommonHttpDecorator', data: { name: spec.imported.name, hint } });
+                    }
+                }
+            },
+            'MethodDefinition > Decorator'(node) {
+                if (!checkDecorator) return;
+                const expr = node.expression;
+                if (expr?.type !== 'CallExpression' || expr.callee?.type !== 'Identifier') return;
+                const name = expr.callee.name;
+                if (!HTTP_DECORATORS.has(name)) return;
+                const arg = expr.arguments[0];
+                const keys = arg?.type === 'ObjectExpression' ? new Set(arg.properties.map((p) => p.key?.name || p.key?.value).filter(Boolean)) : new Set();
+                if (!arg || arg.type !== 'ObjectExpression' || requiredKeys.some((k) => !keys.has(k))) {
+                    context.report({ node, messageId: 'requireRestApiOptionsObject', data: { name, keys: requiredKeys.join(', ') } });
+                }
+            },
+        };
+    },
+};
+export default controllerStructureRule;
```

### 9. `[NEW]` `assets/devenv/linter/rules/nestjs/class-member-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 2
- **Context**: Gộp `constructor-di-ordering`, `entity-column-ordering`, và `service-method-ordering`.
- **Target Symbols / AST Seams**: `classMemberOrderingRule`.
- **Invariants**: Giữ autofix của cả 3 rule và tự lọc theo suffix file gốc (`*.service.ts`, `*.controller.ts`, `*.entity.ts`).
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Tạo rule `class-member-ordering.js` với 3 cờ boolean mặc định `true`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/class-member-ordering.js
@@ -0,0 +1,148 @@
+const RELATION_DECORATORS = new Set(['OneToOne', 'OneToMany', 'ManyToOne', 'ManyToMany']);
+const METHOD_GROUPS = {
+    1: 'public sync',
+    2: 'public async',
+    3: 'private sync',
+    4: 'private async',
+};
+
+function getDecoratorName(decorator) {
+    const expr = decorator.expression;
+    if (expr?.type === 'CallExpression' && expr.callee?.type === 'Identifier') return expr.callee.name;
+    if (expr?.type === 'Identifier') return expr.name;
+    return '';
+}
+
+function getMemberBlock(member, sourceCode) {
+    const comments = sourceCode.getCommentsBefore(member);
+    const firstDecorator = member.decorators?.[0];
+    let start = member.range[0];
+    if (firstDecorator && firstDecorator.range[0] < start) start = firstDecorator.range[0];
+    if (comments?.length > 0 && comments[0].range[0] < start) start = comments[0].range[0];
+    const loc = sourceCode.getLocFromIndex(start);
+    const lineStart = sourceCode.getIndexFromLoc({ line: loc.line, column: 0 });
+    return { start: lineStart, end: member.range[1], text: sourceCode.text.slice(lineStart, member.range[1]) };
+}
+
+function getDiCategory(param) {
+    const names = (param.decorators || []).map(getDecoratorName).filter(Boolean);
+    if (names.some((n) => n === 'InjectRepository')) return 3;
+    if (names.some((n) => n.startsWith('Inject'))) return 2;
+    return 1;
+}
+
+function getParamStart(param, sourceCode) {
+    const comments = sourceCode.getCommentsBefore(param);
+    const firstDecorator = param.decorators?.[0];
+    let start = param.range[0];
+    if (firstDecorator && firstDecorator.range[0] < start) start = firstDecorator.range[0];
+    if (comments?.length > 0 && comments[0].range[0] < start) start = comments[0].range[0];
+    return start;
+}
+
+function hasNullableTrue(decorator) {
+    return (decorator.expression?.arguments || []).some(
+        (arg) =>
+            arg.type === 'ObjectExpression' &&
+            arg.properties.some((p) => p.type === 'Property' && (p.key?.name === 'nullable' || p.key?.value === 'nullable') && p.value?.type === 'Literal' && p.value.value === true),
+    );
+}
+
+function getEntityPropCategory(prop) {
+    const decorators = prop.decorators || [];
+    if (decorators.some((d) => RELATION_DECORATORS.has(getDecoratorName(d)))) return 3;
+    if (decorators.some(hasNullableTrue)) return 2;
+    return 1;
+}
+
+function getMethodCategory(node) {
+    const isPrivate = node.accessibility === 'private' || node.accessibility === 'protected';
+    const isAsync = Boolean(node.value?.async);
+    if (!isPrivate && !isAsync) return 1;
+    if (!isPrivate && isAsync) return 2;
+    if (isPrivate && !isAsync) return 3;
+    return 4;
+}
+
+export const classMemberOrderingRule = {
+    meta: {
+        type: 'layout',
+        docs: { description: 'Order NestJS constructor DI params, Entity columns, and Service methods' },
+        fixable: 'code',
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    constructorDiOrdering: { type: 'boolean' },
+                    entityColumnOrdering: { type: 'boolean' },
+                    serviceMethodOrdering: { type: 'boolean' },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            invalidConstructorDiOrder: 'Constructor param "{{paramName}}" violates DI order: service -> @Inject -> @InjectRepository.',
+            invalidEntityColumnOrder: 'Entity property "{{name}}" violates order: non-null -> nullable -> relation.',
+            invalidMethodOrder: 'Method "{{methodName}}" ({{currGroup}}) must appear before {{prevGroup}}.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        const opts = context.options?.[0] ?? {};
+        const isService = filename.endsWith('.service.ts');
+        const isController = filename.endsWith('.controller.ts');
+        const isEntity = filename.endsWith('.entity.ts');
+        const checkDi = opts.constructorDiOrdering !== false && (isService || isController) && !filename.endsWith('base.service.ts') && !filename.endsWith('base.controller.ts');
+        const checkEntity = opts.entityColumnOrdering !== false && isEntity;
+        const checkService = opts.serviceMethodOrdering !== false && isService;
+        if (!checkDi && !checkEntity && !checkService) return {};
+        const sourceCode = context.sourceCode;
+
+        return {
+            'MethodDefinition[kind="constructor"]'(node) {
+                if (!checkDi) return;
+                const params = node.value?.params || [];
+                if (params.length < 2) return;
+                const items = params.map((p, idx) => {
+                    const start = getParamStart(p, sourceCode);
+                    const text = sourceCode.text.slice(start, p.range[1]).trim();
+                    const paramName = p.parameter?.name || p.name || `param${idx}`;
+                    return { node: p, idx, cat: getDiCategory(p), len: text.length, text, paramName };
+                });
+                const violation = items.find((curr, i) => i > 0 && (curr.cat < items[i - 1].cat || (curr.cat === items[i - 1].cat && curr.len < items[i - 1].len)));
+                if (!violation) return;
+                context.report({
+                    node: violation.node,
+                    messageId: 'invalidConstructorDiOrder',
+                    data: { paramName: violation.paramName },
+                    fix(fixer) {
+                        const sorted = [...items].sort((a, b) => a.cat - b.cat || a.len - b.len || a.idx - b.idx);
+                        const openParen = sourceCode.getTokenBefore(params[0], (t) => t.value === '(');
+                        const closeParen = sourceCode.getTokenAfter(params[params.length - 1], (t) => t.value === ')');
+                        const isMultiline = sourceCode.text.slice(openParen.range[1], closeParen.range[0]).includes('\n') || sorted.length > 2;
+                        const replacement = isMultiline ? `\n        ${sorted.map((s) => s.text).join(',\n        ')}\n    ` : sorted.map((s) => s.text).join(', ');
+                        return fixer.replaceTextRange([openParen.range[1], closeParen.range[0]], replacement);
+                    },
+                });
+            },
+            ClassBody(node) {
+                if (checkEntity) {
+                    const props = node.body.filter((m) => m.type === 'PropertyDefinition' && !m.static);
+                    if (props.length >= 2) {
+                        const violation = props.find((p, i) => i > 0 && getEntityPropCategory(p) < getEntityPropCategory(props[i - 1]));
+                        if (violation) {
+                            context.report({
+                                node: violation,
+                                messageId: 'invalidEntityColumnOrder',
+                                data: { name: violation.key?.name || 'property' },
+                                fix(fixer) {
+                                    const firstBlock = getMemberBlock(props[0], sourceCode);
+                                    const lastBlock = getMemberBlock(props[props.length - 1], sourceCode);
+                                    const sorted = props.map((p, idx) => ({ cat: getEntityPropCategory(p), idx, text: getMemberBlock(p, sourceCode).text })).sort((a, b) => a.cat - b.cat || a.idx - b.idx);
+                                    return fixer.replaceTextRange([firstBlock.start, lastBlock.end], sorted.map((s) => s.text).join('\n\n'));
+                                },
+                            });
+                        }
+                    }
+                }
+                if (checkService) {
+                    const methods = node.body.filter((m) => m.type === 'MethodDefinition' && m.kind !== 'constructor');
+                    if (methods.length >= 2) {
+                        const idx = methods.findIndex((m, i) => i > 0 && getMethodCategory(m) < getMethodCategory(methods[i - 1]));
+                        if (idx !== -1) {
+                            const violation = methods[idx];
+                            context.report({
+                                node: violation,
+                                messageId: 'invalidMethodOrder',
+                                data: { methodName: violation.key?.name || 'method', currGroup: METHOD_GROUPS[getMethodCategory(violation)], prevGroup: METHOD_GROUPS[getMethodCategory(methods[idx - 1])] },
+                                fix(fixer) {
+                                    const firstBlock = getMemberBlock(methods[0], sourceCode);
+                                    const lastBlock = getMemberBlock(methods[methods.length - 1], sourceCode);
+                                    const sorted = methods.map((m, i) => ({ cat: getMethodCategory(m), idx: i, text: getMemberBlock(m, sourceCode).text })).sort((a, b) => a.cat - b.cat || a.idx - b.idx);
+                                    return fixer.replaceTextRange([firstBlock.start, lastBlock.end], sorted.map((s) => s.text).join('\n\n'));
+                                },
+                            });
+                        }
+                    }
+                }
+            },
+        };
+    },
+};
+export default classMemberOrderingRule;
```

### 10. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Context**: `manifest.json` đang khai báo 30 rule; cần thu gọn về 22 rule đã chốt.
- **Target Symbols / AST Seams**: `rules`.
- **Invariants**: Đúng 22 rule, 100% `defaultSeverity: "error"`, mọi `file` trỏ đúng tệp ESM tồn tại.
- **Depends On**: `assets/devenv/linter/rules/global/async-safety.js`, `assets/devenv/linter/rules/global/directory-conventions.js`, `assets/devenv/linter/rules/nextjs/type-conventions.js`, `assets/devenv/linter/rules/nestjs/controller-response.js`, `assets/devenv/linter/rules/nestjs/controller-structure.js`, `assets/devenv/linter/rules/nestjs/class-member-ordering.js`.

> **Action**: Thay 14 entry cũ bằng 6 entry gộp (còn 22 rules).

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -4,33 +4,25 @@
   "groups": ["global", "nextjs", "nestjs", "design-system", "i18n"],
   "rules": [
     { "id": "global/architectural-boundaries", "ruleName": "architectural-boundaries", "group": "global", "file": "global/architectural-boundaries.js", "exportName": "architecturalBoundariesRule", "version": "1.1.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce inward architectural layer and alias import boundaries" },
-    { "id": "global/async-safety", "ruleName": "async-safety", "group": "global", "file": "global/async-safety.js", "exportName": "asyncSafetyRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require awaiting or returning *Async calls" },
+    { "id": "global/async-safety", "ruleName": "async-safety", "group": "global", "file": "global/async-safety.js", "exportName": "asyncSafetyRule", "version": "2.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require awaiting *Async calls and disallow direct return await" },
     { "id": "global/interface-member-ordering", "ruleName": "interface-member-ordering", "group": "global", "file": "global/interface-member-ordering.js", "exportName": "interfaceMemberOrderingRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce required-before-optional interface member ordering with autofix" },
     { "id": "global/no-trivial-assertions", "ruleName": "no-trivial-assertions", "group": "global", "file": "global/no-trivial-assertions.js", "exportName": "noTrivialAssertionsRule", "version": "1.0.0", "files": ["**/*.{test,spec}.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow trivial test assertions like toBeDefined/toBeTruthy" },
-    { "id": "global/no-direct-return-await", "ruleName": "no-direct-return-await", "group": "global", "file": "global/no-direct-return-await.js", "exportName": "noDirectReturnAwaitRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Assign awaited result before returning" },
     { "id": "global/max-params-interface", "ruleName": "max-params-interface", "group": "global", "file": "global/max-params-interface.js", "exportName": "maxParamsInterfaceRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow functions or methods exceeding maxParams (default 3)" },
-    { "id": "global/constants-structure", "ruleName": "constants-structure", "group": "global", "file": "global/constants-structure.js", "exportName": "constantsStructureRule", "version": "1.0.0", "files": ["**/constants/**/*.ts"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce categorized subfolders inside module constants/ directories" },
-    { "id": "global/require-barrel-index", "ruleName": "require-barrel-index", "group": "global", "file": "global/require-barrel-index.js", "exportName": "requireBarrelIndexRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require index.ts barrel files in definition directories" },
+    { "id": "global/directory-conventions", "ruleName": "directory-conventions", "group": "global", "file": "global/directory-conventions.js", "exportName": "directoryConventionsRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce module constants/ structure and barrel index.ts files" },
     { "id": "nextjs/page-file-isolation", "ruleName": "page-file-isolation", "group": "nextjs", "file": "nextjs/page-file-isolation.js", "exportName": "pageFileIsolationRule", "version": "1.0.0", "files": ["**/page.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Restrict extra named exports in Next.js page files" },
     { "id": "nextjs/react-hooks-order", "ruleName": "react-hooks-order", "group": "nextjs", "file": "nextjs/react-hooks-order.js", "exportName": "reactHooksOrderRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce React hook ordering (state -> ref -> memo -> effect)" },
-    { "id": "nextjs/props-must-be-type-alias", "ruleName": "props-must-be-type-alias", "group": "nextjs", "file": "nextjs/props-must-be-type-alias.js", "exportName": "propsMustBeTypeAliasRule", "version": "1.0.0", "files": ["**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require *Props declarations to use type aliases" },
+    { "id": "nextjs/type-conventions", "ruleName": "type-conventions", "group": "nextjs", "file": "nextjs/type-conventions.js", "exportName": "typeConventionsRule", "version": "1.0.0", "files": ["**/*.tsx", "**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce Next.js TypeScript conventions for *Props, types/, and .tsx files" },
     { "id": "nextjs/no-raw-fetch-in-ui", "ruleName": "no-raw-fetch-in-ui", "group": "nextjs", "file": "nextjs/no-raw-fetch-in-ui.js", "exportName": "noRawFetchInUiRule", "version": "1.0.0", "files": ["**/*.tsx"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw fetch/axios inside UI .tsx components" },
-    { "id": "nextjs/no-nested-inline-object-type", "ruleName": "no-nested-inline-object-type", "group": "nextjs", "file": "nextjs/no-nested-inline-object-type.js", "exportName": "noNestedInlineObjectTypeRule", "version": "1.0.0", "files": ["**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow anonymous inline object types in types/" },
-    { "id": "nextjs/no-domain-types-in-tsx", "ruleName": "no-domain-types-in-tsx", "group": "nextjs", "file": "nextjs/no-domain-types-in-tsx.js", "exportName": "noDomainTypesInTsxRule", "version": "1.0.0", "files": ["**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow non-Props domain types inside .tsx files" },
     { "id": "nextjs/no-server-import-in-client", "ruleName": "no-server-import-in-client", "group": "nextjs", "file": "nextjs/no-server-import-in-client.js", "exportName": "noServerImportInClientRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow server-only imports in use client files" },
     { "id": "nestjs/no-db-in-controller", "ruleName": "no-db-in-controller", "group": "nestjs", "file": "nestjs/no-db-in-controller.js", "exportName": "noDbInControllerRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow ORM/database imports in NestJS controllers" },
     { "id": "nestjs/no-http-in-service", "ruleName": "no-http-in-service", "group": "nestjs", "file": "nestjs/no-http-in-service.js", "exportName": "noHttpInServiceRule", "version": "1.0.0", "files": ["**/*.service.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow HTTP/Swagger decorators in NestJS services" },
     { "id": "nestjs/no-types-in-service", "ruleName": "no-types-in-service", "group": "nestjs", "file": "nestjs/no-types-in-service.js", "exportName": "noTypesInServiceRule", "version": "1.1.0", "files": ["**/*.{service,controller,helper,processor,strategy}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow top-level types/interfaces in NestJS services/controllers/helpers" },
     { "id": "nestjs/no-db-coupling-in-dto", "ruleName": "no-db-coupling-in-dto", "group": "nestjs", "file": "nestjs/no-db-coupling-in-dto.js", "exportName": "noDbCouplingInDtoRule", "version": "1.0.0", "files": ["**/*.dto.ts", "**/dtos/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow entity/ORM imports in NestJS DTOs" },
     { "id": "nestjs/no-hardcoded-exception-string", "ruleName": "no-hardcoded-exception-string", "group": "nestjs", "file": "nestjs/no-hardcoded-exception-string.js", "exportName": "noHardcodedExceptionStringRule", "version": "1.1.0", "files": ["**/*.{service,controller}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow hardcoded strings or inline error objects in *Exception constructors" },
     { "id": "nestjs/no-entity-in-shared", "ruleName": "no-entity-in-shared", "group": "nestjs", "file": "nestjs/no-entity-in-shared.js", "exportName": "noEntityInSharedRule", "version": "1.0.0", "files": ["**/shared/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow feature module or repository imports in shared/" },
-    { "id": "nestjs/constructor-di-ordering", "ruleName": "constructor-di-ordering", "group": "nestjs", "file": "nestjs/constructor-di-ordering.js", "exportName": "constructorDiOrderingRule", "version": "1.0.0", "files": ["**/*.{service,controller}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order constructor DI params: services -> @Inject -> @InjectRepository" },
-    { "id": "nestjs/entity-column-ordering", "ruleName": "entity-column-ordering", "group": "nestjs", "file": "nestjs/entity-column-ordering.js", "exportName": "entityColumnOrderingRule", "version": "1.0.0", "files": ["**/*.entity.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order Entity columns: non-null -> nullable -> relation" },
-    { "id": "nestjs/service-method-ordering", "ruleName": "service-method-ordering", "group": "nestjs", "file": "nestjs/service-method-ordering.js", "exportName": "serviceMethodOrderingRule", "version": "1.0.0", "files": ["**/*.service.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order Service methods: public sync -> public async -> private sync -> private async" },
-    { "id": "nestjs/controller-dto-response", "ruleName": "controller-dto-response", "group": "nestjs", "file": "nestjs/controller-dto-response.js", "exportName": "controllerDtoResponseRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow returning raw object literals directly from controllers" },
-    { "id": "nestjs/controller-endpoint-ordering", "ruleName": "controller-endpoint-ordering", "group": "nestjs", "file": "nestjs/controller-endpoint-ordering.js", "exportName": "controllerEndpointOrderingRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order controller endpoints: GET -> POST -> PUT -> PATCH -> DELETE" },
-    { "id": "nestjs/controller-rest-api-decorator", "ruleName": "controller-rest-api-decorator", "group": "nestjs", "file": "nestjs/controller-rest-api-decorator.js", "exportName": "controllerRestApiDecoratorRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require custom REST decorators with configured metadata keys" },
-    { "id": "nestjs/controller-standard-response", "ruleName": "controller-standard-response", "group": "nestjs", "file": "nestjs/controller-standard-response.js", "exportName": "controllerStandardResponseRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow manual response envelope wrapping in controllers" },
+    { "id": "nestjs/class-member-ordering", "ruleName": "class-member-ordering", "group": "nestjs", "file": "nestjs/class-member-ordering.js", "exportName": "classMemberOrderingRule", "version": "1.0.0", "files": ["**/*.{service,controller,entity}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order NestJS constructor DI params, Entity columns, and Service methods" },
+    { "id": "nestjs/controller-response", "ruleName": "controller-response", "group": "nestjs", "file": "nestjs/controller-response.js", "exportName": "controllerResponseRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow raw object literals and manual response envelopes in controllers" },
+    { "id": "nestjs/controller-structure", "ruleName": "controller-structure", "group": "nestjs", "file": "nestjs/controller-structure.js", "exportName": "controllerStructureRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order controller endpoints and require custom REST decorators" },
     { "id": "design-system/strict-design-tokens", "ruleName": "strict-design-tokens", "group": "design-system", "file": "design-system/strict-design-tokens.js", "exportName": "strictDesignTokensRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw hex color literals" },
     { "id": "i18n/strict-i18n", "ruleName": "strict-i18n", "group": "i18n", "file": "i18n/strict-i18n.js", "exportName": "strictI18nRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow hardcoded user-facing JSX text" }
   ]
```

### 11. `[MODIFY]` `assets/devenv/linter/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Context**: Entrypoint plugin đang export 30 rule.
- **Target Symbols / AST Seams**: `customRulesPlugin.rules`.
- **Invariants**: Đồng bộ 1-1 với 22 rule trong `manifest.json`.
- **Depends On**: `assets/devenv/linter/rules/global/async-safety.js`, `assets/devenv/linter/rules/global/directory-conventions.js`, `assets/devenv/linter/rules/nextjs/type-conventions.js`, `assets/devenv/linter/rules/nestjs/controller-response.js`, `assets/devenv/linter/rules/nestjs/controller-structure.js`, `assets/devenv/linter/rules/nestjs/class-member-ordering.js`.

> **Action**: Xóa import/export 13 rule cũ, thêm 5 rule gộp mới.

```diff
--- a/assets/devenv/linter/index.js
+++ b/assets/devenv/linter/index.js
@@ -1,30 +1,22 @@
 import { architecturalBoundariesRule } from './rules/global/architectural-boundaries.js';
 import { asyncSafetyRule } from './rules/global/async-safety.js';
-import { constantsStructureRule } from './rules/global/constants-structure.js';
+import { directoryConventionsRule } from './rules/global/directory-conventions.js';
 import { interfaceMemberOrderingRule } from './rules/global/interface-member-ordering.js';
 import { maxParamsInterfaceRule } from './rules/global/max-params-interface.js';
-import { noDirectReturnAwaitRule } from './rules/global/no-direct-return-await.js';
 import { noTrivialAssertionsRule } from './rules/global/no-trivial-assertions.js';
-import { requireBarrelIndexRule } from './rules/global/require-barrel-index.js';
-import { constructorDiOrderingRule } from './rules/nestjs/constructor-di-ordering.js';
-import { controllerDtoResponseRule } from './rules/nestjs/controller-dto-response.js';
-import { controllerEndpointOrderingRule } from './rules/nestjs/controller-endpoint-ordering.js';
-import { controllerRestApiDecoratorRule } from './rules/nestjs/controller-rest-api-decorator.js';
-import { controllerStandardResponseRule } from './rules/nestjs/controller-standard-response.js';
-import { entityColumnOrderingRule } from './rules/nestjs/entity-column-ordering.js';
+import { classMemberOrderingRule } from './rules/nestjs/class-member-ordering.js';
+import { controllerResponseRule } from './rules/nestjs/controller-response.js';
+import { controllerStructureRule } from './rules/nestjs/controller-structure.js';
 import { noDbCouplingInDtoRule } from './rules/nestjs/no-db-coupling-in-dto.js';
 import { noDbInControllerRule } from './rules/nestjs/no-db-in-controller.js';
 import { noEntityInSharedRule } from './rules/nestjs/no-entity-in-shared.js';
 import { noHardcodedExceptionStringRule } from './rules/nestjs/no-hardcoded-exception-string.js';
 import { noHttpInServiceRule } from './rules/nestjs/no-http-in-service.js';
 import { noTypesInServiceRule } from './rules/nestjs/no-types-in-service.js';
-import { serviceMethodOrderingRule } from './rules/nestjs/service-method-ordering.js';
-import { noDomainTypesInTsxRule } from './rules/nextjs/no-domain-types-in-tsx.js';
-import { noNestedInlineObjectTypeRule } from './rules/nextjs/no-nested-inline-object-type.js';
 import { noRawFetchInUiRule } from './rules/nextjs/no-raw-fetch-in-ui.js';
 import { noServerImportInClientRule } from './rules/nextjs/no-server-import-in-client.js';
 import { pageFileIsolationRule } from './rules/nextjs/page-file-isolation.js';
-import { propsMustBeTypeAliasRule } from './rules/nextjs/props-must-be-type-alias.js';
 import { reactHooksOrderRule } from './rules/nextjs/react-hooks-order.js';
+import { typeConventionsRule } from './rules/nextjs/type-conventions.js';
 import { strictDesignTokensRule } from './rules/design-system/strict-design-tokens.js';
 import { strictI18nRule } from './rules/i18n/strict-i18n.js';
 import { presets } from './presets/index.js';
@@ -34,32 +26,24 @@
     rules: {
         'architectural-boundaries': architecturalBoundariesRule,
         'async-safety': asyncSafetyRule,
-        'constants-structure': constantsStructureRule,
+        'directory-conventions': directoryConventionsRule,
         'interface-member-ordering': interfaceMemberOrderingRule,
         'max-params-interface': maxParamsInterfaceRule,
-        'no-direct-return-await': noDirectReturnAwaitRule,
         'no-trivial-assertions': noTrivialAssertionsRule,
-        'require-barrel-index': requireBarrelIndexRule,
-        'constructor-di-ordering': constructorDiOrderingRule,
-        'controller-dto-response': controllerDtoResponseRule,
-        'controller-endpoint-ordering': controllerEndpointOrderingRule,
-        'controller-rest-api-decorator': controllerRestApiDecoratorRule,
-        'controller-standard-response': controllerStandardResponseRule,
-        'entity-column-ordering': entityColumnOrderingRule,
+        'class-member-ordering': classMemberOrderingRule,
+        'controller-response': controllerResponseRule,
+        'controller-structure': controllerStructureRule,
         'no-db-coupling-in-dto': noDbCouplingInDtoRule,
         'no-db-in-controller': noDbInControllerRule,
         'no-entity-in-shared': noEntityInSharedRule,
         'no-hardcoded-exception-string': noHardcodedExceptionStringRule,
         'no-http-in-service': noHttpInServiceRule,
         'no-types-in-service': noTypesInServiceRule,
-        'service-method-ordering': serviceMethodOrderingRule,
-        'no-domain-types-in-tsx': noDomainTypesInTsxRule,
-        'no-nested-inline-object-type': noNestedInlineObjectTypeRule,
         'no-raw-fetch-in-ui': noRawFetchInUiRule,
         'no-server-import-in-client': noServerImportInClientRule,
         'page-file-isolation': pageFileIsolationRule,
-        'props-must-be-type-alias': propsMustBeTypeAliasRule,
         'react-hooks-order': reactHooksOrderRule,
+        'type-conventions': typeConventionsRule,
         'strict-design-tokens': strictDesignTokensRule,
         'strict-i18n': strictI18nRule,
     },
```

### 12. `[MODIFY]` `assets/devenv/linter/presets/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 3
- **Context**: Presets đang trỏ tới các rule ID cũ.
- **Target Symbols / AST Seams**: `presets`.
- **Invariants**: Mọi rule trong presets đều `'error'` và khớp 100% với `manifest.json`.
- **Depends On**: `assets/devenv/linter/manifest.json`.

> **Action**: Cập nhật preset `global`, `nextjs`, `nestjs` sang các ID gộp mới.

```diff
--- a/assets/devenv/linter/presets/index.js
+++ b/assets/devenv/linter/presets/index.js
@@ -4,19 +4,15 @@
         'custom/async-safety': 'error',
         'custom/interface-member-ordering': 'error',
         'custom/no-trivial-assertions': 'error',
-        'custom/no-direct-return-await': 'error',
         'custom/max-params-interface': 'error',
-        'custom/constants-structure': 'error',
-        'custom/require-barrel-index': 'error',
+        'custom/directory-conventions': 'error',
     },
     nextjs: {
         'custom/page-file-isolation': 'error',
         'custom/react-hooks-order': 'error',
-        'custom/props-must-be-type-alias': 'error',
+        'custom/type-conventions': 'error',
         'custom/no-raw-fetch-in-ui': 'error',
-        'custom/no-nested-inline-object-type': 'error',
-        'custom/no-domain-types-in-tsx': 'error',
         'custom/no-server-import-in-client': 'error',
     },
     nestjs: {
@@ -25,13 +21,9 @@
         'custom/no-db-coupling-in-dto': 'error',
         'custom/no-hardcoded-exception-string': 'error',
         'custom/no-entity-in-shared': 'error',
-        'custom/constructor-di-ordering': 'error',
-        'custom/entity-column-ordering': 'error',
-        'custom/service-method-ordering': 'error',
-        'custom/controller-dto-response': 'error',
-        'custom/controller-endpoint-ordering': 'error',
-        'custom/controller-rest-api-decorator': 'error',
-        'custom/controller-standard-response': 'error',
+        'custom/class-member-ordering': 'error',
+        'custom/controller-response': 'error',
+        'custom/controller-structure': 'error',
     },
     'typescript-core': {
         'custom/async-safety': 'error',
```

### 13. `[DELETE]` `assets/devenv/linter/rules/global/no-direct-return-await.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Context**: Rule đã gộp vào `global/async-safety.js`.
- **Target Symbols / AST Seams**: `noDirectReturnAwaitRule`.
- **Invariants**: Không còn import nào trỏ tới tệp này.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Xóa file rule cũ sau khi cập nhật registry và tests.

```diff
--- a/assets/devenv/linter/rules/global/no-direct-return-await.js
+++ /dev/null
@@ -1 +0,0 @@
-// merged into global/async-safety.js
```

### 14. `[DELETE]` `assets/devenv/linter/rules/global/constants-structure.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Context**: Rule đã gộp vào `global/directory-conventions.js`.
- **Target Symbols / AST Seams**: `constantsStructureRule`.
- **Invariants**: Không còn import nào trỏ tới tệp này.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Xóa file rule cũ sau khi cập nhật registry và tests.

```diff
--- a/assets/devenv/linter/rules/global/constants-structure.js
+++ /dev/null
@@ -1 +0,0 @@
-// merged into global/directory-conventions.js
```

### 15. `[DELETE]` `assets/devenv/linter/rules/global/require-barrel-index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Context**: Rule đã gộp vào `global/directory-conventions.js`.
- **Target Symbols / AST Seams**: `requireBarrelIndexRule`.
- **Invariants**: Không còn import nào trỏ tới tệp này.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Xóa file rule cũ sau khi cập nhật registry và tests.

```diff
--- a/assets/devenv/linter/rules/global/require-barrel-index.js
+++ /dev/null
@@ -1 +0,0 @@
-// merged into global/directory-conventions.js
```

### 16. `[DELETE]` `assets/devenv/linter/rules/nextjs/props-must-be-type-alias.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Context**: Rule đã gộp vào `nextjs/type-conventions.js`.
- **Target Symbols / AST Seams**: `propsMustBeTypeAliasRule`.
- **Invariants**: Không còn import nào trỏ tới tệp này.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Xóa file rule cũ sau khi cập nhật registry và tests.

```diff
--- a/assets/devenv/linter/rules/nextjs/props-must-be-type-alias.js
+++ /dev/null
@@ -1 +0,0 @@
-// merged into nextjs/type-conventions.js
```

### 17. `[DELETE]` `assets/devenv/linter/rules/nextjs/no-nested-inline-object-type.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Context**: Rule đã gộp vào `nextjs/type-conventions.js`.
- **Target Symbols / AST Seams**: `noNestedInlineObjectTypeRule`.
- **Invariants**: Không còn import nào trỏ tới tệp này.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Xóa file rule cũ sau khi cập nhật registry và tests.

```diff
--- a/assets/devenv/linter/rules/nextjs/no-nested-inline-object-type.js
+++ /dev/null
@@ -1 +0,0 @@
-// merged into nextjs/type-conventions.js
```

### 18. `[DELETE]` `assets/devenv/linter/rules/nextjs/no-domain-types-in-tsx.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Context**: Rule đã gộp vào `nextjs/type-conventions.js`.
- **Target Symbols / AST Seams**: `noDomainTypesInTsxRule`.
- **Invariants**: Không còn import nào trỏ tới tệp này.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Xóa file rule cũ sau khi cập nhật registry và tests.

```diff
--- a/assets/devenv/linter/rules/nextjs/no-domain-types-in-tsx.js
+++ /dev/null
@@ -1 +0,0 @@
-// merged into nextjs/type-conventions.js
```

### 19. `[DELETE]` `assets/devenv/linter/rules/nestjs/controller-dto-response.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Context**: Rule đã gộp vào `nestjs/controller-response.js`.
- **Target Symbols / AST Seams**: `controllerDtoResponseRule`.
- **Invariants**: Không còn import nào trỏ tới tệp này.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Xóa file rule cũ sau khi cập nhật registry và tests.

```diff
--- a/assets/devenv/linter/rules/nestjs/controller-dto-response.js
+++ /dev/null
@@ -1 +0,0 @@
-// merged into nestjs/controller-response.js
```

### 20. `[DELETE]` `assets/devenv/linter/rules/nestjs/controller-standard-response.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Context**: Rule đã gộp vào `nestjs/controller-response.js`.
- **Target Symbols / AST Seams**: `controllerStandardResponseRule`.
- **Invariants**: Không còn import nào trỏ tới tệp này.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Xóa file rule cũ sau khi cập nhật registry và tests.

```diff
--- a/assets/devenv/linter/rules/nestjs/controller-standard-response.js
+++ /dev/null
@@ -1 +0,0 @@
-// merged into nestjs/controller-response.js
```

### 21. `[DELETE]` `assets/devenv/linter/rules/nestjs/controller-endpoint-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Context**: Rule đã gộp vào `nestjs/controller-structure.js`.
- **Target Symbols / AST Seams**: `controllerEndpointOrderingRule`.
- **Invariants**: Không còn import nào trỏ tới tệp này.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Xóa file rule cũ sau khi cập nhật registry và tests.

```diff
--- a/assets/devenv/linter/rules/nestjs/controller-endpoint-ordering.js
+++ /dev/null
@@ -1 +0,0 @@
-// merged into nestjs/controller-structure.js
```

### 22. `[DELETE]` `assets/devenv/linter/rules/nestjs/controller-rest-api-decorator.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Context**: Rule đã gộp vào `nestjs/controller-structure.js`.
- **Target Symbols / AST Seams**: `controllerRestApiDecoratorRule`.
- **Invariants**: Không còn import nào trỏ tới tệp này.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Xóa file rule cũ sau khi cập nhật registry và tests.

```diff
--- a/assets/devenv/linter/rules/nestjs/controller-rest-api-decorator.js
+++ /dev/null
@@ -1 +0,0 @@
-// merged into nestjs/controller-structure.js
```

### 23. `[DELETE]` `assets/devenv/linter/rules/nestjs/constructor-di-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Context**: Rule đã gộp vào `nestjs/class-member-ordering.js`.
- **Target Symbols / AST Seams**: `constructorDiOrderingRule`.
- **Invariants**: Không còn import nào trỏ tới tệp này.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Xóa file rule cũ sau khi cập nhật registry và tests.

```diff
--- a/assets/devenv/linter/rules/nestjs/constructor-di-ordering.js
+++ /dev/null
@@ -1 +0,0 @@
-// merged into nestjs/class-member-ordering.js
```

### 24. `[DELETE]` `assets/devenv/linter/rules/nestjs/entity-column-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Context**: Rule đã gộp vào `nestjs/class-member-ordering.js`.
- **Target Symbols / AST Seams**: `entityColumnOrderingRule`.
- **Invariants**: Không còn import nào trỏ tới tệp này.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Xóa file rule cũ sau khi cập nhật registry và tests.

```diff
--- a/assets/devenv/linter/rules/nestjs/entity-column-ordering.js
+++ /dev/null
@@ -1 +0,0 @@
-// merged into nestjs/class-member-ordering.js
```

### 25. `[DELETE]` `assets/devenv/linter/rules/nestjs/service-method-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: 4
- **Context**: Rule đã gộp vào `nestjs/class-member-ordering.js`.
- **Target Symbols / AST Seams**: `serviceMethodOrderingRule`.
- **Invariants**: Không còn import nào trỏ tới tệp này.
- **Depends On**: `assets/devenv/linter/index.js`.

> **Action**: Xóa file rule cũ sau khi cập nhật registry và tests.

```diff
--- a/assets/devenv/linter/rules/nestjs/service-method-ordering.js
+++ /dev/null
@@ -1 +0,0 @@
-// merged into nestjs/class-member-ordering.js
```
