# Route Components Architecture (`src/app/**/<route>/components/`)

> **Location**: `src/app/(root)/<feature>/components/`. Must include `index.ts` barrel export.
> **Naming**: `PascalCase.tsx` (e.g., `FeatureDetailDrawer.tsx`, `FeatureEditModal.tsx`). Use named exports — avoid default exports inside component subfolders.

## Structure

```text
src/app/(root)/<feature>/components/
├── index.ts
├── FeatureDetailDrawer.tsx
└── FeatureEditModal.tsx
```

## Code Example

```tsx
'use client';

import { CustomDrawerForm, CustomInputForm, CustomTypography } from '@components';
import { buildFormRules } from '@utils';

import type { IFeatureDetailDrawerProps } from '../types';

export function FeatureDetailDrawer({ open, record, onClose }: IFeatureDetailDrawerProps) {
    const content = (
        <CustomDrawerForm open={open} title={record?.name ?? 'Feature Detail'} onClose={onClose}>
            <CustomTypography.Text>{record?.code}</CustomTypography.Text>
            <CustomInputForm
                name="name"
                label="Name"
                rules={buildFormRules([{ required: true }])}
            />
        </CustomDrawerForm>
    );

    return content;
}
```

```ts
// src/app/(root)/<feature>/components/index.ts
export { FeatureDetailDrawer } from './FeatureDetailDrawer';
export { FeatureEditModal } from './FeatureEditModal';
```

## Guidelines & Rules

- ✅ Reuse project Ant Design wrappers from `@components` (`CustomButton`, `CustomCard`, `CustomCol`, `CustomFlex`, `CustomRow`, `CustomTypography`, `CustomDrawerForm`, `CustomModalForm`, `CustomInputForm`, `CustomSelectInput`, `StatusTag`).
- ✅ Use `buildFormRules` / `FormRuleType` from `@utils` (`src/utils/form/rules.ts`).
- ✅ Define component props as named `interface` entries inside `../types/` (`global/interface-member-ordering`, `global/no-type-alias`).
- ✅ Export every component via `components/index.ts`.
- ❌ Never use default exports inside `components/`.
- ❌ Never reference non-existent color maps like `ACTIVE_STATUS_COLORS` or `BOOLEAN_TAG_COLORS`.
- ❌ Never copy shared UI primitives from `src/components/` into route folders.
