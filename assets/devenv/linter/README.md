# Only-One ESLint — Before / After Code Showcase

So sánh trực quan code **trước** và **sau** khi áp dụng đầy đủ bộ rule `only-one`.
Chi tiết từng rule xem tại [presets/README.md](presets/README.md), [rules/README.md](rules/README.md) và [combos.json](combos.json).

## 1. TypeScript & Clean Code
```ts
// ❌ Không áp dụng rule
import { UserProfile } from './interfaces';

// hàm lấy tóm tắt user
export function buildUserSummaryBad(user: any, a: string, b: number, c: boolean) {
    const pick = (obj: any, keys: string[]) => obj;
    if (user == null) return null;
    const res = pick(user, ['id', 'email', 'role']) as UserProfile;
    return res;
}

// ✅ Đã áp dụng rule
import { pick } from 'lodash';

import type { IUserProfile } from './interfaces';

/** Chuẩn hóa dữ liệu hiển thị cho hồ sơ người dùng. */
export function buildUserSummary(user: IUserProfile | null): Partial<IUserProfile> | null {
    if (user === null) return null;

    const summary = pick(user, ['id', 'email', 'role']);
    return summary;
}
```

## 2. ReactJS / NextJS & Design System
```tsx
// ❌ Không áp dụng rule
import Card from 'antd/lib/card';
import { Form } from 'antd';
import { useEffect, useState } from 'react';

interface UserCardProps {
    onSaved: () => void;
    userId: string;
}

export default function UserCardBad(props: UserCardProps) {
    const [data, setData] = useState<any>(null);
    useEffect(() => {
        fetch(`/api/users/${props.userId}`).then((r) => r.json()).then(setData);
    }, []);
    return (
        <Card className="p-4 p-2 text-[#1677ff]">
            <header style={{ color: '#1677ff' }}>Guest</header>
            <Form onFinish={props.onSaved} initialValues={data} />
        </Card>
    );
}

// ✅ Đã áp dụng rule
'use client';

import { Card } from 'antd';
import { useTranslations } from 'next-intl';

import { CustomForm } from '@components';
import { useUser } from '@hooks';

type IUserCardProps = {
    userId: string;
    onSaved: () => void;
};

export const UserCard = ({ userId, onSaved }: IUserCardProps) => {
    const t = useTranslations('users');
    const { data } = useUser(userId);

    return (
        <Card className="flex flex-col gap-4 rounded-lg p-4">
            <header
                style={{ color: 'var(--color-primary)' }}
            >
                {data?.name ?? t('guest')}
            </header>

            <CustomForm
                initialValues={data}
                onFinish={onSaved}
            />
        </Card>
    );
};
```

## 3. NestJS Backend
```ts
// ❌ Không áp dụng rule
import { Injectable, Logger, NotFoundException } from '@nestjs/common';

@Injectable()
export class UsersServiceBad {
    private readonly logger = new Logger(UsersServiceBad.name);

    async findOne(id: string) {
        if (!(await this.usersRepo.findById(id))) {
            console.log('missing', id);
            this.logger.warn(`User not found: ${id}`);

            throw new NotFoundException('User not found');
        }
        return await this.usersRepo.findById(id);
    }
}

// ✅ Đã áp dụng rule
import { Injectable } from '@nestjs/common';

import { AppException } from '@/common/exceptions';
import { LoggerService } from '@/common/logger';
import { USER_ERRORS } from '@/modules/users/constants';

import type { UserResponseDto } from './dtos/responses/user.dto';
import { UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
    constructor(
        private readonly logger: LoggerService,
        private readonly usersRepo: UsersRepository,
    ) {}

    async findOne(id: string): Promise<UserResponseDto> {
        const user = await this.usersRepo.findById(id);
        if (!user) {
            this.logger.warn(`User not found: ${id}`);
            throw new AppException(USER_ERRORS.NOT_FOUND);
        }

        return user.toDto();
    }
}
```

## 4. Test (Jest & User Story)
```ts
// ❌ Không áp dụng rule
describe('user', () => {
    it('works', () => {
        const profile = buildUserSummary({ id: 'u-1', email: 'a@b.com', role: 'admin' });
        expect(profile).toBeDefined();
    });
});

// ✅ Đã áp dụng rule
describe('US-01: Fetch user profile', () => {
    it('returns matching profile when user exists', () => {
        const profile = buildUserSummary({ id: 'u-1', email: 'a@b.com', role: 'admin' });

        expect(profile?.id).toBe('u-1');
    });

    it('returns null when user is missing', () => {
        const profile = buildUserSummary(null);

        expect(profile).toBeNull();
    });

    it('throws error when id format is invalid', () => {
        expect(() => parseUserId('bad')).toThrow('INVALID_USER_ID');
    });
});
```

## 5. Cấu hình `eslint.config.mjs`
```js
// ❌ Không áp dụng rule (nhồi rule inline khó quản lý)
export default [
    {
        rules: {
            'no-console': 'warn',
            '@typescript-eslint/no-explicit-any': 'off',
            'max-lines': ['warn', 500],
        },
    },
];

// ✅ Đã áp dụng rule (Import-only)
import customConfig from './eslint-rules/custom/index.mjs';
import onlyOneConfig from './eslint-rules/only-one.config.mjs';
import { presets } from './eslint-rules/presets/index.js';

export default [
    { files: ['src/**/*.{ts,tsx}'], rules: presets.typescript.rules },
    ...onlyOneConfig,
    ...customConfig,
];
```
