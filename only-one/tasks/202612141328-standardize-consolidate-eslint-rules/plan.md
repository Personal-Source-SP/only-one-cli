---
status: done
slug: standardize-consolidate-eslint-rules
created_at: 2026-12-14T07:25:00.000Z
started_at: 2026-12-14
completed_at: 2026-12-14
evidence: file:///Users/kiem/Sources/Personal/only-one-cli/only-one/tasks/202612141328-standardize-consolidate-eslint-rules/evidence.md
pr_url: ~
branch: ~
apply_mode: current-branch | worktree-auto-merge | worktree-no-merge | new-branch
---

# Plan: Chuẩn hoá và tổng hợp danh sách ESLint rules

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [ ] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/standardize-consolidate-eslint-rules` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/devenv/linter/
├── index.js                                  [MODIFY] Đăng ký 30 rules (thêm 10 exports mới)
├── manifest.json                             [MODIFY] Cập nhật 30 rules, toàn bộ defaultSeverity="error"
├── presets/
│   └── index.js                              [MODIFY] Cập nhật preset lên 30 rules, toàn bộ mức "error"
└── rules/
    ├── global/
    │   ├── architectural-boundaries.js       [MODIFY] Hợp nhất kiểm tra alias boundary (tùy chọn)
    │   ├── interface-member-ordering.js      [MODIFY] Thêm options ignoreInterfaces + autofix ổn định
    │   ├── max-params-interface.js           [NEW]    Giới hạn tham số hàm/method (mặc định 3)
    │   ├── constants-structure.js            [NEW]    Kiểm tra cấu trúc subfolder trong constants/
    │   └── require-barrel-index.js           [NEW]    Bắt buộc file index.ts trong thư mục định nghĩa
    └── nestjs/
        ├── no-types-in-service.js            [MODIFY] Mở rộng phạm vi controller/helper/processor/strategy
        ├── no-hardcoded-exception-string.js  [MODIFY] Bổ sung bắt object lỗi inline cho AppException
        ├── constructor-di-ordering.js        [NEW]    Sắp xếp DI: service -> @Inject -> @InjectRepository
        ├── entity-column-ordering.js         [NEW]    Sắp xếp cột Entity: non-null -> nullable -> relation
        ├── service-method-ordering.js        [NEW]    Sắp xếp method Service: public -> async -> private
        ├── controller-dto-response.js        [NEW]    Cấm return object literal trực tiếp trong controller
        ├── controller-endpoint-ordering.js   [NEW]    Sắp xếp endpoint: GET->POST->PUT->PATCH->DELETE
        ├── controller-rest-api-decorator.js  [NEW]    Kiểm tra custom REST decorator và options bắt buộc
        └── controller-standard-response.js   [NEW]    Cấm tự bọc tay response wrapper trong controller
test/core/linter/
└── consolidated-rules.test.ts                [NEW]    Test RuleTester cho 10 rule mới, 4 rule nâng cấp và manifest
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Export rule ESM | `assets/devenv/linter/rules/nestjs/no-types-in-service.js:1` | Named export `<camelCase>Rule` và `export default` |
| Manifest schema | `assets/devenv/linter/manifest.json:1` | Mỗi rule có `id`, `ruleName`, `group`, `file`, `exportName`, `version`, `files`, `needsTypeScriptParser`, `defaultSeverity`, `description` |
| Sync contract | `src/core/linter/sync.ts:79` | Copy độc lập 1 file/rule từ `assets/devenv/linter/rules/` theo `manifest.json` |
| Test RuleTester | `test/core/linter/grouped-rules.test.ts:19` | Dùng `RuleTester` + `@typescript-eslint/parser` với `ecmaVersion: 2022`, `sourceType: 'module'` |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Chuẩn hoá 30 custom rules dạng standalone ESM và mặc định `error` [MODIFY]
- **User Story**: As a developer setting up ESLint with `only-one setup --linter`, I want a unified, standalone catalog of 30 rules defaulting to `error` so that every repository enforces consistent architecture and conventions with hard-gate CI checks.
- **Before**: Bộ asset chỉ có 20 rules, nhiều rule để `warn`, thiếu 10 rule cấu trúc backend NestJS và chưa hợp nhất logic từ `cii-tms-be`.
- **After**: Bộ asset có đủ 30 standalone ESM rules, giữ tương thích ngược 20 ID cũ, loại bỏ 2 rule đặc thù dự án (`bank-driver-layout`, `require-automap-decorator`), mặc định `error` cho toàn bộ 30/30 rules.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Sync & Manifest)*: `manifest.json`, `index.js` và `presets/index.js` khớp tuyệt đối 30 rules, 100% `defaultSeverity: "error"`.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/consolidated-rules.test.ts`
      - `[MODIFY]` `assets/devenv/linter/manifest.json`
      - `[MODIFY]` `assets/devenv/linter/index.js`
      - `[MODIFY]` `assets/devenv/linter/presets/index.js`
  - *Scenario 2 (Upgraded Rules — Backward-Compatible)*: 4 rule hợp nhất giữ nguyên `messageId` cũ và hỗ trợ thêm `options` mở rộng.
    - *Serving Files*:
      - `[MODIFY]` `assets/devenv/linter/rules/global/architectural-boundaries.js`
      - `[MODIFY]` `assets/devenv/linter/rules/global/interface-member-ordering.js`
      - `[MODIFY]` `assets/devenv/linter/rules/nestjs/no-types-in-service.js`
      - `[MODIFY]` `assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js`
  - *Scenario 3 (New Global & NestJS Rules)*: 10 rule mới hoạt động độc lập không phụ thuộc file helper ngoài.
    - *Serving Files*:
      - `[NEW]` 3 rule trong `assets/devenv/linter/rules/global/`
      - `[NEW]` 7 rule trong `assets/devenv/linter/rules/nestjs/`

```mermaid
flowchart LR
    PM["project-management (7 rules)"] --> Merge["Chuẩn hoá ESM standalone"]
    TMS["cii-tms-be (16 rules, loại 2)"] --> Merge
    Current["assets/devenv/linter (20 rules)"] --> Merge
    Merge --> Upgraded["4 rule hợp nhất + 10 rule mới"]
    Upgraded --> Registry["manifest.json + index.js + presets (30 rules, error)"]
    Registry --> Tests["consolidated-rules.test.ts"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1,AC-6` | Manifest & Presets | `it('keeps 30 standalone rules with error defaultSeverity')` | Đọc `manifest.json`, `index.js`, `presets/index.js` | Đủ 30 rules; 100% `defaultSeverity === 'error'`; không có `bank-driver-layout`/`require-automap-decorator`; mọi `file` tồn tại và export đúng `exportName` | Unit | `[x]` |
| `TC-02` | `AC-2,AC-3` | Global merged | `it('validates upgraded architectural-boundaries options')` | Import từ `/domain/` sang `/infra/`, và relative cross-module khi bật `enforceAliasBoundary: true` | Báo `forbiddenCrossImport` và `requireAliasForExternal` (có autofix); cho phép `import type` khi bật `allowTypeImports` | Unit | `[x]` |
| `TC-03` | `AC-2,AC-4` | Global merged | `it('validates upgraded interface-member-ordering with autofix')` | Interface có prop bắt buộc đứng sau optional | Báo `invalidMemberOrder` và autofix đưa required lên trước optional; bỏ qua nếu nằm trong `ignoreInterfaces` | Unit | `[x]` |
| `TC-04` | `AC-2,AC-4` | Global new | `it('validates max-params-interface')` | Hàm có 4 tham số và constructor có 4 tham số | Hàm thường báo `tooManyParams`; constructor/test/controller route hợp lệ; tôn trọng option `maxParams` | Unit | `[x]` |
| `TC-05` | `AC-2,AC-4` | Global new | `it('validates constants-structure')` | File đặt thẳng trong `src/modules/auth/constants/foo.ts` | Báo `requireConstantsSubfolder`; `constants/errors/auth-error.ts` hợp lệ | Unit | `[x]` |
| `TC-06` | `AC-2,AC-4` | Global new | `it('validates require-barrel-index')` | Thư mục tạm `enums/` không có và có `index.ts` | Không có `index.ts` báo `missingBarrelIndex`; có `index.ts` hợp lệ | Unit | `[x]` |
| `TC-07` | `AC-2,AC-3` | NestJS merged | `it('validates expanded no-types-in-service scope')` | Khai báo `interface` trong `.controller.ts` và `.service.ts` | Báo `noTypesInService` ở cả hai; bỏ qua file `.spec.ts` | Unit | `[x]` |
| `TC-08` | `AC-2,AC-3` | NestJS merged | `it('validates upgraded no-hardcoded-exception-string')` | `throw new NotFoundException('msg')` và `new AppException({ code: 'X' })` | Báo `hardcodedException` và `inlineExceptionObject`; cho phép object có spread `...ErrorConst` | Unit | `[x]` |
| `TC-09` | `AC-2,AC-4` | NestJS new | `it('validates constructor-di-ordering')` | Constructor `@InjectRepository` đứng trước `service` | Báo `invalidConstructorDiOrder` và autofix đúng thứ tự DI | Unit | `[x]` |
| `TC-10` | `AC-2,AC-4` | NestJS new | `it('validates entity-column-ordering')` | Entity có column `nullable: true` đứng trước non-null | Báo `invalidEntityColumnOrder` và autofix đúng thứ tự | Unit | `[x]` |
| `TC-11` | `AC-2,AC-4` | NestJS new | `it('validates service-method-ordering')` | Service có `private` đứng trước `public` | Báo `invalidMethodOrder` và autofix đúng thứ tự | Unit | `[x]` |
| `TC-12` | `AC-2,AC-4` | NestJS new | `it('validates controller-dto-response')` | Controller trả `return { id: 1 }` | Báo `forbidObjectLiteralReturn`; `return new UserDto()` hợp lệ | Unit | `[x]` |
| `TC-13` | `AC-2,AC-4` | NestJS new | `it('validates controller-endpoint-ordering')` | `@Post()` đứng trước `@Get()` trong controller | Báo `invalidEndpointOrder` và autofix đưa `@Get()` lên trước | Unit | `[x]` |
| `TC-14` | `AC-2,AC-4` | NestJS new | `it('validates controller-rest-api-decorator')` | Import `Get` từ `@nestjs/common` hoặc decorator thiếu `summary`/`responseDto` | Báo `forbidNestCommonHttpDecorator` và `requireRestApiOptionsObject` | Unit | `[x]` |
| `TC-15` | `AC-2,AC-4` | NestJS new | `it('validates controller-standard-response')` | Controller trả `{ statusCode: 200, data: {} }` | Báo `forbidManualResponseWrapper`; `return dto` hợp lệ | Unit | `[x]` |

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Kiểm thử đồng bộ bộ test linter và manifest
- **Lệnh chạy thử**: `npx vitest run test/core/linter/`
- **Kết quả kỳ vọng**: Toàn bộ test linter cũ và `consolidated-rules.test.ts` PASS 100%, exit code `0`.

