---
status: done
slug: nestjs-skill-real-code-parity
created_at: 2026-12-19T14:01:00.000Z
started_at: 2026-12-19
completed_at: 2026-12-19
pr_url: ~
branch: ~
apply_mode: current-branch
evidence: file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612192059-nestjs-skill-real-code-parity/evidence.md
---

# Plan: Chuẩn hóa toàn bộ NestJS skill theo code thật cii-tms-be (3 file ngoài + 10 file module/)

> **Chế độ Apply (`apply_mode`)**: `current-branch` _(Gợi ý mặc định)_
>
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/nestjs-skill-real-code-parity` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
test/core/linter/
└── strict-blueprint-docs.test.ts                                   [MODIFY] Quét đệ quy, khóa 13 file BE + chống hồi quy pattern cũ

assets/agents/skills/only-one-nestjs-development/
├── SKILL.md                                                        [MODIFY] Cập nhật bảng định tuyến theo 13 file BE mới
└── references/
    ├── nestjs-architecture.md                                      [MODIFY] Tổng quan kiến trúc, mẫu <feature>.module.ts, bảng tra cứu
    ├── composition-shared-architecture.md                          [MODIFY] Viết lại toàn bộ theo cii-tms-be/src/shared/ thật
    ├── common-foundation-architecture.md                           [NEW] Catalog duy nhất cho thành phần chung cấp src/
    ├── request-dto-architecture.md                                 [DELETE] Gộp vào module/dto-architecture.md
    ├── response-dto-architecture.md                                [DELETE] Gộp vào module/dto-architecture.md
    └── module/
        ├── constants-architecture.md                               [NEW] Chuẩn constants/{common,errors,pagination}/
        ├── controller-architecture.md                              [MODIFY+MOVE] BaseController<T, D> + @Access + @/decorators
        ├── dto-architecture.md                                     [NEW] Hợp nhất Request DTO + Response DTO theo code thật
        ├── entity-architecture.md                                  [MODIFY+MOVE] AbstractEntity (uuidv7, audit) + @AutoMap enum/Date
        ├── enum-architecture.md                                    [MODIFY+MOVE] enums/*.enum.ts (+ ngoại lệ lịch sử)
        ├── helper-architecture.md                                  [MODIFY+MOVE] Class static helper (*.helper.ts, + ngoại lệ lịch sử)
        ├── interfaces-architecture.md                              [NEW] Chuẩn interfaces/ nội bộ module
        ├── mapping-profile-architecture.md                         [MODIFY+MOVE] override get profile() + map chéo module
        ├── service-architecture.md                                 [MODIFY+MOVE] BaseService<T, D> + AppException + enrichDtos
        └── test-architecture.md                                    [MODIFY+MOVE] Factory build() + assert appError.code
```

## Section 1.5. Story Board

### Story 1: Ánh xạ 1-1 giữa cấu trúc `cii-tms-be` và `only-one-nestjs-development/references/`

- **Given**: Agent mở skill `only-one-nestjs-development` để thiết kế hoặc sửa một module NestJS.
- **When**: Agent tra cứu `references/` (3 file tổng quan/chung + 10 file `module/`).
- **Then**: Mọi thư mục trong `src/modules/<feature>/` có đúng 1 file chuẩn, mọi hợp đồng khớp code thật `cii-tms-be`, và `strict-blueprint-docs.test.ts` chặn mọi hồi quy.

```mermaid
flowchart LR
    S1["SKILL.md"] --> S2["3 file ngoài: nestjs / shared / foundation"]
    S1 --> S3["10 file module/: ánh xạ 1-1 thư mục"]
    S2 --> S4["strict-blueprint-docs.test.ts PASS"]
    S3 --> S4
```

## Section 2. File Changes & Unified Diffs

> **Quy ước di chuyển khi apply**: Sau khi patch nội dung 7 file `[MODIFY+MOVE]` (Tasks 4, 5, 9, 10, 11, 12, 13), di chuyển chúng từ `references/` vào `references/module/`. Ba file `nestjs-architecture.md`, `composition-shared-architecture.md`, và `common-foundation-architecture.md` giữ trực tiếp tại `references/`.

```mermaid
flowchart TD
    QA["Wave 1 - Track QA: strict-blueprint-docs.test.ts"] --> Shared["Wave 2: 3 file ngoài"]
    Shared --> Mod["Wave 2: 10 file module/ + xóa 2 file DTO cũ"]
    Mod --> Skill["Wave 2: SKILL.md routing matrix"]
```

### 1. [MODIFY] test/core/linter/strict-blueprint-docs.test.ts

- **Status**: pending
- **Status**: done
- **Task Type**: code
- **Wave**: 1 (Track QA)
- **Context**: Quét đệ quy `references/`, nâng kỳ vọng BE từ 11 lên **13 file**, và chặn 22 pattern giả định/cũ.
- **Target Symbols / AST Seams**: `BE_ONLY_FORBIDDEN_PATTERNS`, `listMarkdownFiles`, `describe('Strict Blueprint Skill Docs (Zero Legacy Drift)')`
- **Invariants**: Không phá kiểm tra 12 file FE; fail ngay nếu thiếu bất kỳ hợp đồng thật nào hoặc còn pattern cũ.
- **Depends On**: none

- [ ] Bổ sung `BE_ONLY_FORBIDDEN_PATTERNS` và `listMarkdownFiles()`.
- [ ] Khẳng định `beRefs` có đúng **13 file**, kiểm tra hợp đồng thật trong `shared`, `foundation`, `controller`, `service`, `dto`, `entity`, `constants`, `interfaces`.

```diff
--- a/test/core/linter/strict-blueprint-docs.test.ts
+++ b/test/core/linter/strict-blueprint-docs.test.ts
@@ -20,10 +20,48 @@ const FORBIDDEN_PATTERNS = [
     /\bOrderDetailDrawerProps\b/,
 ];

+const BE_ONLY_FORBIDDEN_PATTERNS = [
+    /api-config\.service\.ts/,
+    /distributed-lock\.service\.ts/,
+    /payload-seal\.service\.ts/,
+    /abstract-api\.service\.ts/,
+    /base-cron\.service\.ts/,
+    /\bs3\.service\.ts/,
+    /\botp\.service\.ts/,
+    /\bupload\.service\.ts/,
+    /translation\.service\.ts/,
+    /localize\.service\.ts/,
+    /validator\.service\.ts/,
+    /@\/common\/base\.controller/,
+    /@\/common\/base\.service/,
+    /@\/common\/abstract\.dto/,
+    /@\/common\/decorators/,
+    /@Auth\(/,
+    /@Permissions\(/,
+    /@ApiResponseDto\(/,
+    /this\.getResponse\(/,
+    /Promise<ResponseDto</,
+    /\b(?:createEntity|updatePartial|deleteEntity)\b/,
+    /NotFoundException\(AppError\./,
+];
+
+const listMarkdownFiles = (dir: string, prefix = ''): string[] => {
+    const results: string[] = [];
+    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
+        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
+        if (entry.isDirectory()) {
+            results.push(...listMarkdownFiles(path.join(dir, entry.name), rel));
+        } else if (entry.name.endsWith('.md')) {
+            results.push(rel);
+        }
+    }
+    return results;
+};
+
 describe('Strict Blueprint Skill Docs (Zero Legacy Drift)', () => {
-    it('verifies all 11 BE and 12 FE reference files exist with zero legacy drift terms', () => {
-        const beRefs = fs.readdirSync(path.join(BE_DIR, 'references')).filter((f) => f.endsWith('.md'));
+    it('verifies all 13 BE and 12 FE reference files exist with zero legacy drift terms', () => {
+        const beRefs = listMarkdownFiles(path.join(BE_DIR, 'references'));
         const feRefs = fs.readdirSync(path.join(FE_DIR, 'references')).filter((f) => f.endsWith('.md'));

-        expect(beRefs).toHaveLength(11);
+        expect(beRefs).toHaveLength(13);
         expect(feRefs).toHaveLength(12);

         const allFiles = [
@@ -43,6 +81,53 @@ describe('Strict Blueprint Skill Docs (Zero Legacy Drift)', () => {
         }
     });

+    it('enforces real cii-tms-be contracts across all 13 BE reference files', () => {
+        const beRefs = listMarkdownFiles(path.join(BE_DIR, 'references'));
+
+        for (const file of beRefs) {
+            const content = fs.readFileSync(path.join(BE_DIR, 'references', file), 'utf-8');
+
+            for (const pattern of BE_ONLY_FORBIDDEN_PATTERNS) {
+                expect(content, `${file} matched forbidden BE pattern ${pattern}`).not.toMatch(pattern);
+            }
+        }
+
+        const readRef = (name: string): string =>
+            fs.readFileSync(path.join(BE_DIR, 'references', name), 'utf-8');
+
+        const sharedDoc = readRef('composition-shared-architecture.md');
+        expect(sharedDoc).toContain('app-config.service.ts');
+        expect(sharedDoc).toContain('redis-lock.service.ts');
+        expect(sharedDoc).toContain('middleware/');
+        expect(sharedDoc).toContain('typeorm/strategies/');
+
+        const foundationDoc = readRef('common-foundation-architecture.md');
+        expect(foundationDoc).toContain('src/decorators/');
+        expect(foundationDoc).toContain('src/exceptions/');
+        expect(foundationDoc).toContain('transform-response.interceptor.ts');
+
+        const controllerDoc = readRef('module/controller-architecture.md');
+        expect(controllerDoc).toContain('BaseController<');
+        expect(controllerDoc).toContain('@Access(');
+        expect(controllerDoc).toContain("from '@/decorators'");
+
+        const serviceDoc = readRef('module/service-architecture.md');
+        expect(serviceDoc).toContain('BaseService<');
+        expect(serviceDoc).toContain('enrichDtos');
+        expect(serviceDoc).toContain('AppException(');
+
+        const dtoDoc = readRef('module/dto-architecture.md');
+        expect(dtoDoc).toContain('@ApiResponseProperty');
+        expect(dtoDoc).toContain('@Exclude()');
+        expect(dtoDoc).toContain("from '@/decorators'");
+
+        const entityDoc = readRef('module/entity-architecture.md');
+        expect(entityDoc).toContain('public.uuidv7()');
+        expect(entityDoc).toContain('@AutoMap(() => String)');
+
+        expect(readRef('module/constants-architecture.md')).toContain('createPaginationConfig');
+        expect(readRef('module/interfaces-architecture.md')).toContain('interfaces/index.ts');
+    });
+
     it('enforces placement map keywords in BE and FE SKILL.md', () => {
```

