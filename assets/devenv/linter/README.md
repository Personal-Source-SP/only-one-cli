# Only-One ESLint Rules Reference

Danh sách chuẩn **38 standalone ESLint v9 rules** phân theo **6 nhóm thư mục** (`global/`, `nextjs/`, `nestjs/`, `tests/`, `design-system/`, `i18n/`).

> **Ghi chú tương thích**:
> - Khi bật `only-one/no-blank-line-after-declaration` cùng `padding-line-between-statements`, đặt `{ blankLine: 'any', prev: ['const', 'let'], next: '*' }` và `{ blankLine: 'any', prev: 'expression', next: 'throw' }`.
> - `only-one/async-safety` đã tự động cho phép `return await` bên trong `try/catch` để tương thích `@typescript-eslint/return-await`.
> - `only-one/no-manual-memo` thuộc preset opt-in `react-compiler` (chỉ bật cho dự án dùng React Compiler).

## 1. `global/` (12 rules)

| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
| :--- | :--- | :--- | :--- | :--- |
| `only-one/architectural-boundaries` | `**/*.{ts,tsx,js,jsx}` | Chặn import chéo layer sai quy tắc. | `import { Repo } from '../infra/repo'` | `import { IRepo } from './repo.interface'` |
| `only-one/async-safety` | `**/*.{ts,tsx,js,jsx}` | `*Async` phải `await`; cấm `return await` ngoài `try/catch`. | `return await load();` | `const res = await load(); return res;` |
| `only-one/directory-conventions` | `**/*.{ts,tsx}` | `constants/` chia subfolder; thư mục model có `index.ts`. | `constants/auth-error.ts` | `constants/errors/auth-error.ts` + `index.ts` |
| `only-one/interface-member-ordering` | `**/*.{ts,tsx}` | Required trước optional; trong mỗi nhóm xếp theo độ dài khai báo (tính cả `\| null`, `\| undefined`); hỗ trợ `groupHandlers`. | `interface A { name: string \| null; id: string; }` | `interface A { id: string; name: string \| null; }` |
| `only-one/max-params-interface` | `**/*.{ts,tsx}` | Tối đa 3 params; nhiều hơn gom vào interface/DTO. | `function create(a, b, c, d) {}` | `function create(p: ICreateDto) {}` |
| `only-one/no-await-in-condition` | `src/**/*.{ts,tsx}` | Cấm `await` trực tiếp trong `if`/`while`/`for`/ternary (autofix). | `if (await isValid()) {}` | `const ok = await isValid(); if (ok) {}` |
| `only-one/no-blank-line-after-declaration` | `src/**/*.{ts,tsx}` | Cấm dòng trống sau `const`/`let` trước `if`/`return`/method dùng biến đó, và giữa `logger.*()` với `throw` (autofix). | `logger.warn('x');\n\nthrow err;` | `logger.warn('x');\nthrow err;` |
| `only-one/no-plain-comments` | `src/**/*.{ts,tsx}` | Cấm comment thường; chỉ cho JSDoc, `TODO`, directive (autofix). | `// lấy user` | `/** Lấy user */` |
| `only-one/no-type-assertion` | `src/**/*.{ts,tsx}` | Cấm `as T`, trừ `as const`, `as unknown`, `as unknown as T`. | `const c = {} as ICfg;` | `const c: ICfg = {};` |
| `only-one/object-key-order` | `src/**/*.{ts,tsx}` | Xếp key object `>= 3` keys: shorthand → thường → nested/fn (autofix). | `{ fn: () => 1, age: 2, id }` | `{ id, age: 2, fn: () => 1 }` |
| `only-one/no-inline-object-type` | `**/*.{ts,tsx}` | Cấm object type inline; tách thành `type`/`interface`. | `function f(p: { id: string }) {}` | `type IP = { id: string }; function f(p: IP) {}` |
| `only-one/no-type-alias` | `**/*.{ts,tsx}` | Cấm alias trực tiếp `type A = B` (trừ `*Props`). | `type IUserRow = IUser;` | `const rows: IUser[] = [];` |

## 2. `nextjs/` (12 rules)

| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
| :--- | :--- | :--- | :--- | :--- |
| `only-one/page-file-isolation` | `**/page.{ts,tsx,js,jsx}` | `page.tsx` chỉ `export default`, cấm named export thừa. | `export const COLS = [];` | `export default Page;` |
| `only-one/declaration-order` | `src/app/**/hooks/use*.ts`, `src/**/*.tsx` | Ép thứ tự khai báo trong Component & Page Hook + autofix dòng trống. | `const fn = () => {}; const [x] = useState();` | `const [x] = useState();\n\nconst fn = () => {};` |
| `only-one/type-conventions` | `**/*.tsx`, `**/types/**/*.ts` | `type I<Name>Props`, destructure props, cấm domain type trong `.tsx`. | `interface CardProps {}` / `(p: ICardProps)` | `type ICardProps = {};` / `({ id }: ICardProps)` |
| `only-one/no-raw-fetch-in-ui` | `**/*.tsx` | Cấm `fetch`/`axios` trong UI component; đưa vào hook/service. | `await fetch('/users')` | `const { data } = useUsers();` |
| `only-one/no-server-import-in-client` | `**/*.{ts,tsx}` | Cấm `'use client'` import module server (`node:fs`, `next/headers`). | `'use client'; import fs from 'node:fs';` | `'use client'; import { useAuth } from '@hooks';` |
| `only-one/app-colocation` | `src/app/**/*.{ts,tsx}` | Route chỉ chứa file Next; subfolder có `index.ts`; cấm deep import. | `import { M } from './components/M';` | `import { M } from './components';` |
| `only-one/app-parts` | `src/app/**/*.{ts,tsx}` | Cấm `columns/`; `index.ts` chỉ re-export; `constants/` cấm hàm. | `constants/fmt.ts: export const f = () => {};` | `utils/fmt.ts: export const f = () => {};` |
| `only-one/barrel-imports` | `**/*.{ts,tsx}` | Import shared qua alias `@components`...; `@utils/server` chỉ ở server. | `import { Btn } from '../../../components/Btn';` | `import { Btn } from '@components';` |
| `only-one/jsx-spacing` | `src/**/*.tsx` | Thêm 1 dòng trống giữa 2 khối JSX nhiều dòng (autofix). | `<Header ... />\n<Table ... />` | `<Header ... />\n\n<Table ... />` |
| `only-one/no-manual-memo` | `**/*.{ts,tsx}` *(opt-in)* | Cấm `useMemo`/`useCallback` cho dự án bật React Compiler. | `const fn = useCallback(() => go(), []);` | `const fn = () => go();` |
| `only-one/no-wrapper-page` | `src/app/**/page.tsx` | Cấm client `page.tsx` chỉ bọc 1 component từ `./components`. | `'use client'; export default () => <View />;` | Render layout/composition trực tiếp trong `page.tsx` |
| `only-one/types-per-entity` | `src/app/**/types/*.type.ts` | `<entity>.type.ts` chỉ export type của đúng entity đó. | `user.type.ts: export interface IRole {}` | `role.type.ts: export interface IRole {}` |

