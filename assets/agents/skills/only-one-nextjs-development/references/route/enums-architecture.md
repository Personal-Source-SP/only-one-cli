# Route Enums Architecture (`src/app/**/<route>/enums/`)

> **Location**: `src/app/(root)/<feature>/enums/` (optional — create only when a route defines domain-specific enums). Must include `index.ts` barrel export.
> **Global Enums**: Cross-route enums (`role.enum.ts`, `theme.enum.ts`, `component.enum.ts`) belong in `src/enums/` (`@enums`).

## Structure

```text
src/app/(root)/<feature>/enums/
├── index.ts
└── feature.enum.ts
```

## Code Example

```ts
// src/app/(root)/<feature>/enums/feature.enum.ts
export enum FeatureStatusEnum {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
}

// src/app/(root)/<feature>/enums/index.ts
export { FeatureStatusEnum } from './feature.enum';
```

## Guidelines & Rules

- ✅ Use explicit string values for every enum member to keep API payloads stable and debuggable.
- ✅ Use `*.enum.ts` filenames and re-export via `enums/index.ts`.
- ❌ Never place runtime logic, formatting functions, or API calls inside enum files.
- ❌ Move enums used by ≥ 2 routes up into `src/enums/` (`@enums`).
