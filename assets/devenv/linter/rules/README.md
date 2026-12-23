# Only-One Custom AST Rules Reference

Bộ **40 custom standalone ESM rules** (mặc định `'error'`) phân theo **9 nhóm thư mục** trong `eslint-rules/rules/`.
Nguồn sự thật máy đọc: [../manifest.json](../manifest.json).

---

## 1. `architecture/` (3 rules)

| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/architectural-boundaries` | Chặn import chéo sai tầng kiến trúc (domain không phụ thuộc infra). |
| `only-one/nestjs-structure` | Khóa layout `src/` BE, 8 subfolder module, `*.profile.ts` ở root module (cấm `profiles/`), `constants/{common,errors,pagination}/` và barrel `index.ts`. |
| `only-one/nextjs-structure` | Khóa 14 folder `src/` FE (`cii-tms-fe`), cấm `src/pages/`, validate subfolder `utils/hooks/providers/contexts` và barrel `index.ts`. |

### `only-one/architectural-boundaries`
```ts
// ❌
import { UserPrismaRepo } from '@/infra/prisma/user.repo';

// ✅
import type { IUserRepository } from './user.repository.interface';
```

### `only-one/nestjs-structure`
Kiểm soát toàn diện cấu trúc thư mục Backend NestJS theo Strict Blueprint:

- **`src/` allowlist (13 thư mục)**: `common`, `constant`, `database`, `decorators`, `exceptions`, `filters`, `guards`, `interceptors`, `interfaces`, `migrations`, `modules`, `shared`, `types`.
- **Feature module allowlist (`src/modules/<feature>/`, 8 thư mục)**: `constants`, `controllers`, `dtos`, `entities`, `enums`, `helpers`, `interfaces`, `services` (mở rộng qua `extraModuleDirs`). File `*.profile.ts` bắt buộc đặt ở root module.
- **Quy tắc riêng cho `constants/`** (bỏ qua `index.ts`, `*.spec.ts`, `*.test.ts`, `/_tests/`):
  - Cấm đặt file trực tiếp ở root `constants/`.
  - Chỉ cho phép 3 subfolder: `errors`, `pagination`, `common` (mở rộng qua `allowedConstantsSubdirs`).
  - File khớp `(-error|.error).ts` bắt buộc nằm trong `constants/errors/`.
  - File chứa `pagination` hoặc `paging` (không phân biệt hoa thường) bắt buộc nằm trong `constants/pagination/`.
- **Bắt buộc barrel `index.ts`** trong: `enums`, `interfaces`, `dtos`, `requests`, `responses`, `constants`, `entities`, `helpers`, `types` và mọi subfolder của `constants/`.
- **Options**: `{ requireBarrelIndex?: boolean, extraModuleDirs?: string[], allowedConstantsSubdirs?: string[] }`.

```text
// ❌ Sai thư mục gốc src/ hoặc subfolder lạ trong module
src/helpers/format.ts
src/modules/user/profiles/user.profile.ts

// ❌ Đặt file trực tiếp hoặc sai subfolder trong constants/
src/modules/user/constants/user-error.ts
src/modules/user/constants/common/user-pagination.config.ts

// ❌ Thiếu barrel index.ts
src/modules/user/entities/user.entity.ts   (thiếu entities/index.ts)