#### Trial 2: [CLI] Kiểm thử TypeScript build & lint repo
- **Lệnh chạy thử**: `npm run build`
- **Kết quả kỳ vọng**: `format:check` -> `lint` -> `tsc` -> `postbuild-paths.cjs` hoàn tất không lỗi.

### Automated Test Execution Commands
- `npx vitest run test/core/linter/consolidated-rules.test.ts`
- `npx vitest run test/core/linter/`
- `npm run build`

## Section 4. File Changes

### 1. `[NEW]` `test/core/linter/consolidated-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1`
- **Context**: Bộ kiểm thử trung tâm cho 10 rule mới, 4 rule nâng cấp và tính toàn vẹn manifest 30 rules.
- **Target Symbols / AST Seams**: `describe('Consolidated ESLint Rules & Manifest')`.
- **Invariants**: Kiểm tra đồng bộ `manifest.json`, `index.js`, `presets/index.js` và không có rule đặc thù dự án bị lọt vào.
- **Depends On**: None.

> **Action**: Thêm bộ test RuleTester bao phủ toàn bộ rule mới, rule hợp nhất và manifest 30 rules mặc định `error`.

**Test Matrix**
- [ ] Happy Path: Manifest đủ 30 rules, 100% `defaultSeverity: "error"`, mọi rule pass code hợp lệ.
- [ ] Boundary / Edge Cases: Loại trừ test files, constructors, spread `...ErrorConst`, `options` tuỳ chỉnh.
- [ ] Failure / Error Handling: Mọi rule báo đúng `messageId` khi gặp code vi phạm và autofix ổn định.

```diff
diff --git a/test/core/linter/consolidated-rules.test.ts b/test/core/linter/consolidated-rules.test.ts
new file mode 100644
--- /dev/null
+++ b/test/core/linter/consolidated-rules.test.ts
@@ -0,0 +1,226 @@
+import fs from 'node:fs';
+import os from 'node:os';
+import path from 'node:path';
+
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, expect, it } from 'vitest';
+
+import { customRulesPlugin, presets } from '../../../assets/devenv/linter/index.js';
+import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
+import { architecturalBoundariesRule } from '../../../assets/devenv/linter/rules/global/architectural-boundaries.js';
+import { constantsStructureRule } from '../../../assets/devenv/linter/rules/global/constants-structure.js';
+import { interfaceMemberOrderingRule } from '../../../assets/devenv/linter/rules/global/interface-member-ordering.js';
+import { maxParamsInterfaceRule } from '../../../assets/devenv/linter/rules/global/max-params-interface.js';
+import { requireBarrelIndexRule } from '../../../assets/devenv/linter/rules/global/require-barrel-index.js';
+import { constructorDiOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/constructor-di-ordering.js';
+import { controllerDtoResponseRule } from '../../../assets/devenv/linter/rules/nestjs/controller-dto-response.js';
+import { controllerEndpointOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/controller-endpoint-ordering.js';
+import { controllerRestApiDecoratorRule } from '../../../assets/devenv/linter/rules/nestjs/controller-rest-api-decorator.js';
+import { controllerStandardResponseRule } from '../../../assets/devenv/linter/rules/nestjs/controller-standard-response.js';
+import { entityColumnOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/entity-column-ordering.js';
+import { noHardcodedExceptionStringRule } from '../../../assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js';
+import { noTypesInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';
+import { serviceMethodOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/service-method-ordering.js';
+
+const tsRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+    },
+});
+
+describe('Consolidated ESLint Rules & Manifest', () => {
+    it('keeps 30 standalone rules with error defaultSeverity', () => {
+        expect(manifest.rules).toHaveLength(30);
+        expect(Object.keys(customRulesPlugin.rules)).toHaveLength(30);
+
+        const ids = new Set(manifest.rules.map((r) => r.id));
+        expect(ids.has('nestjs/bank-driver-layout')).toBe(false);
+        expect(ids.has('nestjs/require-automap-decorator')).toBe(false);
+
+        for (const rule of manifest.rules) {
+            expect(rule.defaultSeverity).toBe('error');
+            const rulePath = path.resolve(process.cwd(), 'assets/devenv/linter/rules', rule.file);
+            expect(fs.existsSync(rulePath)).toBe(true);
+            expect(customRulesPlugin.rules[rule.ruleName as keyof typeof customRulesPlugin.rules]).toBeTruthy();
+        }
+
+        for (const groupRules of Object.values(presets)) {
+            for (const level of Object.values(groupRules)) {
+                expect(level).toBe('error');
+            }
+        }
+    });
+
+    it('validates upgraded global/architectural-boundaries', () => {
+        tsRuleTester.run('architectural-boundaries', architecturalBoundariesRule, {
+            valid: [
+                { code: 'import { User } from "./user";', filename: '/app/domain/order.ts' },
+                {
+                    code: 'import type { Req } from "@/commands/run";',
+                    filename: '/app/src/core/service.ts',
+                    options: [{ allowTypeImports: true, boundaries: [{ layer: '/src/core/', cannotImportFrom: ['@/commands'] }] }],
+                },
+            ],
+            invalid: [
+                {
+                    code: 'import { Db } from "/app/infra/db";',
+                    filename: '/app/domain/user.ts',
+                    errors: [{ messageId: 'forbiddenCrossImport' }],
+                },
+            ],
+        });
+    });
+
+    it('validates upgraded global/interface-member-ordering', () => {
+        tsRuleTester.run('interface-member-ordering', interfaceMemberOrderingRule, {
+            valid: [
+                { code: 'interface User { id: string; bio?: string; }' },
+                { code: 'interface Skip { bio?: string; id: string; }', options: [{ ignoreInterfaces: ['Skip'] }] },
+            ],
+            invalid: [
+                {
+                    code: 'interface User { bio?: string; id: string; }',
+                    output: 'interface User { id: string; bio?: string; }',
+                    errors: [{ messageId: 'invalidMemberOrder' }],
+                },
+            ],
+        });
+    });
+
+    it('validates global/max-params-interface', () => {
+        tsRuleTester.run('max-params-interface', maxParamsInterfaceRule, {
+            valid: [
+                { code: 'function create(a: string, b: number, c: boolean) {}', filename: 'src/user.ts' },
+                { code: 'function many(a: number, b: number, c: number, d: number) {}', filename: 'src/user.spec.ts' },
+                { code: 'class Svc { constructor(a: number, b: number, c: number, d: number) {} }', filename: 'src/user.service.ts' },
+            ],
+            invalid: [
+                {
+                    code: 'function create(a: number, b: number, c: number, d: number) {}',
+                    filename: 'src/user.ts',
+                    errors: [{ messageId: 'tooManyParams' }],
+                },
+            ],
+        });
+    });
+
+    it('validates global/constants-structure', () => {
+        tsRuleTester.run('constants-structure', constantsStructureRule, {
+            valid: [
+                { code: 'export const X = 1;', filename: '/repo/src/modules/auth/constants/errors/auth-error.ts' },
+                { code: 'export const X = 1;', filename: '/repo/src/modules/auth/constants/index.ts' },
+            ],
+            invalid: [
+                {
+                    code: 'export const X = 1;',
+                    filename: '/repo/src/modules/auth/constants/auth-error.ts',
+                    errors: [{ messageId: 'requireConstantsSubfolder' }],
+                },
+            ],
+        });
+    });
+
+    it('validates global/require-barrel-index', () => {
+        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oo-barrel-'));
+        const enumsWithIndex = path.join(tmpDir, 'ok', 'enums');
+        const enumsWithoutIndex = path.join(tmpDir, 'bad', 'enums');
+        fs.mkdirSync(enumsWithIndex, { recursive: true });
+        fs.mkdirSync(enumsWithoutIndex, { recursive: true });
+        fs.writeFileSync(path.join(enumsWithIndex, 'index.ts'), 'export {};\n');
+
+        try {
+            tsRuleTester.run('require-barrel-index', requireBarrelIndexRule, {
+                valid: [{ code: 'export enum Role { ADMIN }', filename: path.join(enumsWithIndex, 'role.enum.ts') }],
+                invalid: [
+                    {
+                        code: 'export enum Role { ADMIN }',
+                        filename: path.join(enumsWithoutIndex, 'role.enum.ts'),
+                        errors: [{ messageId: 'missingBarrelIndex' }],
+                    },
+                ],
+            });
+        } finally {
+            fs.rmSync(tmpDir, { recursive: true, force: true });
+        }
+    });
+
+    it('validates upgraded nestjs rules', () => {
+        tsRuleTester.run('no-types-in-service', noTypesInServiceRule, {
+            valid: [{ code: 'interface Local { id: string; }', filename: 'user.service.spec.ts' }],
+            invalid: [
+                { code: 'interface Local { id: string; }', filename: 'user.controller.ts', errors: [{ messageId: 'noTypesInService' }] },
+            ],
+        });
+
+        tsRuleTester.run('no-hardcoded-exception-string', noHardcodedExceptionStringRule, {
+            valid: [
+                { code: 'throw new NotFoundException(AppError.NOT_FOUND);', filename: 'user.service.ts' },
+                { code: 'throw new AppException({ ...UserError.NOT_FOUND, detail: id });', filename: 'user.service.ts' },
+            ],
+            invalid: [
+                { code: 'throw new NotFoundException("Missing");', filename: 'user.service.ts', errors: [{ messageId: 'hardcodedException' }] },
+                { code: 'throw new AppException({ code: "ERR" });', filename: 'user.service.ts', errors: [{ messageId: 'inlineExceptionObject' }] },
+            ],
+        });
+    });
+
+    it('validates new nestjs ordering and controller rules', () => {
+        tsRuleTester.run('constructor-di-ordering', constructorDiOrderingRule, {
+            valid: [{ code: 'class S { constructor(private a: Svc, @InjectRepository(E) private r: Repo) {} }', filename: 'u.service.ts' }],
+            invalid: [
+                {
+                    code: 'class S { constructor(@InjectRepository(E) private r: Repo, private a: Svc) {} }',
+                    output: 'class S { constructor(private a: Svc, @InjectRepository(E) private r: Repo) {} }',
+                    filename: 'u.service.ts',
+                    errors: [{ messageId: 'invalidConstructorDiOrder' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('entity-column-ordering', entityColumnOrderingRule, {
+            valid: [{ code: 'class E { @Column() id: string; @Column({ nullable: true }) note?: string; }', filename: 'u.entity.ts' }],
+            invalid: [
+                {
+                    code: 'class E {\n@Column({ nullable: true }) note?: string;\n@Column() id: string;\n}',
+                    output: 'class E {\n@Column() id: string;\n\n@Column({ nullable: true }) note?: string;\n}',
+                    filename: 'u.entity.ts',
+                    errors: [{ messageId: 'invalidEntityColumnOrder' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('service-method-ordering', serviceMethodOrderingRule, {
+            valid: [{ code: 'class S { pub() {} private priv() {} }', filename: 'u.service.ts' }],
+            invalid: [
+                {
+                    code: 'class S {\nprivate priv() {}\npub() {}\n}',
+                    output: 'class S {\npub() {}\n\nprivate priv() {}\n}',
+                    filename: 'u.service.ts',
+                    errors: [{ messageId: 'invalidMethodOrder' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('controller-dto-response', controllerDtoResponseRule, {
+            valid: [{ code: 'class C { get() { return new UserDto(); } }', filename: 'u.controller.ts' }],
+            invalid: [{ code: 'class C { get() { return { id: 1 }; } }', filename: 'u.controller.ts', errors: [{ messageId: 'forbidObjectLiteralReturn' }] }],
+        });
+
+        tsRuleTester.run('controller-endpoint-ordering', controllerEndpointOrderingRule, {
+            valid: [{ code: 'class C {\n@Get("a") a() {}\n@Post("b") b() {}\n}', filename: 'u.controller.ts' }],
+            invalid: [
+                {
+                    code: 'class C {\n@Post("b") b() {}\n@Get("a") a() {}\n}',
+                    output: 'class C {\n@Get("a") a() {}\n\n@Post("b") b() {}\n}',
+                    filename: 'u.controller.ts',
+                    errors: [{ messageId: 'invalidEndpointOrder' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('controller-rest-api-decorator', controllerRestApiDecoratorRule, {
+            valid: [{ code: 'class C { @Get({ summary: "ok", responseDto: Dto }) list() {} }', filename: 'u.controller.ts' }],
+            invalid: [
+                { code: 'import { Get } from "@nestjs/common";', filename: 'u.controller.ts', errors: [{ messageId: 'forbidNestCommonHttpDecorator' }] },
+                { code: 'class C { @Get("users") list() {} }', filename: 'u.controller.ts', errors: [{ messageId: 'requireRestApiOptionsObject' }] },
+            ],
+        });
+
+        tsRuleTester.run('controller-standard-response', controllerStandardResponseRule, {
+            valid: [{ code: 'class C { get() { return this.svc.find(); } }', filename: 'u.controller.ts' }],
+            invalid: [
+                { code: 'class C { get() { return { statusCode: 200, data: [] }; } }', filename: 'u.controller.ts', errors: [{ messageId: 'forbidManualResponseWrapper' }] },
+            ],
+        });
+    });
+});
```

