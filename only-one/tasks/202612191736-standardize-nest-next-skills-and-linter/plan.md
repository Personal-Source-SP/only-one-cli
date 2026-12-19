---
status: planned
slug: standardize-nest-next-skills-and-linter
created_at: 2026-12-19T10:44:00.000Z
started_at: ~
completed_at: ~
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Standardize NestJS and Next.js Skills with Strict Blueprint and Consolidated Linter

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/standardize-nest-next-skills-and-linter` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/devenv/linter/
├── index.js                                        [MODIFY] Đăng ký 4 rule hợp nhất + 2 rule Strict Blueprint mới, gỡ 12 rule cũ
├── manifest.json                                   [MODIFY] 43 -> 37 rules (11 groups), 100% defaultSeverity: "error"
├── presets/
│   └── nextjs.js                                   [MODIFY] v1.3.0: thêm plugin guard cấm next-i18next
└── rules/
    ├── README.md                                   [MODIFY] Cập nhật tài liệu 37 rules (gỡ 12, thêm 6)
    ├── nestjs/
    │   ├── layer-boundaries.js                     [NEW] Hợp nhất 4 rule boundary NestJS
    │   ├── controller-conventions.js               [NEW] Hợp nhất controller-structure + controller-response
    │   ├── profile-conventions.js                  [NEW] AutoMapper profile hygiene (*.profile.ts)
    │   ├── blueprint-base-classes.js               [NEW] Opt-in Strict Blueprint base class & @Access/@Auth guard
    │   ├── no-db-in-controller.js                  [DELETE] Đã hợp nhất vào layer-boundaries.js
    │   ├── no-http-in-service.js                   [DELETE] Đã hợp nhất vào layer-boundaries.js
    │   ├── no-db-coupling-in-dto.js                [DELETE] Đã hợp nhất vào layer-boundaries.js
    │   ├── no-entity-in-shared.js                  [DELETE] Đã hợp nhất vào layer-boundaries.js
    │   ├── controller-structure.js                 [DELETE] Đã hợp nhất vào controller-conventions.js
    │   └── controller-response.js                  [DELETE] Đã hợp nhất vào controller-conventions.js
    └── nextjs/
        ├── client-boundary.js                      [NEW] Hợp nhất no-server-import-in-client + no-unnecessary-use-client
        ├── app-router-conventions.js               [NEW] Hợp nhất app-colocation + app-parts + no-wrapper-page + page-file-isolation
        ├── no-server-import-in-client.js           [DELETE] Đã hợp nhất vào client-boundary.js
        ├── no-unnecessary-use-client.js            [DELETE] Đã hợp nhất vào client-boundary.js
        ├── app-colocation.js                       [DELETE] Đã hợp nhất vào app-router-conventions.js
        ├── app-parts.js                            [DELETE] Đã hợp nhất vào app-router-conventions.js
        ├── no-wrapper-page.js                      [DELETE] Đã hợp nhất vào app-router-conventions.js
        └── page-file-isolation.js                  [DELETE] Đã hợp nhất vào app-router-conventions.js

assets/agents/skills/
├── index.ts                                        [MODIFY] Nâng version BE/FE skill lên 0.0.5
├── only-one-nestjs-development/
│   ├── SKILL.md                                    [MODIFY] Strict Blueprint + Hard-Stop Gate + AutoMapper + dẫn chiếu ESLint
│   ├── references/
│   │   ├── entity-architecture.md                  [MODIFY] Sửa rò rỉ MikroORM sang TypeORM chuẩn cii-tms-be
│   │   └── mapping-profile-architecture.md         [MODIFY] Bỏ MikroORM wrap(), chuẩn AutoMapper + TypeORM
│   └── scripts/
│       └── check-structure.ts                      [NEW] Validator read-only cấp độ repo cho NestJS
└── only-one-nextjs-development/
    ├── SKILL.md                                    [MODIFY] Strict Blueprint App Router + Refine v5 + Antd v5 + dẫn chiếu ESLint
    └── scripts/
        └── check-structure.ts                      [NEW] Validator read-only cấp độ repo cho Next.js

test/core/linter/
├── rules/
│   ├── consolidated-layer-and-blueprint.test.ts    [NEW] RuleTester cho 6 rule hợp nhất & mới
│   ├── nextjs-new-rules.test.ts                    [MODIFY] Chuyển sang app-router-conventions
│   └── no-unnecessary-use-client.test.ts           [MODIFY] Chuyển sang client-boundary
├── skill-linter-parity.test.ts                     [NEW] Parity test giữa 2 SKILL.md, manifest.json & 2 validator
├── consolidated-rules.test.ts                      [MODIFY] Cập nhật tổng 37 rules & danh sách removedIds
├── grouped-rules.test.ts                           [MODIFY] Chuyển sang layer-boundaries & client-boundary
└── sync.test.ts                                    [MODIFY] Cập nhật rule ID mẫu từ no-db-in-controller -> layer-boundaries
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Linter Rule ESM Format | `assets/devenv/linter/rules/nestjs/controller-structure.js:46` | Export cả named (`*Rule`) và `default`, `meta.schema` strict, `additionalProperties: false` |
| Manifest & Dynamic Sync | `assets/devenv/linter/manifest.json:1` | `sync.ts` nạp động từ `manifest.json`; không hardcode rule ID trong `src/core/linter/sync.ts` |
| Rule README Invariant | `test/core/linter/consolidated-rules.test.ts:90` | `rules/README.md` phải chứa mọi `ruleName` có trong `manifest.json` |
| Preset Severity | `test/core/linter/consolidated-rules.test.ts:83` | 100% rule trong `presets/*.js` và `manifest.json` phải ở mức `'error'` |
| AutoMapper Pattern | `cii-tms-be/src/modules/user/user.profile.ts:13` | `*.profile.ts` kế thừa `AutomapperProfile` + `@InjectMapper()` |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Hợp nhất 12 rule nhỏ thành 4 rule gắn kết (`nestjs` & `nextjs`) [MODIFY]
- **User Story**: As a maintainer, I want fragmented micro-rules consolidated into 4 cohesive rules so that linting stays strict with fewer files to maintain.
- **Before**: 12 file rule nhỏ rời rạc (`no-db-in-controller`, `no-http-in-service`, `no-db-coupling-in-dto`, `no-entity-in-shared`, `controller-structure`, `controller-response`, `no-server-import-in-client`, `no-unnecessary-use-client`, `app-colocation`, `app-parts`, `no-wrapper-page`, `page-file-isolation`).
- **After**: 4 rule hợp nhất giữ nguyên 100% `messageId` và autofix (`nestjs/layer-boundaries`, `nestjs/controller-conventions`, `nextjs/client-boundary`, `nextjs/app-router-conventions`).
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Code hợp lệ ở Controller/Service/DTO/Shared/Client/App Router đi qua sạch lỗi.
    - *Serving Files*: `[TEST]` `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`, `[NEW]` `assets/devenv/linter/rules/nestjs/layer-boundaries.js`, `[NEW]` `assets/devenv/linter/rules/nestjs/controller-conventions.js`, `[NEW]` `assets/devenv/linter/rules/nextjs/client-boundary.js`, `[NEW]` `assets/devenv/linter/rules/nextjs/app-router-conventions.js`
  - *Scenario 2 (Edge Case / Failure)*: `only-one-fe` đặt `hooks.ts`/`types.ts` phẳng cạnh `page.tsx` được hỗ trợ qua option `allowedRouteFiles` mà không phá mặc định strict.
    - *Serving Files*: `[NEW]` `assets/devenv/linter/rules/nextjs/app-router-conventions.js`

```mermaid
flowchart LR
    Micro["12 rule nhỏ phân mảnh"] --> Merge["Hợp nhất theo phạm vi AST và tầng"]
    Merge --> Four["4 rule hợp nhất (giữ messageId và autofix)"]
    Four --> Clean["manifest.json gọn hơn, 100% error"]
```

### Story 2: Bổ sung plugin guard và 2 custom rule Strict Blueprint mới [NEW]
- **User Story**: As a tech lead, I want ESLint to enforce AutoMapper profile hygiene, NestJS base classes, and `next-intl` plugin-first rules so that freelancer code follows the reference repos automatically.
- **Before**: Chưa có rule cấm `next-i18next`, chưa có rule kiểm tra `*.profile.ts`, chưa có rule kiểm tra `BaseController`/`BaseService`/`AbstractEntity`.
- **After**: `presets/nextjs.js` cấm `next-i18next`; `nestjs/profile-conventions` khóa sạch `*.profile.ts`; `nestjs/blueprint-base-classes` (opt-in) khóa base class & decorator truy cập.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Profile kế thừa `AutomapperProfile` không import ORM đi qua; controller kế thừa `BaseController` và có `@Access`/`@Auth` đi qua.
    - *Serving Files*: `[NEW]` `assets/devenv/linter/rules/nestjs/profile-conventions.js`, `[NEW]` `assets/devenv/linter/rules/nestjs/blueprint-base-classes.js`, `[MODIFY]` `assets/devenv/linter/presets/nextjs.js`

```mermaid
flowchart LR
    Rule["Ưu tiên cưỡng chế"] --> P1["Plugin rule: cấm next-i18next"]
    P1 --> P2["Custom rule mới: profile-conventions và blueprint-base-classes"]
    P2 --> Enforce["Chặn vi phạm ngay khi lint"]
```

### Story 3: Bổ sung Validator `check-structure.ts` và chuẩn hóa 2 Skill Strict Blueprint [NEW]
- **User Story**: As a freelancer using an AI agent, I want read-only structure validators and drift-free Strict Blueprint skills so that I never break repo structure.
- **Before**: 2 skill còn lẫn MikroORM/Pages Router/`next-i18next`, lặp lại luật ESLint và chưa có script kiểm tra cấp độ repo.
- **After**: 2 script `check-structure.ts` (read-only) kiểm tra cây thư mục & file bắt buộc; 2 `SKILL.md` và reference trọng yếu đồng bộ với `cii-tms-be` (giữ AutoMapper) và `only-one-fe`, kèm parity test.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Repo mẫu hợp lệ pass `check-structure.ts` với exit code 0; repo có folder ngoài allowlist trả exit code 1 kèm vị trí vi phạm.
    - *Serving Files*: `[NEW]` `assets/agents/skills/only-one-nestjs-development/scripts/check-structure.ts`, `[NEW]` `assets/agents/skills/only-one-nextjs-development/scripts/check-structure.ts`, `[TEST]` `test/core/linter/skill-linter-parity.test.ts`

```mermaid
flowchart LR
    Skill["SKILL.md (Strict Blueprint)"] --> Script["check-structure.ts (Read-Only)"]
    Script -->|"Sai cấu trúc"| Fail["Exit 1 và báo đường dẫn lỗi"]
    Script -->|"Đúng cấu trúc"| OK["Exit 0"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | AC-4 | Story 1 | `validates nestjs/layer-boundaries` | Controller import ORM; Service import `Body`; DTO import entity; Shared import feature module | Đúng `messageId` từng tầng (`noDbInController`, `noHttpInService`, `noDbCouplingInDto`, `noEntityInShared`) | Unit | `[ ]` |
| `TC-02` | AC-4 | Story 1 | `validates nestjs/controller-conventions` | Endpoint sai thứ tự, import `Get` từ `@nestjs/common`, return object literal | Báo đúng `messageId` + autofix thứ tự endpoint | Unit | `[ ]` |
| `TC-03` | AC-4 | Story 1 | `validates nextjs/client-boundary` | `'use client'` import `node:fs`; `'use client'` không có signal | Báo `noServerImportInClient` và `unnecessaryUseClient` | Unit | `[ ]` |
| `TC-04` | AC-4 | Story 1 | `validates nextjs/app-router-conventions` | Loose file, thiếu `index.ts`, `columns/`, wrapper `page.tsx`, named export trong `page.tsx`, `allowedRouteFiles: ['hooks.ts']` | Báo đúng lỗi mặc định; cho phép `hooks.ts` khi cấu hình | Unit | `[ ]` |
| `TC-05` | AC-3 | Story 2 | `validates nestjs/profile-conventions` | `*.profile.ts` không kế thừa `AutomapperProfile` hoặc import `typeorm`/`Repository` | Báo `mustExtendAutomapperProfile` / `noDbInProfile` | Unit | `[ ]` |
| `TC-06` | AC-3 | Story 2 | `validates nestjs/blueprint-base-classes` | Controller thiếu `BaseController` hoặc `@Access`/`@Auth`; Service thiếu `BaseService`; Entity thiếu `AbstractEntity` | Báo đúng `messageId` khi bật rule | Unit | `[ ]` |
| `TC-07` | AC-5 | Story 3 | `skill-linter parity and check-structure` | Đọc `only-one/*` refs trong 2 `SKILL.md`; chạy validator trên fixture hợp lệ & lỗi | Mọi rule ref đều tồn tại trong `manifest.json`; validator pass/fail chính xác | Integration | `[ ]` |
| `TC-08` | AC-4 | Story 1 | `consolidated-rules manifest invariant` | `manifest.json`, `customRulesPlugin`, `presets`, `rules/README.md` | 37 rules, 11 groups, 100% `'error'`, README chứa mọi `ruleName` | Unit | `[ ]` |

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Kiểm tra validator trên fixture/repo NestJS và Next.js
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-nestjs-development/scripts/check-structure.ts d:/Sources/MINHTRICONSULTING/cii-tms-be`
- **Kết quả kỳ vọng**: Xuất báo cáo tiếng Việt liệt kê rõ trạng thái đạt hoặc đường dẫn lệch chuẩn (không sửa file nào).

### Automated Test Execution Commands
- `npx vitest run test/core/linter/ test/commands/setup/linter.test.ts`
- `npm run lint && npm run build`

## Section 4. File Changes

```mermaid
flowchart TD
    QA["Wave 1 (Track QA): Tests & Parity"] --> Rules["Wave 2 (Track Dev): 6 Rules + Preset + Deletes"]
    Rules --> Registry["Wave 2 (Track Dev): index.js + manifest.json + README.md"]
    Registry --> Skills["Wave 2 (Track Dev): 2 check-structure.ts + SKILL.md + Refs + skills/index.ts"]
```

### 1. `[NEW]` `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Kiểm thử RuleTester cho 4 rule hợp nhất và 2 rule Strict Blueprint mới.
- **Target Symbols / AST Seams**: `describe('Consolidated Layer & Strict Blueprint Rules')`.
- **Invariants**: Không dùng assertion rỗng; kiểm chứng exact `messageId` và autofix output.
- **Depends On**: None.

> **Action**: Thêm test suite bao phủ 6 rule mới/hợp nhất.

**Test Matrix**
- [ ] Happy Path: Code hợp lệ đi qua cả 6 rule không phát sinh lỗi.
- [ ] Boundary / Edge Cases: `allowedRouteFiles: ['hooks.ts']` trên `nextjs/app-router-conventions`, `modules/*/constants/` trên `nestjs/layer-boundaries`.
- [ ] Failure / Error Handling: Đủ `messageId` cho Controller/Service/DTO/Shared/Profile/BaseClasses/Client/AppRouter.

```diff
--- /dev/null
+++ b/test/core/linter/rules/consolidated-layer-and-blueprint.test.ts
@@ -0,0 +1,196 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, it } from 'vitest';
+
+import { blueprintBaseClassesRule } from '../../../../assets/devenv/linter/rules/nestjs/blueprint-base-classes.js';
+import { controllerConventionsRule } from '../../../../assets/devenv/linter/rules/nestjs/controller-conventions.js';
+import { layerBoundariesRule } from '../../../../assets/devenv/linter/rules/nestjs/layer-boundaries.js';
+import { profileConventionsRule } from '../../../../assets/devenv/linter/rules/nestjs/profile-conventions.js';
+import { appRouterConventionsRule } from '../../../../assets/devenv/linter/rules/nextjs/app-router-conventions.js';
+import { clientBoundaryRule } from '../../../../assets/devenv/linter/rules/nextjs/client-boundary.js';
+
+const tsRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+        parserOptions: { ecmaFeatures: { jsx: true } },
+    },
+});
+
+describe('Consolidated Layer & Strict Blueprint Rules', () => {
+    it('validates nestjs/layer-boundaries across controller, service, dto, and shared', () => {
+        tsRuleTester.run('layer-boundaries', layerBoundariesRule, {
+            valid: [
+                { code: 'import { UserService } from "./user.service";', filename: 'user.controller.ts' },
+                { code: 'import { Injectable } from "@nestjs/common";', filename: 'user.service.ts' },
+                { code: 'import { IsString } from "class-validator";', filename: 'dtos/create-user.dto.ts' },
+                { code: 'import { USER_ERR } from "@/modules/user/constants/errors";', filename: 'src/shared/helper.ts' },
+            ],
+            invalid: [
+                {
+                    code: 'import { Repository } from "typeorm";',
+                    filename: 'user.controller.ts',
+                    errors: [{ messageId: 'noDbInController' }, { messageId: 'noDbInController' }],
+                },
+                {
+                    code: 'import { Body } from "@nestjs/common";',
+                    filename: 'user.service.ts',
+                    errors: [{ messageId: 'noHttpInService' }],
+                },
+                {
+                    code: 'import { User } from "../entities/user.entity";',
+                    filename: 'dtos/create-user.dto.ts',
+                    errors: [{ messageId: 'noDbCouplingInDto' }],
+                },
+                {
+                    code: 'import { UserService } from "../modules/user/user.service";',
+                    filename: 'src/shared/helper.ts',
+                    errors: [{ messageId: 'noEntityInShared' }],
+                },
+            ],
+        });
+    });
+
+    it('validates nestjs/controller-conventions with ordering autofix and response checks', () => {
+        tsRuleTester.run('controller-conventions', controllerConventionsRule, {
+            valid: [
+                {
+                    code: 'class C {\n@Get({ summary: "ok", responseDto: Dto }) a() { return this.svc.list(); }\n@Post({ summary: "ok", responseDto: Dto }) b() { return new Dto(); }\n}',
+                    filename: 'u.controller.ts',
+                },
+            ],
+            invalid: [
+                {
+                    code: 'class C {\n@Post("b") b() {}\n@Get("a") a() {}\n}',
+                    output: 'class C {\n@Get("a") a() {}\n\n@Post("b") b() {}\n}',
+                    filename: 'u.controller.ts',
+                    options: [{ requireRestApiDecorator: false }],
+                    errors: [{ messageId: 'invalidEndpointOrder' }],
+                },
+                {
+                    code: 'import { Get } from "@nestjs/common";',
+                    filename: 'u.controller.ts',
+                    errors: [{ messageId: 'forbidNestCommonHttpDecorator' }],
+                },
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
+    });
+
+    it('validates nestjs/profile-conventions for AutoMapper profiles', () => {
+        tsRuleTester.run('profile-conventions', profileConventionsRule, {
+            valid: [
+                {
+                    code: 'import { AutomapperProfile } from "@automapper/nestjs";\nexport class UserProfile extends AutomapperProfile {}',
+                    filename: 'src/modules/user/user.profile.ts',
+                },
+            ],
+            invalid: [
+                {
+                    code: 'export class UserProfile {}',
+                    filename: 'src/modules/user/user.profile.ts',
+                    errors: [{ messageId: 'mustExtendAutomapperProfile' }],
+                },
+                {
+                    code: 'import { AutomapperProfile } from "@automapper/nestjs";\nimport { Repository } from "typeorm";\nexport class UserProfile extends AutomapperProfile {}',
+                    filename: 'src/modules/user/user.profile.ts',
+                    errors: [{ messageId: 'noDbInProfile' }],
+                },
+            ],
+        });
+    });
+
+    it('validates nestjs/blueprint-base-classes', () => {
+        tsRuleTester.run('blueprint-base-classes', blueprintBaseClassesRule, {
+            valid: [
+                {
+                    code: '@Access("USER")\nexport class UserController extends BaseController {}',
+                    filename: 'src/modules/user/controllers/user.controller.ts',
+                },
+                {
+                    code: 'export class UserService extends BaseService {}',
+                    filename: 'src/modules/user/services/user.service.ts',
+                },
+                {
+                    code: 'export class UserEntity extends AbstractEntity {}',
+                    filename: 'src/modules/user/entities/user.entity.ts',
+                },
+            ],
+            invalid: [
+                {
+                    code: 'export class UserController {}',
+                    filename: 'src/modules/user/controllers/user.controller.ts',
+                    errors: [{ messageId: 'mustExtendBaseClass' }, { messageId: 'requireAccessDecorator' }],
+                },
+                {
+                    code: 'export class UserService {}',
+                    filename: 'src/modules/user/services/user.service.ts',
+                    errors: [{ messageId: 'mustExtendBaseClass' }],
+                },
+                {
+                    code: 'export class UserEntity {}',
+                    filename: 'src/modules/user/entities/user.entity.ts',
+                    errors: [{ messageId: 'mustExtendBaseClass' }],
+                },
+            ],
+        });
+    });
+
+    it('validates nextjs/client-boundary', () => {
+        tsRuleTester.run('client-boundary', clientBoundaryRule, {
+            valid: [
+                {
+                    code: "'use client';\nimport { useState } from 'react';\nexport function Counter() { const [n] = useState(0); return <div>{n}</div>; }",
+                    filename: 'src/components/Counter.tsx',
+                },
+            ],
+            invalid: [
+                {
+                    code: '"use client";\nimport fs from "node:fs";\nexport function Bad() { return <button onClick={() => {}}>x</button>; }',
+                    filename: 'src/components/Bad.tsx',
+                    errors: [{ messageId: 'noServerImportInClient' }],
+                },
+                {
+                    code: "'use client';\nexport function StaticCard() { return <div>Hello</div>; }",
+                    filename: 'src/components/StaticCard.tsx',
+                    errors: [{ messageId: 'unnecessaryUseClient' }],
+                },
+            ],
+        });
+    });
+
+    it('validates nextjs/app-router-conventions', () => {
+        tsRuleTester.run('app-router-conventions', appRouterConventionsRule, {
+            valid: [
+                { code: 'export const STATUS = "ACTIVE";', filename: '/repo/src/app/users/constants/status.ts' },
+                {
+                    code: 'export default function Page() { return <div />; }',
+                    filename: '/repo/src/app/users/page.tsx',
+                },
+            ],
+            invalid: [
+                { code: 'export const COLS = [];', filename: '/repo/src/app/users/columns/user.ts', errors: [{ messageId: 'columns' }] },
+                {
+                    code: 'export const helper = () => 1;',
+                    filename: '/repo/src/app/users/page.tsx',
+                    errors: [{ messageId: 'forbiddenNamedExport' }],
+                },
+                {
+                    code: '"use client";\nimport { UsersView } from "./components";\nexport default function Page() { return <UsersView />; }',
+                    filename: '/repo/src/app/users/page.tsx',
+                    errors: [{ messageId: 'wrapper' }],
+                },
+            ],
+        });
+    });
+});
```

### 2. `[NEW]` `test/core/linter/skill-linter-parity.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Kiểm chứng parity giữa 2 `SKILL.md` với `manifest.json` và hành vi 2 script `check-structure.ts`.
- **Target Symbols / AST Seams**: `validateNestStructure`, `validateNextStructure`.
- **Invariants**: Mọi rule `only-one/*` được dẫn chiếu trong 2 skill phải tồn tại trong `manifest.json`.
- **Depends On**: None.

> **Action**: Thêm kiểm thử parity skill ↔ linter và kiểm thử 2 validator cấu trúc.

**Test Matrix**
- [ ] Happy Path: Fixture BE/FE chuẩn trả `violations: []`.
- [ ] Boundary / Edge Cases: Không báo lỗi giả trên `src/migrations/<schema>/` (BE) hoặc `hooks.ts`/`types.ts` (FE).
- [ ] Failure / Error Handling: Phát hiện folder lạ ngoài allowlist ở `src/`.

```diff
--- /dev/null
+++ b/test/core/linter/skill-linter-parity.test.ts
@@ -0,0 +1,65 @@
+import fs from 'node:fs';
+import os from 'node:os';
+import path from 'node:path';
+
+import { describe, expect, it } from 'vitest';
+
+import { validateNestStructure } from '../../../assets/agents/skills/only-one-nestjs-development/scripts/check-structure.js';
+import { validateNextStructure } from '../../../assets/agents/skills/only-one-nextjs-development/scripts/check-structure.js';
+import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
+
+describe('Skill <-> Linter Parity & Structure Validators', () => {
+    it('ensures every rule referenced in BE and FE SKILL.md exists in manifest.json', () => {
+        const validIds = new Set(manifest.rules.map((r) => r.id));
+        const skillPaths = [
+            path.resolve(process.cwd(), 'assets/agents/skills/only-one-nestjs-development/SKILL.md'),
+            path.resolve(process.cwd(), 'assets/agents/skills/only-one-nextjs-development/SKILL.md'),
+        ];
+
+        for (const skillPath of skillPaths) {
+            const content = fs.readFileSync(skillPath, 'utf-8');
+            const matches = content.match(/`(?:architecture|typescript|clean-code|reactjs|nextjs|nestjs|tests|design-system|i18n)\/[a-z0-9-]+`/g) ?? [];
+
+            expect(matches.length).toBeGreaterThan(0);
+            for (const raw of matches) {
+                const ruleId = raw.slice(1, -1);
+                expect(validIds.has(ruleId)).toBe(true);
+            }
+        }
+    });
+
+    it('detects rogue top-level src directories in NestJS projects', () => {
+        const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oo-nest-check-'));
+        try {
+            fs.mkdirSync(path.join(tmp, 'src', 'common'), { recursive: true });
+            fs.mkdirSync(path.join(tmp, 'src', 'modules', 'user', 'controllers'), { recursive: true });
+            fs.writeFileSync(path.join(tmp, 'src', 'modules', 'user', 'user.module.ts'), '');
+            expect(validateNestStructure(tmp)).toEqual([]);
+
+            fs.mkdirSync(path.join(tmp, 'src', 'rogue-dir'), { recursive: true });
+            const issues = validateNestStructure(tmp);
+            expect(issues.some((i) => i.includes('src/rogue-dir'))).toBe(true);
+        } finally {
+            fs.rmSync(tmp, { recursive: true, force: true });
+        }
+    });
+
+    it('detects rogue Pages Router and unexpected src directories in Next.js projects', () => {
+        const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oo-next-check-'));
+        try {
+            fs.mkdirSync(path.join(tmp, 'src', 'app', '(root)', 'users'), { recursive: true });
+            fs.mkdirSync(path.join(tmp, 'src', 'components', 'custom-antd'), { recursive: true });
+            fs.writeFileSync(path.join(tmp, 'src', 'app', '(root)', 'users', 'page.tsx'), '');
+            fs.writeFileSync(path.join(tmp, 'src', 'app', '(root)', 'users', 'hooks.ts'), '');
+            expect(validateNextStructure(tmp)).toEqual([]);
+
+            fs.mkdirSync(path.join(tmp, 'src', 'pages'), { recursive: true });
+            const issues = validateNextStructure(tmp);
+            expect(issues.some((i) => i.includes('src/pages'))).toBe(true);
+        } finally {
+            fs.rmSync(tmp, { recursive: true, force: true });
+        }
+    });
+});
```

### 3. `[MODIFY]` `test/core/linter/consolidated-rules.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Cập nhật test manifest sau khi giảm từ 43 xuống 37 rules và thay import controller cũ.
- **Target Symbols / AST Seams**: `describe('Consolidated ESLint Rules & Manifest')`.
- **Invariants**: Kiểm chứng đủ 11 groups, 37 rules, 100% `'error'` và README đồng bộ.
- **Depends On**: None.

> **Action**: Chuyển kiểm tra rule count sang 37, bổ sung 12 ID bị gỡ vào `removedIds`, đổi sang `controllerConventionsRule`.

**Test Matrix**
- [ ] Happy Path: `manifest.rules` và `customRulesPlugin.rules` cùng dài 37.
- [ ] Boundary / Edge Cases: Mọi ID đã hợp nhất đều trả `ids.has(removed) === false`.
- [ ] Failure / Error Handling: Mọi `ruleName` có trong `rules/README.md`.

```diff
--- a/test/core/linter/consolidated-rules.test.ts
+++ b/test/core/linter/consolidated-rules.test.ts
@@ -11,8 +11,7 @@
 import { architecturalBoundariesRule } from '../../../assets/devenv/linter/rules/architecture/architectural-boundaries.js';
 import { directoryConventionsRule } from '../../../assets/devenv/linter/rules/architecture/directory-conventions.js';
 import { classMemberOrderingRule } from '../../../assets/devenv/linter/rules/nestjs/class-member-ordering.js';
-import { controllerResponseRule } from '../../../assets/devenv/linter/rules/nestjs/controller-response.js';
-import { controllerStructureRule } from '../../../assets/devenv/linter/rules/nestjs/controller-structure.js';
+import { controllerConventionsRule } from '../../../assets/devenv/linter/rules/nestjs/controller-conventions.js';
 import { noHardcodedExceptionStringRule } from '../../../assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js';
 import { noTypesInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';
 import { memberOrderingRule } from '../../../assets/devenv/linter/rules/typescript/member-ordering.js';
@@ -26,7 +25,7 @@
 });
 
 describe('Consolidated ESLint Rules & Manifest', () => {
-    it('keeps 43 standalone rules across 11 groups with error defaultSeverity and README docs', () => {
+    it('keeps 37 standalone rules across 11 groups with error defaultSeverity and README docs', () => {
         expect(manifest.groups).toEqual([
             'architecture',
             'typescript',
@@ -40,8 +39,8 @@
             'design-system',
             'i18n',
         ]);
-        expect(manifest.rules).toHaveLength(43);
-        expect(Object.keys(customRulesPlugin.rules)).toHaveLength(43);
+        expect(manifest.rules).toHaveLength(37);
+        expect(Object.keys(customRulesPlugin.rules)).toHaveLength(37);
 
         const ids = new Set(manifest.rules.map((r) => r.id));
         const removedIds = [
@@ -64,6 +63,18 @@
             'nestjs/bank-driver-layout',
             'nestjs/require-automap-decorator',
             'nextjs/react-hooks-order',
+            'nestjs/no-db-in-controller',
+            'nestjs/no-http-in-service',
+            'nestjs/no-db-coupling-in-dto',
+            'nestjs/no-entity-in-shared',
+            'nestjs/controller-structure',
+            'nestjs/controller-response',
+            'nextjs/no-server-import-in-client',
+            'nextjs/no-unnecessary-use-client',
+            'nextjs/app-colocation',
+            'nextjs/app-parts',
+            'nextjs/no-wrapper-page',
+            'nextjs/page-file-isolation',
         ];
 
         for (const removed of removedIds) {
@@ -234,36 +245,7 @@
             ],
         });
 
-        tsRuleTester.run('controller-response', controllerResponseRule, {
-            valid: [
-                { code: 'class C { get() { return new UserDto(); } }', filename: 'u.controller.ts' },
-                { code: 'class C { get() { return this.svc.find(); } }', filename: 'u.controller.ts' },
-                {
-                    code: 'class C { get() { return { id: 1 }; } }',
-                    filename: 'u.controller.ts',
-                    options: [{ requireDtoResponse: false }],
-                },
-            ],
-            invalid: [
-                {
-                    code: 'class C { get() { return { id: 1 }; } }',
-                    filename: 'u.controller.ts',
-                    errors: [{ messageId: 'forbidObjectLiteralReturn' }],
-                },
-                {
-                    code: 'class C { get() { return { statusCode: 200, data: [] }; } }',
-                    filename: 'u.controller.ts',
-                    options: [{ requireDtoResponse: false }],
-                    errors: [{ messageId: 'forbidManualResponseWrapper' }],
-                },
-            ],
-        });
-
-        tsRuleTester.run('controller-structure', controllerStructureRule, {
+        tsRuleTester.run('controller-conventions', controllerConventionsRule, {
             valid: [
                 {
                     code: 'class C {\n@Get({ summary: "ok", responseDto: Dto }) a() {}\n@Post({ summary: "ok", responseDto: Dto }) b() {}\n}',
```

### 4. `[MODIFY]` `test/core/linter/grouped-rules.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Cập nhật import cũ sang `layerBoundariesRule` và `clientBoundaryRule`.
- **Target Symbols / AST Seams**: `describe('Grouped ESLint v9 Custom Rules')`.
- **Invariants**: Giữ nguyên toàn bộ test assertion nghiệp vụ.
- **Depends On**: None.

> **Action**: Thay 5 import cũ đã hợp nhất bằng 2 rule hợp nhất tương ứng.

**Test Matrix**
- [ ] Happy Path: Valid cases cho `layerBoundariesRule` và `clientBoundaryRule`.
- [ ] Boundary / Edge Cases: Không báo lỗi với import hợp lệ.
- [ ] Failure / Error Handling: Giữ nguyên kiểm tra `noDbInController`, `noHttpInService`, `noDbCouplingInDto`, `noEntityInShared`, `noServerImportInClient`.

```diff
--- a/test/core/linter/grouped-rules.test.ts
+++ b/test/core/linter/grouped-rules.test.ts
@@ -3,13 +3,9 @@
 import { describe, it } from 'vitest';
 
 import { asyncSafetyRule } from '../../../assets/devenv/linter/rules/clean-code/async-safety.js';
-import { noDbCouplingInDtoRule } from '../../../assets/devenv/linter/rules/nestjs/no-db-coupling-in-dto.js';
-import { noDbInControllerRule } from '../../../assets/devenv/linter/rules/nestjs/no-db-in-controller.js';
-import { noEntityInSharedRule } from '../../../assets/devenv/linter/rules/nestjs/no-entity-in-shared.js';
+import { layerBoundariesRule } from '../../../assets/devenv/linter/rules/nestjs/layer-boundaries.js';
 import { noHardcodedExceptionStringRule } from '../../../assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js';
-import { noHttpInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-http-in-service.js';
 import { noTypesInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';
-import { noServerImportInClientRule } from '../../../assets/devenv/linter/rules/nextjs/no-server-import-in-client.js';
+import { clientBoundaryRule } from '../../../assets/devenv/linter/rules/nextjs/client-boundary.js';
 import { noRawFetchInUiRule } from '../../../assets/devenv/linter/rules/reactjs/no-raw-fetch-in-ui.js';
 import { typeConventionsRule } from '../../../assets/devenv/linter/rules/reactjs/type-conventions.js';
 import { noTrivialAssertionsRule } from '../../../assets/devenv/linter/rules/tests/no-trivial-assertions.js';
@@ -43,7 +39,7 @@
     });
 
     it('validates nestjs rules', () => {
-        tsRuleTester.run('no-db-in-controller', noDbInControllerRule, {
+        tsRuleTester.run('layer-boundaries-controller', layerBoundariesRule, {
             valid: [{ code: 'import { UserService } from "./user.service";', filename: 'user.controller.ts' }],
             invalid: [
                 {
@@ -54,7 +50,7 @@
             ],
         });
 
-        tsRuleTester.run('no-http-in-service', noHttpInServiceRule, {
+        tsRuleTester.run('layer-boundaries-service', layerBoundariesRule, {
             valid: [{ code: 'import { Injectable } from "@nestjs/common";', filename: 'user.service.ts' }],
             invalid: [
                 {
@@ -75,7 +71,7 @@
             ],
         });
 
-        tsRuleTester.run('no-db-coupling-in-dto', noDbCouplingInDtoRule, {
+        tsRuleTester.run('layer-boundaries-dto', layerBoundariesRule, {
             valid: [{ code: 'import { IsString } from "class-validator";', filename: 'dtos/create-user.dto.ts' }],
             invalid: [
                 {
@@ -96,7 +92,7 @@
             ],
         });
 
-        tsRuleTester.run('no-entity-in-shared', noEntityInSharedRule, {
+        tsRuleTester.run('layer-boundaries-shared', layerBoundariesRule, {
             valid: [{ code: 'export const formatDate = (d: Date) => d.toISOString();', filename: 'src/shared/date.ts' }],
             invalid: [
                 {
@@ -143,7 +139,7 @@
             ],
         });
 
-        tsRuleTester.run('no-server-import-in-client', noServerImportInClientRule, {
+        tsRuleTester.run('client-boundary', clientBoundaryRule, {
             valid: [{ code: '"use client";\nimport { useState } from "react";', filename: 'Widget.tsx' }],
             invalid: [
                 {
```

### 5. `[MODIFY]` `test/core/linter/rules/nextjs-new-rules.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Cập nhật test sang `appRouterConventionsRule`.
- **Target Symbols / AST Seams**: `appRouterConventionsRule`.
- **Invariants**: Giữ nguyên kiểm tra `columns`, `constantsOnly`, `indexOnly`, `wrapper`.
- **Depends On**: None.

> **Action**: Đổi import `appPartsRule`/`noWrapperPageRule` sang `appRouterConventionsRule`.

**Test Matrix**
- [ ] Happy Path: `components/index.ts`, `constants/status.ts`, server `page.tsx`.
- [ ] Boundary / Edge Cases: Client `page.tsx` có `<section>`.
- [ ] Failure / Error Handling: `columns/`, hàm trong `constants/`, wrapper `page.tsx`.

```diff
--- a/test/core/linter/rules/nextjs-new-rules.test.ts
+++ b/test/core/linter/rules/nextjs-new-rules.test.ts
@@ -2,8 +2,7 @@
 import { RuleTester } from 'eslint';
 import { describe, it } from 'vitest';
 
-import { appPartsRule } from '../../../../assets/devenv/linter/rules/nextjs/app-parts.js';
-import { noWrapperPageRule } from '../../../../assets/devenv/linter/rules/nextjs/no-wrapper-page.js';
+import { appRouterConventionsRule } from '../../../../assets/devenv/linter/rules/nextjs/app-router-conventions.js';
 import { typesPerEntityRule } from '../../../../assets/devenv/linter/rules/nextjs/types-per-entity.js';
 import { declarationOrderRule } from '../../../../assets/devenv/linter/rules/reactjs/declaration-order.js';
 import { jsxSpacingRule } from '../../../../assets/devenv/linter/rules/reactjs/jsx-spacing.js';
@@ -69,8 +68,8 @@
         });
     });
 
-    it('validates nextjs/app-parts', () => {
-        tsxRuleTester.run('app-parts', appPartsRule, {
+    it('validates nextjs/app-router-conventions (parts)', () => {
+        tsxRuleTester.run('app-router-conventions', appRouterConventionsRule, {
             valid: [
                 { code: 'export { UserModal } from "./UserModal";', filename: '/repo/src/app/users/components/index.ts' },
                 { code: 'export const STATUS = "ACTIVE";', filename: '/repo/src/app/users/constants/status.ts' },
@@ -116,8 +115,8 @@
         });
     });
 
-    it('validates nextjs/no-wrapper-page', () => {
-        tsxRuleTester.run('no-wrapper-page', noWrapperPageRule, {
+    it('validates nextjs/app-router-conventions (wrapper)', () => {
+        tsxRuleTester.run('app-router-conventions', appRouterConventionsRule, {
             valid: [
                 {
                     code: 'import { UsersView } from "./components";\nexport default function Page() { return <UsersView />; }',
```

### 6. `[MODIFY]` `test/core/linter/rules/no-unnecessary-use-client.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Cập nhật import sang `clientBoundaryRule`.
- **Target Symbols / AST Seams**: `clientBoundaryRule`.
- **Invariants**: Giữ nguyên kiểm tra `allowedImports`, signal client và `page.tsx`.
- **Depends On**: None.

> **Action**: Trỏ test hiện có tới rule hợp nhất `client-boundary.js`.

**Test Matrix**
- [ ] Happy Path: File có hooks/events/ref/window/context/`allowedImports` hợp lệ.
- [ ] Boundary / Edge Cases: Bỏ qua `page.tsx`.
- [ ] Failure / Error Handling: Báo `unnecessaryUseClient` khi không có signal.

```diff
--- a/test/core/linter/rules/no-unnecessary-use-client.test.ts
+++ b/test/core/linter/rules/no-unnecessary-use-client.test.ts
@@ -2,7 +2,7 @@
 import { RuleTester } from 'eslint';
 import { describe, it } from 'vitest';
 
-import { noUnnecessaryUseClientRule } from '../../../../assets/devenv/linter/rules/nextjs/no-unnecessary-use-client.js';
+import { clientBoundaryRule } from '../../../../assets/devenv/linter/rules/nextjs/client-boundary.js';
 
 const tsxRuleTester = new RuleTester({
     languageOptions: {
@@ -15,7 +15,7 @@
 
 describe('nextjs/no-unnecessary-use-client', () => {
     it('flags unnecessary use client directive and allows valid client signals', () => {
-        tsxRuleTester.run('no-unnecessary-use-client', noUnnecessaryUseClientRule, {
+        tsxRuleTester.run('client-boundary', clientBoundaryRule, {
             valid: [
                 { code: 'export function Card() { return <div>Hi</div>; }', filename: 'src/components/Card.tsx' },
                 {
```

### 7. `[MODIFY]` `test/core/linter/sync.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Thay assert rule cũ `no-db-in-controller` bằng `layer-boundaries`.
- **Target Symbols / AST Seams**: `describe('Linter Sync Engine')`.
- **Invariants**: Kiểm chứng copy, config generation, lockfile và prune.
- **Depends On**: None.

> **Action**: Cập nhật 4 dòng tham chiếu `nestjs/no-db-in-controller` sang `nestjs/layer-boundaries`.

**Test Matrix**
- [ ] Happy Path: Copy `rules/nestjs/layer-boundaries.js` và ghi `'only-one/layer-boundaries': 'error'`.
- [ ] Boundary / Edge Cases: Không copy `rules/nextjs/` khi chọn `nestjs`.
- [ ] Failure / Error Handling: Prune xóa đúng `nestjs/layer-boundaries`.

```diff
--- a/test/core/linter/sync.test.ts
+++ b/test/core/linter/sync.test.ts
@@ -57,26 +57,26 @@
 
         const result = await applyLinterSync(dir, { stacks: ['clean-code', 'imports', 'nestjs'], severity: 'error' });
         expect(result.copiedFiles.some((f) => f.includes('rules/clean-code/async-safety.js'))).toBe(true);
-        expect(result.copiedFiles.some((f) => f.includes('rules/nestjs/no-db-in-controller.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('rules/nestjs/layer-boundaries.js'))).toBe(true);
         expect(result.copiedFiles.some((f) => f.includes('presets/clean-code.js'))).toBe(true);
         expect(result.copiedFiles.some((f) => f.includes('presets/nestjs.js'))).toBe(true);
         expect(result.copiedFiles.some((f) => f.includes('rules/nextjs/'))).toBe(false);
 
         const configContent = await fs.readFile(path.join(dir, 'eslint-rules', 'only-one.config.mjs'), 'utf-8');
-        expect(configContent).toContain("'only-one/no-db-in-controller': 'error'");
+        expect(configContent).toContain("'only-one/layer-boundaries': 'error'");
         expect(configContent).toContain("'only-one/async-safety': 'error'");
         expect(result.proposal.missingPresetPlugins.some((p) => p.preset === 'nestjs')).toBe(true);
 
         const lockfile = await readInstalledLockfile(dir);
-        expect(lockfile.installed.linter?.['nestjs/no-db-in-controller']?.version).toBe('1.0.0');
+        expect(lockfile.installed.linter?.['nestjs/layer-boundaries']?.version).toBe('1.0.0');
     });
 
     it('prunes orphaned linter rules from disk and lockfile when prune is enabled', async () => {
         const dir = await createTempProject({ dependencies: { '@nestjs/core': '^11.0.0' } });
         await applyLinterSync(dir, { stacks: ['clean-code', 'nestjs'], severity: 'warn' });
 
         const res = await applyLinterSync(dir, { stacks: ['clean-code'], prune: true });
-        expect(res.prunedIds).toContain('nestjs/no-db-in-controller');
+        expect(res.prunedIds).toContain('nestjs/layer-boundaries');
 
         const lockfile = await readInstalledLockfile(dir);
-        expect(lockfile.installed.linter?.['nestjs/no-db-in-controller']).toBeUndefined();
+        expect(lockfile.installed.linter?.['nestjs/layer-boundaries']).toBeUndefined();
     });
```

### 8. `[NEW]` `assets/devenv/linter/rules/nestjs/layer-boundaries.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Hợp nhất 4 rule boundary NestJS (Controller, Service, DTO, Shared) vào 1 file.
- **Target Symbols / AST Seams**: `layerBoundariesRule`.
- **Invariants**: Giữ nguyên 4 `messageId` cũ và ngoại lệ `modules/*/constants/` cho `shared/`.
- **Depends On**: `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`, `test/core/linter/grouped-rules.test.ts`.

> **Action**: Tạo rule `nestjs/layer-boundaries` hợp nhất logic import/decorator theo tầng.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/layer-boundaries.js
@@ -0,0 +1,68 @@
+const FORBIDDEN_DB_SPECIFIERS = new Set(['EntityManager', 'EntityRepository', 'InjectRepository', 'Repository']);
+const FORBIDDEN_CONTROLLER_DB = /(@mikro-orm\/|typeorm|[/\\]entities(?:[/\\]|$))/;
+const FORBIDDEN_HTTP_IMPORTS = new Set([
+    'Body', 'Query', 'Param', 'Headers', 'Req', 'Res',
+    'ApiTags', 'ApiOperation', 'ApiResponse', 'ApiResponseDto', 'ResponseDto',
+]);
+const FORBIDDEN_DTO_IMPORTS = /(@mikro-orm\/|typeorm|[/\\](?:entities|repositories|services)(?:[/\\]|$))/;
+const FORBIDDEN_SHARED_IMPORTS = /([/\\]modules[/\\]|app\.module)/;
+const ALLOWED_SHARED_IMPORTS = /[/\\]modules[/\\](?:[^/\\]+[/\\])+constants(?:[/\\]|$)/;
+
+export const layerBoundariesRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Enforce NestJS layer import and decorator boundaries across controllers, services, DTOs, and shared/' },
+        schema: [],
+        messages: {
+            noDbInController: 'Controllers must not import ORM/database modules directly. Delegate to a Service.',
+            noHttpInService: 'Services must remain transport-agnostic. Remove HTTP/Swagger import "{{name}}".',
+            noDbCouplingInDto: 'DTOs must stay decoupled from entities, repositories, services, and ORM packages.',
+            noEntityInShared: 'Shared modules must not depend on feature modules, app.module, or InjectRepository.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        const isController = filename.endsWith('.controller.ts');
+        const isService = filename.endsWith('.service.ts');
+        const isDto = filename.endsWith('.dto.ts') || filename.includes('/dtos/');
+        const isShared = filename.includes('/shared/');
+        if (!isController && !isService && !isDto && !isShared) return {};
+
+        return {
+            ImportDeclaration(node) {
+                const source = node.source?.value || '';
+                if (isController) {
+                    if (FORBIDDEN_CONTROLLER_DB.test(source)) {
+                        context.report({ node, messageId: 'noDbInController' });
+                    }
+                    for (const spec of node.specifiers) {
+                        if (spec.type === 'ImportSpecifier' && FORBIDDEN_DB_SPECIFIERS.has(spec.imported.name)) {
+                            context.report({ node: spec, messageId: 'noDbInController' });
+                        }
+                    }
+                }
+                if (isService) {
+                    for (const spec of node.specifiers) {
+                        if (spec.type === 'ImportSpecifier' && FORBIDDEN_HTTP_IMPORTS.has(spec.imported.name)) {
+                            context.report({ node: spec, messageId: 'noHttpInService', data: { name: spec.imported.name } });
+                        }
+                    }
+                }
+                if (isDto && FORBIDDEN_DTO_IMPORTS.test(source)) {
+                    context.report({ node, messageId: 'noDbCouplingInDto' });
+                }
+                if (isShared && FORBIDDEN_SHARED_IMPORTS.test(source) && !ALLOWED_SHARED_IMPORTS.test(source)) {
+                    context.report({ node, messageId: 'noEntityInShared' });
+                }
+            },
+            Decorator(node) {
+                if (isShared && node.expression.type === 'CallExpression' && node.expression.callee.name === 'InjectRepository') {
+                    context.report({ node, messageId: 'noEntityInShared' });
+                }
+            },
+        };
+    },
+};
+
+export default layerBoundariesRule;
```

### 9. `[NEW]` `assets/devenv/linter/rules/nestjs/controller-conventions.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Hợp nhất `controller-structure` và `controller-response` thành 1 rule kiểm soát controller.
- **Target Symbols / AST Seams**: `controllerConventionsRule`.
- **Invariants**: Giữ autofix thứ tự endpoint và đầy đủ 5 `messageId` cũ.
- **Depends On**: `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`, `test/core/linter/consolidated-rules.test.ts`.

> **Action**: Hợp nhất kiểm tra thứ tự endpoint, decorator REST và response DTO trong controller.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/controller-conventions.js
@@ -0,0 +1,148 @@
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
+export const controllerConventionsRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Order controller endpoints, require custom REST decorators, and forbid raw response envelopes' },
+        fixable: 'code',
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    endpointOrdering: { type: 'boolean' },
+                    requireRestApiDecorator: { type: 'boolean' },
+                    requiredOptionKeys: { type: 'array', items: { type: 'string' } },
+                    decoratorImportHint: { type: 'string' },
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
+            invalidEndpointOrder: 'Endpoint "{{name}}" (@{{httpMethod}} "{{routePath}}") violates ordering.',
+            forbidNestCommonHttpDecorator: 'Import {{name}} from {{hint}} instead of @nestjs/common.',
+            requireRestApiOptionsObject: 'Decorator @{{name}}(...) must pass an options object containing {{keys}}.',
+            forbidObjectLiteralReturn: 'Return a Response DTO class or service result instead of a raw object literal.',
+            forbidManualResponseWrapper: 'Do not manually wrap standard response envelopes in controllers; return DTO data directly.',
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
+        const checkDto = opts.requireDtoResponse !== false;
+        const checkEnvelope = opts.noManualEnvelope !== false;
+        const forbiddenKeys = opts.forbiddenKeys || ['statusCode', 'isSuccess'];
+        const forbiddenPairs = opts.forbiddenPairs || [['data', 'message']];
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
+            'MethodDefinition ReturnStatement'(node) {
+                const arg = node.argument;
+                if (!arg || arg.type !== 'ObjectExpression') return;
+                if (checkDto) context.report({ node: arg, messageId: 'forbidObjectLiteralReturn' });
+                if (checkEnvelope) {
+                    const keys = new Set(arg.properties.map((p) => p.key?.name || p.key?.value).filter(Boolean));
+                    const hasKey = forbiddenKeys.some((k) => keys.has(k));
+                    const hasPair = forbiddenPairs.some(([a, b]) => keys.has(a) && keys.has(b));
+                    if (hasKey || hasPair) context.report({ node, messageId: 'forbidManualResponseWrapper' });
+                }
+            },
+        };
+    },
+};
+
+export default controllerConventionsRule;
```

### 10. `[NEW]` `assets/devenv/linter/rules/nestjs/profile-conventions.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Bảo vệ chuẩn AutoMapper `*.profile.ts` theo `cii-tms-be`.
- **Target Symbols / AST Seams**: `profileConventionsRule`.
- **Invariants**: Mọi class `*Profile` trong `*.profile.ts` phải kế thừa `AutomapperProfile` và không import ORM/Repository.
- **Depends On**: `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`.