// ✅ Đúng chuẩn
src/shared/helpers/format.ts
src/modules/user/user.profile.ts
src/modules/user/constants/errors/user-error.ts
src/modules/user/constants/pagination/user-pagination.config.ts
src/modules/user/entities/index.ts
```

### `only-one/nextjs-structure`
Kiểm soát toàn diện cấu trúc thư mục Frontend Next.js theo Strict Blueprint (`cii-tms-fe`):

- **Cấm tuyệt đối `src/pages/`** (bắt buộc dùng App Router `src/app/`).
- **`src/` allowlist (14 thư mục)**: `app`, `components`, `config`, `constants`, `contexts`, `enums`, `hooks`, `interfaces`, `providers`, `services`, `stores`, `styles`, `types`, `utils` (mở rộng qua `extraSrcDirs`).
- **Subfolder allowlist cho 4 thư mục phân loại**:
  - `src/utils/`: `api`, `auth`, `data`, `form`, `format`, `logger`, `navigation`, `notification`, `server`, `theme`.
  - `src/hooks/`: `api`, `common`.
  - `src/providers/`: `app`, `refine`.
  - `src/contexts/`: `main`.
- **Bắt buộc barrel `index.ts`** (áp dụng ngoài `src/app/`) trong: `enums`, `interfaces`, `constants`, `types`, `hooks`, `utils`, `services`, `stores`.
- **Options**: `{ requireBarrelIndex?: boolean, extraSrcDirs?: string[] }`.

```text
// ❌ Dùng Pages Router hoặc thư mục gốc src/ ngoài allowlist
src/pages/index.tsx
src/libs/http.ts

// ❌ Subfolder phân loại ngoài allowlist
src/utils/misc/foo.ts
src/hooks/custom/useFoo.ts

// ❌ Thiếu barrel index.ts ngoài src/app/
src/stores/useThemeStore.ts   (thiếu src/stores/index.ts)

// ✅ Đúng chuẩn
src/app/page.tsx
src/utils/api/url.ts
src/hooks/common/useDebounceSearch.ts
src/stores/index.ts
```

---

## 2. `typescript/` (4 rules)

| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/member-ordering` | 1 rule SSOT xếp `interface`, `type`, `class`/DTO, object `{}`, và JSX props: biến → function, required → optional → handler, ngắn → dài (autofix). |
| `only-one/no-inline-object-type` | Cấm viết object type inline ẩn danh; tách thành `interface`/`type`. |
| `only-one/no-type-alias` | Cấm alias trực tiếp vô nghĩa (`type A = B`), trừ `*Props`. |
| `only-one/no-type-assertion` | Cấm ép kiểu `as T` (chỉ cho `as const`, `as unknown`, `as unknown as T`). |

### `only-one/member-ordering`
1 rule SSOT (autofix) xếp thứ tự thành viên theo **6 bậc rank** và trong mỗi bậc xếp theo độ dài đã chuẩn hóa (**ngắn → dài**, giữ nguyên thứ tự gốc khi bằng nhau):

1. **Rank 0** — biến required (`id: string`, `name: string | null`)
2. **Rank 1** — biến optional (`note?: string`, hoặc DTO property có decorator `*Optional`)
3. **Rank 2** — function/method required (`format: () => string`, `getLabel() {}`)
4. **Rank 3** — function/method optional (`transform?: () => void`)
5. **Rank 4** — handler `on[A-Z]*` required (`onClick: () => void`)
6. **Rank 5** — handler `on[A-Z]*` optional (`onClose?: () => void`)

**5 phạm vi được kiểm tra** & **các ngoại lệ bỏ qua**:
- **Case 1 — `interface` (`TSInterfaceDeclaration`)**: xếp property & method signature (bỏ qua tên nằm trong `ignoreInterfaces`).
- **Case 2 — `type` object (`TSTypeLiteral`)**: xếp property & method signature.
- **Case 3 — `class` / DTO (`ClassBody`)**: xếp `PropertyDefinition`, nhận diện optional qua `?` hoặc decorator `*Optional`. *(Tự bỏ qua `*.service.ts`, `*.controller.ts`, `*.entity.ts` — do `nestjs/class-member-ordering` đảm nhận.)*
- **Case 4 — Object literal (`ObjectExpression`)**: xếp property không computed, không có `await`/`yield`. *(Bỏ qua return object của `src/app/**/hooks/use*.ts`, object trong `order`/`orderBy`/`addOrderBy`; tắt autofix nếu có comment bên trong.)*
- **Case 5 — JSX props (`JSXOpeningElement`)**: xếp attribute ngắn → dài, `on*` xuống cuối. *(Bỏ qua element có spread `{...props}`.)*
- **Options**: `{ ignoreInterfaces?: string[], groupHandlers?: boolean, sortByLength?: boolean }`.

