# Next.js Feature & App Router Architecture (`cii-tms-fe` Blueprint)

> **Purpose**: Top-level map for the Next.js App Router frontend architecture grounded in `cii-tms-fe`.
> **Strict Stack**: Next.js 16 (App Router), React 19 (React Compiler enabled), Refine v5, Ant Design v5, Tailwind CSS, Zustand v5, Axios, `dayjs`, `lodash`.
> **Router Policy**: App Router only (`src/app/`). **Never** create a legacy `pages/` router directory.

## Placement Map (Edit in place, never place elsewhere)

- **`src/` (14 canonical folders)**: `app/`, `components/` (excluded from common catalog details), `config/`, `constants/`, `contexts/main/`, `enums/`, `hooks/{api,common}/`, `interfaces/`, `providers/{app,refine}/`, `services/`, `stores/`, `styles/`, `types/`, `utils/{api,auth,data,form,format,logger,navigation,notification,server,theme}/`.
- **Feature Route (`src/app/**/<route>/`)**:
  - **Never** place loose/flat files beside `page.tsx` (only Next.js special files such as `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `route.ts`).
  - Allowed subfolders (max 7, create only what is needed): `components/`, `constants/`, `contexts/`, `enums/`, `hooks/`, `types/`, `utils/` — plus nested child routes containing `page.tsx`/`layout.tsx`/`route.ts`.
  - Every route subfolder **must** have an `index.ts` barrel export.
- **Root Entry Files**: `src/proxy.ts` (Next 16 request proxy/middleware) and `src/instrumentation.ts`.
- **Tests (`test/`)**: Follow the repository's configured test runner (`node --experimental-transform-types --test test/*.test.mjs` with `test/support/`).
- **Modifying Shared Layers**: Allowed to edit or extend in place when system requirements genuinely need it (keep backward compatibility; never copy-paste into route folders).

## Feature Route Directory Layout

```text
src/app/(root)/<feature>/
├── page.tsx                  # Route entry ('use client' only when interactive)
├── components/               # Route-scoped UI drawers, modals, sections
│   └── index.ts
├── constants/                # Route-scoped constants & option lists
│   └── index.ts
├── contexts/                 # Route-scoped React context (optional)
│   └── index.ts
├── enums/                    # Route-scoped enums (optional)
│   └── index.ts
├── hooks/                    # Route-scoped hooks (camelCase: use<Feature>Page.ts)
│   └── index.ts
├── types/                    # Route-scoped interfaces/types
│   └── index.ts
└── utils/                    # Route-scoped pure builders & payload mappers
    └── index.ts
```

## App Router Boundaries (RSC vs Client Components)

- Keep `layout.tsx` and static shell wrappers as **Server Components** by default.
- Push `'use client'` down to interactive leaf components or feature `page.tsx` views that rely on Ant Design, Refine hooks, Zustand stores, or browser APIs.
- **Never** import server-only modules (`next/headers`, `src/utils/server/`, secrets) into `'use client'` files (`nextjs/no-server-import-in-client`).
- Read session/auth state on the server via `src/utils/server/session-helper.ts` and pass only serializable data across the boundary.

## Caching & Performance Rules

- Rely on **React Compiler** (`babel-plugin-react-compiler` is enabled) instead of scattering manual `useMemo`/`useCallback` everywhere (`nextjs/no-manual-memo`).
- Use `next/dynamic` for heavy drawers, charts (`recharts`), or rarely opened modals to keep initial route bundles lean.
- Avoid redundant client-side `useEffect` data fetching — prefer Refine hooks (`@hooks` -> `useCustomTable`, `useCustomList`, `useCustomData`) or Server Component props.
- Explicitly set caching/revalidation behavior for any server `fetch` call; never assume implicit cache defaults.
- Prevent request waterfalls by parallelizing independent async queries.

## Path Aliases (`tsconfig.json`)

Use bare barrel aliases configured in the repository (never invent `@/utilities` or `@/common`):

`@components` · `@config` · `@constants` · `@contexts` · `@enums` · `@hooks` · `@interfaces` · `@providers` · `@services` · `@stores` · `@styles/*` · `@utils` · `@/*`

## 1-to-1 Component Reference Table

- `page.tsx` → `route/page-architecture.md`
- `components/` → `route/components-architecture.md`
- `constants/` → `route/constants-architecture.md`
- `contexts/` → `route/contexts-architecture.md`
- `enums/` → `route/enums-architecture.md`
- `hooks/` (and shared `@hooks`) → `route/hooks-architecture.md`
- `types/` (and shared `@interfaces`) → `route/types-architecture.md`
- `utils/` (and shared `@utils`) → `route/utils-architecture.md`
- Foundation (`src/`) → `common-foundation-architecture.md`
- Quality, UI/UX, React state, dev loop & review → `engineering-standards.md`
