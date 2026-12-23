# Only-One ESLint Suite (`assets/devenv/linter`)

Bộ ESLint tập trung gồm **4 global ignore profiles**, **8 presets** và **40 custom rules** (mặc định `'error'`), đi kèm **8 combos** (4 main + 4 addon) để thiết lập nhanh và đồng nhất cho TypeScript, ReactJS, Next.js App Router, NestJS, Test và Design System.

- Chi tiết từng ignore profile: [ignores/README.md](ignores/README.md)
- Chi tiết từng preset: [presets/README.md](presets/README.md)
- Chi tiết từng custom rule: [rules/README.md](rules/README.md)
- Nguồn sự thật máy đọc (SSOT): [manifest.json](manifest.json) · [combos.json](combos.json)

---

## 1. Cấu trúc thư mục

```text
assets/devenv/linter/
├── manifest.json                  # SSOT: 8 presets + 40 custom rules (version, files, parser, severity)
├── combos.json                    # SSOT: 4 main combos + 4 addons & quy tắc nhận diện tự động
├── index.js                       # Plugin entrypoint xuất toàn bộ custom rules
├── ignores/                       # 4 global ignore profiles (global, reactjs, nextjs, nestjs)
│   ├── README.md
│   ├── index.js
│   ├── global.js
│   ├── reactjs.js
│   ├── nextjs.js
│   └── nestjs.js
├── templates/                     # Mẫu cấu hình import-only cho project đích
│   └── eslint.config.mjs
├── presets/                       # 8 preset config rules có sẵn từ ESLint & plugins
│   ├── README.md
│   ├── index.js
│   ├── typescript.js
│   ├── clean-code.js
│   ├── imports.js
│   ├── reactjs.js
│   ├── nextjs.js
│   ├── nestjs.js
│   ├── jest.js
│   └── design-system.js
└── rules/                         # 40 custom rules chia theo 9 nhóm
    ├── README.md
    ├── architecture/              # 3 rules (architectural-boundaries, nestjs-structure, nextjs-structure)
    ├── typescript/                # 4 rules
    ├── clean-code/                # 4 rules
    ├── reactjs/                   # 6 rules (reactjs/no-manual-memo là opt-in)
    ├── nextjs/                    # 5 rules
    ├── nestjs/                    # 9 rules
    ├── tests/                     # 3 rules
    ├── design-system/             # 3 rules
    └── i18n/                      # 1 rule
```

Khi chạy `/only-one-eslint-setup` trên project đích:
- `eslint-rules/only-one-rule/ignores/` — chứa global ignore profiles được chọn theo combo (`global` luôn bật).
- `eslint-rules/presets/` — chứa preset được chọn theo combo.
- `eslint-rules/rules/` — chứa custom rule mặc định từ `only-one-cli`.
- `eslint-rules/custom/` — chứa rule nghiệp vụ đặc thù của riêng project (không ghi đè).
- `eslint.config.mjs` — chỉ làm nhiệm vụ import và ghép config.

---

## 2. Danh sách 8 Presets (`manifest.json`)

| Preset ID | Version | Required Plugins | Vai trò |
| :--- | :--- | :--- | :--- |
| `presets/typescript` | `1.1.0` | `typescript-eslint` | TypeScript strictness, naming conventions, switch exhaustiveness, unused code guards |
| `presets/clean-code` | `1.0.0` | `@eslint/js`, `eslint-plugin-sonarjs`, `eslint-config-prettier` | Clean Code, SOLID built-in limits, sonarjs smells, lodash guard |
| `presets/imports` | `1.0.0` | `eslint-plugin-simple-import-sort`, `eslint-plugin-import` | Sắp xếp import, chống trùng và chống circular dependency |
| `presets/reactjs` | `1.1.0` | `eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-plugin-react-compiler` | React, React Hooks, React Compiler và JSX key hygiene |
| `presets/nextjs` | `1.3.0` | `eslint-config-next`, `eslint-plugin-no-relative-import-paths`, `eslint-plugin-simple-import-sort` | Kế thừa `reactjs`, App Router rules, alias import paths, FE import groups, chặn legacy `next-i18next` |
| `presets/nestjs` | `1.2.0` | `@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser` | Type-checked async/promise safety và scoped NestJS logger guard |
| `presets/jest` | `1.0.0` | `eslint-plugin-jest` | Jest best practices và assertion safety |
| `presets/design-system` | `1.1.0` | `eslint-plugin-tailwindcss` | TailwindCSS class hygiene và chặn deep-import Antd |

