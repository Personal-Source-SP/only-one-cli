# Frontend Engineering Standards (`cii-tms-fe`)

> **Purpose**: Consolidates cross-cutting UI/UX, React state & compiler discipline, runtime verification loop, and code review criteria for `only-one-nextjs-development`.

## 1. UI/UX, Styling & Design Tokens

- Use project Ant Design wrappers imported from `@components` (`CustomButton`, `CustomCard`, `CustomCol`, `CustomFlex`, `CustomRow`, `CustomTypography`, `StatusTag`, `ListContainer`, `ListTable`, `PageHeader`, `FormModalContainer`, `FormDrawerContainer`).
- Pass semantic status tones to `StatusTag` (e.g., `tone="success"`, `tone="error"`, `tone="default"`). **Never** reference non-existent color maps like `ACTIVE_STATUS_COLORS` or `BOOLEAN_TAG_COLORS`.
- Respect theme tokens from `src/styles/globals.css` and `src/providers/app/theme-provider.tsx` (`design-system/strict-design-tokens`).
- Ensure every async view handles 4 explicit states: **Loading**, **Empty**, **Error**, and **Populated**.
- Provide `aria-label` or tooltip text on icon-only action buttons and keep keyboard focus order accessible.
- **No i18n framework installed**: `cii-tms-fe` does **not** use `next-intl`, `i18next`, or `useTranslation`. Follow the repository's direct UI string convention unless the project explicitly installs an i18n library.

## 2. React State, Hooks & Compiler Rules

- **React Compiler enabled**: `babel-plugin-react-compiler` handles memoization automatically — avoid unnecessary manual `useMemo`/`useCallback` (`nextjs/no-manual-memo`).
- Use `useState` / local state for transient view state (selected row, open drawer/modal).
- Use **Zustand v5** (`@stores`) for cross-tree client state (`useBreakpointStore`, `useThemeStore`).
- Avoid `useEffect` for derived state or direct API fetching; derive values during render and fetch via `@hooks/api` (Refine v5).
- Always assign complex JSX fragments, table column arrays, or hook configs to descriptive local variables before returning (debug-friendly return-by-variable convention).
- Never call raw `fetch(...)` inside UI components (`nextjs/no-raw-fetch-in-ui`) — use `@hooks/api` or `@services`.

## 3. Runtime Verification & Dev Loop

Before reporting completion on frontend changes:

1. **Static checks**: Run repository lint (`npm run lint`) and TypeScript check (`npx tsc --noEmit` or project build command).
2. **Unit tests**: Run the repository test suite (`node --experimental-transform-types --test test/*.test.mjs`).
3. **Browser smoke check**: Open the affected route in a browser when UI behavior changes; verify zero console errors, clean network status codes, responsive layout, and form validation flows.
4. **Structure gate**: Confirm route subfolders under `src/app/**` contain zero loose files beside `page.tsx` and every subfolder includes `index.ts`.

## 4. Code Review Checklist (Quality Audit)

- **Boundary safety**: No server-only imports (`src/utils/server/`, `next/headers`) inside `'use client'` files.
- **Reuse-first**: Reuses `@components`, `@hooks`, `@utils`, `@constants`, and `@interfaces` instead of duplicating logic.
- **Route hygiene**: Only allowed route subfolders (`components`, `constants`, `contexts`, `enums`, `hooks`, `types`, `utils`) plus nested routes; every subfolder exports through `index.ts`.
- **Type safety**: No inline object types in signatures, extends `IAbstract` from `@interfaces` for entity records, uses interfaces instead of arbitrary type aliases where enforced (`global/no-type-alias`).
- **Async safety**: Proper error handling via `@utils/notification` and disabled/loading states on submit buttons to prevent duplicate mutations.
- **Zero legacy drift**: No legacy `pages/` router directory, no `@/utilities`, no `@/common`, no fake i18n (`useTranslations`) imports.
