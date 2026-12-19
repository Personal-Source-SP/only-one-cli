# Service Architecture (TypeORM + `BaseService`)

> **Enforced by ESLint**: `nestjs/layer-boundaries`, `nestjs/class-member-ordering`, `nestjs/no-types-in-service`, `nestjs/no-hardcoded-exception-string`, `nestjs/blueprint-base-classes`. Extend `BaseService<T, D>` from `@/common/base`; throw `new AppException(FeatureError.*)` defined in `constants/errors/`.

## Responsibilities & Location

Services encapsulate use cases, business domain rules, persistence orchestration, error translation, and diagnostic logging.

- **Location**: `src/modules/<feature>/services/<feature>.service.ts`

## Code Example

```ts
import type { Mapper } from '@automapper/core';
import { InjectMapper } from '@automapper/nestjs';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';

import { BaseService } from '@/common/base';
import { AppException } from '@/exceptions/app.exception';

import { FeatureError } from '../constants/errors';
import { FeatureDto } from '../dtos/responses';
import { FeatureEntity } from '../entities';

@Injectable()
export class FeatureService extends BaseService<FeatureEntity, FeatureDto> {
    constructor(
        @InjectMapper() mapper: Mapper,
        @InjectRepository(FeatureEntity)
        featureRepository: Repository<FeatureEntity>,
    ) {
        super(featureRepository, mapper, FeatureDto, FeatureService.name);
    }

    async getOne(id: string): Promise<FeatureDto> {
        const result = await this.findById(id);
        if (!result) {
            throw new AppException(FeatureError.FeatureNotFound);
        }
        return result;
    }

    protected override async enrichDtos(dtos: FeatureDto[]): Promise<FeatureDto[]> {
        return dtos;
    }
}
```

## Guidelines & Rules

- ✅ **Structure & Inheritance**: Extend `BaseService<T, D>` from `@/common/base` and call `super(repository, mapper, DtoClass, ServiceName)`. `BaseService` internally instantiates `new LoggerService(serviceName)`. Order methods: public synchronous -> public asynchronous -> private synchronous -> private asynchronous.
- ✅ **Debug-Friendly Return-by-Variable Convention**:
  - ALWAYS assign processing or `await` results to an explicit, descriptive variable before returning (`const result = await this.findById(...); return result;`).
  - ❌ **NEVER** return `await ...` directly or inline function calls on the return line without assignment.
  - *Rationale*: Intermediate variable bindings streamline debugger breakpoints, inspection of resolved return values, and downstream logging instrumentation.
- ✅ **Proactive Refactoring & DRY**:
  - When authoring or modifying code, extract repeated logic patterns into **`private` helper methods** within the Service to boost readability, maintainability, and reusability.
- ✅ **Default CRUD Operations**: Leverage `BaseService<T, D>` built-in methods: `findAll(options?)`, `findById(id, options?)`, `findOneByFilter(where, options?)`, `findListByFilter(where, options?)`, `create(data, user?)`, `createMany(data, user?)`, `update(id, data, user?)`, `delete(id, user?)`, `deleteMany(where)`, `deleteByIds(ids)`, `count(where)`, `exists(where)`, `getPaginationWithCustomQuery(query, config)`.
- ✅ **Mapping & Enrichment Hook**: `BaseService` maps via `mapEntityToDto` / `mapDataToEntity`. Override `protected async enrichDtos(dtos: D[]): Promise<D[]>` to attach derived fields across all read paths.
- ✅ **PATCH/Update Field Sanitization**: Use `pickDefined` to differentiate between omitted properties (`undefined`), explicit clearing (`null`), or empty arrays (`[]`).
- ✅ **Error Handling**:
  - Throw `new AppException(FeatureError.*)` using domain error classes (`constants/errors/<feature>-error.ts`) implementing `IAppError` from `@/constant/error-code`.
  - Never throw hardcoded string messages bypassing `AppException` / `IAppError`.
  - Perform not-found, conflict, and foreign-key relation guard checks prior to executing destructive writes.
- ✅ **Parameters & Type Contracts**:
  - Complex object parameters containing **3 or more properties** MUST be modeled as dedicated interfaces inside the `interfaces/` folder, avoiding inline object types or ambiguous `Record<string, unknown>`.
  - ❌ **NEVER** declare `interface` or `type` definitions directly inside the `.service.ts` file.
  - ❌ **NEVER** return anonymous inline object types from any method (`public`, `protected`, `private`, or internal helper).
  - ALL method return types, complex parameters, and intermediate structures MUST be explicitly modeled as Named Types / Interfaces inside `src/modules/<feature>/interfaces/` and exported via `interfaces/index.ts`.

  ```typescript
  // ✅ STANDARD MULTI-FILE ARCHITECTURE PATTERN (DO):

  // 1. File: src/modules/order/interfaces/checkout-result.interface.ts
  import type { OrderEntity } from '../entities/order.entity';
  import type { PaymentTransactionEntity } from '../entities/payment-transaction.entity';

  export interface IOpenCheckoutResult {
      order: OrderEntity;
      payment: PaymentTransactionEntity;
  }

  // 2. File: src/modules/order/interfaces/index.ts
  export * from './checkout-result.interface';

  // 3. File: src/modules/order/services/guest-order.service.ts
  import { Injectable } from '@nestjs/common';

  import { BaseService } from '@/common/base';

  import { OrderDto } from '../dtos/responses';
  import { OrderEntity } from '../entities';
  import type { IOpenCheckoutResult } from '../interfaces';

  @Injectable()
  export class GuestOrderService extends BaseService<OrderEntity, OrderDto> {
      private async _findOwnOpenCheckout(deviceId: string): Promise<IOpenCheckoutResult | null> {
          const result = await this.repository.findOne({ where: { deviceId, status: OrderStatus.OPEN } });
          if (!result) {
              return null;
          }
          return { order: result, payment: result.paymentTransaction };
      }
  }
  ```

- ✅ **Utility Libraries (Lodash & Dayjs)**:
  - For date operations, use **`dayjs`** instead of native `Date` comparison operators (`<`, `>`, `>=`). Use `dayjs.isBefore`, `dayjs.isAfter`, `dayjs.isSame`.
  - **Timezone Accuracy**: When handling timezone-dependent dates (schedules, reporting intervals, countdowns), ensure dayjs timezone plugins (`dayjs.extend(utc)`, `dayjs.extend(timezone)`) are active.
  - Prioritize **`lodash`** functions (`isEmpty`, `get`, `set`, `uniq`, `groupBy`, `keyBy`, `cloneDeep`, `omit`, `pick`) for array/object manipulations.
  - Use `switch/case` over enum or union discriminator types to ensure exhaustive compiler checks.
- ✅ **Transactions & Diagnostic Logging**:
  - Multi-write operations requiring atomic guarantees must run within database transactions.
  - Log via standard system logger formatted as `[ServiceName] message`. Never log credentials, secrets, passwords, or full raw payloads.
- ❌ **No HTTP Transport Leaks**: Never use HTTP decorators (`@Body`, `@Query`), Swagger annotations, or wrap responses manually inside service layers.
- ❌ **Do Not Swallow Exceptions**: Avoid indiscriminate, blanket `try/catch` blocks. Only catch exceptions when translating, recovering, or attaching targeted diagnostic context.
