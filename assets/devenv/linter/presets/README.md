# Only-One ESLint Presets Reference

Bộ **8 preset cấu hình chuẩn cộng đồng (100% `'error'`)** nằm trong `eslint-rules/presets/`.

## 1. `typescript.js`
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `@typescript-eslint/no-unused-vars` | Cấm biến, tham số, lỗi `catch` khai báo nhưng không dùng (bỏ qua prefix `_`). |
| `@typescript-eslint/no-unused-expressions` | Cấm biểu thức vô nghĩa (cho phép short-circuit và ternary). |
| `@typescript-eslint/no-explicit-any` | Cấm dùng `any` trực tiếp. |
| `@typescript-eslint/consistent-type-imports` | Ép dùng `import type` riêng cho kiểu dữ liệu. |
| `@typescript-eslint/naming-convention` | Interface phải ở dạng `PascalCase` và bắt đầu bằng `I`. |
| `@typescript-eslint/no-non-null-assertion` | Cấm toán tử `!` khẳng định non-null mù. |
| `@typescript-eslint/no-namespace` | Cấm khai báo `namespace`. |
| `@typescript-eslint/switch-exhaustiveness-check` | Bắt buộc `switch` trên enum/union xử lý đủ mọi nhánh. |
| `@typescript-eslint/no-shadow` | Cấm khai báo biến trùng tên với scope ngoài. |
| `@typescript-eslint/array-type` | Thống nhất cú pháp mảng `T[]` thay vì lẫn lộn `Array<T>`. |
| `@typescript-eslint/consistent-type-definitions` | Ép dùng `interface` cho object shape; dành `type` cho union, intersection, tuple, utility. |

### `@typescript-eslint/no-unused-vars`
Cấm biến, tham số, lỗi `catch` khai báo nhưng không dùng (bỏ qua prefix `_`).
```ts
// ❌
export function greet(name: string, locale: string) {
    const unused = 123;
    return `Hi ${name}`;
}

// ✅
export function greet(name: string, _locale: string) {
    return `Hi ${name}`;
}
```

### `@typescript-eslint/no-unused-expressions`
Cấm biểu thức vô nghĩa (cho phép short-circuit và ternary).
```ts
// ❌
isReady && run();
value + 1;

// ✅
if (isReady) run();
const next = value + 1;
```

### `@typescript-eslint/no-explicit-any`
Cấm dùng `any` trực tiếp.
```ts
// ❌
export function parseBody(payload: any): string {
    return String(payload);
}

// ✅
export function parseBody(payload: unknown): string {
    return String(payload);
}
```

### `@typescript-eslint/consistent-type-imports`
Ép dùng `import type` riêng cho kiểu dữ liệu.
```ts
// ❌
import { UserStatus } from './user.types';

// ✅
import type { UserStatus } from './user.types';
```

### `@typescript-eslint/naming-convention`
Interface phải ở dạng `PascalCase` và bắt đầu bằng `I`.
```ts
// ❌
export interface UserProfile {
    id: string;
}

// ✅
export interface IUserProfile {
    id: string;
}
```

### `@typescript-eslint/no-non-null-assertion`
Cấm toán tử `!` khẳng định non-null mù.
```ts
// ❌
export function getId(user: IUserProfile | null): string {
    return user!.id;
}

// ✅
export function getId(user: IUserProfile | null): string {
    return user?.id ?? '';
}
```

### `@typescript-eslint/no-namespace`
Cấm khai báo `namespace`.
```ts
// ❌
namespace AuthUtils {
    export const role = 'admin';
}

// ✅
export const AUTH_ROLE = 'admin';
```

### `@typescript-eslint/switch-exhaustiveness-check`
Bắt buộc `switch` trên enum/union xử lý đủ mọi nhánh.
```ts
type Status = 'open' | 'closed';

// ❌
export function labelStatus(status: Status): string {
    switch (status) {
        case 'open': return 'Open';
    }
}

// ✅
export function labelStatus(status: Status): string {
    switch (status) {
        case 'open': return 'Open';
        case 'closed': return 'Closed';
    }
}
```

### `@typescript-eslint/no-shadow`
Cấm khai báo biến trùng tên với biến đã tồn tại ở scope ngoài.
```ts
// ❌
const value = 1;
const map = (value: number) => value * 2;

// ✅
const baseValue = 1;
const map = (itemValue: number) => itemValue * 2;
```

