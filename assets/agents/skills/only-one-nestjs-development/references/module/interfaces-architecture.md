# Module Interfaces Architecture (`interfaces/`)

> **Location**: `src/modules/<feature>/interfaces/`. **Enforced by ESLint**: `nestjs/no-types-in-service`, `architecture/nestjs-structure`.

## Responsibilities

Chứa toàn bộ `interface` và `type` nội bộ của feature module (tham số phức tạp ≥ 3 thuộc tính, cấu trúc kết quả nội bộ giữa service/helper, contract mở rộng cho module).

```text
src/modules/<feature>/interfaces/
├── index.ts
└── <feature>-*.interface.ts
```

## Code Example

```ts
// src/modules/<feature>/interfaces/feature-sync.interface.ts
export interface IFeatureSyncPayload {
    actorId: string;
    targetId: string;
    forceRefresh?: boolean;
}

// src/modules/<feature>/interfaces/index.ts
export * from './feature-sync.interface';
```

## Guidelines & Rules

- ✅ Export mọi interface/type qua `interfaces/index.ts` và import từ `'../interfaces'`.
- ✅ Nếu interface dùng chung cho **≥ 2 module**, đặt ở `src/shared/interfaces/` hoặc `src/interfaces/`.
- ❌ Không khai báo `interface`/`type` trực tiếp bên trong file `.service.ts`.
