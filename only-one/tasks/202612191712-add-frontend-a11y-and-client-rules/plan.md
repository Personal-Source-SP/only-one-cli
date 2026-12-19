---
status: done
slug: add-frontend-a11y-and-client-rules
created_at: 2026-12-19T10:14:00.000Z
started_at: ~
completed_at: 2026-12-19
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Add NextJS Client, Design System HTML, and Icon Button A11y ESLint Rules

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/add-frontend-a11y-and-client-rules` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/devenv/linter/
├── index.js                                        [MODIFY] Đăng ký 3 rule mới vào customRulesPlugin
├── manifest.json                                   [MODIFY] Thêm 3 entry rule (40 → 43 rules)
└── rules/
    ├── README.md                                   [MODIFY] Cập nhật tổng số 43 rules và tài liệu 3 rule mới
    ├── design-system/
    │   └── no-raw-html-elements.js                 [NEW] Chặn thẻ HTML thuần khi có wrapper design system
    ├── nextjs/
    │   └── no-unnecessary-use-client.js            [NEW] Chặn 'use client' thừa (bỏ qua page.tsx)
    └── reactjs/
        └── icon-button-a11y.js                     [NEW] Bắt buộc label truy cập cho nút chỉ có icon
test/core/linter/
├── consolidated-rules.test.ts                      [MODIFY] Cập nhật số lượng rule 40 → 43
└── rules/
    ├── icon-button-a11y.test.ts                    [NEW] Unit test RuleTester cho icon-button-a11y
    ├── no-raw-html-elements.test.ts                [NEW] Unit test RuleTester cho no-raw-html-elements
    └── no-unnecessary-use-client.test.ts           [NEW] Unit test RuleTester cho no-unnecessary-use-client
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Custom rule ESM export & schema | `assets/devenv/linter/rules/design-system/no-raw-ui-primitives.js:1` | Named export `<name>Rule` + `export default`, `meta.schema` strict `additionalProperties: false`. |
| Client directive check & `page.tsx` guard | `assets/devenv/linter/rules/nextjs/no-wrapper-page.js:14` | So khớp `node.directive === 'use client'` và regex `/[/\\]page\.tsx$/`. |
| Unit test `RuleTester` | `test/core/linter/rules/enum-conventions.test.ts:1` | `RuleTester` + `@typescript-eslint/parser`, bọc trong `describe` / `it` của Vitest. |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Phát hiện directive `'use client'` thừa [NEW]
- **User Story**: As a Next.js developer, I want ESLint to flag unnecessary `'use client'` directives so that Server Components stay out of the client bundle.
- **Before**: File không dùng hook/event/browser API vẫn gắn `'use client'` mà không bị cảnh báo.
- **After**: `nextjs/no-unnecessary-use-client` báo lỗi tại directive thừa; bỏ qua `page.tsx` để không trùng `nextjs/no-wrapper-page`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: File chỉ render JSX tĩnh có `'use client'` bị báo lỗi `unnecessaryUseClient`.
    - *Serving Files*:
      - `[NEW]` `test/core/linter/rules/no-unnecessary-use-client.test.ts`
      - `[NEW]` `assets/devenv/linter/rules/nextjs/no-unnecessary-use-client.js`
  - *Scenario 2 (Edge Case / Guard)*: File có hook `use*`, event `on*`, `ref`, `createContext`/`forwardRef`, browser API, `allowedImports`, hoặc tên file `page.tsx` không bị báo lỗi.
    - *Serving Files*:
      - `[NEW]` `test/core/linter/rules/no-unnecessary-use-client.test.ts`
      - `[NEW]` `assets/devenv/linter/rules/nextjs/no-unnecessary-use-client.js`

```mermaid
flowchart LR
    A["File TSX co 'use client'"] -->|"Co tin hieu client hoac page.tsx"| B["Hop le (bo qua)"]
    A -->|"Khong co tin hieu client"| C["Bao loi unnecessaryUseClient"]
```

### Story 2: Chặn thẻ HTML thuần khi có wrapper Design System [NEW]
- **User Story**: As a frontend architect, I want ESLint to block raw HTML form/table elements outside `components/ui/` so that UI uses design system wrappers consistently.
- **Before**: Chỉ chặn import `antd` thô (`no-raw-ui-primitives`); `<button>`, `<input>`, `<table>` thuần không bị kiểm tra.
- **After**: `design-system/no-raw-html-elements` báo lỗi thẻ cấu hình và gợi ý wrapper; bỏ qua `components/ui/` và file test.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: `<button>` trong `src/features/UserCard.tsx` bị báo lỗi `forbiddenRawElement`.
    - *Serving Files*:
      - `[NEW]` `test/core/linter/rules/no-raw-html-elements.test.ts`
      - `[NEW]` `assets/devenv/linter/rules/design-system/no-raw-html-elements.js`
  - *Scenario 2 (Edge Case / Guard)*: File trong `src/components/ui/`, file `*.test.tsx`, hoặc custom `ignorePaths` không bị báo lỗi.
    - *Serving Files*:
      - `[NEW]` `test/core/linter/rules/no-raw-html-elements.test.ts`
      - `[NEW]` `assets/devenv/linter/rules/design-system/no-raw-html-elements.js`

```mermaid
flowchart LR
    A["JSX tag viet thuong"] -->|"Nam trong components/ui hoac test"| B["Hop le (bo qua)"]
    A -->|"Nam trong elements map"| C["Bao loi forbiddenRawElement"]
