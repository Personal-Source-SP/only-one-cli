# Only-One Custom AST Rules Reference

Bộ **38 custom standalone ESM rules** (mức `'error'`) phân theo **9 nhóm thư mục** trong `eslint-rules/rules/`.

## Rule hợp nhất & Strict Blueprint mới (BE/FE)
- `nestjs/layer-boundaries`: Hợp nhất kiểm soát boundary cho controller, service, dto và `shared/` (`noDbInController`, `noHttpInService`, `noDbCouplingInDto`, `noEntityInShared`).
- `nestjs/controller-conventions`: Hợp nhất ordering endpoint, custom REST decorator và cấm response envelope thủ công.
- `nestjs/profile-conventions`: Bắt buộc `*.profile.ts` kế thừa `AutomapperProfile` và cấm import ORM/repository.
- `nestjs/blueprint-base-classes`: Kiểm tra `BaseController`/`BaseService`/`AbstractEntity` và `@Access`/`@Auth` (mặc định `'error'`).
- `nextjs/client-boundary`: Hợp nhất cấm server-only import và cấm `'use client'` thừa.
- `nextjs/app-router-conventions`: Hợp nhất colocation, subfolder parts, no wrapper page và page export isolation (hỗ trợ `allowedRouteFiles`).

## 1. `architecture/` (3 rules)
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/architectural-boundaries` | Chặn import chéo sai tầng kiến trúc (domain không phụ thuộc infra). |
| `only-one/nestjs-structure` | Khóa layout `src/` BE, 8 subfolder module, cấm `profiles/`, `constants/` và barrel `index.ts`. |
| `only-one/nextjs-structure` | Khóa 14 folder `src/` FE (`cii-tms-fe`), cấm `src/pages/`, validate subfolder `utils/hooks/providers/contexts` và barrel `index.ts`. |

### `only-one/architectural-boundaries`
Chặn import chéo sai tầng kiến trúc (domain không phụ thuộc infra).
```ts
// ❌
import { UserPrismaRepo } from '@/infra/prisma/user.repo';

// ✅
import type { IUserRepository } from './user.repository.interface';
```

### `only-one/nestjs-structure` & `only-one/nextjs-structure`
Tách riêng kiểm tra cấu trúc thư mục BE (`src/modules/<feature>/`, cấm `profiles/`, `constants/`) và FE (14 folder `cii-tms-fe`, cấm `src/pages/`).
```ts
// ❌ BE: src/modules/user/profiles/user.profile.ts
// ✅ BE: src/modules/user/user.profile.ts

// ❌ FE: src/pages/index.tsx
// ✅ FE: src/app/page.tsx
```

## 2. `typescript/` (4 rules)
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/member-ordering` | 1 rule SSOT xếp `interface`, `type`, `class`/DTO, object `{}`, và JSX props: biến → function, required → optional → handler, ngắn → dài (autofix). |
| `only-one/no-inline-object-type` | Cấm viết object type inline ẩn danh; tách thành `interface`/`type`. |
| `only-one/no-type-alias` | Cấm alias trực tiếp vô nghĩa (`type A = B`), trừ `*Props`. |
| `only-one/no-type-assertion` | Cấm ép kiểu `as T` (chỉ cho `as const`, `as unknown`, `as unknown as T`). |

### `only-one/member-ordering`
1 rule SSOT xếp `interface`, `type`, `class`/DTO, object `{}`, và JSX props: biến → function, required → optional → handler, ngắn → dài (tính cả `| null`, `| undefined`, không chèn dòng trống, autofix).
```ts
// ❌
export interface IBadCardConfig {
    note?: string;
    onClick: () => void;
    id: string;
}

// ✅
export interface ICardConfig {
    id: string;
    name: string | null;
    note?: string;
    onClick: () => void;
}
```

### `only-one/no-inline-object-type`
Cấm viết object type inline ẩn danh; tách thành `interface`/`type`.
```ts
// ❌
export function createCard(config: { id: string; name: string }) {}

// ✅
export function createCard(config: ICardConfig) {}
```