```ts
// Case 1 & 2: interface / type literal
// ❌
export interface IBadCardConfig {
    note?: string;
    onClick: () => void;
    format: () => string;
    id: string;
}
// ✅
export interface ICardConfig {
    id: string;
    note?: string;
    format: () => string;
    onClick: () => void;
}

// Case 3: class / DTO (nhận diện *Optional decorator)
// ❌
export class UpdateUserRequestDto {
    @StringFieldOptional()
    phone?: string;

    @StringField()
    id: string;
}
// ✅
export class UpdateUserRequestDto {
    @StringField()
    id: string;

    @StringFieldOptional()
    phone?: string;
}

// Case 4: object literal
// ❌
const userPayload = {
    onDone: () => {},
    description: 'Active account',
    id: 'u-1',
};
// ✅
const userPayload = {
    id: 'u-1',
    description: 'Active account',
    onDone: () => {},
};
```

```tsx
// Case 5: JSX props (ngắn -> dài, on* xuống cuối)
// ❌
<Button onClick={onSave} type="primary" id={id}>{label}</Button>
// ✅
<Button id={id} type="primary" onClick={onSave}>{label}</Button>
```

### `only-one/no-inline-object-type`
```ts
// ❌
export function createCard(config: { id: string; name: string }) {}

// ✅
export function createCard(config: ICardConfig) {}
```

### `only-one/no-type-alias`
```ts
// ❌
type UserId = string;

// ✅
type ICardProps = { id: string };
```

### `only-one/no-type-assertion`
```ts
// ❌
const card = raw as ICardConfig;

// ✅
const ROLES = ['admin', 'user'] as const;
```

---

## 3. `clean-code/` (5 rules)

| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/async-safety` | Bắt buộc `await` các lời gọi `*Async(...)` (`return await` giao cho `@typescript-eslint/return-await`). |
| `only-one/no-await-in-condition` | Cấm đặt `await` trực tiếp trong `if`/`while`/`for`/ternary (autofix). |
| `only-one/no-plain-comments` | Cấm comment vô hiệu hóa rule (`eslint-disable*`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, `prettier-ignore`, `biome-ignore`, `oxlint-ignore`) và comment `//` thường; chỉ cho JSDoc, `TODO`, `istanbul`/`c8`. |
| `only-one/statement-spacing` | Cách dòng quanh control/`return`, khai báo biến nhiều dòng và chuyển tiếp từ cụm khai báo sang logic; giữ liền dòng khi biến dùng ngay hoặc `logger.*()` trước `throw` (autofix). |
| `only-one/prefer-includes` | Gộp so sánh `===` (`||`) hoặc `!==` (`&&`) lặp lại trên cùng một biến sang `[...].includes(x)` (autofix, hỗ trợ `minCount`, mặc định `2`). |

### `only-one/async-safety`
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
```ts
// ❌
if (await checkExistsAsync(email)) { /* ... */ }

// ✅
const exists = await checkExistsAsync(email);
if (exists) { /* ... */ }
```

### `only-one/no-plain-comments`
- Báo lỗi (không autofix) cho các comment vô hiệu hóa rule: `eslint-disable*`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, `prettier-ignore`, `biome-ignore`, `oxlint-ignore`.
- Báo lỗi (có autofix xóa) cho comment `//` thường; giữ lại JSDoc và `TODO`.
- **Mẹo chống lách rule**: bật `linterOptions: { noInlineConfig: true }` trong `eslint.config.mjs` để `/* eslint-disable */` không thể tắt chính rule này.

```ts
// ❌ Comment vô hiệu hóa rule
// eslint-disable-next-line @typescript-eslint/no-explicit-any
// @ts-ignore
// @ts-nocheck
// prettier-ignore

// ❌ Comment thường
// Kiểm tra và tạo hồ sơ người dùng
export function createProfile() {}

// ✅
/** Kiểm tra và tạo hồ sơ người dùng. */
export function createProfile() {}
```