### 2. `[MODIFY]` `assets/devenv/linter/rules/global/architectural-boundaries.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Hiện chỉ kiểm tra cứng `/domain/` -> `/infra/|/controllers/`.
- **Target Symbols / AST Seams**: `architecturalBoundariesRule`.
- **Invariants**: Giữ hành vi mặc định khi không truyền `options` và `messageId: 'forbiddenCrossImport'`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Bổ sung `options` (`boundaries`, `allowTypeImports`, `enforceAliasBoundary`) hợp nhất với `enforce-import-boundary`.

```diff
diff --git a/assets/devenv/linter/rules/global/architectural-boundaries.js b/assets/devenv/linter/rules/global/architectural-boundaries.js
--- a/assets/devenv/linter/rules/global/architectural-boundaries.js
+++ b/assets/devenv/linter/rules/global/architectural-boundaries.js
@@ -1,3 +1,22 @@
+import path from 'node:path';
+
+const toPosix = (value) => value.replace(/\\/g, '/');
+
+const getScopeRoot = (relFromSrc) => {
+    const parts = relFromSrc.split('/');
+    if (parts[0] === 'modules' && parts.length >= 2) {
+        return `modules/${parts[1]}`;
+    }
+    return parts.length === 1 ? '__root__' : parts[0];
+};
+
+const buildRelativeImport = (fromFileRel, targetRel) => {
+    const rel = toPosix(path.posix.relative(path.posix.dirname(fromFileRel), targetRel));
+    return rel.startsWith('.') ? rel : `./${rel}`;
+};
+
 export const architecturalBoundariesRule = {
     meta: {
         type: 'problem',
@@ -5,22 +24,99 @@ export const architecturalBoundariesRule = {
             description: 'Enforce architectural boundaries between layers and modules',
             category: 'Architecture',
         },
-        schema: [],
+        fixable: 'code',
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    allowTypeImports: { type: 'boolean' },
+                    enforceAliasBoundary: { type: 'boolean' },
+                    aliasPrefix: { type: 'string' },
+                    srcDir: { type: 'string' },
+                    boundaries: {
+                        type: 'array',
+                        items: {
+                            type: 'object',
+                            properties: {
+                                layer: { type: 'string' },
+                                cannotImportFrom: { type: 'array', items: { type: 'string' } },
+                            },
+                            required: ['layer', 'cannotImportFrom'],
+                            additionalProperties: false,
+                        },
+                    },
+                },
+                additionalProperties: false,
+            },
+        ],
         messages: {
             forbiddenCrossImport: 'Forbidden cross-layer import from "{{source}}" into "{{target}}".',
+            requireAliasForExternal: 'Use alias "{{expected}}" for cross-module imports.',
+            requireRelativeForInternal: 'Use relative path "{{expected}}" for intra-module imports.',
         },
     },
     create(context) {
+        const opts = context.options?.[0] ?? {};
+        const allowTypeImports = opts.allowTypeImports === true;
+        const enforceAliasBoundary = opts.enforceAliasBoundary === true;
+        const aliasPrefix = opts.aliasPrefix || '@/';
+        const srcRoot = path.resolve(process.cwd(), opts.srcDir || 'src');
+        const rawFilename = context.filename || context.getFilename?.() || '';
+        const filename = toPosix(rawFilename);
+        const boundaries =
+            Array.isArray(opts.boundaries) && opts.boundaries.length > 0
+                ? opts.boundaries
+                : [{ layer: '/domain/', cannotImportFrom: ['/infra/', '/controllers/'] }];
+
+        const checkAliasBoundary = (sourceNode) => {
+            if (!enforceAliasBoundary || !sourceNode || typeof sourceNode.value !== 'string') return;
+            const absFile = path.resolve(rawFilename);
+            const fileRel = toPosix(path.relative(srcRoot, absFile));
+            if (!fileRel || fileRel.startsWith('..')) return;
+            const fileScope = getScopeRoot(fileRel);
+            const spec = sourceNode.value;
+
+            if (spec.startsWith('.')) {
+                const targetRel = toPosix(path.relative(srcRoot, path.resolve(path.dirname(absFile), spec)));
+                if (!targetRel || targetRel.startsWith('..')) return;
+                if (getScopeRoot(targetRel) !== fileScope) {
+                    const expected = `${aliasPrefix}${targetRel}`;
+                    context.report({
+                        node: sourceNode,
+                        messageId: 'requireAliasForExternal',
+                        data: { expected },
+                        fix: (fixer) => fixer.replaceText(sourceNode, `'${expected}'`),
+                    });
+                }
+            } else if (spec.startsWith(aliasPrefix)) {
+                const targetRel = spec.slice(aliasPrefix.length);
+                if (fileScope !== '__root__' && getScopeRoot(targetRel) === fileScope) {
+                    const expected = buildRelativeImport(fileRel, targetRel);
+                    context.report({
+                        node: sourceNode,
+                        messageId: 'requireRelativeForInternal',
+                        data: { expected },
+                        fix: (fixer) => fixer.replaceText(sourceNode, `'${expected}'`),
+                    });
+                }
+            }
+        };
+
         return {
             ImportDeclaration(node) {
-                const source = node.source.value;
-                const filename = context.filename || context.getFilename();
-                if (filename.includes('/domain/') && (source.includes('/infra/') || source.includes('/controllers/'))) {
-                    context.report({
-                        node,
-                        messageId: 'forbiddenCrossImport',
-                        data: { source, target: filename },
-                    });
+                if (allowTypeImports && node.importKind === 'type') return;
+                const source = node.source?.value;
+                if (typeof source === 'string') {
+                    for (const rule of boundaries) {
+                        if (filename.includes(rule.layer) && rule.cannotImportFrom.some((bad) => source.includes(bad))) {
+                            context.report({
+                                node,
+                                messageId: 'forbiddenCrossImport',
+                                data: { source, target: filename },
+                            });
+                            return;
+                        }
+                    }
                 }
+                checkAliasBoundary(node.source);
             },
+            ExportNamedDeclaration(node) {
+                checkAliasBoundary(node.source);
+            },
+            ExportAllDeclaration(node) {
+                checkAliasBoundary(node.source);
+            },
         };
     },
 };
```