### `only-one/no-type-alias`
Cấm alias trực tiếp vô nghĩa (`type A = B`), trừ `*Props`.
```ts
// ❌
type UserId = string;

// ✅
type ICardProps = { id: string };
```

### `only-one/no-type-assertion`
Cấm ép kiểu `as T` (chỉ cho `as const`, `as unknown`, `as unknown as T`).
```ts
// ❌
const card = raw as ICardConfig;

// ✅
const ROLES = ['admin', 'user'] as const;
```

## 3. `clean-code/` (4 rules)
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/async-safety` | Bắt buộc `await` các lời gọi `*Async(...)` (`return await` giao cho `@typescript-eslint/return-await`). |
| `only-one/no-await-in-condition` | Cấm đặt `await` trực tiếp trong `if`/`while`/`for`/ternary. |
| `only-one/no-plain-comments` | Cấm comment `//` thường; chỉ cho JSDoc, `TODO`, và directive. |
| `only-one/statement-spacing` | Cách dòng trước control/`return`; liền dòng khi biến dùng ngay hoặc `logger.*()` trước `throw`. |

### `only-one/async-safety`
Bắt buộc `await` các lời gọi `*Async(...)` (`return await` giao cho `@typescript-eslint/return-await`).
```ts
// ❌
async function loadAsync() {
    saveAuditAsync();
}

// ✅
async function loadAsync() {
    await saveAuditAsync();
}
```

### `only-one/no-await-in-condition`
Cấm đặt `await` trực tiếp trong `if`/`while`/`for`/ternary.
```ts
// ❌
if (await checkExistsAsync(email)) { /* ... */ }

// ✅
const exists = await checkExistsAsync(email);
if (exists) { /* ... */ }
```

### `only-one/no-plain-comments`
Cấm comment `//` thường; chỉ cho JSDoc, `TODO`, và directive.
```ts
// ❌
// Kiểm tra và tạo hồ sơ người dùng
export function createProfile() {}

// ✅
/** Kiểm tra và tạo hồ sơ người dùng. */
export function createProfile() {}
```

### `only-one/statement-spacing`
Cách dòng trước control/`return`; liền dòng khi biến dùng ngay hoặc `logger.*()` trước `throw`.
```ts
// ❌
this.logger.warn('Duplicate email');

throw new DuplicateEmailError();

// ✅
this.logger.warn('Duplicate email');
throw new DuplicateEmailError();
```

## 4. `reactjs/` (6 rules)
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/declaration-order` | Xếp thứ tự khai báo trong React component/page hook kèm dòng trống chuẩn. |
| `only-one/icon-button-a11y` | Bắt buộc `aria-label`, `aria-labelledby`, hoặc `title` trên nút chỉ có icon. |
| `only-one/jsx-spacing` | Chừa 1 dòng trống giữa 2 khối JSX nhiều dòng liền kề. |
| `only-one/no-manual-memo` | Cấm `useMemo`/`useCallback` thủ công (opt-in khi bật React Compiler). |
| `only-one/no-raw-fetch-in-ui` | Cấm gọi `fetch`/`axios` trực tiếp trong UI `.tsx`. |
| `only-one/type-conventions` | Ép `type I<Name>Props`, destructure props, cấm domain type trong `.tsx`. |

### `only-one/declaration-order`
Xếp thứ tự khai báo trong React component/page hook kèm dòng trống chuẩn.
```tsx
// ❌
export function UserPanel() {
    const onSave = () => {};
    const [open, setOpen] = useState(false);
    return <div />;
}

// ✅
export function UserPanel() {
    const [open, setOpen] = useState(false);

    const onSave = () => {};

    return <div />;
}
```

### `only-one/jsx-spacing`
Chừa 1 dòng trống giữa 2 khối JSX nhiều dòng liền kề.
```tsx
// ❌
<section>
    <UserHeader
        title="Profile"
    />
    <UserDetails
        userId={userId}
    />
</section>

// ✅
<section>
    <UserHeader
        title="Profile"
    />

    <UserDetails
        userId={userId}
    />
