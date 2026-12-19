# Module Constants Architecture (`constants/{common,errors,pagination}/`)

> **Location**: `src/modules/<feature>/constants/`. Each subfolder must provide an `index.ts` barrel export.

## Structure

```text
src/modules/<feature>/constants/
├── index.ts
├── common/
│   ├── index.ts
│   └── <feature>-audit.constant.ts
├── errors/
│   ├── index.ts
│   └── <feature>-error.ts
└── pagination/
    ├── index.ts
    └── <feature>-pagination.config.ts
```

## 1. Errors (`constants/errors/<feature>-error.ts`)

```ts
import { HttpStatus } from '@nestjs/common';

import type { IAppError } from '@/constant/error-code';

export class FeatureError {
    static readonly FeatureNotFound: IAppError = {
        code: 'feature_not_found',
        message: 'Feature record was not found.',
        statusCode: HttpStatus.NOT_FOUND,
    };
}
```

- ✅ Throw `new AppException(FeatureError.FeatureNotFound)` inside services.
- ❌ Never throw hardcoded message strings directly inside services (`nestjs/no-hardcoded-exception-string`).

## 2. Pagination (`constants/pagination/<feature>-pagination.config.ts`)

```ts
import { FilterOperator } from 'nestjs-paginate';

import { createPaginationConfig } from '@/common/pagination/pagination-config.factory';
import { getColumnNames } from '@/shared/helpers/typeorm.helper';

import { FeatureEntity } from '../../entities/feature.entity';

const featureColumns = getColumnNames(FeatureEntity);

export const FEATURE_PAGINATION_CONFIG = createPaginationConfig<FeatureEntity>({
    select: [...featureColumns],
    relations: {},
    defaultSortBy: [['createdAt', 'DESC']],
    sortableColumns: ['name', 'createdAt', 'updatedAt'],
    filterableColumns: {
        name: [FilterOperator.ILIKE, FilterOperator.EQ],
    },
    searchableColumns: ['name'],
});
```

## 3. Common (`constants/common/*.constant.ts`)

- Store module-scoped business constants (e.g., audit keys, domain limits, specialized regex patterns).
