---
status: done
slug: linter-stack-presets-and-import-only-eslint-config
created_at: 2026-12-17T17:35:00.000Z
started_at: ~
completed_at: 2026-12-17
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Linter Stack Presets & Import-Only ESLint Config

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/linter-stack-presets-and-import-only-eslint-config` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/
├── agents/
│   └── skills/
│       ├── index.ts                                                [MODIFY] (bump only-one-eslint-setup 0.0.2 -> 0.0.3)
│       └── only-one-eslint-setup/
│           └── SKILL.md                                            [MODIFY] (đồng bộ presets/ + rules/ + missingPresetPlugins + import-only config)
└── devenv/
    └── linter/
        ├── README.md                                               [MODIFY] (cập nhật statement-spacing, interface-member-ordering, presets/)
        ├── eslint.config.mjs                                       [MODIFY] (mẫu import-only 3 lớp chuẩn)
        ├── index.js                                                [MODIFY] (export statementSpacingRule, presets, presetMeta)
        ├── manifest.json                                           [MODIFY] (thay no-blank-line-after-declaration -> statement-spacing, thêm presets[])
        ├── presets/
        │   ├── global.js                                           [NEW]    (preset built-in & TS dùng chung — 100% error)
        │   ├── index.js                                            [MODIFY] (barrel export presets & presetMeta theo stack)
        │   ├── nestjs.js                                           [NEW]    (preset Backend NestJS — 100% error)
        │   └── nextjs.js                                           [NEW]    (preset Frontend Next.js — 100% error)
        └── rules/
            └── global/
                ├── interface-member-ordering.js                    [MODIFY] (mở rộng hỗ trợ TSTypeLiteral)
                ├── no-blank-line-after-declaration.js              [DELETE] (xóa sau khi gộp vào statement-spacing)
                ├── object-key-order.js                             [MODIFY] (bỏ qua return {} top-level trong page hooks use*.ts)
                └── statement-spacing.js                            [NEW]    (SSOT gộp padding-line + no-blank-line-after-declaration)
eslint-rules/
└── custom/
    └── index.mjs                                                   [NEW]    (cấu hình & boundary riêng của only-one-cli)
eslint.config.mjs                                                   [MODIFY] (rút gọn chỉ làm nhiệm vụ import)
src/
└── core/
    └── linter/
        └── sync.ts                                                 [MODIFY] (đồng bộ eslint-rules/{presets, rules, custom} & kiểm tra plugin thiếu)
test/
└── core/
    └── linter/
        ├── architectural-boundaries.test.ts                        [MODIFY] (import trực tiếp từ assets/devenv/linter/rules/global/)
        ├── async-safety.test.ts                                    [MODIFY] (import trực tiếp từ assets/devenv/linter/rules/global/)
        ├── consolidated-rules.test.ts                              [MODIFY] (kiểm tra statement-spacing & presets mới 100% error)
        ├── interface-member-ordering.test.ts                       [MODIFY] (import trực tiếp từ assets/devenv/linter/rules/global/)
        ├── presets-and-ssot.test.ts                                [NEW]    (test hợp đồng zero off/warn & 4 rule SSOT)
        ├── rules/
        │   └── global-new-rules.test.ts                            [MODIFY] (thay test no-blank-line-after-declaration -> statement-spacing)
        └── sync.test.ts                                            [MODIFY] (kiểm tra layout 3 thư mục presets/rules/custom & missingPresetPlugins)
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Standalone ESM Rule | `assets/devenv/linter/rules/global/object-key-order.js:40` | Zero internal imports; named export `export const <camel>Rule` + `export default`. |
| Linter RuleTester | `test/core/linter/rules/global-new-rules.test.ts:15` | Dùng `RuleTester` với `@typescript-eslint/parser`, `ecmaVersion: 2022`, `sourceType: 'module'`. |
| Linter Sync Engine | `src/core/linter/sync.ts:228` | Tách `inspectLinterSync` (read-only) và `applyLinterSync` (write + lockfile batch). |
| Asset Semver Gate | `assets/agents/skills/index.ts:415` | Bump semver base-10 mỗi khi sửa skill (`CORE-004`). |

---

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Kho Presets theo Stack & Gộp Rule SSOT (Zero `off`/`warn`) `[NEW]`
- **User Story**: Là kỹ sư duy trì nhiều dự án (CLI, NestJS, Next.js), tôi muốn toàn bộ rule built-in và ecosystem được phân loại theo tệp stack trong `presets/` ở mức `error` và gộp sạch các rule xung đột để không còn vòng lặp autofix.
- **Before**: `presets/index.js` chỉ map `custom/*` cũ; `padding-line-between-statements`, `no-blank-line-after-declaration`, và `declaration-order` đánh nhau khi autofix; BE/FE chứa nhiều dòng `off`/`warn` thừa.
- **After**: `presets/` có 3 tệp stack (`global.js`, `nestjs.js`, `nextjs.js`) + `index.js` đạt 100% `error`; `statement-spacing`, `interface-member-ordering`, `object-key-order` hoạt động không xung đột; xóa bỏ `no-blank-line-after-declaration.js`.
- **Key Scenarios**:
  - *Scenario 1 (Zero `off`/`warn` Gate)*: Mọi rule trong `presets/{global,nestjs,nextjs}.js` và `manifest.json` đều ở mức `'error'`.
    - *Serving Files*: `[TEST]` `test/core/linter/presets-and-ssot.test.ts`, `[NEW]` `assets/devenv/linter/presets/global.js`, `[NEW]` `assets/devenv/linter/presets/nestjs.js`, `[NEW]` `assets/devenv/linter/presets/nextjs.js`
  - *Scenario 2 (Unified Statement Spacing)*: `statement-spacing` thêm dòng trống trước `return`/`if` thường nhưng xóa dòng trống sau `const/let` dùng ngay và giữa `logger.*()` → `throw`, đồng thời nhường top-level `.tsx` & `use*.ts` cho `declaration-order`.
    - *Serving Files*: `[TEST]` `test/core/linter/presets-and-ssot.test.ts`, `[NEW]` `assets/devenv/linter/rules/global/statement-spacing.js`, `[DELETE]` `assets/devenv/linter/rules/global/no-blank-line-after-declaration.js`

```mermaid
flowchart LR
    A["presets/ cũ (custom/*) và 3 rule spacing đánh nhau"] -->|"Gom stack presets + gộp SSOT"| B["presets/{global,nestjs,nextjs}.js (100% error) + statement-spacing"]
```

### Story 2: Đồng bộ 3 Thư mục `eslint-rules/{presets, rules, custom}` & `eslint.config.mjs` Import-Only `[MODIFY]`
- **User Story**: Là người setup dự án mới hoặc chuẩn hóa dự án cũ, tôi muốn `only-one setup --linter` đồng bộ sạch `eslint-rules/presets/` và `eslint-rules/rules/`, giữ nguyên `eslint-rules/custom/`, cảnh báo plugin thiếu, và để `eslint.config.mjs` chỉ làm nhiệm vụ `import`.
- **Before**: `applyLinterSync` đổ rule trực tiếp xuống `eslint-rules/<group>/`, chưa đồng bộ `presets/`, chưa kiểm tra plugin ngoài còn thiếu; `only-one-cli/eslint.config.mjs` dài 114 dòng viết tay.
- **After**: `applyLinterSync` đồng bộ vào `eslint-rules/presets/` và `eslint-rules/rules/<group>/`, bảo vệ bất biến `eslint-rules/custom/`, trả `missingPresetPlugins` trong proposal; `only-one-cli/eslint.config.mjs` rút gọn chỉ còn import.
- **Key Scenarios**:
  - *Scenario 1 (3-Folder Sync & Plugin Audit)*: `inspectLinterSync` phát hiện plugin ngoài còn thiếu theo stack; `applyLinterSync` copy đúng `presets/` và `rules/<group>/`, tự cấu hình `async-safety` `{ noDirectReturnAwait: false }` cho `nestjs`.
    - *Serving Files*: `[TEST]` `test/core/linter/sync.test.ts`, `[MODIFY]` `src/core/linter/sync.ts`, `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`
  - *Scenario 2 (Import-Only Root Config)*: `only-one-cli/eslint.config.mjs` chỉ import từ `./eslint-rules/custom/index.mjs` và pass `npm run lint`.
    - *Serving Files*: `[NEW]` `eslint-rules/custom/index.mjs`, `[MODIFY]` `eslint.config.mjs`

```mermaid
flowchart LR
    A["only-one setup --linter"] -->|"Sync theo stack"| B["eslint-rules/{presets, rules, custom}"]
    B -->|"Import-only"| C["eslint.config.mjs (gọn, không viết rule tay)"]
```

---

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1`, `AC-6` | Story 1 (Happy) | `it('enforces 100% error severity with zero off or warn across all presets and manifest')` | Duyệt toàn bộ rule trong `presets.{global,nestjs,nextjs}` và `manifest.rules` | Không có giá trị `'off'` hoặc `'warn'`; mọi rule ở mức `'error'` | Unit | `[x]` |
| `TC-02` | `AC-6` | Story 1 (Happy) | `it('validates unified global/statement-spacing without oscillation')` | Code thiếu dòng trống trước `return`/`if`, code dư dòng trống giữa `const x` → `if(x)`/`return x` và `logger.warn` → `throw` | Autofix thêm/xóa đúng chỗ trong 1 lượt | Unit | `[x]` |
| `TC-03` | `AC-6` | Story 1 (Boundary) | `it('defers top-level spacing in React components and page hooks to declaration-order')` | Component `.tsx` và hook `src/app/users/hooks/useUsers.ts` có dòng trống trước `return` | `statement-spacing` không báo lỗi (0 errors) | Unit | `[x]` |
| `TC-04` | `AC-6` | Story 1 (Happy) | `it('orders both TSInterfaceDeclaration and TSTypeLiteral in interface-member-ordering')` | `type ICard = { onClick: () => void; note?: string; id: string; }` | Báo `invalidMemberOrder` và autofix đúng thứ tự data → handler, ngắn → dài | Unit | `[x]` |
| `TC-05` | `AC-6` | Story 1 (Boundary) | `it('skips top-level return object in page hooks in object-key-order')` | `return { aLongKey: 1, b, fn: () => {} }` trong `src/app/users/hooks/useUsers.ts` | `object-key-order` không báo lỗi (nhường `declaration-order`) | Unit | `[x]` |
| `TC-06` | `AC-2`, `AC-5` | Story 2 (Happy) | `it('syncs presets/ and rules/<group>/ while keeping custom/ immutable and reporting missingPresetPlugins')` | Project NestJS thiếu `eslint-plugin-import` | Copy `eslint-rules/presets/{global,nestjs,index}.js`, `eslint-rules/rules/{global,nestjs}/*`, tạo `custom/index.mjs`, báo `missingPresetPlugins` chứa `eslint-plugin-import`, `only-one.config.mjs` cấu hình `noDirectReturnAwait: false` | Integration | `[x]` |
| `TC-07` | `AC-7` | Story 2 (Happy) | `it('runs eslint on only-one-cli with import-only eslint.config.mjs')` | Chạy `npm run lint` trên repo `only-one-cli` | Exit code `0`, 0 errors | CLI | `[x]` |

> **Evidence**: [evidence.md](file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612180000-linter-stack-presets-and-import-only-eslint-config/evidence.md)

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Kiểm tra lint & build toàn repo `only-one-cli` với `eslint.config.mjs` import-only
- **Lệnh chạy thử**: `npm run lint && npm run build`
- **Kết quả kỳ vọng**: Exit code `0`; không có lỗi ESLint, Prettier, hay TypeScript compile.

#### Trial 2: [CLI] Kiểm tra `--dry-run --json` của `only-one setup --linter`
- **Lệnh chạy thử**: `npx tsx src/index.ts setup --linter --dry-run --json`
- **Kết quả kỳ vọng**: Exit code `0`; JSON chứa `presetItems`, `missingPresetPlugins`, và danh sách `items` trỏ tới `global/statement-spacing` (không còn `global/no-blank-line-after-declaration`).

#### Trial 3: [CLI] Kiểm tra linter skill contract cho `only-one-eslint-setup`
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-evolve/scripts/lint-skill.ts assets/agents/skills/only-one-eslint-setup/SKILL.md`
- **Kết quả kỳ vọng**: Exit code `0`; không vi phạm schema skill.

### Automated Test Execution Commands
- `npx vitest run test/core/linter/presets-and-ssot.test.ts test/core/linter/consolidated-rules.test.ts test/core/linter/rules/global-new-rules.test.ts test/core/linter/sync.test.ts test/commands/setup/linter.test.ts test/core/assets/version-gate.test.ts`
- `npm run lint && npm run build`

---

## Section 4. File Changes

```mermaid
flowchart TD
    subgraph Wave1 ["Wave 1 (Track QA)"]
        T1["1. presets-and-ssot.test.ts"]
        T2["2. consolidated-rules.test.ts"]
        T3["3. global-new-rules.test.ts"]
        T4["4. sync.test.ts"]
        T5["5-7. legacy linter unit tests"]
    end

    subgraph Wave2 ["Wave 2 (Track Dev - Linter Assets)"]
        T8["8-11. presets/{global,nestjs,nextjs,index}.js"]
        T12["12-15. statement-spacing + 3 SSOT rules"]
        T16["16-19. manifest.json, index.js, eslint.config.mjs, README.md"]
    end

    subgraph Wave3 ["Wave 3 (Track Dev - CLI & Repo Config)"]
        T20["20. src/core/linter/sync.ts"]
        T21["21-22. only-one-eslint-setup + skills/index.ts"]
        T23["23-24. eslint-rules/custom/index.mjs + eslint.config.mjs"]
    end

    Wave1 --> Wave2 --> Wave3
```

### 1. `[NEW]` `test/core/linter/presets-and-ssot.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Tạo bộ test hợp đồng xác minh 0 rule `off`/`warn` trong `presets/` và kiểm thử 3 rule SSOT mới/nâng cấp.
- **Target Symbols / AST Seams**: `describe('Linter Stack Presets & SSOT Rules')`.
- **Invariants**: Mọi rule trong `presets` và `manifest.rules` phải ở mức `'error'`; không dùng assertion tầm thường.
- **Depends On**: None.

> **Action**: Thêm bài test hợp đồng zero `off`/`warn` và RuleTester cho `statement-spacing`, `interface-member-ordering` (`TSTypeLiteral`), `object-key-order` (page hooks).

**Test Matrix**
- [ ] Happy Path: `presets.{global,nestjs,nextjs}` đạt 100% `'error'`; `statement-spacing` thêm/xóa dòng trống đúng ngữ cảnh; `interface-member-ordering` sắp xếp cả `TSTypeLiteral`.
- [ ] Boundary / Edge Cases: `statement-spacing` bỏ qua top-level của React Component `.tsx` và Page Hook `use*.ts`; `object-key-order` bỏ qua `return { ... }` của Page Hook.
- [ ] Failure / Error Handling: `statement-spacing` báo `missingBlankLine` và `blankLineAfterDeclaration` / `blankLineAfterLogBeforeThrow` với autofix chính xác.

```diff
--- /dev/null
+++ b/test/core/linter/presets-and-ssot.test.ts
@@ -0,0 +1,148 @@
+import tsParser from '@typescript-eslint/parser';
+import { RuleTester } from 'eslint';
+import { describe, expect, it } from 'vitest';
+
+import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
+import { presetMeta, presets } from '../../../assets/devenv/linter/presets/index.js';
+import { interfaceMemberOrderingRule } from '../../../assets/devenv/linter/rules/global/interface-member-ordering.js';
+import { objectKeyOrderRule } from '../../../assets/devenv/linter/rules/global/object-key-order.js';
+import { statementSpacingRule } from '../../../assets/devenv/linter/rules/global/statement-spacing.js';
+
+const tsRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+        parserOptions: { ecmaFeatures: { jsx: true } },
+    },
+});
+
+function extractSeverity(entry: unknown): string {
+    if (Array.isArray(entry)) return String(entry[0]);
+
+    return String(entry);
+}
+
+describe('Linter Stack Presets & SSOT Rules', () => {
+    it('enforces 100% error severity with zero off or warn across all presets and manifest', () => {
+        expect(Object.keys(presets).sort()).toEqual(['global', 'nestjs', 'nextjs']);
+        expect(Object.keys(presetMeta).sort()).toEqual(['global', 'nestjs', 'nextjs']);
+
+        for (const [stack, preset] of Object.entries(presets)) {
+            const rulesObj = (preset as { rules: Record<string, unknown> }).rules;
+            expect(Object.keys(rulesObj).length).toBeGreaterThan(0);
+
+            for (const [ruleName, config] of Object.entries(rulesObj)) {
+                const severity = extractSeverity(config);
+                expect(severity, `${stack}:${ruleName} must be error`).toBe('error');
+            }
+
+            const scoped = (preset as { scopedConfigs?: Array<{ rules: Record<string, unknown> }> }).scopedConfigs ?? [];
+
+            for (const block of scoped) {
+                for (const [ruleName, config] of Object.entries(block.rules)) {
+                    const severity = extractSeverity(config);
+                    expect(severity, `${stack}:scoped:${ruleName} must be error`).toBe('error');
+                }
+            }
+        }
+
+        for (const rule of manifest.rules) {
+            expect(rule.defaultSeverity).toBe('error');
+        }
+
+        expect(manifest.presets.map((p) => p.group)).toEqual(['global', 'nestjs', 'nextjs']);
+    });
+
+    it('validates unified global/statement-spacing without oscillation', () => {
+        tsRuleTester.run('statement-spacing', statementSpacingRule, {
+            valid: [
+                { code: 'function f() {\nconst a = 1;\nreturn a;\n}', filename: 'src/a.ts' },
+                { code: 'function f() {\nconst user = getUser();\nif (!user) return;\n\nreturn user;\n}', filename: 'src/a.ts' },
+                { code: 'function f() {\nthis.loggerService.warn("dup");\nthrow new Error("dup");\n}', filename: 'src/a.ts' },
+                { code: 'function f() {\ndoWork();\n\nreturn 1;\n}', filename: 'src/a.ts' },
+                { code: 'function f() {\nconst a = 1;\n\nreturn 2;\n}', filename: 'src/a.ts' },
+                {
+                    code: 'export function Page() {\nconst data = useData();\n\nreturn <div />;\n}',
+                    filename: 'src/app/users/page.tsx',
+                },
+                {
+                    code: 'export function useUsers() {\nconst data = getData();\n\nreturn { data };\n}',
+                    filename: 'src/app/users/hooks/useUsers.ts',
+                },
+            ],
+            invalid: [
+                {
+                    code: 'function f() {\nconst a = 1;\n\nreturn a;\n}',
+                    output: 'function f() {\nconst a = 1;\nreturn a;\n}',
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'blankLineAfterDeclaration' }],
+                },
+                {
+                    code: 'function f() {\nconst list = getList();\n\nlist.push(1);\n}',
+                    output: 'function f() {\nconst list = getList();\nlist.push(1);\n}',
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'blankLineAfterDeclaration' }],
+                },
+                {
+                    code: 'function f() {\nthis.loggerService.warn("dup");\n\nthrow new Error("dup");\n}',
+                    output: 'function f() {\nthis.loggerService.warn("dup");\nthrow new Error("dup");\n}',
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'blankLineAfterLogBeforeThrow' }],
+                },
+                {
+                    code: 'function f() {\ndoWork();\nreturn 1;\n}',
+                    output: 'function f() {\ndoWork();\n\nreturn 1;\n}',
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'missingBlankLine' }],
+                },
+                {
+                    code: 'function f(ok: boolean) {\ndoWork();\nif (ok) {\n    run();\n}\ndoNext();\n}',
+                    output: 'function f(ok: boolean) {\ndoWork();\n\nif (ok) {\n    run();\n}\n\ndoNext();\n}',
+                    filename: 'src/a.ts',
+                    errors: [{ messageId: 'missingBlankLine' }, { messageId: 'missingBlankLine' }],
+                },
+            ],
+        });
+    });
+
+    it('orders both TSInterfaceDeclaration and TSTypeLiteral in interface-member-ordering', () => {
+        tsRuleTester.run('interface-member-ordering', interfaceMemberOrderingRule, {
+            valid: [
+                {
+                    code: 'type ICardProps = { id: string; name: string | null; note?: string; onClick: () => void; };',
+                    options: [{ groupHandlers: true }],
+                },
+            ],
+            invalid: [
+                {
+                    code: 'type ICardProps = { onClick: () => void; note?: string; id: string; };',
+                    output: 'type ICardProps = { id: string; note?: string; onClick: () => void; };',
+                    options: [{ groupHandlers: true }],
+                    errors: [{ messageId: 'invalidMemberOrder' }],
+                },
+                {
+                    code: 'type IUser = { fullName: string | null; id: string; };',
+                    output: 'type IUser = { id: string; fullName: string | null; };',
+                    errors: [{ messageId: 'invalidMemberOrder' }],
+                },
+            ],
+        });
+    });
+
+    it('skips top-level return object in page hooks in object-key-order', () => {
+        tsRuleTester.run('object-key-order', objectKeyOrderRule, {
+            valid: [
+                {
+                    code: 'export function useUsers() {\n    return { veryLongKey: 1, id, fn: () => {} };\n}',
+                    filename: 'src/app/users/hooks/useUsers.ts',
+                },
+            ],
+            invalid: [
+                {
+                    code: 'const cfg = { fn: () => {}, age: 1, id };',
+                    output: 'const cfg = { id, age: 1, fn: () => {} };',
+                    filename: 'src/app/users/hooks/useUsers.ts',
+                    errors: [{ messageId: 'unorderedKeys' }],
+                },
+            ],
+        });
+    });
+});
```

### 2. `[MODIFY]` `test/core/linter/consolidated-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Cập nhật test hợp đồng cũ đang kiểm tra `presets` phẳng kiểu `custom/*` sang kiểm tra cấu trúc `presets` theo stack mới và xác nhận đã xóa `global/no-blank-line-after-declaration`.
- **Target Symbols / AST Seams**: `describe('Consolidated ESLint Rules & Manifest')`.
- **Invariants**: Giữ nguyên kiểm tra 38 rules, 6 groups, README coverage, và 100% `'error'` severity.
- **Depends On**: None.

> **Action**: Cập nhật assertion kiểm tra `removedIds` chứa `global/no-blank-line-after-declaration` và duyệt `presets` theo schema stack mới.

```diff
--- a/test/core/linter/consolidated-rules.test.ts
+++ b/test/core/linter/consolidated-rules.test.ts
@@ -35,6 +35,7 @@ describe('Consolidated ESLint Rules & Manifest', () => {
         const ids = new Set(manifest.rules.map((r) => r.id));
         const removedIds = [
             'global/no-direct-return-await',
+            'global/no-blank-line-after-declaration',
             'global/constants-structure',
             'global/require-barrel-index',
             'nextjs/props-must-be-type-alias',
@@ -63,9 +64,10 @@ describe('Consolidated ESLint Rules & Manifest', () => {
             expect(customRulesPlugin.rules[rule.ruleName as keyof typeof customRulesPlugin.rules]).toBeTruthy();
         }
 
-        for (const groupRules of Object.values(presets)) {
-            for (const level of Object.values(groupRules)) {
-                expect(level).toBe('error');
+        for (const stackPreset of Object.values(presets)) {
+            for (const config of Object.values(stackPreset.rules)) {
+                const level = Array.isArray(config) ? config[0] : config;
+                expect(level).toBe('error');
             }
         }
```

### 3. `[MODIFY]` `test/core/linter/rules/global-new-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Thay thế import và test `noBlankLineAfterDeclarationRule` đã bị xóa bằng `statementSpacingRule`.
- **Target Symbols / AST Seams**: `describe('Global New & Upgraded ESLint Rules')`.
- **Invariants**: Giữ nguyên toàn bộ test các rule global khác.
- **Depends On**: None.

> **Action**: Đổi import và test case sang `global/statement-spacing`.

```diff
--- a/test/core/linter/rules/global-new-rules.test.ts
+++ b/test/core/linter/rules/global-new-rules.test.ts
@@ -5,11 +5,11 @@ import { describe, it } from 'vitest';
 import { asyncSafetyRule } from '../../../../assets/devenv/linter/rules/global/async-safety.js';
 import { interfaceMemberOrderingRule } from '../../../../assets/devenv/linter/rules/global/interface-member-ordering.js';
 import { noAwaitInConditionRule } from '../../../../assets/devenv/linter/rules/global/no-await-in-condition.js';
-import { noBlankLineAfterDeclarationRule } from '../../../../assets/devenv/linter/rules/global/no-blank-line-after-declaration.js';
 import { noInlineObjectTypeRule } from '../../../../assets/devenv/linter/rules/global/no-inline-object-type.js';
 import { noPlainCommentsRule } from '../../../../assets/devenv/linter/rules/global/no-plain-comments.js';
 import { noTypeAliasRule } from '../../../../assets/devenv/linter/rules/global/no-type-alias.js';
 import { noTypeAssertionRule } from '../../../../assets/devenv/linter/rules/global/no-type-assertion.js';
 import { objectKeyOrderRule } from '../../../../assets/devenv/linter/rules/global/object-key-order.js';
+import { statementSpacingRule } from '../../../../assets/devenv/linter/rules/global/statement-spacing.js';
 
 const tsRuleTester = new RuleTester({
@@ -78,12 +78,12 @@ describe('Global New & Upgraded ESLint Rules', () => {
         });
     });
 
-    it('validates global/no-blank-line-after-declaration (if/return/method + logger before throw)', () => {
-        tsRuleTester.run('no-blank-line-after-declaration', noBlankLineAfterDeclarationRule, {
+    it('validates global/statement-spacing (if/return/method + logger before throw)', () => {
+        tsRuleTester.run('statement-spacing', statementSpacingRule, {
             valid: [
                 { code: 'function f() {\nconst a = 1;\nreturn a;\n}', filename: 'src/a.ts' },
                 { code: 'function f() {\nconst a = 1;\n\nconst b = a + 1;\nreturn b;\n}', filename: 'src/a.ts' },
                 { code: 'function f() {\nthis.loggerService.warn("dup");\nthrow new Error("dup");\n}', filename: 'src/a.ts' },
             ],
             invalid: [
```

### 4. `[MODIFY]` `test/core/linter/sync.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Cập nhật test `sync.ts` để xác minh cấu trúc 3 thư mục ngang hàng (`eslint-rules/presets/`, `eslint-rules/rules/`, `eslint-rules/custom/`), phát hiện `missingPresetPlugins`, và tắt trùng `noDirectReturnAwait` cho `nestjs`.
- **Target Symbols / AST Seams**: `describe('Linter Sync Engine')`.
- **Invariants**: `eslint-rules/custom/` không bao giờ bị ghi đè hay xóa khi bật `--prune`.
- **Depends On**: None.

> **Action**: Cập nhật kỳ vọng đường dẫn `rules/<group>/`, bổ sung test đồng bộ `presets/` và báo `missingPresetPlugins`.

```diff
--- a/test/core/linter/sync.test.ts
+++ b/test/core/linter/sync.test.ts
@@ -56,19 +56,22 @@ describe('Linter Sync Engine', () => {
     });
 
     it('copies grouped stack folders, writes standalone config, and records lockfile', async () => {
         const dir = await createTempProject({
             dependencies: { '@nestjs/core': '^11.0.0' },
             devDependencies: { 'typescript-eslint': '^8.0.0' },
         });
 
-        const result = await applyLinterSync(dir, { stacks: ['global', 'nestjs'], severity: 'warn' });
-        expect(result.copiedFiles.some((f) => f.includes('global/async-safety.js'))).toBe(true);
-        expect(result.copiedFiles.some((f) => f.includes('nestjs/no-db-in-controller.js'))).toBe(true);
-        expect(result.copiedFiles.some((f) => f.includes('nextjs/'))).toBe(false);
+        const result = await applyLinterSync(dir, { stacks: ['global', 'nestjs'], severity: 'error' });
+        expect(result.copiedFiles.some((f) => f.includes('rules/global/async-safety.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('rules/nestjs/no-db-in-controller.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('presets/global.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('presets/nestjs.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('rules/nextjs/'))).toBe(false);
 
         const configContent = await fs.readFile(path.join(dir, 'eslint-rules', 'only-one.config.mjs'), 'utf-8');
-        expect(configContent).toContain("'only-one/no-db-in-controller': 'warn'");
+        expect(configContent).toContain("'only-one/no-db-in-controller': 'error'");
+        expect(configContent).toContain("'only-one/async-safety': ['error', { noDirectReturnAwait: false }]");
+        expect(result.proposal.missingPresetPlugins.some((p) => p.preset === 'nestjs')).toBe(true);
 
         const lockfile = await readInstalledLockfile(dir);
         expect(lockfile.installed.linter?.['nestjs/no-db-in-controller']?.version).toBe('1.0.0');
@@ -92,8 +95,8 @@ describe('Linter Sync Engine', () => {
         expect(detected.stacks).toEqual(['global', 'tests']);
 
         const result = await applyLinterSync(dir, { stacks: ['global', 'tests'] });
-        expect(result.copiedFiles.some((f) => f.includes('tests/no-trivial-assertions.js'))).toBe(true);
-        expect(result.copiedFiles.some((f) => f.includes('tests/tests-folder-layout.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('rules/tests/no-trivial-assertions.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('rules/tests/tests-folder-layout.js'))).toBe(true);
     });
```

### 5. `[MODIFY]` `test/core/linter/architectural-boundaries.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Chuyển đường dẫn import từ `eslint-rules/rules/` cũ sang nguồn SSOT `assets/devenv/linter/rules/global/`.
- **Target Symbols / AST Seams**: `architecturalBoundariesRule`.
- **Invariants**: Không làm đổi hành vi assertion hiện có.
- **Depends On**: None.

> **Action**: Trỏ import về `assets/devenv/linter/rules/global/architectural-boundaries.js`.

```diff
--- a/test/core/linter/architectural-boundaries.test.ts
+++ b/test/core/linter/architectural-boundaries.test.ts
@@ -1,6 +1,6 @@
 import { describe, expect, it } from 'vitest';
 
-import { architecturalBoundariesRule } from '../../../eslint-rules/rules/architectural-boundaries.js';
+import { architecturalBoundariesRule } from '../../../assets/devenv/linter/rules/global/architectural-boundaries.js';
 
 describe('architecturalBoundariesRule', () => {
```

### 6. `[MODIFY]` `test/core/linter/async-safety.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Chuyển đường dẫn import từ `eslint-rules/rules/` cũ sang nguồn SSOT `assets/devenv/linter/rules/global/`.
- **Target Symbols / AST Seams**: `asyncSafetyRule`.
- **Invariants**: Giữ nguyên toàn bộ test assertions hiện có.
- **Depends On**: None.

> **Action**: Trỏ import về `assets/devenv/linter/rules/global/async-safety.js`.

```diff
--- a/test/core/linter/async-safety.test.ts
+++ b/test/core/linter/async-safety.test.ts
@@ -1,6 +1,6 @@
 import { describe, expect, it } from 'vitest';
 
-import { asyncSafetyRule } from '../../../eslint-rules/rules/async-safety.js';
+import { asyncSafetyRule } from '../../../assets/devenv/linter/rules/global/async-safety.js';
 
 describe('asyncSafetyRule', () => {
```

### 7. `[MODIFY]` `test/core/linter/interface-member-ordering.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Chuyển đường dẫn import từ `eslint-rules/rules/` cũ sang nguồn SSOT `assets/devenv/linter/rules/global/` và bỏ `sortByLength` mock trống bằng `options: [{ sortByLength: false }]`.
- **Target Symbols / AST Seams**: `interfaceMemberOrderingRule`.
- **Invariants**: Giữ nguyên độ phủ test unit cũ với `interface-member-ordering.js` mới.
- **Depends On**: None.

> **Action**: Trỏ import về `assets/devenv/linter/rules/global/interface-member-ordering.js`.

```diff
--- a/test/core/linter/interface-member-ordering.test.ts
+++ b/test/core/linter/interface-member-ordering.test.ts
@@ -1,14 +1,15 @@
 import { describe, expect, it } from 'vitest';
 
-import { interfaceMemberOrderingRule } from '../../../eslint-rules/rules/interface-member-ordering.js';
+import { interfaceMemberOrderingRule } from '../../../assets/devenv/linter/rules/global/interface-member-ordering.js';
 
 describe('interfaceMemberOrderingRule', () => {
     it('flags required property declared after optional property', () => {
         const reports: any[] = [];
         const context = {
+            options: [{ sortByLength: false }],
             report: (reportObj: any) => reports.push(reportObj),
         };
@@ -27,6 +28,7 @@ describe('interfaceMemberOrderingRule', () => {
     it('allows deterministic order where required properties precede optional properties', () => {
         const reports: any[] = [];
         const context = {
+            options: [{ sortByLength: false }],
             report: (reportObj: any) => reports.push(reportObj),
         };
```

### 8. `[NEW]` `assets/devenv/linter/presets/global.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tập hợp toàn bộ quy tắc built-in và ecosystem dùng chung cho mọi repo TypeScript/Node/BE/FE ở mức 100% `'error'`.
- **Target Symbols / AST Seams**: `globalPresetMeta`, `globalPreset`, `createGlobalConfig`.
- **Invariants**: Zero `'off'`, zero `'warn'`, zero phụ thuộc file nội bộ để copy độc lập sang dự án đích.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Tạo tệp `presets/global.js` chứa 3 nhóm `typescriptStyle`, `codeQuality`, `imports` và helper `createGlobalConfig`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/presets/global.js
@@ -0,0 +1,114 @@
+const LODASH_UTIL_PATTERN =
+    '^(debounce|throttle|cloneDeep|deepClone|groupBy|keyBy|isEqual|deepEqual|uniqBy|pick|omit|isEmpty|deepMerge)$';
+const LODASH_UTIL_MESSAGE =
+    "Không tự viết lại hàm tiện ích đã có sẵn trong lodash (debounce, throttle, cloneDeep, groupBy, keyBy, isEqual, uniqBy, pick, omit, isEmpty, deepMerge). Hãy import từ 'lodash'.";
+
+export const globalPresetMeta = {
+    id: 'presets/global',
+    group: 'global',
+    version: '1.0.0',
+    requiredPlugins: [
+        '@eslint/js',
+        'typescript-eslint',
+        'eslint-plugin-simple-import-sort',
+        'eslint-plugin-import',
+        'eslint-config-prettier',
+    ],
+    description: 'TypeScript strictness, code quality, lodash guard, and import organization (100% error)',
+};
+
+export const typescriptStyleRules = {
+    'no-empty': ['error', { allowEmptyCatch: true }],
+    '@typescript-eslint/no-unused-vars': [
+        'error',
+        {
+            argsIgnorePattern: '^_',
+            varsIgnorePattern: '^_',
+            caughtErrorsIgnorePattern: '^_',
+        },
+    ],
+    '@typescript-eslint/no-unused-expressions': [
+        'error',
+        {
+            allowShortCircuit: true,
+            allowTernary: true,
+        },
+    ],
+    '@typescript-eslint/no-explicit-any': 'error',
+    '@typescript-eslint/consistent-type-imports': [
+        'error',
+        {
+            prefer: 'type-imports',
+            disallowTypeAnnotations: false,
+            fixStyle: 'separate-type-imports',
+        },
+    ],
+    '@typescript-eslint/naming-convention': [
+        'error',
+        {
+            selector: 'interface',
+            format: ['PascalCase'],
+            custom: {
+                regex: '^I[A-Z]',
+                match: true,
+            },
+        },
+    ],
+    '@typescript-eslint/no-non-null-assertion': 'error',
+    '@typescript-eslint/no-namespace': 'error',
+};
+
+export const codeQualityRules = {
+    eqeqeq: ['error', 'always'],
+    'no-nested-ternary': 'error',
+    'max-depth': ['error', 3],
+    'max-lines': [
+        'error',
+        {
+            max: 500,
+            skipBlankLines: true,
+            skipComments: true,
+        },
+    ],
+    'no-restricted-syntax': [
+        'error',
+        {
+            selector: `FunctionDeclaration[id.name=/${LODASH_UTIL_PATTERN}/]`,
+            message: LODASH_UTIL_MESSAGE,
+        },
+        {
+            selector: `VariableDeclarator[id.name=/${LODASH_UTIL_PATTERN}/] > ArrowFunctionExpression`,
+            message: LODASH_UTIL_MESSAGE,
+        },
+        {
+            selector: `VariableDeclarator[id.name=/${LODASH_UTIL_PATTERN}/] > FunctionExpression`,
+            message: LODASH_UTIL_MESSAGE,
+        },
+    ],
+};
+
+export const importsRules = {
+    'import/first': 'error',
+    'import/newline-after-import': 'error',
+    'import/no-duplicates': 'error',
+    'simple-import-sort/imports': [
+        'error',
+        {
+            groups: [
+                ['^(node:)?(child_process|crypto|events|fs|http|https|os|path|process|stream|util)', '^node:'],
+                ['^@?\\w'],
+                ['^@/'],
+                ['^\\.\\.(?!/?$)', '^\\.\\./?$', '^\\./(?=.*/)(?!/?$)', '^\\.(?!/?$)', '^\\./?$'],
+            ],
+        },
+    ],
+    'simple-import-sort/exports': 'error',
+};
+
+export const globalPreset = {
+    meta: globalPresetMeta,
+    groups: { typescriptStyle: typescriptStyleRules, codeQuality: codeQualityRules, imports: importsRules },
+    rules: { ...typescriptStyleRules, ...codeQualityRules, ...importsRules },
+};
+
+export default globalPreset;
```

### 9. `[NEW]` `assets/devenv/linter/presets/nestjs.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tập hợp quy tắc built-in & ecosystem cho Backend NestJS (async type-checked safety, cấm `console` và `Logger` mặc định) ở mức 100% `'error'`.
- **Target Symbols / AST Seams**: `nestjsPresetMeta`, `nestjsPreset`.
- **Invariants**: Zero `'off'`, zero `'warn'`; không khai báo `no-unnecessary-type-assertion`.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Tạo tệp `presets/nestjs.js` chứa `asyncSafetyRules` và `nestjsCompatRules`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/presets/nestjs.js
@@ -0,0 +1,41 @@
+export const nestjsPresetMeta = {
+    id: 'presets/nestjs',
+    group: 'nestjs',
+    version: '1.0.0',
+    requiredPlugins: ['@typescript-eslint/eslint-plugin', '@typescript-eslint/parser', 'eslint-plugin-import'],
+    description: 'Type-checked async/promise safety, cycle detection, and NestJS logger guard (100% error)',
+};
+
+export const asyncSafetyRules = {
+    '@typescript-eslint/no-floating-promises': 'error',
+    '@typescript-eslint/no-misused-promises': 'error',
+    '@typescript-eslint/await-thenable': 'error',
+    '@typescript-eslint/return-await': ['error', 'in-try-catch'],
+    '@typescript-eslint/only-throw-error': 'error',
+    'no-console': 'error',
+    'import/no-cycle': 'error',
+};
+
+export const nestjsCompatRules = {
+    'no-restricted-imports': [
+        'error',
+        {
+            paths: [
+                {
+                    name: '@nestjs/common',
+                    importNames: ['Logger'],
+                    message: 'Không dùng Logger mặc định của @nestjs/common. Hãy inject LoggerService của dự án.',
+                },
+            ],
+        },
+    ],
+};
+
+export const nestjsPreset = {
+    meta: nestjsPresetMeta,
+    groups: { asyncSafety: asyncSafetyRules, nestjsCompat: nestjsCompatRules },
+    rules: { ...asyncSafetyRules, ...nestjsCompatRules },
+};
+
+export default nestjsPreset;
```

### 10. `[NEW]` `assets/devenv/linter/presets/nextjs.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tập hợp quy tắc built-in & ecosystem cho Frontend Next.js (`react-compiler`, `no-multi-comp`, `no-relative-import-paths`, FE import groups, `perfectionist/sort-jsx-props`) ở mức 100% `'error'`.
- **Target Symbols / AST Seams**: `nextjsPresetMeta`, `nextjsPreset`.
- **Invariants**: Zero `'off'`, zero `'warn'`; không chứa `perfectionist/sort-interfaces` hay `sort-object-types` (đã gộp SSOT vào `only-one/interface-member-ordering`).
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Tạo tệp `presets/nextjs.js` với `nextjsCoreRules`, `nextjsImportsRules`, `perfectionistRules`, và `scopedConfigs`.