### `@typescript-eslint/array-type`
Thống nhất dùng `T[]` cho kiểu mảng đơn giản.
```ts
// ❌
const ids: Array<string> = [];

// ✅
const ids: string[] = [];
```

### `@typescript-eslint/consistent-type-definitions`
Dùng `interface` cho object shape để `type` chỉ đảm nhiệm union, intersection, tuple và utility types. Lưu ý: sau khi autofix đổi `type` → `interface`, cần đặt prefix `I` để khớp `@typescript-eslint/naming-convention`.
```ts
// ❌
type UserPayload = { id: string };

// ✅
interface IUserPayload { id: string; }
type UserStatus = 'active' | 'inactive';
```

## 2. `clean-code.js`
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `eqeqeq` | Bắt buộc so sánh chặt `===` và `!==`. |
| `no-empty` | Cấm block rỗng (cho phép `catch {}` rỗng). |
| `no-else-return` | Ép early return, bỏ nhánh `else` thừa sau `return`. |
| `curly` | Bắt buộc dùng `{}` cho mọi `if`/`else`/`for`/`while`. |
| `no-lonely-if` | Gộp `else { if (...) }` thành `else if (...)`. |
| `no-unneeded-ternary` | Bỏ toán tử ternary thừa như `x ? true : false`. |
| `no-useless-return` | Bỏ câu lệnh `return;` thừa ở cuối hàm. |
| `prefer-const` | Mặc định dùng `const` khi biến không bị gán lại. |
| `object-shorthand` | Dùng cú pháp rút gọn `{ foo }` thay vì `{ foo: foo }`. |
| `no-param-reassign` | Cấm gán lại trực tiếp tham số hàm (`props: false`). |
| `no-nested-ternary` | Cấm toán tử 3 ngôi lồng nhau. |
| `max-depth` | Giới hạn lồng control flow tối đa `3` tầng. |
| `max-nested-callbacks` | Giới hạn callback lồng nhau tối đa `3` tầng. |
| `no-restricted-syntax` *(lodash + await-in-ternary + inline-fn-in-return + max-3-params)* | Giới hạn `3` tham số mỗi hàm (trừ `constructor`), cấm tự viết lại helper `lodash`, cấm `await` trong ternary (`? :`), và cấm khai báo hàm inline trong object `return { ... }`. |
| `sonarjs/no-identical-functions` | Cấm 2 hàm trùng logic giống hệt nhau. |
| `sonarjs/no-collapsible-if` | Gộp `if` lồng nhau đơn giản thành 1 điều kiện. |
| `sonarjs/no-duplicated-branches` | Cấm nhánh `if/else` có nội dung trùng hệt nhau. |
| `sonarjs/no-small-switch` | Switch quá ít nhánh nên đổi sang `if`. |
| `sonarjs/prefer-single-boolean-return` | Trả về trực tiếp biểu thức boolean. |
| `sonarjs/no-inverted-boolean-check` | Chuyển `!(a === b)` thành `a !== b`. |
| `sonarjs/no-redundant-boolean` | Bỏ so sánh thừa `=== true` hoặc `=== false`. |
| `sonarjs/prefer-immediate-return` | Trả về trực tiếp thay vì gán biến tạm rồi return ngay. |
| `sonarjs/no-nested-template-literals` | Cấm lồng template literal khó đọc. |
| `complexity` / `sonarjs/cognitive-complexity` | Giới hạn độ phức tạp `≤ 15` trong `src/`. |
| `sonarjs/no-duplicate-string` | Cấm lặp chuỗi literal `>= 5` lần trong `src/`. |
| `max-lines` / `max-lines-per-function` / `max-statements` | Tối đa `500` dòng/file, `120` dòng/hàm và `25` câu lệnh/hàm trong `src/`. |

### `eqeqeq`
Bắt buộc so sánh chặt `===` và `!==`.
```ts
// ❌
if (status == 200) { /* ... */ }

// ✅
if (status === 200) { /* ... */ }
```

### `no-empty`
Cấm block rỗng (cho phép `catch {}` rỗng).
```ts
// ❌
if (isValid) {}

// ✅
if (isValid) {
    processItem();
}
```