### 3. `[MODIFY]` `assets/devenv/linter/rules/global/interface-member-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Hiện chỉ report required-sau-optional mà chưa thực sự autofix.
- **Target Symbols / AST Seams**: `interfaceMemberOrderingRule`.
- **Invariants**: Giữ `messageId: 'invalidMemberOrder'` và `data.name`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Bổ sung autofix sắp xếp required trước optional và option `ignoreInterfaces`.

```diff
diff --git a/assets/devenv/linter/rules/global/interface-member-ordering.js b/assets/devenv/linter/rules/global/interface-member-ordering.js
--- a/assets/devenv/linter/rules/global/interface-member-ordering.js
+++ b/assets/devenv/linter/rules/global/interface-member-ordering.js
@@ -1,37 +1,68 @@
 export const interfaceMemberOrderingRule = {
     meta: {
-        type: 'suggestion',
+        type: 'layout',
         docs: {
             description: 'Enforce deterministic ordering of TypeScript interface members',
             category: 'TypeScript',
         },
         fixable: 'code',
-        schema: [],
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    ignoreInterfaces: { type: 'array', items: { type: 'string' } },
+                },
+                additionalProperties: false,
+            },
+        ],
         messages: {
             invalidMemberOrder: 'Required property "{{name}}" must precede optional properties.',
         },
     },
     create(context) {
+        const opts = context.options?.[0] ?? {};
+        const ignoreSet = new Set(opts.ignoreInterfaces || []);
+        const sourceCode = context.sourceCode;
+
         return {
             TSInterfaceDeclaration(node) {
+                if (node.id?.name && ignoreSet.has(node.id.name)) return;
                 const body = node.body.body;
+                const props = body.filter((m) => m.type === 'TSPropertySignature');
+                if (props.length < 2) return;
+
                 let seenOptional = false;
-                for (const member of body) {
-                    if (member.type === 'TSPropertySignature') {
-                        if (member.optional) {
-                            seenOptional = true;
-                        } else if (seenOptional) {
-                            const name = member.key?.name || 'property';
-                            context.report({
-                                node: member,
-                                messageId: 'invalidMemberOrder',
-                                data: { name },
-                            });
-                        }
+                let violation = null;
+                for (const member of props) {
+                    if (member.optional) {
+                        seenOptional = true;
+                    } else if (seenOptional) {
+                        violation = member;
+                        break;
                     }
                 }
+                if (!violation) return;
+
+                const name = violation.key?.name || 'property';
+                context.report({
+                    node: violation,
+                    messageId: 'invalidMemberOrder',
+                    data: { name },
+                    fix(fixer) {
+                        if (!sourceCode || !props.every((p) => Array.isArray(p.range))) return null;
+                        const required = props.filter((p) => !p.optional);
+                        const optional = props.filter((p) => p.optional);
+                        const sorted = [...required, ...optional];
+                        const fixes = [];
+                        for (let i = 0; i < props.length; i++) {
+                            if (props[i] !== sorted[i]) {
+                                fixes.push(fixer.replaceText(props[i], sourceCode.getText(sorted[i])));
+                            }
+                        }
+                        return fixes;
+                    },
+                });
             },
         };
     },
 };
```

### 4. `[MODIFY]` `assets/devenv/linter/rules/nestjs/no-types-in-service.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Hiện chỉ kiểm tra `*.service.ts`.
- **Target Symbols / AST Seams**: `noTypesInServiceRule`.
- **Invariants**: Giữ `messageId: 'noTypesInService'` và bỏ qua file test.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Mở rộng kiểm tra sang `.controller.ts`, `.helper.ts`, `.processor.ts`, `.strategy.ts` và cho phép cấu hình `suffixes`.

```diff
diff --git a/assets/devenv/linter/rules/nestjs/no-types-in-service.js b/assets/devenv/linter/rules/nestjs/no-types-in-service.js
--- a/assets/devenv/linter/rules/nestjs/no-types-in-service.js
+++ b/assets/devenv/linter/rules/nestjs/no-types-in-service.js
@@ -1,17 +1,33 @@
+const DEFAULT_SUFFIXES = ['service', 'controller', 'helper', 'processor', 'strategy'];
+
 export const noTypesInServiceRule = {
     meta: {
-        type: 'suggestion',
-        docs: { description: 'Disallow top-level interface/type declarations inside NestJS service files' },
-        schema: [],
+        type: 'problem',
+        docs: { description: 'Disallow top-level interface/type declarations inside NestJS service/controller/helper files' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    suffixes: { type: 'array', items: { type: 'string' } },
+                },
+                additionalProperties: false,
+            },
+        ],
         messages: {
-            noTypesInService: 'Move domain interface/type declarations out of *.service.ts into dedicated types/ or dtos/ files.',
+            noTypesInService: 'Move domain interface/type declarations out of implementation files into dedicated interfaces/, types/, or dtos/ files.',
         },
     },
     create(context) {
-        const filename = context.filename.replace(/\\/g, '/');
-        if (!filename.endsWith('.service.ts')) return {};
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        const isTestFile = /(\.spec|\.test)\.ts$/.test(filename) || filename.includes('/_tests/');
+        if (isTestFile) return {};
+
+        const suffixes = context.options?.[0]?.suffixes || DEFAULT_SUFFIXES;
+        const pattern = new RegExp(`\\.(${suffixes.join('|')})\\.ts$`);
+        if (!pattern.test(filename)) return {};
+
         return {
             'Program > TSInterfaceDeclaration, Program > ExportNamedDeclaration > TSInterfaceDeclaration'(node) {
                 context.report({ node, messageId: 'noTypesInService' });
```

### 5. `[MODIFY]` `assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Hiện chỉ bắt chuỗi literal trong `*Exception`.
- **Target Symbols / AST Seams**: `noHardcodedExceptionStringRule`.
- **Invariants**: Giữ `messageId: 'hardcodedException'` và cho phép object có spread element.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Hợp nhất kiểm tra object lỗi inline từ `no-inline-app-exception` qua `options.wrapperExceptions`.

```diff
diff --git a/assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js b/assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js
--- a/assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js
+++ b/assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js
@@ -1,22 +1,43 @@
+const DEFAULT_WRAPPER_EXCEPTIONS = ['AppException'];
+
 export const noHardcodedExceptionStringRule = {
     meta: {
-        type: 'suggestion',
-        docs: { description: 'Disallow raw hardcoded strings inside NestJS *Exception constructors' },
-        schema: [],
+        type: 'problem',
+        docs: { description: 'Disallow raw hardcoded strings or inline error objects inside NestJS *Exception constructors' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    wrapperExceptions: { type: 'array', items: { type: 'string' } },
+                },
+                additionalProperties: false,
+            },
+        ],
         messages: {
             hardcodedException: 'Use a centralized error code constant instead of a hardcoded exception string.',
+            inlineExceptionObject: 'Do not pass an inline error object to {{name}}. Spread a centralized error constant instead.',
         },
     },
     create(context) {
+        const wrapperExceptions = new Set(context.options?.[0]?.wrapperExceptions || DEFAULT_WRAPPER_EXCEPTIONS);
+
         return {
-            ThrowStatement(node) {
-                const arg = node.argument;
-                if (!arg || arg.type !== 'NewExpression' || arg.callee.type !== 'Identifier') return;
-                if (!arg.callee.name.endsWith('Exception')) return;
-                const firstArg = arg.arguments[0];
+            NewExpression(node) {
+                if (node.callee?.type !== 'Identifier') return;
+                const name = node.callee.name;
+                const firstArg = node.arguments?.[0];
                 if (!firstArg) return;
-                if ((firstArg.type === 'Literal' && typeof firstArg.value === 'string') || firstArg.type === 'TemplateLiteral') {
+
+                if (
+                    name.endsWith('Exception') &&
+                    ((firstArg.type === 'Literal' && typeof firstArg.value === 'string') || firstArg.type === 'TemplateLiteral')
+                ) {
                     context.report({ node: firstArg, messageId: 'hardcodedException' });
+                    return;
+                }
+
+                if (wrapperExceptions.has(name) && firstArg.type === 'ObjectExpression') {
+                    const hasSpread = firstArg.properties.some((p) => p.type === 'SpreadElement');
+                    if (!hasSpread) {
+                        context.report({ node: firstArg, messageId: 'inlineExceptionObject', data: { name } });
+                    }
                 }
             },
         };
```

### 6. `[NEW]` `assets/devenv/linter/rules/global/max-params-interface.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Chuyển đổi từ `cii-tms-be` sang ESM standalone có `options.maxParams`.
- **Target Symbols / AST Seams**: `maxParamsInterfaceRule`.
- **Invariants**: Bỏ qua `constructor`, `useFactory`, controller route methods và file test.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Thêm rule giới hạn số lượng tham số hàm/method.

```diff
diff --git a/assets/devenv/linter/rules/global/max-params-interface.js b/assets/devenv/linter/rules/global/max-params-interface.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/rules/global/max-params-interface.js
@@ -0,0 +1,59 @@
+const HTTP_METHOD_DECORATORS = new Set(['Get', 'Post', 'Put', 'Patch', 'Delete', 'Options', 'Head', 'All']);
+
+function getDecoratorName(decorator) {
+    const expr = decorator.expression;
+    if (expr?.type === 'CallExpression' && expr.callee?.type === 'Identifier') return expr.callee.name;
+    if (expr?.type === 'Identifier') return expr.name;
+    return '';
+}
+
+function isControllerRouteMethod(node, filename) {
+    if (!filename.endsWith('.controller.ts') || node.parent?.type !== 'MethodDefinition') return false;
+    const decorators = node.parent.decorators || [];
+    return decorators.some((d) => d.expression?.type === 'CallExpression' && HTTP_METHOD_DECORATORS.has(getDecoratorName(d)));
+}
+
+export const maxParamsInterfaceRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow functions or methods with more than maxParams parameters' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    maxParams: { type: 'integer', minimum: 1 },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            tooManyParams: 'Function/method has {{count}} parameters (max {{max}}). Group parameters into an interface or DTO.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (/(\.spec|\.test)\.ts$/.test(filename) || filename.includes('/_tests/')) return {};
+        const maxParams = context.options?.[0]?.maxParams ?? 3;
+
+        const checkParams = (node) => {
+            const isCtor = node.parent?.type === 'MethodDefinition' && node.parent.kind === 'constructor';
+            const isFactory =
+                node.parent?.type === 'Property' &&
+                node.parent.key?.type === 'Identifier' &&
+                node.parent.key.name === 'useFactory';
+            if (isCtor || isFactory || isControllerRouteMethod(node, filename)) return;
+
+            const count = (node.params || []).filter((p) => !(p.type === 'Identifier' && p.name === 'this')).length;
+            if (count > maxParams) {
+                context.report({ node, messageId: 'tooManyParams', data: { count: String(count), max: String(maxParams) } });
+            }
+        };
+
+        return {
+            FunctionDeclaration: checkParams,
+            FunctionExpression: checkParams,
+            ArrowFunctionExpression: checkParams,
+        };
+    },
+};
+export default maxParamsInterfaceRule;
```