```diff
--- /dev/null
+++ b/assets/devenv/linter/presets/nextjs.js
@@ -0,0 +1,91 @@
+export const nextjsPresetMeta = {
+    id: 'presets/nextjs',
+    group: 'nextjs',
+    version: '1.0.0',
+    requiredPlugins: [
+        'eslint-config-next',
+        'eslint-plugin-react-compiler',
+        'eslint-plugin-no-relative-import-paths',
+        'eslint-plugin-simple-import-sort',
+        'eslint-plugin-perfectionist',
+    ],
+    description: 'Next.js & React Compiler rules, alias import paths, FE import groups, and JSX prop sorting (100% error)',
+};
+
+export const nextjsCoreRules = {
+    'react-compiler/react-compiler': 'error',
+    'react/no-multi-comp': ['error', { ignoreStateless: false }],
+    'no-relative-import-paths/no-relative-import-paths': [
+        'error',
+        {
+            allowSameFolder: true,
+            rootDir: 'src',
+            prefix: '@',
+        },
+    ],
+};
+
+export const nextjsImportsRules = {
+    'simple-import-sort/imports': [
+        'error',
+        {
+            groups: [
+                ['^react', '^next', '^@?\\w'],
+                [
+                    '^@/',
+                    '^@(components|config|constants|contexts|enums|hooks|interfaces|providers|services|stores|styles|utils)(/|$)',
+                ],
+                ['^\\.\\.(?!/?$)', '^\\.\\./?$', '^\\./(?=.*/)(?!/?$)', '^\\.(?!/?$)', '^\\./?$'],
+                ['^.+\\.s?css$'],
+            ],
+        },
+    ],
+    'simple-import-sort/exports': 'error',
+};
+
+export const perfectionistRules = {
+    'perfectionist/sort-jsx-props': [
+        'error',
+        {
+            type: 'line-length',
+            order: 'asc',
+            customGroups: [{ groupName: 'handler', elementNamePattern: '^on[A-Z]' }],
+            groups: ['unknown', 'handler'],
+        },
+    ],
+};
+
+export const nextjsScopedConfigs = [
+    {
+        files: ['src/components/**/*.{ts,tsx}'],
+        rules: {
+            'no-restricted-syntax': [
+                'error',
+                {
+                    selector: 'ExportDefaultDeclaration',
+                    message: 'Use named exports in src/components (export const X). App routes may use default exports.',
+                },
+            ],
+        },
+    },
+    {
+        files: ['src/app/**/*.{ts,tsx}'],
+        rules: {
+            'no-relative-import-paths/no-relative-import-paths': [
+                'error',
+                { allowSameFolder: true, allowedDepth: 2, rootDir: 'src', prefix: '@' },
+            ],
+        },
+    },
+    {
+        files: ['src/app/**/page.tsx'],
+        rules: { 'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }] },
+    },
+];
+
+export const nextjsPreset = {
+    meta: nextjsPresetMeta,
+    groups: { nextjsCore: nextjsCoreRules, nextjsImports: nextjsImportsRules, perfectionist: perfectionistRules },
+    rules: { ...nextjsCoreRules, ...nextjsImportsRules, ...perfectionistRules },
+    scopedConfigs: nextjsScopedConfigs,
+};
+
+export default nextjsPreset;
```