### `no-nested-ternary`
Cấm toán tử 3 ngôi lồng nhau.
```ts
// ❌
const label = score > 80 ? 'A' : score > 50 ? 'B' : 'C';

// ✅
let label = 'C';
if (score > 80) label = 'A';
else if (score > 50) label = 'B';
```

### `max-depth`
Giới hạn lồng control flow tối đa `3` tầng.
```ts
// ❌
if (a) { if (b) { if (c) { if (d) { run(); } } } }

// ✅
if (!a || !b || !c || !d) return;
run();
```

### `no-restricted-syntax` *(lodash + await-in-ternary + inline-fn-in-return + max-3-params)*
Giới hạn tối đa `3` tham số mỗi hàm. Bỏ qua `constructor` vì NestJS dùng nó để inject dependency.
Cấm tự viết lại helper có sẵn trong `lodash`, cấm `await` trực tiếp trong ternary (`? :`), và cấm khai báo arrow/function inline trong object `return { ... }`.
```ts
// ❌
const clone = (obj: object) => JSON.parse(JSON.stringify(obj));
const res = isEdit ? await updateItem() : await createItem();
return { retryCheck: () => (jobId ? trackJob(jobId) : Promise.resolve()) };
const createUser = (name: string, email: string, role: string, dept: string) => {};

// ✅
import { cloneDeep } from 'lodash';
const clone = cloneDeep(obj);

let res: IItem;
if (isEdit) {
    res = await updateItem();
} else {
    res = await createItem();
}

const retryCheck = async () => {
    if (!jobId) return;
    await trackJob(jobId);
};
return { retryCheck };

const createUser = (input: ICreateUserInput) => {};
```

### `sonarjs/no-identical-functions`
Cấm 2 hàm trùng logic giống hệt nhau.
```ts
// ❌
const getUserId = (u: { id: string }) => u.id.trim();
const getOrderId = (o: { id: string }) => o.id.trim();

// ✅
const getTrimmedId = (item: { id: string }) => item.id.trim();
```

### `sonarjs/no-collapsible-if`
Gộp `if` lồng nhau đơn giản thành 1 điều kiện.
```ts
// ❌
if (user) {
    if (user.isActive) {
        allowAccess();
    }
}

// ✅
if (user && user.isActive) {
    allowAccess();
}
```

### `sonarjs/no-duplicated-branches`
Cấm nhánh `if/else` có nội dung trùng hệt nhau.
```ts
// ❌
if (isAdmin) {
    return '/dashboard';
} else {
    return '/dashboard';
}

// ✅
return '/dashboard';
```

### `sonarjs/no-small-switch`
Switch quá ít nhánh nên đổi sang `if`.
```ts
// ❌
switch (role) {
    case 'admin': return true;
    default: return false;
}

// ✅
return role === 'admin';
```

### `sonarjs/prefer-single-boolean-return`
Trả về trực tiếp biểu thức boolean.
```ts
// ❌
if (age >= 18) {
    return true;
}
return false;

// ✅
return age >= 18;
```

### `complexity` / `sonarjs/cognitive-complexity`
Giới hạn độ phức tạp `≤ 15` trong `src/`.
```ts
// ❌
function resolveTier(a: boolean, b: boolean, c: boolean, d: boolean, e: boolean) {
    // Quá nhiều nhánh if/else/switch lồng nhau (> 15)
}

// ✅
const TIER_MAP = new Map<string, string>([['vip', 'gold']]);
function resolveTier(code: string) {
    return TIER_MAP.get(code) ?? 'standard';
}
```

### `sonarjs/no-duplicate-string`
Cấm lặp chuỗi literal `>= 5` lần trong `src/`.
```ts
// ❌
const a = 'application/json'; // lặp lại >= 5 lần ở nhiều chỗ

// ✅
const JSON_MIME = 'application/json';
```

### `max-lines` / `max-lines-per-function`
Tối đa `500` dòng/file và `120` dòng/hàm trong `src/`.
```ts
// ❌
export function processEverything() {
    // Hàm dài > 120 dòng xử lý nhiều bước
}

// ✅
export function processEverything() {
    const data = parseInput();
    return persistData(data);
}
```

### `no-else-return`
Ép early return, bỏ nhánh `else` thừa sau `return`.
```ts
// ❌
if (ok) {
    return 1;
} else {
    return 2;
}

// ✅
if (ok) {
    return 1;
}
return 2;
```