> **Action**: Thêm custom rule kiểm soát AutoMapper profile.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/profile-conventions.js
@@ -0,0 +1,36 @@
+const FORBIDDEN_PROFILE_IMPORTS = /(@mikro-orm\/|typeorm|[/\\](?:repositories|services)(?:[/\\]|$))/;
+const FORBIDDEN_PROFILE_SPECIFIERS = new Set(['Repository', 'EntityManager', 'EntityRepository', 'InjectRepository']);
+
+export const profileConventionsRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Enforce AutoMapper profile conventions: extend AutomapperProfile and disallow ORM/repository imports' },
+        schema: [],
+        messages: {
+            mustExtendAutomapperProfile: 'Class "{{name}}" in *.profile.ts must extend AutomapperProfile.',
+            noDbInProfile: 'AutoMapper profiles must not import ORM, repositories, or services directly.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (!filename.endsWith('.profile.ts')) return {};
+        return {
+            ImportDeclaration(node) {
+                const source = node.source?.value || '';
+                if (FORBIDDEN_PROFILE_IMPORTS.test(source)) {
+                    context.report({ node, messageId: 'noDbInProfile' });
+                    return;
+                }
+                for (const spec of node.specifiers) {
+                    if (spec.type === 'ImportSpecifier' && FORBIDDEN_PROFILE_SPECIFIERS.has(spec.imported?.name)) {
+                        context.report({ node: spec, messageId: 'noDbInProfile' });
+                    }
+                }
+            },
+            ClassDeclaration(node) {
+                if (node.superClass?.name !== 'AutomapperProfile') {
+                    context.report({ node, messageId: 'mustExtendAutomapperProfile', data: { name: node.id?.name || 'Profile' } });
+                }
+            },
+        };
+    },
+};
+
+export default profileConventionsRule;
```

### 11. `[NEW]` `assets/devenv/linter/rules/nestjs/blueprint-base-classes.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Rule opt-in khóa `BaseController`/`BaseService`/`AbstractEntity` và `@Access`/`@Auth` theo Strict Blueprint.
- **Target Symbols / AST Seams**: `blueprintBaseClassesRule`.
- **Invariants**: Có `optIn: true` trong `manifest.json` để không báo lỗi giả ở repo NestJS chưa dùng base class.
- **Depends On**: `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`.