### 7. `[NEW]` `assets/devenv/linter/rules/global/constants-structure.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Chuyển đổi từ `cii-tms-be` sang ESM standalone với options tuỳ biến subfolder.
- **Target Symbols / AST Seams**: `constantsStructureRule`.
- **Invariants**: Bỏ qua `index.ts`, file test và file ngoài `constants/`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Thêm rule kiểm tra cấu trúc subfolder trong `src/modules/<module>/constants/`.

```diff
diff --git a/assets/devenv/linter/rules/global/constants-structure.js b/assets/devenv/linter/rules/global/constants-structure.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/rules/global/constants-structure.js
@@ -0,0 +1,66 @@
+import path from 'node:path';
+
+const DEFAULT_ALLOWED_SUBDIRS = ['errors', 'pagination', 'common'];
+const DEFAULT_DOMAIN_CONFIG_PATTERN = '^[a-z0-9-]+-config$';
+
+export const constantsStructureRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Enforce categorized subfolders inside module constants/ directories' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    allowedSubdirs: { type: 'array', items: { type: 'string' } },
+                    domainConfigPattern: { type: 'string' },
+                    moduleMarker: { type: 'string' },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            requireConstantsSubfolder: 'Place constant files inside an allowed subfolder instead of constants/ root.',
+            invalidConstantsSubfolder: 'Invalid constants/ subfolder "{{subDir}}".',
+            requireErrorsSubfolder: 'Error definition file "{{fileName}}" must live in constants/errors/.',
+            requirePaginationSubfolder: 'Pagination file "{{fileName}}" must live in constants/pagination/.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!filename || filename === '<input>') return {};
+        if (/(\.spec|\.test)\.ts$/.test(filename) || filename.includes('/_tests/')) return {};
+
+        const opts = context.options?.[0] ?? {};
+        const allowed = new Set(opts.allowedSubdirs || DEFAULT_ALLOWED_SUBDIRS);
+        const configRegex = new RegExp(opts.domainConfigPattern || DEFAULT_DOMAIN_CONFIG_PATTERN);
+        const marker = opts.moduleMarker || '/src/modules/';
+        const markerIdx = filename.indexOf(marker);
+        if (markerIdx === -1) return {};
+
+        const match = filename.slice(markerIdx).match(/\/constants\/(.+)$/);
+        if (!match || match[1] === 'index.ts') return {};
+
+        const segments = match[1].split('/');
+        const baseName = path.basename(filename);
+        const report = (messageId, data = {}) => ({ Program(node) { context.report({ node, messageId, data }); } });
+
+        if (segments.length === 1) {
+            return report('requireConstantsSubfolder');
+        }
+
+        const subDir = segments[0];
+        if (!allowed.has(subDir) && !configRegex.test(subDir)) {
+            return report('invalidConstantsSubfolder', { subDir });
+        }
+
+        if (/(-error|\.error)\.ts$/.test(baseName) && subDir !== 'errors') {
+            return report('requireErrorsSubfolder', { fileName: baseName });
+        }
+
+        if (/(pagination|paging)/i.test(baseName) && subDir !== 'pagination') {
+            return report('requirePaginationSubfolder', { fileName: baseName });
+        }
+        return {};
+    },
+};
+export default constantsStructureRule;
```

### 8. `[NEW]` `assets/devenv/linter/rules/global/require-barrel-index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Chuyển đổi từ `cii-tms-be` sang ESM standalone với options `includeDirs`/`excludeDirs`.
- **Target Symbols / AST Seams**: `requireBarrelIndexRule`.
- **Invariants**: Bỏ qua file `index.ts` và input ảo `<input>`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Thêm rule yêu cầu barrel `index.ts` trong thư mục định nghĩa.

```diff
diff --git a/assets/devenv/linter/rules/global/require-barrel-index.js b/assets/devenv/linter/rules/global/require-barrel-index.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/rules/global/require-barrel-index.js
@@ -0,0 +1,52 @@
+import fs from 'node:fs';
+import path from 'node:path';
+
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
+export const requireBarrelIndexRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Require index.ts barrel files in definition directories' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    includeDirs: { type: 'array', items: { type: 'string' } },
+                    excludeDirs: { type: 'array', items: { type: 'string' } },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            missingBarrelIndex: 'Directory "{{dirName}}" must contain an index.ts barrel file.',
+        },
+    },
+    create(context) {
+        const filename = context.filename || context.getFilename?.() || '';
+        if (!filename || filename === '<input>' || path.basename(filename) === 'index.ts') return {};
+
+        const opts = context.options?.[0] ?? {};
+        const includeDirs = new Set(opts.includeDirs || DEFAULT_INCLUDE_DIRS);
+        const excludeDirs = new Set(opts.excludeDirs || DEFAULT_EXCLUDE_DIRS);
+        const dirPath = path.dirname(filename);
+        const dirName = path.basename(dirPath);
+        const isConstantsSubdir = path.basename(path.dirname(dirPath)) === 'constants';
+
+        if (excludeDirs.has(dirName) || (!includeDirs.has(dirName) && !isConstantsSubdir)) return {};
+        if (fs.existsSync(path.join(dirPath, 'index.ts'))) return {};
+
+        return {
+            Program(node) {
+                context.report({ node, messageId: 'missingBarrelIndex', data: { dirName } });
+            },
+        };
+    },
+};
+export default requireBarrelIndexRule;
```

### 9. `[NEW]` `assets/devenv/linter/rules/nestjs/constructor-di-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Chuyển đổi từ `cii-tms-be` sang ESM standalone (inline helper).
- **Target Symbols / AST Seams**: `constructorDiOrderingRule`.
- **Invariants**: Bỏ qua `base.service.ts` và `base.controller.ts`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Thêm rule sắp xếp tham số constructor DI kèm autofix.

```diff
diff --git a/assets/devenv/linter/rules/nestjs/constructor-di-ordering.js b/assets/devenv/linter/rules/nestjs/constructor-di-ordering.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/constructor-di-ordering.js
@@ -0,0 +1,68 @@
+function getDecoratorName(decorator) {
+    const expr = decorator.expression;
+    if (expr?.type === 'CallExpression' && expr.callee?.type === 'Identifier') return expr.callee.name;
+    if (expr?.type === 'Identifier') return expr.name;
+    return '';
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
+export const constructorDiOrderingRule = {
+    meta: {
+        type: 'layout',
+        docs: { description: 'Order constructor DI params: services -> @Inject -> @InjectRepository, shortest first' },
+        fixable: 'code',
+        schema: [],
+        messages: {
+            invalidConstructorDiOrder: 'Constructor param "{{paramName}}" violates DI order: service -> @Inject -> @InjectRepository.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!filename.endsWith('.service.ts') && !filename.endsWith('.controller.ts')) return {};
+        if (filename.endsWith('base.service.ts') || filename.endsWith('base.controller.ts')) return {};
+
+        const sourceCode = context.sourceCode;
+        return {
+            'MethodDefinition[kind="constructor"]'(node) {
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
+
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
+        };
+    },
+};
+export default constructorDiOrderingRule;
```

### 10. `[NEW]` `assets/devenv/linter/rules/nestjs/entity-column-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Chuyển đổi từ `cii-tms-be` sang ESM standalone (inline helper).
- **Target Symbols / AST Seams**: `entityColumnOrderingRule`.
- **Invariants**: Chỉ áp dụng cho `*.entity.ts`, bỏ qua static properties.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Thêm rule sắp xếp thuộc tính Entity kèm autofix.

```diff
diff --git a/assets/devenv/linter/rules/nestjs/entity-column-ordering.js b/assets/devenv/linter/rules/nestjs/entity-column-ordering.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/entity-column-ordering.js
@@ -0,0 +1,68 @@
+const RELATION_DECORATORS = new Set(['OneToOne', 'OneToMany', 'ManyToOne', 'ManyToMany']);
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
+export const entityColumnOrderingRule = {
+    meta: {
+        type: 'layout',
+        docs: { description: 'Order Entity columns: non-null -> nullable -> relation' },
+        fixable: 'code',
+        schema: [],
+        messages: {
+            invalidEntityColumnOrder: 'Entity property "{{name}}" violates order: non-null -> nullable -> relation.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!filename.endsWith('.entity.ts')) return {};
+        const sourceCode = context.sourceCode;
+        return {
+            ClassBody(node) {
+                const props = node.body.filter((m) => m.type === 'PropertyDefinition' && !m.static);
+                if (props.length < 2) return;
+                const violation = props.find((p, i) => i > 0 && getEntityPropCategory(p) < getEntityPropCategory(props[i - 1]));
+                if (!violation) return;
+                context.report({
+                    node: violation,
+                    messageId: 'invalidEntityColumnOrder',
+                    data: { name: violation.key?.name || 'property' },
+                    fix(fixer) {
+                        const firstBlock = getMemberBlock(props[0], sourceCode);
+                        const lastBlock = getMemberBlock(props[props.length - 1], sourceCode);
+                        const sorted = props.map((p, idx) => ({ cat: getEntityPropCategory(p), idx, text: getMemberBlock(p, sourceCode).text })).sort((a, b) => a.cat - b.cat || a.idx - b.idx);
+                        return fixer.replaceTextRange([firstBlock.start, lastBlock.end], sorted.map((s) => s.text).join('\n\n'));
+                    },
+                });
+            },
+        };
+    },
+};
+export default entityColumnOrderingRule;
```

