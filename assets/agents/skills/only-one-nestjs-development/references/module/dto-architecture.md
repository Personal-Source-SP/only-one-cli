# DTO Architecture (`dtos/{requests,responses}/`)

> **Location**: `src/modules/<feature>/dtos/requests/*.request.dto.ts` and `src/modules/<feature>/dtos/responses/*.response.dto.ts`.
> **Enforced by ESLint**: `nestjs/dto-layout`, `nestjs/layer-boundaries`, `typescript/member-ordering`.

## Structure

```text
src/modules/<feature>/dtos/
├── index.ts
├── requests/
│   ├── index.ts
│   ├── create-<feature>.request.dto.ts
│   └── update-<feature>.request.dto.ts
└── responses/
    ├── index.ts
    └── <feature>.response.dto.ts
```

---

## 1. Request DTO (`dtos/requests/*.request.dto.ts`)

```ts
import { AutoMap } from '@automapper/classes';

import { BooleanField, EnumField, IsUndefinable, PhoneFieldOptional, StringField } from '@/decorators';

import { FeatureStatusEnum } from '../../enums';

export class CreateFeatureRequestDto {
    @StringField({ maxLength: 200 })
    @AutoMap()
    name: string;

    @EnumField(() => FeatureStatusEnum)
    @AutoMap(() => String)
    status: FeatureStatusEnum;

    @PhoneFieldOptional()
    @AutoMap()
    phoneNumber?: string;
}

export class UpdateFeatureRequestDto {
    @IsUndefinable()
    @BooleanField({ required: false })
    @AutoMap()
    isActive?: boolean;
}
```

- ✅ **Naming**: Use the `*RequestDto` suffix (`CreateFeatureRequestDto`, `UpdateFeatureRequestDto`).
- ✅ **Decorators**: Import wrappers from `@/decorators` (`@StringField`, `@EmailField`, `@PasswordField`, `@PhoneFieldOptional`, `@EnumField`, `@BooleanField`, `@IsUndefinable`).
- ✅ **No `!` Assertion**: Do not use definite assignment assertions (`!`) on DTO properties.
- ❌ **No DB Coupling**: Never import Entities, Repositories, or Services into Request DTOs.

---

## 2. Response DTO (`dtos/responses/*.response.dto.ts`)

```ts
import { AutoMap } from '@automapper/classes';
import { ApiResponseProperty } from '@nestjs/swagger';

import { AbstractDto } from '@/common/dto/abstract.dto';

import { FeatureItemDto } from './feature-item.dto';

export class FeatureDto extends AbstractDto {
    @ApiResponseProperty()
    @AutoMap()
    name: string;

    @ApiResponseProperty({ type: [FeatureItemDto] })
    @AutoMap(() => [FeatureItemDto])
    items?: FeatureItemDto[];

    constructor(data?: Partial<FeatureDto>) {
        super();
        Object.assign(this, data);
    }
}
```

- ✅ **Inheritance**: Extend `AbstractDto` (`@/common/dto/abstract.dto`), which uses class-level `@Exclude()` with `@Expose()` + `@AutoMap()` on audit fields (`id`, `createdAt`, `createdBy`, `updatedBy`, `updatedAt`, `deletedBy`, `deletedAt`).
- ✅ **Swagger Decorator**: Use `@ApiResponseProperty()` from `@nestjs/swagger` (do not use request validation decorators on Response DTOs).
- ✅ **Cohesive Grouping**: Related small response DTOs within the same sub-feature may share a single `*-management.response.dto.ts` file.
- ❌ **No Sensitive Leaks**: Never expose passwords, hashes, tokens, or raw ORM entities.
