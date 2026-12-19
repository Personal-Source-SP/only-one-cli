# Route Hooks & Refine Hooks Architecture (`src/app/**/<route>/hooks/` & `@hooks`)

> **Location**: `src/app/(root)/<feature>/hooks/` (camelCase filenames: `use<Feature>Page.ts`, `use<Feature>Detail.ts`). Must include `index.ts` barrel export.
> **Shared Hooks (`src/hooks/`, alias `@hooks`)**: Always reuse these before creating new hooks!

## Real Shared Hooks Catalog (`@hooks`)

| Subfolder | Existing Hooks (Verified in `cii-tms-fe`) |
| :--- | :--- |
| `@hooks` (`api/`) | `useCustomData`, `useCustomDelete`, `useCustomDrawerForm`, `useCustomList`, `useCustomModalForm`, `useCustomMutationData`, `useCustomTable` |
| `@hooks` (`common/`) | `useBreakpointSync`, `useDebounceSearch`, `usePagePermissions`, `useTableChange` |

> **Never use non-existent hooks**: Do not import or reference `useCustomSelect`, `useCustomOne`, `useSettings`, `useResourceService`, `useSearchParamsString`, `usePermission`, `useHasRole`, `useMediaQuery`, or `useDebounce`.

## Code Example

```ts
'use client';

import { API_ENDPOINT } from '@constants';
import { useCustomData, useCustomModalForm, useCustomTable } from '@hooks';

import type { IFeatureRecord } from '../types';

export function useFeaturesPage() {
    const table = useCustomTable<IFeatureRecord>({
        resource: API_ENDPOINT.FEATURES,
    });

    const modal = useCustomModalForm<IFeatureRecord>({
        resource: API_ENDPOINT.FEATURES,
    });

    const summary = useCustomData<{ total: number }>({
        url: `${API_ENDPOINT.FEATURES}/summary`,
    });

    const result = {
        tableProps: table.tableProps,
        modalProps: modal.modalProps,
        openCreate: () => modal.show(),
        summary: summary.data,
    };

    return result;
}
```

## Guidelines & Rules

- ✅ Use `camelCase` hook filenames matching the exported hook name (`useUsersPage.ts`).
- ✅ Import `API_ENDPOINT` and `RESOURCE` from `@constants` (never from `@/config`).
- ✅ Re-export all route hooks through `hooks/index.ts`.
- ❌ Never call raw `fetch(...)` inside UI hooks or components (`nextjs/no-raw-fetch-in-ui`).
- ❌ Never duplicate shared Refine CRUD hooks already provided in `@hooks`.