### `curly`
Bắt buộc dùng `{}` cho mọi `if`/`else`/`for`/`while`.
```ts
// ❌
if (ok) return 1;

// ✅
if (ok) {
    return 1;
}
```

### `no-lonely-if`
Gộp `else { if (...) }` thành `else if (...)`.
```ts
// ❌
if (a) {
    runA();
} else {
    if (b) {
        runB();
    }
}

// ✅
if (a) {
    runA();
} else if (b) {
    runB();
}
```

### `no-unneeded-ternary`
Bỏ toán tử ternary thừa như `x ? true : false` hoặc `a ? a : b`.
```ts
// ❌
const active = isReady ? true : false;

// ✅
const active = Boolean(isReady);
```

### `no-useless-return`
Bỏ câu lệnh `return;` thừa ở cuối hàm void.
```ts
// ❌
function notify(msg: string) {
    send(msg);
    return;
}

// ✅
function notify(msg: string) {
    send(msg);
}
```

### `prefer-const`
Mặc định dùng `const` khi biến không bị gán lại.
```ts
// ❌
let count = 1;
console.log(count);

// ✅
const count = 1;
console.log(count);
```

### `object-shorthand`
Dùng cú pháp rút gọn `{ foo }` thay vì `{ foo: foo }`.
```ts
// ❌
return { id: id, name: name };

// ✅
return { id, name };
```

### `no-param-reassign` (`props: false`)
Cấm gán lại trực tiếp tham số hàm (vẫn cho phép sửa thuộc tính của object nếu cần).
```ts
// ❌
function normalize(value: string) {
    value = value.trim();
    return value;
}

// ✅
function normalize(value: string) {
    const trimmed = value.trim();
    return trimmed;
}
```

### `max-nested-callbacks` (`3`)
Giới hạn callback lồng nhau tối đa `3` tầng để tránh callback hell.
```ts
// ❌
a(() => { b(() => { c(() => { d(() => {}); }); }); });

// ✅
const handleC = () => d(handleD);
a(() => b(() => c(handleC)));
```

### `sonarjs/no-inverted-boolean-check`
Chuyển biểu thức phủ định so sánh `!(a === b)` thành `a !== b`.
```ts
// ❌
if (!(status === 'ok')) {
    throw new Error('Failed');
}

// ✅
if (status !== 'ok') {
    throw new Error('Failed');
}
```

### `sonarjs/no-redundant-boolean`
Bỏ so sánh thừa với `true` hoặc `false`.
```ts
// ❌
if (isEnabled === true) {
    start();
}

// ✅
if (isEnabled) {
    start();
}
```

### `sonarjs/prefer-immediate-return`
Trả về trực tiếp thay vì gán biến tạm rồi `return` ngay dòng sau.
```ts
// ❌
const total = a + b;
return total;

// ✅
return a + b;
```

### `sonarjs/no-nested-template-literals`
Cấm lồng template literal bên trong template literal khác.
```ts
// ❌
const msg = `Hello ${`Mr. ${name}`}`;

// ✅
const title = `Mr. ${name}`;
const msg = `Hello ${title}`;
```

### `max-statements` (`25` trong `src/`)
Giới hạn tối đa `25` câu lệnh trong một hàm trong `src/` (bỏ qua file test và `constants/`).
```ts
// ❌
function handleOrder() {
    // > 25 statements nối tiếp nhau trong 1 hàm
}

// ✅
function handleOrder() {
    validateOrder();
    return persistOrder();
}
```

## 3. `imports.js`
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `import/first` | Đặt toàn bộ `import` ở đầu file. |
| `import/newline-after-import` | Chừa 1 dòng trống sau khối `import`. |
| `import/no-duplicates` | Cấm import trùng lặp từ cùng module. |
| `import/no-cycle` | Chặn phụ thuộc vòng (circular dependency). |
| `simple-import-sort/imports` | Tự động xếp nhóm import: `node:` → package → `@/` → relative. |
| `simple-import-sort/exports` | Tự động sắp xếp export. |

### `import/first`
Đặt toàn bộ `import` ở đầu file.
```ts
// ❌
const version = 1;
import path from 'node:path';

// ✅
import path from 'node:path';

const version = 1;
```

### `import/newline-after-import`
Chừa 1 dòng trống sau khối `import`.
```ts
// ❌
import path from 'node:path';
export const sep = path.sep;

// ✅
import path from 'node:path';

export const sep = path.sep;
```

