# Route Page Architecture (`src/app/**/<route>/page.tsx`)

> **Location**: `src/app/(root)/<feature>/page.tsx` (or `src/app/(public)/<feature>/page.tsx`).
> **Strict Rule**: **Never** place loose/flat helper, hook, type, or component files next to `page.tsx`. Only Next.js special files (`layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `route.ts`) may coexist at route root.

## Responsibilities

- Compose the route view using shared layout containers from `@components` (`ListContainer`, `ListTable`, `PageHeader`, `FormModalContainer`, `FormDrawerContainer`).
- Delegate data fetching, table state, filters, and modal/drawer state to route-local hooks under `./hooks` (e.g., `useFeaturesPage.ts`).
- Pass typed callbacks and props to route-local components under `./components`.

## Code Example

```tsx
'use client';

import {
    CustomButton,
    FormModalContainer,
    ListContainer,
    ListTable,
    PageHeader,
    StatusTag,
} from '@components';

import { FeatureDetailDrawer } from './components';
import { useFeaturesPage } from './hooks';
import type { IFeatureRecord } from './types';

export default function FeaturesPage() {
    const page = useFeaturesPage();

    const columns = [
        { title: 'Name', dataIndex: 'name', key: 'name' },
        {
            title: 'Status',
            dataIndex: 'isActive',
            key: 'isActive',
            render: (isActive: boolean) => (
                <StatusTag tone={isActive ? 'success' : 'default'}>
                    {isActive ? 'Active' : 'Inactive'}
                </StatusTag>
            ),
        },
    ];

    const headerActions = (
        <CustomButton type="primary" onClick={page.openCreate}>
            Create Feature
        </CustomButton>
    );

    const content = (
        <ListContainer>
            <PageHeader title="Features" extra={headerActions} />
            <ListTable<IFeatureRecord>
                rowKey="id"
                columns={columns}
                {...page.tableProps}
            />
            <FormModalContainer {...page.modalProps} />
            <FeatureDetailDrawer {...page.drawerProps} />
        </ListContainer>
    );

    return content;
}
```

## Guidelines & Rules

- ✅ Keep `page.tsx` focused on composition; move business logic, API wiring, and form payload transforms into `./hooks` and `./utils`.
- ✅ Import shared UI containers and Ant Design wrappers from `@components`.
- ✅ Always assign complex JSX or column definitions to local variables before returning.
- ❌ Never invent non-existent components like `PageShell` or `DataTable`.
- ❌ Never call raw `fetch(...)` inside `page.tsx`.
- ❌ Never create flat `.ts`/`.tsx` files beside `page.tsx`.
