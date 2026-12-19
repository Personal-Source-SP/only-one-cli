# Composition & Shared Architecture (`cii-tms-be`)

> **Foundation Folders (`src/`)**: `common/`, `constant/`, `database/`, `decorators/`, `exceptions/`, `filters/`, `guards/`, `interceptors/`, `interfaces/`, `shared/`, `types/`.
> **Infrastructure Modules (`src/modules/`)**: `auth`, `audit-log`, `user`, `setting`, `notification`, `queue`, `schedule`, `seed`, `websocket`, `worker`, `bull-board`, `browserless`, `import-data`.
> **Modification Rule**: Được sửa/mở rộng tại đúng chỗ khi yêu cầu hệ thống cần (giữ tương thích ngược, cấm copy-paste vào module nghiệp vụ). **Enforced by ESLint**: `nestjs/layer-boundaries`.

## Responsibilities & Locations

The Composition Root wires feature modules into the central application (`AppModule`). The Shared Layer (`SharedModule`) encapsulates cross-cutting infrastructure services, third-party integrations, and system-wide abstractions reused across multiple feature modules.

- **Locations**:
  - Root composition: `AppModule` (`src/app.module.ts`)
  - Shared module container: `SharedModule` (`src/shared/shared.module.ts`)
  - Common base classes:
    - `BaseController` (`src/common/base/base.controller.ts`, export từ `@/common/base`)
    - `BaseService` (`src/common/base/base.service.ts`, export từ `@/common/base`)
    - `AbstractEntity` (`src/common/entities/abstract.entity.ts`, export từ `@/common/entities`)
    - `AbstractDto` (`src/common/dto/abstract.dto.ts`)

---

## Standard Components of `src/shared/`

The `src/shared/` layer should house cross-cutting services and utilities that are domain-agnostic or shared across multiple feature domains:

```text
src/shared/
├── shared.module.ts         # @Global() module đăng ký và export shared services, helpers, Redis, HttpModule, AutomapperModule
├── constants/               # Hằng số dùng chung cho tầng shared (shared-service.constant.ts)
├── helpers/                 # Shared helpers không phụ thuộc domain (axios.helper.ts, file-helper.ts, string-helper.ts, typeorm.helper.ts, unique.helper.ts)
├── interfaces/              # Type/interface cho config, JWT payload, file, TypeORM relation, unique check
├── middleware/              # HTTP middleware dùng chung (app.logger.middleware.ts)
├── services/                # Cross-cutting infrastructure services
│   ├── _tests/                     # Unit tests (app-config, crypto, logger)
│   ├── app-config.service.ts       # Typed environment config & Redis/DB settings
│   ├── base-http.service.ts        # HTTP client wrapper (Axios)
│   ├── cache.service.ts            # Redis / cache abstraction
│   ├── crypto.service.ts           # Encryption, hashing & signing helpers
│   ├── local-file.service.ts       # Local file storage & lifecycle handling
│   ├── logger.service.ts           # Structured logger (TRANSIENT scope theo INQUIRER khi inject qua DI)
│   ├── redis-lock.service.ts       # Distributed lock dựa trên Redis
│   └── utils.service.ts            # General utility service (hash, random, helper tĩnh)
├── strategy/                # Auth strategy dùng chung (jwt.strategy.ts)
├── swagger/                 # Swagger setup bootstrap (setup.ts)
└── typeorm/strategies/      # TypeORM naming strategy (snake-naming.strategy.ts)
```

---

## Guidelines: When to Place in `SharedModule` vs `FeatureModule`

| Layer / Scope | Place in `src/shared/` (`SharedModule`) | Place in `src/modules/<feature>/` (`FeatureModule`) |
| :--- | :--- | :--- |
| **Domain Coupling** | **Domain-Agnostic**: Infrastructure, external gateways, caching, locking, configuration, or utility SDKs. | **Domain-Specific**: Business rules, aggregate workflows, feature entity states. |
| **Entity Ownership** | Does **NOT** own or inject specific feature ORM entity repositories. | Owns and injects feature entity repositories (`@InjectRepository(FeatureEntity)`). |
| **Consumer Breadth** | Consumed by **2 or more independent feature modules** (or entire app). | Consumed exclusively within the bounded context of the feature module. |
| **Persistence** | Operates with generic cache, S3 storage, Redis, or external third-party REST/gRPC APIs. | Operates with relational database persistence and schema migrations. |

---

## Guidelines & Rules

- ✅ **Standard Abstraction Reuse**:
  - Feature Controllers must extend `BaseController<T, D>` from `@/common/base` and return DTOs directly.
  - Persistence Services must extend `BaseService<T, D>` from `@/common/base`.
  - Persistence Entities must extend `AbstractEntity` (UUID primary key, audit timestamps, soft delete support).
  - Inject shared infrastructure services (`AppConfigService`, `LoggerService`, `CacheService`, `RedisLockService`, `BaseHttpService`, `CryptoService`, `LocalFileService`, `UtilsService`) from `SharedModule` rather than creating ad-hoc implementations in feature modules.
- ✅ **Global / Shared Exports**:
  - `SharedModule` is decorated with `@Global()` and exports `providers`, `helpers` (`FileHelper`), `LoggerService`, `Redis`, `HttpModule`, and `AutomapperModule`.
  - All shared services must be listed in both `providers` and `exports` arrays of `SharedModule`.
- ✅ **Module Ownership Graph**: Import Feature Modules into `AppModule` or parent feature modules following strict dependency direction.
- ❌ **No Circular/Reverse Imports**: Never import `AppModule` back into a feature module or `SharedModule`.
- ❌ **No Feature Entities in Shared**: Do not inject or register feature-specific ORM entities inside `SharedModule`.
- ❌ **No Duplicate Base Code**: Do not copy `BaseService`, `BaseController`, or shared service utilities into individual feature folders.