---

## 3. Tổng hợp 40 Custom Rules (`manifest.json`)

| Nhóm | Số lượng | Rules |
| :--- | :---: | :--- |
| `architecture` | 3 | `architectural-boundaries`, `nestjs-structure`, `nextjs-structure` |
| `typescript` | 4 | `member-ordering`, `no-inline-object-type`, `no-type-alias`, `no-type-assertion` |
| `clean-code` | 5 | `async-safety`, `no-await-in-condition`, `no-plain-comments`, `prefer-includes`, `statement-spacing` |
| `reactjs` | 6 | `declaration-order`, `icon-button-a11y`, `jsx-spacing`, `no-manual-memo` *(opt-in)*, `no-raw-fetch-in-ui`, `type-conventions` |
| `nextjs` | 6 | `app-router-conventions`, `barrel-imports`, `client-boundary`, `no-default-export-in-components`, `prefer-api-hooks`, `types-per-entity` |
| `nestjs` | 9 | `blueprint-base-classes`, `class-member-ordering`, `controller-conventions`, `dto-layout`, `enum-conventions`, `layer-boundaries`, `no-hardcoded-exception-string`, `no-types-in-service`, `profile-conventions` |
| `tests` | 3 | `no-trivial-assertions`, `tests-folder-layout`, `user-story-structure` |
| `design-system` | 3 | `no-raw-html-elements`, `no-raw-ui-primitives`, `strict-design-tokens` |
| `i18n` | 1 | `strict-i18n` |

> **Lưu ý**: Tất cả rule đều có `defaultSeverity: "error"`. Riêng `reactjs/no-manual-memo` là `optIn: true` (chỉ bật khi dự án dùng React Compiler). `nestjs/blueprint-base-classes` bật mặc định.

---

## 4. Stack Combos (`combos.json`)

| Combo ID | Loại | Nhận diện (`package.json` / thư mục) | Presets | Rule Groups |
| :--- | :---: | :--- | :--- | :--- |
| `nextjs-app` | main | `next` + (`src/app` hoặc `app`) | `typescript`, `clean-code`, `imports`, `reactjs`, `nextjs` | `architecture`, `typescript`, `clean-code`, `reactjs`, `nextjs` |
| `reactjs-spa` | main | `react` (không có `next`) | `typescript`, `clean-code`, `imports`, `reactjs` | `architecture`, `typescript`, `clean-code`, `reactjs` |
| `nestjs-api` | main | `@nestjs/core` hoặc `@nestjs/common` | `typescript`, `clean-code`, `imports`, `nestjs` | `architecture`, `typescript`, `clean-code`, `nestjs` |
| `typescript-lib` | main | `typescript` (không có `react`/`next`/`@nestjs/*`) | `typescript`, `clean-code`, `imports` | `architecture`, `typescript`, `clean-code` |
| `design-system` | addon | `antd` hoặc `tailwindcss` | `design-system` | `design-system` |
| `tests-jest` | addon | `jest` hoặc `@jest/globals` | `jest` | `tests` |
| `tests-vitest` | addon | `vitest` (không có `jest`) | *(không dùng `presets/jest`)* | `tests` |
| `i18n` | addon | `next-intl`, `i18next`, `react-i18next` | — | `i18n` |

---

## 5. Before / After Code Showcase

### 5.1 TypeScript & Clean Code
```ts
// ❌ Không áp dụng rule
import { UserProfile } from './interfaces';

// hàm lấy tóm tắt user
export function buildUserSummaryBad(user: any) {
    if (user == null) return null;
    const res = user as UserProfile;
    return res;
}

// ✅ Đã áp dụng rule
import { pick } from 'lodash';

import type { IUserProfile } from './interfaces';

/** Build a minimal display summary for a user profile. */
export function buildUserSummary(user: IUserProfile | null): Partial<IUserProfile> | null {
    if (user === null) return null;

    const summary = pick(user, ['id', 'email', 'role']);
    return summary;
}
```