### 11. `[MODIFY]` `assets/devenv/linter/presets/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Thay thế map `custom/*` cũ bằng barrel export gom 3 tệp preset phân loại (`global.js`, `nestjs.js`, `nextjs.js`) kèm `presetMeta`.
- **Target Symbols / AST Seams**: `presets`, `presetMeta`.
- **Invariants**: Không còn bất kỳ tham chiếu `custom/*` cũ nào.
- **Depends On**: `assets/devenv/linter/presets/global.js`, `assets/devenv/linter/presets/nestjs.js`, `assets/devenv/linter/presets/nextjs.js`.

> **Action**: Viết lại `presets/index.js` thành barrel export sạch cho `global`, `nestjs`, `nextjs`.

```diff
--- a/assets/devenv/linter/presets/index.js
+++ b/assets/devenv/linter/presets/index.js
@@ -1,66 +1,18 @@
+import { globalPreset, globalPresetMeta } from './global.js';
+import { nestjsPreset, nestjsPresetMeta } from './nestjs.js';
+import { nextjsPreset, nextjsPresetMeta } from './nextjs.js';
+
+export const presetMeta = {
+    global: globalPresetMeta,
+    nestjs: nestjsPresetMeta,
+    nextjs: nextjsPresetMeta,
+};
+
 export const presets = {
-    global: {
-        'custom/architectural-boundaries': 'error',
-        'custom/async-safety': 'error',
-        'custom/interface-member-ordering': 'error',
-        'custom/max-params-interface': 'error',
-        'custom/directory-conventions': 'error',
-        'custom/no-await-in-condition': 'error',
-        'custom/no-blank-line-after-declaration': 'error',
-        'custom/no-plain-comments': 'error',
-        'custom/no-type-assertion': 'error',
-        'custom/object-key-order': 'error',
-        'custom/no-inline-object-type': 'error',
-        'custom/no-type-alias': 'error',
-    },
-    nextjs: {
-        'custom/page-file-isolation': 'error',
-        'custom/declaration-order': 'error',
-        'custom/type-conventions': 'error',
-        'custom/no-raw-fetch-in-ui': 'error',
-        'custom/no-server-import-in-client': 'error',
-        'custom/app-colocation': 'error',
-        'custom/app-parts': 'error',
-        'custom/barrel-imports': 'error',
-        'custom/jsx-spacing': 'error',
-        'custom/no-wrapper-page': 'error',
-        'custom/types-per-entity': 'error',
-    },
-    'react-compiler': {
-        'custom/no-manual-memo': 'error',
-    },
-    nestjs: {
-        'custom/no-db-in-controller': 'error',
-        'custom/no-http-in-service': 'error',
-        'custom/no-types-in-service': 'error',
-        'custom/no-db-coupling-in-dto': 'error',
-        'custom/no-hardcoded-exception-string': 'error',
-        'custom/no-entity-in-shared': 'error',
-        'custom/class-member-ordering': 'error',
-        'custom/controller-response': 'error',
-        'custom/controller-structure': 'error',
-        'custom/dto-layout': 'error',
-    },
-    tests: {
-        'custom/no-trivial-assertions': 'error',
-        'custom/tests-folder-layout': 'error',
-    },
-    'typescript-core': {
-        'custom/async-safety': 'error',
-        'custom/interface-member-ordering': 'error',
-    },
-    architecture: {
-        'custom/architectural-boundaries': 'error',
-    },
-    'react-nextjs': {
-        'custom/declaration-order': 'error',
-        'custom/page-file-isolation': 'error',
-    },
-    'design-system': {
-        'custom/strict-design-tokens': 'error',
-    },
-    i18n: {
-        'custom/strict-i18n': 'error',
-    },
+    global: globalPreset,
+    nestjs: nestjsPreset,
+    nextjs: nextjsPreset,
 };
+
+export { globalPreset, nestjsPreset, nextjsPreset };
 export default presets;
```

