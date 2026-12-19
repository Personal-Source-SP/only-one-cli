# Route Constants Architecture (`src/app/**/<route>/constants/`)

> **Location**: `src/app/(root)/<feature>/constants/`. Must include `index.ts` barrel export.
> **Scope**: Route-scoped constants only (select options, column keys, role label maps). Global constants (`API_ENDPOINT`, `RESOURCE`, `DEFAULT_PAGE_SIZE`) belong in `@constants` (`src/constants/`).

## Structure

```text
src/app/(root)/<feature>/constants/
├── index.ts
└── feature-options.ts
```

## Code Example

```ts
// src/app/(root)/<feature>/constants/feature-options.ts
export const FEATURE_STATUS_OPTIONS = [
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Inactive', value: 'INACTIVE' },
] as const;

// src/app/(root)/<feature>/constants/index.ts
export { FEATURE_STATUS_OPTIONS } from './feature-options';
```

## Guidelines & Rules

- ✅ Use `UPPER_SNAKE_CASE` for constant values and `as const` where literal narrowing helps.
- ✅ Import API endpoints and resource names from `@constants` (`API_ENDPOINT`, `RESOURCE`) — never hardcode URLs in hooks or pages.
- ✅ Re-export everything through `constants/index.ts`.
- ❌ Never create a loose `constants.ts` file next to `page.tsx`.
- ❌ Do not assume an i18n library (`next-intl`, `i18next`, `useTranslation`) exists in `cii-tms-fe`.