```

### Story 3: Bắt buộc nhãn truy cập cho nút chỉ có icon [NEW]
- **User Story**: As an accessibility-minded engineer, I want ESLint to require `aria-label`, `aria-labelledby`, or `title` on icon-only buttons so that screen readers can announce button actions.
- **Before**: `<button><CloseIcon /></button>` và `<Button icon={<SearchOutlined />} />` không bị cảnh báo khi thiếu label.
- **After**: `reactjs/icon-button-a11y` báo lỗi `missingIconButtonLabel`; bỏ qua khi có text, nhãn truy cập, hoặc spread prop.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: `<button><CloseIcon /></button>` và `<Button icon={<SearchOutlined />} />` bị báo lỗi.
    - *Serving Files*:
      - `[NEW]` `test/core/linter/rules/icon-button-a11y.test.ts`
      - `[NEW]` `assets/devenv/linter/rules/reactjs/icon-button-a11y.js`
  - *Scenario 2 (Edge Case / Guard)*: Nút có `aria-label`, `aria-labelledby`, `title`, text children, `{label}`, hoặc `{...props}` không bị báo lỗi.
    - *Serving Files*:
      - `[NEW]` `test/core/linter/rules/icon-button-a11y.test.ts`
      - `[NEW]` `assets/devenv/linter/rules/reactjs/icon-button-a11y.js`

```mermaid
flowchart LR
    A["button hoac Button co icon"] -->|"Co text / aria-label / title / spread"| B["Hop le (bo qua)"]
    A -->|"Chi co icon va thieu nhan"| C["Bao loi missingIconButtonLabel"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1` | Story 1 (Happy) | `it('flags unnecessary use client directive')` | File component tĩnh có `'use client'` | Báo `unnecessaryUseClient` tại directive | Unit | `[x]` |
| `TC-02` | `AC-1` | Story 1 (Edge) | `it('allows client signals and skips page.tsx')` | Hook `use*`, `onClick`, `ref`, `window`, `allowedImports`, `page.tsx` | Không báo lỗi | Unit | `[x]` |
| `TC-03` | `AC-2` | Story 2 (Happy) | `it('flags raw HTML elements outside ui wrappers')` | `<button>`, `<input>`, `<table>` trong `src/features/A.tsx` | Báo `forbiddenRawElement` đúng `replacement` | Unit | `[x]` |
| `TC-04` | `AC-2` | Story 2 (Edge) | `it('skips ui wrapper folders and tests')` | `<button>` trong `src/components/ui/Button.tsx` và `A.test.tsx` | Không báo lỗi | Unit | `[x]` |
| `TC-05` | `AC-3` | Story 3 (Happy) | `it('flags icon-only button and Button without label')` | `<button><CloseIcon /></button>`, `<Button icon={<SearchIcon />} />` | Báo `missingIconButtonLabel` | Unit | `[x]` |
| `TC-06` | `AC-3` | Story 3 (Edge) | `it('allows labeled text or spread buttons')` | `aria-label`, `title`, text children, `{...props}` | Không báo lỗi | Unit | `[x]` |
| `TC-07` | `AC-4` | Manifest & SSOT | `it('keeps 43 standalone rules across 11 groups')` | `manifest.json`, `customRulesPlugin`, `rules/README.md` | 43 rules, tất cả `'error'`, có doc README | Unit | `[x]` |

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Kiểm tra bộ linter tests và đồng bộ manifest
- **Lệnh chạy thử**: `npx vitest run test/core/linter/`
- **Kết quả kỳ vọng**: Exit code `0`, toàn bộ test files và test cases PASS (gồm 3 file test mới và `consolidated-rules.test.ts` ở mốc 43 rules).

### Automated Test Execution Commands
- `npx vitest run test/core/linter/ test/commands/setup/linter.test.ts` — PASS (`20/20 files, 62/62 tests`, `7.03s`)
- `npm run build` — PASS (Prettier clean, ESLint `0 errors / 1392 warnings`, `tsc` + `postbuild-paths` clean)
- Evidence: [evidence.md](file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612191712-add-frontend-a11y-and-client-rules/evidence.md)

## Section 4. File Changes

```mermaid
flowchart TD
    subgraph QA ["Wave 1 - Track QA"]
        T1["no-unnecessary-use-client.test.ts"]
        T2["no-raw-html-elements.test.ts"]
        T3["icon-button-a11y.test.ts"]
        T4["consolidated-rules.test.ts"]
    end

    subgraph Dev ["Wave 2 - Track Dev"]
        R1["no-unnecessary-use-client.js"]
        R2["no-raw-html-elements.js"]
        R3["icon-button-a11y.js"]
        M["manifest.json"]
        I["index.js"]
    end

    subgraph Docs ["Wave 3 - Track Dev"]
        D["rules/README.md"]
    end

    T1 --> R1
    T2 --> R2
    T3 --> R3
    R1 --> M
    R2 --> M
    R3 --> M
    R1 --> I
    R2 --> I
    R3 --> I
    M --> D
    I --> D
    T4 --> M
```

### 1. `[NEW]` `test/core/linter/rules/no-unnecessary-use-client.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Tạo bộ test `RuleTester` kiểm chứng rule `nextjs/no-unnecessary-use-client`.
- **Target Symbols / AST Seams**: `describe('nextjs/no-unnecessary-use-client')`.
- **Invariants**: Kiểm chứng đủ case hợp lệ, vi phạm, `allowedImports`, và loại trừ `page.tsx`.
- **Depends On**: None.

> **Action**: Thêm unit test cho `noUnnecessaryUseClientRule` bằng `RuleTester` kèm JSX.

**Test Matrix**
- [x] Happy Path: File component tĩnh có `'use client'` báo lỗi `unnecessaryUseClient`.
- [x] Boundary / Edge Cases: Bỏ qua file có `useState`, `React.useEffect`, `onClick`, `ref`, `window`, `createContext`, `allowedImports`, và `page.tsx`.
- [x] Failure / Error Handling: File không có `'use client'` không báo lỗi.

```diff
--- /dev/null
+++ b/test/core/linter/rules/no-unnecessary-use-client.test.ts
@@ -0,0 +1,53 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, it } from 'vitest';
+
+import { noUnnecessaryUseClientRule } from '../../../../assets/devenv/linter/rules/nextjs/no-unnecessary-use-client.js';
+
+const tsxRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+        parserOptions: { ecmaFeatures: { jsx: true } },
+    },
+});
+
+describe('nextjs/no-unnecessary-use-client', () => {
+    it('flags unnecessary use client directive and allows valid client signals', () => {
+        tsxRuleTester.run('no-unnecessary-use-client', noUnnecessaryUseClientRule, {
+            valid: [
+                { code: 'export function Card() { return <div>Hi</div>; }', filename: 'src/components/Card.tsx' },
+                { code: "'use client';\nimport { useState } from 'react';\nexport function Counter() { const [n] = useState(0); return <div>{n}</div>; }", filename: 'src/components/Counter.tsx' },
+                { code: "'use client';\nexport function Btn() { return <button onClick={() => {}}>Go</button>; }", filename: 'src/components/Btn.tsx' },
+                { code: "'use client';\nexport function InputBox() { return <input ref={null} />; }", filename: 'src/components/InputBox.tsx' },
+                { code: "'use client';\nexport function Size() { return <div>{window.innerWidth}</div>; }", filename: 'src/components/Size.tsx' },
+                { code: "'use client';\nimport { createContext } from 'react';\nexport const Ctx = createContext(null);", filename: 'src/components/Ctx.tsx' },
+                {
+                    code: "'use client';\nimport { MotionBox } from 'framer-motion';\nexport function Box() { return <MotionBox />; }",
+                    filename: 'src/components/Box.tsx',
+                    options: [{ allowedImports: ['framer-motion'] }],
+                },
+                { code: "'use client';\nexport default function Page() { return <div>Page</div>; }", filename: 'src/app/users/page.tsx' },
+            ],
+            invalid: [
+                {
+                    code: "'use client';\nexport function StaticCard() { return <div>Hello</div>; }",
+                    filename: 'src/components/StaticCard.tsx',
+                    errors: [{ messageId: 'unnecessaryUseClient' }],
+                },
+                {
+                    code: "'use client';\nexport const LABEL = 'Static';",
+                    filename: 'src/constants/label.ts',
+                    errors: [{ messageId: 'unnecessaryUseClient' }],
+                },
+                {
+                    code: "'use client';\nimport { Other } from 'other-lib';\nexport function StaticObj() { const cfg = { window: 1 }; return <Other data={cfg} />; }",
+                    filename: 'src/components/StaticObj.tsx',
+                    errors: [{ messageId: 'unnecessaryUseClient' }],
+                },
+            ],
+        });
+    });
+});
```

### 2. `[NEW]` `test/core/linter/rules/no-raw-html-elements.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Tạo bộ test `RuleTester` kiểm chứng rule `design-system/no-raw-html-elements`.
- **Target Symbols / AST Seams**: `describe('design-system/no-raw-html-elements')`.
- **Invariants**: Kiểm chứng map mặc định, loại trừ `components/ui/`, file test, và option tùy chỉnh.
- **Depends On**: None.

> **Action**: Thêm unit test cho `noRawHtmlElementsRule` bằng `RuleTester`.

**Test Matrix**
- [x] Happy Path: Báo lỗi `<button>`, `<input>`, `<table>` ngoài thư mục wrapper.
- [x] Boundary / Edge Cases: Bỏ qua `src/components/ui/`, `*.test.tsx`, `/_tests/`, thẻ `<div>`, và custom `ignorePaths`.
- [x] Failure / Error Handling: Tùy biến `elements` map chỉ báo đúng thẻ cấu hình.

```diff
--- /dev/null
+++ b/test/core/linter/rules/no-raw-html-elements.test.ts
@@ -0,0 +1,48 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, it } from 'vitest';
+
+import { noRawHtmlElementsRule } from '../../../../assets/devenv/linter/rules/design-system/no-raw-html-elements.js';
+
+const tsxRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+        parserOptions: { ecmaFeatures: { jsx: true } },
+    },
+});
+
+describe('design-system/no-raw-html-elements', () => {
+    it('flags configured raw HTML elements outside ui wrapper directories', () => {
+        tsxRuleTester.run('no-raw-html-elements', noRawHtmlElementsRule, {
+            valid: [
+                { code: 'export function A() { return <Button />; }', filename: 'src/features/A.tsx' },
+                { code: 'export function A() { return <div>ok</div>; }', filename: 'src/features/A.tsx' },
+                { code: 'export function Button() { return <button />; }', filename: 'src/components/ui/Button.tsx' },
+                { code: 'export function T() { return <button />; }', filename: 'src/features/A.test.tsx' },
+                {
+                    code: 'export function Custom() { return <input />; }',
+                    filename: 'src/design-system/Input.tsx',
+                    options: [{ ignorePaths: ['/design-system/'] }],
+                },
+            ],
+            invalid: [
+                {
+                    code: 'export function A() { return <button>Save</button>; }',
+                    filename: 'src/features/A.tsx',
+                    errors: [{ messageId: 'forbiddenRawElement', data: { element: 'button', replacement: 'Button' } }],
+                },
+                {
+                    code: 'export function A() { return <input />; }',
+                    filename: 'src/features/A.tsx',
+                    errors: [{ messageId: 'forbiddenRawElement', data: { element: 'input', replacement: 'Input' } }],
+                },
+                {
+                    code: 'export function A() { return <a href="/x">Go</a>; }',
+                    filename: 'src/features/A.tsx',
+                    options: [{ elements: { a: 'Link' } }],
+                    errors: [{ messageId: 'forbiddenRawElement', data: { element: 'a', replacement: 'Link' } }],
+                },
+            ],
+        });
+    });
+});
```

### 3. `[NEW]` `test/core/linter/rules/icon-button-a11y.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Tạo bộ test `RuleTester` kiểm chứng rule `reactjs/icon-button-a11y`.
- **Target Symbols / AST Seams**: `describe('reactjs/icon-button-a11y')`.
- **Invariants**: Bao phủ cả `<button>` thuần và component `<Button icon={...} />`, bỏ qua spread prop.
- **Depends On**: None.

> **Action**: Thêm unit test cho `iconButtonA11yRule` bằng `RuleTester`.

**Test Matrix**
- [x] Happy Path: Báo lỗi `<button><CloseIcon /></button>` và `<Button icon={<SearchIcon />} />` khi thiếu label.
- [x] Boundary / Edge Cases: Bỏ qua khi có `aria-label`, `aria-labelledby`, `title`, text children, `{label}`, hoặc `{...props}`.
- [x] Failure / Error Handling: `aria-label=""` rỗng vẫn bị báo lỗi.

```diff
--- /dev/null
+++ b/test/core/linter/rules/icon-button-a11y.test.ts
@@ -0,0 +1,49 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, it } from 'vitest';
+
+import { iconButtonA11yRule } from '../../../../assets/devenv/linter/rules/reactjs/icon-button-a11y.js';
+
+const tsxRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+        parserOptions: { ecmaFeatures: { jsx: true } },
+    },
+});
+
+describe('reactjs/icon-button-a11y', () => {
+    it('requires accessible labels on icon-only buttons and Button components', () => {
+        tsxRuleTester.run('icon-button-a11y', iconButtonA11yRule, {
+            valid: [
+                { code: '<button aria-label="Close"><CloseIcon /></button>;' },
+                { code: '<button title="Close"><CloseIcon /></button>;' },
+                { code: '<button><CloseIcon /> Close</button>;' },
+                { code: '<button>{label}</button>;' },
+                { code: '<button {...props}><CloseIcon /></button>;' },
+                { code: '<Button icon={<SearchIcon />} aria-label="Search" />;' },
+                { code: '<Button icon={<SearchIcon />}>Search</Button>;' },
+                { code: '<Button icon={<SearchIcon />} {...props} />;' },
+            ],
+            invalid: [
+                {
+                    code: '<button><CloseIcon /></button>;',
+                    errors: [{ messageId: 'missingIconButtonLabel' }],
+                },
+                {
+                    code: '<button aria-label=""><CloseIcon /></button>;',
+                    errors: [{ messageId: 'missingIconButtonLabel' }],
+                },
+                {
+                    code: '<Button icon={<SearchIcon />} />;',
+                    errors: [{ messageId: 'missingIconButtonLabel' }],
+                },
+                {
+                    code: '<IconBtn><TrashOutlined /></IconBtn>;',
+                    options: [{ buttonComponents: ['IconBtn'] }],
+                    errors: [{ messageId: 'missingIconButtonLabel' }],
+                },
+            ],
+        });
+    });
+});
```

### 4. `[MODIFY]` `test/core/linter/consolidated-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Assertion đếm cứng `40` rules trong manifest và `customRulesPlugin`.
- **Target Symbols / AST Seams**: `it('keeps 40 standalone rules...')`.
- **Invariants**: Đồng bộ chính xác mốc `43` rules sau khi thêm 3 rule mới.
- **Depends On**: None.

> **Action**: Cập nhật assertion số lượng rules từ `40` lên `43`.

**Test Matrix**
- [x] Happy Path: `manifest.rules` và `customRulesPlugin.rules` đều có 43 entry hợp lệ.
- [x] Boundary / Edge Cases: Không hồi quy danh sách `removedIds` và `optIn`.
- [x] Failure / Error Handling: Mọi rule đều tồn tại file và doc trong `rules/README.md`.

```diff
--- a/test/core/linter/consolidated-rules.test.ts
+++ b/test/core/linter/consolidated-rules.test.ts
@@ -26,7 +26,7 @@ const tsRuleTester = new RuleTester({
 });
 
 describe('Consolidated ESLint Rules & Manifest', () => {
-    it('keeps 40 standalone rules across 11 groups with error defaultSeverity and README docs', () => {
+    it('keeps 43 standalone rules across 11 groups with error defaultSeverity and README docs', () => {
         expect(manifest.groups).toEqual([
             'architecture',
             'typescript',
@@ -40,8 +40,8 @@ describe('Consolidated ESLint Rules & Manifest', () => {
             'design-system',
             'i18n',
         ]);
-        expect(manifest.rules).toHaveLength(40);
-        expect(Object.keys(customRulesPlugin.rules)).toHaveLength(40);
+        expect(manifest.rules).toHaveLength(43);
+        expect(Object.keys(customRulesPlugin.rules)).toHaveLength(43);
 
         const ids = new Set(manifest.rules.map((r) => r.id));
         const removedIds = [
```

### 5. `[NEW]` `assets/devenv/linter/rules/nextjs/no-unnecessary-use-client.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Rule mới phát hiện directive `'use client'` thừa với heuristic chặt.
- **Target Symbols / AST Seams**: `noUnnecessaryUseClientRule`.
- **Invariants**: Bỏ qua `page.tsx`; không báo sai khi có hook, `on*`, `ref`, context/forwardRef/createPortal, browser API, hoặc `allowedImports`.
- **Depends On**: `test/core/linter/rules/no-unnecessary-use-client.test.ts`.

> **Action**: Tạo file custom rule ESM `nextjs/no-unnecessary-use-client.js`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/nextjs/no-unnecessary-use-client.js
@@ -0,0 +1,86 @@
+const BROWSER_GLOBALS = new Set([
+    'window',
+    'document',
+    'navigator',
+    'localStorage',
+    'sessionStorage',
+    'IntersectionObserver',
+    'ResizeObserver',
+    'MutationObserver',
+    'matchMedia',
+]);
+
+const CLIENT_REACT_APIS = new Set(['createContext', 'forwardRef', 'createPortal']);
+const HOOK_NAME = /^use[A-Z]/;
+const EVENT_ATTR = /^on[A-Z]/;
+
+const isClientDirective = (node) =>
+    node?.type === 'ExpressionStatement' &&
+    (node.directive === 'use client' || (node.expression?.type === 'Literal' && node.expression.value === 'use client'));
+
+const isObjectKey = (node) => {
+    const parent = node.parent;
+    if (!parent) return false;
+    if (parent.type === 'Property' && parent.key === node && !parent.computed) return true;
+    if (parent.type === 'MemberExpression' && parent.property === node && !parent.computed) return true;
+    if (parent.type === 'ImportSpecifier' || parent.type === 'ImportDefaultSpecifier') return true;
+    if (parent.type === 'VariableDeclarator' && parent.id === node) return true;
+    return false;
+};
+
+export const noUnnecessaryUseClientRule = {
+    meta: {
+        type: 'suggestion',
+        docs: { description: 'Disallow unnecessary "use client" directive when file has no client signals' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    allowedImports: { type: 'array', items: { type: 'string' } },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            unnecessaryUseClient: 'Directive "use client" is unnecessary; remove it to keep this module server-compatible.',
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (/\/page\.tsx$/.test(filename)) return {};
+
+        const allowedImports = context.options?.[0]?.allowedImports ?? [];
+        let directiveNode = null;
+        let needsClient = false;
+
+        return {
+            Program(node) {
+                const first = node.body[0];
+                if (isClientDirective(first)) directiveNode = first;
+            },
+            ImportDeclaration(node) {
+                if (!directiveNode || needsClient) return;
+                const source = node.source?.value;
+                if (typeof source === 'string' && allowedImports.some((pkg) => source === pkg || source.startsWith(`${pkg}/`))) {
+                    needsClient = true;
+                }
+            },
+            CallExpression(node) {
+                if (!directiveNode || needsClient) return;
+                const callee = node.callee;
+                const name = callee?.type === 'Identifier' ? callee.name : callee?.property?.type === 'Identifier' ? callee.property.name : '';
+                if (HOOK_NAME.test(name) || CLIENT_REACT_APIS.has(name)) needsClient = true;
+            },
+            JSXAttribute(node) {
+                if (!directiveNode || needsClient) return;
+                const name = node.name?.name;
+                if (name === 'ref' || (typeof name === 'string' && EVENT_ATTR.test(name))) needsClient = true;
+            },
+            Identifier(node) {
+                if (!directiveNode || needsClient) return;
+                if (BROWSER_GLOBALS.has(node.name) && !isObjectKey(node)) needsClient = true;
+            },
+            'Program:exit'() {
+                if (directiveNode && !needsClient) {
+                    context.report({ node: directiveNode, messageId: 'unnecessaryUseClient' });
+                }
+            },
+        };
+    },
+};
+
+export default noUnnecessaryUseClientRule;
```

### 6. `[NEW]` `assets/devenv/linter/rules/design-system/no-raw-html-elements.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Rule mới chặn thẻ HTML thuần ngoài thư mục design system wrapper.
- **Target Symbols / AST Seams**: `noRawHtmlElementsRule`.
- **Invariants**: Loại trừ mặc định `/components/ui/`, `/_tests/`, `.(test|spec).(tsx|jsx)`.
- **Depends On**: `test/core/linter/rules/no-raw-html-elements.test.ts`.

> **Action**: Tạo file custom rule ESM `design-system/no-raw-html-elements.js`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/design-system/no-raw-html-elements.js
@@ -0,0 +1,52 @@
+const DEFAULT_ELEMENTS = {
+    button: 'Button',
+    input: 'Input',
+    select: 'Select',
+    textarea: 'Textarea',
+    table: 'Table',
+};
+
+const DEFAULT_IGNORE_PATHS = ['/components/ui/', '/src/components/ui/'];
+
+export const noRawHtmlElementsRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow raw HTML form and table elements when design system wrappers exist' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    elements: { type: 'object', additionalProperties: { type: 'string' } },
+                    ignorePaths: { type: 'array', items: { type: 'string' } },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            forbiddenRawElement: "Không dùng thẻ HTML thuần '<{{element}}>'. Hãy dùng wrapper '{{replacement}}'.",
+        },
+    },
+    create(context) {
+        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+        if (/(\.spec|\.test)\.(tsx|jsx)$/.test(filename) || filename.includes('/_tests/')) return {};
+
+        const options = context.options?.[0] ?? {};
+        const ignorePaths = options.ignorePaths ?? DEFAULT_IGNORE_PATHS;
+        if (ignorePaths.some((segment) => filename.includes(segment))) return {};
+
+        const elements = options.elements ?? DEFAULT_ELEMENTS;
+
+        return {
+            JSXOpeningElement(node) {
+                if (node.name?.type !== 'JSXIdentifier') return;
+                const element = node.name.name;
+                if (!Object.hasOwn(elements, element)) return;
+
+                context.report({
+                    node,
+                    messageId: 'forbiddenRawElement',
+                    data: { element, replacement: elements[element] },
+                });
+            },
+        };
+    },
+};
+
+export default noRawHtmlElementsRule;
```

### 7. `[NEW]` `assets/devenv/linter/rules/reactjs/icon-button-a11y.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Rule mới bắt buộc nhãn truy cập cho nút chỉ có icon.
- **Target Symbols / AST Seams**: `iconButtonA11yRule`.
- **Invariants**: Bỏ qua nút có text, `aria-label`, `aria-labelledby`, `title`, hoặc spread props.
- **Depends On**: `test/core/linter/rules/icon-button-a11y.test.ts`.