### 12. `[NEW]` `assets/devenv/linter/rules/global/statement-spacing.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Rule SSOT duy nhất hợp nhất `padding-line-between-statements` và `no-blank-line-after-declaration`, triệt tiêu vòng lặp đánh nhau khi autofix và nhường top-level `.tsx`/`use*.ts` cho `declaration-order`.
- **Target Symbols / AST Seams**: `statementSpacingRule`.
- **Invariants**: Standalone ESM zero-dependency; 100% deterministic autofix trong 1 lượt.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`, `test/core/linter/rules/global-new-rules.test.ts`.

> **Action**: Tạo rule `statement-spacing.js` xử lý cả bắt buộc cách dòng và bắt buộc liền dòng trong cùng 1 AST pass.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/global/statement-spacing.js
@@ -0,0 +1,126 @@
+const getFilename = (context) => (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
+const isTestFile = (filename) => /\.(spec|test)\.[jt]sx?$/.test(filename) || filename.includes('/_tests/');
+const PAGE_HOOK = /\/src\/app\/.*\/hooks\/use[^/]*\.tsx?$/;
+const COMPONENT_NAME = /^[A-Z]/;
+const CONTROL_TYPES = new Set([
+    'IfStatement',
+    'ForStatement',
+    'ForInStatement',
+    'ForOfStatement',
+    'WhileStatement',
+    'DoWhileStatement',
+    'SwitchStatement',
+    'TryStatement',
+]);
+
+function containsCallOrMethod(node) {
+    if (!node || typeof node !== 'object') return false;
+    if (node.type === 'CallExpression') return true;
+    if (node.type === 'AwaitExpression') return containsCallOrMethod(node.argument);
+    if (node.type === 'ExpressionStatement') return containsCallOrMethod(node.expression);
+    if (node.type === 'AssignmentExpression') return containsCallOrMethod(node.right);
+    return false;
+}
+
+function isTargetFollowUp(next) {
+    if (next.type === 'IfStatement' || next.type === 'ReturnStatement') return true;
+    return next.type === 'ExpressionStatement' && containsCallOrMethod(next);
+}
+
+function isLoggerCallStatement(stmt) {
+    if (stmt?.type !== 'ExpressionStatement') return false;
+    const expr = stmt.expression?.type === 'AwaitExpression' ? stmt.expression.argument : stmt.expression;
+    if (expr?.type !== 'CallExpression' || expr.callee?.type !== 'MemberExpression') return false;
+    const obj = expr.callee.object;
+    const objName = obj?.type === 'Identifier' ? obj.name : obj?.type === 'MemberExpression' ? obj.property?.name : '';
+    return typeof objName === 'string' && /logger/i.test(objName);
+}
+
+function isMultilineBlockLike(stmt) {
+    if (!stmt?.loc || stmt.loc.end.line <= stmt.loc.start.line) return false;
+    return (
+        CONTROL_TYPES.has(stmt.type) ||
+        stmt.type === 'BlockStatement' ||
+        stmt.type === 'FunctionDeclaration' ||
+        stmt.type === 'ClassDeclaration'
+    );
+}
+
+function isDelegatedToDeclarationOrder(blockNode, filename) {
+    const fn = blockNode.parent;
+    if (!fn) return false;
+    const isTopLevelFn = (n) => {
+        const p = n.parent;
+        if (!p) return false;
+        if (p.type === 'Program' || p.type === 'ExportNamedDeclaration' || p.type === 'ExportDefaultDeclaration') return true;
+        if (p.type === 'VariableDeclarator') {
+            const decl = p.parent;
+            const grand = decl?.parent;
+            return grand?.type === 'Program' || grand?.type === 'ExportNamedDeclaration';
+        }
+        return false;
+    };
+    if (!isTopLevelFn(fn)) return false;
+    const fnName = fn.id?.name ?? (fn.parent?.type === 'VariableDeclarator' ? fn.parent.id?.name : '');
+    if (PAGE_HOOK.test(filename) && /^use[A-Z]/.test(fnName || '')) return true;
+    if (filename.endsWith('.tsx') && COMPONENT_NAME.test(fnName || '')) return true;
+    return false;
+}
+
+export const statementSpacingRule = {
+    meta: {
+        type: 'layout',
+        docs: {
+            description: 'Unified SSOT statement spacing: require blank lines around control/return blocks while forbidding blank lines after immediate-use declarations and logger-before-throw',
+        },
+        fixable: 'whitespace',
+        schema: [],
+        messages: {
+            blankLineAfterDeclaration: 'Remove the blank line between the declaration of "{{ name }}" and the following if/return/method statement.',
+            blankLineAfterLogBeforeThrow: 'Remove the blank line between the logger call and the following throw statement.',
+            missingBlankLine: 'Add a blank line to separate this statement block.',
+        },
+    },
+    create(context) {
+        const filename = getFilename(context);
+        if (isTestFile(filename)) return {};
+        const sourceCode = context.sourceCode;
+        const text = sourceCode.text;
+
+        const isUsedBy = (declaration, next) =>
+            sourceCode
+                .getDeclaredVariables(declaration)
+                .some((variable) => variable.references.some((ref) => ref.identifier.range[0] >= next.range[0] && ref.identifier.range[1] <= next.range[1]));
+
+        return {
+            BlockStatement(node) {
+                if (isDelegatedToDeclarationOrder(node, filename)) return;
+
+                node.body.forEach((statement, index) => {
+                    const next = node.body[index + 1];
+                    if (!next) return;
+
+                    const gap = text.slice(statement.range[1], next.range[0]);
+                    const newlineCount = (gap.match(/\n/g) ?? []).length;
+                    const hasBlankLine = gap.trim() === '' && newlineCount >= 2;
+                    const immediateDeclUse = statement.type === 'VariableDeclaration' && isTargetFollowUp(next) && isUsedBy(statement, next);
+                    const logBeforeThrow = isLoggerCallStatement(statement) && next.type === 'ThrowStatement';
+
+                    const collapseFix = (fixer) =>
+                        fixer.replaceTextRange([statement.range[1], next.range[0]], `\n${gap.slice(gap.lastIndexOf('\n') + 1)}`);
+
+                    if (immediateDeclUse) {
+                        if (hasBlankLine) {
+                            context.report({
+                                node: next,
+                                messageId: 'blankLineAfterDeclaration',
+                                data: { name: sourceCode.getDeclaredVariables(statement).map((v) => v.name).join(', ') },
+                                fix: collapseFix,
+                            });
+                        }
+                        return;
+                    }
+
+                    if (logBeforeThrow) {
+                        if (hasBlankLine) {
+                            context.report({ node: next, messageId: 'blankLineAfterLogBeforeThrow', fix: collapseFix });
+                        }
+                        return;
+                    }
+
+                    const needsBlankLine =
+                        next.type === 'ReturnStatement' ||
+                        CONTROL_TYPES.has(next.type) ||
+                        CONTROL_TYPES.has(statement.type) ||
+                        isMultilineBlockLike(statement);
+
+                    if (needsBlankLine && newlineCount < 2 && gap.trim() === '') {
+                        const tokenBefore = sourceCode.getTokenBefore(next, { includeComments: true });
+                        context.report({
+                            node: next,
+                            messageId: 'missingBlankLine',
+                            fix: (fixer) => fixer.insertTextAfter(tokenBefore ?? statement, '\n'),
+                        });
+                    }
+                });
+            },
+        };
+    },
+};
+export default statementSpacingRule;
```