> **Action**: Thêm custom rule opt-in kiểm tra kế thừa base class và access decorator.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nestjs/blueprint-base-classes.js
@@ -0,0 +1,61 @@
+function getDecoratorName(decorator) {
+    const expr = decorator.expression;
+    if (expr?.type === 'CallExpression' && expr.callee?.type === 'Identifier') return expr.callee.name;
+    if (expr?.type === 'Identifier') return expr.name;
+    return '';
+}
+
+export const blueprintBaseClassesRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Opt-in Strict Blueprint: require BaseController/BaseService/AbstractEntity inheritance and controller access decorators' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    controllerBase: { type: 'string' },
+                    serviceBase: { type: 'string' },
+                    entityBase: { type: 'string' },
+                    accessDecorators: { type: 'array', items: { type: 'string' } },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            mustExtendBaseClass: '{{layer}} "{{name}}" must extend {{expected}}.',
+            requireAccessDecorator: 'Controller "{{name}}" must declare one of: {{decorators}}.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (/\.(spec|test)\.ts$/.test(filename)) return {};
+        const opts = context.options?.[0] ?? {};
+        const targets = [
+            { match: filename.endsWith('.controller.ts'), layer: 'Controller', base: opts.controllerBase || 'BaseController', checkAccess: true },
+            { match: filename.endsWith('.service.ts'), layer: 'Service', base: opts.serviceBase || 'BaseService', checkAccess: false },
+            { match: filename.endsWith('.entity.ts'), layer: 'Entity', base: opts.entityBase || 'AbstractEntity', checkAccess: false },
+        ];
+        const target = targets.find((t) => t.match);
+        if (!target) return {};
+        const accessDecorators = opts.accessDecorators || ['Access', 'Auth', 'Public'];
+        const accessSet = new Set(accessDecorators);
+
+        return {
+            ClassDeclaration(node) {
+                if (node.superClass?.name !== target.base) {
+                    context.report({
+                        node,
+                        messageId: 'mustExtendBaseClass',
+                        data: { layer: target.layer, name: node.id?.name || target.layer, expected: target.base },
+                    });
+                }
+                if (target.checkAccess) {
+                    const hasAccess = (node.decorators || []).some((d) => accessSet.has(getDecoratorName(d)));
+                    if (!hasAccess) {
+                        context.report({
+                            node,
+                            messageId: 'requireAccessDecorator',
+                            data: { name: node.id?.name || 'Controller', decorators: accessDecorators.join(', ') },
+                        });
+                    }
+                }
+            },
+        };
+    },
+};
+
+export default blueprintBaseClassesRule;
```

### 12. `[NEW]` `assets/devenv/linter/rules/nextjs/client-boundary.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Hợp nhất `no-server-import-in-client` và `no-unnecessary-use-client` dùng chung AST pass `'use client'`.
- **Target Symbols / AST Seams**: `clientBoundaryRule`.
- **Invariants**: Giữ nguyên `noServerImportInClient` và `unnecessaryUseClient`, bỏ qua `page.tsx` cho check unnecessary directive.
- **Depends On**: `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`, `test/core/linter/rules/no-unnecessary-use-client.test.ts`, `test/core/linter/grouped-rules.test.ts`.

