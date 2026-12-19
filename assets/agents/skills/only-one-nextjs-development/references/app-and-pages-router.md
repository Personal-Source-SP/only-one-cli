# Next.js App Router Architecture

> **Strict Blueprint**: Chỉ dùng App Router (`src/app/`). **Enforced by ESLint**: `nextjs/app-router-conventions`, `nextjs/client-boundary`.

## Next.js Routing & Data-Fetching Conventions

### 1. App Router vs Pages Router Architecture
- **App Router (`src/app/`)**: Components default to React Server Components (RSC). Apply the `'use client'` directive only when components require local state (`useState`), lifecycle hooks (`useEffect`, custom hooks), browser APIs, or interactive event handlers (`onClick`, `onChange`).
- **Legacy Pages Router (Forbidden)**: Do not create new routes under Pages Router; always use App Router (`src/app/`).

### 2. Client and Server Boundary Isolation
- **NEVER** import server-only logic, database connections, or secret API credentials into client components or client bundles.
- Explicitly handle and isolate standard states: `Loading`, `Error`, `NotFound`, and `Empty` views.