### 13. `[DELETE]` `assets/devenv/linter/rules/global/no-blank-line-after-declaration.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Xóa rule cũ đã được hợp nhất hoàn toàn vào `assets/devenv/linter/rules/global/statement-spacing.js`.
- **Target Symbols / AST Seams**: `noBlankLineAfterDeclarationRule`.
- **Invariants**: Không còn bất kỳ tham chiếu nào tới tệp này trong `manifest.json`, `index.js`, hay `test/`.
- **Depends On**: `assets/devenv/linter/rules/global/statement-spacing.js`.

> **Action**: Xóa tệp `no-blank-line-after-declaration.js`.

```diff
--- a/assets/devenv/linter/rules/global/no-blank-line-after-declaration.js
+++ /dev/null
@@ -1,82 +0,0 @@
-const getFilename = (context) => (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
-const isTestFile = (filename) => /\.(spec|test)\.[jt]sx?$/.test(filename) || filename.includes('/_tests/');
-...
-export default noBlankLineAfterDeclarationRule;
```

### 14. `[MODIFY]` `assets/devenv/linter/rules/global/interface-member-ordering.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Mở rộng rule kiểm tra cả `TSInterfaceDeclaration` lẫn `TSTypeLiteral` (object type) để thay thế hoàn toàn `perfectionist/sort-interfaces` và `perfectionist/sort-object-types`.
- **Target Symbols / AST Seams**: `interfaceMemberOrderingRule.create`.
- **Invariants**: Giữ nguyên thứ tự required → optional → handler, ngắn → dài (tính cả `| null`, `| undefined`).
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Tách helper `checkMembers(body)` và gắn thêm visitor `TSTypeLiteral(node)`.

```diff
--- a/assets/devenv/linter/rules/global/interface-member-ordering.js
+++ b/assets/devenv/linter/rules/global/interface-member-ordering.js
@@ -51,10 +51,8 @@ export const interfaceMemberOrderingRule = {
             return base + (member.optional ? 1 : 0);
         };
 
-        return {
-            TSInterfaceDeclaration(node) {
-                if (node.id?.name && ignoreSet.has(node.id.name)) return;
-                const body = node.body.body;
+        const checkMembers = (body) => {
                 const props = body.filter((m) => m.type === 'TSPropertySignature' || (groupHandlers && m.type === 'TSMethodSignature'));
                 if (props.length < 2) return;
 
@@ -87,6 +85,15 @@ export const interfaceMemberOrderingRule = {
                         return fixes;
                     },
                 });
+        };
+
+        return {
+            TSInterfaceDeclaration(node) {
+                if (node.id?.name && ignoreSet.has(node.id.name)) return;
+                checkMembers(node.body.body);
+            },
+            TSTypeLiteral(node) {
+                checkMembers(node.members);
             },
         };
     },
```

### 15. `[MODIFY]` `assets/devenv/linter/rules/global/object-key-order.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Bỏ qua `return { ... }` cấp top-level trong Page Hooks (`src/app/**/hooks/use*.ts`) để nhường `only-one/declaration-order` làm SSOT duy nhất.
- **Target Symbols / AST Seams**: `objectKeyOrderRule.create`.
- **Invariants**: Mọi object literal khác vẫn sắp xếp theo `shorthand → plain → complex`, ngắn → dài → A–Z.
- **Depends On**: `test/core/linter/presets-and-ssot.test.ts`.

> **Action**: Thêm điều kiện `isPageHookReturn(node)` vào `ObjectExpression`.

```diff
--- a/assets/devenv/linter/rules/global/object-key-order.js
+++ b/assets/devenv/linter/rules/global/object-key-order.js
@@ -1,5 +1,6 @@
 const getFilename = (context) => (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
 const isTestFile = (filename) => /\.spec\.ts$/.test(filename) || filename.includes('/_tests/');
+const PAGE_HOOK = /\/src\/app\/.*\/hooks\/use[^/]*\.tsx?$/;
 
 const MIN_KEYS = 3;
@@ -68,7 +69,10 @@ export const objectKeyOrderRule = {
 
         return {
             ObjectExpression(node) {
-                if (!isSortable(node) || isOrderSensitive(node)) return;
+                const isPageHookReturn = PAGE_HOOK.test(filename) && node.parent?.type === 'ReturnStatement';
+                if (isPageHookReturn || !isSortable(node) || isOrderSensitive(node)) return;
```