### `import/no-duplicates`
Cấm import trùng lặp từ cùng module.
```ts
// ❌
import { join } from 'node:path';
import { resolve } from 'node:path';

// ✅
import { join, resolve } from 'node:path';
```

### `import/no-cycle`
Chặn phụ thuộc vòng (circular dependency).
```ts
// ❌
// a.ts import b.ts, và b.ts import ngược lại a.ts

// ✅
// Tách kiểu/hằng số chung vào shared.ts để a.ts và b.ts cùng import 1 chiều
```

### `simple-import-sort/imports`
Tự động xếp nhóm import: `node:` → package → `@/` → relative.
```ts
// ❌
import { formatName } from './helpers';
import { z } from 'zod';
import path from 'node:path';
import { loadConfig } from '@/core/config';

// ✅
import path from 'node:path';

import { z } from 'zod';

import { loadConfig } from '@/core/config';

import { formatName } from './helpers';
```

### `simple-import-sort/exports`
Tự động sắp xếp export.
```ts
// ❌
export { z, formatName, loadConfig };

// ✅
export { formatName, loadConfig, z };
```

## 4. `reactjs.js`
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `react/no-multi-comp` | Mỗi file chỉ khai báo 1 React component. |
| `react/function-component-definition` | Bắt buộc viết React component bằng arrow function (`export const X = () => ...`). *(Chừa các file mặc định Next.js App Router ở `nextjs.js`.)* |
| `react/jsx-key` | Bắt buộc prop `key` cho mỗi phần tử render trong danh sách. |
| `react/no-array-index-key` | Cấm dùng index mảng làm `key` trong JSX. |
| `react-hooks/rules-of-hooks` | Chỉ gọi Hooks ở top-level component/custom hook. |
| `react-hooks/exhaustive-deps` | Khai báo đầy đủ dependency array của Hooks. |
| `react-compiler/react-compiler` | Tuân thủ quy tắc tối ưu của React Compiler. |

### `react/no-multi-comp`
Mỗi file chỉ khai báo 1 React component.
```tsx
// ❌
function SubTitle() { return <span />; }
export function CardHeader() { return <SubTitle />; }

// ✅
import { SubTitle } from './SubTitle';
export function CardHeader() { return <SubTitle />; }
```

### `react-hooks/rules-of-hooks`
Chỉ gọi Hooks ở top-level component/custom hook.
```tsx
// ❌
if (isOpen) {
    const [count, setCount] = useState(0);
}

// ✅
const [count, setCount] = useState(0);
if (!isOpen) return null;
```

### `react-hooks/exhaustive-deps`
Khai báo đầy đủ dependency array của Hooks.
```tsx
// ❌
useEffect(() => {
    loadUser(userId);
}, []);

// ✅
useEffect(() => {
    loadUser(userId);
}, [userId]);
```

### `react-compiler/react-compiler`
Tuân thủ quy tắc tối ưu của React Compiler.
```tsx
// ❌
function BadList({ items }: IListProps) {
    items.sort(); // Mutate props trực tiếp khi render
    return <div>{items.length}</div>;
}

// ✅
function GoodList({ items }: IListProps) {
    const sorted = [...items].sort();
    return <div>{sorted.length}</div>;
}
```

### `react/jsx-key` & `react/no-array-index-key`
Bắt buộc prop `key` ổn định cho phần tử render trong danh sách; cấm dùng index mảng làm `key`.
```tsx
// ❌
{items.map((item, idx) => <Row key={idx} item={item} />)}

// ✅
{items.map((item) => <Row key={item.id} item={item} />)}
```

## 5. `nextjs.js` *(kế thừa `reactjs.js`, v1.4.0)*
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `no-relative-import-paths/no-relative-import-paths` | Dùng alias `@/` thay cho relative sâu (route `src/app/` cho phép độ sâu 2). |
| `simple-import-sort/imports` (FE) | Xếp `react`/`next`/package → alias → relative → `.css/.scss`. |
| `max-lines` (`src/app/**/page.tsx`) | Giới hạn tối đa `300` dòng mỗi file `page.tsx`. |
| `no-restricted-imports` (`src/**/*.{ts,tsx}`) | Chặn legacy `next-i18next` (khuyến nghị `next-intl` nếu dự án cần i18n). |
| `react/function-component-definition` *(override `off`)* | Cho phép `export default function` ở các file quy ước Next.js App Router: `page`, `layout`, `loading`, `error`, `global-error`, `not-found`, `forbidden`, `unauthorized`, `template`, `default`. |