> **Action**: Tạo file custom rule ESM `reactjs/icon-button-a11y.js`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/reactjs/icon-button-a11y.js
@@ -0,0 +1,68 @@
+const DEFAULT_BUTTON_COMPONENTS = ['Button'];
+const ACCESSIBLE_ATTRS = new Set(['aria-label', 'aria-labelledby', 'title']);
+const ICON_NAME_PATTERN = /(Icon|Outlined|Filled|TwoTone)$|^svg$/;
+
+const hasNonEmptyAttrValue = (attr) => {
+    if (!attr.value) return false;
+    if (attr.value.type === 'Literal') return typeof attr.value.value === 'string' && attr.value.value.trim().length > 0;
+    if (attr.value.type === 'JSXExpressionContainer') {
+        const expr = attr.value.expression;
+        if (expr.type === 'Literal') return typeof expr.value === 'string' && expr.value.trim().length > 0;
+        return expr.type !== 'JSXEmptyExpression' && expr.type !== 'Identifier' ? true : expr.name !== 'undefined';
+    }
+    return false;
+};
+
+const hasAccessibleAttr = (attrs) =>
+    attrs.some((attr) => attr.type === 'JSXSpreadAttribute' || (ACCESSIBLE_ATTRS.has(attr.name?.name) && hasNonEmptyAttrValue(attr)));
+
+const hasIconProp = (attrs) => attrs.some((attr) => attr.type === 'JSXAttribute' && attr.name?.name === 'icon');
+
+const hasVisibleText = (children) =>
+    children.some((child) => {
+        if (child.type === 'JSXText') return child.value.trim().length > 0;
+        if (child.type === 'JSXExpressionContainer') return child.expression.type !== 'JSXEmptyExpression';
+        return false;
+    });
+
+const hasOnlyIconChild = (children) => {
+    const elements = children.filter((child) => child.type === 'JSXElement');
+    if (elements.length === 0) return false;
+    return elements.every((el) => {
+        const name = el.openingElement.name?.type === 'JSXIdentifier' ? el.openingElement.name.name : '';
+        return ICON_NAME_PATTERN.test(name);
+    });
+};
+
+export const iconButtonA11yRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Require aria-label, aria-labelledby, or title on icon-only buttons' },
+        schema: [
+            {
+                type: 'object',
+                properties: {
+                    buttonComponents: { type: 'array', items: { type: 'string' } },
+                },
+                additionalProperties: false,
+            },
+        ],
+        messages: {
+            missingIconButtonLabel: 'Icon-only button must include an accessible label (aria-label, aria-labelledby, or title).',
+        },
+    },
+    create(context) {
+        const buttonComponents = new Set(context.options?.[0]?.buttonComponents ?? DEFAULT_BUTTON_COMPONENTS);
+
+        return {
+            JSXElement(node) {
+                const name = node.openingElement.name?.type === 'JSXIdentifier' ? node.openingElement.name.name : '';
+                const isNativeButton = name === 'button';
+                const isCustomButton = buttonComponents.has(name);
+                if (!isNativeButton && !isCustomButton) return;
+
+                const attrs = node.openingElement.attributes;
+                if (hasAccessibleAttr(attrs) || hasVisibleText(node.children)) return;
+
+                const isIconOnly = isNativeButton ? hasOnlyIconChild(node.children) : hasIconProp(attrs) || hasOnlyIconChild(node.children);
+                if (isIconOnly) {
+                    context.report({ node: node.openingElement, messageId: 'missingIconButtonLabel' });
+                }
+            },
+        };
+    },
+};
+
+export default iconButtonA11yRule;
```

### 8. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: SSOT manifest khai báo danh sách rules.
- **Target Symbols / AST Seams**: `rules[]`.
- **Invariants**: Giữ `defaultSeverity: "error"` và tăng từ 40 lên 43 rules.
- **Depends On**: `assets/devenv/linter/rules/nextjs/no-unnecessary-use-client.js`, `assets/devenv/linter/rules/design-system/no-raw-html-elements.js`, `assets/devenv/linter/rules/reactjs/icon-button-a11y.js`.

> **Action**: Đăng ký 3 rule mới vào `manifest.json`.

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -26,15 +26,17 @@
     { "id": "reactjs/declaration-order", "ruleName": "declaration-order", "group": "reactjs", "file": "reactjs/declaration-order.js", "exportName": "declarationOrderRule", "version": "1.1.0", "files": ["src/app/**/hooks/use*.ts", "src/**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce declaration order and blank lines in React components and page hooks" },
+    { "id": "reactjs/icon-button-a11y", "ruleName": "icon-button-a11y", "group": "reactjs", "file": "reactjs/icon-button-a11y.js", "exportName": "iconButtonA11yRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require aria-label, aria-labelledby, or title on icon-only buttons" },
     { "id": "reactjs/jsx-spacing", "ruleName": "jsx-spacing", "group": "reactjs", "file": "reactjs/jsx-spacing.js", "exportName": "jsxSpacingRule", "version": "1.1.0", "files": ["src/**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Require blank line between adjacent multiline JSX blocks with autofix" },
     { "id": "reactjs/no-manual-memo", "ruleName": "no-manual-memo", "group": "reactjs", "file": "reactjs/no-manual-memo.js", "exportName": "noManualMemoRule", "version": "1.2.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "optIn": true, "description": "Opt-in: disallow manual useMemo/useCallback in React Compiler projects" },
     { "id": "reactjs/no-raw-fetch-in-ui", "ruleName": "no-raw-fetch-in-ui", "group": "reactjs", "file": "reactjs/no-raw-fetch-in-ui.js", "exportName": "noRawFetchInUiRule", "version": "1.1.0", "files": ["**/*.tsx"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw fetch/axios inside UI .tsx components" },
     { "id": "reactjs/type-conventions", "ruleName": "type-conventions", "group": "reactjs", "file": "reactjs/type-conventions.js", "exportName": "typeConventionsRule", "version": "2.1.0", "files": ["**/*.tsx", "**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce I<Name>Props alias, destructured props, and no domain types in .tsx" },
     { "id": "nextjs/page-file-isolation", "ruleName": "page-file-isolation", "group": "nextjs", "file": "nextjs/page-file-isolation.js", "exportName": "pageFileIsolationRule", "version": "1.0.0", "files": ["**/page.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Restrict extra named exports in Next.js page files" },
     { "id": "nextjs/no-default-export-in-components", "ruleName": "no-default-export-in-components", "group": "nextjs", "file": "nextjs/no-default-export-in-components.js", "exportName": "noDefaultExportInComponentsRule", "version": "1.0.0", "files": ["src/components/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow default exports inside src/components; use named exports instead" },
     { "id": "nextjs/no-server-import-in-client", "ruleName": "no-server-import-in-client", "group": "nextjs", "file": "nextjs/no-server-import-in-client.js", "exportName": "noServerImportInClientRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow server-only imports in use client files" },
+    { "id": "nextjs/no-unnecessary-use-client", "ruleName": "no-unnecessary-use-client", "group": "nextjs", "file": "nextjs/no-unnecessary-use-client.js", "exportName": "noUnnecessaryUseClientRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow unnecessary use client directive when file has no client signals" },
     { "id": "nextjs/app-colocation", "ruleName": "app-colocation", "group": "nextjs", "file": "nextjs/app-colocation.js", "exportName": "appColocationRule", "version": "1.0.0", "files": ["src/app/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce Next App Router colocation, subfolder barrel index.ts, and no deep imports" },
@@ -51,6 +53,7 @@
     { "id": "tests/tests-folder-layout", "ruleName": "tests-folder-layout", "group": "tests", "file": "tests/tests-folder-layout.js", "exportName": "testsFolderLayoutRule", "version": "1.0.0", "files": ["**/_tests/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Restrict _tests/ directories to configured logic folders" },
     { "id": "tests/user-story-structure", "ruleName": "user-story-structure", "group": "tests", "file": "tests/user-story-structure.js", "exportName": "userStoryStructureRule", "version": "1.0.0", "files": ["**/*.{test,spec}.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce User Story / Given-When-Then naming in describe blocks and required scenario groups" },
+    { "id": "design-system/no-raw-html-elements", "ruleName": "no-raw-html-elements", "group": "design-system", "file": "design-system/no-raw-html-elements.js", "exportName": "noRawHtmlElementsRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw HTML form and table elements when design system wrappers exist" },
     { "id": "design-system/no-raw-ui-primitives", "ruleName": "no-raw-ui-primitives", "group": "design-system", "file": "design-system/no-raw-ui-primitives.js", "exportName": "noRawUiPrimitivesRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow importing configured raw UI library primitives directly; use project wrappers instead" },
```