### 16. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Đăng ký `global/statement-spacing` thay thế `global/no-blank-line-after-declaration`, bump version 2 rule nâng cấp, và thêm mảng `presets` có `requiredPlugins`.
- **Target Symbols / AST Seams**: `manifest.presets`, `manifest.rules`.
- **Invariants**: Giữ đúng 38 custom rules, 100% `defaultSeverity: "error"`.
- **Depends On**: `assets/devenv/linter/rules/global/statement-spacing.js`, `assets/devenv/linter/presets/index.js`.

> **Action**: Cập nhật `manifest.json` với `presets[]` và metadata của `statement-spacing`, `interface-member-ordering`, `object-key-order`.

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -2,17 +2,22 @@
   "schemaVersion": 1,
   "pluginName": "only-one",
   "groups": ["global", "nextjs", "nestjs", "tests", "design-system", "i18n"],
+  "presets": [
+    { "id": "presets/global", "group": "global", "file": "global.js", "version": "1.0.0", "requiredPlugins": ["@eslint/js", "typescript-eslint", "eslint-plugin-simple-import-sort", "eslint-plugin-import", "eslint-config-prettier"], "description": "TypeScript strictness, code quality, lodash guard, and import organization" },
+    { "id": "presets/nestjs", "group": "nestjs", "file": "nestjs.js", "version": "1.0.0", "requiredPlugins": ["@typescript-eslint/eslint-plugin", "@typescript-eslint/parser", "eslint-plugin-import"], "description": "Type-checked async/promise safety, cycle detection, and NestJS logger guard" },
+    { "id": "presets/nextjs", "group": "nextjs", "file": "nextjs.js", "version": "1.0.0", "requiredPlugins": ["eslint-config-next", "eslint-plugin-react-compiler", "eslint-plugin-no-relative-import-paths", "eslint-plugin-simple-import-sort", "eslint-plugin-perfectionist"], "description": "Next.js & React Compiler rules, alias import paths, FE import groups, and JSX prop sorting" }
+  ],
   "rules": [
     { "id": "global/architectural-boundaries", "ruleName": "architectural-boundaries", "group": "global", "file": "global/architectural-boundaries.js", "exportName": "architecturalBoundariesRule", "version": "1.1.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce inward architectural layer and alias import boundaries" },
     { "id": "global/async-safety", "ruleName": "async-safety", "group": "global", "file": "global/async-safety.js", "exportName": "asyncSafetyRule", "version": "2.1.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require awaiting *Async calls and disallow direct return await outside try/catch" },
-    { "id": "global/interface-member-ordering", "ruleName": "interface-member-ordering", "group": "global", "file": "global/interface-member-ordering.js", "exportName": "interfaceMemberOrderingRule", "version": "1.2.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce interface member ordering with optional data-before-handlers grouping" },
+    { "id": "global/interface-member-ordering", "ruleName": "interface-member-ordering", "group": "global", "file": "global/interface-member-ordering.js", "exportName": "interfaceMemberOrderingRule", "version": "1.3.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Enforce interface and object type member ordering with length and optional data-before-handlers grouping" },
     { "id": "global/max-params-interface", "ruleName": "max-params-interface", "group": "global", "file": "global/max-params-interface.js", "exportName": "maxParamsInterfaceRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow functions or methods exceeding maxParams (default 3)" },
     { "id": "global/directory-conventions", "ruleName": "directory-conventions", "group": "global", "file": "global/directory-conventions.js", "exportName": "directoryConventionsRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce module constants/ structure and barrel index.ts files" },
     { "id": "global/no-await-in-condition", "ruleName": "no-await-in-condition", "group": "global", "file": "global/no-await-in-condition.js", "exportName": "noAwaitInConditionRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow await directly inside if/while/for/ternary conditions with autofix" },
-    { "id": "global/no-blank-line-after-declaration", "ruleName": "no-blank-line-after-declaration", "group": "global", "file": "global/no-blank-line-after-declaration.js", "exportName": "noBlankLineAfterDeclarationRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow blank line between const/let declaration and immediate usage" },
+    { "id": "global/statement-spacing", "ruleName": "statement-spacing", "group": "global", "file": "global/statement-spacing.js", "exportName": "statementSpacingRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Unified statement spacing requiring blank lines around control/return blocks while keeping immediate-use declarations and logger-before-throw tight" },
     { "id": "global/no-plain-comments", "ruleName": "no-plain-comments", "group": "global", "file": "global/no-plain-comments.js", "exportName": "noPlainCommentsRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow plain comments; allow JSDoc, TODO, and tool directives" },
     { "id": "global/no-type-assertion", "ruleName": "no-type-assertion", "group": "global", "file": "global/no-type-assertion.js", "exportName": "noTypeAssertionRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow direct type assertions except as const and as unknown as T" },
-    { "id": "global/object-key-order", "ruleName": "object-key-order", "group": "global", "file": "global/object-key-order.js", "exportName": "objectKeyOrderRule", "version": "1.0.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Order object literal keys (shorthand -> primitive -> nested/function)" },
+    { "id": "global/object-key-order", "ruleName": "object-key-order", "group": "global", "file": "global/object-key-order.js", "exportName": "objectKeyOrderRule", "version": "1.1.0", "files": ["src/**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Order object literal keys (shorthand -> primitive -> nested/function) while deferring page hook returns to declaration-order" },
```

### 17. `[MODIFY]` `assets/devenv/linter/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Thay thế `noBlankLineAfterDeclarationRule` bằng `statementSpacingRule` và re-export `presetMeta`.
- **Target Symbols / AST Seams**: `customRulesPlugin`, `presets`, `presetMeta`.
- **Invariants**: Số lượng key trong `customRulesPlugin.rules` phải khớp 100% với `manifest.json`.
- **Depends On**: `assets/devenv/linter/rules/global/statement-spacing.js`, `assets/devenv/linter/presets/index.js`.

> **Action**: Cập nhật import và export trong `assets/devenv/linter/index.js`.

```diff
--- a/assets/devenv/linter/index.js
+++ b/assets/devenv/linter/index.js
@@ -4,11 +4,11 @@ import { directoryConventionsRule } from './rules/global/directory-conventions.j
 import { interfaceMemberOrderingRule } from './rules/global/interface-member-ordering.js';
 import { maxParamsInterfaceRule } from './rules/global/max-params-interface.js';
 import { noAwaitInConditionRule } from './rules/global/no-await-in-condition.js';
-import { noBlankLineAfterDeclarationRule } from './rules/global/no-blank-line-after-declaration.js';
 import { noInlineObjectTypeRule } from './rules/global/no-inline-object-type.js';
 import { noPlainCommentsRule } from './rules/global/no-plain-comments.js';
 import { noTypeAliasRule } from './rules/global/no-type-alias.js';
 import { noTypeAssertionRule } from './rules/global/no-type-assertion.js';
 import { objectKeyOrderRule } from './rules/global/object-key-order.js';
+import { statementSpacingRule } from './rules/global/statement-spacing.js';
 import { classMemberOrderingRule } from './rules/nestjs/class-member-ordering.js';
@@ -36,7 +36,7 @@ import { noTrivialAssertionsRule } from './rules/tests/no-trivial-assertions.js'
 import { testsFolderLayoutRule } from './rules/tests/tests-folder-layout.js';
 import { strictDesignTokensRule } from './rules/design-system/strict-design-tokens.js';
 import { strictI18nRule } from './rules/i18n/strict-i18n.js';
-import { presets } from './presets/index.js';
+import { presetMeta, presets } from './presets/index.js';
 
 export const customRulesPlugin = {
     rules: {
@@ -46,12 +46,12 @@ export const customRulesPlugin = {
         'interface-member-ordering': interfaceMemberOrderingRule,
         'max-params-interface': maxParamsInterfaceRule,
         'no-await-in-condition': noAwaitInConditionRule,
-        'no-blank-line-after-declaration': noBlankLineAfterDeclarationRule,
         'no-inline-object-type': noInlineObjectTypeRule,
         'no-plain-comments': noPlainCommentsRule,
         'no-type-alias': noTypeAliasRule,
         'no-type-assertion': noTypeAssertionRule,
         'object-key-order': objectKeyOrderRule,
+        'statement-spacing': statementSpacingRule,
         'class-member-ordering': classMemberOrderingRule,
@@ -84,5 +84,5 @@ export const customRulesPlugin = {
     },
 };
 
-export { presets };
+export { presetMeta, presets };
 export default customRulesPlugin;
```

### 18. `[MODIFY]` `assets/devenv/linter/eslint.config.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Thay tệp mẫu 14 dòng cũ (dùng `custom/*`) bằng mẫu import-only 3 lớp chuẩn (`presets`, `only-one.config.mjs`, `custom/index.mjs`).
- **Target Symbols / AST Seams**: `default` Flat Config array.
- **Invariants**: Không định nghĩa rule thủ công trực tiếp ở root `eslint.config.mjs`.
- **Depends On**: `assets/devenv/linter/presets/index.js`.

> **Action**: Viết lại tệp mẫu `assets/devenv/linter/eslint.config.mjs` theo khuôn import-only 3 lớp.

```diff
--- a/assets/devenv/linter/eslint.config.mjs
+++ b/assets/devenv/linter/eslint.config.mjs
@@ -1,14 +1,10 @@
-import customRulesPlugin, { presets } from './eslint-rules/index.js';
+import customConfig from './eslint-rules/custom/index.mjs';
+import onlyOneConfig from './eslint-rules/only-one.config.mjs';
+import { presets } from './eslint-rules/presets/index.js';
 
 export default [
-    {
-        plugins: {
-            custom: customRulesPlugin,
-        },
-        rules: {
-            ...presets['typescript-core'],
-            ...presets['architecture'],
-            ...presets['react-nextjs'],
-        },
-    },
+    { files: ['src/**/*.{ts,tsx}'], rules: presets.global.rules },
+    ...onlyOneConfig,
+    ...customConfig,
 ];
```

### 19. `[MODIFY]` `assets/devenv/linter/README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Cập nhật tài liệu tham chiếu cho `only-one/statement-spacing`, `interface-member-ordering` (`TSTypeLiteral`), `object-key-order` và bảng `presets/` mới.
- **Target Symbols / AST Seams**: `## 1. global/` và `## 7. presets/`.
- **Invariants**: Mọi rule trong `manifest.json` phải có mặt trong `README.md` (được kiểm tra bởi `consolidated-rules.test.ts`).
- **Depends On**: `assets/devenv/linter/manifest.json`.

> **Action**: Cập nhật dòng bảng và bổ sung mục `presets/` trong `assets/devenv/linter/README.md`.

```diff
--- a/assets/devenv/linter/README.md
+++ b/assets/devenv/linter/README.md
@@ -3,10 +3,10 @@
 Danh sách chuẩn **38 standalone ESLint v9 rules** phân theo **6 nhóm thư mục** (`global/`, `nextjs/`, `nestjs/`, `tests/`, `design-system/`, `i18n/`).
 
 > **Ghi chú tương thích**:
-> - Khi bật `only-one/no-blank-line-after-declaration` cùng `padding-line-between-statements`, đặt `{ blankLine: 'any', prev: ['const', 'let'], next: '*' }` và `{ blankLine: 'any', prev: 'expression', next: 'throw' }`.
-> - `only-one/async-safety` đã tự động cho phép `return await` bên trong `try/catch` để tương thích `@typescript-eslint/return-await`.
+> - `only-one/statement-spacing` thay thế hoàn toàn `padding-line-between-statements` và `no-blank-line-after-declaration` (nhường top-level `.tsx` & `use*.ts` cho `declaration-order`).
+> - `only-one/async-safety` hỗ trợ `{ noDirectReturnAwait: false }` khi dùng cùng `@typescript-eslint/return-await` ở NestJS.
 > - `only-one/no-manual-memo` thuộc preset opt-in `react-compiler` (chỉ bật cho dự án dùng React Compiler).
@@ -14,12 +14,12 @@ Danh sách chuẩn **38 standalone ESLint v9 rules** phân theo **6 nhóm thư mục** (
 | `only-one/architectural-boundaries` | `**/*.{ts,tsx,js,jsx}` | Chặn import chéo layer sai quy tắc. | `import { Repo } from '../infra/repo'` | `import { IRepo } from './repo.interface'` |
 | `only-one/async-safety` | `**/*.{ts,tsx,js,jsx}` | `*Async` phải `await`; cấm `return await` ngoài `try/catch`. | `return await load();` | `const res = await load(); return res;` |
 | `only-one/directory-conventions` | `**/*.{ts,tsx}` | `constants/` chia subfolder; thư mục model có `index.ts`. | `constants/auth-error.ts` | `constants/errors/auth-error.ts` + `index.ts` |
-| `only-one/interface-member-ordering` | `**/*.{ts,tsx}` | Required trước optional; trong mỗi nhóm xếp theo độ dài khai báo (tính cả `\| null`, `\| undefined`); hỗ trợ `groupHandlers`. | `interface A { name: string \| null; id: string; }` | `interface A { id: string; name: string \| null; }` |
+| `only-one/interface-member-ordering` | `**/*.{ts,tsx}` | Sắp xếp cả `interface` và `TSTypeLiteral`: required → optional → handler, ngắn → dài (tính cả `\| null`, `\| undefined`). | `type A = { name: string \| null; id: string; }` | `type A = { id: string; name: string \| null; }` |
 | `only-one/max-params-interface` | `**/*.{ts,tsx}` | Tối đa 3 params; nhiều hơn gom vào interface/DTO. | `function create(a, b, c, d) {}` | `function create(p: ICreateDto) {}` |
 | `only-one/no-await-in-condition` | `src/**/*.{ts,tsx}` | Cấm `await` trực tiếp trong `if`/`while`/`for`/ternary (autofix). | `if (await isValid()) {}` | `const ok = await isValid(); if (ok) {}` |
-| `only-one/no-blank-line-after-declaration` | `src/**/*.{ts,tsx}` | Cấm dòng trống sau `const`/`let` trước `if`/`return`/method dùng biến đó, và giữa `logger.*()` với `throw` (autofix). | `logger.warn('x');\n\nthrow err;` | `logger.warn('x');\nthrow err;` |
+| `only-one/statement-spacing` | `src/**/*.{ts,tsx}` | SSOT khoảng cách câu lệnh: cách dòng trước `return`/control block, liền dòng khi `const/let` dùng ngay hoặc `logger.*()` trước `throw` (autofix). | `logger.warn('x');\n\nthrow err;` | `logger.warn('x');\nthrow err;` |
 | `only-one/no-plain-comments` | `src/**/*.{ts,tsx}` | Cấm comment thường; chỉ cho JSDoc, `TODO`, directive (autofix). | `// lấy user` | `/** Lấy user */` |
 | `only-one/no-type-assertion` | `src/**/*.{ts,tsx}` | Cấm `as T`, trừ `as const`, `as unknown`, `as unknown as T`. | `const c = {} as ICfg;` | `const c: ICfg = {};` |
-| `only-one/object-key-order` | `src/**/*.{ts,tsx}` | Xếp key object `>= 3` keys: shorthand → thường → nested/fn (autofix). | `{ fn: () => 1, age: 2, id }` | `{ id, age: 2, fn: () => 1 }` |
+| `only-one/object-key-order` | `src/**/*.{ts,tsx}` | Xếp key object `>= 3` keys: shorthand → thường → nested/fn; bỏ qua `return {}` trong page hooks `use*.ts` (autofix). | `{ fn: () => 1, age: 2, id }` | `{ id, age: 2, fn: () => 1 }` |
 | `only-one/no-inline-object-type` | `**/*.{ts,tsx}` | Cấm object type inline; tách thành `type`/`interface`. | `function f(p: { id: string }) {}` | `type IP = { id: string }; function f(p: IP) {}` |
 | `only-one/no-type-alias` | `**/*.{ts,tsx}` | Cấm alias trực tiếp `type A = B` (trừ `*Props`). | `type IUserRow = IUser;` | `const rows: IUser[] = [];` |
@@ -74,3 +74,11 @@ Danh sách chuẩn **38 standalone ESLint v9 rules** phân theo **6 nhóm thư mục** (
 | Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
 | :--- | :--- | :--- | :--- | :--- |
 | `only-one/strict-i18n` | `**/*.{tsx,jsx}` | Cấm chữ hiển thị hardcode trong JSX; dùng hàm dịch i18n. | `<Button>Save</Button>` | `<Button>{t('common.save')}</Button>` |
+
+## 7. `presets/` (Built-in & Ecosystem Configs — 100% `error`)
+
+| Tệp preset | Nhóm stack | Nội dung chính |
+| :--- | :--- | :--- |
+| `presets/global.js` | `global` | TypeScript strictness, `eqeqeq`, `max-depth`, `max-lines`, cấm tự viết lại `lodash`, `simple-import-sort` và `import/*`. |
+| `presets/nestjs.js` | `nestjs` | Type-checked async/promise safety, `no-console`, `import/no-cycle`, cấm import `Logger` từ `@nestjs/common`. |
+| `presets/nextjs.js` | `nextjs` | `react-compiler`, `react/no-multi-comp`, `no-relative-import-paths`, FE import groups, `perfectionist/sort-jsx-props`, giới hạn 300 dòng cho `page.tsx`. |
```

### 20. `[MODIFY]` `src/core/linter/sync.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Nâng cấp động cơ đồng bộ linter sang layout 3 thư mục ngang hàng `eslint-rules/{presets, rules, custom}`, kiểm tra `missingPresetPlugins`, và tắt trùng `noDirectReturnAwait` khi bật `nestjs`.
- **Target Symbols / AST Seams**: `inspectLinterSync`, `applyLinterSync`, `generateStandaloneConfig`.
- **Invariants**: `eslint-rules/custom/` không bao giờ bị ghi đè hay xóa; tương thích ngược với `only-one/installed.json`.
- **Depends On**: `test/core/linter/sync.test.ts`, `assets/devenv/linter/manifest.json`.

> **Action**: Đồng bộ `presets/<stack>.js` + `presets/index.js` vào `eslint-rules/presets/`, copy rules vào `eslint-rules/rules/<group>/`, và xuất `presetItems` + `missingPresetPlugins` trong proposal.

```diff
--- a/src/core/linter/sync.ts
+++ b/src/core/linter/sync.ts
@@ -20,11 +20,21 @@ export interface LinterRuleManifest {
     description: string;
 }
 
+export interface LinterPresetManifest {
+    id: string;
+    group: LinterGroup;
+    file: string;
+    version: string;
+    requiredPlugins: string[];
+    description: string;
+}
+
 export interface LinterManifest {
     schemaVersion: number;
     pluginName: string;
     groups: LinterGroup[];
+    presets?: LinterPresetManifest[];
     rules: LinterRuleManifest[];
 }
 
@@ -61,6 +71,12 @@ export interface UntrackedLocalRule {
     basename: string;
 }
 
+export interface MissingPresetPlugin {
+    preset: LinterGroup;
+    file: string;
+    missing: string[];
+}
+
 export interface LinterSyncProposal {
     projectDir: string;
     targetDir: string;
@@ -73,6 +89,8 @@ export interface LinterSyncProposal {
     eslintConfigFile?: string;
     parserWarning?: string;
     items: LinterSyncItem[];
+    presetItems: LinterPresetManifest[];
+    missingPresetPlugins: MissingPresetPlugin[];
     untrackedLocalRules: UntrackedLocalRule[];
     hasCustomConfig: boolean;
 }
@@ -88,6 +106,8 @@ export interface LinterSyncResult {
 
 const CUSTOM_DIR_NAME = 'custom';
 const CUSTOM_CONFIG_FILENAME = 'index.mjs';
+const PRESETS_DIR_NAME = 'presets';
+const RULES_DIR_NAME = 'rules';
 
 function isCustomRuleIdOrPath(value: string): boolean {
@@ -143,6 +163,8 @@ async function scanUntrackedLocalRules(
             const relFromTarget = path.relative(rootDir, fullPath).replace(/\\/g, '/');
 
             if (relFromTarget === 'only-one.config.mjs') continue;
+
+            if (relFromTarget === `${PRESETS_DIR_NAME}/index.js`) continue;
 
             if (relFromTarget === `${CUSTOM_DIR_NAME}/${CUSTOM_CONFIG_FILENAME}`) {
@@ -225,6 +247,16 @@ export async function detectProjectStacks(projectDir: string): Promise<DetectedS
     return { stacks, hasEslint, eslintVersion, eslintWarning, hasTypeScript, hasTypeScriptParser, eslintConfigFile, parserWarning };
 }
 
+async function readProjectDeps(projectDir: string): Promise<Record<string, string>> {
+    try {
+        const pkgRaw = await fs.readFile(path.join(projectDir, 'package.json'), 'utf-8');
+        const pkg = JSON.parse(pkgRaw) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
+
+        return { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
+    } catch {
+        return {};
+    }
+}
+
 export async function inspectLinterSync(projectDir: string, options: LinterSyncOptions = {}): Promise<LinterSyncProposal> {
     const { manifest } = await loadLinterManifest();
     const detected = await detectProjectStacks(projectDir);
@@ -233,16 +265,30 @@ export async function inspectLinterSync(projectDir: string, options: LinterSyncO
     const lockfile = await readInstalledLockfile(projectDir);
     const installed = lockfile.installed.linter ?? {};
     const targetDir = options.targetDir ?? 'eslint-rules';
+    const projectDeps = await readProjectDeps(projectDir);
 
     const items: LinterSyncItem[] = [];
     const activeIds = new Set<string>();
     const managedRelPaths = new Set<string>();
+    const presetItems: LinterPresetManifest[] = [];
+    const missingPresetPlugins: MissingPresetPlugin[] = [];
+
+    for (const preset of manifest.presets ?? []) {
+        if (!selectedSet.has(preset.group)) continue;
+
+        presetItems.push(preset);
+        managedRelPaths.add(path.join(targetDir, PRESETS_DIR_NAME, preset.file).replace(/\\/g, '/'));
+        const missing = preset.requiredPlugins.filter((pkg) => !(pkg in projectDeps));
+
+        if (missing.length > 0) {
+            missingPresetPlugins.push({ preset: preset.group, file: preset.file, missing });
+        }
+    }
 
     for (const rule of manifest.rules) {
         if (!selectedSet.has(rule.group)) continue;
 
         activeIds.add(rule.id);
-        managedRelPaths.add(path.join(targetDir, rule.file).replace(/\\/g, '/'));
+        managedRelPaths.add(path.join(targetDir, RULES_DIR_NAME, rule.file).replace(/\\/g, '/'));
         const current = installed[rule.id];
         const severity = options.severity ?? rule.defaultSeverity;
@@ -308,22 +354,32 @@ export async function inspectLinterSync(projectDir: string, options: LinterSyncO
         eslintConfigFile: detected.eslintConfigFile,
         parserWarning: detected.parserWarning,
         items,
+        presetItems,
+        missingPresetPlugins,
         untrackedLocalRules,
         hasCustomConfig,
     };
 }
 
-function generateStandaloneConfig(pluginName: string, rules: Array<{ manifest: LinterRuleManifest; severity: LinterSeverity }>): string {
-    const imports = rules.map((r) => `import ${r.manifest.exportName} from './${r.manifest.file}';`).join('\n');
+function generateStandaloneConfig(
+    pluginName: string,
+    rules: Array<{ manifest: LinterRuleManifest; severity: LinterSeverity }>,
+    selectedStacks: LinterGroup[],
+): string {
+    const hasNestJs = selectedStacks.includes('nestjs');
+    const imports = rules.map((r) => `import ${r.manifest.exportName} from './${RULES_DIR_NAME}/${r.manifest.file}';`).join('\n');
     const pluginEntries = rules.map((r) => `            '${r.manifest.ruleName}': ${r.manifest.exportName},`).join('\n');
     const ruleConfigs = rules
-        .map(
-            (r) =>
-                `    {\n        files: ${JSON.stringify(r.manifest.files)},\n        rules: { '${pluginName}/${r.manifest.ruleName}': '${r.severity}' },\n    },`,
-        )
+        .map((r) => {
+            const ruleValue =
+                hasNestJs && r.manifest.ruleName === 'async-safety'
+                    ? `['${r.severity}', { noDirectReturnAwait: false }]`
+                    : `'${r.severity}'`;
+
+            return `    {\n        files: ${JSON.stringify(r.manifest.files)},\n        rules: { '${pluginName}/${r.manifest.ruleName}': ${ruleValue} },\n    },`;
+        })
         .join('\n');
 
     return `${imports}\n\nexport const onlyOnePlugin = {\n    rules: {\n${pluginEntries}\n    },\n};\n\nexport default [\n    {\n        plugins: { '${pluginName}': onlyOnePlugin },\n    },\n${ruleConfigs}\n];\n`;
 }
@@ -347,16 +403,31 @@ export async function applyLinterSync(projectDir: string, options: LinterSyncOpt
         activeRules.push({ manifest: rule, severity: item.severity });
 
         const srcFile = path.join(assetsDir, 'rules', rule.file);
-        const destFile = path.join(destRoot, rule.file);
+        const destFile = path.join(destRoot, RULES_DIR_NAME, rule.file);
         await fs.mkdir(path.dirname(destFile), { recursive: true });
         await fs.copyFile(srcFile, destFile);
-        const relFile = path.join(proposal.targetDir, rule.file).replace(/\\/g, '/');
+        const relFile = path.join(proposal.targetDir, RULES_DIR_NAME, rule.file).replace(/\\/g, '/');
         copiedFiles.push(relFile);
         lockEntries.push({ type: 'linter', id: rule.id, version: rule.version, files: [relFile] });
     }
 
+    if (proposal.presetItems.length > 0) {
+        const presetsDestDir = path.join(destRoot, PRESETS_DIR_NAME);
+        await fs.mkdir(presetsDestDir, { recursive: true });
+
+        for (const preset of proposal.presetItems) {
+            const srcPreset = path.join(assetsDir, PRESETS_DIR_NAME, preset.file);
+            const destPreset = path.join(presetsDestDir, preset.file);
+            await fs.copyFile(srcPreset, destPreset);
+            copiedFiles.push(path.join(proposal.targetDir, PRESETS_DIR_NAME, preset.file).replace(/\\/g, '/'));
+        }
+
+        await fs.copyFile(path.join(assetsDir, PRESETS_DIR_NAME, 'index.js'), path.join(presetsDestDir, 'index.js'));
+        copiedFiles.push(path.join(proposal.targetDir, PRESETS_DIR_NAME, 'index.js').replace(/\\/g, '/'));
+    }
+
     const configPath = path.join(destRoot, 'only-one.config.mjs');
-    await fs.writeFile(configPath, generateStandaloneConfig(manifest.pluginName, activeRules), 'utf-8');
+    await fs.writeFile(configPath, generateStandaloneConfig(manifest.pluginName, activeRules, proposal.selectedStacks), 'utf-8');
     await recordInstalledAssetsBatch(projectDir, lockEntries, false);
```

### 21. `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Cập nhật quy trình `/only-one-eslint-setup` để hiển thị `presetItems`, cảnh báo `missingPresetPlugins`, đồng bộ 3 thư mục `eslint-rules/{presets, rules, custom}` và mẫu `eslint.config.mjs` chỉ làm nhiệm vụ `import`.
- **Target Symbols / AST Seams**: `Step 1`, `Step 2`, `Step 3`.
- **Invariants**: Giữ nguyên Proposal-First Approval Gate và báo cáo Tiếng Việt gom nhóm.
- **Depends On**: `src/core/linter/sync.ts`.

> **Action**: Bổ sung hướng dẫn đọc `presetItems`/`missingPresetPlugins` và mẫu `eslint.config.mjs` import-only trong `SKILL.md`.

```diff
--- a/assets/agents/skills/only-one-eslint-setup/SKILL.md
+++ b/assets/agents/skills/only-one-eslint-setup/SKILL.md
@@ -22,7 +22,7 @@ NEVER copy ESLint rules or edit `eslint.config.*` before presenting a `[ADD]`/`[
    ```bash
    only-one setup --linter --dry-run --json
    ```
-2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, `items`, `untrackedLocalRules`, and `hasCustomConfig`.
+2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, `presetItems`, `missingPresetPlugins`, `items`, `untrackedLocalRules`, and `hasCustomConfig`.
 3. **Audit & Classify Existing Local Rules** (when `untrackedLocalRules` is non-empty):
@@ -55,6 +55,11 @@ Present the Vietnamese grouped proposal report below. Put every ESLint rule on 1
 #### 📦 Chuẩn hóa & Phân loại Rule địa phương hiện có (`M` mục — ẩn nếu `0`)
 | File hiện tại | Hướng xử lý | Đích đến | Lý do |
 | :--- | :--- | :--- | :--- |
 | `<relativePath>` | `<🔄 Thay bằng CLI \| 📦 Về custom/ & ESM \| 🌱 Đề xuất gom CLI>` | `<cli-rule \| eslint-rules/custom/...>` | `<Lý do ngắn Tiếng Việt>` |
+
+#### 🧩 Presets & Plugin phụ thuộc (`presetItems` — ẩn cảnh báo nếu đủ plugin)
+| Preset | Nhóm | Plugin còn thiếu trong `package.json` |
+| :--- | :--- | :--- |
+| `eslint-rules/presets/<file>` | `<group>` | `<Đủ plugin \| danh sách gói cần cài thêm>` |
 
 <details>
 <summary>⚪ Giữ nguyên (W rule — bấm để xem)</summary>
@@ -77,7 +82,7 @@ Present the Vietnamese grouped proposal report below. Put every ESLint rule on 1
 2. Execute approved local rule migrations:
    - Move approved business rules into `eslint-rules/custom/`, normalize to Standalone ESM (zero internal file imports), and register in `eslint-rules/custom/index.mjs`.
    - Remove legacy duplicate local rule files only when explicitly approved as replaced by CLI rules.
-3. If `eslint.config.*` does not yet spread `./eslint-rules/only-one.config.mjs` and `./eslint-rules/custom/index.mjs`, show a minimal import/spread diff and apply after confirmation.
+3. Propose an import-only `eslint.config.mjs` (importing only `./eslint-rules/presets/index.js`, `./eslint-rules/only-one.config.mjs`, and `./eslint-rules/custom/index.mjs`) and apply only after confirmation.
 4. Verify with `npx eslint` on a targeted sample và xuất báo cáo kết quả bằng Tiếng Việt (số rule CLI đã xóa/sửa/thêm và số rule địa phương đã chuẩn hóa, mỗi mục 1 dòng riêng).
```

### 22. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Bump semver cho `only-one-eslint-setup` theo quy tắc `CORE-004`.
- **Target Symbols / AST Seams**: `SKILLS` (`only-one-eslint-setup`).
- **Invariants**: Tuân thủ `test/core/assets/version-gate.test.ts`.
- **Depends On**: `assets/agents/skills/only-one-eslint-setup/SKILL.md`.

> **Action**: Nâng version `only-one-eslint-setup` từ `0.0.2` lên `0.0.3`.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -413,7 +413,7 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-eslint-setup',
-        version: '0.0.2',
+        version: '0.0.3',
         description:
             'Agent-First ESLint v9 setup skill syncing 6 stack-grouped CLI rules and normalizing project rules into custom/ with a proposal approval gate.',
         sourceType: 'local',
```

### 23. `[NEW]` `eslint-rules/custom/index.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Đóng gói toàn bộ cấu hình base, ignores, và boundary `/src/core/` của riêng repo `only-one-cli` (tái sử dụng rule từ `assets/devenv/linter/`) để tệp `eslint.config.mjs` ở gốc chỉ làm nhiệm vụ `import`.
- **Target Symbols / AST Seams**: `default` Flat Config array.
- **Invariants**: Không chứa `'warn'`; giữ nguyên ranh giới `/src/core/` (`CORE-008`) và vượt qua `npm run lint`.
- **Depends On**: `assets/devenv/linter/index.js`, `assets/devenv/linter/presets/global.js`.

> **Action**: Tạo `eslint-rules/custom/index.mjs` cho repo `only-one-cli`.

```diff
--- /dev/null
+++ b/eslint-rules/custom/index.mjs
@@ -0,0 +1,52 @@
+import js from '@eslint/js';
+import eslintConfigPrettier from 'eslint-config-prettier';
+import simpleImportSort from 'eslint-plugin-simple-import-sort';
+import tseslint from 'typescript-eslint';
+
+import customRulesPlugin from '../../assets/devenv/linter/index.js';
+import { codeQualityRules, importsRules, typescriptStyleRules } from '../../assets/devenv/linter/presets/global.js';
+
+export default tseslint.config(
+    {
+        ignores: [
+            'dist/**',
+            'coverage/**',
+            'node_modules/**',
+            '.agents/**',
+            'assets/**',
+            'scripts/**',
+            'eslint-rules/**',
+            '*.config.js',
+            '*.config.mjs',
+        ],
+    },
+    js.configs.recommended,
+    ...tseslint.configs.recommended,
+    {
+        files: ['src/**/*.ts', 'test/**/*.ts'],
+        plugins: {
+            'only-one': customRulesPlugin,
+            'simple-import-sort': simpleImportSort,
+        },
+        rules: {
+            'no-empty': typescriptStyleRules['no-empty'],
+            '@typescript-eslint/no-unused-expressions': typescriptStyleRules['@typescript-eslint/no-unused-expressions'],
+            '@typescript-eslint/no-unused-vars': typescriptStyleRules['@typescript-eslint/no-unused-vars'],
+            '@typescript-eslint/consistent-type-imports': typescriptStyleRules['@typescript-eslint/consistent-type-imports'],
+            'simple-import-sort/imports': importsRules['simple-import-sort/imports'],
+            'simple-import-sort/exports': importsRules['simple-import-sort/exports'],
+            'max-lines': codeQualityRules['max-lines'],
+            'only-one/async-safety': 'error',
+            'only-one/interface-member-ordering': 'error',
+            'only-one/architectural-boundaries': [
+                'error',
+                {
+                    allowTypeImports: true,
+                    boundaries: [{ layer: '/src/core/', cannotImportFrom: ['/src/commands/', '/src/cli/', '@/commands', '@/cli'] }],
+                },
+            ],
+        },
+    },
+    eslintConfigPrettier,
+);
```

### 24. `[MODIFY]` `eslint.config.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Rút gọn tệp `eslint.config.mjs` ở gốc repo `only-one-cli` về đúng khuôn import-only.
- **Target Symbols / AST Seams**: `default` export.
- **Invariants**: Không viết bất kỳ rule thủ công nào trong `eslint.config.mjs`.
- **Depends On**: `eslint-rules/custom/index.mjs`.

> **Action**: Thay thế toàn bộ 114 dòng viết tay trong `eslint.config.mjs` bằng 3 dòng import & export mảng.

```diff
--- a/eslint.config.mjs
+++ b/eslint.config.mjs
@@ -1,114 +1,5 @@
-import js from '@eslint/js';
-import tseslint from 'typescript-eslint';
-import eslintConfigPrettier from 'eslint-config-prettier';
-import simpleImportSort from 'eslint-plugin-simple-import-sort';
-import customRulesPlugin from './eslint-rules/index.js';
+import cliConfig from './eslint-rules/custom/index.mjs';
 
-export default tseslint.config(
-    ...
-    eslintConfigPrettier,
-);
+export default [
+    ...cliConfig,
+];
```