### `no-relative-import-paths/no-relative-import-paths`
Dùng alias `@/` thay cho relative sâu (route `src/app/` cho phép độ sâu 2).
```ts
// ❌
import { Button } from '../../../components/Button';

// ✅
import { Button } from '@/components/Button';
```

### `simple-import-sort/imports` (FE)
Xếp `react`/`next`/package → alias → relative → `.css/.scss`.
```ts
// ❌
import './styles.scss';
import { Button } from '@components';
import { useRouter } from 'next/navigation';

// ✅
import { useRouter } from 'next/navigation';

import { Button } from '@components';

import './styles.scss';
```

### `no-restricted-imports` (`src/**/*.{ts,tsx}`)
Chặn import gói legacy `next-i18next`.
```ts
// ❌
import { useTranslation } from 'next-i18next';

// ✅
import { useTranslations } from 'next-intl';
```

### `max-lines` (`src/app/**/page.tsx`)
Giới hạn tối đa `300` dòng mỗi file `page.tsx`.
```tsx
// ❌
export default function UsersPage() {
    // File page.tsx dài > 300 dòng chứa toàn bộ UI & logic
}

// ✅
export default function UsersPage() {
    return <UsersView />;
}
```

## 6. `nestjs.js`
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `@typescript-eslint/no-floating-promises` | Cấm bỏ quên Promise chưa `await`/`.catch()`. |
| `@typescript-eslint/no-misused-promises` | Cấm truyền async function vào chỗ kỳ vọng void đồng bộ. |
| `@typescript-eslint/await-thenable` | Chỉ `await` giá trị là Promise/thenable. |
| `@typescript-eslint/return-await` | Chỉ `return await` bên trong `try/catch`. |
| `@typescript-eslint/only-throw-error` | Chỉ `throw` đối tượng kế thừa `Error`. |
| `no-console` | Cấm `console.log` trong backend service. |
| `no-restricted-imports` | Cấm import `Logger` mặc định của `@nestjs/common`; dùng `LoggerService` dự án. |

### `@typescript-eslint/no-floating-promises`
Cấm bỏ quên Promise chưa `await`/`.catch()`.
```ts
// ❌
this.auditService.logAction(userId);

// ✅
await this.auditService.logAction(userId);
```

### `@typescript-eslint/no-misused-promises`
Cấm truyền async function vào chỗ kỳ vọng void đồng bộ.
```ts
// ❌
emitter.on('saved', async (id) => { await this.sync(id); });

// ✅
emitter.on('saved', (id) => { void this.sync(id); });
```

### `@typescript-eslint/await-thenable`
Chỉ `await` giá trị là Promise/thenable.
```ts
// ❌
const total = await (1 + 2);

// ✅
const total = 1 + 2;
```

### `@typescript-eslint/return-await`
Chỉ `return await` bên trong `try/catch`.
```ts
// ❌
async findOne(id: string) {
    return await this.repo.findById(id);
}

// ✅
async findOne(id: string) {
    try {
        return await this.repo.findById(id);
    } catch (error) {
        this.logger.warn(`Failed: ${id}`);
        throw error;
    }
}
```

### `@typescript-eslint/only-throw-error`
Chỉ `throw` đối tượng kế thừa `Error`.
```ts
// ❌
throw 'USER_NOT_FOUND';

// ✅
throw new NotFoundException('USER_NOT_FOUND');
```

### `no-console`
Cấm `console.log` trong backend service.
```ts
// ❌
console.log('User loaded:', id);

// ✅
this.logger.log(`User loaded: ${id}`);
```

### `no-restricted-imports`
Cấm import `Logger` mặc định của `@nestjs/common`; dùng `LoggerService` dự án.
```ts
// ❌
import { Logger } from '@nestjs/common';

// ✅
import { LoggerService } from '@/shared/services/logger.service';
```

