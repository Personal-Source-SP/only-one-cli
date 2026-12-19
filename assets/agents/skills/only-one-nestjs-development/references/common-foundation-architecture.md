# Common & Foundation Components (`cii-tms-be/src/`)

> **Purpose**: Single catalog listing reusable foundation components under `src/`. Check this file before creating any new decorator, exception, guard, filter, interceptor, pipe, or utility.
> **Modification Rule**: Allowed to edit or extend in place when system requirements genuinely need it (keep backward compatibility; never copy-paste into `src/modules/<feature>/`).
> **Scope Exclusion**: `src/migrations/` is excluded from this catalog. Shared infrastructure modules belong in `composition-shared-architecture.md` (`src/shared/`).

## Foundation Directory Tree (`src/`)

```text
src/
├── common/                        # Reusable base abstractions & shared building blocks
│   ├── base/                      #   BaseController<T, D>, BaseService<T, D>
│   ├── dto/                       #   AbstractDto, BasePaginationRequestDto, IPayloadDto, DeleteManyRequestDto
│   ├── entities/                  #   AbstractEntity (BaseEntity + public.uuidv7() + audit columns)
│   ├── enums/                     #   Shared enums (file, http, mime-type, sort-order)
│   ├── interfaces/                #   IBaseController, IBaseService, error.response
│   ├── pagination/                #   base-pagination.config.ts, pagination-config.factory.ts (createPaginationConfig)
│   ├── pipes/                     #   validate-date.pipe.ts
│   └── transformers/              #   numeric.ts
├── constant/                      # Global system constants & error definitions
│   ├── access.ts                  #   ALL_ROLES, CONTROLLER_ACCESS
│   ├── config.ts                  #   System configuration constants
│   ├── error-code.ts              #   AppError, IAppError
│   ├── permission.ts              #   UserRoleEnum
│   └── schedule.ts                #   Cron / schedule constants
├── decorators/                    # Project-standard decorators (import from '@/decorators')
│   ├── access/                    #   @Access() role-based access decorator
│   ├── field/                     #   @StringField, @EmailField, @PasswordField, @PhoneFieldOptional, @EnumField, @BooleanField
│   ├── http/                      #   @Get, @Post, @Put, @Delete (object options), @User, @UUIDParam
│   ├── swagger/                   #   base-response, file, property decorators
│   ├── transform/                 #   Input transform decorators
│   └── validation/                #   @IsUndefinable, is-equal-field, not-equal-field
├── exceptions/                    # Standardized domain exceptions
│   ├── app.exception.ts           #   AppException (accepts IAppError)
│   ├── custom-error.exception.ts  #   CustomErrorException
│   └── file-not-image.exception.ts
├── filters/                       # Global HTTP exception filters
│   ├── all-exception.filter.ts    #   Catch-all fallback exception formatter
│   └── http-exception.filter.ts   #   HTTP & AppException response formatter
├── guards/                        # Route protection guards
│   ├── access.guard.ts            #   Enforces @Access() role metadata
│   ├── auth.guard.ts              #   Core authentication guard
│   ├── jwt-auth.guard.ts          #   JWT bearer token guard
│   └── secret.guard.ts            #   Internal secret header guard
├── interceptors/                  # Global response interceptors
│   └── transform-response.interceptor.ts  # Wraps controller outputs automatically
├── database/                      # Database config & migration tooling
│   ├── connections/               #   ormconfig.ts (TypeORM DataSource)
│   ├── migration-runner/          #   auto-migration.helper.ts, run-migrations.ts
│   ├── credentials/               #   credential-rotation.helper.ts
│   ├── polyfills/                 #   boilerplate.polyfill.ts, typeorm.polyfill.ts
│   └── sql/                       #   SQL functions, routines, and orchestration scripts
├── interfaces/                    # Global app interfaces
│   ├── app.interface.ts
│   └── swagger-config.interface.ts
└── types/                         # Global TypeScript declarations & payload types
    ├── onnxruntime-node.d.ts
    └── payload-types.ts
```

> **Note**: `src/shared/` is documented separately in `composition-shared-architecture.md`. `src/migrations/` stores generated migration files and is excluded from this catalog.

## Quick Lookup Table (Where to Use / Extend)

| Directory | When to Use / Extend |
| :--- | :--- |
| `src/common/` | Inherit `BaseController<T, D>`, `BaseService<T, D>`, `AbstractEntity`, `AbstractDto`; reuse pagination factory, pipes, and transformers. |
| `src/decorators/` | Prefer `@/decorators` for route HTTP verbs, `@Access()`, `@User()`, `@UUIDParam()`, and DTO field validation before raw `@nestjs/common`. |
| `src/constant/` | Add global access maps, system constants, role enums, or global `IAppError` entries (`error-code.ts`). |
| `src/exceptions/` | Throw `new AppException(FeatureError.*)` in services instead of raw NestJS exceptions with hardcoded messages. |
| `src/filters/` | Modify global HTTP error response formatting here (do not format errors manually in controllers). |
| `src/guards/` | Add or extend cross-cutting route authentication/authorization checks. |
| `src/interceptors/` | Modify global response wrapping in `transform-response.interceptor.ts` (controllers always return raw DTOs). |
| `src/database/` | Update DataSource config, migration runner, or TypeORM polyfills. |
| `src/interfaces/` | Add global configuration interfaces shared across the application bootstrap. |
| `src/types/` | Add ambient `.d.ts` declarations or global payload types. |

## HTTP Request Processing Pipeline

```mermaid
flowchart LR
    Req["HTTP Request"] --> MW["middleware (src/shared/)"]
    MW --> Guard["guards (auth / access)"]
    Guard --> Pipe["Validation / Pipes"]
    Pipe --> Ctrl["Controller (returns raw DTO)"]
    Ctrl --> Int["transform-response.interceptor.ts"]
    Int --> Res["HTTP Response"]
    Pipe -.-> Filter["filters (all / http exception)"]
    Ctrl -.-> Filter
```

## Mandatory Rules for Agents

- ✅ **Audit Before Creating**: Check `src/common/`, `src/decorators/`, `src/constant/`, `src/exceptions/`, and `src/shared/` before creating new helpers, decorators, or exceptions.
- ✅ **Extend in the Right Layer**: New field decorator → `src/decorators/field/`; global error code → `src/constant/error-code.ts`; feature-specific error → `src/modules/<feature>/constants/errors/`.
- ❌ **Do Not Wrap Responses in Controllers**: `transform-response.interceptor.ts` handles wrapping globally — controllers always return typed DTOs, `boolean`, or `Paginated<D>`.
- ❌ **Do Not Bypass `@Access` and `@/decorators`**: Fall back to default `@nestjs/common` decorators only when `src/decorators/` lacks an equivalent wrapper.
