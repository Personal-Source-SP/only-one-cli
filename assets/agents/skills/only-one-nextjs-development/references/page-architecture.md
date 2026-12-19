# Page Architecture (Next.js App Router Blueprint)

> **Strict Route Layout**: Cạnh `page.tsx` **không bao giờ** đặt file phẳng (chỉ giữ file đặc biệt của Next.js). Mọi code còn lại đặt trong **7 subfolder allowlist**: `enums/`, `types/`, `hooks/`, `components/`, `constants/`, `contexts/`, `utils/` (hoặc route con). Mỗi subfolder bắt buộc có `index.ts` re-export.
> **Enforced by ESLint**: `nextjs/app-router-conventions`, `nextjs/client-boundary`, `reactjs/declaration-order`, `design-system/no-raw-ui-primitives`.

## Standard Feature Page Directory Structure

Each Feature Page (e.g., `src/app/(root)/<group>/<resource>/`) MUST adhere to a self-encapsulated modular directory structure:

```text
src/app/(root)/<group>/<resource>/
├── page.tsx               # Presentation Orchestrator (PageShell, Table, FilterPanel, Drawers)
├── components/            # Page-specific UI sub-components (FormDrawer, Modals, Details)
│   └── index.ts           # Barrel export for all sub-components
├── hooks/                 # Headless API & Business Hooks (Data fetching, table, drawer forms, mutations)
│   └── index.ts           # Barrel export for all page hooks
├── constants/             # Page constants modular directory (filters, form configs, table limits; values only)
│   ├── filter.constant.ts  # Default filter values & static select options
│   ├── form.constant.ts    # Drawer/modal form initial values & validation rules
│   └── index.ts            # Barrel export for all page constants
├── contexts/              # Route-scoped React contexts
│   └── index.ts           # Barrel export
├── enums/                 # Feature enums
│   └── index.ts           # Barrel export
├── types/                 # Interface & type definitions (Data models, FormValues, Params)
│   └── index.ts           # Barrel export
└── utils/                 # Pure helper functions (Converters, Formatters, Parsers)
    └── index.ts           # Barrel export
```

---

## Headless API Hook & UI Separation Architecture

To keep the Main Page (`page.tsx`) clean, declarative, and well below the **200 LOC ceiling**, encapsulate **all API fetching, mutations, and Refine hook wiring inside dedicated page hooks** (`src/app/(root)/<group>/<resource>/hooks/`):

### 1. Separation of Responsibilities
- **Data & Logic Layer (`src/app/(root)/<group>/<resource>/hooks/`)**:
  - Encapsulates `useCustomTable`, `useCustomDrawerForm`, `useCustomSelect`, and ad-hoc mutations.
  - Handles `initialValuesMapper`, `onFinish` payload transformation, `onMutationSuccess` table refetching, and search debouncing.
  - Exposes clean, structured data objects and action callbacks to the UI.
- **Presentation Layer (`src/app/(root)/<group>/<resource>/page.tsx` & `components/`)**:
  - Consumes the headless page hook(s).
  - Prepares table columns, filter controls, and action triggers.
  - Renders shared page shell, table, and Form Drawers without embedding raw API logic.

### 2. Code Example: Headless Page Hook (`hooks/use-feature-page.ts`)

```tsx
import { API_ENDPOINT } from "@/config";
import { useCustomDrawerForm, useCustomSelect, useCustomTable } from "@/hooks";
import type { Feature, FeatureFormValues, CategoryOption } from "../types";

export const useFeaturePage = () => {
  // 1. Table Orchestration
  const {
    tableProps,
    tableQuery,
    debouncedSearch,
    setFilters,
  } = useCustomTable<Feature>({
    resource: API_ENDPOINT.FEATURES.BASE,
  });

  // 2. Form Drawer Orchestration (Create & Edit)
  const createDrawerForm = useCustomDrawerForm<Feature, FeatureFormValues, Feature>({
    action: "create",
    resource: API_ENDPOINT.FEATURES.BASE,
    onMutationSuccess: async () => {
      await tableQuery.refetch();
    },
  });

  const editDrawerForm = useCustomDrawerForm<Feature, FeatureFormValues, Feature>({
    action: "edit",
    resource: API_ENDPOINT.FEATURES.BASE,
    onMutationSuccess: async () => {
      await tableQuery.refetch();
    },
  });

  // 3. Dropdown Options Loader
  const { options: categoryOptions } = useCustomSelect<CategoryOption>({
    resource: API_ENDPOINT.CATEGORIES.BASE,
    optionLabel: "name",
    optionValue: "id",
  });

  return {
    table: {
      tableProps,
      tableQuery,
      debouncedSearch,
      setFilters,
    },
    drawers: {
      createDrawerForm,
      editDrawerForm,
    },
    options: {
      categoryOptions,
    },
  };
};
```

### 3. Code Example: Main Page Orchestrator (`page.tsx`)

```tsx
import { useTranslations } from "next-intl";
import { PermissionGroups } from "@/enums";
import { FeatureFormDrawer } from "./components";
import { useFeaturePage } from "./hooks";
import type { TableColumnsType } from "antd";
import type { Feature } from "./types";

const FeaturePage = () => {
  const t = useTranslations("pages.features");
  const { table, drawers, options } = useFeaturePage();

  const columns: TableColumnsType<Feature> = [
    {
      title: t("columns.name"),
      dataIndex: "name",
      key: "name",
    },
  ];

  const actions = (
    <Button type="primary" onClick={() => drawers.createDrawerForm.show()}>
      {t("actions.create")}
    </Button>
  );

  return (
    <>
      <PageShell
        actions={actions}
        isLoading={table.tableQuery.isLoading}
        permissionGroup={PermissionGroups.FEATURE}
      >
        <DataTable
          columns={columns}
          tableProps={table.tableProps}
          tableQuery={table.tableQuery}
          onEdit={(record) => drawers.editDrawerForm.show(record.id)}
        />
      </PageShell>

      <FeatureFormDrawer
        drawerForm={drawers.createDrawerForm}
        categoryOptions={options.categoryOptions}
      />
      <FeatureFormDrawer
        drawerForm={drawers.editDrawerForm}
        categoryOptions={options.categoryOptions}
      />
    </>
  );
};

export default FeaturePage;
```

---

## Conventions in `index.tsx` (Main Page Component)

### 1. Import Statement Ordering
Group imports into 3 distinct sections separated by a single blank line:
1. Third-party dependencies (React, Ant Design, Icons, i18next).
2. Shared project components, hooks, and utilities (`@/components`, `@/hooks`, `@/utilities`, `@/enums`, `@/config`).
3. Local page files (`./components`, `./hooks`, `./constants`, `./enums`, `./types`, `./utils`).

### 2. Component Declaration Order & Formatting
Declarations inside `.tsx` components MUST follow the role-ordered pipeline:

$$\text{Constants} \rightarrow \text{State \& Hooks} \rightarrow \text{Memos (useMemo)} \rightarrow \text{Effects (useEffect)} \rightarrow \text{Callbacks (useCallback)} \rightarrow \text{JSX Return}$$

- **Line Length Sorting**: Within each role group, sort variable and hook declaration lines **from shortest to longest** (character count).
- **Group Separation**: Separate distinct role groups by **exactly one blank line**.
- **File Length Ceiling**: Keep each component file within **200 lines**. Move API logic and data fetching into `hooks/` and UI pieces into `components/`.
- **Empty Array Check**: Standardize empty array checks using `!list?.length` across the project.
- **Debug-Friendly Return**: ALWAYS assign configurations (`actions`, `filters`, `columns`) and computed JSX elements to descriptive variables before returning.
