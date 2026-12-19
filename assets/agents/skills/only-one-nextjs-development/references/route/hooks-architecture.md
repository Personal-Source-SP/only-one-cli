# Route Hooks & Shared API Hooks Architecture (`src/app/**/<route>/hooks/` & `@hooks`)

> **Location**: `src/app/(root)/<feature>/hooks/` (camelCase filenames: `use<Feature>Page.ts`, `use<Feature>Detail.ts`). Must include `index.ts` barrel export.
> **Core Rule**: **Always prefer the matching shared hook in `@hooks/api` over manual state, manual `put`/`post` branching, fake hook return objects, or manual `useEffect` form resets.**

## 1. Hook Selection Matrix (`@hooks/api` — Prefer First!)

| Use Case | Use This Hook (`@hooks`) | Never Manually Re-implement |
| :--- | :--- | :--- |
| Paginated / sorted / filtered table (`ListTable`) | `useCustomTable<TData, TTransformed>` | Manual `page`/`pageSize`/filter state, manual debounce, manual `rowSelection` |
| Simple list without table UI (select options, cards) | `useCustomList<TData, TTransformed>` | `useEffect` + `fetch`/`axios` list loaders |
| Single custom GET / non-standard endpoint (summary, lookups, detail) | `useCustomData<TData, TTransformed>` | Raw `fetch`/`axios`, manual loading/error/notification state |
| Create/Edit form inside a drawer (`FormDrawerContainer`) | `useCustomDrawerForm<TQueryFnData, TVariables, TData>` | Fake `drawerForm` objects cast `as unknown as UseCustomDrawerFormResponse`, manual `open`/`close`/`setFieldsValue` `useEffect`, manual `post`/`put` branching |
| Create/Edit form inside a modal (`FormModalContainer`) | `useCustomModalForm<TQueryFnData, TVariables, TData>` | Fake `modalForm` objects, manual `open`/`close`/`setFieldsValue` `useEffect`, manual `post`/`put` branching |
| Delete action by ID | `useCustomDelete<TData>` | Manual `delete` `useCustomMutationData`, manual delete notifications |
| Custom non-CRUD mutation (`post`/`put`/`patch`/`delete` to action endpoints like `/undo`, `/sync`, `/approve`) | `useCustomMutationData<TData, TPayload>` | Raw `fetch`/`axios` mutations, manual error/success toast wiring |

## 2. Shared UI & Utility Hooks (`@hooks/common`)

- `useBreakpointSync` — Sync Ant Design breakpoints into `useBreakpointStore`.
- `useDebounceSearch` — Debounced search wired into Refine table filters (already embedded in `useCustomTable`).
- `usePagePermissions` — Route-level permission checks.
- `useTableChange` — Ant Design `Table` sort/pagination adapter (already embedded in `useCustomTable`).

> **Never import non-existent hooks**: Do not reference `useCustomSelect`, `useCustomOne`, `useSettings`, `useResourceService`, `useSearchParamsString`, `usePermission`, `useHasRole`, `useMediaQuery`, or `useDebounce`.

## 3. Canonical Patterns for All 7 `@hooks/api` Hooks

### `useCustomTable` — Paginated table with search, filters & selection
```ts
const table = useCustomTable<IFeatureRecord>({
    searchField: 'q',
    resource: API_ENDPOINT.FEATURES,
    enableRowSelection: true,
});
// Exposes: tableProps, selectionProps, isLoading, setFieldFilter, debouncedSearch, tableQuery
```

### `useCustomList` — Non-table list query
```ts
const items = useCustomList<IFeatureOption>({
    resource: API_ENDPOINT.FEATURES,
    pagination: { pageSize: 100, currentPage: 1 },
});
// Exposes: data, isLoading, query
```

### `useCustomData` — Custom GET endpoint (summary, lookups, detail)
```ts
const summary = useCustomData<IFeatureSummary>({
    url: API_ENDPOINT.FEATURE_SUMMARY,
    resource: API_ENDPOINT.FEATURES,
});
// Exposes: data, isLoading, query, result, apiUrl
```

### `useCustomDrawerForm` — Drawer create/edit (`FormDrawerContainer`)
Pass `drawerForm` straight into `<FormDrawerContainer drawerForm={drawerForm} />` — never construct a fake `drawerForm` object or cast `as unknown as UseCustomDrawerFormResponse`.

```ts
const drawerForm = useCustomDrawerForm<IFeatureRecord, IFeatureFormValues>({
    resource: API_ENDPOINT.FEATURES,
    action: editingRecord ? 'edit' : 'create',
    id: editingRecord?.id,
    onFinish: buildFeaturePayload,
    initialValuesMapper: (record) => ({
        code: record.code,
        name: record.name,
    }),
    onMutationSuccess: (res) => {
        const jobId = res?.data?.syncJobId;
        if (jobId) void syncTracker.trackJob(jobId);
    },
});

// Inside the drawer component:
// const watchedType = CustomForm.useWatch('type', drawerForm.formProps.form);
// <FormDrawerContainer drawerForm={drawerForm} createInitialValues={DEFAULT_VALUES} sections={sections} />
```

### `useCustomModalForm` — Modal create/edit (`FormModalContainer`)
```ts
const createModal = useCustomModalForm<IFeatureRecord, IFeatureFormValues>({
    resource: API_ENDPOINT.FEATURES,
    action: 'create',
    onFinish: toFeaturePayload,
    onMutationSuccess: () => void table.tableQuery.refetch(),
});
```

### `useCustomDelete` — Delete by ID
```ts
const deleteAction = useCustomDelete<ISyncAck>({
    resource: API_ENDPOINT.FEATURES,
    onSuccess: (ack) => {
        if (ack?.syncJobId) void syncTracker.trackJob(ack.syncJobId);
    },
});
// Call: await deleteAction.handleDelete(record.id);
```

### `useCustomMutationData` — Non-CRUD action endpoint
Use **only** for custom action endpoints (not standard CRUD create/update/delete).

```ts
const undoMutation = useCustomMutationData<ISyncAck, { formType: string }>({
    resource: API_ENDPOINT.FEATURE_UNDO,
});
// Call: await undoMutation.handleCustomMutationData({ url: API_ENDPOINT.FEATURE_UNDO, method: 'post', values: { formType } });
```

## 4. Guidelines & Rules

- ✅ Use `camelCase` hook filenames matching the exported hook name (`useFeaturesPage.ts`).
- ✅ Import `API_ENDPOINT` and `RESOURCE` from `@constants` (never from `@/config`).
- ✅ Handle side effects after submit (refetch, job tracking) in `onMutationSuccess` / `onSuccess`.
- ✅ Use `initialValuesMapper` and `createInitialValues` instead of manual `useEffect(() => form.setFieldsValue(...))`.
- ✅ Re-export all route hooks through `hooks/index.ts`.
- ❌ Never build fake `drawerForm` / `modalForm` objects or cast `as unknown as UseCustomDrawerFormResponse`.
- ❌ Never use `useCustomMutationData` for standard CRUD create/update/delete when `useCustomDrawerForm`, `useCustomModalForm`, or `useCustomDelete` fits.
- ❌ Never call raw `fetch(...)` inside UI hooks or components (`nextjs/no-raw-fetch-in-ui`).