</section>
```

### `only-one/no-manual-memo`
Cấm `useMemo`/`useCallback` thủ công (opt-in khi bật React Compiler).
```tsx
// ❌
const fullName = useMemo(() => `${first} ${last}`, [first, last]);

// ✅
const fullName = `${first} ${last}`;
```

### `only-one/no-raw-fetch-in-ui`
Cấm gọi `fetch`/`axios` trực tiếp trong UI `.tsx`.
```tsx
// ❌
useEffect(() => { fetch('/api/users').then(/* ... */); }, []);

// ✅
const { data } = useUsers();
```

### `only-one/type-conventions`
Ép `type I<Name>Props`, destructure props, cấm domain type trong `.tsx`.
```tsx
// ❌
interface UserPanelProps { userId: string }
export function UserPanel(props: UserPanelProps) { return <div>{props.userId}</div>; }

// ✅
type IUserPanelProps = { userId: string };
export function UserPanel({ userId }: IUserPanelProps) { return <div>{userId}</div>; }
```

## 5. `nextjs/` (9 rules)
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/page-file-isolation` | `page.tsx` chỉ `export default`, cấm named export thừa. |
| `only-one/no-default-export-in-components` | Cấm `export default` trong `src/components/`; bắt buộc named export. |
| `only-one/no-server-import-in-client` | Cấm `'use client'` import module server (`node:fs`, `next/headers`). |
| `only-one/no-unnecessary-use-client` | Cấm `'use client'` thừa khi file không có tín hiệu client (bỏ qua `page.tsx`). |
| `only-one/app-colocation` | Route `src/app/` chỉ chứa file Next; subfolder có `index.ts`; cấm deep import. |
| `only-one/app-parts` | Cấm thư mục `columns/`; `index.ts` chỉ re-export; `constants/` cấm hàm. |
| `only-one/barrel-imports` | Import shared qua alias barrel (`@components`, `@hooks`...); `@utils/server` chỉ ở server. |
| `only-one/no-wrapper-page` | Cấm client `page.tsx` chỉ bọc duy nhất 1 component từ `./components`. |
| `only-one/types-per-entity` | `<entity>.type.ts` chỉ export type của đúng entity đó. |

### `only-one/page-file-isolation`
`page.tsx` chỉ `export default`, cấm named export thừa.
```tsx
// ❌
export const helper = () => {};
export default function UsersPage() { return <div />; }

// ✅
export default function UsersPage() { return <div />; }
```

### `only-one/no-default-export-in-components`
Cấm `export default` trong `src/components/`; bắt buộc named export.
```tsx
// ❌ src/components/Button.tsx
export default function Button() { return null; }

// ✅ src/components/Button.tsx
export const Button = () => null;
```

### `only-one/no-server-import-in-client`
Cấm `'use client'` import module server (`node:fs`, `next/headers`).
```tsx
// ❌
'use client';
import { cookies } from 'next/headers';

// ✅
'use client';
import { useState } from 'react';
```

### `only-one/app-colocation`
Route `src/app/` chỉ chứa file Next; subfolder có `index.ts`; cấm deep import.
```ts
// ❌
import { UserTable } from './components/UserTable';

// ✅
import { UserTable } from './components';
```

### `only-one/app-parts`
Cấm thư mục `columns/`; `index.ts` chỉ re-export; `constants/` cấm hàm.
```ts
// ❌
// constants/status.ts
export const getLabel = (s: string) => s;

// ✅
// constants/status.ts
export const STATUS_LABELS = { active: 'Active' } as const;
```

### `only-one/barrel-imports`
Import shared qua alias barrel (`@components`, `@hooks`...); `@utils/server` chỉ ở server.
```ts
// ❌
import { PageShell } from '@/components/PageShell';

// ✅
import { PageShell } from '@components';
```

### `only-one/no-wrapper-page`
Cấm client `page.tsx` chỉ bọc duy nhất 1 component từ `./components`.
```tsx
// ❌
'use client';
import { UsersView } from './components';
export default function UsersPage() { return <UsersView />; }

// ✅
import { PageShell } from '@components';
import { UsersView } from './components';
export default function UsersPage() { return <PageShell><UsersView /></PageShell>; }
```