### 5.2 ReactJS / Next.js App Router & Design System
```tsx
// ❌ Không áp dụng rule
import Card from 'antd/lib/card';
import { useEffect, useState } from 'react';

export default function FeatureCardBad(props: { featureId: string; onSaved: () => void }) {
    const [data, setData] = useState<any>(null);
    useEffect(() => {
        fetch(`/api/features/${props.featureId}`).then((r) => r.json()).then(setData);
    }, []);
    return <Card className="p-4 p-2 text-[#1677ff]">{data?.name}</Card>;
}

// ✅ Đã áp dụng rule
'use client';

import { CustomCard, CustomFlex, CustomTypography, StatusTag } from '@components';
import { useCustomData } from '@hooks';

import type { IFeatureCardProps } from '../types';

export function FeatureCard({ featureId, onSaved }: IFeatureCardProps) {
    const { data } = useCustomData<{ name: string; isActive: boolean }>({
        url: `/features/${featureId}`,
    });

    const content = (
        <CustomCard className="rounded-lg p-4">
            <CustomFlex align="center" gap={8}>
                <CustomTypography.Text>{data?.name}</CustomTypography.Text>

                <StatusTag tone={data?.isActive ? 'success' : 'default'}>
                    {data?.isActive ? 'Active' : 'Inactive'}
                </StatusTag>
            </CustomFlex>
        </CustomCard>
    );

    void onSaved;
    return content;
}
```

### 5.3 NestJS Backend (`cii-tms-be` Blueprint)
```ts
// ❌ Không áp dụng rule
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FeatureServiceBad {
    async findOne(id: string) {
        if (!(await this.repo.findOne({ where: { id } }))) {
            console.log('missing', id);
            throw new NotFoundException('Feature not found');
        }
        return await this.repo.findOne({ where: { id } });
    }
}

// ✅ Đã áp dụng rule
import type { Mapper } from '@automapper/core';
import { InjectMapper } from '@automapper/nestjs';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';

import { BaseService } from '@/common/base';
import { AppException } from '@/exceptions/app.exception';

import { FeatureError } from '../constants/errors';
import { FeatureDto } from '../dtos/responses';
import { FeatureEntity } from '../entities';

@Injectable()
export class FeatureService extends BaseService<FeatureEntity, FeatureDto> {
    constructor(
        @InjectMapper() mapper: Mapper,
        @InjectRepository(FeatureEntity)
        featureRepository: Repository<FeatureEntity>,
    ) {
        super(featureRepository, mapper, FeatureDto, FeatureService.name);
    }

    async getOne(id: string): Promise<FeatureDto> {
        const result = await this.findById(id);
        if (!result) {
            throw new AppException(FeatureError.FeatureNotFound);
        }

        return result;
    }
}
```

### 5.4 Test (User Story & Assertion Safety)
```ts
// ❌ Không áp dụng rule
describe('feature', () => {
    it('works', () => {
        const profile = buildUserSummary({ id: 'u-1', email: 'a@b.com', role: 'admin' });
        expect(profile).toBeDefined();
    });
});

// ✅ Đã áp dụng rule
describe('US-01: Fetch user summary', () => {
    it('returns matching summary when user exists', () => {
        const profile = buildUserSummary({ id: 'u-1', email: 'a@b.com', role: 'admin' });

        expect(profile?.id).toBe('u-1');
    });

    it('returns null when user is missing', () => {
        const profile = buildUserSummary(null);

        expect(profile).toBeNull();
    });
});
```

### 5.5 Cấu hình `eslint.config.mjs` (Import-only)
```js
// ❌ Không áp dụng rule (khai báo inline khó kiểm soát)
export default [
    {
        rules: {
            'no-console': 'warn',
            '@typescript-eslint/no-explicit-any': 'off',
        },
    },
];

// ✅ Đã áp dụng rule (Import-only)
import customConfig from './eslint-rules/custom/index.mjs';
import onlyOneConfig from './eslint-rules/only-one.config.mjs';

export default [...onlyOneConfig, ...customConfig];
```