### `only-one/statement-spacing`
Autofix khoảng cách dòng trong thân hàm (`BlockStatement`):
- Chừa 1 dòng trống quanh control block (`if`/`for`/`while`/`switch`/`try`), trước `return`, và sau khối block nhiều dòng.
- Chừa 1 dòng trống quanh khai báo biến nhiều dòng (`const`/`let`/`var`) và khi chuyển từ cụm khai báo sang câu lệnh logic phía sau.
- Cho phép các khai báo biến đơn dòng liên tiếp đứng sát nhau.
- Giữ liền dòng (xóa dòng trống thừa) khi biến vừa khai báo được dùng ngay ở `if`/`return`/method call liền sau, hoặc khi gọi `logger.*()` ngay trước `throw`.
- Bỏ qua file test, comment xen giữa, và nhường component `.tsx` / page hook `use*` cho `only-one/declaration-order`.

```ts
// ❌
this.logger.warn('Duplicate email');

throw new DuplicateEmailError();

const a = 1;
const b = 2;
doWork();
const cfg = {
    timeout: 5000,
};
const label = 'ok';

// ✅
this.logger.warn('Duplicate email');
throw new DuplicateEmailError();

const a = 1;
const b = 2;

doWork();

const cfg = {
    timeout: 5000,
};

const label = 'ok';
```

### `only-one/prefer-includes`
Autofix `===` (`||`) / `!==` (`&&`) lặp lại trên cùng một biến (kể cả kiểu union trong TypeScript) thành `[...].includes(x)` / `![...].includes(x)`.
- Bỏ qua biểu thức khác biến, `null`/`undefined`, optional chaining (`?.`), hoặc lời gọi hàm (tránh side effect).
- **Option**: `{ minCount?: number }` (mặc định `2`).

```ts
// ❌
if (status === 'idle' || status === 'completed') return null;
if (status !== 'idle' && status !== 'completed') return null;

// ✅ (autofix)
if (['idle', 'completed'].includes(status)) return null;
if (!['idle', 'completed'].includes(status)) return null;
```

---

## 4. `reactjs/` (6 rules)

| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/declaration-order` | Xếp thứ tự khai báo trong React component/page hook kèm dòng trống chuẩn. |
| `only-one/icon-button-a11y` | Bắt buộc `aria-label`, `aria-labelledby`, hoặc `title` trên nút chỉ có icon. |
| `only-one/jsx-spacing` | Chừa 1 dòng trống giữa 2 khối JSX nhiều dòng liền kề (autofix). |
| `only-one/no-manual-memo` | *(opt-in)* Cấm `useMemo`/`useCallback` thủ công khi bật React Compiler. |
| `only-one/no-raw-fetch-in-ui` | Cấm gọi `fetch`/`axios` trực tiếp trong UI `.tsx`. |
| `only-one/type-conventions` | Ép `interface I<Name>Props`, destructure props, cấm dùng `type` cho `*Props` và cấm domain type trong `.tsx`. |

### `only-one/declaration-order`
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

### `only-one/icon-button-a11y`
```tsx
// ❌
<button type="button"><TrashIcon /></button>

// ✅
<button type="button" aria-label="Delete item"><TrashIcon /></button>
```

### `only-one/jsx-spacing`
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

### `only-one/no-manual-memo` *(opt-in)*
```tsx
// ❌
const fullName = useMemo(() => `${first} ${last}`, [first, last]);

// ✅
const fullName = `${first} ${last}`;
```

### `only-one/no-raw-fetch-in-ui`
```tsx
// ❌
useEffect(() => { fetch('/api/users').then(/* ... */); }, []);

// ✅
const { data } = useCustomList({ resource: API_ENDPOINT.USERS });
```

### `only-one/type-conventions`
```tsx
// ❌
type UserPanelProps = { userId: string };
export function UserPanel(props: UserPanelProps) { return <div>{props.userId}</div>; }

// ❌ Dùng type alias thay vì interface cho *Props
type IUserPanelProps = { userId: string };

