# Module Interfaces Architecture (`interfaces/`)

> **Location**: `src/modules/<feature>/interfaces/`. **Enforced by ESLint**: `nestjs/no-types-in-service`, `architecture/nestjs-structure`.

## Responsibilities

Stores all internal `interface` and `type` declarations for a feature module (complex parameters with ≥ 3 properties, internal result shapes shared across service/helper, and module contracts).

```text
src/modules/<feature>/interfaces/
├── index.ts
└── <feature>-*.interface.ts
```

## Code Example

```ts
// src/modules/<feature>/interfaces/feature-sync.interface.ts
export interface IFeatureSyncPayload {
    actorId: string;
    targetId: string;
    forceRefresh?: boolean;
}

// src/modules/<feature>/interfaces/index.ts
export * from './feature-sync.interface';
```

## Guidelines & Rules

- ✅ Export every interface/type through `interfaces/index.ts` and import from `'../interfaces'`.
- ✅ Place interfaces shared across **≥ 2 modules** inside `src/shared/interfaces/` or `src/interfaces/`.
- ❌ Never declare `interface` or `type` definitions directly inside `.service.ts` files.