### `only-one/types-per-entity`
`<entity>.type.ts` chỉ export type của đúng entity đó.
```ts
// ❌
// user.type.ts
export interface IUser {}
export interface IOrder {}

// ✅
// user.type.ts
export interface IUser {}
```

## 6. `nestjs/` (10 rules)
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/no-db-in-controller` | Cấm controller import ORM/Entity/Repository trực tiếp. |
| `only-one/no-http-in-service` | Cấm service import decorator HTTP/Swagger (`Body`, `Query`...). |
| `only-one/no-types-in-service` | Cấm khai báo top-level `type`, `interface`, biến, `enum` trong file implementation. |
| `only-one/no-db-coupling-in-dto` | Cấm DTO import ORM, entity, repository hoặc service. |
| `only-one/no-hardcoded-exception-string` | Cấm chuỗi cứng trong `*Exception`; dùng constant lỗi chuẩn. |
| `only-one/no-entity-in-shared` | Cấm `shared/` import feature `modules/` (trừ `modules/*/constants/`). |
| `only-one/class-member-ordering` | Xếp thứ tự DI, cột Entity và 6 nhóm method (`public` → `protected` → `private`). |
| `only-one/controller-response` | Cấm trả object literal thô hoặc tự bọc envelope trong controller. |
| `only-one/controller-structure` | Xếp thứ tự endpoint (`Get` → `Delete`) và dùng custom REST decorators. |
| `only-one/dto-layout` | DTO đặt trong `requests/` hoặc `responses/`; response DTO có optional constructor. |
| `only-one/enum-conventions` | Chỉ cho phép string enum tường minh trong `*.enum.ts`. |

### `only-one/no-db-in-controller`
Cấm controller import ORM/Entity/Repository trực tiếp.
```ts
// ❌
import { UsersRepository } from './users.repository';

// ✅
import { UsersService } from './users.service';
```

### `only-one/no-http-in-service`
Cấm service import decorator HTTP/Swagger (`Body`, `Query`...).
```ts
// ❌
import { Body, Injectable } from '@nestjs/common';

// ✅
import { Injectable } from '@nestjs/common';
```

### `only-one/no-types-in-service`
Cấm khai báo top-level `type`, `interface`, biến, `enum` trong file implementation.
```ts
// ❌
// users.service.ts
interface IUserFilter { active: boolean }
@Injectable()
export class UsersService {}

// ✅
// users.service.ts
import type { IUserFilter } from './types';
@Injectable()
export class UsersService {}
```

### `only-one/no-db-coupling-in-dto`
Cấm DTO import ORM, entity, repository hoặc service.
```ts
// ❌
// user.dto.ts
import { UserEntity } from '../entities/user.entity';

// ✅
// user.dto.ts
export class UserResponseDto { id!: string; }
```

### `only-one/no-hardcoded-exception-string`
Cấm chuỗi cứng trong `*Exception`; dùng constant lỗi chuẩn.
```ts
// ❌
throw new NotFoundException('User not found');

// ✅
throw new AppException(USER_ERRORS.NOT_FOUND);
```

### `only-one/no-entity-in-shared`
Cấm `shared/` import feature `modules/` (trừ `modules/*/constants/`).
```ts
// ❌
// shared/helper.ts
import { UserEntity } from '@/modules/users/entities/user.entity';

// ✅
// shared/helper.ts
import { USER_ERRORS } from '@/modules/users/constants';
```

### `only-one/class-member-ordering`
Xếp thứ tự DI, cột Entity và 6 nhóm method (`public` → `protected` → `private`).
```ts
// ❌
export class UsersService {
    private helper() {}
    public findOne() {}
}

// ✅
export class UsersService {
    public findOne() {}
    private helper() {}
}
```

### `only-one/controller-response`
Cấm trả object literal thô hoặc tự bọc envelope trong controller.
```ts
// ❌
@Get(':id')
async findOne(@Param('id') id: string) {
    return { data: await this.usersService.findOne(id) };
}