// ✅
interface IUserPanelProps { userId: string; }
export function UserPanel({ userId }: IUserPanelProps) { return <div>{userId}</div>; }
```

---

## 5. `nextjs/` (6 rules)

| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/app-router-conventions` | Hợp nhất App Router: cấm file phẳng cạnh `page.tsx`, chỉ cho 7 subfolder (`components`, `constants`, `contexts`, `enums`, `hooks`, `types`, `utils`) + route con, cấm wrapper page và cô lập export `page.tsx`. |
| `only-one/client-boundary` | Hợp nhất `'use client'` boundary: cấm import server-only (`node:fs`, `next/headers`) và cấm `'use client'` thừa. |
| `only-one/no-default-export-in-components` | Cấm `export default` trong `src/components/`; bắt buộc named export. |
| `only-one/barrel-imports` | Ép import shared qua alias barrel (`@components`, `@hooks`, `@utils`...); `@utils/server` chỉ dùng ở server. |
| `only-one/types-per-entity` | File `<entity>.type.ts` trong `src/app/**/types/` chỉ export type của đúng entity đó. |
| `only-one/prefer-api-hooks` | Ép dùng wrapper `@hooks/api`, dùng `API_ENDPOINT`/`RESOURCE` (cấm hardcode endpoint), cấm đọc `process.env` ngoài `src/config/env.ts`, cấm fake/cast `UseCustomDrawerFormResponse`/`UseCustomModalFormResponse`, cấm `method: 'delete'` qua `useCustomMutationData`. |

### `only-one/app-router-conventions`
```text
// ❌ Loose file cạnh page.tsx hoặc subfolder lạ
src/app/(root)/users/hooks.ts
src/app/(root)/users/columns/user-columns.tsx

// ✅ Chỉ 7 subfolder chuẩn, mỗi folder có index.ts
src/app/(root)/users/hooks/index.ts
src/app/(root)/users/hooks/useUsersPage.ts
```

### `only-one/client-boundary`
```tsx
// ❌
'use client';
import { cookies } from 'next/headers';

// ✅
'use client';
import { useState } from 'react';
```

### `only-one/no-default-export-in-components`
```tsx
// ❌ src/components/Button.tsx
export default function Button() { return null; }

// ✅ src/components/Button.tsx
export const Button = () => null;
```

### `only-one/barrel-imports`
```ts
// ❌
import { ListContainer } from '@/components/ListContainer';

// ✅
import { ListContainer } from '@components';
```

### `only-one/types-per-entity`
```ts
// ❌ user.type.ts
export interface IUser {}
export interface IOrder {}

// ✅ user.type.ts
export interface IUser {}
```

### `only-one/prefer-api-hooks`
- Chặn import trực tiếp `useDrawerForm`/`useModalForm`/`useTable` (`@refinedev/antd`) và `useList`/`useCustom`/`useCustomMutation` (`@refinedev/core`) bên ngoài `/hooks/api/`.
- Chặn fake object rồi cast `as unknown as UseCustomDrawerFormResponse` / `UseCustomModalFormResponse`.
- Chặn gọi `handleCustomMutationData({ method: 'delete', ... })` — bắt buộc dùng `useCustomDelete`.
- Chặn hardcode `resource` / `url` trong các hook API — bắt buộc dùng `API_ENDPOINT` hoặc `RESOURCE` từ `@constants`.
- Chặn đọc trực tiếp `process.env` bên ngoài `src/config/env.ts` và `next.config.*` — bắt buộc import từ `@config`.

```ts
// ❌
import { useDrawerForm } from '@refinedev/antd';
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const table = useCustomTable({ resource: '/users' });
const drawerForm = { close: onClose } as unknown as UseCustomDrawerFormResponse<IItem, IForm>;
mutate.handleCustomMutationData({ url: API_ENDPOINT.ITEMS, method: 'delete' });

// ✅
import { ENV } from '@config';
import { API_ENDPOINT } from '@constants';
import { useCustomDelete, useCustomDrawerForm, useCustomTable } from '@hooks';
const table = useCustomTable({ resource: API_ENDPOINT.USERS });
const drawerForm = useCustomDrawerForm<IItem, IForm>({ resource: API_ENDPOINT.ITEMS });
const deleteItem = useCustomDelete({ resource: API_ENDPOINT.ITEMS });
```

