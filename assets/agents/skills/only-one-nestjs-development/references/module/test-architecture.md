# Test Architecture (NestJS Jest)

> **Enforced by ESLint**: `tests/tests-folder-layout`, `tests/no-trivial-assertions`, `tests/user-story-structure`. Thư mục `_tests/` **chỉ** được phép đặt trong `services/`, `helpers/` và các folder nghiệp vụ được cấu hình thêm.

## Responsibilities & Location

Unit tests protect **Business Logic**, domain rules, authorization behaviors, and safeguard against regressions. Tests must execute fast, deterministically, and isolated from live databases or network I/O.

- **Location**: `src/modules/<feature>/<layer>/_tests/<source>.spec.ts`

## Code Example

```ts
import { classes } from '@automapper/classes';
import { createMapper } from '@automapper/core';
import type { Repository } from 'typeorm';

import { FeatureEntity } from '../../entities';
import { FeatureProfile } from '../../feature.profile';
import { FeatureService } from '../feature.service';

const build = () => {
    const repository = {
        metadata: { target: FeatureEntity },
        findOne: jest.fn().mockResolvedValue(null),
        exists: jest.fn().mockResolvedValue(false),
    };
    const mapper = createMapper({ strategyInitializer: classes() });
    new FeatureProfile(mapper).profile(mapper);
    const service = new FeatureService(mapper, repository as unknown as Repository<FeatureEntity>);
    return { repository, service };
};

describe('FeatureService', () => {
    it('rejects duplicate code with domain error code', async () => {
        const { service, repository } = build();
        repository.exists.mockResolvedValue(true);
        await expect(service.createByActor('actor-1', { code: 'DUP' })).rejects.toMatchObject({
            appError: { code: 'feature_code_already_exists' },
        });
    });
});
```

## Guidelines & Rules

- ✅ **Focus on Domain Invariants & Business Logic**:
  - Test critical business paths: complex calculations, state transition validations, authorization checks, and boundary handling (`undefined`, `null`, empty arrays).
  - Assert observable outputs and intended state mutations rather than internal variable naming or implementation mechanics.
- ✅ **Location & Naming Conventions**: Place test files inside a `_tests/` folder adjacent to the target component (e.g., `services/_tests/feature.service.spec.ts`, `helpers/_tests/format.helper.spec.ts`).
- ✅ **Mocking & Isolation**:
  - Prefer a lightweight `build()` factory instantiating `createMapper({ strategyInitializer: classes() })`, the module `AutomapperProfile`, and the service with mocked repositories/services. Use NestJS `TestingModule` only when testing DI wiring.
  - Never establish real database connections or perform external network calls inside unit tests.
- ❌ **Avoid Boilerplate & Trivial Tests**:
  - Do not write tests that merely verify language syntax or boilerplate (e.g., testing pure getters/setters, DTO constructors, or method invocation without asserting business outcomes).
  - Do not couple assertions to private implementation details; tests should survive internal refactorings as long as public domain behavior remains invariant.