### 9. `[MODIFY]` `assets/devenv/linter/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Entrypoint plugin xuất `customRulesPlugin.rules`.
- **Target Symbols / AST Seams**: `customRulesPlugin.rules`.
- **Invariants**: Tên key phải khớp `ruleName` trong `manifest.json`.
- **Depends On**: `assets/devenv/linter/rules/nextjs/no-unnecessary-use-client.js`, `assets/devenv/linter/rules/design-system/no-raw-html-elements.js`, `assets/devenv/linter/rules/reactjs/icon-button-a11y.js`.

> **Action**: Import và xuất 3 rule mới trong `customRulesPlugin.rules`.

```diff
--- a/assets/devenv/linter/index.js
+++ b/assets/devenv/linter/index.js
@@ -23,11 +23,13 @@ import { appColocationRule } from './rules/nextjs/app-colocation.js';
 import { appPartsRule } from './rules/nextjs/app-parts.js';
 import { barrelImportsRule } from './rules/nextjs/barrel-imports.js';
 import { declarationOrderRule } from './rules/reactjs/declaration-order.js';
+import { iconButtonA11yRule } from './rules/reactjs/icon-button-a11y.js';
 import { jsxSpacingRule } from './rules/reactjs/jsx-spacing.js';
 import { noManualMemoRule } from './rules/reactjs/no-manual-memo.js';
 import { noRawFetchInUiRule } from './rules/reactjs/no-raw-fetch-in-ui.js';
 import { noDefaultExportInComponentsRule } from './rules/nextjs/no-default-export-in-components.js';
 import { noServerImportInClientRule } from './rules/nextjs/no-server-import-in-client.js';
+import { noUnnecessaryUseClientRule } from './rules/nextjs/no-unnecessary-use-client.js';
 import { noWrapperPageRule } from './rules/nextjs/no-wrapper-page.js';
 import { pageFileIsolationRule } from './rules/nextjs/page-file-isolation.js';
 import { typeConventionsRule } from './rules/reactjs/type-conventions.js';
@@ -35,6 +37,7 @@ import { typesPerEntityRule } from './rules/nextjs/types-per-entity.js';
 import { noTrivialAssertionsRule } from './rules/tests/no-trivial-assertions.js';
 import { testsFolderLayoutRule } from './rules/tests/tests-folder-layout.js';
 import { userStoryStructureRule } from './rules/tests/user-story-structure.js';
+import { noRawHtmlElementsRule } from './rules/design-system/no-raw-html-elements.js';
 import { noRawUiPrimitivesRule } from './rules/design-system/no-raw-ui-primitives.js';
 import { strictDesignTokensRule } from './rules/design-system/strict-design-tokens.js';
 import { strictI18nRule } from './rules/i18n/strict-i18n.js';
@@ -67,11 +70,13 @@ export const customRulesPlugin = {
         'app-parts': appPartsRule,
         'barrel-imports': barrelImportsRule,
         'declaration-order': declarationOrderRule,
+        'icon-button-a11y': iconButtonA11yRule,
         'jsx-spacing': jsxSpacingRule,
         'no-manual-memo': noManualMemoRule,
         'no-raw-fetch-in-ui': noRawFetchInUiRule,
         'no-default-export-in-components': noDefaultExportInComponentsRule,
         'no-server-import-in-client': noServerImportInClientRule,
+        'no-unnecessary-use-client': noUnnecessaryUseClientRule,
         'no-wrapper-page': noWrapperPageRule,
         'page-file-isolation': pageFileIsolationRule,
         'type-conventions': typeConventionsRule,
@@ -79,6 +84,7 @@ export const customRulesPlugin = {
         'no-trivial-assertions': noTrivialAssertionsRule,
         'tests-folder-layout': testsFolderLayoutRule,
         'user-story-structure': userStoryStructureRule,
+        'no-raw-html-elements': noRawHtmlElementsRule,
         'no-raw-ui-primitives': noRawUiPrimitivesRule,
         'strict-design-tokens': strictDesignTokensRule,
         'strict-i18n': strictI18nRule,
```