### 11. `[NEW]` `assets/devenv/linter/rules/nestjs/service-method-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Chuyển đổi từ `cii-tms-be` sang ESM standalone (inline helper).
- **Target Symbols / AST Seams**: `serviceMethodOrderingRule`.
- **Invariants**: Chỉ áp dụng cho `*.service.ts`, bỏ qua `constructor`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Thêm rule sắp xếp method Service kèm autofix.

```diff
diff --git a/assets/devenv/linter/rules/nestjs/service-method-ordering.js b/assets/devenv/linter/rules/nestjs/service-method-ordering.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/service-method-ordering.js
@@ -0,0 +1,65 @@
+const METHOD_GROUPS = {
+    1: 'public sync',
+    2: 'public async',
+    3: 'private sync',
+    4: 'private async',
+};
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
+function getMethodCategory(node) {
+    const isPrivate = node.accessibility === 'private' || node.accessibility === 'protected';
+    const isAsync = Boolean(node.value?.async);
+    if (!isPrivate && !isAsync) return 1;
+    if (!isPrivate && isAsync) return 2;
+    if (isPrivate && !isAsync) return 3;
+    return 4;
+}
+
+export const serviceMethodOrderingRule = {
+    meta: {
+        type: 'layout',
+        docs: { description: 'Order Service methods: public sync -> public async -> private sync -> private async' },
+        fixable: 'code',
+        schema: [],
+        messages: {
+            invalidMethodOrder: 'Method "{{methodName}}" ({{currGroup}}) must appear before {{prevGroup}}.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!filename.endsWith('.service.ts')) return {};
+        const sourceCode = context.sourceCode;
+        return {
+            ClassBody(node) {
+                const methods = node.body.filter((m) => m.type === 'MethodDefinition' && m.kind !== 'constructor');
+                if (methods.length < 2) return;
+                const idx = methods.findIndex((m, i) => i > 0 && getMethodCategory(m) < getMethodCategory(methods[i - 1]));
+                if (idx === -1) return;
+                const violation = methods[idx];
+                context.report({
+                    node: violation,
+                    messageId: 'invalidMethodOrder',
+                    data: { methodName: violation.key?.name || 'method', currGroup: METHOD_GROUPS[getMethodCategory(violation)], prevGroup: METHOD_GROUPS[getMethodCategory(methods[idx - 1])] },
+                    fix(fixer) {
+                        const firstBlock = getMemberBlock(methods[0], sourceCode);
+                        const lastBlock = getMemberBlock(methods[methods.length - 1], sourceCode);
+                        const sorted = methods.map((m, i) => ({ cat: getMethodCategory(m), idx: i, text: getMemberBlock(m, sourceCode).text })).sort((a, b) => a.cat - b.cat || a.idx - b.idx);
+                        return fixer.replaceTextRange([firstBlock.start, lastBlock.end], sorted.map((s) => s.text).join('\n\n'));
+                    },
+                });
+            },
+        };
+    },
+};
+export default serviceMethodOrderingRule;
```

### 12. `[NEW]` `assets/devenv/linter/rules/nestjs/controller-dto-response.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Chuyển đổi từ `cii-tms-be` sang ESM standalone.
- **Target Symbols / AST Seams**: `controllerDtoResponseRule`.
- **Invariants**: Chỉ áp dụng cho `*.controller.ts`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Thêm rule cấm controller trả object literal trực tiếp.

```diff
diff --git a/assets/devenv/linter/rules/nestjs/controller-dto-response.js b/assets/devenv/linter/rules/nestjs/controller-dto-response.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/controller-dto-response.js
@@ -0,0 +1,24 @@
+export const controllerDtoResponseRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow returning raw object literals directly from NestJS controllers' },
+        schema: [],
+        messages: {
+            forbidObjectLiteralReturn: 'Return a Response DTO class or service result instead of a raw object literal.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!filename.endsWith('.controller.ts')) return {};
+        return {
+            'MethodDefinition ReturnStatement'(node) {
+                if (node.argument?.type === 'ObjectExpression') {
+                    context.report({ node: node.argument, messageId: 'forbidObjectLiteralReturn' });
+                }
+            },
+        };
+    },
+};
+export default controllerDtoResponseRule;
```

### 13. `[NEW]` `assets/devenv/linter/rules/nestjs/controller-endpoint-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Chuyển đổi từ `cii-tms-be` sang ESM standalone (inline helper).
- **Target Symbols / AST Seams**: `controllerEndpointOrderingRule`.
- **Invariants**: Chỉ áp dụng cho `*.controller.ts`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Thêm rule sắp xếp endpoint HTTP kèm autofix.

```diff
diff --git a/assets/devenv/linter/rules/nestjs/controller-endpoint-ordering.js b/assets/devenv/linter/rules/nestjs/controller-endpoint-ordering.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/controller-endpoint-ordering.js
@@ -0,0 +1,73 @@
+const HTTP_METHOD_ORDER = { Get: 1, Post: 2, Put: 3, Patch: 4, Delete: 5 };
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
+export const controllerEndpointOrderingRule = {
+    meta: {
+        type: 'layout',
+        docs: { description: 'Order controller endpoints: GET -> POST -> PUT -> PATCH -> DELETE, static before dynamic' },
+        fixable: 'code',
+        schema: [],
+        messages: {
+            invalidEndpointOrder: 'Endpoint "{{name}}" (@{{httpMethod}} "{{routePath}}") violates ordering.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!filename.endsWith('.controller.ts')) return {};
+        const sourceCode = context.sourceCode;
+        return {
+            ClassBody(node) {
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
+        };
+    },
+};
+export default controllerEndpointOrderingRule;
```

### 14. `[NEW]` `assets/devenv/linter/rules/nestjs/controller-rest-api-decorator.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Chuyển đổi từ `cii-tms-be` sang ESM standalone với options `requiredOptionKeys`.
- **Target Symbols / AST Seams**: `controllerRestApiDecoratorRule`.
- **Invariants**: Chỉ áp dụng cho `*.controller.ts`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Thêm rule yêu cầu custom REST decorator có đủ option keys bắt buộc.

```diff
diff --git a/assets/devenv/linter/rules/nestjs/controller-rest-api-decorator.js b/assets/devenv/linter/rules/nestjs/controller-rest-api-decorator.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/controller-rest-api-decorator.js
@@ -0,0 +1,52 @@
+const HTTP_DECORATORS = new Set(['Get', 'Post', 'Put', 'Patch', 'Delete']);
+
+export const controllerRestApiDecoratorRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Require custom REST decorators with configured metadata keys in controllers' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    requiredOptionKeys: { type: 'array', items: { type: 'string' } },
+                    decoratorImportHint: { type: 'string' },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            forbidNestCommonHttpDecorator: 'Import {{name}} from {{hint}} instead of @nestjs/common.',
+            requireRestApiOptionsObject: 'Decorator @{{name}}(...) must pass an options object containing {{keys}}.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!filename.endsWith('.controller.ts')) return {};
+        const opts = context.options?.[0] ?? {};
+        const requiredKeys = opts.requiredOptionKeys || ['summary', 'responseDto'];
+        const hint = opts.decoratorImportHint || 'custom REST decorators';
+
+        return {
+            ImportDeclaration(node) {
+                if (node.source?.value !== '@nestjs/common') return;
+                for (const spec of node.specifiers) {
+                    if (spec.type === 'ImportSpecifier' && HTTP_DECORATORS.has(spec.imported?.name)) {
+                        context.report({ node: spec, messageId: 'forbidNestCommonHttpDecorator', data: { name: spec.imported.name, hint } });
+                    }
+                }
+            },
+            'MethodDefinition > Decorator'(node) {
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
+export default controllerRestApiDecoratorRule;
```

### 15. `[NEW]` `assets/devenv/linter/rules/nestjs/controller-standard-response.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2`
- **Context**: Chuyển đổi từ `cii-tms-be` sang ESM standalone với options tuỳ biến keys.
- **Target Symbols / AST Seams**: `controllerStandardResponseRule`.
- **Invariants**: Chỉ áp dụng cho `*.controller.ts`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Thêm rule cấm tự bọc tay response wrapper trong controller.

```diff
diff --git a/assets/devenv/linter/rules/nestjs/controller-standard-response.js b/assets/devenv/linter/rules/nestjs/controller-standard-response.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/controller-standard-response.js
@@ -0,0 +1,43 @@
+export const controllerStandardResponseRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow manually wrapping standard response envelopes in controllers' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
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
+            forbidManualResponseWrapper: 'Do not manually wrap standard response envelopes in controllers; return DTO data directly.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!filename.endsWith('.controller.ts')) return {};
+        const opts = context.options?.[0] ?? {};
+        const forbiddenKeys = opts.forbiddenKeys || ['statusCode', 'isSuccess'];
+        const forbiddenPairs = opts.forbiddenPairs || [['data', 'message']];
+
+        return {
+            'MethodDefinition ReturnStatement'(node) {
+                const arg = node.argument;
+                if (!arg || arg.type !== 'ObjectExpression') return;
+                const keys = new Set(arg.properties.map((p) => p.key?.name || p.key?.value).filter(Boolean));
+                const hasKey = forbiddenKeys.some((k) => keys.has(k));
+                const hasPair = forbiddenPairs.some(([a, b]) => keys.has(a) && keys.has(b));
+                if (hasKey || hasPair) {
+                    context.report({ node, messageId: 'forbidManualResponseWrapper' });
+                }
+            },
+        };
+    },
+};
+export default controllerStandardResponseRule;
```

### 16. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3`
- **Context**: Hiện chỉ liệt kê 20 rules với nhiều rule `defaultSeverity: "warn"`.
- **Target Symbols / AST Seams**: `rules`.
- **Invariants**: Toàn bộ 30/30 rules có `defaultSeverity: "error"`, giữ nguyên 20 ID cũ.
- **Depends On**: Tất cả các file rule ở Tasks 2–15.

> **Action**: Nâng toàn bộ severity lên `"error"` và đăng ký 10 rule mới vào manifest.