// ✅
@Get(':id')
findOne(@Param('id') id: string): Promise<UserResponseDto> {
    return this.usersService.findOne(id);
}
```

### `only-one/controller-structure`
Xếp thứ tự endpoint (`Get` → `Delete`) và dùng custom REST decorators.
```ts
// ❌
@Controller('users')
export class UsersController {
    @Delete(':id') remove() {}
    @Get(':id') findOne() {}
}

// ✅
@Controller('users')
export class UsersController {
    @Get(':id') findOne() {}
    @Delete(':id') remove() {}
}
```

### `only-one/dto-layout`
DTO đặt trong `requests/` hoặc `responses/`; response DTO có optional constructor.
```ts
// ❌
// dtos/user.dto.ts
export class UserResponseDto { id!: string; }

// ✅
// dtos/responses/user.dto.ts
export class UserResponseDto {
    id!: string;
    constructor(partial?: Partial<UserResponseDto>) { Object.assign(this, partial); }
}
```

## 7. `tests/` (3 rules)
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/no-trivial-assertions` | Cấm assertion mơ hồ (`toBeDefined`, `toBeTruthy`, `toBe(true)`...). |
| `only-one/tests-folder-layout` | Chỉ cho đặt `_tests/` dưới các thư mục logic được cấu hình. |
| `only-one/user-story-structure` | Ép prefix User Story / Given-When-Then trong `describe` và đủ nhóm kịch bản (`happy`/`error`). |

### `only-one/no-trivial-assertions`
Cấm assertion mơ hồ (`toBeDefined`, `toBeTruthy`, `toBe(true)`...).
```ts
// ❌
expect(result).toBeDefined();

// ✅
expect(result.token).toBe('jwt-token');
```

### `only-one/tests-folder-layout`
Chỉ cho đặt `_tests/` dưới các thư mục logic được cấu hình.
```text
// ❌
src/components/_tests/Button.test.tsx

// ✅
src/services/_tests/auth.service.test.ts
```

### `only-one/user-story-structure`
Ép prefix User Story / Given-When-Then trong `describe` và đủ nhóm kịch bản (`happy`/`error`).
```ts
// ❌
describe('auth', () => {
    it('works', () => { expect(login(valid)).toBe('ok'); });
});

// ✅
describe('US-01: User authentication', () => {
    it('returns token on valid credentials', () => { expect(login(valid)).toBe('ok'); });
    it('throws error on invalid password', () => { expect(() => login(bad)).toThrow('INVALID'); });
});
```

## 8. `design-system/` (3 rules)
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/no-raw-html-elements` | Chặn thẻ HTML thuần (`button`, `input`, `select`, `textarea`, `table`) khi có wrapper design system. |
| `only-one/no-raw-ui-primitives` | Chặn import trực tiếp component thô đã cấu hình (vd `Form`, `Table` từ `antd`) để dùng wrapper dự án. |
| `only-one/strict-design-tokens` | Cấm mã màu hex cứng; dùng CSS var hoặc design token. |

### `only-one/no-raw-ui-primitives`
Chặn import trực tiếp component thô đã cấu hình (vd `Form`, `Table` từ `antd`) để dùng wrapper dự án.
```tsx
// ❌
import { Form } from 'antd';

// ✅
import { CustomForm } from '@components';
```

### `only-one/strict-design-tokens`
Cấm mã màu hex cứng; dùng CSS var hoặc design token.
```tsx
// ❌
export const brandStyle = { color: '#1677ff' };

// ✅
export const brandStyle = { color: 'var(--color-primary)' };
```

## 9. `i18n/` (1 rule)
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/strict-i18n` | Cấm chữ hiển thị hardcode trong JSX; dùng hàm dịch i18n. |

### `only-one/strict-i18n`
Cấm chữ hiển thị hardcode trong JSX; dùng hàm dịch i18n.
```tsx
// ❌
export function SaveButton() {
    return <button type="submit">Save</button>;
}

// ✅
export function SaveButton({ t }: ISaveButtonProps) {
    return <button type="submit">{t('common.save')}</button>;
}
```