### 10. `[MODIFY]` `assets/devenv/linter/rules/README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Tài liệu tham chiếu 40 rules hiện tại chưa có 3 rule mới.
- **Target Symbols / AST Seams**: Overview, `reactjs/`, `nextjs/`, `design-system/`.
- **Invariants**: `consolidated-rules.test.ts` kiểm tra mọi `ruleName` có mặt trong README.
- **Depends On**: `assets/devenv/linter/manifest.json`, `assets/devenv/linter/index.js`.

> **Action**: Cập nhật tổng số `43` rules và thêm dòng mô tả cho 3 rule mới.

```diff
--- a/assets/devenv/linter/rules/README.md
+++ b/assets/devenv/linter/rules/README.md
@@ -1,6 +1,6 @@
 # Only-One Custom AST Rules Reference
 
-Bộ **40 custom standalone ESM rules** (mức `'error'`) phân theo **9 nhóm thư mục** trong `eslint-rules/rules/`.
+Bộ **43 custom standalone ESM rules** (mức `'error'`) phân theo **9 nhóm thư mục** trong `eslint-rules/rules/`.
 
 ## 1. `architecture/` (2 rules)
 | Tên rule | Mô tả làm gì |
@@ -143,9 +143,10 @@ this.logger.warn('Duplicate email');
 throw new DuplicateEmailError();
 ```
 
