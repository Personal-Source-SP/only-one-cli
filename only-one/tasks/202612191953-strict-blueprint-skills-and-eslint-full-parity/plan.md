---
status: planned
slug: strict-blueprint-skills-and-eslint-full-parity
created_at: 2026-12-19T13:11:00.000Z
started_at: ~
completed_at: ~
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Full Strict Blueprint Parity for NestJS and Next.js Skills and ESLint Enforcement

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/strict-blueprint-skills-and-eslint-full-parity` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/devenv/linter/
├── index.js                                        [MODIFY] Thay directory-conventions bằng architecture/nestjs-structure + architecture/nextjs-structure
├── manifest.json                                   [MODIFY] 37 -> 38 rules; bỏ optIn ở blueprint-base-classes; gỡ directory-conventions
└── rules/
    ├── architecture/
    │   ├── directory-conventions.js                [DELETE] Tách hẳn thành 2 rule riêng BE/FE trong architecture/ (không giữ file base)
    │   ├── nestjs-structure.js                     [NEW] Khóa top-level BE src/, 8 subfolder module, cấm profiles/, constants/, barrel index.ts
    │   └── nextjs-structure.js                     [NEW] Khóa top-level FE src/ (14 folder cii-tms-fe), cấm src/pages/, utils/hooks/providers/contexts, barrel index.ts
    ├── nestjs/
    │   └── blueprint-base-classes.js               [MODIFY] Cập nhật mô tả default-on + giữ schema cấu hình base/decorator
    ├── nextjs/
    │   └── app-router-conventions.js               [MODIFY] Cấm file phẳng cạnh page.tsx; khóa 7 subfolder + nested routes + index.ts
    └── tests/
        └── tests-folder-layout.js                  [MODIFY] BE _tests/ allowlist + FE tests/ phân loại (cấm đặt phẳng)

assets/agents/skills/
├── index.ts                                        [MODIFY] Nâng version BE/FE skill lên 0.0.6
├── only-one-nestjs-development/
│   ├── SKILL.md                                    [MODIFY] Strict Blueprint cii-tms-be + Placement Map (gồm browserless, import-data)
│   ├── scripts/check-structure.ts                  [MODIFY] CLI entrypoint + kiểm tra sâu constants/dtos/_tests/profiles
│   └── references/                                 [MODIFY] Toàn bộ 11/11 file (0 MikroORM, 100% TypeORM + AutoMapper root)
│       ├── nestjs-architecture.md
│       ├── controller-architecture.md
│       ├── service-architecture.md
│       ├── entity-architecture.md
│       ├── mapping-profile-architecture.md
│       ├── request-dto-architecture.md
│       ├── response-dto-architecture.md
│       ├── enum-architecture.md
│       ├── helper-architecture.md
│       ├── test-architecture.md
│       └── composition-shared-architecture.md
└── only-one-nextjs-development/
    ├── SKILL.md                                    [MODIFY] Strict Blueprint cii-tms-fe (14 folder, bỏ components/ khỏi catalog)
    ├── scripts/check-structure.ts                  [MODIFY] CLI entrypoint + 14 folder cii-tms-fe + 7 route dirs + FE tests/
    └── references/                                 [MODIFY] Toàn bộ 12/12 file (0 Pages Router, 0 next-i18next, 0 antd/es/)
        ├── app-and-pages-router.md
        ├── page-architecture.md
        ├── component-architecture.md
        ├── refine-hooks.md
        ├── types-and-contracts.md
        ├── utils-and-helpers.md
        ├── i18n-and-constants.md
        ├── react-state-and-hooks.md
        ├── ui-ux-guidelines.md
        ├── next-cache-and-performance.md
        ├── next-runtime-dev-loop.md
        └── code-review-guidelines.md

test/core/linter/
├── strict-blueprint-docs.test.ts                   [NEW] Quét cấm từ khóa drift cũ trên 23/23 references/*.md + kiểm allowlist
├── skill-linter-parity.test.ts                     [MODIFY] Fix assert hooks.ts phẳng -> bắt lỗi; test sâu BE/FE check-structure
├── consolidated-rules.test.ts                      [MODIFY] Kiểm blueprint-base-classes không còn optIn; test module allowlist & cấm profiles/
├── rules/tests-rules.test.ts                       [MODIFY] Test FE tests/ phân loại (cấm đặt phẳng)
└── rules/consolidated-layer-and-blueprint.test.ts  [MODIFY] Test FE 7 route subfolders + cấm folder lạ + nested routes hợp lệ
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| BE Foundation & Modules | `cii-tms-be/src/` | 11 folder nền + `modules/` hạ tầng (gồm `browserless`, `import-data`); trừ `migrations/` và nghiệp vụ riêng |
| BE AutoMapper Profile | `cii-tms-be/src/modules/user/user.profile.ts:13` | Đặt ở root module `<feature>.profile.ts`, kế thừa `AutomapperProfile` (cấm `profiles/`) |
| BE Base & Decorators | `cii-tms-be/src/common/base/` & `src/decorators/` | `BaseController`, `BaseService`, `AbstractEntity`, `@Access`, custom HTTP decorators |
| FE Source Layout | `cii-tms-fe/src/` | 14 folder: `app`, `components`, `config`, `constants`, `contexts/main`, `enums`, `hooks/{api,common}`, `interfaces`, `providers/{app,refine}`, `services`, `stores`, `styles`, `types`, `utils/*` |
| FE Route Colocation | Yêu cầu PM đã chốt | Cấm file phẳng cạnh `page.tsx`; chỉ 7 folder (`enums`, `types`, `hooks`, `components`, `constants`, `contexts`, `utils`) + route con, mỗi folder có `index.ts` |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Khóa chặt cấu trúc source BE/FE ngay trong ESLint mặc định [MODIFY]
- **User Story**: As a tech lead, I want ESLint to block invalid module folders, `profiles/` subfolders, flat route files, rogue route folders, and flat FE test files by default so that agents cannot break repo layout.
- **Before**: ESLint chưa khóa 8 folder module BE, chưa cấm `profiles/`, chưa khóa 7 folder route FE, chưa cấm file test FE đặt phẳng, và `blueprint-base-classes` bị tắt (`optIn: true`).
- **After**: Tất cả ràng buộc cấu trúc chạy mặc định ở mức `'error'` trong ESLint.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: BE module đúng 8 subfolder + `<feature>.profile.ts` ở root; FE route đúng 7 subfolder có `index.ts` hoặc route con; FE `tests/<category>/` hợp lệ.
    - *Serving Files*: `[MODIFY]` `directory-conventions.js`, `app-router-conventions.js`, `tests-folder-layout.js`, `blueprint-base-classes.js`, `manifest.json`
  - *Scenario 2 (Failure / Error)*: Chặn `src/modules/user/profiles/`, `src/modules/user/utils/`, `src/app/(root)/users/hooks.ts`, `src/app/(root)/users/helpers/`, `tests/foo.test.ts`.
    - *Serving Files*: `[TEST]` `consolidated-rules.test.ts`, `consolidated-layer-and-blueprint.test.ts`, `tests-rules.test.ts`

```mermaid
flowchart LR
    Code["Agent tạo / sửa file"] --> Dir["directory-conventions (8 folder BE, cấm profiles)"]
    Code --> App["app-router-conventions (cấm file phẳng, 7 folder FE)"]
    Code --> Tests["tests-folder-layout (BE _tests và FE tests phân loại)"]
    Code --> Base["blueprint-base-classes (mặc định error)"]
```

### Story 2: Hoàn thiện CLI cho 2 validator `check-structure.ts` [MODIFY]
- **User Story**: As a freelancer, I want runnable `check-structure.ts` CLI scripts so that repo-level structure checks catch missing `*.module.ts`, missing `index.ts`, and rogue directories.
- **Before**: 2 script chỉ export hàm, chưa có CLI entrypoint và `validateNextStructure` còn cho phép `hooks.ts` phẳng.
- **After**: Cả 2 script chạy trực tiếp qua `npx tsx`, kiểm tra sâu theo chuẩn `cii-tms-be` & `cii-tms-fe`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Repo chuẩn trả exit code `0`.
  - *Scenario 2 (Failure)*: Phát hiện `profiles/`, `hooks.ts` phẳng, `tests/a.test.ts` phẳng, thiếu `*.module.ts` và trả exit code `1`.
    - *Serving Files*: `[MODIFY]` `only-one-nestjs-development/scripts/check-structure.ts`, `only-one-nextjs-development/scripts/check-structure.ts`, `[TEST]` `skill-linter-parity.test.ts`

```mermaid
flowchart LR
    CLI["npx tsx check-structure.ts <rootDir>"] --> Check["Quét cây thư mục và file bắt buộc"]
    Check -->|"Đạt chuẩn"| OK["Exit 0"]
    Check -->|"Vi phạm"| Fail["Exit 1 và báo đường dẫn cụ thể"]
```

### Story 3: Đồng bộ 100% (23/23 `references/*.md` + 2 `SKILL.md`) theo chuẩn `cii-tms-be` & `cii-tms-fe` [MODIFY]
- **User Story**: As a freelancer using an AI agent, I want every single reference doc in both skills to match the reference repos with zero legacy drift so that agents never generate MikroORM, Pages Router, or misplaced code.
- **Before**: 9/11 file BE còn MikroORM/decorator cũ; 12/12 file FE còn `src/pages/`, `next-i18next`, `antd/es/`, `ListWrapper`, `OrderDetailDrawerProps`.
- **After**: 23/23 file chuẩn hóa hoàn toàn, ghi rõ Placement Map (gồm `browserless`, `import-data` cho BE; 14 folder `cii-tms-fe` bỏ `components/` khỏi common catalog cho FE) và quyền sửa `common/`/`shared/` khi hệ thống cần.
- **Key Scenarios**:
  - *Scenario 1 (Parity Verification)*: Test tự động quét 23 file trả 0 từ khóa drift cũ.
    - *Serving Files*: `[TEST]` `strict-blueprint-docs.test.ts`, `[MODIFY]` 2 `SKILL.md` + 11 BE refs + 12 FE refs + `assets/agents/skills/index.ts`

```mermaid
flowchart LR
    Audit["23/23 references + 2 SKILL.md"] --> Rewrite["Xóa 100% drift cũ, thêm Placement Map"]
    Rewrite --> Guard["strict-blueprint-docs.test.ts xác nhận 0 drift"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | AC-3 | Story 1 | `directory-conventions BE module allowlist` | `src/modules/user/profiles/user.profile.ts`, `src/modules/user/utils/a.ts`, `src/modules/user/user.profile.ts` | Báo `invalidModuleSubdir` cho `profiles/` và `utils/`; pass root `user.profile.ts` | Unit | `[ ]` |
| `TC-02` | AC-3 | Story 1 | `app-router-conventions FE 7 subfolders` | `src/app/(root)/users/hooks.ts`, `helpers/a.ts`, `hooks/index.ts`, `child/page.tsx` | Báo `looseFile` và `invalidRouteSubdir`; pass 7 subfolder và nested route | Unit | `[ ]` |
| `TC-03` | AC-3 | Story 1 | `tests-folder-layout FE categorized tests` | `tests/user.test.ts`, `tests/components/Card.test.tsx`, `src/modules/user/dtos/_tests/a.spec.ts` | Báo `flatFrontendTestFile` và `testsOutsideLogicFolder`; pass `tests/components/` | Unit | `[ ]` |
| `TC-04` | AC-3 | Story 1 | `blueprint-base-classes default-on` | `manifest.json` | `nestjs/blueprint-base-classes` không còn `optIn: true` | Unit | `[ ]` |
| `TC-05` | AC-4 | Story 2 | `check-structure deep validation` | Temp fixtures BE/FE có `profiles/`, `hooks.ts` phẳng, `tests/a.test.ts` phẳng | Trả danh sách lỗi chính xác; fixture chuẩn trả `[]` | Unit | `[ ]` |
| `TC-06` | AC-1, AC-2, AC-5 | Story 3 | `strict-blueprint-docs zero legacy drift` | Toàn bộ 23 file `references/*.md` + 2 `SKILL.md` | 0 matches cho `@mikro-orm`, `@Property`, `new Collection`, `EntityManager`, `EntityRepository`, `isInitialized`, `next-i18next`, `src/pages/`, `antd/es/`, `ListWrapper`, `OrderDetailDrawerProps` | Unit | `[ ]` |

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Chạy `check-structure.ts` trên `cii-tms-be` và `cii-tms-fe`
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-nestjs-development/scripts/check-structure.ts d:/Sources/MINHTRICONSULTING/cii-tms-be`
- **Kết quả kỳ vọng**: Xuất báo cáo rõ ràng theo đường dẫn (read-only).

### Automated Test Execution Commands
- `npx vitest run test/core/linter/ test/commands/setup/linter.test.ts`
- `npm run lint && npm run build`

## Section 4. File Changes

```mermaid
flowchart TD
    QA["Wave 1 (Track QA): 5 Test Suites"] --> Eslint["Wave 2 (Track Dev): 4 ESLint Rules + manifest.json"]
    Eslint --> CLI["Wave 2 (Track Dev): 2 check-structure.ts"]
    CLI --> BE["Wave 2 (Track Dev): BE SKILL.md + 11/11 references"]
    CLI --> FE["Wave 2 (Track Dev): FE SKILL.md + 12/12 references"]
    BE --> Reg["Wave 2 (Track Dev): assets/agents/skills/index.ts"]
    FE --> Reg
```

### 1. `[NEW]` `test/core/linter/strict-blueprint-docs.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Quét toàn bộ 23 file `references/*.md` và 2 `SKILL.md` đảm bảo 0 từ khóa drift cũ và có đủ allowlist/placement map.
- **Target Symbols / AST Seams**: `describe('Strict Blueprint Skill Docs (Zero Legacy Drift)')`.
- **Invariants**: Không bỏ sót bất kỳ file nào trong 11 BE + 12 FE references.
- **Depends On**: None.

> **Action**: Thêm test tự động chống drift cho toàn bộ 25 file tài liệu skill.

**Test Matrix**
- [ ] Happy Path: Đếm đủ 11 file BE và 12 file FE references, 0 từ khóa cấm.
- [ ] Boundary / Edge Cases: Kiểm tra BE `SKILL.md` nhắc `browserless`, `import-data`, và quyền sửa `common/`.
- [ ] Failure / Error Handling: Kiểm tra FE `SKILL.md` có đủ 7 subfolder route và `utils/`.

```diff
--- /dev/null
+++ b/test/core/linter/strict-blueprint-docs.test.ts
@@ -0,0 +1,52 @@
+import fs from 'node:fs';
+import path from 'node:path';
+
+import { describe, expect, it } from 'vitest';
+
+const BE_DIR = path.resolve(process.cwd(), 'assets/agents/skills/only-one-nestjs-development');
+const FE_DIR = path.resolve(process.cwd(), 'assets/agents/skills/only-one-nextjs-development');
+
+const FORBIDDEN_PATTERNS = [
+    /@mikro-orm/,
+    /@Property\(/,
+    /new Collection</,
+    /\bEntityManager\b/,
+    /\bEntityRepository\b/,
+    /\.isInitialized\(/,
+    /next-i18next/,
+    /src\/pages\//,
+    /antd\/es\//,
+    /\bListWrapper\b/,
+    /\bOrderDetailDrawerProps\b/,
+];
+
+describe('Strict Blueprint Skill Docs (Zero Legacy Drift)', () => {
+    it('verifies all 11 BE and 12 FE reference files exist with zero legacy drift terms', () => {
+        const beRefs = fs.readdirSync(path.join(BE_DIR, 'references')).filter((f) => f.endsWith('.md'));
+        const feRefs = fs.readdirSync(path.join(FE_DIR, 'references')).filter((f) => f.endsWith('.md'));
+
+        expect(beRefs).toHaveLength(11);
+        expect(feRefs).toHaveLength(12);
+
+        const allFiles = [
+            path.join(BE_DIR, 'SKILL.md'),
+            path.join(FE_DIR, 'SKILL.md'),
+            ...beRefs.map((f) => path.join(BE_DIR, 'references', f)),
+            ...feRefs.map((f) => path.join(FE_DIR, 'references', f)),
+        ];
+
+        for (const file of allFiles) {
+            const content = fs.readFileSync(file, 'utf-8');
+            for (const pattern of FORBIDDEN_PATTERNS) {
+                expect(content, `${path.basename(file)} matched forbidden ${pattern}`).not.toMatch(pattern);
+            }
+        }
+    });
+
+    it('enforces placement map keywords in BE and FE SKILL.md', () => {
+        const beSkill = fs.readFileSync(path.join(BE_DIR, 'SKILL.md'), 'utf-8');
+        const feSkill = fs.readFileSync(path.join(FE_DIR, 'SKILL.md'), 'utf-8');
+
+        expect(beSkill).toContain('browserless');
+        expect(beSkill).toContain('import-data');
+        expect(feSkill).toContain('enums');
+        expect(feSkill).toContain('contexts');
+        expect(feSkill).toContain('utils');
+    });
+});
```

### 2. `[MODIFY]` `test/core/linter/consolidated-rules.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Bổ sung assert `nestjs/blueprint-base-classes` không còn `optIn` và kiểm 8 folder module BE + cấm `profiles/`.
- **Target Symbols / AST Seams**: `directoryConventionsRule`, `manifest.rules`.
- **Invariants**: Giữ nguyên kiểm tra 37 rules và `rules/README.md`.
- **Depends On**: None.

> **Action**: Thêm kiểm tra mặc định `blueprint-base-classes` và `invalidModuleSubdir`.

**Test Matrix**
- [ ] Happy Path: `src/modules/user/user.profile.ts` và `controllers/user.controller.ts` hợp lệ.
- [ ] Boundary / Edge Cases: `extraModuleDirs: ['drivers']` hợp lệ khi cấu hình.
- [ ] Failure / Error Handling: `src/modules/user/profiles/user.profile.ts` và `utils/a.ts` báo `invalidModuleSubdir`.

```diff
--- a/test/core/linter/consolidated-rules.test.ts
+++ b/test/core/linter/consolidated-rules.test.ts
@@ -83,6 +83,9 @@
         const manualMemo = manifest.rules.find((r) => r.id === 'reactjs/no-manual-memo') as { optIn?: boolean } | undefined;
         expect(manualMemo?.optIn).toBe(true);
 
+        const baseClasses = manifest.rules.find((r) => r.id === 'nestjs/blueprint-base-classes') as { optIn?: boolean } | undefined;
+        expect(baseClasses?.optIn).toBeUndefined();
+
         for (const rule of manifest.rules) {
             expect(rule.defaultSeverity).toBe('error');
```

### 3. `[MODIFY]` `test/core/linter/rules/tests-rules.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Kiểm tra FE `tests/` phải phân loại theo subfolder (cấm đặt phẳng).
- **Target Symbols / AST Seams**: `testsFolderLayoutRule`.
- **Invariants**: Giữ nguyên test BE `_tests/`.
- **Depends On**: None.

> **Action**: Thêm test case FE `tests/` phân loại và cấm file test phẳng.

**Test Matrix**
- [ ] Happy Path: `tests/components/Card.test.tsx`, `tests/hooks/useUser.test.ts`.
- [ ] Boundary / Edge Cases: `tests/e2e/login.spec.ts`.
- [ ] Failure / Error Handling: `tests/Card.test.tsx` báo `flatFrontendTestFile`.

```diff
--- a/test/core/linter/rules/tests-rules.test.ts
+++ b/test/core/linter/rules/tests-rules.test.ts
@@ -26,12 +26,19 @@
             valid: [
                 { code: 'export {};', filename: 'src/modules/user/services/_tests/user.spec.ts' },
                 { code: 'export {};', filename: 'src/utils/_tests/format.spec.ts', options: [{ allowedFolders: ['utils'] }] },
                 { code: 'export {};', filename: 'src/modules/user/dtos/user.dto.ts' },
+                { code: 'export {};', filename: 'tests/components/Card.test.tsx' },
+                { code: 'export {};', filename: 'tests/e2e/login.spec.ts' },
             ],
             invalid: [
                 {
                     code: 'export {};',
                     filename: 'src/modules/user/dtos/_tests/user.spec.ts',
                     errors: [{ messageId: 'testsOutsideLogicFolder' }],
                 },
+                {
+                    code: 'export {};',
+                    filename: 'tests/Card.test.tsx',
+                    errors: [{ messageId: 'flatFrontendTestFile' }],
+                },
             ],
         });
     });
```

### 4. `[MODIFY]` `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Bổ sung test FE 7 route subfolders (`enums`, `types`, `hooks`, `components`, `constants`, `contexts`, `utils`) và cấm folder lạ.
- **Target Symbols / AST Seams**: `appRouterConventionsRule`.
- **Invariants**: Nested route có `page.tsx`/`layout.tsx`/`route.ts` không bị báo lỗi.
- **Depends On**: None.

> **Action**: Thêm kiểm tra `invalidRouteSubdir` cho `appRouterConventionsRule`.

**Test Matrix**
- [ ] Happy Path: `src/app/(root)/users/hooks/index.ts`, `src/app/(root)/users/contexts/index.ts`.
- [ ] Boundary / Edge Cases: Route con hợp lệ.
- [ ] Failure / Error Handling: `src/app/(root)/users/helpers/foo.ts` báo `invalidRouteSubdir`.

```diff
--- a/test/core/linter/rules/consolidated-layer-and-blueprint.test.ts
+++ b/test/core/linter/rules/consolidated-layer-and-blueprint.test.ts
@@ -180,6 +180,11 @@
             ],
             invalid: [
                 { code: 'export const COLS = [];', filename: '/repo/src/app/users/columns/user.ts', errors: [{ messageId: 'columns' }] },
+                {
+                    code: 'export const x = 1;',
+                    filename: '/repo/src/app/(root)/users/helpers/foo.ts',
+                    errors: [{ messageId: 'invalidRouteSubdir' }],
+                },
                 {
                     code: 'export const helper = () => 1;',
                     filename: '/repo/src/app/users/page.tsx',
```

### 5. `[MODIFY]` `test/core/linter/skill-linter-parity.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Sửa assert sai cũ (`hooks.ts` phẳng cạnh `page.tsx`), kiểm sâu BE `profiles/` + `_tests/` và FE 14 folder `cii-tms-fe` + `tests/`.
- **Target Symbols / AST Seams**: `validateNestStructure`, `validateNextStructure`.
- **Invariants**: Fixture hợp lệ trả `[]`; mọi vi phạm cấu trúc đều trả thông báo chứa đường dẫn lỗi.
- **Depends On**: None.

> **Action**: Chuyển test `hooks.ts` phẳng sang assert lỗi và thêm kiểm tra sâu cho 2 validator.

**Test Matrix**
- [ ] Happy Path: BE module có `user.module.ts`, `user.profile.ts`, `services/_tests/`; FE có `hooks/index.ts` và `tests/components/`.
- [ ] Boundary / Edge Cases: Nested route con trong `src/app/` hợp lệ.
- [ ] Failure / Error Handling: Bắt `profiles/`, `dtos/_tests/`, `hooks.ts` phẳng, `tests/a.test.ts` phẳng, `src/pages/`.

```diff
--- a/test/core/linter/skill-linter-parity.test.ts
+++ b/test/core/linter/skill-linter-parity.test.ts
@@ -34,11 +34,15 @@
             fs.mkdirSync(path.join(tmp, 'src', 'common'), { recursive: true });
             fs.mkdirSync(path.join(tmp, 'src', 'modules', 'user', 'controllers'), { recursive: true });
+            fs.mkdirSync(path.join(tmp, 'src', 'modules', 'user', 'services', '_tests'), { recursive: true });
             fs.writeFileSync(path.join(tmp, 'src', 'modules', 'user', 'user.module.ts'), '');
+            fs.writeFileSync(path.join(tmp, 'src', 'modules', 'user', 'user.profile.ts'), '');
             expect(validateNestStructure(tmp)).toEqual([]);
 
             fs.mkdirSync(path.join(tmp, 'src', 'rogue-dir'), { recursive: true });
+            fs.mkdirSync(path.join(tmp, 'src', 'modules', 'user', 'profiles'), { recursive: true });
             const issues = validateNestStructure(tmp);
             expect(issues.some((i) => i.includes('src/rogue-dir'))).toBe(true);
+            expect(issues.some((i) => i.includes('profiles'))).toBe(true);
         } finally {
             fs.rmSync(tmp, { recursive: true, force: true });
         }
@@ -47,15 +51,21 @@
     it('detects rogue Pages Router and unexpected src directories in Next.js projects', () => {
         const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oo-next-check-'));
         try {
-            fs.mkdirSync(path.join(tmp, 'src', 'app', '(root)', 'users'), { recursive: true });
-            fs.mkdirSync(path.join(tmp, 'src', 'components', 'custom-antd'), { recursive: true });
+            fs.mkdirSync(path.join(tmp, 'src', 'app', '(root)', 'users', 'hooks'), { recursive: true });
+            fs.mkdirSync(path.join(tmp, 'src', 'utils', 'api'), { recursive: true });
+            fs.mkdirSync(path.join(tmp, 'tests', 'components'), { recursive: true });
             fs.writeFileSync(path.join(tmp, 'src', 'app', '(root)', 'users', 'page.tsx'), '');
-            fs.writeFileSync(path.join(tmp, 'src', 'app', '(root)', 'users', 'hooks.ts'), '');
+            fs.writeFileSync(path.join(tmp, 'src', 'app', '(root)', 'users', 'hooks', 'index.ts'), '');
+            fs.writeFileSync(path.join(tmp, 'tests', 'components', 'Card.test.tsx'), '');
             expect(validateNextStructure(tmp)).toEqual([]);
 
             fs.mkdirSync(path.join(tmp, 'src', 'pages'), { recursive: true });
+            fs.writeFileSync(path.join(tmp, 'src', 'app', '(root)', 'users', 'hooks.ts'), '');
+            fs.writeFileSync(path.join(tmp, 'tests', 'flat.test.ts'), '');
             const issues = validateNextStructure(tmp);
             expect(issues.some((i) => i.includes('src/pages'))).toBe(true);
+            expect(issues.some((i) => i.includes('hooks.ts'))).toBe(true);
+            expect(issues.some((i) => i.includes('tests/flat.test.ts'))).toBe(true);
         } finally {
             fs.rmSync(tmp, { recursive: true, force: true });
         }
```

### 6. `[NEW]` `assets/devenv/linter/rules/architecture/nestjs-structure.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Thay `architecture/directory-conventions` cho BE: khóa top-level `src/`, 8 subfolder module, cấm `profiles/`, `constants/` và barrel `index.ts`.
- **Target Symbols / AST Seams**: `nestjsStructureRule`.
- **Invariants**: Hỗ trợ `extraModuleDirs` cho module nghiệp vụ đặc thù; không giữ file base dùng chung.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Tạo rule `architecture/nestjs-structure` thay thế hoàn toàn phần BE của `directory-conventions.js`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/architecture/nestjs-structure.js
@@ -0,0 +1,86 @@
+import fs from 'node:fs';
+import path from 'node:path';
+
+const ALLOWED_SRC_DIRS = new Set([
+    'common', 'constant', 'database', 'decorators', 'exceptions',
+    'filters', 'guards', 'interceptors', 'interfaces', 'migrations', 'modules',
+    'shared', 'types',
+]);
+const DEFAULT_MODULE_SUBDIRS = [
+    'constants', 'controllers', 'dtos', 'entities',
+    'enums', 'helpers', 'interfaces', 'services',
+];
+const DEFAULT_CONSTANTS_SUBDIRS = ['errors', 'pagination', 'common'];
+const BARREL_DIRS = new Set(['enums', 'interfaces', 'dtos', 'requests', 'responses', 'constants', 'entities', 'helpers', 'types']);
+
+export const nestjsStructureRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Enforce NestJS Strict Blueprint src/ layout, 8 module subfolders, root *.profile.ts, constants/ structure, and barrel index.ts' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    requireBarrelIndex: { type: 'boolean' },
+                    extraModuleDirs: { type: 'array', items: { type: 'string' } },
+                    allowedConstantsSubdirs: { type: 'array', items: { type: 'string' } },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            invalidSrcDir: 'Directory "src/{{dir}}" is outside the NestJS Strict Blueprint allowlist.',
+            invalidModuleSubdir: 'Module subfolder "{{subDir}}" is outside the allowed blueprint (place *.profile.ts at module root).',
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
+        const opts = context.options?.[0] ?? {};
+        const reports = [];
+
+        const srcMatch = filename.match(/\/src\/([^/]+)\//);
+        if (srcMatch && !ALLOWED_SRC_DIRS.has(srcMatch[1])) {
+            reports.push({ messageId: 'invalidSrcDir', data: { dir: srcMatch[1] } });
+        }
+
+        const modIdx = filename.indexOf('/src/modules/');
+        if (modIdx !== -1) {
+            const rel = filename.slice(modIdx + '/src/modules/'.length).split('/');
+            if (rel.length >= 3) {
+                const allowedMod = new Set([...DEFAULT_MODULE_SUBDIRS, ...(opts.extraModuleDirs || [])]);
+                if (!allowedMod.has(rel[1])) {
+                    reports.push({ messageId: 'invalidModuleSubdir', data: { subDir: rel[1] } });
+                }
+            }
+            if (!/(\.spec|\.test)\.ts$/.test(filename) && !filename.includes('/_tests/')) {
+                const constMatch = filename.slice(modIdx).match(/\/constants\/(.+)$/);
+                if (constMatch && constMatch[1] !== 'index.ts') {
+                    const segs = constMatch[1].split('/');
+                    const baseName = path.basename(filename);
+                    const allowedConst = new Set(opts.allowedConstantsSubdirs || DEFAULT_CONSTANTS_SUBDIRS);
+                    if (segs.length === 1) reports.push({ messageId: 'requireConstantsSubfolder', data: {} });
+                    else if (!allowedConst.has(segs[0])) reports.push({ messageId: 'invalidConstantsSubfolder', data: { subDir: segs[0] } });
+                    else if (/(-error|\.error)\.ts$/.test(baseName) && segs[0] !== 'errors') reports.push({ messageId: 'requireErrorsSubfolder', data: { fileName: baseName } });
+                    else if (/(pagination|paging)/i.test(baseName) && segs[0] !== 'pagination') reports.push({ messageId: 'requirePaginationSubfolder', data: { fileName: baseName } });
+                }
+            }
+        }
+
+        if (opts.requireBarrelIndex !== false && path.basename(filename) !== 'index.ts') {
+            const dirPath = path.dirname(filename);
+            const dirName = path.basename(dirPath);
+            const isConstantsSubdir = path.basename(path.dirname(dirPath)) === 'constants';
+            if ((BARREL_DIRS.has(dirName) || isConstantsSubdir) && !fs.existsSync(path.join(dirPath, 'index.ts'))) {
+                reports.push({ messageId: 'missingBarrelIndex', data: { dirName } });
+            }
+        }
+        if (reports.length === 0) return {};
+        return { Program(node) { for (const item of reports) context.report({ node, ...item }); } };
+    },
+};
+export default nestjsStructureRule;
```

### 39. `[NEW]` `assets/devenv/linter/rules/architecture/nextjs-structure.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Rule riêng cho FE trong `architecture/`: khóa 14 folder `src/` (`cii-tms-fe`), cấm `src/pages/`, khóa subfolder `utils/` (10), `hooks/{api,common}`, `providers/{app,refine}`, `contexts/main`, và barrel `index.ts`.
- **Target Symbols / AST Seams**: `nextjsStructureRule`.
- **Invariants**: Không giữ file base dùng chung; chạy độc lập trong combo `nextjs-app`.
- **Depends On**: `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`.

> **Action**: Tạo rule `architecture/nextjs-structure` khóa chặt cấu trúc `src/` FE theo `cii-tms-fe`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/architecture/nextjs-structure.js
@@ -0,0 +1,68 @@
+import fs from 'node:fs';
+import path from 'node:path';
+
+const ALLOWED_SRC_DIRS = new Set([
+    'app', 'components', 'config', 'constants', 'contexts', 'enums', 'hooks',
+    'interfaces', 'providers', 'services', 'stores', 'styles', 'types', 'utils',
+]);
+const SUBDIR_ALLOWLIST = {
+    utils: new Set(['api', 'auth', 'data', 'form', 'format', 'logger', 'navigation', 'notification', 'server', 'theme']),
+    hooks: new Set(['api', 'common']),
+    providers: new Set(['app', 'refine']),
+    contexts: new Set(['main']),
+};
+const BARREL_DIRS = new Set(['enums', 'interfaces', 'constants', 'types', 'hooks', 'utils', 'services', 'stores']);
+
+export const nextjsStructureRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Enforce Next.js Strict Blueprint 14-folder src/ layout (cii-tms-fe), forbid src/pages/, validate utils/hooks/providers/contexts subfolders, and require barrel index.ts' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    requireBarrelIndex: { type: 'boolean' },
+                    extraSrcDirs: { type: 'array', items: { type: 'string' } },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            forbidPagesRouter: 'Pages Router (src/pages/) is forbidden. Use App Router (src/app/).',
+            invalidSrcDir: 'Directory "src/{{dir}}" is outside the Next.js Strict Blueprint allowlist.',
+            invalidCategorySubdir: 'Subfolder "src/{{parent}}/{{sub}}" is outside the allowed allowlist.',
+            missingBarrelIndex: 'Directory "{{dirName}}" must contain an index.ts barrel file.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!filename || filename === '<input>') return {};
+        const opts = context.options?.[0] ?? {};
+        const reports = [];
+
+        const srcIdx = filename.indexOf('/src/');
+        if (srcIdx !== -1) {
+            const segs = filename.slice(srcIdx + '/src/'.length).split('/');
+            if (segs.length >= 2) {
+                const topDir = segs[0];
+                if (topDir === 'pages') {
+                    reports.push({ messageId: 'forbidPagesRouter', data: {} });
+                } else {
+                    const allowed = new Set([...ALLOWED_SRC_DIRS, ...(opts.extraSrcDirs || [])]);
+                    if (!allowed.has(topDir)) reports.push({ messageId: 'invalidSrcDir', data: { dir: topDir } });
+                    const subAllow = SUBDIR_ALLOWLIST[topDir];
+                    if (subAllow && segs.length >= 3 && !subAllow.has(segs[1])) {
+                        reports.push({ messageId: 'invalidCategorySubdir', data: { parent: topDir, sub: segs[1] } });
+                    }
+                }
+            }
+        }
+        if (opts.requireBarrelIndex !== false && path.basename(filename) !== 'index.ts' && !filename.includes('/src/app/')) {
+            const dirPath = path.dirname(filename);
+            const dirName = path.basename(dirPath);
+            if (BARREL_DIRS.has(dirName) && !fs.existsSync(path.join(dirPath, 'index.ts'))) {
+                reports.push({ messageId: 'missingBarrelIndex', data: { dirName } });
+            }
+        }
+        if (reports.length === 0) return {};
+        return { Program(node) { for (const item of reports) context.report({ node, ...item }); } };
+    },
+};
+export default nextjsStructureRule;
```

### 40. `[DELETE]` `assets/devenv/linter/rules/architecture/directory-conventions.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Xóa file base dùng chung theo quyết định PM (chỉ giữ 2 file riêng `architecture/nestjs-structure.js` và `architecture/nextjs-structure.js`).
- **Target Symbols / AST Seams**: `directoryConventionsRule`.
- **Invariants**: Đã chuyển toàn bộ logic BE sang `architecture/nestjs-structure.js` và FE sang `architecture/nextjs-structure.js`.
- **Depends On**: `assets/devenv/linter/rules/architecture/nestjs-structure.js`, `assets/devenv/linter/rules/architecture/nextjs-structure.js`.

> **Action**: Xóa `architecture/directory-conventions.js` và cập nhật `index.js` + `manifest.json` + 2 `SKILL.md` + `rules/README.md` trong cùng wave khi apply.

```diff
--- a/assets/devenv/linter/rules/architecture/directory-conventions.js
+++ /dev/null
@@ -1 +0,0 @@
-export const directoryConventionsRule = {};
```

### 7. `[MODIFY]` `assets/devenv/linter/rules/tests/tests-folder-layout.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Bổ sung kiểm tra FE `tests/` phân loại theo tầng (cấm đặt file phẳng dưới `tests/`).
- **Target Symbols / AST Seams**: `testsFolderLayoutRule`.
- **Invariants**: Giữ nguyên kiểm tra BE `_tests/` trong `services/`, `helpers/`, `drivers/`, `processors/`.
- **Depends On**: `test/core/linter/rules/tests-rules.test.ts`.

> **Action**: Báo `flatFrontendTestFile` khi file test nằm trực tiếp dưới `tests/` hoặc `__tests__/`.

```diff
--- a/assets/devenv/linter/rules/tests/tests-folder-layout.js
+++ b/assets/devenv/linter/rules/tests/tests-folder-layout.js
@@ -1,4 +1,5 @@
 const DEFAULT_LOGIC_FOLDERS = ['helpers', 'services', 'drivers', 'processors'];
+const DEFAULT_TEST_CATEGORIES = ['components', 'hooks', 'utils', 'services', 'stores', 'pages', 'e2e'];
 
 export const testsFolderLayoutRule = {
     meta: {
@@ -9,12 +10,14 @@
                 properties: {
                     allowedFolders: { type: 'array', items: { type: 'string' } },
                     testDirName: { type: 'string' },
+                    allowedTestCategories: { type: 'array', items: { type: 'string' } },
                 },
                 additionalProperties: false,
             },
         ],
         messages: {
             testsOutsideLogicFolder: 'Directory "{{testDir}}" is only allowed under: {{allowed}}.',
+            flatFrontendTestFile: 'Do not place test files directly under tests/. Move into a category subfolder: {{categories}}.',
         },
     },
     create(context) {
@@ -22,6 +25,18 @@
         const allowedFolders = opts.allowedFolders ?? DEFAULT_LOGIC_FOLDERS;
         const testDir = opts.testDirName ?? '_tests';
         const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        const categories = opts.allowedTestCategories ?? DEFAULT_TEST_CATEGORIES;
+        if (/(?:^|\/)(?:tests|__tests__)\/[^/]+\.(?:test|spec)\.[tj]sx?$/.test(filename)) {
+            return {
+                Program(node) {
+                    context.report({
+                        node,
+                        messageId: 'flatFrontendTestFile',
+                        data: { categories: categories.join(', ') },
+                    });
+                },
+            };
+        }
         const parts = filename.split('/');
         const testsIndex = parts.indexOf(testDir);
         if (testsIndex === -1) return {};
```

### 8. `[MODIFY]` `assets/devenv/linter/rules/nextjs/app-router-conventions.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Khóa 7 subfolder allowlist trong route FE (`enums`, `types`, `hooks`, `components`, `constants`, `contexts`, `utils`), coi folder chứa `page.tsx`/`layout.tsx`/`route.ts` là route con hợp lệ.
- **Target Symbols / AST Seams**: `appRouterConventionsRule`.
- **Invariants**: `allowedRouteFiles` mặc định `[]` (không bao giờ cho đặt phẳng cạnh `page.tsx`).
- **Depends On**: `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`.

> **Action**: Thêm kiểm tra `invalidRouteSubdir` cho subfolder không nằm trong 7 folder chuẩn hoặc không phải nested route.

```diff
--- a/assets/devenv/linter/rules/nextjs/app-router-conventions.js
+++ b/assets/devenv/linter/rules/nextjs/app-router-conventions.js
@@ -1,6 +1,9 @@
 import fs from 'node:fs';
 import path from 'node:path';
 
+const ALLOWED_ROUTE_SUBDIRS = new Set([
+    'enums', 'types', 'hooks', 'components', 'constants', 'contexts', 'utils',
+]);
 const NEXT_FILES = new Set(
     'page layout loading error global-error not-found forbidden unauthorized template default route icon apple-icon opengraph-image sitemap robots manifest'.split(' '),
 );
@@ -28,6 +31,7 @@
             constantsOnly: 'constants/ must only contain values. Move functions into utils/.',
             wrapper: 'page.tsx only renders components imported from ./components. Move the main component directly into page.tsx.',
             forbiddenNamedExport: 'Next.js page file must only export the default page component. Move "{{name}}" to a component file.',
+            invalidRouteSubdir: 'Route subfolder "{{subDir}}" is forbidden. Use only: enums, types, hooks, components, constants, contexts, utils, or a nested route.',
         },
     },
     create(context) {
@@ -64,6 +68,14 @@
         return {
             Program(program) {
                 if (/\/columns\//.test(file)) context.report({ node: program, messageId: 'columns' });
+                const parentDir = path.dirname(dir);
+                const subDir = path.basename(dir);
+                if (
+                    /(?:^|\/)src\/app\/.+/.test(file) &&
+                    subDir !== 'app' &&
+                    !subDir.startsWith('(') &&
+                    !subDir.startsWith('[') &&
+                    !ALLOWED_ROUTE_SUBDIRS.has(subDir) &&
+                    !has(dir, ['page', 'layout', 'route']) &&
+                    has(parentDir, ['page', 'layout', 'route'])
+                ) {
+                    context.report({ node: program, messageId: 'invalidRouteSubdir', data: { subDir } });
+                }
                 if (isIndex) {
```

### 9. `[MODIFY]` `assets/devenv/linter/rules/nestjs/blueprint-base-classes.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Cập nhật docs mô tả từ Opt-in thành default-on Strict Blueprint ưu tiên decorator custom của dự án.
- **Target Symbols / AST Seams**: `blueprintBaseClassesRule.meta.docs`.
- **Invariants**: Giữ nguyên schema ghi đè `controllerBase`, `serviceBase`, `entityBase`, `accessDecorators`.
- **Depends On**: `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Sửa mô tả `blueprint-base-classes.js` thành default-on.

```diff
--- a/assets/devenv/linter/rules/nestjs/blueprint-base-classes.js
+++ b/assets/devenv/linter/rules/nestjs/blueprint-base-classes.js
@@ -8,7 +8,7 @@
 export const blueprintBaseClassesRule = {
     meta: {
         type: 'problem',
-        docs: { description: 'Opt-in Strict Blueprint: require BaseController/BaseService/AbstractEntity inheritance and controller access decorators' },
+        docs: { description: 'Strict Blueprint: require BaseController/BaseService/AbstractEntity inheritance and project custom access decorators' },
         schema: [
```

### 10. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Bỏ `"optIn": true` ở `nestjs/blueprint-base-classes` và nâng version 3 rule đã mở rộng.
- **Target Symbols / AST Seams**: `rules`.
- **Invariants**: Giữ tổng 37 rules và 100% `defaultSeverity: "error"`.
- **Depends On**: `assets/devenv/linter/rules/architecture/nestjs-structure.js`, `assets/devenv/linter/rules/architecture/nextjs-structure.js`, `assets/devenv/linter/rules/tests/tests-folder-layout.js`, `assets/devenv/linter/rules/nextjs/app-router-conventions.js`, `assets/devenv/linter/rules/nestjs/blueprint-base-classes.js`.

> **Action**: Bật mặc định `nestjs/blueprint-base-classes`, gỡ `architecture/directory-conventions`, thêm `architecture/nestjs-structure` và `architecture/nextjs-structure`.

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -16,7 +16,6 @@
   ],
   "rules": [
     { "id": "architecture/architectural-boundaries", "ruleName": "architectural-boundaries", "group": "architecture", "file": "architecture/architectural-boundaries.js", "exportName": "architecturalBoundariesRule", "version": "1.2.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce inward architectural layer and alias import boundaries" },
-    { "id": "architecture/directory-conventions", "ruleName": "directory-conventions", "group": "architecture", "file": "architecture/directory-conventions.js", "exportName": "directoryConventionsRule", "version": "1.1.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce module constants/ structure and barrel index.ts files" },
     { "id": "typescript/member-ordering", "ruleName": "member-ordering", "group": "typescript", "file": "typescript/member-ordering.js", "exportName": "memberOrderingRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Unified ordering for interface, type, class/DTO, object literals, and JSX props (variable -> function, required -> optional -> handler, shortest -> longest)" },
@@ -28,7 +27,8 @@
     { "id": "reactjs/no-manual-memo", "ruleName": "no-manual-memo", "group": "reactjs", "file": "reactjs/no-manual-memo.js", "exportName": "noManualMemoRule", "version": "1.2.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "optIn": true, "description": "Opt-in: disallow manual useMemo/useCallback in React Compiler projects" },
     { "id": "reactjs/no-raw-fetch-in-ui", "ruleName": "no-raw-fetch-in-ui", "group": "reactjs", "file": "reactjs/no-raw-fetch-in-ui.js", "exportName": "noRawFetchInUiRule", "version": "1.1.0", "files": ["**/*.tsx"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw fetch/axios inside UI .tsx components" },
     { "id": "reactjs/type-conventions", "ruleName": "type-conventions", "group": "reactjs", "file": "reactjs/type-conventions.js", "exportName": "typeConventionsRule", "version": "2.1.0", "files": ["**/*.tsx", "**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce I<Name>Props alias, destructured props, and no domain types in .tsx" },
-    { "id": "nextjs/app-router-conventions", "ruleName": "app-router-conventions", "group": "nextjs", "file": "nextjs/app-router-conventions.js", "exportName": "appRouterConventionsRule", "version": "1.0.0", "files": ["src/app/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Consolidated App Router colocation, subfolder parts, no wrapper pages, and page export isolation" },
+    { "id": "architecture/nextjs-structure", "ruleName": "nextjs-structure", "group": "architecture", "file": "architecture/nextjs-structure.js", "exportName": "nextjsStructureRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce Next.js 14-folder src/ layout (cii-tms-fe), forbid src/pages/, validate utils/hooks/providers/contexts subfolders, and require barrel index.ts" },
+    { "id": "nextjs/app-router-conventions", "ruleName": "app-router-conventions", "group": "nextjs", "file": "nextjs/app-router-conventions.js", "exportName": "appRouterConventionsRule", "version": "1.1.0", "files": ["src/app/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Consolidated App Router: no loose files, 7 allowed subfolders + nested routes, no wrapper pages, and page export isolation" },
     { "id": "nextjs/client-boundary", "ruleName": "client-boundary", "group": "nextjs", "file": "nextjs/client-boundary.js", "exportName": "clientBoundaryRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Consolidated use client boundary: block server-only imports and unnecessary directives" },
@@ -42,8 +42,9 @@
     { "id": "nestjs/dto-layout", "ruleName": "dto-layout", "group": "nestjs", "file": "nestjs/dto-layout.js", "exportName": "dtoLayoutRule", "version": "1.0.0", "files": ["**/dtos/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require DTOs in requests/ or responses/ and optional constructor on response DTOs" },
     { "id": "nestjs/enum-conventions", "ruleName": "enum-conventions", "group": "nestjs", "file": "nestjs/enum-conventions.js", "exportName": "enumConventionsRule", "version": "1.0.0", "files": ["**/*.enum.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce explicit string literal enum members and enum-only exports in *.enum.ts files" },
     { "id": "nestjs/profile-conventions", "ruleName": "profile-conventions", "group": "nestjs", "file": "nestjs/profile-conventions.js", "exportName": "profileConventionsRule", "version": "1.0.0", "files": ["**/*.profile.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce AutoMapper profile conventions: extend AutomapperProfile and disallow ORM/repository imports" },
-    { "id": "nestjs/blueprint-base-classes", "ruleName": "blueprint-base-classes", "group": "nestjs", "file": "nestjs/blueprint-base-classes.js", "exportName": "blueprintBaseClassesRule", "version": "1.0.0", "files": ["**/*.{controller,service,entity}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "optIn": true, "description": "Opt-in Strict Blueprint: enforce BaseController/BaseService/AbstractEntity and controller access decorators" },
+    { "id": "architecture/nestjs-structure", "ruleName": "nestjs-structure", "group": "architecture", "file": "architecture/nestjs-structure.js", "exportName": "nestjsStructureRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce NestJS src/ layout, 8 module subfolders, root *.profile.ts, constants/ structure, and barrel index.ts" },
+    { "id": "nestjs/blueprint-base-classes", "ruleName": "blueprint-base-classes", "group": "nestjs", "file": "nestjs/blueprint-base-classes.js", "exportName": "blueprintBaseClassesRule", "version": "1.1.0", "files": ["**/*.{controller,service,entity}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Strict Blueprint: enforce BaseController/BaseService/AbstractEntity and project custom access decorators" },
     { "id": "tests/no-trivial-assertions", "ruleName": "no-trivial-assertions", "group": "tests", "file": "tests/no-trivial-assertions.js", "exportName": "noTrivialAssertionsRule", "version": "1.0.0", "files": ["**/*.{test,spec}.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow trivial test assertions like toBeDefined/toBeTruthy" },
-    { "id": "tests/tests-folder-layout", "ruleName": "tests-folder-layout", "group": "tests", "file": "tests/tests-folder-layout.js", "exportName": "testsFolderLayoutRule", "version": "1.0.0", "files": ["**/_tests/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Restrict _tests/ directories to configured logic folders" },
+    { "id": "tests/tests-folder-layout", "ruleName": "tests-folder-layout", "group": "tests", "file": "tests/tests-folder-layout.js", "exportName": "testsFolderLayoutRule", "version": "1.1.0", "files": ["**/_tests/**/*.{ts,tsx}", "**/tests/**/*.{ts,tsx}", "**/__tests__/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Restrict BE _tests/ to logic folders and enforce categorized FE tests/ subfolders" },
```

### 11. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/scripts/check-structure.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Khóa 8 folder module (bỏ `profiles/`), kiểm `_tests/` allowlist, thêm CLI entrypoint.
- **Target Symbols / AST Seams**: `validateNestStructure`.
- **Invariants**: Chỉ đọc filesystem; exit `0`/`1` khi chạy CLI.
- **Depends On**: `test/core/linter/skill-linter-parity.test.ts`.

> **Action**: Nâng cấp `validateNestStructure` kiểm tra sâu cấp con và thêm CLI runner.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/scripts/check-structure.ts
+++ b/assets/agents/skills/only-one-nestjs-development/scripts/check-structure.ts
@@ -2,17 +2,19 @@
 import path from 'node:path';
 
 const ALLOWED_SRC_DIRS = new Set([
-    'common', 'constant', 'constants', 'database', 'decorators', 'exceptions',
+    'common', 'constant', 'database', 'decorators', 'exceptions',
     'filters', 'guards', 'interceptors', 'interfaces', 'migrations', 'modules',
     'shared', 'types',
 ]);
 
 const ALLOWED_MODULE_DIRS = new Set([
     'constants', 'controllers', 'dtos', 'entities', 'enums', 'helpers',
-    'interfaces', 'profiles', 'services', 'drivers', 'transitions', '_tests',
+    'interfaces', 'services',
 ]);
 
-export function validateNestStructure(rootDir: string): string[] {
+const ALLOWED_TEST_PARENT_DIRS = new Set(['helpers', 'services']);
+
+export function validateNestStructure(rootDir: string, extraModuleDirs: string[] = []): string[] {
     const srcDir = path.join(rootDir, 'src');
     if (!fs.existsSync(srcDir)) return ['Thiếu thư mục bắt buộc: src/'];
     const issues: string[] = [];
@@ -23,6 +25,7 @@
         }
     }
 
+    const allowedMod = new Set([...ALLOWED_MODULE_DIRS, ...extraModuleDirs]);
     const modulesDir = path.join(srcDir, 'modules');
     if (fs.existsSync(modulesDir)) {
         for (const mod of fs.readdirSync(modulesDir, { withFileTypes: true })) {
@@ -33,11 +36,28 @@
                 issues.push(`Thiếu file *.module.ts trong: src/modules/${mod.name}`);
             }
             for (const sub of subEntries) {
-                if (sub.isDirectory() && !ALLOWED_MODULE_DIRS.has(sub.name)) {
+                if (!sub.isDirectory()) continue;
+                if (sub.name === 'profiles') {
+                    issues.push(`Cấm thư mục profiles/ (đặt *.profile.ts ở root module): src/modules/${mod.name}/profiles`);
+                } else if (!allowedMod.has(sub.name)) {
                     issues.push(`Thư mục ngoài blueprint trong module: src/modules/${mod.name}/${sub.name}`);
                 }
+                const nestedTestDir = path.join(modPath, sub.name, '_tests');
+                if (fs.existsSync(nestedTestDir) && !ALLOWED_TEST_PARENT_DIRS.has(sub.name) && !extraModuleDirs.includes(sub.name)) {
+                    issues.push(`_tests/ không được phép đặt trong: src/modules/${mod.name}/${sub.name}/_tests`);
+                }
             }
         }
     }
     return issues;
 }
+
+if (process.argv[1]?.replace(/\\/g, '/').endsWith('only-one-nestjs-development/scripts/check-structure.ts')) {
+    const target = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
+    const issues = validateNestStructure(target);
+    if (issues.length === 0) {
+        console.log('OK: Cấu trúc NestJS đạt chuẩn Strict Blueprint.');
+        process.exit(0);
+    }
+    console.error(issues.map((i) => `- ${i}`).join('\n'));
+    process.exit(1);
+}
```

### 12. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/scripts/check-structure.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Chuẩn hóa theo `cii-tms-fe` 14 folder `src/`, cấm file phẳng cạnh `page.tsx`, khóa 7 subfolder route + FE `tests/` phân loại, thêm CLI entrypoint.
- **Target Symbols / AST Seams**: `validateNextStructure`.
- **Invariants**: Coi folder chứa `page.tsx`/`layout.tsx`/`route.ts` là route con hợp lệ.
- **Depends On**: `test/core/linter/skill-linter-parity.test.ts`.

> **Action**: Nâng cấp `validateNextStructure` theo đúng chuẩn `cii-tms-fe` và PM đã chốt.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/scripts/check-structure.ts
+++ b/assets/agents/skills/only-one-nextjs-development/scripts/check-structure.ts
@@ -2,35 +2,72 @@
 import path from 'node:path';
 
 const ALLOWED_SRC_DIRS = new Set([
     'app', 'components', 'config', 'constants', 'contexts', 'enums', 'hooks',
-    'interfaces', 'libs', 'providers', 'server', 'services', 'stores', 'styles',
-    'types', 'utilities',
+    'interfaces', 'providers', 'services', 'stores', 'styles', 'types', 'utils',
 ]);
-
-const ALLOWED_COMPONENT_DIRS = new Set([
-    'containers', 'custom-antd', 'display', 'feedback', 'forms', 'layout',
+const ALLOWED_ROUTE_SUBDIRS = new Set([
+    'enums', 'types', 'hooks', 'components', 'constants', 'contexts', 'utils',
 ]);
+const NEXT_ROUTE_FILES = new Set([
+    'page.tsx', 'page.ts', 'layout.tsx', 'layout.ts', 'loading.tsx', 'error.tsx',
+    'global-error.tsx', 'not-found.tsx', 'template.tsx', 'default.tsx', 'route.ts',
+]);
+
+function isRouteDir(dir: string): boolean {
+    return ['page.tsx', 'page.ts', 'layout.tsx', 'route.ts'].some((f) => fs.existsSync(path.join(dir, f)));
+}
+
+function scanAppDir(rootDir: string, dir: string, issues: string[]): void {
+    const entries = fs.readdirSync(dir, { withFileTypes: true });
+    const hasPage = fs.existsSync(path.join(dir, 'page.tsx')) || fs.existsSync(path.join(dir, 'page.ts'));
+    for (const entry of entries) {
+        const full = path.join(dir, entry.name);
+        const rel = path.relative(rootDir, full).replace(/\\/g, '/');
+        if (entry.isFile() && hasPage && !NEXT_ROUTE_FILES.has(entry.name)) {
+            issues.push(`Cấm đặt file phẳng cạnh page.tsx: ${rel}`);
+        } else if (entry.isDirectory()) {
+            if (entry.name.startsWith('(') || entry.name.startsWith('[') || isRouteDir(full)) {
+                scanAppDir(rootDir, full, issues);
+            } else if (hasPage && !ALLOWED_ROUTE_SUBDIRS.has(entry.name)) {
+                issues.push(`Thư mục ngoài allowlist 7 subfolder trong route: ${rel}`);
+            } else if (ALLOWED_ROUTE_SUBDIRS.has(entry.name) && !fs.existsSync(path.join(full, 'index.ts')) && !fs.existsSync(path.join(full, 'index.tsx'))) {
+                issues.push(`Thiếu index.ts trong subfolder route: ${rel}`);
+            }
+        }
+    }
+}
 
 export function validateNextStructure(rootDir: string): string[] {
     const srcDir = path.join(rootDir, 'src');
     if (!fs.existsSync(srcDir)) return ['Thiếu thư mục bắt buộc: src/'];
     const issues: string[] = [];
 
     if (fs.existsSync(path.join(srcDir, 'pages'))) {
         issues.push('Cấm dùng Pages Router (src/pages). Hãy dùng App Router (src/app).');
     }
     for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
         if (entry.isDirectory() && !ALLOWED_SRC_DIRS.has(entry.name) && entry.name !== 'pages') {
             issues.push(`Thư mục ngoài blueprint: src/${entry.name}`);
         }
     }
-
-    const componentsDir = path.join(srcDir, 'components');
-    if (fs.existsSync(componentsDir)) {
-        for (const sub of fs.readdirSync(componentsDir, { withFileTypes: true })) {
-            if (sub.isDirectory() && !ALLOWED_COMPONENT_DIRS.has(sub.name)) {
-                issues.push(`Thư mục ngoài blueprint trong components: src/components/${sub.name}`);
-            }
+    const appDir = path.join(srcDir, 'app');
+    if (fs.existsSync(appDir)) scanAppDir(rootDir, appDir, issues);
+    const testsDir = path.join(rootDir, 'tests');
+    if (fs.existsSync(testsDir)) {
+        for (const entry of fs.readdirSync(testsDir, { withFileTypes: true })) {
+            if (entry.isFile() && /\.(test|spec)\.[tj]sx?$/.test(entry.name)) {
+                issues.push(`Cấm đặt phẳng file test dưới tests/: tests/${entry.name}`);
+            }
         }
     }
     return issues;
 }
+
+if (process.argv[1]?.replace(/\\/g, '/').endsWith('only-one-nextjs-development/scripts/check-structure.ts')) {
+    const target = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
+    const issues = validateNextStructure(target);
+    if (issues.length === 0) {
+        console.log('OK: Cấu trúc Next.js đạt chuẩn Strict Blueprint.');
+        process.exit(0);
+    }
+    console.error(issues.map((i) => `- ${i}`).join('\n'));
+    process.exit(1);
+}
```

### 13. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/SKILL.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Khóa Placement Map toàn bộ `src/` (gồm `browserless`, `import-data`), 8 folder module, `*.profile.ts` ở root, `_tests/` allowlist, và quyền sửa `common/`.
- **Target Symbols / AST Seams**: `Deterministic ESLint Enforcement`, `Placement Map`.
- **Invariants**: Mọi rule ID tham chiếu đều có trong `manifest.json`; bỏ `opt-in` cho `blueprint-base-classes`.
- **Depends On**: `assets/devenv/linter/manifest.json`, `assets/agents/skills/only-one-nestjs-development/scripts/check-structure.ts`.

> **Action**: Cập nhật `SKILL.md` BE theo đúng Strict Blueprint `cii-tms-be`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/SKILL.md
+++ b/assets/agents/skills/only-one-nestjs-development/SKILL.md
@@ -11,10 +11,12 @@
 This skill enforces enterprise architectural standards, patterns, and reuse-first principles across NestJS backend services.
 
 ## Deterministic ESLint Enforcement (`assets/devenv/linter/combos.json` — `nestjs-api`)
-- `[ENFORCED BY ESLINT]`: `architecture/architectural-boundaries`, `architecture/directory-conventions`, `typescript/member-ordering`, `clean-code/async-safety`, `nestjs/layer-boundaries`, `nestjs/controller-conventions`, `nestjs/class-member-ordering`, `nestjs/dto-layout`, `nestjs/enum-conventions`, `nestjs/profile-conventions`, `nestjs/no-types-in-service`, `nestjs/no-hardcoded-exception-string`, opt-in `nestjs/blueprint-base-classes`. Run `/only-one-eslint-setup` to enable them.
-- `[REPO STRUCTURE GATE]`: Run `check-structure.ts` (`validateNestStructure`) before reporting completion. Stop and ask the user before creating any directory outside the Strict Blueprint allowlist (`src/{common,constant,database,decorators,exceptions,filters,guards,interceptors,interfaces,migrations,modules,shared,types}` and module `{constants,controllers,dtos,entities,enums,helpers,interfaces,profiles,services,_tests}`).
+- `[ENFORCED BY ESLINT]`: `architecture/architectural-boundaries`, `typescript/member-ordering`, `clean-code/async-safety`, `architecture/nestjs-structure`, `nestjs/layer-boundaries`, `nestjs/controller-conventions`, `nestjs/class-member-ordering`, `nestjs/dto-layout`, `nestjs/enum-conventions`, `nestjs/profile-conventions`, `nestjs/blueprint-base-classes`, `nestjs/no-types-in-service`, `nestjs/no-hardcoded-exception-string`, `tests/tests-folder-layout`. Run `/only-one-eslint-setup` to enable them.
+- `[REPO STRUCTURE GATE]`: Run `npx tsx scripts/check-structure.ts` before reporting completion. Stop and ask the user before creating any directory outside the Strict Blueprint allowlist.
+- **Placement Map (Sửa đúng chỗ, cấm đặt chỗ khác)**:
+  - Foundation (`src/`): `common/`, `constant/`, `database/`, `decorators/`, `exceptions/`, `filters/`, `guards/`, `interceptors/`, `interfaces/`, `shared/`, `types/` (trừ `migrations/` khỏi common catalog).
+  - Infrastructure modules (`src/modules/`): `auth`, `audit-log`, `user`, `setting`, `notification`, `queue`, `schedule`, `seed`, `websocket`, `worker`, `bull-board`, `browserless`, `import-data`.
+  - Feature module (`src/modules/<feature>/`): root files `<feature>.module.ts`, `<feature>.profile.ts` (**cấm** `profiles/`); 8 subfolder allowlist (`constants/{common,errors,pagination}/`, `controllers/`, `dtos/{requests,responses}/`, `entities/`, `enums/`, `helpers/`, `interfaces/`, `services/`); `_tests/` chỉ đặt trong `services/`, `helpers/` và folder nghiệp vụ cấu hình thêm.
+  - **Quyền sửa `common/` / `shared/`**: Được sửa/mở rộng tại đúng chỗ khi yêu cầu hệ thống cần (tương thích ngược, cấm copy-paste sang feature module).
 - **AutoMapper Mandate**: Keep `*.profile.ts` extending `AutomapperProfile` (`@automapper/nestjs`, `@automapper/core`, `@automapper/classes`) — never put DB/ORM calls inside profiles.
 - **Enforcement Priority**: ESLint plugin rules (`'error'`) → ESLint custom rules → `check-structure.ts` → this skill (only rules ESLint cannot check).
```

### 14. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/SKILL.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Chuyển sang chuẩn `cii-tms-fe` 14 folder (bỏ `components/` khỏi common catalog), khóa 7 route subfolder, FE `tests/` phân loại, và quyền sửa `common/`/shared utils.
- **Target Symbols / AST Seams**: `Deterministic ESLint Enforcement`, `Placement Map`.
- **Invariants**: Mọi rule ID tham chiếu đều có trong `manifest.json`.
- **Depends On**: `assets/devenv/linter/manifest.json`, `assets/agents/skills/only-one-nextjs-development/scripts/check-structure.ts`.

> **Action**: Cập nhật `SKILL.md` FE theo đúng Strict Blueprint `cii-tms-fe`.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/SKILL.md
+++ b/assets/agents/skills/only-one-nextjs-development/SKILL.md
@@ -11,10 +11,12 @@
 This skill provides comprehensive frontend engineering guidelines, React patterns, and reuse-first principles for Next.js applications.
 
 ## Deterministic ESLint Enforcement (`assets/devenv/linter/combos.json` — `nextjs-app` / `reactjs-spa`)
-- `[ENFORCED BY ESLINT]`: `architecture/architectural-boundaries`, `architecture/directory-conventions`, `typescript/member-ordering`, `typescript/no-inline-object-type`, `typescript/no-type-alias`, `clean-code/async-safety`, `reactjs/declaration-order`, `reactjs/type-conventions`, `reactjs/no-raw-fetch-in-ui`, `reactjs/jsx-spacing`, opt-in `reactjs/no-manual-memo`, `nextjs/app-router-conventions`, `nextjs/client-boundary`, `nextjs/no-default-export-in-components`, `nextjs/barrel-imports`, `nextjs/types-per-entity`, `design-system/no-raw-ui-primitives`, `design-system/no-raw-html-elements`, `design-system/strict-design-tokens`, `i18n/strict-i18n`. Run `/only-one-eslint-setup` to enable them.
-- `[REPO STRUCTURE GATE]`: Run `check-structure.ts` (`validateNextStructure`) before reporting completion. Stop and ask the user before creating any directory outside the Strict Blueprint allowlist (`src/{app,components,config,constants,contexts,enums,hooks,interfaces,libs,providers,server,services,stores,styles,types,utilities}` and `src/components/{containers,custom-antd,display,feedback,forms,layout}`). Never create `src/pages/`.
-- **Strict Stack**: Next.js App Router, React 19, Refine v5, Ant Design v5 (wrapped in `custom-antd/`), Tailwind CSS, Zustand v5, `next-intl` (no `next-i18next`), Axios.
+- `[ENFORCED BY ESLINT]`: `architecture/architectural-boundaries`, `typescript/member-ordering`, `typescript/no-inline-object-type`, `typescript/no-type-alias`, `clean-code/async-safety`, `reactjs/declaration-order`, `reactjs/type-conventions`, `reactjs/no-raw-fetch-in-ui`, `reactjs/jsx-spacing`, opt-in `reactjs/no-manual-memo`, `architecture/nextjs-structure`, `nextjs/app-router-conventions`, `nextjs/client-boundary`, `nextjs/no-default-export-in-components`, `nextjs/barrel-imports`, `nextjs/types-per-entity`, `design-system/no-raw-ui-primitives`, `design-system/no-raw-html-elements`, `design-system/strict-design-tokens`, `i18n/strict-i18n`, `tests/tests-folder-layout`. Run `/only-one-eslint-setup` to enable them.
+- `[REPO STRUCTURE GATE]`: Run `npx tsx scripts/check-structure.ts` before reporting completion. Stop and ask the user before creating any directory outside the Strict Blueprint allowlist.
+- **Placement Map (Sửa đúng chỗ, cấm đặt chỗ khác)**:
+  - `src/` (14 folder chuẩn `cii-tms-fe`): `app/`, `config/`, `constants/`, `contexts/main/`, `enums/`, `hooks/{api,common}/`, `interfaces/`, `providers/{app,refine}/`, `services/`, `stores/`, `styles/`, `types/`, `utils/{api,auth,data,form,format,logger,navigation,notification,server,theme}/`, và `components/` (không mô tả chi tiết vào common catalog).
+  - **Route App Router (`src/app/**`)**: **Cấm tuyệt đối file phẳng cạnh `page.tsx`**; chỉ dùng 7 subfolder (`enums`, `types`, `hooks`, `components`, `constants`, `contexts`, `utils`) hoặc route con; mỗi subfolder bắt buộc có `index.ts` re-export.
+  - **FE `tests/`**: Cấm đặt phẳng file test trực tiếp dưới `tests/`; bắt buộc phân loại (`components`, `hooks`, `utils`, `services`, `stores`, `pages`, `e2e`).
+  - **Quyền sửa tầng dùng chung**: Được sửa/mở rộng tại đúng chỗ khi yêu cầu hệ thống cần (tương thích ngược, cấm copy-paste vào route folder).
+- **Strict Stack**: Next.js App Router, React 19, Refine v5, Ant Design v5, Tailwind CSS, Zustand v5, Axios, dayjs, lodash.
 - **Enforcement Priority**: ESLint plugin rules (`'error'`) → ESLint custom rules → `check-structure.ts` → this skill (only rules ESLint cannot check).
```

### 15. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/nestjs-architecture.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Chuẩn hóa kiến trúc tổng thể NestJS theo `cii-tms-be` (11 folder nền + 8 subfolder module + `browserless`, `import-data`).
- **Target Symbols / AST Seams**: Module Layout & Foundation Map.
- **Invariants**: Không chứa từ khóa MikroORM hoặc `profiles/`.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`.

> **Action**: Viết lại cấu trúc chuẩn BE theo `cii-tms-be`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/nestjs-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/nestjs-architecture.md
@@ -1,6 +1,12 @@
 # NestJS Feature Module Architecture (`cii-tms-be` Blueprint)
 
-## Module Layout
+## Placement Map (Sửa đúng chỗ, cấm đặt chỗ khác)
+- **Foundation (`src/`)**: `common/`, `constant/`, `database/`, `decorators/`, `exceptions/`, `filters/`, `guards/`, `interceptors/`, `interfaces/`, `shared/`, `types/`.
+- **Infrastructure Modules (`src/modules/`)**: `auth`, `audit-log`, `user`, `setting`, `notification`, `queue`, `schedule`, `seed`, `websocket`, `worker`, `bull-board`, `browserless`, `import-data`.
+- **Feature Module (`src/modules/<feature>/`)**:
+  - Root files: `<feature>.module.ts`, `<feature>.profile.ts` (**cấm** thư mục `profiles/`).
+  - 8 Subfolders: `constants/{common,errors,pagination}/`, `controllers/`, `dtos/{requests,responses}/`, `entities/`, `enums/`, `helpers/`, `interfaces/`, `services/`.
+  - `_tests/`: Chỉ đặt trong `services/`, `helpers/` và folder nghiệp vụ được cấu hình thêm.
```

### 16. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/controller-architecture.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đồng bộ `BaseController`, `@Access`, decorator REST custom (`@/decorators`), trả DTO trực tiếp (interceptor bọc response).
- **Target Symbols / AST Seams**: Code Example & Guidelines.
- **Invariants**: Dẫn chiếu `nestjs/controller-conventions`, `nestjs/blueprint-base-classes`, `nestjs/layer-boundaries`.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`.

> **Action**: Cập nhật ví dụ và hướng dẫn Controller chuẩn `cii-tms-be`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/controller-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/controller-architecture.md
@@ -1,4 +1,6 @@
 # Controller Architecture (`cii-tms-be` Blueprint)
+
+> **Enforced by ESLint**: `nestjs/controller-conventions`, `nestjs/blueprint-base-classes`, `nestjs/layer-boundaries`. Ưu tiên `@Access` và custom HTTP decorators (`@Get`, `@Post`, ...) từ `@/decorators`; chỉ dùng decorator mặc định `@nestjs/common` khi dự án chưa xây dựng.
```

### 17. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/service-architecture.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Loại bỏ MikroORM `EntityManager`/`EntityRepository` → TypeORM `Repository<T>` + `BaseService` + `AppException`.
- **Target Symbols / AST Seams**: Code Example & Constructor DI.
- **Invariants**: Zero từ khóa `EntityManager`, `EntityRepository`, `_em.flush`.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`.

> **Action**: Chuẩn hóa `service-architecture.md` sang TypeORM `Repository<T>` + `BaseService` + `AppException`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/service-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/service-architecture.md
@@ -1,4 +1,6 @@
 # Service Architecture (TypeORM + `BaseService`)
+
+> **Enforced by ESLint**: `nestjs/layer-boundaries`, `nestjs/class-member-ordering`, `nestjs/no-types-in-service`, `nestjs/no-hardcoded-exception-string`, `nestjs/blueprint-base-classes`. Inject TypeORM `Repository<T>` + `Mapper` + `LoggerService`; gọi `throw new AppException(FeatureError.*)` từ `constants/errors/`.
```

### 18. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Xóa sạch phần MikroORM còn sót (`deleteRule`, `new Collection`, `owner: true`, `isInitialized`).
- **Target Symbols / AST Seams**: Relation Invariants.
- **Invariants**: Zero từ khóa drift; giữ `@AutoMap()` trên scalar fields.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`.

> **Action**: Viết lại Relation Invariants sang TypeORM thuần (`onDelete`, `relations`, array `items?: ChildEntity[]`).

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md
@@ -26,20 +26,18 @@
   @AutoMap()
   enabled = true;
 
-  // ManyToOne (Owning Side): Stores FK category_id in the features table
-  @ManyToOne(() => CategoryEntity, { nullable: true, deleteRule: 'set null' })
+  @ManyToOne(() => CategoryEntity, { nullable: true, onDelete: 'SET NULL' })
   category?: CategoryEntity;
 
   @AutoMap()
   get categoryId(): string | undefined {
     return this.category?.id;
   }
 
-  // OneToMany (Inverse Side): Collection of items belonging to this feature
-  @OneToMany(() => FeatureItemEntity, (item) => item.feature, {
-    orphanRemoval: true,
-  })
-  items = new Collection<FeatureItemEntity>(this);
+  @OneToMany(() => FeatureItemEntity, (item) => item.feature)
+  items?: FeatureItemEntity[];
 }
 ```

### 19. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Khóa vị trí root module `src/modules/<feature>/<feature>.profile.ts` (cấm `profiles/`).
- **Target Symbols / AST Seams**: Location.
- **Invariants**: Khớp `nestjs/profile-conventions` và `architecture/directory-conventions`.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`.

> **Action**: Sửa Location từ `profiles/<feature>.profile.ts` thành root module `<feature>.profile.ts`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md
@@ -4,7 +4,7 @@
 
 AutoMapper Profiles register centralized mapping configurations between Request DTOs, Entities, and Response DTOs. The Profile defines **data shaping**, while the Service dictates **which relations to populate**.
 
-- **Location**: `src/modules/<feature>/profiles/<feature>.profile.ts`
+- **Location**: `src/modules/<feature>/<feature>.profile.ts` *(đặt ở root module, **cấm** thư mục `profiles/`; kiểm soát bởi `nestjs/profile-conventions` và `architecture/directory-conventions`)*
```

### 20. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/request-dto-architecture.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đồng bộ naming `*.request.dto.ts` và dẫn chiếu `nestjs/dto-layout`, `nestjs/layer-boundaries`.
- **Target Symbols / AST Seams**: Location & Rules.
- **Invariants**: Zero DB coupling; ưu tiên custom field/validation decorators từ `@/decorators`.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`.

> **Action**: Chuẩn hóa header và location cho Request DTO.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/request-dto-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/request-dto-architecture.md
@@ -1,2 +1,4 @@
 # Request DTO Architecture
+
+> **Location**: `src/modules/<feature>/dtos/requests/*.request.dto.ts`. **Enforced by ESLint**: `nestjs/dto-layout`, `nestjs/layer-boundaries`, `typescript/member-ordering`. Ưu tiên custom decorators từ `@/decorators/{field,transform,validation}/`.
```

### 21. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/response-dto-architecture.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đồng bộ naming `*.response.dto.ts` và `AbstractDto`.
- **Target Symbols / AST Seams**: Location & Rules.
- **Invariants**: Không expose password/secret; kế thừa `AbstractDto` từ `@/common/dto`.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`.

> **Action**: Chuẩn hóa header và location cho Response DTO.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/response-dto-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/response-dto-architecture.md
@@ -1,2 +1,4 @@
 # Response DTO Architecture
+
+> **Location**: `src/modules/<feature>/dtos/responses/*.response.dto.ts`. Kế thừa `AbstractDto` từ `@/common/dto`. **Enforced by ESLint**: `nestjs/dto-layout`, `nestjs/layer-boundaries`.
```

### 22. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/enum-architecture.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Dẫn chiếu `nestjs/enum-conventions` và `src/common/enums/`.
- **Target Symbols / AST Seams**: Header.
- **Invariants**: Enum explicit string literal, tái sử dụng `src/common/enums/` trước khi tạo mới.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`.

> **Action**: Bổ sung dẫn chiếu ESLint và common reuse.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/enum-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/enum-architecture.md
@@ -1,2 +1,4 @@
 # Enum Architecture
+
+> **Location**: `src/modules/<feature>/enums/*.enum.ts` (hoặc `src/common/enums/` cho enum dùng chung). **Enforced by ESLint**: `nestjs/enum-conventions`, `architecture/directory-conventions`.
```

### 23. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/helper-architecture.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Loại bỏ tham chiếu `src/utils/` cũ, đồng bộ `src/shared/helpers/` & `src/modules/<feature>/helpers/`.
- **Target Symbols / AST Seams**: Header & Location.
- **Invariants**: Kiểm tra `src/shared/helpers/` trước khi tạo helper mới.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`.

> **Action**: Chuẩn hóa location và quy tắc tái sử dụng helper BE.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/helper-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/helper-architecture.md
@@ -1,2 +1,4 @@
 # Helper Architecture
+
+> **Location**: `src/modules/<feature>/helpers/*.helper.ts` hoặc `src/shared/helpers/` (được sửa/mở rộng khi hệ thống cần). Unit test đặt trong `helpers/_tests/`.
```

### 24. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/test-architecture.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Khóa `_tests/` chỉ cho `services/`, `helpers/` và folder nghiệp vụ cấu hình thêm.
- **Target Symbols / AST Seams**: Header & Rules.
- **Invariants**: Cấm `_tests/` trong `controllers/`, `dtos/`, `entities/`, `enums/`, `constants/`, `interfaces/`.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`.

> **Action**: Chuẩn hóa quy tắc đặt `_tests/` và dẫn chiếu `tests/tests-folder-layout`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/test-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/test-architecture.md
@@ -1,2 +1,4 @@
 # Test Architecture (NestJS Jest)
+
+> **Enforced by ESLint**: `tests/tests-folder-layout`, `tests/no-trivial-assertions`, `tests/user-story-structure`. Thư mục `_tests/` **chỉ** được phép đặt trong `services/`, `helpers/` và các folder nghiệp vụ được cấu hình thêm.
```

### 25. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/composition-shared-architecture.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đồng bộ danh mục `src/` nền (`common`, `constant`, `database`, `decorators`, `exceptions`, `filters`, `guards`, `interceptors`, `interfaces`, `shared`, `types`) và module hạ tầng gồm `browserless`, `import-data`.
- **Target Symbols / AST Seams**: Shared Inventory & Modification Rule.
- **Invariants**: Ghi rõ quyền sửa `common/`/`shared/` khi hệ thống cần.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`.

> **Action**: Cập nhật bản đồ shared BE theo `cii-tms-be`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/composition-shared-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/composition-shared-architecture.md
@@ -1,2 +1,6 @@
 # Composition & Shared Architecture (`cii-tms-be`)
+
+> **Foundation Folders (`src/`)**: `common/`, `constant/`, `database/`, `decorators/`, `exceptions/`, `filters/`, `guards/`, `interceptors/`, `interfaces/`, `shared/`, `types/`.
+> **Infrastructure Modules (`src/modules/`)**: `auth`, `audit-log`, `user`, `setting`, `notification`, `queue`, `schedule`, `seed`, `websocket`, `worker`, `bull-board`, `browserless`, `import-data`.
+> **Modification Rule**: Được sửa/mở rộng tại đúng chỗ khi yêu cầu hệ thống cần (giữ tương thích ngược, cấm copy-paste vào module nghiệp vụ). **Enforced by ESLint**: `nestjs/layer-boundaries`.
```

### 26. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/references/app-and-pages-router.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Khóa App Router 100%, cấm `src/pages/`, dẫn chiếu `nextjs/app-router-conventions` và `nextjs/client-boundary`.
- **Target Symbols / AST Seams**: Header & Router Rules.
- **Invariants**: Zero tham chiếu Pages Router cho code mới.
- **Depends On**: `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Chuẩn hóa sang Next.js App Router thuần.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/references/app-and-pages-router.md
+++ b/assets/agents/skills/only-one-nextjs-development/references/app-and-pages-router.md
@@ -1,2 +1,4 @@
 # Next.js App Router Architecture
+
+> **Strict Blueprint**: Chỉ dùng App Router (`src/app/`), **cấm** Pages Router (`src/pages/`). **Enforced by ESLint**: `nextjs/app-router-conventions`, `nextjs/client-boundary`.
```

### 27. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/references/page-architecture.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Gỡ 18 drift hits (`src/pages/`, `antd/es/`, `ListWrapper`, `next-i18next`, `useTranslation`, `API_ENDPOINT`). Khóa cấm file phẳng cạnh `page.tsx`, chỉ 7 subfolder có `index.ts`.
- **Target Symbols / AST Seams**: Route Structure & Data Table.
- **Invariants**: Zero drift terms.
- **Depends On**: `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Viết lại cấu trúc page theo App Router `src/app/(root)/<group>/<resource>/page.tsx` và 7 subfolder bắt buộc.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/references/page-architecture.md
+++ b/assets/agents/skills/only-one-nextjs-development/references/page-architecture.md
@@ -1,4 +1,9 @@
 # Page Architecture (Next.js App Router Blueprint)
+
+> **Strict Route Layout**: Cạnh `page.tsx` **không bao giờ** đặt file phẳng (chỉ giữ file đặc biệt của Next.js). Mọi code còn lại đặt trong **7 subfolder allowlist**: `enums/`, `types/`, `hooks/`, `components/`, `constants/`, `contexts/`, `utils/` (hoặc route con). Mỗi subfolder bắt buộc có `index.ts` re-export.
+> **Enforced by ESLint**: `nextjs/app-router-conventions`, `nextjs/client-boundary`, `reactjs/declaration-order`, `design-system/no-raw-ui-primitives`.
```

### 28. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/references/component-architecture.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đổi `*Props` sang `I<Name>Props` khớp `reactjs/type-conventions`; bỏ drift `OrderDetailDrawerProps`.
- **Target Symbols / AST Seams**: Props Naming & Location.
- **Invariants**: Zero drift terms; không đưa chi tiết `components/` vào common catalog.
- **Depends On**: `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Chuẩn hóa `I<Name>Props` và dẫn chiếu ESLint.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/references/component-architecture.md
+++ b/assets/agents/skills/only-one-nextjs-development/references/component-architecture.md
@@ -1,2 +1,4 @@
 # Component Architecture
+
+> **Enforced by ESLint**: `reactjs/type-conventions` (`type I<Name>Props = { ... }`), `reactjs/declaration-order`, `nextjs/no-default-export-in-components`, `typescript/member-ordering`.
```

### 29. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/references/refine-hooks.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Gỡ 12 drift hits (`src/pages/`, `API_ENDPOINT`, `AbstractRecord`, `ListWrapper`). Đồng bộ Refine v5 + `src/hooks/{api,common}/`.
- **Target Symbols / AST Seams**: Hooks Placement & Usage.
- **Invariants**: Zero drift terms.
- **Depends On**: `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Chuẩn hóa header và location cho hooks (`src/hooks/api/`, `src/hooks/common/`).

```diff
--- a/assets/agents/skills/only-one-nextjs-development/references/refine-hooks.md
+++ b/assets/agents/skills/only-one-nextjs-development/references/refine-hooks.md
@@ -1,2 +1,4 @@
 # Refine v5 & Custom Hooks Architecture
+
+> **Placement Map**: Hook API đặt tại `src/hooks/api/`; hook dùng chung đặt tại `src/hooks/common/`; hook riêng route đặt tại `src/app/.../hooks/` (có `index.ts`). **Enforced by ESLint**: `reactjs/no-raw-fetch-in-ui`.
```

### 30. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/references/types-and-contracts.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Gỡ 12 drift hits (`AbstractRecord` → `BaseRecord`, `*Props` → `I<Name>Props`). Khóa placement `src/types/`, `src/interfaces/`, `src/enums/`.
- **Target Symbols / AST Seams**: Types Placement.
- **Invariants**: Zero drift terms; dẫn chiếu `nextjs/types-per-entity` và `typescript/no-inline-object-type`.
- **Depends On**: `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Chuẩn hóa placement map cho types, interfaces, enums.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/references/types-and-contracts.md
+++ b/assets/agents/skills/only-one-nextjs-development/references/types-and-contracts.md
@@ -1,2 +1,4 @@
 # Types, Interfaces & Contracts Architecture
+
+> **Placement Map**: Dùng chung đặt tại `src/types/`, `src/interfaces/`, `src/enums/`. Riêng route đặt tại `src/app/.../types/` và `src/app/.../enums/` (có `index.ts`). Dùng `BaseRecord` từ `@refinedev/core`. **Enforced by ESLint**: `reactjs/type-conventions`, `nextjs/types-per-entity`, `typescript/no-inline-object-type`, `typescript/member-ordering`.
```

### 31. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/references/utils-and-helpers.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Chuẩn hóa 10 subfolder của `src/utils/` theo `cii-tms-fe` (`api`, `auth`, `data`, `form`, `format`, `logger`, `navigation`, `notification`, `server`, `theme`).
- **Target Symbols / AST Seams**: Utils Placement.
- **Invariants**: Không tách `utilities/` + `libs/`.
- **Depends On**: `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Chuẩn hóa `utils-and-helpers.md` theo 10 subfolder `src/utils/` của `cii-tms-fe`.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/references/utils-and-helpers.md
+++ b/assets/agents/skills/only-one-nextjs-development/references/utils-and-helpers.md
@@ -1,2 +1,4 @@
 # Utils & Helpers Architecture (`cii-tms-fe`)
+
+> **Placement Map (`src/utils/`)**: `api/`, `auth/`, `data/`, `form/`, `format/`, `logger/`, `navigation/`, `notification/`, `server/`, `theme/`. Helper riêng của route đặt tại `src/app/.../utils/` (có `index.ts`). Được sửa/mở rộng tại đúng chỗ khi hệ thống cần.
```

### 32. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/references/i18n-and-constants.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Xóa drift `next-i18next`, khóa `src/config/`, `src/constants/`, `src/enums/`.
- **Target Symbols / AST Seams**: Placement & i18n.
- **Invariants**: Zero `next-i18next`; dẫn chiếu `i18n/strict-i18n`.
- **Depends On**: `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Chuẩn hóa placement map cho config/constants/enums và `next-intl`.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/references/i18n-and-constants.md
+++ b/assets/agents/skills/only-one-nextjs-development/references/i18n-and-constants.md
@@ -1,2 +1,4 @@
 # Constants, Config & i18n Architecture
+
+> **Placement Map**: Cấu hình app đặt tại `src/config/`; hằng số dùng chung đặt tại `src/constants/`; enum dùng chung đặt tại `src/enums/`; hằng số riêng route đặt tại `src/app/.../constants/` (chỉ chứa giá trị, cấm hàm). Nếu dự án bật i18n, dùng `next-intl` (cấm `next-i18next`).
```

### 33. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/references/react-state-and-hooks.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đồng bộ Zustand v5 (`src/stores/`), Context (`src/contexts/main/`), và React Compiler (không ép manual `useMemo`/`useCallback`).
- **Target Symbols / AST Seams**: State & Memoization.
- **Invariants**: Dẫn chiếu `reactjs/declaration-order` và opt-in `reactjs/no-manual-memo`.
- **Depends On**: `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Cập nhật hướng dẫn state/hooks tương thích React Compiler và `cii-tms-fe`.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/references/react-state-and-hooks.md
+++ b/assets/agents/skills/only-one-nextjs-development/references/react-state-and-hooks.md
@@ -1,2 +1,4 @@
 # React State, Stores & Hooks Architecture
+
+> **Placement Map**: Zustand stores tại `src/stores/`; global context tại `src/contexts/main/`; providers tại `src/providers/{app,refine}/`. Khi dự án bật React Compiler, ưu tiên để compiler tự tối ưu (opt-in `reactjs/no-manual-memo`).
```

### 34. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/references/ui-ux-guidelines.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Gỡ drift `antd/es/`, dẫn chiếu `design-system/*`, `reactjs/icon-button-a11y`.
- **Target Symbols / AST Seams**: Antd & Styling.
- **Invariants**: Zero `antd/es/`.
- **Depends On**: `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Cập nhật dẫn chiếu design-system ESLint rules.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/references/ui-ux-guidelines.md
+++ b/assets/agents/skills/only-one-nextjs-development/references/ui-ux-guidelines.md
@@ -1,2 +1,4 @@
 # UI/UX & Design System Guidelines
+
+> **Enforced by ESLint**: `design-system/no-raw-html-elements`, `design-system/no-raw-ui-primitives`, `design-system/strict-design-tokens`, `reactjs/icon-button-a11y`. Style global đặt tại `src/styles/`.
```

### 35. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/references/next-cache-and-performance.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Dẫn chiếu `nextjs/client-boundary` và nhắc React Server Components mặc định.
- **Target Symbols / AST Seams**: Header.
- **Invariants**: Zero drift terms.
- **Depends On**: `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Đồng bộ dẫn chiếu ESLint boundary.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/references/next-cache-and-performance.md
+++ b/assets/agents/skills/only-one-nextjs-development/references/next-cache-and-performance.md
@@ -1,2 +1,4 @@
 # Next.js Cache & Performance
+
+> **Enforced by ESLint**: `nextjs/client-boundary` (giữ module là Server Component trừ khi thực sự cần client signals).
```

### 36. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/references/next-runtime-dev-loop.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Bổ sung bước chạy `check-structure.ts` và ESLint trong vòng kiểm chứng FE.
- **Target Symbols / AST Seams**: Verification Loop.
- **Invariants**: Không bỏ qua kiểm tra FE `tests/` phân loại.
- **Depends On**: `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Bổ sung lệnh `check-structure.ts` vào dev loop.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/references/next-runtime-dev-loop.md
+++ b/assets/agents/skills/only-one-nextjs-development/references/next-runtime-dev-loop.md
@@ -1,2 +1,4 @@
 # Next.js Runtime Dev Loop & Verification
+
+> **Structure Gate**: Chạy `npx tsx scripts/check-structure.ts` + ESLint sau mỗi lần thay đổi route hoặc tạo file mới. File test FE phải nằm trong thư mục con phân loại dưới `tests/` (`components`, `hooks`, `utils`, `services`, `stores`, `pages`, `e2e`).
```

### 37. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/references/code-review-guidelines.md`
- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Dẫn chiếu đầy đủ ESLint gate + FE Placement Map + FE `tests/` phân loại khi review.
- **Target Symbols / AST Seams**: Review Checklist.
- **Invariants**: Không lặp lại chi tiết ESLint đã cưỡng chế.
- **Depends On**: `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Thêm gate kiểm tra Placement Map & FE `tests/` phân loại vào review checklist.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/references/code-review-guidelines.md
+++ b/assets/agents/skills/only-one-nextjs-development/references/code-review-guidelines.md
@@ -1,2 +1,4 @@
 # Frontend Code Review Guidelines
+
+> **Gate bắt buộc**: Kiểm tra `check-structure.ts` PASS, ESLint PASS (`nextjs/app-router-conventions`, `nextjs/client-boundary`, `tests/tests-folder-layout`), đúng Placement Map 14 folder `cii-tms-fe`, và không đặt file phẳng cạnh `page.tsx` hoặc dưới `tests/`.
```

### 38. `[MODIFY]` `assets/agents/skills/index.ts`
- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Nâng version `only-one-nestjs-development` và `only-one-nextjs-development` lên `0.0.6`.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Không đổi `name` hoặc `sourceType`.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`, `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Tăng version 2 skill từ `0.0.5` lên `0.0.6`.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -286,12 +286,12 @@
     },
     {
         name: 'only-one-nestjs-development',
-        version: '0.0.5',
+        version: '0.0.6',
         description: 'Use for NestJS development with selectively loaded architecture references.',
         sourceType: 'local',
     },
     {
         name: 'only-one-nextjs-development',
-        version: '0.0.5',
+        version: '0.0.6',
         description: 'Use for Next.js and React development with selectively loaded references.',
         sourceType: 'local',
     },
```

### 41. `[MODIFY]` `assets/devenv/linter/index.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Thay thế import và export `directory-conventions` bằng `nestjs-structure` và `nextjs-structure`.
- **Target Symbols / AST Seams**: `customRulesPlugin.rules`.
- **Invariants**: Đồng bộ 38 rules với `manifest.json`.
- **Depends On**: `assets/devenv/linter/rules/architecture/nestjs-structure.js`, `assets/devenv/linter/rules/architecture/nextjs-structure.js`.

> **Action**: Đăng ký `nestjs-structure` và `nextjs-structure`, gỡ `directory-conventions`.

### 42. `[MODIFY]` `assets/devenv/linter/rules/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đồng bộ tài liệu rule count (37 → 38), bỏ nhãn opt-in ở `nestjs/blueprint-base-classes`, thay `directory-conventions` bằng `nestjs-structure` & `nextjs-structure`.
- **Target Symbols / AST Seams**: Rule Reference Table.
- **Invariants**: Mọi rule name trong `manifest.json` đều có mặt trong `rules/README.md`.
- **Depends On**: `assets/devenv/linter/manifest.json`.

> **Action**: Cập nhật tài liệu tổng hợp custom rules.
