# Controller Architecture (`cii-tms-be` Blueprint)

> **Enforced by ESLint**: `nestjs/controller-conventions`, `nestjs/blueprint-base-classes`, `nestjs/layer-boundaries`. Prefer `@Access` and custom HTTP decorators (`@Get`, `@Post`, `@Put`, `@Delete`) from `@/decorators`; fall back to default `@nestjs/common` decorators only when the project does not provide custom wrappers.

## Responsibilities & Location

Controllers act as HTTP transport adapters: binding requests, checking authentication and permissions, invoking domain services, and returning standardized response DTOs.

- **Location**: `src/modules/<feature>/controllers/<feature>.controller.ts`

## Code Example

```ts
import { Body, Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { BaseController } from '@/common/base';
import { IPayloadDto } from '@/common/dto/payload.dto';
import { IPaginationEntity } from '@/common/interfaces/base-controller.interface';
import { ALL_ROLES, CONTROLLER_ACCESS } from '@/constant/access';
import { Access, Delete, Get, Post, Put, User, UUIDParam } from '@/decorators';

import { FEATURE_PAGINATION_CONFIG } from '../constants/pagination/feature-pagination.config';
import { CreateFeatureRequestDto, UpdateFeatureRequestDto } from '../dtos/requests';
import { FeatureDto } from '../dtos/responses';
import { FeatureService } from '../services';

@Controller('features')
@ApiTags('Features')
@Access(CONTROLLER_ACCESS.FEATURE)
export class FeatureController extends BaseController<IPaginationEntity<typeof FEATURE_PAGINATION_CONFIG>, FeatureDto> {
    constructor(private readonly featureService: FeatureService) {
        super(featureService, FEATURE_PAGINATION_CONFIG);
    }

    @Get({
        path: 'summary',
        summary: 'Get feature summary',
        responseDto: FeatureDto,
    })
    @Access(ALL_ROLES)
    async getSummary(@User() user: IPayloadDto): Promise<FeatureDto> {
        const result = await this.featureService.getSummary(user.id);
        return result;
    }

    @Post({
        summary: 'Create feature',
        responseDto: FeatureDto,
    })
    async create(@Body() dto: CreateFeatureRequestDto, @User() user: IPayloadDto): Promise<FeatureDto> {
        const result = await this.featureService.createByActor(user.id, dto);
        return result;
    }

    @Put({
        path: ':id',
        summary: 'Update feature',
        responseDto: Boolean,
    })
    async update(@UUIDParam('id') id: string, @Body() dto: UpdateFeatureRequestDto, @User() user: IPayloadDto): Promise<boolean> {
        const result = await this.featureService.updateByActor(user.id, id, dto);
        return result;
    }

    @Delete({
        path: ':id',
        summary: 'Delete feature',
        responseDto: Boolean,
    })
    async delete(@UUIDParam('id') id: string, @User() user?: IPayloadDto): Promise<boolean> {
        const result = await this.featureService.removeByActor(user.id, id);
        return result;
    }
}
```

## Guidelines & Rules

- ✅ **Inheritance & Binding**: Controllers extend `BaseController<IPaginationEntity<typeof FEATURE_PAGINATION_CONFIG>, FeatureDto>` from `@/common/base` and pass `(service, paginationConfig)` to `super(...)`. Default CRUD endpoints (`getAll`, `getPagination`, `getById`, `deleteMany`, `delete`) are inherited and toggled via `IBaseControllerOptions`.
- ✅ **Custom HTTP Decorators (`@/decorators`)**: Import ONLY `{ Body, Controller }` (or `@Query`) from `@nestjs/common`. Use custom object-options decorators (`@Get`, `@Post`, `@Put`, `@Delete` with `{ path?, summary, responseDto }`) from `@/decorators`.
- ✅ **Security & Authorization (`@Access`)**: Apply `@Access(CONTROLLER_ACCESS.<FEATURE>)` at class level, override with `@Access(ALL_ROLES)` when any authenticated role can invoke. Extract user with `@User() user: IPayloadDto` and UUID params with `@UUIDParam('id')`.
- ✅ **Result Processing**: Capture async results into a local variable and return DTO/primitive directly (`const result = await ...; return result;`). `transform-response.interceptor.ts` wraps responses globally.
- ❌ **No Direct Database/Business Logic**: Never inject `DataSource` / Repositories, execute raw queries, map entities, or manage transactions directly within controllers.
- ❌ **No Inline Await Calls**: Avoid returning `await ...` directly on the return line; assign to a local variable first.
- ❌ **No Raw Entity Leaks**: Never return raw ORM entities directly across HTTP boundaries. Always return typed DTOs, `boolean`, or `Paginated<D>`.