-## 4. `reactjs/` (5 rules)
+## 4. `reactjs/` (6 rules)
 | Tên rule | Mô tả làm gì |
 | :--- | :--- |
 | `only-one/declaration-order` | Xếp thứ tự khai báo trong React component/page hook kèm dòng trống chuẩn. |
+| `only-one/icon-button-a11y` | Bắt buộc `aria-label`, `aria-labelledby`, hoặc `title` trên nút chỉ có icon. |
 | `only-one/jsx-spacing` | Chừa 1 dòng trống giữa 2 khối JSX nhiều dòng liền kề. |
 | `only-one/no-manual-memo` | Cấm `useMemo`/`useCallback` thủ công (opt-in khi bật React Compiler). |
 | `only-one/no-raw-fetch-in-ui` | Cấm gọi `fetch`/`axios` trực tiếp trong UI `.tsx`. |
@@ -231,11 +232,12 @@ export function UserPanel({ userId }: IUserPanelProps) { return <div>{userId}</d
 ```
 
-## 5. `nextjs/` (8 rules)
+## 5. `nextjs/` (9 rules)
 | Tên rule | Mô tả làm gì |
 | :--- | :--- |
 | `only-one/page-file-isolation` | `page.tsx` chỉ `export default`, cấm named export thừa. |
 | `only-one/no-default-export-in-components` | Cấm `export default` trong `src/components/`; bắt buộc named export. |
 | `only-one/no-server-import-in-client` | Cấm `'use client'` import module server (`node:fs`, `next/headers`). |
+| `only-one/no-unnecessary-use-client` | Cấm `'use client'` thừa khi file không có tín hiệu client (bỏ qua `page.tsx`). |
 | `only-one/app-colocation` | Route `src/app/` chỉ chứa file Next; subfolder có `index.ts`; cấm deep import. |
 | `only-one/app-parts` | Cấm thư mục `columns/`; `index.ts` chỉ re-export; `constants/` cấm hàm. |
 | `only-one/barrel-imports` | Import shared qua alias barrel (`@components`, `@hooks`...); `@utils/server` chỉ ở server. |
@@ -525,9 +527,10 @@ describe('US-01: User authentication', () => {
 });
 ```
 
-## 8. `design-system/` (2 rules)
+## 8. `design-system/` (3 rules)
 | Tên rule | Mô tả làm gì |
 | :--- | :--- |
+| `only-one/no-raw-html-elements` | Chặn thẻ HTML thuần (`button`, `input`, `select`, `textarea`, `table`) khi có wrapper design system. |
 | `only-one/no-raw-ui-primitives` | Chặn import trực tiếp component thô đã cấu hình (vd `Form`, `Table` từ `antd`) để dùng wrapper dự án. |
 | `only-one/strict-design-tokens` | Cấm mã màu hex cứng; dùng CSS var hoặc design token. |
```