### 2. [MODIFY] assets/agents/skills/only-one-nestjs-development/references/composition-shared-architecture.md

- **Status**: pending
- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Viết lại toàn bộ cấu trúc `src/shared/` theo đúng 8 thư mục và 8 service thật của `cii-tms-be`.
- **Target Symbols / AST Seams**: `src/shared/`, `SharedModule`, `src/common/base/`
- **Invariants**: Giữ trực tiếp tại `references/`; không còn service giả định.
- **Depends On**: 1

- [ ] Thay cây thư mục `src/shared/` bằng cấu trúc thật và sửa đường dẫn `BaseController`, `BaseService`, `AbstractEntity`.

````diff
--- a/assets/agents/skills/only-one-nestjs-development/references/composition-shared-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/composition-shared-architecture.md
@@ -12,40 +12,48 @@ The Composition Root wires feature modules into the central application (`AppMod
 - **Locations**:
   - Root composition: `AppModule` (`src/app.module.ts`)
   - Shared module container: `SharedModule` (`src/shared/shared.module.ts`)
-  - Common base classes: `BaseController`, `BaseService`, `AbstractEntity` (`src/common/`)
+  - Common base classes:
+    - `BaseController` (`src/common/base/base.controller.ts`, export từ `@/common/base`)
+    - `BaseService` (`src/common/base/base.service.ts`, export từ `@/common/base`)
+    - `AbstractEntity` (`src/common/entities/abstract.entity.ts`, export từ `@/common/entities`)
+    - `AbstractDto` (`src/common/dto/abstract.dto.ts`)

 ---

 ## Standard Components of `src/shared/`

 The `src/shared/` layer should house cross-cutting services and utilities that are domain-agnostic or shared across multiple feature domains:

 ```text
 src/shared/
-├── shared.module.ts         # Central Global/Shared Module registering and exporting shared services
-├── services/                # Cross-cutting infrastructure & integration services
-│   ├── api-config.service.ts       # Typed environment config & secret resolution
-│   ├── logger.service.ts           # Centralized structured logger
-│   ├── cache.service.ts            # Redis / memory caching abstractions
-│   ├── distributed-lock.service.ts # Redlock / concurrency lock management
-│   ├── http.service.ts             # Resilient HTTP client wrapper (Axios / Fetch with retry)
-│   ├── s3.service.ts               # AWS S3 / Cloud Object Storage integration
-│   ├── upload.service.ts           # File upload validation & CDN processing
-│   ├── otp.service.ts              # One-time password generation & SMS/Email delivery
-│   ├── payload-seal.service.ts     # HMAC signature verification & payload encryption
-│   ├── translation.service.ts      # Multi-language localization & translation helpers
-│   ├── localize.service.ts         # Runtime locale resolution & string formatting
-│   ├── validator.service.ts        # Custom data format validators
-│   ├── abstract-api.service.ts     # Abstract base for third-party API clients
-│   └── base-cron.service.ts        # Base scheduler with error handling & lock safety
-├── middlewares/             # Global / shared HTTP middlewares (e.g., logger.middleware.ts)
-├── profiles/                # Shared AutoMapper profiles (e.g., translation.profile.ts)
-└── providers/               # Dynamic factory providers & third-party SDK clients
+├── shared.module.ts         # @Global() module đăng ký và export shared services, helpers, Redis, HttpModule, AutomapperModule
+├── constants/               # Hằng số dùng chung cho tầng shared (shared-service.constant.ts)
+├── helpers/                 # Shared helpers không phụ thuộc domain (axios.helper.ts, file-helper.ts, string-helper.ts, typeorm.helper.ts, unique.helper.ts)
+├── interfaces/              # Type/interface cho config, JWT payload, file, TypeORM relation, unique check
+├── middleware/              # HTTP middleware dùng chung (app.logger.middleware.ts)
+├── services/                # Cross-cutting infrastructure services
+│   ├── _tests/                     # Unit tests (app-config, crypto, logger)
+│   ├── app-config.service.ts       # Typed environment config & Redis/DB settings
+│   ├── base-http.service.ts        # HTTP client wrapper (Axios)
+│   ├── cache.service.ts            # Redis / cache abstraction
+│   ├── crypto.service.ts           # Encryption, hashing & signing helpers
+│   ├── local-file.service.ts       # Local file storage & lifecycle handling
+│   ├── logger.service.ts           # Structured logger (TRANSIENT scope theo INQUIRER khi inject qua DI)
+│   ├── redis-lock.service.ts       # Distributed lock dựa trên Redis
+│   └── utils.service.ts            # General utility service (hash, random, helper tĩnh)
+├── strategy/                # Auth strategy dùng chung (jwt.strategy.ts)
+├── swagger/                 # Swagger setup bootstrap (setup.ts)
+└── typeorm/
+    └── strategies/          # TypeORM naming strategy (snake-naming.strategy.ts)
 ```

 ---

@@ -60,11 +68,11 @@ src/shared/
 ## Guidelines & Rules

 - ✅ **Standard Abstraction Reuse**:
-  - Feature Controllers must extend `BaseController` to format responses via `ResponseDto`.
-  - Persistence Services must extend `BaseService`.
+  - Feature Controllers must extend `BaseController<T, D>` from `@/common/base` and return DTOs directly.
+  - Persistence Services must extend `BaseService<T, D>` from `@/common/base`.
   - Persistence Entities must extend `AbstractEntity` (UUID primary key, audit timestamps, soft delete support).
-  - Inject shared infrastructure services (`ApiConfigService`, `LoggerService`, `CacheService`, `DistributedLockService`) from `SharedModule` rather than creating ad-hoc implementations in feature modules.
+  - Inject shared infrastructure services (`AppConfigService`, `LoggerService`, `CacheService`, `RedisLockService`, `BaseHttpService`, `CryptoService`, `LocalFileService`, `UtilsService`) from `SharedModule` rather than creating ad-hoc implementations in feature modules.
 - ✅ **Global / Shared Exports**:
-  - `SharedModule` should be decorated with `@Global()` or explicitly imported by feature modules.
-  - All shared services must be listed in both `providers` and `exports` arrays of `SharedModule`.
+  - `SharedModule` is decorated with `@Global()` and exports `providers`, `helpers` (`FileHelper`), `LoggerService`, `Redis`, `HttpModule`, and `AutomapperModule`.
+  - All shared services must be listed in both `providers` and `exports` arrays of `SharedModule`.
````

### 3. [NEW] assets/agents/skills/only-one-nestjs-development/references/common-foundation-architecture.md

- **Status**: pending
- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Tạo 1 file catalog duy nhất cho toàn bộ thành phần chung cấp `src/` để agent tra cứu tái sử dụng.
- **Target Symbols / AST Seams**: `src/common/`, `src/decorators/`, `src/constant/`, `src/exceptions/`, `src/filters/`, `src/guards/`, `src/interceptors/`, `src/database/`
- **Invariants**: Giữ trực tiếp tại `references/`; tách `src/migrations/` khỏi common catalog.
- **Depends On**: 1

- [ ] Lập bảng catalog đầy đủ 10 thư mục foundation thật và sơ đồ HTTP pipeline.

````diff
--- /dev/null
+++ b/assets/agents/skills/only-one-nestjs-development/references/common-foundation-architecture.md
@@ -0,0 +1,43 @@
+# Common & Foundation Components (`cii-tms-be/src/`)
+
+> **Mục đích**: Một bản đồ duy nhất liệt kê các thành phần chung đã xây sẵn ở cấp `src/`. Agent phải kiểm tra file này trước khi viết decorator, exception, guard, filter, interceptor, pipe hoặc tiện ích mới.
+> **Quy tắc sửa đổi**: Được sửa/mở rộng tại đúng chỗ khi yêu cầu hệ thống cần (giữ tương thích ngược, cấm copy-paste vào `src/modules/<feature>/`).
+> **Phạm vi loại trừ**: `src/migrations/` không thuộc common catalog. Các module hạ tầng/chia sẻ thuộc `composition-shared-architecture.md` (`src/shared/`).
+
+## Catalog nhanh theo thư mục
+
+| Thư mục (`src/`) | Thành phần chính đã có | Khi nào sử dụng / mở rộng |
+| :--- | :--- | :--- |
+| `common/` | `base/` (`BaseController`, `BaseService`), `dto/` (`AbstractDto`, `BasePaginationRequestDto`, `IPayloadDto`, `DeleteManyRequestDto`), `entities/` (`AbstractEntity`), `enums/` (`file`, `http`, `mime-type`, `sort-order`), `interfaces/` (`IBaseController`, `IBaseService`), `pagination/` (`createPaginationConfig`), `pipes/` (`validate-date.pipe.ts`), `transformers/` (`numeric.ts`) | Mọi module nghiệp vụ kế thừa base class, DTO phân trang/audit, pipe và transformer chung. |
+| `decorators/` | `access/` (`@Access`), `field/` (`@StringField`, `@EmailField`, `@PasswordField`, `@PhoneFieldOptional`, `@EnumField`, `@BooleanField`), `http/` (`@Get`, `@Post`, `@Put`, `@Delete`, `@User`, `@UUIDParam`), `swagger/` (`base-response`, `file`, `property`), `transform/`, `validation/` (`@IsUndefinable`, `is-equal-field`, `not-equal-field`) | Luôn ưu tiên import từ `@/decorators` thay vì `@nestjs/common` hoặc viết decorator lặp. |
+| `constant/` | `access.ts` (`ALL_ROLES`, `CONTROLLER_ACCESS`), `config.ts`, `error-code.ts` (`AppError`, `IAppError`), `permission.ts` (`UserRoleEnum`), `schedule.ts` | Khai báo hằng số toàn hệ thống, phân quyền truy cập và chuẩn mã lỗi `IAppError`. |
+| `exceptions/` | `app.exception.ts` (`AppException`), `custom-error.exception.ts`, `file-not-image.exception.ts` | Throw lỗi nghiệp vụ thống nhất trong Service thay vì exception mặc định với chuỗi cứng. |
+| `filters/` | `all-exception.filter.ts`, `http-exception.filter.ts` | Bắt và chuẩn hóa toàn bộ exception ở tầng HTTP global. |
+| `guards/` | `access.guard.ts`, `auth.guard.ts`, `jwt-auth.guard.ts`, `secret.guard.ts` | Bảo vệ route theo JWT, vai trò `@Access` và khóa bí mật nội bộ. |
+| `interceptors/` | `transform-response.interceptor.ts` | Tự động đóng gói phản hồi từ Controller (do đó Controller trả DTO trực tiếp). |
+| `database/` | `connections/` (`ormconfig.ts`), `migration-runner/`, `credentials/`, `polyfills/`, `sql/` | Cấu hình DataSource, chạy migration tự động và polyfill TypeORM. |
+| `interfaces/` | `app.interface.ts`, `swagger-config.interface.ts` | Interface toàn cục cho cấu hình ứng dụng và Swagger. |
+| `types/` | `payload-types.ts`, `onnxruntime-node.d.ts` | Global type declarations và payload typing dùng chung. |
+
+## Pipeline xử lý một HTTP Request
+
+```mermaid
+flowchart LR
+    Req["HTTP Request"] --> MW["middleware (src/shared/)"]
+    MW --> Guard["guards (auth / access)"]
+    Guard --> Pipe["Validation / Pipes"]
+    Pipe --> Ctrl["Controller (trả DTO trực tiếp)"]
+    Ctrl --> Int["transform-response.interceptor.ts"]
+    Int --> Res["HTTP Response"]
+    Pipe -.-> Filter["filters (all / http exception)"]
+    Ctrl -.-> Filter
+```
+
+## Quy tắc bắt buộc cho Agent
+
+- ✅ **Tra cứu trước khi tạo mới**: Kiểm tra `src/common/`, `src/decorators/`, `src/constant/`, `src/shared/` trước khi tạo helper/decorator/exception mới.
+- ✅ **Đúng tầng khi mở rộng**: Cần thêm field decorator → thêm vào `src/decorators/field/`; cần mã lỗi toàn cục → `src/constant/error-code.ts`; cần lỗi riêng 1 feature → `src/modules/<feature>/constants/errors/`.
+- ❌ **Không tự bọc response ở Controller**: `transform-response.interceptor.ts` đã xử lý tập trung — Controller luôn trả thẳng DTO / `boolean` / `Paginated<D>`.
+- ❌ **Không bỏ qua `@Access` và `@/decorators`**: Chỉ dùng decorator mặc định `@nestjs/common` khi `src/decorators/` chưa có wrapper tương ứng.
````

### 4. [MODIFY] assets/agents/skills/only-one-nestjs-development/references/controller-architecture.md

- **Status**: pending
- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Viết lại toàn bộ theo `BaseController<T, D>`, `@Access`, custom HTTP decorators từ `@/decorators`; sau đó chuyển vào `references/module/`.
- **Target Symbols / AST Seams**: `FeatureController`, `BaseController<T, D>`, `@Access`
- **Invariants**: Xóa sạch `@Auth`, `@Permissions`, `@ApiResponseDto`, `ResponseDto`, `getResponse()`.
- **Depends On**: 1

- [ ] Patch nội dung khớp `user.controller.ts` và move sang `references/module/controller-architecture.md`.

````diff
--- a/assets/agents/skills/only-one-nestjs-development/references/controller-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/controller-architecture.md
@@ -11,69 +11,78 @@ Controllers act as HTTP transport adapters: binding requests, checking authentic
 ## Code Example

 ```ts
-import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
-import { ApiBearerAuth, ApiNotFoundResponse, ApiParam, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
-import { BaseController } from '@/common/base.controller';
-import { Auth, Permissions, UUIDParam } from '@/common/decorators';
-import { PermissionActions, PermissionGroups } from '@/common/constants';
-import { ResponseDto } from '@/common/dto/response.dto';
-import { ApiResponseDto } from '@/common/decorators/api-response-dto.decorator';
+import { Body, Controller } from '@nestjs/common';
+import { ApiTags } from '@nestjs/swagger';
+
+import { BaseController } from '@/common/base';
+import { IPayloadDto } from '@/common/dto/payload.dto';
+import { IPaginationEntity } from '@/common/interfaces/base-controller.interface';
+import { ALL_ROLES, CONTROLLER_ACCESS } from '@/constant/access';
+import { Access, Delete, Get, Post, Put, User, UUIDParam } from '@/decorators';
+
+import { FEATURE_PAGINATION_CONFIG } from '../constants/pagination/feature-pagination.config';
+import { CreateFeatureRequestDto, UpdateFeatureRequestDto } from '../dtos/requests';
+import { FeatureDto } from '../dtos/responses';
 import { FeatureService } from '../services';
-import { CreateFeatureRequest } from '../dtos/requests';
-import { FeatureDto } from '../dtos/responses';

 @Controller('features')
-@ApiTags('features')
-@ApiBearerAuth()
-@Auth()
-@ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
-export class FeatureController extends BaseController {
-  constructor(private readonly featureService: FeatureService) {
-    super();
-  }
-
-  @Post()
-  @Permissions(PermissionGroups.FEATURE, PermissionActions.CREATE)
-  @HttpCode(HttpStatus.OK)
-  @ApiResponseDto({ type: FeatureDto })
-  async create(
-    @Body() request: CreateFeatureRequest,
-  ): Promise<ResponseDto<FeatureDto>> {
-    const result = await this.featureService.create(request);
-    return this.getResponse(true, result);
-  }
-
-  @Get(':id')
-  @Permissions(PermissionGroups.FEATURE, PermissionActions.READ)
-  @ApiParam({ name: 'id', format: 'uuid' })
-  @ApiResponseDto({ type: FeatureDto })
-  @ApiNotFoundResponse({ description: 'Feature was not found.' })
-  async getOne(@UUIDParam('id') id: string): Promise<ResponseDto<FeatureDto>> {
-    const result = await this.featureService.getOne(id);
-    return this.getResponse(true, result);
-  }
-
-  @Get('public/active')
-  @Auth({ options: { public: true } })
-  @ApiResponseDto({ type: FeatureDto, isArray: true })
-  async getPublicActive(): Promise<ResponseDto<FeatureDto[]>> {
-    const result = await this.featureService.getPublicActive();
-    return this.getResponse(true, result);
-  }
+@ApiTags('Features')
+@Access(CONTROLLER_ACCESS.FEATURE)
+export class FeatureController extends BaseController<IPaginationEntity<typeof FEATURE_PAGINATION_CONFIG>, FeatureDto> {
+    constructor(private readonly featureService: FeatureService) {
+        super(featureService, FEATURE_PAGINATION_CONFIG);
+    }
+
+    @Get({
+        path: 'summary',
+        summary: 'Get feature summary',
+        responseDto: FeatureDto,
+    })
+    @Access(ALL_ROLES)
+    async getSummary(@User() user: IPayloadDto): Promise<FeatureDto> {
+        const result = await this.featureService.getSummary(user.id);
+        return result;
+    }
+
+    @Post({
+        summary: 'Create feature',
+        responseDto: FeatureDto,
+    })
+    async create(@Body() dto: CreateFeatureRequestDto, @User() user: IPayloadDto): Promise<FeatureDto> {
+        const result = await this.featureService.createByActor(user.id, dto);
+        return result;
+    }
+
+    @Put({
+        path: ':id',
+        summary: 'Update feature',
+        responseDto: Boolean,
+    })
+    async update(@UUIDParam('id') id: string, @Body() dto: UpdateFeatureRequestDto, @User() user: IPayloadDto): Promise<boolean> {
+        const result = await this.featureService.updateByActor(user.id, id, dto);
+        return result;
+    }
+
+    @Delete({
+        path: ':id',
+        summary: 'Delete feature',
+        responseDto: Boolean,
+    })
+    async delete(@UUIDParam('id') id: string, @User() user?: IPayloadDto): Promise<boolean> {
+        const result = await this.featureService.removeByActor(user.id, id);
+        return result;
+    }
 }
 ```

 ## Guidelines & Rules

-- ✅ **Inheritance & Binding**: Controllers must extend `BaseController`. Bind parameters with `@Body()` / `@Query()` typed to request DTOs and use `@UUIDParam()` for UUID route parameters.
-- ✅ **Security & Authorization (`@Auth` & `@Permissions`)**:
-  - **Class-Level `@Auth()`**: Apply `@Auth()` at the controller class level so all feature endpoints are secured by default with JWT authentication and documented via `@ApiBearerAuth()`.
-  - **Route-Level `@Permissions(group, action)`**: Enforce granular RBAC permission checks on individual routes matching specific domain actions (e.g., `PermissionGroups.FEATURE, PermissionActions.CREATE` / `READ` / `UPDATE` / `DELETE`).
-  - **Public Route Override**: When the controller class is guarded by `@Auth()`, override specific public endpoints using `@Auth({ options: { public: true } })`.
-- ✅ **Swagger Documentation**:
-  - Declare OpenAPI operations and response schemas (`@ApiResponseDto`).
-  - Document expected error status codes (`400` validation, `401` unauthorized, `403` forbidden, `404` not found, `409` conflict).
-- ✅ **Result Processing**: Invoke services and capture async results into descriptive variables before formatting the response (`const result = await this.featureService...; return this.getResponse(true, result);`).
+- ✅ **Inheritance & Binding**: Controllers extend `BaseController<IPaginationEntity<typeof FEATURE_PAGINATION_CONFIG>, FeatureDto>` from `@/common/base` and pass `(service, paginationConfig)` to `super(...)`. Default CRUD endpoints (`getAll`, `getPagination`, `getById`, `deleteMany`, `delete`) are inherited and toggled via `IBaseControllerOptions`.
+- ✅ **Custom HTTP Decorators (`@/decorators`)**: Import ONLY `{ Body, Controller }` (or `@Query`) from `@nestjs/common`. Use custom object-options decorators (`@Get`, `@Post`, `@Put`, `@Delete` with `{ path?, summary, responseDto }`) from `@/decorators`.
+- ✅ **Security & Authorization (`@Access`)**: Apply `@Access(CONTROLLER_ACCESS.<FEATURE>)` at class level, override with `@Access(ALL_ROLES)` when any authenticated role can invoke. Extract user with `@User() user: IPayloadDto` and UUID params with `@UUIDParam('id')`.
+- ✅ **Result Processing**: Capture async results into a local variable and return DTO/primitive directly (`const result = await ...; return result;`). `transform-response.interceptor.ts` wraps responses globally.
 - ❌ **No Direct Database/Business Logic**: Never inject `DataSource` / Repositories, execute raw queries, map entities, or manage transactions directly within controllers.
-- ❌ **No Inline Await Calls**: Avoid inlining `await` directly inside `this.getResponse(true, await ...)` or returning raw promises; always capture the async service result into a local variable (`const result = await ...`) first to streamline breakpoint debugging.
-- ❌ **No Raw Entity Leaks**: Never return raw ORM entities directly across HTTP boundaries. Always return standardized `ResponseDto<TDto>`.
+- ❌ **No Inline Await Calls**: Avoid returning `await ...` directly on the return line; assign to a local variable first.
+- ❌ **No Raw Entity Leaks**: Never return raw ORM entities directly across HTTP boundaries. Always return typed DTOs, `boolean`, or `Paginated<D>`.
````

### 5. [MODIFY] assets/agents/skills/only-one-nestjs-development/references/service-architecture.md

- **Status**: pending
- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Viết lại theo `BaseService<T, D>`, `enrichDtos`, `AppException`; sau đó chuyển vào `references/module/`.
- **Target Symbols / AST Seams**: `FeatureService`, `BaseService<T, D>`, `enrichDtos`, `AppException`
- **Invariants**: Xóa sạch `createEntity`, `updatePartial`, `deleteEntity`, `NotFoundException(AppError.*)` cũ.
- **Depends On**: 1

- [ ] Patch nội dung khớp `base.service.ts` và move sang `references/module/service-architecture.md`.

````diff
--- a/assets/agents/skills/only-one-nestjs-development/references/service-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/service-architecture.md
@@ -1,6 +1,6 @@
 # Service Architecture (TypeORM + `BaseService`)

-> **Enforced by ESLint**: `nestjs/layer-boundaries`, `nestjs/class-member-ordering`, `nestjs/no-types-in-service`, `nestjs/no-hardcoded-exception-string`, `nestjs/blueprint-base-classes`. Inject TypeORM `Repository<T>` + `Mapper` + `LoggerService`; gọi `throw new AppException(FeatureError.*)` từ `constants/errors/`.
+> **Enforced by ESLint**: `nestjs/layer-boundaries`, `nestjs/class-member-ordering`, `nestjs/no-types-in-service`, `nestjs/no-hardcoded-exception-string`, `nestjs/blueprint-base-classes`. Kế thừa `BaseService<T, D>` từ `@/common/base`; gọi `throw new AppException(FeatureError.*)` từ `constants/errors/`.

 ## Responsibilities & Location

@@ -11,45 +11,38 @@ Services encapsulate use cases, business domain rules, persistence orchestration
 ## Code Example

 ```ts
-import { Injectable, NotFoundException } from '@nestjs/common';
+import type { Mapper } from '@automapper/core';
+import { InjectMapper } from '@automapper/nestjs';
+import { Injectable } from '@nestjs/common';
 import { InjectRepository } from '@nestjs/typeorm';
-import { DataSource, Repository } from 'typeorm';
-import { InjectMapper } from '@automapper/nestjs';
-import { Mapper } from '@automapper/core';
-import { BaseService } from '@/common/base.service';
-import { LoggerService } from '@/common/logger/logger.service';
-import { AppError } from '@/common/constants/app-error';
+import type { Repository } from 'typeorm';
+
+import { BaseService } from '@/common/base';
+import { AppException } from '@/exceptions/app.exception';
+
+import { FeatureError } from '../constants/errors';
+import { FeatureDto } from '../dtos/responses';
 import { FeatureEntity } from '../entities';
-import { FeatureDto } from '../dtos';

 @Injectable()
-export class FeatureService extends BaseService<FeatureEntity> {
-  constructor(
-    private readonly _dataSource: DataSource,
-    private readonly _logger: LoggerService,
-    @InjectMapper() private readonly _mapper: Mapper,
-    @InjectRepository(FeatureEntity)
-    private readonly _featureRepository: Repository<FeatureEntity>,
-  ) {
-    super(_featureRepository, _dataSource, _logger, 'FeatureService');
-  }
-
-  async getOne(id: string): Promise<FeatureDto> {
-    const result = await this.findById({ id, map: (item) => this.mapDto(item) });
-    if (!result) {
-      throw new NotFoundException(AppError.FeatureNotFound);
+export class FeatureService extends BaseService<FeatureEntity, FeatureDto> {
+    constructor(
+        @InjectMapper() mapper: Mapper,
+        @InjectRepository(FeatureEntity)
+        featureRepository: Repository<FeatureEntity>,
+    ) {
+        super(featureRepository, mapper, FeatureDto, FeatureService.name);
     }
-    return result;
-  }
-
-  private mapDto(entity: FeatureEntity): FeatureDto {
-    const mapped = this._mapper.map(entity, FeatureEntity, FeatureDto);
-    return mapped;
-  }
-
-  private mapDtoArray(entities: FeatureEntity[]): FeatureDto[] {
-    const mappedArray = this._mapper.mapArray(entities, FeatureEntity, FeatureDto);
-    return mappedArray;
-  }
+
+    async getOne(id: string): Promise<FeatureDto> {
+        const result = await this.findById(id);
+        if (!result) {
+            throw new AppException(FeatureError.FeatureNotFound);
+        }
+        return result;
+    }
+
+    protected override async enrichDtos(dtos: FeatureDto[]): Promise<FeatureDto[]> {
+        return dtos;
+    }
 }
 ```

 ## Guidelines & Rules

-- ✅ **Structure & Inheritance**: Extend `BaseService` for standard persistence capabilities. Order methods: public synchronous -> public asynchronous -> private synchronous -> private asynchronous.
+- ✅ **Structure & Inheritance**: Extend `BaseService<T, D>` from `@/common/base` and call `super(repository, mapper, DtoClass, ServiceName)`. `BaseService` internally instantiates `new LoggerService(serviceName)`. Order methods: public synchronous -> public asynchronous -> private synchronous -> private asynchronous.
 - ✅ **Debug-Friendly Return-by-Variable Convention**:
   - ALWAYS assign processing or `await` results to an explicit, descriptive variable before returning (`const result = await this.findById(...); return result;`).
   - ❌ **NEVER** return `await ...` directly or inline function calls on the return line without assignment.
@@ -57,10 +50,10 @@ export class FeatureService extends BaseService<FeatureEntity> {
 - ✅ **Proactive Refactoring & DRY**:
   - When authoring or modifying code, extract repeated logic patterns into **`private` helper methods** within the Service to boost readability, maintainability, and reusability.
-- ✅ **Default CRUD Operations**: Leverage `BaseService` built-in methods (`findById`, `createEntity`, `updatePartial`, `deleteEntity`, `findAll`, `findOneByFilter`, `exists`, `count`, `paginate`). Avoid ad-hoc `_em.findOne`/`_em.create`/`_em.flush` calls unless executing custom low-level workflows.
-- ✅ **Mapping Patterns**: Keep `mapDto` and `mapDtoArray` as isolated private helper methods utilizing AutoMapper.
+- ✅ **Default CRUD Operations**: Leverage `BaseService<T, D>` built-in methods: `findAll(options?)`, `findById(id, options?)`, `findOneByFilter(where, options?)`, `findListByFilter(where, options?)`, `create(data, user?)`, `createMany(data, user?)`, `update(id, data, user?)`, `delete(id, user?)`, `deleteMany(where)`, `deleteByIds(ids)`, `count(where)`, `exists(where)`, `getPaginationWithCustomQuery(query, config)`.
+- ✅ **Mapping & Enrichment Hook**: `BaseService` maps via `mapEntityToDto` / `mapDataToEntity`. Override `protected async enrichDtos(dtos: D[]): Promise<D[]>` to attach derived fields across all read paths.
 - ✅ **PATCH/Update Field Sanitization**: Use `pickDefined` to differentiate between omitted properties (`undefined`), explicit clearing (`null`), or empty arrays (`[]`).
-- ✅ **Error Handling & i18n**:
-  - All thrown exception keys must be declared in standard `AppError` constants with corresponding i18n translations.
-  - Never throw hardcoded string messages bypassing `AppError`.
+- ✅ **Error Handling**:
+  - Throw `new AppException(FeatureError.*)` using domain error classes (`constants/errors/<feature>-error.ts`) implementing `IAppError` from `@/constant/error-code`.
+  - Never throw hardcoded string messages bypassing `AppException` / `IAppError`.
   - Perform not-found, conflict, and foreign-key relation guard checks prior to executing destructive writes.
````

### 6. [NEW] assets/agents/skills/only-one-nestjs-development/references/module/dto-architecture.md

- **Status**: pending
- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Gộp `request-dto-architecture.md` và `response-dto-architecture.md` thành 1 file duy nhất đại diện cho `src/modules/<feature>/dtos/`.
- **Target Symbols / AST Seams**: `CreateFeatureRequestDto`, `UpdateFeatureRequestDto`, `FeatureDto`, `AbstractDto`
- **Invariants**: Import decorator từ `@/decorators`, `AbstractDto` từ `@/common/dto/abstract.dto`, dùng `@ApiResponseProperty` và `@Exclude()`/`@Expose()`.
- **Depends On**: 1

- [ ] Tạo `references/module/dto-architecture.md` bao phủ đầy đủ Request DTO, Response DTO và quy tắc barrel `dtos/index.ts`.

````diff
--- /dev/null
+++ b/assets/agents/skills/only-one-nestjs-development/references/module/dto-architecture.md
@@ -0,0 +1,85 @@
+# DTO Architecture (`dtos/{requests,responses}/`)
+
+> **Location**: `src/modules/<feature>/dtos/requests/*.request.dto.ts` và `src/modules/<feature>/dtos/responses/*.response.dto.ts`.
+> **Enforced by ESLint**: `nestjs/dto-layout`, `nestjs/layer-boundaries`, `typescript/member-ordering`.
+
+## Structure
+
+```text
+src/modules/<feature>/dtos/
+├── index.ts
+├── requests/
+│   ├── index.ts
+│   ├── create-<feature>.request.dto.ts
+│   └── update-<feature>.request.dto.ts
+└── responses/
+    ├── index.ts
+    └── <feature>.response.dto.ts
+```
+
+---
+
+## 1. Request DTO (`dtos/requests/*.request.dto.ts`)
+
+```ts
+import { AutoMap } from '@automapper/classes';
+
+import { BooleanField, EnumField, IsUndefinable, PhoneFieldOptional, StringField } from '@/decorators';
+
+import { FeatureStatusEnum } from '../../enums';
+
+export class CreateFeatureRequestDto {
+    @StringField({ maxLength: 200 })
+    @AutoMap()
+    name: string;
+
+    @EnumField(() => FeatureStatusEnum)
+    @AutoMap(() => String)
+    status: FeatureStatusEnum;
+
+    @PhoneFieldOptional()
+    @AutoMap()
+    phoneNumber?: string;
+}
+
+export class UpdateFeatureRequestDto {
+    @IsUndefinable()
+    @BooleanField({ required: false })
+    @AutoMap()
+    isActive?: boolean;
+}
+```
+
+- ✅ **Naming**: Dùng hậu tố `*RequestDto` (`CreateFeatureRequestDto`, `UpdateFeatureRequestDto`).
+- ✅ **Decorators**: Import wrapper từ `@/decorators` (`@StringField`, `@EmailField`, `@PasswordField`, `@PhoneFieldOptional`, `@EnumField`, `@BooleanField`, `@IsUndefinable`).
+- ✅ **No `!` assertion**: Không dùng definite assignment `!` trên thuộc tính DTO.
+- ❌ **No DB Coupling**: Không import Entity, Repository hoặc Service vào Request DTO.
+
+---
+
+## 2. Response DTO (`dtos/responses/*.response.dto.ts`)
+
+```ts
+import { AutoMap } from '@automapper/classes';
+import { ApiResponseProperty } from '@nestjs/swagger';
+
+import { AbstractDto } from '@/common/dto/abstract.dto';
+
+import { FeatureItemDto } from './feature-item.dto';
+
+export class FeatureDto extends AbstractDto {
+    @ApiResponseProperty()
+    @AutoMap()
+    name: string;
+
+    @ApiResponseProperty({ type: [FeatureItemDto] })
+    @AutoMap(() => [FeatureItemDto])
+    items?: FeatureItemDto[];
+
+    constructor(data?: Partial<FeatureDto>) {
+        super();
+        Object.assign(this, data);
+    }
+}
+```
+
+- ✅ **Inheritance**: Kế thừa `AbstractDto` (`@/common/dto/abstract.dto`) dùng `@Exclude()` cấp class và `@Expose()` + `@AutoMap()` trên các trường audit (`id`, `createdAt`, `createdBy`, `updatedBy`, `updatedAt`, `deletedBy`, `deletedAt`).
+- ✅ **Swagger Decorator**: Dùng `@ApiResponseProperty()` từ `@nestjs/swagger` (không dùng request validator decorator cho Response DTO).
+- ✅ **Cohesive Grouping**: Có thể gom các response DTO phụ cùng sub-feature vào 1 file `*-management.response.dto.ts`.
+- ❌ **No Sensitive Leaks**: Không lộ password, hash, token hoặc raw ORM entity.
````

### 7. [NEW] assets/agents/skills/only-one-nestjs-development/references/module/constants-architecture.md

- **Status**: pending
- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Tài liệu mới 1-1 cho `src/modules/<feature>/constants/{common,errors,pagination}/`.
- **Target Symbols / AST Seams**: `FeatureError`, `IAppError`, `createPaginationConfig`, `getColumnNames`
- **Invariants**: Không hardcode chuỗi lỗi trực tiếp trong Service; luôn export qua `index.ts`.
- **Depends On**: 1

- [ ] Viết hướng dẫn và code mẫu cho `constants/errors/`, `constants/pagination/`, `constants/common/`.

````diff
--- /dev/null
+++ b/assets/agents/skills/only-one-nestjs-development/references/module/constants-architecture.md
@@ -0,0 +1,66 @@
+# Module Constants Architecture (`constants/{common,errors,pagination}/`)
+
+> **Location**: `src/modules/<feature>/constants/`. Mỗi thư mục con có `index.ts` barrel export.
+
+## Structure
+
+```text
+src/modules/<feature>/constants/
+├── index.ts
+├── common/
+│   ├── index.ts
+│   └── <feature>-audit.constant.ts
+├── errors/
+│   ├── index.ts
+│   └── <feature>-error.ts
+└── pagination/
+    ├── index.ts
+    └── <feature>-pagination.config.ts
+```
+
+## 1. Errors (`constants/errors/<feature>-error.ts`)
+
+```ts
+import { HttpStatus } from '@nestjs/common';
+
+import type { IAppError } from '@/constant/error-code';
+
+export class FeatureError {
+    static readonly FeatureNotFound: IAppError = {
+        code: 'feature_not_found',
+        message: 'Không tìm thấy bản ghi trong hệ thống.',
+        statusCode: HttpStatus.NOT_FOUND,
+    };
+}
+```
+
+- ✅ Dùng `throw new AppException(FeatureError.FeatureNotFound)` trong Service.
+- ❌ Không throw chuỗi cứng trực tiếp trong Service (`nestjs/no-hardcoded-exception-string`).
+
+## 2. Pagination (`constants/pagination/<feature>-pagination.config.ts`)
+
+```ts
+import { FilterOperator } from 'nestjs-paginate';
+
+import { createPaginationConfig } from '@/common/pagination/pagination-config.factory';
+import { getColumnNames } from '@/shared/helpers/typeorm.helper';
+
+import { FeatureEntity } from '../../entities/feature.entity';
+
+const featureColumns = getColumnNames(FeatureEntity);
+
+export const FEATURE_PAGINATION_CONFIG = createPaginationConfig<FeatureEntity>({
+    select: [...featureColumns],
+    relations: {},
+    defaultSortBy: [['createdAt', 'DESC']],
+    sortableColumns: ['name', 'createdAt', 'updatedAt'],
+    filterableColumns: {
+        name: [FilterOperator.ILIKE, FilterOperator.EQ],
+    },
+    searchableColumns: ['name'],
+});
+```
+
+## 3. Common (`constants/common/*.constant.ts`)
+
+- Chứa hằng số nghiệp vụ dùng nội bộ trong module (ví dụ audit keys, giới hạn nghiệp vụ, regex chuyên biệt).
````

### 8. [NEW] assets/agents/skills/only-one-nestjs-development/references/module/interfaces-architecture.md

- **Status**: pending
- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Tài liệu mới 1-1 cho `src/modules/<feature>/interfaces/`.
- **Target Symbols / AST Seams**: `interfaces/index.ts`, `nestjs/no-types-in-service`
- **Invariants**: Không khai báo `interface`/`type` trực tiếp trong `.service.ts`.
- **Depends On**: 1

- [ ] Mô tả rõ phạm vi đặt interface/type nội bộ module và quy tắc barrel export `interfaces/index.ts`.

````diff
--- /dev/null
+++ b/assets/agents/skills/only-one-nestjs-development/references/module/interfaces-architecture.md
@@ -0,0 +1,33 @@
+# Module Interfaces Architecture (`interfaces/`)
+
+> **Location**: `src/modules/<feature>/interfaces/`. **Enforced by ESLint**: `nestjs/no-types-in-service`, `architecture/nestjs-structure`.
+
+## Responsibilities
+
+Chứa toàn bộ `interface` và `type` nội bộ của feature module (tham số phức tạp ≥ 3 thuộc tính, cấu trúc kết quả nội bộ giữa service/helper, contract mở rộng cho module).
+
+```text
+src/modules/<feature>/interfaces/
+├── index.ts
+└── <feature>-*.interface.ts
+```
+
+## Code Example
+
+```ts
+// src/modules/<feature>/interfaces/feature-sync.interface.ts
+export interface IFeatureSyncPayload {
+    actorId: string;
+    targetId: string;
+    forceRefresh?: boolean;
+}
+
+// src/modules/<feature>/interfaces/index.ts
+export * from './feature-sync.interface';
+```
+
+## Guidelines & Rules
+
+- ✅ Export mọi interface/type qua `interfaces/index.ts` và import từ `'../interfaces'`.
+- ✅ Nếu interface dùng chung cho **≥ 2 module**, đặt ở `src/shared/interfaces/` hoặc `src/interfaces/`.
+- ❌ Không khai báo `interface`/`type` trực tiếp bên trong file `.service.ts`.
````

### 9. [MODIFY] assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md

- **Status**: pending

### 9. [RENAME] assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md -> assets/agents/skills/only-one-nestjs-development/references/module/entity-architecture.md

- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Đồng bộ `AbstractEntity` (`BaseEntity`, `public.uuidv7()`, audit cols), `@AutoMap` enum/Date; sau đó chuyển vào `references/module/`.
- **Target Symbols / AST Seams**: `AbstractEntity`, `FeatureEntity`, `@AutoMap`
- **Invariants**: Không dùng `!` definite assignment.
- **Depends On**: 1

- [ ] Patch nội dung khớp `abstract.entity.ts` + `user.entity.ts` và move sang `references/module/entity-architecture.md`.

````diff
--- a/assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/entity-architecture.md
@@ -12,35 +12,48 @@ Entities map domain persistence models to database tables, columns, indexes, and
 ```ts
 import { AutoMap } from '@automapper/classes';
 import { Column, Entity, ManyToOne, OneToMany, Unique } from 'typeorm';
-import { AbstractEntity } from '@/common/entities/abstract.entity';
+
+import { AbstractEntity } from '@/common/entities';
+
+import { FeatureStatusEnum } from '../enums';

 @Entity({ name: 'features', synchronize: false })
 @Unique(['code'])
 export class FeatureEntity extends AbstractEntity {
-  @Column({ length: 100 })
-  @AutoMap()
-  code!: string;
-
-  @Column({ default: true })
-  @AutoMap()
-  enabled = true;
-
-  @ManyToOne(() => CategoryEntity, { nullable: true, onDelete: 'SET NULL' })
-  category?: CategoryEntity;
-
-  @AutoMap()
-  get categoryId(): string | undefined {
-    return this.category?.id;
-  }
-
-  @OneToMany(() => FeatureItemEntity, (item) => item.feature)
-  items?: FeatureItemEntity[];
+    @Column({ length: 100 })
+    @AutoMap()
+    code: string;
+
+    @Column({ default: true })
+    @AutoMap()
+    enabled: boolean;
+
+    @Column({ type: 'varchar', length: 30 })
+    @AutoMap(() => String)
+    status: FeatureStatusEnum;
+
+    @Column({ type: 'timestamptz', nullable: true })
+    @AutoMap(() => Date)
+    lastSyncedAt?: Date | null;
+
+    @ManyToOne(() => CategoryEntity, { nullable: true, onDelete: 'SET NULL' })
+    category?: CategoryEntity;
+
+    @AutoMap()
+    get categoryId(): string | undefined {
+        return this.category?.id;
+    }
+
+    @OneToMany(() => FeatureItemEntity, (item) => item.feature)
+    items?: FeatureItemEntity[];
 }
 ```

 ## Guidelines & Rules

 - ✅ **Inheritance & Naming Conventions**:
-  - Extend `AbstractEntity` (providing UUID primary key, audit timestamps, and soft-delete filters).
+  - Extend `AbstractEntity` from `@/common/entities` (extends TypeORM `BaseEntity`, defines `@PrimaryColumn({ type: 'uuid', default: () => 'public.uuidv7()' }) id`, `createdAt`, `updatedAt`, `createdBy`, `updatedBy`, `deletedBy`, and `@DeleteDateColumn({ type: 'timestamp with time zone', nullable: true }) deletedAt`).
+  - Do **not** use definite assignment assertions (`!`) on entity properties.
   - Use `PascalCase` for entity class names (`FeatureEntity`), `camelCase` for property names, and `snake_case` for database table/column names.
   - Entity names must reflect the Ubiquitous Language of the domain context; avoid generic names like `DataEntity` or `ItemEntity`.
 - ✅ **Property Ordering**: Required scalar fields -> Nullable scalar fields -> Relations.
@@ -50,6 +63,8 @@ export class FeatureEntity extends AbstractEntity {
   - Define database-level unique constraints and partial indexes for race-condition-sensitive columns.
 - ✅ **AutoMapper Decorators**:
   - Annotate `@AutoMap()` on scalar properties that map to DTOs.
+  - For enum columns (`type: 'varchar', length: 30`), annotate `@AutoMap(() => String)`.
+  - For nullable `timestamptz` columns, type as `Date | null` and annotate `@AutoMap(() => Date)`.
   - By default, do **not** annotate relations with `@AutoMap()`.
````

### 10. [MODIFY] assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md

- **Status**: pending

### 10. [RENAME] assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md -> assets/agents/skills/only-one-nestjs-development/references/module/mapping-profile-architecture.md

- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Bổ sung `override get profile(): MappingProfile`, tên `*RequestDto`, ghi chú map chéo module; move vào `references/module/`.
- **Target Symbols / AST Seams**: `FeatureProfile`, `override get profile()`
- **Invariants**: File code thật `<feature>.profile.ts` vẫn đặt ở root `src/modules/<feature>/` (cấm `profiles/`).
- **Depends On**: 1

- [ ] Patch nội dung khớp `user.profile.ts` và move sang `references/module/mapping-profile-architecture.md`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/mapping-profile-architecture.md
@@ -19,7 +19,7 @@ export class FeatureProfile extends AutomapperProfile {
     super(mapper);
   }

-  get profile(): MappingProfile {
+  override get profile(): MappingProfile {
     return (mapper) => {
       createMap(
         mapper,
@@ -35,8 +35,8 @@ export class FeatureProfile extends AutomapperProfile {
         ),
       );

-      createMap(mapper, CreateFeatureRequest, FeatureEntity);
-      createMap(mapper, UpdateFeatureRequest, FeatureEntity);
+      createMap(mapper, CreateFeatureRequestDto, FeatureEntity);
+      createMap(mapper, UpdateFeatureRequestDto, FeatureEntity);
     };
   }
 }
@@ -45,6 +45,7 @@ export class FeatureProfile extends AutomapperProfile {
 ## Guidelines & Rules

 - ✅ **Module Registration**: Profiles must be decorated with `@Injectable()`, extend `AutomapperProfile`, and be registered in the `providers` array of the feature module.
+- ✅ **Cross-Module Response Mapping**: When a source entity maps directly to another module's response DTO (e.g., `UserEntity -> SignInResponseDto`), register that `createMap` inside the entity owner's profile.
 - ✅ **Safe Relation Mapping (TypeORM Relations)**:
```

### 11. [MODIFY] assets/agents/skills/only-one-nestjs-development/references/test-architecture.md

- **Status**: pending

### 11. [RENAME] assets/agents/skills/only-one-nestjs-development/references/test-architecture.md -> assets/agents/skills/only-one-nestjs-development/references/module/test-architecture.md

- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Đồng bộ factory `build()` và assert `appError.code`; move vào `references/module/`.
- **Target Symbols / AST Seams**: `build()`, `appError.code`
- **Invariants**: `_tests/` chỉ đặt trong `services/`, `helpers/` và folder nghiệp vụ cấu hình thêm.
- **Depends On**: 1

- [ ] Patch nội dung khớp `user.service.spec.ts` và move sang `references/module/test-architecture.md`.

````diff
--- a/assets/agents/skills/only-one-nestjs-development/references/test-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/test-architecture.md
@@ -11,16 +11,32 @@ Unit tests protect **Business Logic**, domain rules, authorization behaviors, an
 ## Code Example

 ```ts
+import { classes } from '@automapper/classes';
+import { createMapper } from '@automapper/core';
+import type { Repository } from 'typeorm';
+
+import { FeatureEntity } from '../../entities';
+import { FeatureProfile } from '../../feature.profile';
+import { FeatureService } from '../feature.service';
+
+const build = () => {
+    const repository = {
+        metadata: { target: FeatureEntity },
+        findOne: jest.fn().mockResolvedValue(null),
+        exists: jest.fn().mockResolvedValue(false),
+    };
+    const mapper = createMapper({ strategyInitializer: classes() });
+    new FeatureProfile(mapper).profile(mapper);
+    const service = new FeatureService(mapper, repository as unknown as Repository<FeatureEntity>);
+    return { repository, service };
+};
+
 describe('FeatureService', () => {
-  it('should calculate final price with active discount rules', async () => {
-    const result = await service.calculateOrderPrice({ packageId: 'pkg-1', voucherCode: 'SUMMER' });
-    expect(result.finalPrice).toEqual(80000);
-  });
-
-  it('should throw ConflictException when entity status is not INACTIVE during activation', async () => {
-    mockRepository.findById.mockResolvedValueOnce({ status: FeatureStatus.ACTIVE });
-    await expect(service.activate('id')).rejects.toThrow(ConflictException);
-  });
+    it('rejects duplicate code with domain error code', async () => {
+        const { service, repository } = build();
+        repository.exists.mockResolvedValue(true);
+        await expect(service.createByActor('actor-1', { code: 'DUP' })).rejects.toMatchObject({
+            appError: { code: 'feature_code_already_exists' },
+        });
+    });
 });
 ```

@@ -31,7 +47,7 @@ describe('FeatureService', () => {
   - Assert observable outputs and intended state mutations rather than internal variable naming or implementation mechanics.
 - ✅ **Location & Naming Conventions**: Place test files inside a `_tests/` folder adjacent to the target component (e.g., `services/_tests/feature.service.spec.ts`, `helpers/_tests/format.helper.spec.ts`).
 - ✅ **Mocking & Isolation**:
-  - Mock dependencies (Repositories, External Services, Logger, `DataSource` transactions) via Dependency Injection test modules.
+  - Prefer a lightweight `build()` factory instantiating `createMapper({ strategyInitializer: classes() })`, the module `AutomapperProfile`, and the service with mocked repositories/services. Use NestJS `TestingModule` only when testing DI wiring.
   - Never establish real database connections or perform external network calls inside unit tests.
````

### 12. [MODIFY] assets/agents/skills/only-one-nestjs-development/references/helper-architecture.md

- **Status**: pending

### 12. [RENAME] assets/agents/skills/only-one-nestjs-development/references/helper-architecture.md -> assets/agents/skills/only-one-nestjs-development/references/module/helper-architecture.md

- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Cập nhật pattern class static helper và phân biệt ngoại lệ lịch sử; move vào `references/module/`.
- **Target Symbols / AST Seams**: `FeatureHelper`, `static` methods
- **Invariants**: Giữ chuẩn `*.helper.ts` cho file mới.
- **Depends On**: 1

- [ ] Patch nội dung khớp `string-helper.ts` và move sang `references/module/helper-architecture.md`.

````diff
--- a/assets/agents/skills/only-one-nestjs-development/references/helper-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/helper-architecture.md
@@ -11,11 +11,15 @@ Helpers contain stateless, pure utility functions decoupled from Dependency Inje
 ## Code Example

 ```ts
-export const normalizeCode = (value?: string): string | undefined => {
-  const normalized = value?.trim().toUpperCase();
-  const result = normalized || undefined;
-  return result;
-};
+export class FeatureHelper {
+    static normalizeCode(value?: string): string | undefined {
+        const normalized = value?.trim().toUpperCase();
+        const result = normalized || undefined;
+        return result;
+    }
+}
 ```
+
+> **Note on repo conventions**: New helper files use `*.helper.ts` (`axios.helper.ts`, `typeorm.helper.ts`, `unique.helper.ts`). `src/shared/helpers/` also contains legacy static helper classes (`string-helper.ts`, `file-helper.ts`) without the dot suffix — follow `*.helper.ts` for new files.
````

### 13. [MODIFY] assets/agents/skills/only-one-nestjs-development/references/enum-architecture.md

- **Status**: pending

### 13. [RENAME] assets/agents/skills/only-one-nestjs-development/references/enum-architecture.md -> assets/agents/skills/only-one-nestjs-development/references/module/enum-architecture.md

- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Ghi rõ `UserRoleEnum` tại `src/constant/permission.ts` và ngoại lệ lịch sử trong `src/common/enums/`; move vào `references/module/`.
- **Target Symbols / AST Seams**: `src/common/enums/`, `src/constant/permission.ts`
- **Invariants**: Giữ chuẩn `*.enum.ts` cho enum mới trong module.
- **Depends On**: 1

- [ ] Patch nội dung và move sang `references/module/enum-architecture.md`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/enum-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/enum-architecture.md
@@ -1,6 +1,6 @@
 # Enum Architecture

-> **Location**: `src/modules/<feature>/enums/*.enum.ts` (hoặc `src/common/enums/` cho enum dùng chung). **Enforced by ESLint**: `nestjs/enum-conventions`, `architecture/nestjs-structure`.
+> **Location**: `src/modules/<feature>/enums/*.enum.ts` (hoặc `src/common/enums/` cho enum dùng chung; lưu ý các enum phân quyền hệ thống như `UserRoleEnum` hiện nằm ở `src/constant/permission.ts`). **Enforced by ESLint**: `nestjs/enum-conventions`, `architecture/nestjs-structure`.

 ## Responsibilities & Location

@@ -26,3 +26,4 @@ export enum FeatureStatus {
 - ❌ **No Business Logic or Dynamic Data**:
   - Never embed I/O, database queries, or transformation logic inside enums.
   - Do not use enums for dynamic datasets managed at runtime by users or administrators (model dynamic datasets as lookup tables / database entities instead).
+- ℹ️ **Historical Exceptions**: Existing shared enums in `src/common/enums/` (`file.ts`, `http.ts`, `mime-type.ts`, `sort-order.ts`) omit the `.enum.ts` suffix; use `*.enum.ts` for all new module enums.
```

### 14. [DELETE] assets/agents/skills/only-one-nestjs-development/references/request-dto-architecture.md

- **Status**: pending
- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Xóa file cũ sau khi đã gộp vào `references/module/dto-architecture.md`.
- **Target Symbols / AST Seams**: `request-dto-architecture.md`
- **Invariants**: Đã có đầy đủ nội dung thay thế ở `module/dto-architecture.md`.
- **Depends On**: 6

- [ ] Xóa `references/request-dto-architecture.md`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/request-dto-architecture.md
+++ /dev/null
@@ -1,4 +0,0 @@
-# Request DTO Architecture
-...(gộp vào references/module/dto-architecture.md)...
```

### 15. [DELETE] assets/agents/skills/only-one-nestjs-development/references/response-dto-architecture.md

- **Status**: pending
- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Xóa file cũ sau khi đã gộp vào `references/module/dto-architecture.md`.
- **Target Symbols / AST Seams**: `response-dto-architecture.md`
- **Invariants**: Đã có đầy đủ nội dung thay thế ở `module/dto-architecture.md`.
- **Depends On**: 6

- [ ] Xóa `references/response-dto-architecture.md`.

```diff
--- a/assets/agents/skills/only-one-nestjs-development/references/response-dto-architecture.md
+++ /dev/null
@@ -1,4 +0,0 @@
-# Response DTO Architecture
-...(gộp vào references/module/dto-architecture.md)...
```

### 16. [MODIFY] assets/agents/skills/only-one-nestjs-development/references/nestjs-architecture.md

- **Status**: pending
- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Giữ ở ngoài `references/`; bổ sung mẫu `<feature>.module.ts` và bảng tra cứu 1-1 trỏ tới 10 file `module/*.md` + 2 file ngoài.
- **Target Symbols / AST Seams**: `Placement Map`, `FeatureModule`, bảng tra cứu nhanh
- **Invariants**: Khớp chính xác tên 13 file BE.
- **Depends On**: 1

- [ ] Cập nhật `migrations/` note, sơ đồ Mermaid, mẫu `<feature>.module.ts` và bảng tra cứu 1-1.

````diff
~~~~diff
--- a/assets/agents/skills/only-one-nestjs-development/references/nestjs-architecture.md
+++ b/assets/agents/skills/only-one-nestjs-development/references/nestjs-architecture.md
@@ -1,7 +1,7 @@
 # NestJS Feature Module Architecture (`cii-tms-be` Blueprint)

 ## Placement Map (Sửa đúng chỗ, cấm đặt chỗ khác)
-- **Foundation (`src/`)**: `common/`, `constant/`, `database/`, `decorators/`, `exceptions/`, `filters/`, `guards/`, `interceptors/`, `interfaces/`, `shared/`, `types/`.
+- **Foundation (`src/`)**: `common/`, `constant/`, `database/`, `decorators/`, `exceptions/`, `filters/`, `guards/`, `interceptors/`, `interfaces/`, `shared/`, `types/` (`migrations/` được phép nằm ở `src/` nhưng loại khỏi common catalog).
 - **Infrastructure Modules (`src/modules/`)**: `auth`, `audit-log`, `user`, `setting`, `notification`, `queue`, `schedule`, `seed`, `websocket`, `worker`, `bull-board`, `browserless`, `import-data`.
 - **Feature Module (`src/modules/<feature>/`)**:
   - Root files: `<feature>.module.ts`, `<feature>.profile.ts` (**cấm** thư mục `profiles/`).
@@ -52,19 +52,43 @@ flowchart LR
   Repository --> Entity
   Entity --> DB[(Database)]
   Service --> Controller
-  Controller --> ResponseDto
+  Controller --> DTOOut["Typed DTO / Paginated"]
 ```

 ## Guidelines & Rules

 - ✅ **TypeORM Persistence Standard**: Use TypeORM (`@nestjs/typeorm` and `typeorm`) consistently across entities, repositories, and transactions.
-- ✅ **Barrel Exports (`index.ts`)**: Every supporting subdirectory (`entities`, `enums`, `helpers`, `types`, `dtos/requests`, `dtos/responses`) MUST provide an `index.ts` re-exporting internal symbols. Cross-module imports must target directory barrels rather than deep individual files (e.g., `import { FeatureEntity } from '../entities'`).
+- ✅ **Barrel Exports (`index.ts`)**: Every supporting subdirectory (`constants`, `entities`, `enums`, `helpers`, `interfaces`, `dtos/requests`, `dtos/responses`) MUST provide an `index.ts` re-exporting internal symbols. Prefer importing from directory barrels; do not copy legacy deep paths into new code.
 - ✅ **Clean Separation of Concerns**: Controllers manage HTTP transport, routing, auth guards, and OpenAPI docs; Services encapsulate all business workflows; Entities enforce persistence schemas and database constraints.
 - ✅ **Feature Implementation Order**:
   1. Define domain aggregate, entity relations, required permissions, and REST routes.
   2. Implement Entity definitions, database constraints, and indexes.
   3. Declare Enums and pure Helper functions if needed.
   4. Implement Request DTOs and Response DTOs.
   5. Implement AutoMapper Profiles.
   6. Implement Service business logic, error handling, and transaction boundaries.
-  7. Implement Controllers with Auth/Permission decorators and Swagger metadata.
+  7. Implement Controllers with `@Access` and custom HTTP decorators from `@/decorators`.
+
+## Mẫu `<feature>.module.ts`
+
+```ts
+import { Module } from '@nestjs/common';
+import { TypeOrmModule } from '@nestjs/typeorm';
+
+import { FeatureController } from './controllers/feature.controller';
+import { FeatureEntity } from './entities/feature.entity';
+import { FeatureProfile } from './feature.profile';
+import { FeatureService } from './services/feature.service';
+
+@Module({
+    imports: [TypeOrmModule.forFeature([FeatureEntity])],
+    controllers: [FeatureController],
+    providers: [FeatureService, FeatureProfile],
+    exports: [FeatureService, FeatureProfile],
+})
+export class FeatureModule {}
+```
+
+## Bảng tra cứu 1-1 theo thành phần
+- `constants/` → `module/constants-architecture.md` · `controllers/` → `module/controller-architecture.md`
+- `dtos/` → `module/dto-architecture.md` · `entities/` → `module/entity-architecture.md`
+- `enums/` → `module/enum-architecture.md` · `helpers/` → `module/helper-architecture.md`
+- `interfaces/` → `module/interfaces-architecture.md` · `<feature>.profile.ts` → `module/mapping-profile-architecture.md`
+- `services/` → `module/service-architecture.md` · `_tests/` → `module/test-architecture.md`
+- Shared (`src/shared/`) → `composition-shared-architecture.md` · Foundation (`src/`) → `common-foundation-architecture.md`
````

`````

### 17. [MODIFY] assets/agents/skills/only-one-nestjs-development/SKILL.md
- **Status**: pending
- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: Đồng bộ Selective Reference Routing Matrix khớp chính xác **13 file BE** (3 file ngoài + 10 file `module/`).
- **Target Symbols / AST Seams**: `Selective Reference Routing Matrix`
- **Invariants**: Mọi link tương đối phải trỏ tới file tồn tại sau khi move/gộp/xóa.
- **Depends On**: 3, 6, 7, 8, 14, 15, 16

- [ ] Cập nhật bảng định tuyến với đủ 13 file BE.

````diff
--- a/assets/agents/skills/only-one-nestjs-development/SKILL.md
+++ b/assets/agents/skills/only-one-nestjs-development/SKILL.md
@@ -49,14 +49,16 @@ This skill enforces enterprise architectural standards, patterns, and reuse-first
 | Task / Component in Progress | Dedicated Reference File to Read (`view_file`) |
 | :--- | :--- |
-| **Controller / HTTP API / Route / Swagger / Auth** | [references/controller-architecture.md](references/controller-architecture.md) |
-| **Service / Business Rules / Use Case / Exception** | [references/service-architecture.md](references/service-architecture.md) |
-| **Entity / TypeORM Mapping / DB Constraint** | [references/entity-architecture.md](references/entity-architecture.md) |
-| **Request Input DTO / Validation** | [references/request-dto-architecture.md](references/request-dto-architecture.md) |
-| **Response DTO / API Serialization** | [references/response-dto-architecture.md](references/response-dto-architecture.md) |
-| **AutoMapper Profile / Relation Mapping** | [references/mapping-profile-architecture.md](references/mapping-profile-architecture.md) |
-| **Enum Definition** | [references/enum-architecture.md](references/enum-architecture.md) |
-| **Helper Function / Utility** | [references/helper-architecture.md](references/helper-architecture.md) |
-| **Unit Test (`_tests/`)** | [references/test-architecture.md](references/test-architecture.md) |
+| **Constants / Errors / Pagination Config** | [references/module/constants-architecture.md](references/module/constants-architecture.md) |
+| **Controller / HTTP API / Route / Swagger / Auth** | [references/module/controller-architecture.md](references/module/controller-architecture.md) |
+| **Request & Response DTOs (`dtos/`)** | [references/module/dto-architecture.md](references/module/dto-architecture.md) |
+| **Entity / TypeORM Mapping / DB Constraint** | [references/module/entity-architecture.md](references/module/entity-architecture.md) |
+| **Enum Definition** | [references/module/enum-architecture.md](references/module/enum-architecture.md) |
+| **Helper Function / Utility** | [references/module/helper-architecture.md](references/module/helper-architecture.md) |
+| **Module Interfaces (`interfaces/`)** | [references/module/interfaces-architecture.md](references/module/interfaces-architecture.md) |
+| **AutoMapper Profile / Relation Mapping** | [references/module/mapping-profile-architecture.md](references/module/mapping-profile-architecture.md) |
+| **Service / Business Rules / Use Case / Exception** | [references/module/service-architecture.md](references/module/service-architecture.md) |
+| **Unit Test (`_tests/`)** | [references/module/test-architecture.md](references/module/test-architecture.md) |
 | **Entire Feature Module Creation** | [references/nestjs-architecture.md](references/nestjs-architecture.md) |
 | **Shared Composition / Cross-Module Reuse** | [references/composition-shared-architecture.md](references/composition-shared-architecture.md) |
+| **Common Foundation (`src/common`, `decorators`, `exceptions`, `filters`, `guards`, `interceptors`, `database`)** | [references/common-foundation-architecture.md](references/common-foundation-architecture.md) |

 ---
````

### 18. [NEW] assets/agents/skills/only-one-nestjs-development/references/module/controller-architecture.md
- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: File đích của `[MODIFY+MOVE]` từ Task 4 (`references/controller-architecture.md`).
- **Depends On**: 4

### 19. [NEW] assets/agents/skills/only-one-nestjs-development/references/module/service-architecture.md
- **Status**: done
- **Task Type**: non-code
- **Wave**: 2 (Track Dev)
- **Context**: File đích của `[MODIFY+MOVE]` từ Task 5 (`references/service-architecture.md`).
- **Depends On**: 5

## Section 3. Test Cases & Verification Matrix

### 3.1 Automated Tests (Chạy tại `/only-one-apply`)
- **Command**: `npx vitest run test/core/linter/strict-blueprint-docs.test.ts`

| Test ID | Scenario | Given / When | Expected Result |
| :--- | :--- | :--- | :--- |
| `TC-01` | Happy Path | Quét đệ quy đủ **13 BE + 12 FE** `references/**/*.md` | Không khớp `FORBIDDEN_PATTERNS` và `BE_ONLY_FORBIDDEN_PATTERNS` |
| `TC-02` | Boundary / Edge Cases | Kiểm tra 8 file trọng yếu BE (`shared`, `foundation`, `controller`, `service`, `dto`, `entity`, `constants`, `interfaces`) | Đủ mọi hợp đồng thật của `cii-tms-be` |
| `TC-03` | Failure / Error Handling | Giữ lại `@Auth(`, `createEntity`, `api-config.service.ts`, `ResponseDto<` trong bất kỳ file BE nào | Test fail kèm tên file và regex vi phạm |

### 3.2 Runtime Sanity & Trial Execution Steps (Spec-Only cho `/only-one-apply`)
#### Trial 1: [CLI] Chạy toàn bộ test linter
- `npx vitest run test/core/linter/` — exit code `0`, toàn bộ suite PASS.
#### Trial 2: [CLI] Kiểm tra lint & build
- `npm run lint && npm run build` — exit code `0`, không phát sinh lỗi mới.

## Section 4. Risks & Rollback
- **Rủi ro**: Quên bước xóa 2 file DTO cũ hoặc quên move 7 file vào `references/module/` khiến `beRefs` khác 13.
  - **Giảm thiểu**: `strict-blueprint-docs.test.ts` kiểm tra cứng `expect(beRefs).toHaveLength(13)` và đọc chính xác đường dẫn `module/*.md`.
- **Rollback**: Khôi phục toàn bộ bằng `git checkout -- test/core/linter/strict-blueprint-docs.test.ts assets/agents/skills/only-one-nestjs-development/` và xóa các file `[NEW]`.
`````
