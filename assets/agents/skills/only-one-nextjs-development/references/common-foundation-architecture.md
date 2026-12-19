# Common & Foundation Components (`cii-tms-fe/src/`)

> **Purpose**: Single catalog listing reusable foundation folders under `src/`. Check this file before creating any new hook, service, store, provider, constant, enum, interface, or utility.
> **Modification Rule**: Allowed to edit or extend in place when system requirements genuinely need it (keep backward compatibility; never copy-paste into route folders).
> **Scope Exclusion**: `src/components/` internals are intentionally excluded from this catalog (inspect `@components` directly for shared UI primitives such as `ListContainer`, `ListTable`, `PageHeader`, `StatusTag`, `FormModalContainer`, `FormDrawerContainer`, and `Custom*` Antd wrappers).

## Foundation Directory Tree (`src/`)

```text
src/
├── config/                        # Runtime environment configuration ('@config')
│   ├── env.ts                     #   Typed environment variables & URLs
│   └── index.ts
├── constants/                     # Global application constants ('@constants')
│   ├── api.constant.ts            #   API_ENDPOINT, RESOURCE, DEFAULT_ORDER_BY, DEFAULT_PAGE_INDEX, DEFAULT_PAGE_SIZE, DEFAULT_SORTERS
│   ├── auth.constant.ts           #   Auth & session constants
│   ├── navigation.constant.ts     #   Sidebar & route path constants
│   ├── ui.constant.ts             #   Shared UI constants
│   └── index.ts
├── contexts/                      # Global React contexts ('@contexts')
│   ├── main/                      #   Main application context (index.tsx, types.ts)
│   └── index.ts
├── enums/                         # Global enums ('@enums')
│   ├── component.enum.ts
│   ├── role.enum.ts
│   ├── theme.enum.ts
│   └── index.ts
├── hooks/                         # Reusable API & UI hooks ('@hooks')
│   ├── api/                       #   Refine v5 data & mutation hooks
│   │   ├── useCustomData.ts
│   │   ├── useCustomDelete.ts
│   │   ├── useCustomDrawerForm.ts
│   │   ├── useCustomList.ts
│   │   ├── useCustomModalForm.ts
│   │   ├── useCustomMutationData.ts
│   │   ├── useCustomTable.ts
│   │   └── index.ts
│   ├── common/                    #   UI & browser utility hooks
│   │   ├── useBreakpointSync.ts
│   │   ├── useDebounceSearch.ts
│   │   ├── usePagePermissions.ts
│   │   ├── useTableChange.ts
│   │   └── index.ts
│   └── index.ts
├── interfaces/                    # Shared TypeScript contracts ('@interfaces')
│   ├── api-hooks.ts               #   Hook option & return interfaces
│   ├── auth.ts                    #   Auth/session interfaces
│   ├── base-api.ts                #   IAbstract, IPaginationRequest, IErrorItem, ApiError, IBaseApi*
│   ├── component.ts               #   Shared component contracts
│   ├── navigation.ts              #   Navigation item interfaces
│   ├── task.ts
│   ├── tree.ts
│   └── index.ts
├── providers/                     # Root app & Refine providers ('@providers')
│   ├── app/                       #   antd-registry-provider, app-provider, refine-provider, theme-provider
│   ├── refine/                    #   access-control-provider, data-provider
│   └── index.ts
├── services/                      # HTTP/API service layer ('@services')
│   ├── auth.service.ts
│   ├── base.service.ts
│   └── index.ts
├── stores/                        # Zustand v5 global stores ('@stores')
│   ├── useBreakpointStore.ts
│   ├── useThemeStore.ts
│   └── index.ts
├── styles/                        # Global Tailwind & design token styles ('@styles/*')
│   └── globals.css
├── types/                         # Ambient declarations
│   └── next-auth.d.ts
└── utils/                         # Pure utility modules ('@utils')
    ├── api/                       #   base-url, form, table, transform, url
    ├── auth/                      #   access, secret, session-cookie, sign-in-error
    ├── data/                      #   due, file, show, tree
    ├── form/                      #   rules.ts (FormRuleType, buildFormRules)
    ├── format/                    #   date, initials, number
    ├── logger/                    #   logger.ts
    ├── navigation/                #   nav, return-url
    ├── notification/              #   api, message
    ├── server/                    #   session-helper.ts (SERVER-ONLY)
    ├── theme/                     #   bootstrap-script.ts
    └── index.ts
```

## Quick Lookup Table (Where to Use / Extend)

| Directory / Alias | When to Use / Extend |
| :--- | :--- |
| `src/config/` (`@config`) | Read typed environment variables and service base URLs. Do not read `process.env` directly inside UI components. |
| `src/constants/` (`@constants`) | Add API endpoints (`API_ENDPOINT`), Refine resource keys (`RESOURCE`), pagination defaults, auth/navigation/UI constants. |
| `src/contexts/main/` (`@contexts`) | Extend app-wide React context state shared across layout and nested views. |
| `src/enums/` (`@enums`) | Add cross-route enums (roles, theme, shared component modes). |
| `src/hooks/` (`@hooks`) | Reuse Refine CRUD/table/form hooks (`api/`) and UI helpers (`common/`) before creating route-local hooks. |
| `src/interfaces/` (`@interfaces`) | Extend `IAbstract`, pagination/API error types, auth/navigation/tree interfaces shared across routes. |
| `src/providers/` (`@providers`) | Modify root provider composition (`app/`) or Refine `dataProvider`/`accessControlProvider` (`refine/`). |
| `src/services/` (`@services`) | Add shared HTTP service calls extending `base.service.ts`. Never call raw `fetch` inside UI components. |
| `src/stores/` (`@stores`) | Add lightweight global client state using Zustand v5 (`use*Store.ts`). |
| `src/styles/` (`@styles/*`) | Update global CSS, Tailwind layers, and theme design tokens. |
| `src/types/` | Add global `.d.ts` ambient module augmentations (`next-auth.d.ts`). |
| `src/utils/` (`@utils`) | Reuse pure helpers across the 10 domain subfolders. **Never** import `utils/server/*` inside `'use client'` files. |

## Provider & Data Flow

```mermaid
flowchart LR
    Req["Browser Request"] --> Proxy["src/proxy.ts (Next 16)"]
    Proxy --> Root["app/layout.tsx (Server)"]
    Root --> Providers["@providers/app (Antd + Theme + Refine)"]
    Providers --> Route["src/app/**/<route>/page.tsx"]
    Route --> Hooks["@hooks/api (Refine v5)"]
    Hooks --> DataProvider["@providers/refine/data-provider"]
    DataProvider --> Services["@services / Axios"]
```