---

## 6. `nestjs/` (9 rules)

| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/layer-boundaries` | Hợp nhất boundary giữa controller, service, dto và `shared/` (cấm DB trong controller, cấm HTTP/Swagger trong service, cấm DB coupling trong DTO, cấm `shared/` import feature entities). |
| `only-one/no-types-in-service` | Cấm khai báo top-level `type`, `interface`, biến, `enum` trong file implementation (`service`, `controller`, `helper`, `processor`, `strategy`). |
| `only-one/no-hardcoded-exception-string` | Cấm chuỗi cứng hoặc object lỗi inline trong `*Exception(...)`; dùng class lỗi chuẩn (`AppException(FeatureError.*)`). |
| `only-one/class-member-ordering` | Xếp thứ tự DI trong constructor, cột Entity và 6 nhóm method (`public` → `protected` → `private`). |
| `only-one/controller-conventions` | Hợp nhất ordering endpoint (`Get` → `Delete`), custom REST decorators từ `@/decorators`, và cấm tự bọc response envelope. |
| `only-one/dto-layout` | DTO phải đặt trong `requests/` hoặc `responses/`; response DTO có optional constructor. |
| `only-one/enum-conventions` | Chỉ cho phép string enum tường minh và enum-only exports trong `*.enum.ts`. |
| `only-one/profile-conventions` | `*.profile.ts` phải kế thừa `AutomapperProfile` và cấm import ORM/repository. |
| `only-one/blueprint-base-classes` | *(bật mặc định `'error'`)* Bắt buộc `BaseController`, `BaseService`, `AbstractEntity` và custom access decorators (`@Access`). |

### `only-one/layer-boundaries`
```ts
// ❌ Controller import Repository / Service import @Body
import { Repository } from 'typeorm';

// ✅ Controller gọi Service; Service gọi Repository
import { FeatureService } from '../services';
```

### `only-one/no-types-in-service`
```ts
// ❌ feature.service.ts
interface IFeatureFilter { active: boolean }
@Injectable()
export class FeatureService {}

// ✅ feature.service.ts
import type { IFeatureFilter } from '../interfaces';
@Injectable()
export class FeatureService {}
```

### `only-one/no-hardcoded-exception-string`
```ts
// ❌
throw new NotFoundException('Feature not found');

// ✅
throw new AppException(FeatureError.FeatureNotFound);
```

### `only-one/class-member-ordering`
```ts
// ❌
export class FeatureService {
    private helper() {}
    public findOne() {}
}

// ✅
export class FeatureService {
    public findOne() {}
    private helper() {}
}
```

### `only-one/controller-conventions`
```ts
// ❌
@Controller('features')
export class FeatureController {
    @Delete(':id') remove() {}
    @Get(':id') findOne() { return { data: {} }; }
}

// ✅
@Controller('features')
@Access(CONTROLLER_ACCESS.FEATURE)
export class FeatureController extends BaseController<IPaginationEntity<typeof FEATURE_PAGINATION_CONFIG>, FeatureDto> {
    @Get({ path: ':id', summary: 'Get feature', responseDto: FeatureDto })
    async getOne(@UUIDParam('id') id: string): Promise<FeatureDto> {
        const result = await this.featureService.findById(id);
        return result;
    }

    @Delete({ path: ':id', summary: 'Delete feature', responseDto: Boolean })
    async delete(@UUIDParam('id') id: string): Promise<boolean> {
        const result = await this.featureService.delete(id);
        return result;
    }
}
```

### `only-one/dto-layout`
```ts
// ❌ dtos/feature.dto.ts
export class FeatureDto { id: string; }

// ✅ dtos/responses/feature.response.dto.ts
export class FeatureDto extends AbstractDto {
    constructor(data?: Partial<FeatureDto>) {
        super();
        Object.assign(this, data);
    }
}
```

### `only-one/enum-conventions`
```ts
// ❌
export enum FeatureStatus { ACTIVE, INACTIVE }