## 3. `nestjs/` (10 rules)

| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
| :--- | :--- | :--- | :--- | :--- |
| `only-one/no-db-in-controller` | `**/*.controller.ts` | Cấm controller import trực tiếp ORM/Entity/Repository. | `import { Repository } from 'typeorm';` | `constructor(private svc: UserService) {}` |
| `only-one/no-http-in-service` | `**/*.service.ts` | Cấm service import decorator HTTP/Swagger (`Body`, `Query`, ...). | `import { Body } from '@nestjs/common';` | `async create(dto: CreateUserDto) {}` |
| `only-one/no-types-in-service` | `**/*.{service,controller,helper,processor,strategy}.ts` | Cấm top-level `type`, `interface`, biến, `enum` (trừ fn export ở `.helper.ts`). | `const MAX = 10; enum Role {}` | Chuyển sang `constants/`, `enums/`, `interfaces/` |
| `only-one/no-db-coupling-in-dto` | `**/*.dto.ts`, `**/dtos/**/*.ts` | Cấm DTO import ORM, entity, repository hoặc service. | `import { UserEntity } from '../entities';` | `export class UserDto { id: string; }` |
| `only-one/no-hardcoded-exception-string` | `**/*.{service,controller}.ts` | Cấm chuỗi hardcode hoặc inline error object trong `*Exception`. | `throw new NotFoundException('Missing');` | `throw new AppException({ ...USER_ERR.NOT_FOUND });` |
| `only-one/no-entity-in-shared` | `**/shared/**/*.ts` | Cấm `shared/` import feature `modules/` (cho phép `modules/*/constants/`). | `import { UserSvc } from '@/modules/user';` | `import { USER_ERR } from '@/modules/user/constants';` |
| `only-one/class-member-ordering` | `**/*.{service,controller,entity}.ts` | Xếp thứ tự DI, cột Entity và 6 nhóm method (`public/protected/private`, `#private`). | `private priv() {} protected prot() {}` | `protected prot() {} private priv() {}` |
| `only-one/controller-response` | `**/*.controller.ts` | Cấm trả object literal thô hoặc tự bọc envelope trong controller. | `return { statusCode: 200, data };` | `return this.svc.findOne(id);` |
| `only-one/controller-structure` | `**/*.controller.ts` | Xếp thứ tự endpoint (`Get → Delete`) và dùng custom REST decorators. | `import { Get } from '@nestjs/common';` | `import { Get } from '@/decorators';` |
| `only-one/dto-layout` | `**/dtos/**/*.ts` | DTO nằm trong `requests/` hoặc `responses/`; response DTO có optional ctor. | `dtos/user.dto.ts` | `dtos/responses/user.dto.ts` + `constructor(d?: Partial<T>)` |

## 4. `tests/` (2 rules)

| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
| :--- | :--- | :--- | :--- | :--- |
| `only-one/no-trivial-assertions` | `**/*.{test,spec}.{ts,tsx,js,jsx}` | Cấm assertion mơ hồ (`toBeDefined`, `toBeTruthy`, `toBe(true)`...). | `expect(res).toBeDefined();` | `expect(res.id).toBe('u-1');` |
| `only-one/tests-folder-layout` | `**/_tests/**/*.{ts,tsx}` | Chỉ cho đặt `_tests/` dưới các thư mục logic được cấu hình. | `dtos/_tests/user.spec.ts` | `services/_tests/user.spec.ts` |

## 5. `design-system/` (1 rule)

| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
| :--- | :--- | :--- | :--- | :--- |
| `only-one/strict-design-tokens` | `**/*.{ts,tsx,js,jsx}` | Cấm mã màu hex cứng; dùng CSS var hoặc design token. | `color: '#1677ff'` | `color: 'var(--hub-primary)'` |

## 6. `i18n/` (1 rule)

| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
| :--- | :--- | :--- | :--- | :--- |
| `only-one/strict-i18n` | `**/*.{tsx,jsx}` | Cấm chữ hiển thị hardcode trong JSX; dùng hàm dịch i18n. | `<Button>Save</Button>` | `<Button>{t('common.save')}</Button>` |
