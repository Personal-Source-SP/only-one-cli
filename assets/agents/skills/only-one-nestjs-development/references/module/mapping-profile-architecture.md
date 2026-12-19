# Mapping Profile Architecture

## Responsibilities & Location

AutoMapper Profiles register centralized mapping configurations between Request DTOs, Entities, and Response DTOs. The Profile defines **data shaping**, while the Service dictates **which relations to populate**.

- **Location**: `src/modules/<feature>/<feature>.profile.ts` *(must sit at module root; **forbid** `profiles/` directory; enforced by `nestjs/profile-conventions` and `architecture/nestjs-structure`)*

## Code Example

```ts
import { createMap, forMember, mapFrom, Mapper, MappingProfile } from '@automapper/core';
import { AutomapperProfile, InjectMapper } from '@automapper/nestjs';
import { Injectable } from '@nestjs/common';

import { UtilsService } from '@/shared/services/utils.service';

import { CreateFeatureRequestDto, UpdateFeatureRequestDto } from './dtos/requests';
import { FeatureDto } from './dtos/responses';
import { FeatureEntity } from './entities/feature.entity';

@Injectable()
export class FeatureProfile extends AutomapperProfile {
    constructor(@InjectMapper() mapper: Mapper) {
        super(mapper);
    }

    override get profile(): MappingProfile {
        return (mapper) => {
            createMap(mapper, FeatureEntity, FeatureDto);

            createMap(
                mapper,
                CreateFeatureRequestDto,
                FeatureEntity,
                forMember(
                    (d) => d.code,
                    mapFrom((s) => UtilsService.normalizeValue(s.code)),
                ),
            );
            createMap(mapper, UpdateFeatureRequestDto, FeatureEntity);
        };
    }
}
```

## Guidelines & Rules

- ✅ **Module Registration**: Profiles must be decorated with `@Injectable()`, extend `AutomapperProfile`, and be registered in the `providers` array of the feature module.
- ✅ **Cross-Module Response Mapping**: When a source entity maps directly to another module's response DTO (e.g., `UserEntity -> SignInResponseDto`), register that `createMap` inside the entity owner's profile.
- ✅ **Safe Relation Mapping (TypeORM Relations)**:
  - Load required relations explicitly via `relations` option or QueryBuilder `leftJoinAndSelect` before mapping to avoid undefined access or N+1 queries.
- ✅ **Computed Fields**: Use `forMember` paired with `mapFrom`. Compute values strictly from in-memory properties already present on the source object.
- ✅ **Registration Order**: Register nested model mappings before parent mappings if the parent mapping references child DTOs.
- ❌ **No Business Logic or Database Queries**: Never perform database queries, external HTTP requests, or validation inside a mapping profile.
- ❌ **No Accidental Lazy Loading**: Never access uninitialized relation properties directly without guard checks, preventing unintended N+1 queries or runtime ORM exceptions.
