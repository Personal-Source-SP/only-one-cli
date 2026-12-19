# Route Utils & Shared Helpers Architecture (`src/app/**/<route>/utils/` & `@utils`)

> **Location**: `src/app/(root)/<feature>/utils/`. Must include `index.ts` barrel export.
> **Shared Utilities (`src/utils/`, alias `@utils`)**: Never use `@/utilities`! Always check the 10 real utility folders below before writing new helpers.

## Real Shared Utilities Catalog (`@utils`)

| Subfolder | Verified Files in `cii-tms-fe/src/utils/` |
| :--- | :--- |
| `api/` | `base-url.ts`, `form.ts`, `table.ts`, `transform.ts`, `url.ts` |
| `auth/` | `access.ts`, `secret.ts`, `session-cookie.ts`, `sign-in-error.ts` |
| `data/` | `due.ts`, `file.ts`, `show.ts`, `tree.ts` |
| `form/` | `rules.ts` (`FormRuleType`, `buildFormRules`) |
| `format/` | `date.ts`, `initials.ts`, `number.ts` |
| `logger/` | `logger.ts` |
| `navigation/` | `nav.ts`, `return-url.ts` |
| `notification/` | `api.ts`, `message.ts` |
| `server/` | `session-helper.ts` (**SERVER-ONLY — never import in `'use client'`**) |
| `theme/` | `bootstrap-script.ts` |

> **Never use non-existent utils**: Do not import `currencyNumber` or `toEnumOptions`. Use `src/utils/format/number.ts` and `src/utils/format/date.ts` instead.

## Code Example

```ts
// src/app/(root)/<feature>/utils/to-feature-payload.ts
import type { IFeatureRecord } from '../types';

export function toFeaturePayload(values: Partial<IFeatureRecord>) {
    const payload = {
        name: values.name?.trim(),
        isActive: values.isActive ?? true,
    };

    return payload;
}

// src/app/(root)/<feature>/utils/index.ts
export { toFeaturePayload } from './to-feature-payload';
```

## Guidelines & Rules

- ✅ Keep route utils pure and stateless (form section builders, request payload mappers).
- ✅ Prefer `dayjs` for date comparisons/formatting and `lodash` for collection/object helpers.
- ✅ Assign computed values to descriptive variables before returning.
- ✅ Re-export everything through `utils/index.ts`.
- ❌ Never import `src/utils/server/*` inside `'use client'` files.
- ❌ Never duplicate formatting, validation, or notification helpers already in `@utils`.