// ✅
export enum FeatureStatus {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
}
```

### `only-one/profile-conventions`
```ts
// ✅ src/modules/feature/feature.profile.ts
@Injectable()
export class FeatureProfile extends AutomapperProfile {
    constructor(@InjectMapper() mapper: Mapper) {
        super(mapper);
    }

    override get profile(): MappingProfile {
        return (mapper) => {
            createMap(mapper, FeatureEntity, FeatureDto);
        };
    }
}
```

### `only-one/blueprint-base-classes`
```ts
// ❌ Không kế thừa BaseService hoặc thiếu @Access trên controller
export class FeatureService {}

// ✅ Kế thừa BaseService<T, D> / BaseController<T, D> / AbstractEntity + @Access
export class FeatureService extends BaseService<FeatureEntity, FeatureDto> {}
```

---

## 7. `tests/` (3 rules)

| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/no-trivial-assertions` | Cấm assertion mơ hồ (`toBeDefined`, `toBeTruthy`, `toBe(true)`...). |
| `only-one/tests-folder-layout` | BE: `_tests/` chỉ đặt trong `services/`, `helpers/` và folder nghiệp vụ cấu hình thêm. FE: cấm đặt phẳng dưới `tests/`, bắt buộc phân loại (`components`, `hooks`, `utils`, `services`, `stores`, `pages`, `e2e`). |
| `only-one/user-story-structure` | Ép prefix User Story / Given-When-Then trong `describe` và đủ nhóm kịch bản (`happy`/`error`). |

### `only-one/no-trivial-assertions`
```ts
// ❌
expect(result).toBeDefined();

// ✅
expect(result.token).toBe('jwt-token');
```

### `only-one/tests-folder-layout`
```text
// ❌ BE: src/modules/user/controllers/_tests/user.controller.spec.ts
// ✅ BE: src/modules/user/services/_tests/user.service.spec.ts

// ❌ FE: tests/login.test.ts
// ✅ FE: tests/pages/login.test.ts
```

### `only-one/user-story-structure`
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

---

## 8. `design-system/` (3 rules)

| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/no-raw-html-elements` | Chặn thẻ HTML thuần (`button`, `input`, `select`, `textarea`, `table`) khi có wrapper design system. |
| `only-one/no-raw-ui-primitives` | Chặn import giá trị runtime (component) từ `antd` bên ngoài `custom-antd/`; **cho phép `import type`** và inline `type` specifier. |
| `only-one/strict-design-tokens` | Cấm mã màu hex cứng; dùng CSS var hoặc design token. |

### `only-one/no-raw-ui-primitives`
- Mặc định (`blockAll: true`): chặn **mọi** import component (value) từ `antd` bên ngoài thư mục `custom-antd/`. Nếu component chưa có wrapper, agent phải tạo `Custom<Name>` trong `custom-antd/` trước.
- **Cho phép** `import type { FormProps } from 'antd'` và `import { type TableProps } from 'antd'`.
- Tự động bỏ qua các file nằm trong `/custom-antd/`.
- **Options**: `{ source?: string, wrapperDir?: string, blockAll?: boolean, primitives?: Record<string, string>, allowDirs?: string[] }`.

```tsx
// ❌ Import component thô từ antd ngoài custom-antd/
import { Button, Form } from 'antd';

// ✅ Import type từ antd vẫn hợp lệ
import type { FormProps } from 'antd';
import { type TableColumnsType } from 'antd';

// ✅ Dùng wrapper từ custom-antd / @components
import { CustomButton, CustomForm } from '@components';
```

### `only-one/strict-design-tokens`
```tsx
// ❌
export const brandStyle = { color: '#1677ff' };

// ✅
export const brandStyle = { color: 'var(--color-primary)' };
```

---

## 9. `i18n/` (1 rule)

| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `only-one/strict-i18n` | Cấm chữ hiển thị hardcode trong JSX; dùng hàm dịch i18n (chỉ bật cho dự án có cài i18n). |

### `only-one/strict-i18n`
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
