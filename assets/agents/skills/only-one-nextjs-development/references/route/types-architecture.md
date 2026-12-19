# Route Types & Contracts Architecture (`src/app/**/<route>/types/` & `@interfaces`)

> **Location**: `src/app/(root)/<feature>/types/`. Must include `index.ts` barrel export.
> **Shared Contracts (`src/interfaces/`, alias `@interfaces`)**: Entity records extend `IAbstract` from `@interfaces` (`src/interfaces/base-api.ts`).
> **Enforced Rules**: `nextjs/type-conventions`, `nextjs/types-per-entity`, `global/no-inline-object-type`, `global/interface-member-ordering`, `global/no-type-alias`.

## Structure

```text
src/app/(root)/<feature>/types/
├── index.ts
└── feature.type.ts
```

## Code Example

```ts
// src/app/(root)/<feature>/types/feature.type.ts
import type { IAbstract } from '@interfaces';

export interface IFeatureRecord extends IAbstract {
    code: string;
    name: string;
    isActive: boolean;
}

export interface IFeatureDetailDrawerProps {
    onClose: () => void;
    open: boolean;
    record: IFeatureRecord | null;
}

// src/app/(root)/<feature>/types/index.ts
export type { IFeatureDetailDrawerProps, IFeatureRecord } from './feature.type';
```

## Guidelines & Rules

- ✅ Extend `IAbstract` from `@interfaces` for backend entity models (provides `id`, `createdAt`, `updatedAt`, audit metadata).
- ✅ Keep one coherent entity/feature contract per file (`<entity>.type.ts`) and re-export via `types/index.ts`.
- ✅ Use `interface` for object shapes and component props (do not use `type` aliases for objects where `global/no-type-alias` applies).
- ✅ Order interface members consistently (`global/interface-member-ordering`).
- ❌ Never import a non-existent `AbstractRecord` from `@/common`.
- ❌ Never write inline object types in hook or function signatures.