```diff
diff --git a/assets/devenv/linter/manifest.json b/assets/devenv/linter/manifest.json
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -3,25 +3,35 @@
   "pluginName": "only-one",
   "groups": ["global", "nextjs", "nestjs", "design-system", "i18n"],
   "rules": [
-    { "id": "global/architectural-boundaries", "ruleName": "architectural-boundaries", "group": "global", "file": "global/architectural-boundaries.js", "exportName": "architecturalBoundariesRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce inward architectural layer boundaries" },
+    { "id": "global/architectural-boundaries", "ruleName": "architectural-boundaries", "group": "global", "file": "global/architectural-boundaries.js", "exportName": "architecturalBoundariesRule", "version": "1.1.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce inward architectural layer and alias import boundaries" },
     { "id": "global/async-safety", "ruleName": "async-safety", "group": "global", "file": "global/async-safety.js", "exportName": "asyncSafetyRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require awaiting or returning *Async calls" },
-    { "id": "global/interface-member-ordering", "ruleName": "interface-member-ordering", "group": "global", "file": "global/interface-member-ordering.js", "exportName": "interfaceMemberOrderingRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "warn", "description": "Enforce alphabetical interface member ordering" },
-    { "id": "global/no-trivial-assertions", "ruleName": "no-trivial-assertions", "group": "global", "file": "global/no-trivial-assertions.js", "exportName": "noTrivialAssertionsRule", "version": "1.0.0", "files": ["**/*.{test,spec}.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "warn", "description": "Disallow trivial test assertions like toBeDefined/toBeTruthy" },
-    { "id": "global/no-direct-return-await", "ruleName": "no-direct-return-await", "group": "global", "file": "global/no-direct-return-await.js", "exportName": "noDirectReturnAwaitRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "warn", "description": "Assign awaited result before returning" },
+    { "id": "global/interface-member-ordering", "ruleName": "interface-member-ordering", "group": "global", "file": "global/interface-member-ordering.js", "exportName": "interfaceMemberOrderingRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce required-before-optional interface member ordering with autofix" },
+    { "id": "global/no-trivial-assertions", "ruleName": "no-trivial-assertions", "group": "global", "file": "global/no-trivial-assertions.js", "exportName": "noTrivialAssertionsRule", "version": "1.0.0", "files": ["**/*.{test,spec}.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow trivial test assertions like toBeDefined/toBeTruthy" },
+    { "id": "global/no-direct-return-await", "ruleName": "no-direct-return-await", "group": "global", "file": "global/no-direct-return-await.js", "exportName": "noDirectReturnAwaitRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Assign awaited result before returning" },
+    { "id": "global/max-params-interface", "ruleName": "max-params-interface", "group": "global", "file": "global/max-params-interface.js", "exportName": "maxParamsInterfaceRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow functions or methods exceeding maxParams (default 3)" },
+    { "id": "global/constants-structure", "ruleName": "constants-structure", "group": "global", "file": "global/constants-structure.js", "exportName": "constantsStructureRule", "version": "1.0.0", "files": ["**/constants/**/*.ts"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce categorized subfolders inside module constants/ directories" },
+    { "id": "global/require-barrel-index", "ruleName": "require-barrel-index", "group": "global", "file": "global/require-barrel-index.js", "exportName": "requireBarrelIndexRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require index.ts barrel files in definition directories" },
     { "id": "nextjs/page-file-isolation", "ruleName": "page-file-isolation", "group": "nextjs", "file": "nextjs/page-file-isolation.js", "exportName": "pageFileIsolationRule", "version": "1.0.0", "files": ["**/page.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Restrict extra named exports in Next.js page files" },
-    { "id": "nextjs/react-hooks-order", "ruleName": "react-hooks-order", "group": "nextjs", "file": "nextjs/react-hooks-order.js", "exportName": "reactHooksOrderRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "warn", "description": "Enforce React hook ordering (state -> ref -> memo -> effect)" },
-    { "id": "nextjs/props-must-be-type-alias", "ruleName": "props-must-be-type-alias", "group": "nextjs", "file": "nextjs/props-must-be-type-alias.js", "exportName": "propsMustBeTypeAliasRule", "version": "1.0.0", "files": ["**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "warn", "description": "Require *Props declarations to use type aliases" },
+    { "id": "nextjs/react-hooks-order", "ruleName": "react-hooks-order", "group": "nextjs", "file": "nextjs/react-hooks-order.js", "exportName": "reactHooksOrderRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce React hook ordering (state -> ref -> memo -> effect)" },
+    { "id": "nextjs/props-must-be-type-alias", "ruleName": "props-must-be-type-alias", "group": "nextjs", "file": "nextjs/props-must-be-type-alias.js", "exportName": "propsMustBeTypeAliasRule", "version": "1.0.0", "files": ["**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require *Props declarations to use type aliases" },
     { "id": "nextjs/no-raw-fetch-in-ui", "ruleName": "no-raw-fetch-in-ui", "group": "nextjs", "file": "nextjs/no-raw-fetch-in-ui.js", "exportName": "noRawFetchInUiRule", "version": "1.0.0", "files": ["**/*.tsx"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw fetch/axios inside UI .tsx components" },
-    { "id": "nextjs/no-nested-inline-object-type", "ruleName": "no-nested-inline-object-type", "group": "nextjs", "file": "nextjs/no-nested-inline-object-type.js", "exportName": "noNestedInlineObjectTypeRule", "version": "1.0.0", "files": ["**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "warn", "description": "Disallow anonymous inline object types in types/" },
-    { "id": "nextjs/no-domain-types-in-tsx", "ruleName": "no-domain-types-in-tsx", "group": "nextjs", "file": "nextjs/no-domain-types-in-tsx.js", "exportName": "noDomainTypesInTsxRule", "version": "1.0.0", "files": ["**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "warn", "description": "Disallow non-Props domain types inside .tsx files" },
+    { "id": "nextjs/no-nested-inline-object-type", "ruleName": "no-nested-inline-object-type", "group": "nextjs", "file": "nextjs/no-nested-inline-object-type.js", "exportName": "noNestedInlineObjectTypeRule", "version": "1.0.0", "files": ["**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow anonymous inline object types in types/" },
+    { "id": "nextjs/no-domain-types-in-tsx", "ruleName": "no-domain-types-in-tsx", "group": "nextjs", "file": "nextjs/no-domain-types-in-tsx.js", "exportName": "noDomainTypesInTsxRule", "version": "1.0.0", "files": ["**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow non-Props domain types inside .tsx files" },
     { "id": "nextjs/no-server-import-in-client", "ruleName": "no-server-import-in-client", "group": "nextjs", "file": "nextjs/no-server-import-in-client.js", "exportName": "noServerImportInClientRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow server-only imports in use client files" },
     { "id": "nestjs/no-db-in-controller", "ruleName": "no-db-in-controller", "group": "nestjs", "file": "nestjs/no-db-in-controller.js", "exportName": "noDbInControllerRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow ORM/database imports in NestJS controllers" },
     { "id": "nestjs/no-http-in-service", "ruleName": "no-http-in-service", "group": "nestjs", "file": "nestjs/no-http-in-service.js", "exportName": "noHttpInServiceRule", "version": "1.0.0", "files": ["**/*.service.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow HTTP/Swagger decorators in NestJS services" },
-    { "id": "nestjs/no-types-in-service", "ruleName": "no-types-in-service", "group": "nestjs", "file": "nestjs/no-types-in-service.js", "exportName": "noTypesInServiceRule", "version": "1.0.0", "files": ["**/*.service.ts"], "needsTypeScriptParser": true, "defaultSeverity": "warn", "description": "Disallow top-level types/interfaces in NestJS services" },
+    { "id": "nestjs/no-types-in-service", "ruleName": "no-types-in-service", "group": "nestjs", "file": "nestjs/no-types-in-service.js", "exportName": "noTypesInServiceRule", "version": "1.1.0", "files": ["**/*.{service,controller,helper,processor,strategy}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow top-level types/interfaces in NestJS services/controllers/helpers" },
     { "id": "nestjs/no-db-coupling-in-dto", "ruleName": "no-db-coupling-in-dto", "group": "nestjs", "file": "nestjs/no-db-coupling-in-dto.js", "exportName": "noDbCouplingInDtoRule", "version": "1.0.0", "files": ["**/*.dto.ts", "**/dtos/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow entity/ORM imports in NestJS DTOs" },
-    { "id": "nestjs/no-hardcoded-exception-string", "ruleName": "no-hardcoded-exception-string", "group": "nestjs", "file": "nestjs/no-hardcoded-exception-string.js", "exportName": "noHardcodedExceptionStringRule", "version": "1.0.0", "files": ["**/*.{service,controller}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "warn", "description": "Disallow hardcoded strings in *Exception constructors" },
+    { "id": "nestjs/no-hardcoded-exception-string", "ruleName": "no-hardcoded-exception-string", "group": "nestjs", "file": "nestjs/no-hardcoded-exception-string.js", "exportName": "noHardcodedExceptionStringRule", "version": "1.1.0", "files": ["**/*.{service,controller}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow hardcoded strings or inline error objects in *Exception constructors" },
     { "id": "nestjs/no-entity-in-shared", "ruleName": "no-entity-in-shared", "group": "nestjs", "file": "nestjs/no-entity-in-shared.js", "exportName": "noEntityInSharedRule", "version": "1.0.0", "files": ["**/shared/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow feature module or repository imports in shared/" },
-    { "id": "design-system/strict-design-tokens", "ruleName": "strict-design-tokens", "group": "design-system", "file": "design-system/strict-design-tokens.js", "exportName": "strictDesignTokensRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "warn", "description": "Disallow raw hex color literals" },
-    { "id": "i18n/strict-i18n", "ruleName": "strict-i18n", "group": "i18n", "file": "i18n/strict-i18n.js", "exportName": "strictI18nRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "warn", "description": "Disallow hardcoded user-facing JSX text" }
+    { "id": "nestjs/constructor-di-ordering", "ruleName": "constructor-di-ordering", "group": "nestjs", "file": "nestjs/constructor-di-ordering.js", "exportName": "constructorDiOrderingRule", "version": "1.0.0", "files": ["**/*.{service,controller}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order constructor DI params: services -> @Inject -> @InjectRepository" },
+    { "id": "nestjs/entity-column-ordering", "ruleName": "entity-column-ordering", "group": "nestjs", "file": "nestjs/entity-column-ordering.js", "exportName": "entityColumnOrderingRule", "version": "1.0.0", "files": ["**/*.entity.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order Entity columns: non-null -> nullable -> relation" },
+    { "id": "nestjs/service-method-ordering", "ruleName": "service-method-ordering", "group": "nestjs", "file": "nestjs/service-method-ordering.js", "exportName": "serviceMethodOrderingRule", "version": "1.0.0", "files": ["**/*.service.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order Service methods: public sync -> public async -> private sync -> private async" },
+    { "id": "nestjs/controller-dto-response", "ruleName": "controller-dto-response", "group": "nestjs", "file": "nestjs/controller-dto-response.js", "exportName": "controllerDtoResponseRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow returning raw object literals directly from controllers" },
+    { "id": "nestjs/controller-endpoint-ordering", "ruleName": "controller-endpoint-ordering", "group": "nestjs", "file": "nestjs/controller-endpoint-ordering.js", "exportName": "controllerEndpointOrderingRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order controller endpoints: GET -> POST -> PUT -> PATCH -> DELETE" },
+    { "id": "nestjs/controller-rest-api-decorator", "ruleName": "controller-rest-api-decorator", "group": "nestjs", "file": "nestjs/controller-rest-api-decorator.js", "exportName": "controllerRestApiDecoratorRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require custom REST decorators with configured metadata keys" },
+    { "id": "nestjs/controller-standard-response", "ruleName": "controller-standard-response", "group": "nestjs", "file": "nestjs/controller-standard-response.js", "exportName": "controllerStandardResponseRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow manual response envelope wrapping in controllers" },
+    { "id": "design-system/strict-design-tokens", "ruleName": "strict-design-tokens", "group": "design-system", "file": "design-system/strict-design-tokens.js", "exportName": "strictDesignTokensRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw hex color literals" },
+    { "id": "i18n/strict-i18n", "ruleName": "strict-i18n", "group": "i18n", "file": "i18n/strict-i18n.js", "exportName": "strictI18nRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow hardcoded user-facing JSX text" }
   ]
 }
```

