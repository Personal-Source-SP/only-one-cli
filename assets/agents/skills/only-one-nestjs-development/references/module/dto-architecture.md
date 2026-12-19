# DTO Architecture (`dtos/{requests,responses}/`)

> **Location**: `src/modules/<feature>/dtos/requests/*.request.dto.ts` và `src/modules/<feature>/dtos/responses/*.response.dto.ts`.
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

- ✅ **Naming**: Dùng hậu tố `*RequestDto` (`CreateFeatureRequestDto`, `UpdateFeatureRequestDto`).
- ✅ **Decorators**: Import wrapper từ `@/decorators` (`@StringField`, `@EmailField`, `@PasswordField`, `@PhoneFieldOptional`, `@EnumField`, `@BooleanField`, `@IsUndefinable`).
- ✅ **No `!` assertion**: Không dùng definite assignment `!` trên thuộc tính DTO.
- ❌ **No DB Coupling**: Không import Entity, Repository hoặc Service vào Request DTO.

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

- ✅ **Inheritance**: Kế thừa `AbstractDto` (`@/common/dto/abstract.dto`) dùng `@Exclude()` cấp class và `@Expose()` + `@AutoMap()` trên các trường audit (`id`, `createdAt`, `createdBy`, `updatedBy`, `updatedAt`, `deletedBy`, `deletedAt`).
- ✅ **Swagger Decorator**: Dùng `@ApiResponseProperty()` từ `@nestjs/swagger` (không dùng request validator decorator cho Response DTO).
- ✅ **Cohesive Grouping**: Có thể gom các response DTO phụ cùng sub-feature vào 1 file `*-management.response.dto.ts`.
- ❌ **No Sensitive Leaks**: Không lộ password, hash, token hoặc raw ORM entity.