## 7. `jest.js` *(chỉ bật cho repo dùng Jest)*
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `jest/no-disabled-tests` | Cấm để quên `it.skip` / `describe.skip`. |
| `jest/no-focused-tests` | Cấm để quên `it.only` / `describe.only`. |
| `jest/no-identical-title` | Cấm trùng tên test trong cùng `describe`. |
| `jest/valid-expect` | Đảm bảo cú pháp `expect(...)` hợp lệ kèm matcher. |
| `jest/no-conditional-expect` | Cấm đặt `expect` bên trong `if`/`catch`. |
| `jest/expect-expect` | Mỗi test phải có ít nhất 1 `expect`. |
| `jest/prefer-to-be` | Ưu tiên `toBe` cho giá trị primitive. |
| `jest/prefer-to-have-length` | Ưu tiên `toHaveLength(n)` thay cho `.length === n`. |

### `jest/no-disabled-tests`
Cấm để quên `it.skip` / `describe.skip`.
```ts
// ❌
it.skip('creates user', () => {});

// ✅
it('creates user', () => {});
```

### `jest/no-focused-tests`
Cấm để quên `it.only` / `describe.only`.
```ts
// ❌
it.only('creates user', () => {});

// ✅
it('creates user', () => {});
```

### `jest/no-identical-title`
Cấm trùng tên test trong cùng `describe`.
```ts
// ❌
it('returns user', () => {});
it('returns user', () => {});

// ✅
it('returns user when found', () => {});
it('returns null when missing', () => {});
```

### `jest/valid-expect`
Đảm bảo cú pháp `expect(...)` hợp lệ kèm matcher.
```ts
// ❌
expect(result);

// ✅
expect(result).toBe('ok');
```

### `jest/no-conditional-expect`
Cấm đặt `expect` bên trong `if`/`catch`.
```ts
// ❌
try { run(); } catch (err) { expect(err).toBeDefined(); }

// ✅
expect(() => run()).toThrow('FAILED');
```

### `jest/expect-expect`
Mỗi test phải có ít nhất 1 `expect`.
```ts
// ❌
it('runs without crashing', () => {
    run();
});

// ✅
it('returns expected status', () => {
    expect(run()).toBe('ok');
});
```

### `jest/prefer-to-be`
Ưu tiên `toBe` cho giá trị primitive.
```ts
// ❌
expect(user.active).toEqual(true);

// ✅
expect(user.active).toBe(true);
```

### `jest/prefer-to-have-length`
Ưu tiên `toHaveLength(n)` thay cho `.length === n`.
```ts
// ❌
expect(users.length === 2).toBe(true);

// ✅
expect(users).toHaveLength(2);
```

## 8. `design-system.js`
| Tên rule | Mô tả làm gì |
| :--- | :--- |
| `tailwindcss/classnames-order` | Tự động xếp thứ tự class TailwindCSS chuẩn. |
| `tailwindcss/no-contradicting-classname` | Cấm 2 class xung đột (vd `p-2 p-4`). |
| `tailwindcss/no-custom-classname` | Cấm class lạ ngoài cấu hình Tailwind. |
| `tailwindcss/no-arbitrary-value` | Hạn chế giá trị cứng `[13px]`, `[#fff]`; dùng token hệ thống. |
| `no-restricted-imports` (Antd) | Cấm deep import `antd/lib/*`, `antd/es/*`. |

### `tailwindcss/classnames-order`
Tự động xếp thứ tự class TailwindCSS chuẩn.
```tsx
// ❌
<div className="p-4 flex rounded-lg flex-col" />

// ✅
<div className="flex flex-col rounded-lg p-4" />
```

### `tailwindcss/no-contradicting-classname`
Cấm 2 class xung đột (vd `p-2 p-4`).
```tsx
// ❌
<div className="p-4 p-2" />

// ✅
<div className="p-4" />
```

### `tailwindcss/no-custom-classname`
Cấm class lạ ngoài cấu hình Tailwind.
```tsx
// ❌
<div className="my-random-box" />

// ✅
<div className="rounded-lg border p-4" />
```

### `tailwindcss/no-arbitrary-value`
Hạn chế giá trị cứng `[13px]`, `[#fff]`; dùng token hệ thống.
```tsx
// ❌
<span className="text-[#1677ff] text-[13px]" />

// ✅
<span className="text-primary text-sm" />
```

### `no-restricted-imports` (Antd)
Cấm deep import `antd/lib/*`, `antd/es/*`.
```tsx
// ❌
import Card from 'antd/lib/card';

// ✅
import { Card } from 'antd';
```