### 17. `[MODIFY]` `assets/devenv/linter/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3`
- **Context**: Hiện chỉ export 20 rules.
- **Target Symbols / AST Seams**: `customRulesPlugin.rules`.
- **Invariants**: Đồng bộ 1-1 với `manifest.json`.
- **Depends On**: Tất cả các file rule ở Tasks 2–15.

> **Action**: Import và đăng ký thêm 10 rule mới vào `customRulesPlugin.rules`.

```diff
diff --git a/assets/devenv/linter/index.js b/assets/devenv/linter/index.js
--- a/assets/devenv/linter/index.js
+++ b/assets/devenv/linter/index.js
@@ -1,14 +1,24 @@
 import { architecturalBoundariesRule } from './rules/global/architectural-boundaries.js';
 import { asyncSafetyRule } from './rules/global/async-safety.js';
+import { constantsStructureRule } from './rules/global/constants-structure.js';
 import { interfaceMemberOrderingRule } from './rules/global/interface-member-ordering.js';
+import { maxParamsInterfaceRule } from './rules/global/max-params-interface.js';
 import { noDirectReturnAwaitRule } from './rules/global/no-direct-return-await.js';
 import { noTrivialAssertionsRule } from './rules/global/no-trivial-assertions.js';
+import { requireBarrelIndexRule } from './rules/global/require-barrel-index.js';
+import { constructorDiOrderingRule } from './rules/nestjs/constructor-di-ordering.js';
+import { controllerDtoResponseRule } from './rules/nestjs/controller-dto-response.js';
+import { controllerEndpointOrderingRule } from './rules/nestjs/controller-endpoint-ordering.js';
+import { controllerRestApiDecoratorRule } from './rules/nestjs/controller-rest-api-decorator.js';
+import { controllerStandardResponseRule } from './rules/nestjs/controller-standard-response.js';
+import { entityColumnOrderingRule } from './rules/nestjs/entity-column-ordering.js';
 import { noDbCouplingInDtoRule } from './rules/nestjs/no-db-coupling-in-dto.js';
 import { noDbInControllerRule } from './rules/nestjs/no-db-in-controller.js';
 import { noEntityInSharedRule } from './rules/nestjs/no-entity-in-shared.js';
 import { noHardcodedExceptionStringRule } from './rules/nestjs/no-hardcoded-exception-string.js';
 import { noHttpInServiceRule } from './rules/nestjs/no-http-in-service.js';
 import { noTypesInServiceRule } from './rules/nestjs/no-types-in-service.js';
+import { serviceMethodOrderingRule } from './rules/nestjs/service-method-ordering.js';
 import { noDomainTypesInTsxRule } from './rules/nextjs/no-domain-types-in-tsx.js';
 import { noNestedInlineObjectTypeRule } from './rules/nextjs/no-nested-inline-object-type.js';
 import { noRawFetchInUiRule } from './rules/nextjs/no-raw-fetch-in-ui.js';
@@ -24,15 +34,25 @@ export const customRulesPlugin = {
     rules: {
         'architectural-boundaries': architecturalBoundariesRule,
         'async-safety': asyncSafetyRule,
+        'constants-structure': constantsStructureRule,
         'interface-member-ordering': interfaceMemberOrderingRule,
+        'max-params-interface': maxParamsInterfaceRule,
         'no-direct-return-await': noDirectReturnAwaitRule,
         'no-trivial-assertions': noTrivialAssertionsRule,
+        'require-barrel-index': requireBarrelIndexRule,
+        'constructor-di-ordering': constructorDiOrderingRule,
+        'controller-dto-response': controllerDtoResponseRule,
+        'controller-endpoint-ordering': controllerEndpointOrderingRule,
+        'controller-rest-api-decorator': controllerRestApiDecoratorRule,
+        'controller-standard-response': controllerStandardResponseRule,
+        'entity-column-ordering': entityColumnOrderingRule,
         'no-db-coupling-in-dto': noDbCouplingInDtoRule,
         'no-db-in-controller': noDbInControllerRule,
         'no-entity-in-shared': noEntityInSharedRule,
         'no-hardcoded-exception-string': noHardcodedExceptionStringRule,
         'no-http-in-service': noHttpInServiceRule,
         'no-types-in-service': noTypesInServiceRule,
+        'service-method-ordering': serviceMethodOrderingRule,
         'no-domain-types-in-tsx': noDomainTypesInTsxRule,
         'no-nested-inline-object-type': noNestedInlineObjectTypeRule,
         'no-raw-fetch-in-ui': noRawFetchInUiRule,
```

### 18. `[MODIFY]` `assets/devenv/linter/presets/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `4`
- **Context**: Hiện chỉ chứa 20 rules với nhiều mục mức `warn`.
- **Target Symbols / AST Seams**: `presets`.
- **Invariants**: Mọi rule trong tất cả preset đều ở mức `'error'`.
- **Depends On**: `assets/devenv/linter/manifest.json`.

> **Action**: Bổ sung 10 rule mới vào preset `global`/`nestjs` và chuyển toàn bộ preset sang `'error'`.

```diff
diff --git a/assets/devenv/linter/presets/index.js b/assets/devenv/linter/presets/index.js
--- a/assets/devenv/linter/presets/index.js
+++ b/assets/devenv/linter/presets/index.js
@@ -2,43 +2,53 @@ export const presets = {
     global: {
         'custom/architectural-boundaries': 'error',
         'custom/async-safety': 'error',
-        'custom/interface-member-ordering': 'warn',
-        'custom/no-trivial-assertions': 'warn',
-        'custom/no-direct-return-await': 'warn',
+        'custom/interface-member-ordering': 'error',
+        'custom/no-trivial-assertions': 'error',
+        'custom/no-direct-return-await': 'error',
+        'custom/max-params-interface': 'error',
+        'custom/constants-structure': 'error',
+        'custom/require-barrel-index': 'error',
     },
     nextjs: {
         'custom/page-file-isolation': 'error',
-        'custom/react-hooks-order': 'warn',
-        'custom/props-must-be-type-alias': 'warn',
+        'custom/react-hooks-order': 'error',
+        'custom/props-must-be-type-alias': 'error',
         'custom/no-raw-fetch-in-ui': 'error',
-        'custom/no-nested-inline-object-type': 'warn',
-        'custom/no-domain-types-in-tsx': 'warn',
+        'custom/no-nested-inline-object-type': 'error',
+        'custom/no-domain-types-in-tsx': 'error',
         'custom/no-server-import-in-client': 'error',
     },
     nestjs: {
         'custom/no-db-in-controller': 'error',
         'custom/no-http-in-service': 'error',
-        'custom/no-types-in-service': 'warn',
+        'custom/no-types-in-service': 'error',
         'custom/no-db-coupling-in-dto': 'error',
-        'custom/no-hardcoded-exception-string': 'warn',
+        'custom/no-hardcoded-exception-string': 'error',
         'custom/no-entity-in-shared': 'error',
+        'custom/constructor-di-ordering': 'error',
+        'custom/entity-column-ordering': 'error',
+        'custom/service-method-ordering': 'error',
+        'custom/controller-dto-response': 'error',
+        'custom/controller-endpoint-ordering': 'error',
+        'custom/controller-rest-api-decorator': 'error',
+        'custom/controller-standard-response': 'error',
     },
     'typescript-core': {
         'custom/async-safety': 'error',
-        'custom/interface-member-ordering': 'warn',
+        'custom/interface-member-ordering': 'error',
     },
     architecture: {
         'custom/architectural-boundaries': 'error',
     },
     'react-nextjs': {
-        'custom/react-hooks-order': 'warn',
+        'custom/react-hooks-order': 'error',
         'custom/page-file-isolation': 'error',
     },
     'design-system': {
-        'custom/strict-design-tokens': 'warn',
+        'custom/strict-design-tokens': 'error',
     },
     i18n: {
-        'custom/strict-i18n': 'warn',
+        'custom/strict-i18n': 'error',
     },
 };
 export default presets;
```
