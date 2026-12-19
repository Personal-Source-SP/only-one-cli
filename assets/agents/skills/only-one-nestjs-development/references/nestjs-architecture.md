# NestJS Feature Module Architecture (`cii-tms-be` Blueprint)

## Placement Map (Edit in place, never place elsewhere)
- **Foundation (`src/`)**: `common/`, `constant/`, `database/`, `decorators/`, `exceptions/`, `filters/`, `guards/`, `interceptors/`, `interfaces/`, `shared/`, `types/` (`migrations/` is allowed under `src/` but excluded from the common catalog).
- **Infrastructure Modules (`src/modules/`)**: `auth`, `audit-log`, `user`, `setting`, `notification`, `queue`, `schedule`, `seed`, `websocket`, `worker`, `bull-board`, `browserless`, `import-data`.
- **Feature Module (`src/modules/<feature>/`)**:
  - Root files: `<feature>.module.ts`, `<feature>.profile.ts` (**forbid** `profiles/` directory).
  - 8 Subfolders: `constants/{common,errors,pagination}/`, `controllers/`, `dtos/{requests,responses}/`, `entities/`, `enums/`, `helpers/`, `interfaces/`, `services/`.
  - `_tests/`: Allowed ONLY inside `services/`, `helpers/`, and configured business folders.

## Objectives & Feature Module Directory Layout

Each feature module encapsulates HTTP APIs, data contracts, business rules, persistence logic, mapping profiles, and automated tests for a single bounded context.

```text
src/modules/<feature>/
├── <feature>.module.ts
├── <feature>.profile.ts
├── constants/
│   ├── common/
│   ├── errors/
│   ├── pagination/
│   └── index.ts
├── controllers/
├── services/
│   └── _tests/
├── entities/
│   └── index.ts
├── dtos/
│   ├── requests/
│   │   └── index.ts
│   └── responses/
│       └── index.ts
├── enums/
│   └── index.ts
├── interfaces/
│   └── index.ts
└── helpers/
    ├── _tests/
    └── index.ts
```

## Request Processing Flow

```mermaid
flowchart LR
  Client --> Controller
  Controller --> DTO[DTO validation]
  Controller --> Auth[Auth & Permission]
  Controller --> Service
  Service --> Mapper
  Service --> Repository
  Repository --> Entity
  Entity --> DB[(Database)]
  Service --> Controller
  Controller --> DTOOut["Typed DTO / Paginated"]
```

## Guidelines & Rules

- ✅ **TypeORM Persistence Standard**: Use TypeORM (`@nestjs/typeorm` and `typeorm`) consistently across entities, repositories, and transactions.
- ✅ **Barrel Exports (`index.ts`)**: Every supporting subdirectory (`constants`, `entities`, `enums`, `helpers`, `interfaces`, `dtos/requests`, `dtos/responses`) MUST provide an `index.ts` re-exporting internal symbols. Prefer importing from directory barrels; do not copy legacy deep paths into new code.
- ✅ **Clean Separation of Concerns**: Controllers manage HTTP transport, routing, auth guards, and OpenAPI docs; Services encapsulate all business workflows; Entities enforce persistence schemas and database constraints.
- ✅ **Feature Implementation Order**:
  1. Define domain aggregate, entity relations, required permissions, and REST routes.
  2. Implement Entity definitions, database constraints, and indexes.
  3. Declare Enums and pure Helper functions if needed.
  4. Implement Request DTOs and Response DTOs.
  5. Implement AutoMapper Profiles.
  6. Implement Service business logic, error handling, and transaction boundaries.
  7. Implement Controllers with `@Access` and custom HTTP decorators from `@/decorators`.
  8. Register module components and import into parent modules or `AppModule`.
  9. Author unit tests and verify linting, typechecking, and formatting.

## `<feature>.module.ts` Template

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { FeatureController } from './controllers/feature.controller';
import { FeatureEntity } from './entities/feature.entity';
import { FeatureProfile } from './feature.profile';
import { FeatureService } from './services/feature.service';

@Module({
    imports: [TypeOrmModule.forFeature([FeatureEntity])],
    controllers: [FeatureController],
    providers: [FeatureService, FeatureProfile],
    exports: [FeatureService, FeatureProfile],
})
export class FeatureModule {}
```

## 1-to-1 Component Reference Table
- `constants/` → `module/constants-architecture.md` · `controllers/` → `module/controller-architecture.md`
- `dtos/` → `module/dto-architecture.md` · `entities/` → `module/entity-architecture.md`
- `enums/` → `module/enum-architecture.md` · `helpers/` → `module/helper-architecture.md`
- `interfaces/` → `module/interfaces-architecture.md` · `<feature>.profile.ts` → `module/mapping-profile-architecture.md`
- `services/` → `module/service-architecture.md` · `_tests/` → `module/test-architecture.md`
- Shared (`src/shared/`) → `composition-shared-architecture.md` · Foundation (`src/`) → `common-foundation-architecture.md`
- ❌ **Anti-Patterns to Avoid**:
  - Never access Repositories or `DataSource` directly from Controllers.
  - Never return raw database Entities over HTTP responses (always map to Response DTOs).
  - Never create circular mapping references between DTOs.
  - Avoid hard deletion by default unless explicitly designed (prefer soft delete filters).
  - Never overwrite existing values with `undefined` during PATCH operations.
  - Never pass unsanitized sort query parameters directly into ORM queries without an allowlist.