> **Action**: Tạo rule `nextjs/client-boundary` hợp nhất 2 rule directive/boundary.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nextjs/client-boundary.js
@@ -0,0 +1,85 @@
+const SERVER_ONLY_PATTERN = /^(?:node:)?(?:fs|path|child_process|crypto|net|tls)(?:\/|$)|^(?:server-only|prisma|@mikro-orm|typeorm|pg|mysql2|ioredis)(?:\/|$)|[/\\]server[/\\]/;
+const BROWSER_GLOBALS = new Set([
+    'window', 'document', 'navigator', 'localStorage', 'sessionStorage',
+    'IntersectionObserver', 'ResizeObserver', 'MutationObserver', 'matchMedia',
+]);
+const CLIENT_REACT_APIS = new Set(['createContext', 'forwardRef', 'createPortal']);
+const HOOK_NAME = /^use[A-Z]/;
+const EVENT_ATTR = /^on[A-Z]/;
+
+const isClientDirective = (node) =>
+    node?.type === 'ExpressionStatement' &&
+    (node.directive === 'use client' || (node.expression?.type === 'Literal' && node.expression.value === 'use client'));
+
+const isObjectKey = (node) => {
+    const parent = node.parent;
+    if (!parent) return false;
+    if (parent.type === 'Property' && parent.key === node && !parent.computed) return true;
+    if (parent.type === 'MemberExpression' && parent.property === node && !parent.computed) return true;
+    if (parent.type === 'ImportSpecifier' || parent.type === 'ImportDefaultSpecifier') return true;
+    return parent.type === 'VariableDeclarator' && parent.id === node;
+};
+
+export const clientBoundaryRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Enforce Next.js "use client" boundary: block server-only imports and disallow unnecessary directives' },
+        schema: [
+            {
+                type: 'object',
+                properties: { allowedImports: { type: 'array', items: { type: 'string' } } },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            noServerImportInClient: 'Cannot import server-only module "{{source}}" inside a "use client" file.',
+            unnecessaryUseClient: 'Directive "use client" is unnecessary; remove it to keep this module server-compatible.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        const isPage = /\/page\.tsx$/.test(filename);
+        const allowedImports = context.options?.[0]?.allowedImports ?? [];
+        let directiveNode = null;
+        let needsClient = false;
+
+        return {
+            Program(node) {
+                const first = node.body[0];
+                if (isClientDirective(first)) directiveNode = first;
+            },
+            ImportDeclaration(node) {
+                if (!directiveNode) return;
+                const source = node.source?.value;
+                if (typeof source === 'string' && SERVER_ONLY_PATTERN.test(source)) {
+                    context.report({ node, messageId: 'noServerImportInClient', data: { source } });
+                }
+                if (!needsClient && typeof source === 'string' && allowedImports.some((pkg) => source === pkg || source.startsWith(`${pkg}/`))) {
+                    needsClient = true;
+                }
+            },
+            CallExpression(node) {
+                if (!directiveNode || needsClient) return;
+                const callee = node.callee;
+                const name = callee?.type === 'Identifier' ? callee.name : callee?.property?.type === 'Identifier' ? callee.property.name : '';
+                if (HOOK_NAME.test(name) || CLIENT_REACT_APIS.has(name)) needsClient = true;
+            },
+            JSXAttribute(node) {
+                if (!directiveNode || needsClient) return;
+                const name = node.name?.name;
+                if (name === 'ref' || (typeof name === 'string' && EVENT_ATTR.test(name))) needsClient = true;
+            },
+            Identifier(node) {
+                if (!directiveNode || needsClient) return;
+                if (BROWSER_GLOBALS.has(node.name) && !isObjectKey(node)) needsClient = true;
+            },
+            'Program:exit'() {
+                if (directiveNode && !isPage && !needsClient) {
+                    context.report({ node: directiveNode, messageId: 'unnecessaryUseClient' });
+                }
+            },
+        };
+    },
+};
+
+export default clientBoundaryRule;
```

### 13. `[NEW]` `assets/devenv/linter/rules/nextjs/app-router-conventions.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Hợp nhất `app-colocation`, `app-parts`, `no-wrapper-page`, `page-file-isolation` vào 1 rule cấu trúc App Router.
- **Target Symbols / AST Seams**: `appRouterConventionsRule`.
- **Invariants**: Giữ đủ 8 `messageId`; thêm option `allowedRouteFiles` (mặc định `[]`).
- **Depends On**: `test/core/linter/rules/consolidated-layer-and-blueprint.test.ts`, `test/core/linter/rules/nextjs-new-rules.test.ts`.

