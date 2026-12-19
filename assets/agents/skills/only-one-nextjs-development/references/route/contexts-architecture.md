# Route Contexts Architecture (`src/app/**/<route>/contexts/`)

> **Location**: `src/app/(root)/<feature>/contexts/` (optional — create only when multiple nested components inside the same route share interactive state). Must include `index.ts` barrel export.
> **Global Contexts**: App-wide contexts belong in `src/contexts/main/` (`@contexts`).

## Structure

```text
src/app/(root)/<feature>/contexts/
├── index.ts
└── FeatureContext.tsx
```

## Code Example

```tsx
'use client';

import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';

import type { IFeatureContextValue } from '../types';

const FeatureContext = createContext<IFeatureContextValue | null>(null);

export function FeatureProvider({ children }: { children: ReactNode }) {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const value: IFeatureContextValue = { selectedId, setSelectedId };

    return <FeatureContext.Provider value={value}>{children}</FeatureContext.Provider>;
}

export function useFeatureContext(): IFeatureContextValue {
    const ctx = useContext(FeatureContext);
    if (!ctx) {
        throw new Error('useFeatureContext must be used inside FeatureProvider');
    }
    return ctx;
}
```

## Guidelines & Rules

- ✅ Guard custom context hooks with an explicit error when called outside the provider.
- ✅ Prefer simple props or Zustand (`@stores`) before adding a new React Context.
- ✅ Re-export providers and hooks through `contexts/index.ts`.
- ❌ Never put API fetching or business mutations directly inside a context provider when `@hooks/api` already handles it.