> **Action**: Hợp nhất 4 rule cấu trúc `src/app/**` thành `nextjs/app-router-conventions`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nextjs/app-router-conventions.js
@@ -0,0 +1,114 @@
+import fs from 'node:fs';
+import path from 'node:path';
+
+const NEXT_FILES = new Set(
+    'page layout loading error global-error not-found forbidden unauthorized template default route icon apple-icon opengraph-image sitemap robots manifest'.split(' '),
+);
+const EXTENSIONS = ['.ts', '.tsx'];
+const nameOf = (file) => path.basename(file).replace(/\.(d\.)?tsx?$/, '');
+const jsxNameOf = (name) => (name.type === 'JSXIdentifier' ? name.name : undefined);
+const has = (dir, names) => names.some((name) => EXTENSIONS.some((ext) => fs.existsSync(path.join(dir, name + ext))));
+const isFunction = (node) =>
+    node?.type === 'ArrowFunctionExpression' || node?.type === 'FunctionExpression' || node?.type === 'FunctionDeclaration';
+
+export const appRouterConventionsRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Enforce Next.js App Router colocation, subfolder parts, no wrapper pages, and page export isolation' },
+        schema: [
+            {
+                type: 'object',
+                properties: { allowedRouteFiles: { type: 'array', items: { type: 'string' } } },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            looseFile: 'Move this file into a sub-folder (components/, hooks/, types/...) of the route.',
+            missingIndex: 'This folder needs an index.ts that exports it.',
+            deepImport: 'Import from the folder ("{{folder}}"), not from a file inside it.',
+            columns: 'Do not use a columns/ directory. Define columns inside page.tsx.',
+            indexOnly: 'index.ts must only contain re-exports. Move logic into a dedicated file.',
+            constantsOnly: 'constants/ must only contain values. Move functions into utils/.',
+            wrapper: 'page.tsx only renders components imported from ./components. Move the main component directly into page.tsx.',
+            forbiddenNamedExport: 'Next.js page file must only export the default page component. Move "{{name}}" to a component file.',
+        },
+    },
+    create(context) {
+        const cwd = context.cwd || process.cwd();
+        const appDir = path.join(cwd, 'src', 'app') + path.sep;
+        const rawFile = context.filename || context.getFilename?.() || '';
+        const file = rawFile.replace(/\\/g, '/');
+        if (!/\/src\/app\//.test(file) && !rawFile.startsWith(appDir)) return {};
+
+        const allowedRouteFiles = new Set(context.options?.[0]?.allowedRouteFiles ?? []);
+        const dir = path.dirname(rawFile);
+        const baseName = path.basename(rawFile);
+        const name = nameOf(rawFile);
+        const isIndex = /\/index\.tsx?$/.test(file);
+        const inConstants = /\/constants\/[^/]+\.ts$/.test(file) && !isIndex;
+        const isPageFile = /(?:^|\/)page\.[tj]sx?$/.test(file);
+        const fromComponents = new Set();
+        const tags = new Set();
+        let isClient = false;
+
+        const checkImport = (node) => {
+            const request = node.source?.value;
+            if (!request || !rawFile.startsWith(appDir)) return;
+            let base;
+            if (request.startsWith('.')) base = path.resolve(dir, request);
+            else if (request.startsWith('@/')) base = path.join(cwd, 'src', request.slice(2));
+            else return;
+            const target = EXTENSIONS.map((ext) => base + ext).find((item) => fs.existsSync(item));
+            if (!target || !target.startsWith(appDir) || path.dirname(target) === dir) return;
+            if (nameOf(target) === 'index' || NEXT_FILES.has(nameOf(target))) return;
+            context.report({ node: node.source, messageId: 'deepImport', data: { folder: path.posix.dirname(request) } });
+        };
+
+        return {
+            Program(program) {
+                if (/\/columns\//.test(file)) context.report({ node: program, messageId: 'columns' });
+                if (isIndex) {
+                    for (const statement of program.body) {
+                        const reexport = statement.type === 'ExportAllDeclaration' || (statement.type === 'ExportNamedDeclaration' && !statement.declaration);
+                        if (!reexport) context.report({ node: statement, messageId: 'indexOnly' });
+                    }
+                    return;
+                }
+                if (rawFile.startsWith(appDir) && !NEXT_FILES.has(name) && !allowedRouteFiles.has(baseName)) {
+                    if (has(dir, ['page', 'layout', 'route'])) context.report({ node: program, messageId: 'looseFile' });
+                    else if (!has(dir, ['index'])) context.report({ node: program, messageId: 'missingIndex' });
+                }
+            },
+            ExpressionStatement(node) {
+                if (isPageFile && node.directive === 'use client') isClient = true;
+            },
+            ImportDeclaration(node) {
+                checkImport(node);
+                if (isPageFile && /^\.\/components(\/|$)/.test(node.source?.value || '')) {
+                    node.specifiers.forEach((item) => fromComponents.add(item.local.name));
+                }
+            },
+            ExportNamedDeclaration(node) {
+                checkImport(node);
+                if (isPageFile && node.declaration) {
+                    context.report({ node, messageId: 'forbiddenNamedExport', data: { name: node.declaration.id?.name || 'named export' } });
+                }
+            },
+            ExportAllDeclaration: checkImport,
+            JSXOpeningElement(node) {
+                if (isPageFile) {
+                    const tag = jsxNameOf(node.name);
+                    if (tag) tags.add(tag);
+                }
+            },
+            'Program:exit'(program) {
+                if (isPageFile && isClient && tags.size > 0 && [...tags].every((tag) => fromComponents.has(tag))) {
+                    context.report({ node: program, messageId: 'wrapper' });
+                }
+            },
+            ...(inConstants && {
+                'Program > FunctionDeclaration': (node) => context.report({ node, messageId: 'constantsOnly' }),
+                'Program > VariableDeclaration, Program > ExportNamedDeclaration > VariableDeclaration': (node) => {
+                    if (node.declarations.some((item) => isFunction(item.init))) context.report({ node, messageId: 'constantsOnly' });
+                },
+                'Program > ExportNamedDeclaration > FunctionDeclaration': (node) => context.report({ node, messageId: 'constantsOnly' }),
+            }),
+        };
+    },
+};
+
+export default appRouterConventionsRule;
```

### 14. `[DELETE]` `assets/devenv/linter/rules/nestjs/no-db-in-controller.js`
- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất vào `layer-boundaries.js`.
- **Target Symbols / AST Seams**: `noDbInControllerRule`.
- **Invariants**: Đã có test bao phủ trong `layer-boundaries`.
- **Depends On**: `assets/devenv/linter/rules/nestjs/layer-boundaries.js`.

> **Action**: Xóa file rule lẻ sau khi hợp nhất.

```diff
--- a/assets/devenv/linter/rules/nestjs/no-db-in-controller.js
+++ /dev/null
@@ -1 +0,0 @@
-export const noDbInControllerRule = {};
```

### 15. `[DELETE]` `assets/devenv/linter/rules/nestjs/no-http-in-service.js`
- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất vào `layer-boundaries.js`.
- **Target Symbols / AST Seams**: `noHttpInServiceRule`.
- **Invariants**: Đã có test bao phủ trong `layer-boundaries`.
- **Depends On**: `assets/devenv/linter/rules/nestjs/layer-boundaries.js`.

> **Action**: Xóa file rule lẻ sau khi hợp nhất.

```diff
--- a/assets/devenv/linter/rules/nestjs/no-http-in-service.js
+++ /dev/null
@@ -1 +0,0 @@
-export const noHttpInServiceRule = {};
```

### 16. `[DELETE]` `assets/devenv/linter/rules/nestjs/no-db-coupling-in-dto.js`
- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất vào `layer-boundaries.js`.
- **Target Symbols / AST Seams**: `noDbCouplingInDtoRule`.
- **Invariants**: Đã có test bao phủ trong `layer-boundaries`.
- **Depends On**: `assets/devenv/linter/rules/nestjs/layer-boundaries.js`.

> **Action**: Xóa file rule lẻ sau khi hợp nhất.

```diff
--- a/assets/devenv/linter/rules/nestjs/no-db-coupling-in-dto.js
+++ /dev/null
@@ -1 +0,0 @@
-export const noDbCouplingInDtoRule = {};
```

### 17. `[DELETE]` `assets/devenv/linter/rules/nestjs/no-entity-in-shared.js`
- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất vào `layer-boundaries.js`.
- **Target Symbols / AST Seams**: `noEntityInSharedRule`.
- **Invariants**: Đã có test bao phủ trong `layer-boundaries`.
- **Depends On**: `assets/devenv/linter/rules/nestjs/layer-boundaries.js`.

> **Action**: Xóa file rule lẻ sau khi hợp nhất.

```diff
--- a/assets/devenv/linter/rules/nestjs/no-entity-in-shared.js
+++ /dev/null
@@ -1 +0,0 @@
-export const noEntityInSharedRule = {};
```

### 18. `[DELETE]` `assets/devenv/linter/rules/nestjs/controller-structure.js`
- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất vào `controller-conventions.js`.
- **Target Symbols / AST Seams**: `controllerStructureRule`.
- **Invariants**: Đã giữ autofix thứ tự endpoint.
- **Depends On**: `assets/devenv/linter/rules/nestjs/controller-conventions.js`.

> **Action**: Xóa file rule lẻ sau khi hợp nhất.

```diff
--- a/assets/devenv/linter/rules/nestjs/controller-structure.js
+++ /dev/null
@@ -1 +0,0 @@
-export const controllerStructureRule = {};
```

### 19. `[DELETE]` `assets/devenv/linter/rules/nestjs/controller-response.js`
- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất vào `controller-conventions.js`.
- **Target Symbols / AST Seams**: `controllerResponseRule`.
- **Invariants**: Đã giữ kiểm tra object literal & envelope.
- **Depends On**: `assets/devenv/linter/rules/nestjs/controller-conventions.js`.

> **Action**: Xóa file rule lẻ sau khi hợp nhất.

```diff
--- a/assets/devenv/linter/rules/nestjs/controller-response.js
+++ /dev/null
@@ -1 +0,0 @@
-export const controllerResponseRule = {};
```

### 20. `[DELETE]` `assets/devenv/linter/rules/nextjs/no-server-import-in-client.js`
- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất vào `client-boundary.js`.
- **Target Symbols / AST Seams**: `noServerImportInClientRule`.
- **Invariants**: Đã giữ kiểm tra server-only imports.
- **Depends On**: `assets/devenv/linter/rules/nextjs/client-boundary.js`.

> **Action**: Xóa file rule lẻ sau khi hợp nhất.

```diff
--- a/assets/devenv/linter/rules/nextjs/no-server-import-in-client.js
+++ /dev/null
@@ -1 +0,0 @@
-export const noServerImportInClientRule = {};
```

### 21. `[DELETE]` `assets/devenv/linter/rules/nextjs/no-unnecessary-use-client.js`
- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất vào `client-boundary.js`.
- **Target Symbols / AST Seams**: `noUnnecessaryUseClientRule`.
- **Invariants**: Đã giữ kiểm tra client signals.
- **Depends On**: `assets/devenv/linter/rules/nextjs/client-boundary.js`.

> **Action**: Xóa file rule lẻ sau khi hợp nhất.

```diff
--- a/assets/devenv/linter/rules/nextjs/no-unnecessary-use-client.js
+++ /dev/null
@@ -1 +0,0 @@
-export const noUnnecessaryUseClientRule = {};
```

### 22. `[DELETE]` `assets/devenv/linter/rules/nextjs/app-colocation.js`
- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất vào `app-router-conventions.js`.
- **Target Symbols / AST Seams**: `appColocationRule`.
- **Invariants**: Đã giữ colocation + `allowedRouteFiles`.
- **Depends On**: `assets/devenv/linter/rules/nextjs/app-router-conventions.js`.

> **Action**: Xóa file rule lẻ sau khi hợp nhất.

```diff
--- a/assets/devenv/linter/rules/nextjs/app-colocation.js
+++ /dev/null
@@ -1 +0,0 @@
-export const appColocationRule = {};
```

### 23. `[DELETE]` `assets/devenv/linter/rules/nextjs/app-parts.js`
- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất vào `app-router-conventions.js`.
- **Target Symbols / AST Seams**: `appPartsRule`.
- **Invariants**: Đã giữ check `columns/`, `index.ts`, `constants/`.
- **Depends On**: `assets/devenv/linter/rules/nextjs/app-router-conventions.js`.

> **Action**: Xóa file rule lẻ sau khi hợp nhất.

```diff
--- a/assets/devenv/linter/rules/nextjs/app-parts.js
+++ /dev/null
@@ -1 +0,0 @@
-export const appPartsRule = {};
```

### 24. `[DELETE]` `assets/devenv/linter/rules/nextjs/no-wrapper-page.js`
- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất vào `app-router-conventions.js`.
- **Target Symbols / AST Seams**: `noWrapperPageRule`.
- **Invariants**: Đã giữ check wrapper `page.tsx`.
- **Depends On**: `assets/devenv/linter/rules/nextjs/app-router-conventions.js`.

> **Action**: Xóa file rule lẻ sau khi hợp nhất.

```diff
--- a/assets/devenv/linter/rules/nextjs/no-wrapper-page.js
+++ /dev/null
@@ -1 +0,0 @@
-export const noWrapperPageRule = {};
```

### 25. `[DELETE]` `assets/devenv/linter/rules/nextjs/page-file-isolation.js`
- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đã hợp nhất vào `app-router-conventions.js`.
- **Target Symbols / AST Seams**: `pageFileIsolationRule`.
- **Invariants**: Đã giữ cấm named export trong `page.tsx`.
- **Depends On**: `assets/devenv/linter/rules/nextjs/app-router-conventions.js`.

> **Action**: Xóa file rule lẻ sau khi hợp nhất.

```diff
--- a/assets/devenv/linter/rules/nextjs/page-file-isolation.js
+++ /dev/null
@@ -1 +0,0 @@
-export const pageFileIsolationRule = {};
```

### 26. `[MODIFY]` `assets/devenv/linter/presets/nextjs.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Ưu tiên Plugin-First: cấm import `next-i18next` cũ qua `no-restricted-imports` mức `'error'`.
- **Target Symbols / AST Seams**: `nextjsScopedConfigs`.
- **Invariants**: Không xung đột `no-restricted-imports` với `presets/nestjs.js` hoặc `presets/design-system.js` (`*.{ts,tsx}` trong `src/app/` hoặc tách rõ `paths` chỉ cho `next-i18next`).
- **Depends On**: None.

> **Action**: Nâng version lên `1.3.0` và thêm scoped guard cấm `next-i18next` trong `src/app/**`.

```diff
--- a/assets/devenv/linter/presets/nextjs.js
+++ b/assets/devenv/linter/presets/nextjs.js
@@ -3,7 +3,7 @@
 export const nextjsPresetMeta = {
     id: 'presets/nextjs',
     group: 'nextjs',
-    version: '1.2.0',
+    version: '1.3.0',
     extends: ['reactjs'],
     requiredPlugins: [
         'eslint-config-next',
@@ -54,6 +54,19 @@
         files: ['src/app/**/page.tsx'],
         rules: { 'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }] },
     },
+    {
+        files: ['src/**/*.{ts,tsx}'],
+        rules: {
+            'no-restricted-imports': [
+                'error',
+                {
+                    paths: [
+                        { name: 'next-i18next', message: 'Use next-intl instead of legacy next-i18next.' },
+                    ],
+                },
+            ],
+        },
+    },
 ];
 
 export const nextjsPreset = {
```

### 27. `[MODIFY]` `assets/devenv/linter/index.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Cập nhật exports plugin từ 43 xuống 37 rules.
- **Target Symbols / AST Seams**: `customRulesPlugin.rules`.
- **Invariants**: Khớp 1-1 với `manifest.json`.
- **Depends On**: `assets/devenv/linter/rules/nestjs/layer-boundaries.js`, `assets/devenv/linter/rules/nestjs/controller-conventions.js`, `assets/devenv/linter/rules/nestjs/profile-conventions.js`, `assets/devenv/linter/rules/nestjs/blueprint-base-classes.js`, `assets/devenv/linter/rules/nextjs/client-boundary.js`, `assets/devenv/linter/rules/nextjs/app-router-conventions.js`.

> **Action**: Đăng ký 6 rule mới/hợp nhất và gỡ 12 rule cũ khỏi `customRulesPlugin`.

```diff
--- a/assets/devenv/linter/index.js
+++ b/assets/devenv/linter/index.js
@@ -9,31 +9,25 @@
 import { noTypeAliasRule } from './rules/typescript/no-type-alias.js';
 import { noTypeAssertionRule } from './rules/typescript/no-type-assertion.js';
 import { classMemberOrderingRule } from './rules/nestjs/class-member-ordering.js';
-import { controllerResponseRule } from './rules/nestjs/controller-response.js';
-import { controllerStructureRule } from './rules/nestjs/controller-structure.js';
+import { blueprintBaseClassesRule } from './rules/nestjs/blueprint-base-classes.js';
+import { controllerConventionsRule } from './rules/nestjs/controller-conventions.js';
 import { dtoLayoutRule } from './rules/nestjs/dto-layout.js';
 import { enumConventionsRule } from './rules/nestjs/enum-conventions.js';
-import { noDbCouplingInDtoRule } from './rules/nestjs/no-db-coupling-in-dto.js';
-import { noDbInControllerRule } from './rules/nestjs/no-db-in-controller.js';
-import { noEntityInSharedRule } from './rules/nestjs/no-entity-in-shared.js';
+import { layerBoundariesRule } from './rules/nestjs/layer-boundaries.js';
 import { noHardcodedExceptionStringRule } from './rules/nestjs/no-hardcoded-exception-string.js';
-import { noHttpInServiceRule } from './rules/nestjs/no-http-in-service.js';
 import { noTypesInServiceRule } from './rules/nestjs/no-types-in-service.js';
-import { appColocationRule } from './rules/nextjs/app-colocation.js';
-import { appPartsRule } from './rules/nextjs/app-parts.js';
+import { profileConventionsRule } from './rules/nestjs/profile-conventions.js';
+import { appRouterConventionsRule } from './rules/nextjs/app-router-conventions.js';
 import { barrelImportsRule } from './rules/nextjs/barrel-imports.js';
+import { clientBoundaryRule } from './rules/nextjs/client-boundary.js';
 import { declarationOrderRule } from './rules/reactjs/declaration-order.js';
 import { iconButtonA11yRule } from './rules/reactjs/icon-button-a11y.js';
 import { jsxSpacingRule } from './rules/reactjs/jsx-spacing.js';
 import { noManualMemoRule } from './rules/reactjs/no-manual-memo.js';
 import { noRawFetchInUiRule } from './rules/reactjs/no-raw-fetch-in-ui.js';
 import { noDefaultExportInComponentsRule } from './rules/nextjs/no-default-export-in-components.js';
-import { noServerImportInClientRule } from './rules/nextjs/no-server-import-in-client.js';
-import { noUnnecessaryUseClientRule } from './rules/nextjs/no-unnecessary-use-client.js';
-import { noWrapperPageRule } from './rules/nextjs/no-wrapper-page.js';
-import { pageFileIsolationRule } from './rules/nextjs/page-file-isolation.js';
 import { typeConventionsRule } from './rules/reactjs/type-conventions.js';
 import { typesPerEntityRule } from './rules/nextjs/types-per-entity.js';
@@ -55,21 +49,17 @@
         'no-type-assertion': noTypeAssertionRule,
         'statement-spacing': statementSpacingRule,
         'class-member-ordering': classMemberOrderingRule,
-        'controller-response': controllerResponseRule,
-        'controller-structure': controllerStructureRule,
+        'blueprint-base-classes': blueprintBaseClassesRule,
+        'controller-conventions': controllerConventionsRule,
         'dto-layout': dtoLayoutRule,
         'enum-conventions': enumConventionsRule,
-        'no-db-coupling-in-dto': noDbCouplingInDtoRule,
-        'no-db-in-controller': noDbInControllerRule,
-        'no-entity-in-shared': noEntityInSharedRule,
+        'layer-boundaries': layerBoundariesRule,
         'no-hardcoded-exception-string': noHardcodedExceptionStringRule,
-        'no-http-in-service': noHttpInServiceRule,
         'no-types-in-service': noTypesInServiceRule,
-        'app-colocation': appColocationRule,
-        'app-parts': appPartsRule,
+        'profile-conventions': profileConventionsRule,
+        'app-router-conventions': appRouterConventionsRule,
         'barrel-imports': barrelImportsRule,
+        'client-boundary': clientBoundaryRule,
         'declaration-order': declarationOrderRule,
         'icon-button-a11y': iconButtonA11yRule,
         'jsx-spacing': jsxSpacingRule,
         'no-manual-memo': noManualMemoRule,
         'no-raw-fetch-in-ui': noRawFetchInUiRule,
         'no-default-export-in-components': noDefaultExportInComponentsRule,
-        'no-server-import-in-client': noServerImportInClientRule,
-        'no-unnecessary-use-client': noUnnecessaryUseClientRule,
-        'no-wrapper-page': noWrapperPageRule,
-        'page-file-isolation': pageFileIsolationRule,
         'type-conventions': typeConventionsRule,
         'types-per-entity': typesPerEntityRule,
```

### 28. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đồng bộ SSOT manifest với 37 rules và `presets/nextjs` `1.3.0`.
- **Target Symbols / AST Seams**: `presets`, `rules`.
- **Invariants**: `nestjs/blueprint-base-classes` đặt `"optIn": true`; mọi rule ở mức `"error"`.
- **Depends On**: `assets/devenv/linter/index.js`, `assets/devenv/linter/presets/nextjs.js`.

> **Action**: Thay 12 mục rule cũ bằng 6 mục rule hợp nhất/mới trong `manifest.json`.

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -6,7 +6,7 @@
     { "id": "presets/clean-code", "group": "clean-code", "file": "clean-code.js", "version": "1.0.0", "requiredPlugins": ["@eslint/js", "eslint-plugin-sonarjs", "eslint-config-prettier"], "description": "Clean Code, SOLID built-in limits, sonarjs smells, and lodash guard" },
     { "id": "presets/imports", "group": "imports", "file": "imports.js", "version": "1.0.0", "requiredPlugins": ["eslint-plugin-simple-import-sort", "eslint-plugin-import"], "description": "Import organization, duplicate prevention, and circular dependency guard" },
     { "id": "presets/reactjs", "group": "reactjs", "file": "reactjs.js", "version": "1.1.0", "requiredPlugins": ["eslint-plugin-react", "eslint-plugin-react-hooks", "eslint-plugin-react-compiler"], "description": "React, React Hooks, React Compiler, and JSX key hygiene rules" },
-    { "id": "presets/nextjs", "group": "nextjs", "file": "nextjs.js", "version": "1.2.0", "requiredPlugins": ["eslint-config-next", "eslint-plugin-no-relative-import-paths", "eslint-plugin-simple-import-sort"], "description": "Next.js App Router rules extending reactjs preset, alias import paths, and FE import groups" },
+    { "id": "presets/nextjs", "group": "nextjs", "file": "nextjs.js", "version": "1.3.0", "requiredPlugins": ["eslint-config-next", "eslint-plugin-no-relative-import-paths", "eslint-plugin-simple-import-sort"], "description": "Next.js App Router rules extending reactjs preset, alias import paths, FE import groups, and next-i18next guard" },
     { "id": "presets/nestjs", "group": "nestjs", "file": "nestjs.js", "version": "1.2.0", "requiredPlugins": ["@typescript-eslint/eslint-plugin", "@typescript-eslint/parser"], "description": "Type-checked async/promise safety and scoped NestJS logger guard" },
     { "id": "presets/jest", "group": "jest", "file": "jest.js", "version": "1.0.0", "requiredPlugins": ["eslint-plugin-jest"], "description": "Jest best practices and assertion safety rules" },
     { "id": "presets/design-system", "group": "design-system", "file": "design-system.js", "version": "1.1.0", "requiredPlugins": ["eslint-plugin-tailwindcss"], "description": "TailwindCSS class hygiene and scoped Antd deep-import guards" }
@@ -28,25 +28,19 @@
     { "id": "reactjs/no-manual-memo", "ruleName": "no-manual-memo", "group": "reactjs", "file": "reactjs/no-manual-memo.js", "exportName": "noManualMemoRule", "version": "1.2.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "optIn": true, "description": "Opt-in: disallow manual useMemo/useCallback in React Compiler projects" },
     { "id": "reactjs/no-raw-fetch-in-ui", "ruleName": "no-raw-fetch-in-ui", "group": "reactjs", "file": "reactjs/no-raw-fetch-in-ui.js", "exportName": "noRawFetchInUiRule", "version": "1.1.0", "files": ["**/*.tsx"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw fetch/axios inside UI .tsx components" },
     { "id": "reactjs/type-conventions", "ruleName": "type-conventions", "group": "reactjs", "file": "reactjs/type-conventions.js", "exportName": "typeConventionsRule", "version": "2.1.0", "files": ["**/*.tsx", "**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce I<Name>Props alias, destructured props, and no domain types in .tsx" },
-    { "id": "nextjs/page-file-isolation", "ruleName": "page-file-isolation", "group": "nextjs", "file": "nextjs/page-file-isolation.js", "exportName": "pageFileIsolationRule", "version": "1.0.0", "files": ["**/page.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Restrict extra named exports in Next.js page files" },
+    { "id": "nextjs/app-router-conventions", "ruleName": "app-router-conventions", "group": "nextjs", "file": "nextjs/app-router-conventions.js", "exportName": "appRouterConventionsRule", "version": "1.0.0", "files": ["src/app/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Consolidated App Router colocation, subfolder parts, no wrapper pages, and page export isolation" },
+    { "id": "nextjs/client-boundary", "ruleName": "client-boundary", "group": "nextjs", "file": "nextjs/client-boundary.js", "exportName": "clientBoundaryRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Consolidated use client boundary: block server-only imports and unnecessary directives" },
     { "id": "nextjs/no-default-export-in-components", "ruleName": "no-default-export-in-components", "group": "nextjs", "file": "nextjs/no-default-export-in-components.js", "exportName": "noDefaultExportInComponentsRule", "version": "1.0.0", "files": ["src/components/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow default exports inside src/components; use named exports instead" },
-    { "id": "nextjs/no-server-import-in-client", "ruleName": "no-server-import-in-client", "group": "nextjs", "file": "nextjs/no-server-import-in-client.js", "exportName": "noServerImportInClientRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow server-only imports in use client files" },
-    { "id": "nextjs/no-unnecessary-use-client", "ruleName": "no-unnecessary-use-client", "group": "nextjs", "file": "nextjs/no-unnecessary-use-client.js", "exportName": "noUnnecessaryUseClientRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow unnecessary use client directive when file has no client signals" },
-    { "id": "nextjs/app-colocation", "ruleName": "app-colocation", "group": "nextjs", "file": "nextjs/app-colocation.js", "exportName": "appColocationRule", "version": "1.0.0", "files": ["src/app/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce Next App Router colocation, subfolder barrel index.ts, and no deep imports" },
-    { "id": "nextjs/app-parts", "ruleName": "app-parts", "group": "nextjs", "file": "nextjs/app-parts.js", "exportName": "appPartsRule", "version": "1.0.0", "files": ["src/app/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow columns/ folder, enforce re-export-only index.ts and value-only constants/" },
     { "id": "nextjs/barrel-imports", "ruleName": "barrel-imports", "group": "nextjs", "file": "nextjs/barrel-imports.js", "exportName": "barrelImportsRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce shared folder alias barrel imports and server-only @utils/server boundaries" },
-    { "id": "nextjs/no-wrapper-page", "ruleName": "no-wrapper-page", "group": "nextjs", "file": "nextjs/no-wrapper-page.js", "exportName": "noWrapperPageRule", "version": "1.0.0", "files": ["src/app/**/page.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow client page.tsx files that only wrap ./components" },
     { "id": "nextjs/types-per-entity", "ruleName": "types-per-entity", "group": "nextjs", "file": "nextjs/types-per-entity.js", "exportName": "typesPerEntityRule", "version": "1.0.0", "files": ["src/app/**/types/*.type.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require <entity>.type.ts files to export only matching entity types" },
-    { "id": "nestjs/no-db-in-controller", "ruleName": "no-db-in-controller", "group": "nestjs", "file": "nestjs/no-db-in-controller.js", "exportName": "noDbInControllerRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow ORM/database imports in NestJS controllers" },
-    { "id": "nestjs/no-http-in-service", "ruleName": "no-http-in-service", "group": "nestjs", "file": "nestjs/no-http-in-service.js", "exportName": "noHttpInServiceRule", "version": "1.0.0", "files": ["**/*.service.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow HTTP/Swagger decorators in NestJS services" },
+    { "id": "nestjs/layer-boundaries", "ruleName": "layer-boundaries", "group": "nestjs", "file": "nestjs/layer-boundaries.js", "exportName": "layerBoundariesRule", "version": "1.0.0", "files": ["**/*.{controller,service,dto}.ts", "**/dtos/**/*.ts", "**/shared/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Consolidated NestJS layer import and decorator boundaries" },
     { "id": "nestjs/no-types-in-service", "ruleName": "no-types-in-service", "group": "nestjs", "file": "nestjs/no-types-in-service.js", "exportName": "noTypesInServiceRule", "version": "2.0.0", "files": ["**/*.{service,controller,helper,processor,strategy}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow top-level types, interfaces, variables, and enums in NestJS implementation files" },
-    { "id": "nestjs/no-db-coupling-in-dto", "ruleName": "no-db-coupling-in-dto", "group": "nestjs", "file": "nestjs/no-db-coupling-in-dto.js", "exportName": "noDbCouplingInDtoRule", "version": "1.0.0", "files": ["**/*.dto.ts", "**/dtos/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow entity/ORM imports in NestJS DTOs" },
     { "id": "nestjs/no-hardcoded-exception-string", "ruleName": "no-hardcoded-exception-string", "group": "nestjs", "file": "nestjs/no-hardcoded-exception-string.js", "exportName": "noHardcodedExceptionStringRule", "version": "1.1.0", "files": ["**/*.{service,controller}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow hardcoded strings or inline error objects in *Exception constructors" },
-    { "id": "nestjs/no-entity-in-shared", "ruleName": "no-entity-in-shared", "group": "nestjs", "file": "nestjs/no-entity-in-shared.js", "exportName": "noEntityInSharedRule", "version": "1.1.0", "files": ["**/shared/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow feature module or repository imports in shared/ except modules/*/constants/" },
     { "id": "nestjs/class-member-ordering", "ruleName": "class-member-ordering", "group": "nestjs", "file": "nestjs/class-member-ordering.js", "exportName": "classMemberOrderingRule", "version": "1.1.0", "files": ["**/*.{service,controller,entity}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order NestJS constructor DI params, Entity columns, and Service methods (public/protected/private)" },
-    { "id": "nestjs/controller-response", "ruleName": "controller-response", "group": "nestjs", "file": "nestjs/controller-response.js", "exportName": "controllerResponseRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow raw object literals and manual response envelopes in controllers" },
-    { "id": "nestjs/controller-structure", "ruleName": "controller-structure", "group": "nestjs", "file": "nestjs/controller-structure.js", "exportName": "controllerStructureRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Order controller endpoints and require custom REST decorators" },
+    { "id": "nestjs/controller-conventions", "ruleName": "controller-conventions", "group": "nestjs", "file": "nestjs/controller-conventions.js", "exportName": "controllerConventionsRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Consolidated controller endpoint ordering, custom REST decorators, and response DTO enforcement" },
     { "id": "nestjs/dto-layout", "ruleName": "dto-layout", "group": "nestjs", "file": "nestjs/dto-layout.js", "exportName": "dtoLayoutRule", "version": "1.0.0", "files": ["**/dtos/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require DTOs in requests/ or responses/ and optional constructor on response DTOs" },
     { "id": "nestjs/enum-conventions", "ruleName": "enum-conventions", "group": "nestjs", "file": "nestjs/enum-conventions.js", "exportName": "enumConventionsRule", "version": "1.0.0", "files": ["**/*.enum.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce explicit string literal enum members and enum-only exports in *.enum.ts files" },
+    { "id": "nestjs/profile-conventions", "ruleName": "profile-conventions", "group": "nestjs", "file": "nestjs/profile-conventions.js", "exportName": "profileConventionsRule", "version": "1.0.0", "files": ["**/*.profile.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce AutoMapper profile conventions: extend AutomapperProfile and disallow ORM/repository imports" },
+    { "id": "nestjs/blueprint-base-classes", "ruleName": "blueprint-base-classes", "group": "nestjs", "file": "nestjs/blueprint-base-classes.js", "exportName": "blueprintBaseClassesRule", "version": "1.0.0", "files": ["**/*.{controller,service,entity}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "optIn": true, "description": "Opt-in Strict Blueprint: enforce BaseController/BaseService/AbstractEntity and controller access decorators" },
```

### 29. `[NEW]` `assets/agents/skills/only-one-nestjs-development/scripts/check-structure.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Validator read-only cấp độ repo cho chuẩn NestJS Strict Blueprint (`cii-tms-be`).
- **Target Symbols / AST Seams**: `validateNestStructure`.
- **Invariants**: Chỉ đọc filesystem; hỗ trợ chạy trực tiếp qua `npx tsx`.
- **Depends On**: `test/core/linter/skill-linter-parity.test.ts`.

> **Action**: Thêm validator kiểm tra allowlist thư mục `src/` và module NestJS.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-nestjs-development/scripts/check-structure.ts
@@ -0,0 +1,43 @@
+import fs from 'node:fs';
+import path from 'node:path';
+
+const ALLOWED_SRC_DIRS = new Set([
+    'common', 'constant', 'constants', 'database', 'decorators', 'exceptions',
+    'filters', 'guards', 'interceptors', 'interfaces', 'migrations', 'modules',
+    'shared', 'types',
+]);
+
+const ALLOWED_MODULE_DIRS = new Set([
+    'constants', 'controllers', 'dtos', 'entities', 'enums', 'helpers',
+    'interfaces', 'profiles', 'services', 'drivers', 'transitions', '_tests',
+]);
+
+export function validateNestStructure(rootDir: string): string[] {
+    const srcDir = path.join(rootDir, 'src');
+    if (!fs.existsSync(srcDir)) return ['Thiếu thư mục bắt buộc: src/'];
+    const issues: string[] = [];
+
+    for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
+        if (entry.isDirectory() && !ALLOWED_SRC_DIRS.has(entry.name)) {
+            issues.push(`Thư mục ngoài blueprint: src/${entry.name}`);
+        }
+    }
+
+    const modulesDir = path.join(srcDir, 'modules');
+    if (fs.existsSync(modulesDir)) {
+        for (const mod of fs.readdirSync(modulesDir, { withFileTypes: true })) {
+            if (!mod.isDirectory()) continue;
+            const modPath = path.join(modulesDir, mod.name);
+            const subEntries = fs.readdirSync(modPath, { withFileTypes: true });
+            if (!subEntries.some((e) => e.isFile() && e.name.endsWith('.module.ts'))) {
+                issues.push(`Thiếu file *.module.ts trong: src/modules/${mod.name}`);
+            }
+            for (const sub of subEntries) {
+                if (sub.isDirectory() && !ALLOWED_MODULE_DIRS.has(sub.name)) {
+                    issues.push(`Thư mục ngoài blueprint trong module: src/modules/${mod.name}/${sub.name}`);
+                }
+            }
+        }
+    }
+    return issues;
+}
```

### 30. `[NEW]` `assets/agents/skills/only-one-nextjs-development/scripts/check-structure.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Validator read-only cấp độ repo cho chuẩn Next.js App Router (`only-one-fe`).
- **Target Symbols / AST Seams**: `validateNextStructure`.
- **Invariants**: Chỉ đọc filesystem; cấm `src/pages/` (Pages Router).
- **Depends On**: `test/core/linter/skill-linter-parity.test.ts`.

> **Action**: Thêm validator kiểm tra allowlist `src/` và ranh giới App Router.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-nextjs-development/scripts/check-structure.ts
@@ -0,0 +1,36 @@
+import fs from 'node:fs';
+import path from 'node:path';
+
+const ALLOWED_SRC_DIRS = new Set([
+    'app', 'components', 'config', 'constants', 'contexts', 'enums', 'hooks',
+    'interfaces', 'libs', 'providers', 'server', 'services', 'stores', 'styles',
+    'types', 'utilities',
+]);
+
+const ALLOWED_COMPONENT_DIRS = new Set([
+    'containers', 'custom-antd', 'display', 'feedback', 'forms', 'layout',
+]);
+
+export function validateNextStructure(rootDir: string): string[] {
+    const srcDir = path.join(rootDir, 'src');
+    if (!fs.existsSync(srcDir)) return ['Thiếu thư mục bắt buộc: src/'];
+    const issues: string[] = [];
+
+    if (fs.existsSync(path.join(srcDir, 'pages'))) {
+        issues.push('Cấm dùng Pages Router (src/pages). Hãy dùng App Router (src/app).');
+    }
+    for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
+        if (entry.isDirectory() && !ALLOWED_SRC_DIRS.has(entry.name) && entry.name !== 'pages') {
+            issues.push(`Thư mục ngoài blueprint: src/${entry.name}`);
+        }
+    }
+
+    const componentsDir = path.join(srcDir, 'components');
+    if (fs.existsSync(componentsDir)) {
+        for (const sub of fs.readdirSync(componentsDir, { withFileTypes: true })) {
+            if (sub.isDirectory() && !ALLOWED_COMPONENT_DIRS.has(sub.name)) {
+                issues.push(`Thư mục ngoài blueprint trong components: src/components/${sub.name}`);
+            }
+        }
+    }
+    return issues;
+}
```

### 31. `[MODIFY]` `assets/devenv/linter/rules/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Cập nhật tài liệu 37 rules (gỡ 12 rule cũ, thêm 6 rule mới/hợp nhất) để pass parity README test.
- **Target Symbols / AST Seams**: Headings `nextjs/`, `nestjs/`.
- **Invariants**: Mọi `ruleName` trong `manifest.json` phải xuất hiện trong file.
- **Depends On**: `assets/devenv/linter/manifest.json`.

> **Action**: Cập nhật tổng số rule và bổ sung mô tả 6 rule mới/hợp nhất.

```diff
--- a/assets/devenv/linter/rules/README.md
+++ b/assets/devenv/linter/rules/README.md
@@ -1,6 +1,6 @@
 # Only-One Custom AST Rules Reference
 
-Bộ **43 custom standalone ESM rules** (mức `'error'`) phân theo **9 nhóm thư mục** trong `eslint-rules/rules/`.
+Bộ **37 custom standalone ESM rules** (mức `'error'`) phân theo **9 nhóm thư mục** trong `eslint-rules/rules/`.
+
+## Rule hợp nhất & Strict Blueprint mới (BE/FE)
+- `nestjs/layer-boundaries`: Hợp nhất kiểm soát boundary cho controller, service, dto và `shared/` (`noDbInController`, `noHttpInService`, `noDbCouplingInDto`, `noEntityInShared`).
+- `nestjs/controller-conventions`: Hợp nhất ordering endpoint, custom REST decorator và cấm response envelope thủ công.
+- `nestjs/profile-conventions`: Bắt buộc `*.profile.ts` kế thừa `AutomapperProfile` và cấm import ORM/repository.
+- `nestjs/blueprint-base-classes` *(opt-in)*: Kiểm tra `BaseController`/`BaseService`/`AbstractEntity` và `@Access`/`@Auth`.
+- `nextjs/client-boundary`: Hợp nhất cấm server-only import và cấm `'use client'` thừa.
+- `nextjs/app-router-conventions`: Hợp nhất colocation, subfolder parts, no wrapper page và page export isolation (hỗ trợ `allowedRouteFiles`).
```

### 32. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Nâng cấp thành Strict Blueprint chuẩn `cii-tms-be` (giữ AutoMapper), dẫn chiếu ESLint hợp nhất và `check-structure.ts`.
- **Target Symbols / AST Seams**: `Deterministic ESLint Enforcement`.
- **Invariants**: Mọi rule ID tham chiếu phải tồn tại trong `manifest.json` (parity test).
- **Depends On**: `assets/devenv/linter/manifest.json`, `assets/agents/skills/only-one-nestjs-development/scripts/check-structure.ts`.

> **Action**: Cập nhật mục ESLint Enforcement và bổ sung Strict Blueprint Hard-Stop Gate.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/SKILL.md
+++ b/assets/agents/skills/only-one-nestjs-development/SKILL.md
@@ -11,7 +11,10 @@
 This skill enforces enterprise architectural standards, patterns, and reuse-first principles across NestJS backend services.
 
 ## Deterministic ESLint Enforcement (`assets/devenv/linter/combos.json` — `nestjs-api`)
-- `[ENFORCED BY ESLINT]`: `architecture/*`, `typescript/*` (`member-ordering`), `clean-code/*` (`async-safety`), `imports/*`, `nestjs/*` (`enum-conventions`, `class-member-ordering`, `controller-response`, `controller-structure`, `dto-layout`), `tests/*`, `jest/*` (Jest only). Run `/only-one-eslint-setup` to enable them.
+- `[ENFORCED BY ESLINT]`: `architecture/architectural-boundaries`, `architecture/directory-conventions`, `typescript/member-ordering`, `clean-code/async-safety`, `nestjs/layer-boundaries`, `nestjs/controller-conventions`, `nestjs/class-member-ordering`, `nestjs/dto-layout`, `nestjs/enum-conventions`, `nestjs/profile-conventions`, `nestjs/no-types-in-service`, `nestjs/no-hardcoded-exception-string`, opt-in `nestjs/blueprint-base-classes`. Run `/only-one-eslint-setup` to enable them.
+- `[REPO STRUCTURE GATE]`: Run `check-structure.ts` (`validateNestStructure`) before reporting completion. Stop and ask the user before creating any directory outside the Strict Blueprint allowlist (`src/{common,constant,database,decorators,exceptions,filters,guards,interceptors,interfaces,migrations,modules,shared,types}` and module `{constants,controllers,dtos,entities,enums,helpers,interfaces,profiles,services,_tests}`).
+- **AutoMapper Mandate**: Keep `*.profile.ts` extending `AutomapperProfile` (`@automapper/nestjs`, `@automapper/core`, `@automapper/classes`) — never put DB/ORM calls inside profiles.
+- **Enforcement Priority**: ESLint plugin rules (`'error'`) → ESLint custom rules → `check-structure.ts` → this skill (only rules ESLint cannot check).
```

### 33. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Loại bỏ rò rỉ MikroORM (`@Property`, `tableName`, `new Collection`), đồng bộ TypeORM chuẩn `cii-tms-be`.
- **Target Symbols / AST Seams**: `Code Example`.
- **Invariants**: Giữ `@AutoMap()` trên scalar fields.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`.

> **Action**: Chuyển ví dụ Entity từ MikroORM sang TypeORM chuẩn `@Entity({ name, synchronize: false })` + `@Column()`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md
@@ -13,20 +13,20 @@
 
 ```ts
 import { AutoMap } from '@automapper/classes';
-import { Column, Entity, Index, ManyToOne, OneToMany } from 'typeorm';
-import { AbstractEntity } from '@/common/abstract.entity';
+import { Column, Entity, ManyToOne, OneToMany, Unique } from 'typeorm';
+import { AbstractEntity } from '@/common/entities/abstract.entity';
 
-@Entity({ tableName: 'features' })
-@Unique({ properties: ['code'], options: { cond: { deletedAt: null } } })
+@Entity({ name: 'features', synchronize: false })
+@Unique(['code'])
 export class FeatureEntity extends AbstractEntity {
-  @Property({ length: 100 })
+  @Column({ length: 100 })
   @AutoMap()
   code!: string;
 
-  @Property({ default: true })
+  @Column({ default: true })
   @AutoMap()
   enabled = true;
```

### 34. `[MODIFY]` `assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Loại bỏ MikroORM `wrap()`/`isInitialized()`, giữ chuẩn AutoMapper + TypeORM.
- **Target Symbols / AST Seams**: `Code Example`.
- **Invariants**: Không gọi Repository/ORM trong `*.profile.ts` (khớp `nestjs/profile-conventions`).
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`.

> **Action**: Cập nhật ví dụ mapping relation sang TypeORM safe check (`src.owner ?? null`, `src.items ?? []`).

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md
@@ -26,15 +26,11 @@
         FeatureDto,
         forMember(
           (dest) => dest.owner,
-          mapWith(OwnerDto, OwnerEntity, (src) =>
-            src.owner && wrap(src.owner).isInitialized() ? src.owner : null,
-          ),
+          mapWith(OwnerDto, OwnerEntity, (src) => src.owner ?? null),
         ),
         forMember(
           (dest) => dest.items,
-          mapWith(ItemDto, ItemEntity, (src) =>
-            src.items?.isInitialized() ? src.items.getItems() : [],
-          ),
+          mapWith(ItemDto, ItemEntity, (src) => src.items ?? []),
         ),
       );
```

### 35. `[MODIFY]` `assets/agents/skills/only-one-nextjs-development/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Nâng cấp thành Strict Blueprint Next.js App Router + Refine v5 + Antd v5 + next-intl v4, dẫn chiếu ESLint hợp nhất và `check-structure.ts`.
- **Target Symbols / AST Seams**: `Deterministic ESLint Enforcement`.
- **Invariants**: Mọi rule ID tham chiếu phải tồn tại trong `manifest.json` (parity test).
- **Depends On**: `assets/devenv/linter/manifest.json`, `assets/agents/skills/only-one-nextjs-development/scripts/check-structure.ts`.

> **Action**: Cập nhật mục ESLint Enforcement và bổ sung Strict Blueprint Hard-Stop Gate.

```diff
--- a/assets/agents/skills/only-one-nextjs-development/SKILL.md
+++ b/assets/agents/skills/only-one-nextjs-development/SKILL.md
@@ -11,7 +11,10 @@
 This skill provides comprehensive frontend engineering guidelines, React patterns, and reuse-first principles for Next.js applications.
 
 ## Deterministic ESLint Enforcement (`assets/devenv/linter/combos.json` — `nextjs-app` / `reactjs-spa`)
-- `[ENFORCED BY ESLINT]`: `architecture/*`, `typescript/*` (`member-ordering`, `no-inline-object-type`, `no-type-alias`), `clean-code/*` (`async-safety`), `imports/*`, `reactjs/*` (`declaration-order`, `type-conventions`, `no-raw-fetch-in-ui`, `jsx-spacing`, opt-in `no-manual-memo`), `nextjs/*` (`page-file-isolation`, `no-default-export-in-components`, `no-server-import-in-client`, `app-colocation`, `app-parts`, `barrel-imports`, `no-wrapper-page`, `types-per-entity`), `design-system/*`, `i18n/*`, `tests/*`. Run `/only-one-eslint-setup` to enable them.
+- `[ENFORCED BY ESLINT]`: `architecture/architectural-boundaries`, `architecture/directory-conventions`, `typescript/member-ordering`, `typescript/no-inline-object-type`, `typescript/no-type-alias`, `clean-code/async-safety`, `reactjs/declaration-order`, `reactjs/type-conventions`, `reactjs/no-raw-fetch-in-ui`, `reactjs/jsx-spacing`, opt-in `reactjs/no-manual-memo`, `nextjs/app-router-conventions`, `nextjs/client-boundary`, `nextjs/no-default-export-in-components`, `nextjs/barrel-imports`, `nextjs/types-per-entity`, `design-system/no-raw-ui-primitives`, `design-system/no-raw-html-elements`, `design-system/strict-design-tokens`, `i18n/strict-i18n`. Run `/only-one-eslint-setup` to enable them.
+- `[REPO STRUCTURE GATE]`: Run `check-structure.ts` (`validateNextStructure`) before reporting completion. Stop and ask the user before creating any directory outside the Strict Blueprint allowlist (`src/{app,components,config,constants,contexts,enums,hooks,interfaces,libs,providers,server,services,stores,styles,types,utilities}` and `src/components/{containers,custom-antd,display,feedback,forms,layout}`). Never create `src/pages/`.
+- **Strict Stack**: Next.js App Router, React 19, Refine v5, Ant Design v5 (wrapped in `custom-antd/`), Tailwind CSS, Zustand v5, `next-intl` (no `next-i18next`), Axios.
+- **Enforcement Priority**: ESLint plugin rules (`'error'`) → ESLint custom rules → `check-structure.ts` → this skill (only rules ESLint cannot check).
```

### 36. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Nâng version 2 skill lên `0.0.5` để cơ chế sync nhận diện bản cập nhật.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Không đổi `name` hoặc `sourceType`.
- **Depends On**: `assets/agents/skills/only-one-nestjs-development/SKILL.md`, `assets/agents/skills/only-one-nextjs-development/SKILL.md`.

> **Action**: Tăng version `only-one-nestjs-development` và `only-one-nextjs-development` từ `0.0.4` lên `0.0.5`.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -286,12 +286,12 @@
     },
     {
         name: 'only-one-nestjs-development',
-        version: '0.0.4',
+        version: '0.0.5',
         description: 'Use for NestJS development with selectively loaded architecture references.',
         sourceType: 'local',
     },
     {
         name: 'only-one-nextjs-development',
-        version: '0.0.4',
+        version: '0.0.5',
         description: 'Use for Next.js and React development with selectively loaded references.',
         sourceType: 'local',
     },
```
