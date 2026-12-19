---
status: done
slug: linter-readmes-showcase-and-stack-combos
created_at: 2026-12-19T08:13:00.000Z
started_at: 2026-12-19
completed_at: 2026-12-19
pr_url: ~
branch: ~
apply_mode: current-branch
---

# Plan: Linter Presets/Rules READMEs, Full Code Showcase, and Stack Combos

> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/linter-readmes-showcase-and-stack-combos` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── assets/
│   ├── README.md                                  (KHÔNG sửa — tài liệu tổng quan assets/)
│   ├── devenv/
│   │   └── linter/
│   │       ├── combos.json                        [NEW] 4 combo chính + 4 add-on combos (SSOT định tuyến stack)
│   │       ├── README.md                          [MODIFY] Chỉ chứa code mẫu tổng thể khi áp toàn bộ rule
│   │       ├── presets/
│   │       │   └── README.md                      [NEW] 1 file mô tả 8 presets (bảng + code mẫu có comment)
│   │       └── rules/
│   │           └── README.md                      [NEW] 1 file mô tả 9 nhóm / 40 rules (bảng + code mẫu có comment)
│   └── agents/
│       └── skills/
│           ├── index.ts                           [MODIFY] Bump only-one-eslint-setup (0.0.4 → 0.0.5)
│           └── only-one-eslint-setup/SKILL.md     [MODIFY] Tham chiếu combos.json khi nhận diện repo
└── test/
    └── core/
        └── linter/
            └── combos.test.ts                     [NEW] Kiểm tra chéo combos.json với manifest.json
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Manifest SSOT | `assets/devenv/linter/manifest.json:1` | Preset ID dạng `presets/<name>`, rule ID dạng `<group>/<rule>` |
| Preset/Rule Test | `test/core/linter/presets-and-ssot.test.ts:5` | Import JSON với `with { type: 'json' }` |
| Skill Proposal Gate | `assets/agents/skills/only-one-eslint-setup/SKILL.md:20` | Giữ nguyên Proposal-First Approval Gate và Tiếng Việt |

## Section 2. Story Board (User Journey & Feature Scenarios)

```mermaid
flowchart LR
    subgraph LinterDocs ["assets/devenv/linter/"]
        PR["presets/README.md"]
        RR["rules/README.md"]
        LR["README.md (Full Code Showcase)"]
    end

    subgraph Combos ["Stack Combo Routing"]
        CJ["combos.json"]
        M["manifest.json"]
        T["test/core/linter/combos.test.ts"]
        SK["only-one-eslint-setup/SKILL.md"]
    end

    CJ -->|"Validated by"| T
    M -->|"Cross-checked by"| T
    SK -->|"Reads detect criteria"| CJ
```

### Story 1: Bộ tài liệu 3 tầng cho Linter (`presets/`, `rules/`, showcase) [NEW|MODIFY]
- **User Story**: As a developer, I want separate READMEs in `presets/` and `rules/` with commented code examples, plus a clean code showcase in `assets/devenv/linter/README.md`, so that I understand every rule's role and see the final code style immediately.
- **Before**: `assets/devenv/linter/README.md` chứa bảng dài dày đặc (thậm chí còn sót heading `global/`); `presets/` và `rules/` chưa có `README.md`.
- **After**: 3 tài liệu tách bạch rõ ràng (`presets/README.md`, `rules/README.md`, và `linter/README.md` chỉ là code mẫu hoàn chỉnh).
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Người dùng mở `presets/README.md` hoặc `rules/README.md` thấy bảng tên rule + mô tả + code mẫu có comment; mở `linter/README.md` thấy code mẫu hoàn chỉnh.
    - *Serving Files*:
      - `[NEW]` `assets/devenv/linter/presets/README.md`
      - `[NEW]` `assets/devenv/linter/rules/README.md`
      - `[MODIFY]` `assets/devenv/linter/README.md`

```mermaid
flowchart LR
    OLD["linter/README.md (Bảng cũ lẫn global/)"] -->|"Tách rõ vai trò"| A["presets/README.md (8 presets + comment)"]
    OLD --> B["rules/README.md (9 nhóm / 40 rules + comment)"]
    OLD --> C["linter/README.md (Code mẫu tổng thể)"]
```

### Story 2: Chuẩn hóa Linter Combos & tích hợp vào `/only-one-eslint-setup` [NEW|MODIFY]
- **User Story**: As an AI agent running `/only-one-eslint-setup`, I want a structured `combos.json` describing detection signals, presets, and rules per stack so that I select the exact right linter set for Next.js, React SPA, NestJS, and TypeScript repos.
- **Before**: Quy tắc ánh xạ stack nằm dạng văn xuôi trong `SKILL.md`, không có test đối chiếu với `manifest.json`.
- **After**: `combos.json` làm SSOT định tuyến (4 combo chính + 4 add-on combos), có unit test kiểm tra 100% ID hợp lệ.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: `combos.test.ts` xác nhận mọi preset/rule ID trong `combos.json` đều tồn tại trong `manifest.json`.
  - *Scenario 2 (Edge Case)*: `tests-vitest` chỉ chứa `rules/tests/*` và **không** chứa `presets/jest`.
    - *Serving Files*:
      - `[NEW]` `test/core/linter/combos.test.ts`
      - `[NEW]` `assets/devenv/linter/combos.json`
      - `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`
      - `[MODIFY]` `assets/agents/skills/index.ts`

```mermaid
flowchart LR
    PKG["package.json + src/"] -->|"Match criteria"| CJ["combos.json"]
    CJ -->|"4 Main + 4 Add-on"| P["Exact presets + rules"]
    P -->|"Proposal Gate"| U["User Approval"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-5` | Story 2 | `defines 4 main combos and 4 addon combos with zero global references` | Đọc `combos.json` | Đúng 4 main (`nextjs-app`, `reactjs-spa`, `nestjs-api`, `typescript-lib`) và 4 addon (`design-system`, `tests-jest`, `tests-vitest`, `i18n`); không có `global` | Unit | `[x]` |
| `TC-02` | `AC-5` | Story 2 | `maps only valid preset IDs and rule groups from manifest.json` | Đối chiếu `combos.json` ↔ `manifest.json` | 100% `presets[]` khớp `manifest.presets[].id`; 100% `ruleGroups[]` khớp `manifest.groups` | Unit | `[x]` |
| `TC-03` | `AC-5` | Story 2 | `never attaches presets/jest to tests-vitest addon` | Kiểm tra combo `tests-vitest` | `presets` không chứa `'presets/jest'`, `excludePresets` chứa `'presets/jest'` | Unit | `[x]` |

> **Evidence**: [evidence.md](file:///D:/Sources/PERSONAL/only-one-cli/only-one/tasks/202612191509-linter-readmes-showcase-and-stack-combos/evidence.md)

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Kiểm tra toàn bộ test linter và version gate
- **Lệnh chạy thử**: `npx vitest run test/core/linter/combos.test.ts test/core/linter/presets-and-ssot.test.ts test/core/assets/version-gate.test.ts`
- **Kết quả kỳ vọng**: Exit code `0`, 100% tests PASS.

### Automated Test Execution Commands
- `npx vitest run test/core/linter/ test/core/assets/version-gate.test.ts`
- `npm run lint && npm run build`

## Section 4. File Changes

### 1. `[NEW]` `test/core/linter/combos.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Xác thực tính toàn vẹn giữa `assets/devenv/linter/combos.json` và `assets/devenv/linter/manifest.json`.
- **Target Symbols / AST Seams**: `describe('Linter Stack Combos')`.
- **Invariants**: Zero `global` references; 100% preset IDs và ruleGroups tồn tại trong `manifest.json`; `tests-vitest` không gắn `presets/jest`.
- **Depends On**: None.

> **Action**: Thêm bộ test đối chiếu chéo `combos.json` với `manifest.json`.

**Test Matrix**
- [ ] Happy Path: Đủ 4 main combos và 4 add-on combos; mọi preset/rule ID đều hợp lệ.
- [ ] Boundary / Edge Cases: `tests-vitest` chặn `presets/jest`; `reactjs-spa` không kéo `presets/nextjs`.
- [ ] Failure / Error Handling: Fail ngay nếu tham chiếu preset/group không tồn tại hoặc sót `global`.

```diff
--- /dev/null
+++ b/test/core/linter/combos.test.ts
@@ -0,0 +1,51 @@
+import { describe, expect, it } from 'vitest';
+
+import combosData from '../../../assets/devenv/linter/combos.json' with { type: 'json' };
+import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
+
+describe('Linter Stack Combos', () => {
+    const validPresetIds = new Set(manifest.presets.map((p) => p.id));
+    const validGroups = new Set(manifest.groups);
+
+    it('defines 4 main combos and 4 addon combos with zero global references', () => {
+        const mainIds = combosData.combos.filter((c) => c.kind === 'main').map((c) => c.id).sort();
+        const addonIds = combosData.combos.filter((c) => c.kind === 'addon').map((c) => c.id).sort();
+
+        expect(mainIds).toEqual(['nestjs-api', 'nextjs-app', 'reactjs-spa', 'typescript-lib']);
+        expect(addonIds).toEqual(['design-system', 'i18n', 'tests-jest', 'tests-vitest']);
+        expect(JSON.stringify(combosData)).not.toContain('global');
+    });
+
+    it('maps only valid preset IDs and rule groups from manifest.json', () => {
+        for (const combo of combosData.combos) {
+            expect(combo.detect).toBeDefined();
+
+            for (const presetId of combo.presets) {
+                expect(validPresetIds.has(presetId), `${combo.id}: unknown preset ${presetId}`).toBe(true);
+            }
+
+            for (const group of combo.ruleGroups) {
+                expect(validGroups.has(group), `${combo.id}: unknown rule group ${group}`).toBe(true);
+            }
+
+            for (const excluded of combo.excludePresets ?? []) {
+                expect(validPresetIds.has(excluded), `${combo.id}: unknown excluded preset ${excluded}`).toBe(true);
+            }
+        }
+    });
+
+    it('never attaches presets/jest to tests-vitest and keeps reactjs-spa free of nextjs', () => {
+        const vitestCombo = combosData.combos.find((c) => c.id === 'tests-vitest');
+        const reactCombo = combosData.combos.find((c) => c.id === 'reactjs-spa');
+
+        expect(vitestCombo?.presets).not.toContain('presets/jest');
+        expect(vitestCombo?.excludePresets).toContain('presets/jest');
+        expect(vitestCombo?.ruleGroups).toContain('tests');
+
+        expect(reactCombo?.presets).toContain('presets/reactjs');
+        expect(reactCombo?.presets).not.toContain('presets/nextjs');
+        expect(reactCombo?.ruleGroups).not.toContain('nextjs');
+    });
+});
```

### 2. `[NEW]` `assets/devenv/linter/combos.json`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: SSOT dữ liệu định tuyến 4 combo chính + 4 add-on combos kèm tiêu chí nhận diện cho `/only-one-eslint-setup`.
- **Target Symbols / AST Seams**: `schemaVersion`, `combos[]`.
- **Invariants**: Mọi `presets`, `excludePresets`, và `ruleGroups` phải khớp tuyệt đối với `manifest.json`.
- **Depends On**: `test/core/linter/combos.test.ts`.

> **Action**: Tạo file `combos.json` chuẩn hóa điều kiện nhận diện repo và danh sách presets/ruleGroups.

```diff
--- /dev/null
+++ b/assets/devenv/linter/combos.json
@@ -0,0 +1,115 @@
+{
+  "schemaVersion": 1,
+  "combos": [
+    {
+      "id": "nextjs-app",
+      "kind": "main",
+      "description": "Next.js App Router frontend (includes ReactJS rules)",
+      "detect": {
+        "anyDeps": ["next"],
+        "requiredDirsAny": ["src/app", "app"]
+      },
+      "presets": ["presets/typescript", "presets/clean-code", "presets/imports", "presets/reactjs", "presets/nextjs"],
+      "ruleGroups": ["architecture", "typescript", "clean-code", "reactjs", "nextjs"],
+      "suggestedAddons": ["design-system", "i18n", "tests-jest", "tests-vitest"]
+    },
+    {
+      "id": "reactjs-spa",
+      "kind": "main",
+      "description": "Standalone ReactJS SPA / Vite frontend without Next.js",
+      "detect": {
+        "anyDeps": ["react"],
+        "noneDeps": ["next"]
+      },
+      "presets": ["presets/typescript", "presets/clean-code", "presets/imports", "presets/reactjs"],
+      "excludePresets": ["presets/nextjs"],
+      "ruleGroups": ["architecture", "typescript", "clean-code", "reactjs"],
+      "suggestedAddons": ["design-system", "i18n", "tests-jest", "tests-vitest"]
+    },
+    {
+      "id": "nestjs-api",
+      "kind": "main",
+      "description": "NestJS Backend API with strict layering and async safety",
+      "detect": {
+        "anyDeps": ["@nestjs/core", "@nestjs/common"]
+      },
+      "presets": ["presets/typescript", "presets/clean-code", "presets/imports", "presets/nestjs"],
+      "ruleGroups": ["architecture", "typescript", "clean-code", "nestjs"],
+      "suggestedAddons": ["tests-jest", "tests-vitest"]
+    },
+    {
+      "id": "typescript-lib",
+      "kind": "main",
+      "description": "Pure TypeScript CLI, SDK, or Node.js library",
+      "detect": {
+        "anyDeps": ["typescript"],
+        "noneDeps": ["react", "next", "@nestjs/core", "@nestjs/common"]
+      },
+      "presets": ["presets/typescript", "presets/clean-code", "presets/imports"],
+      "ruleGroups": ["architecture", "typescript", "clean-code"],
+      "suggestedAddons": ["tests-jest", "tests-vitest"]
+    },
+    {
+      "id": "design-system",
+      "kind": "addon",
+      "description": "TailwindCSS class hygiene, Antd deep-import guard, design tokens, and wrapper rules",
+      "detect": {
+        "anyDeps": ["antd", "tailwindcss"]
+      },
+      "presets": ["presets/design-system"],
+      "ruleGroups": ["design-system"],
+      "optionalRules": ["design-system/no-raw-ui-primitives", "design-system/strict-design-tokens"]
+    },
+    {
+      "id": "tests-jest",
+      "kind": "addon",
+      "description": "Jest preset + custom User Story & assertion quality rules",
+      "detect": {
+        "anyDeps": ["jest", "@jest/globals"]
+      },
+      "presets": ["presets/jest"],
+      "ruleGroups": ["tests"]
+    },
+    {
+      "id": "tests-vitest",
+      "kind": "addon",
+      "description": "Vitest test repos: custom User Story & assertion rules only (no presets/jest)",
+      "detect": {
+        "anyDeps": ["vitest"],
+        "noneDeps": ["jest", "@jest/globals"]
+      },
+      "presets": [],
+      "excludePresets": ["presets/jest"],
+      "ruleGroups": ["tests"]
+    },
+    {
+      "id": "i18n",
+      "kind": "addon",
+      "description": "Hardcoded JSX text guard for internationalized frontends",
+      "detect": {
+        "anyDeps": ["next-intl", "i18next", "react-i18next"]
+      },
+      "presets": [],
+      "ruleGroups": ["i18n"]
+    }
+  ]
+}
```

### 3. `[NEW]` `assets/devenv/linter/presets/README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tài liệu duy nhất trong `presets/` mô tả toàn bộ 8 presets (bảng rule + code mẫu có comment).
- **Target Symbols / AST Seams**: 8 preset sections (`typescript`, `clean-code`, `imports`, `reactjs`, `nextjs`, `nestjs`, `jest`, `design-system`).
- **Invariants**: Mọi tên rule khớp 100% với code trong `assets/devenv/linter/presets/*.js`.
- **Depends On**: None.

> **Action**: Tạo `assets/devenv/linter/presets/README.md` với bảng danh sách rule và ví dụ code có comment cho từng preset.

```diff
--- /dev/null
+++ b/assets/devenv/linter/presets/README.md
@@ -0,0 +1,196 @@
+# Only-One ESLint Presets Reference
+
+Bộ **8 preset cấu hình chuẩn cộng đồng (100% `'error'`)** nằm trong `eslint-rules/presets/`.
+
+## 1. `typescript.js`
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `@typescript-eslint/no-unused-vars` | Cấm biến, tham số, lỗi `catch` khai báo nhưng không dùng (bỏ qua prefix `_`). |
+| `@typescript-eslint/no-unused-expressions` | Cấm biểu thức vô nghĩa (cho phép short-circuit và ternary). |
+| `@typescript-eslint/no-explicit-any` | Cấm dùng `any` trực tiếp. |
+| `@typescript-eslint/consistent-type-imports` | Ép dùng `import type` riêng cho kiểu dữ liệu. |
+| `@typescript-eslint/naming-convention` | Interface phải ở dạng `PascalCase` và bắt đầu bằng `I`. |
+| `@typescript-eslint/no-non-null-assertion` | Cấm toán tử `!` khẳng định non-null mù. |
+| `@typescript-eslint/no-namespace` | Cấm khai báo `namespace`. |
+
+```ts
+// ✅ consistent-type-imports: tách riêng import type
+import type { UserStatus } from './user.types';
+
+// ✅ naming-convention: interface bắt đầu bằng I + PascalCase
+export interface IUserProfile {
+    id: string;
+    status: UserStatus;
+}
+
+// ✅ no-explicit-any, no-non-null-assertion, no-unused-vars (prefix _)
+export function formatUser(user: IUserProfile | null, _locale: string): string {
+    if (!user) return 'Guest';
+
+    return user.id;
+}
+```
+
+## 2. `clean-code.js`
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `eqeqeq` | Bắt buộc so sánh chặt `===` và `!==`. |
+| `no-empty` | Cấm block rỗng (cho phép `catch {}` rỗng). |
+| `no-nested-ternary` | Cấm toán tử 3 ngôi lồng nhau. |
+| `max-depth` | Giới hạn lồng control flow tối đa `3` tầng. |
+| `max-params` | Giới hạn tối đa `3` tham số mỗi hàm. |
+| `class-methods-use-this` | Method trong class phải dùng `this` (hoặc chuyển sang static/helper). |
+| `no-restricted-syntax` *(lodash guard)* | Cấm tự viết lại helper có sẵn trong `lodash` (`debounce`, `cloneDeep`, `pick`...). |
+| `sonarjs/no-identical-functions` | Cấm 2 hàm trùng logic giống hệt nhau. |
+| `sonarjs/no-collapsible-if` | Gộp `if` lồng nhau đơn giản thành 1 điều kiện. |
+| `sonarjs/no-duplicated-branches` | Cấm nhánh `if/else` có nội dung trùng hệt nhau. |
+| `sonarjs/no-small-switch` | Switch quá ít nhánh nên đổi sang `if`. |
+| `sonarjs/prefer-single-boolean-return` | Trả về trực tiếp biểu thức boolean. |
+| `complexity` / `sonarjs/cognitive-complexity` | Giới hạn độ phức tạp `≤ 15` trong `src/`. |
+| `sonarjs/no-duplicate-string` | Cấm lặp chuỗi literal `>= 5` lần trong `src/`. |
+| `max-lines` / `max-lines-per-function` | Tối đa `500` dòng/file và `120` dòng/hàm trong `src/`. |
+
+```ts
+// ✅ no-restricted-syntax: import tiện ích từ lodash thay vì tự viết lại
+import { pick } from 'lodash';
+
+// ✅ max-params (≤ 3), eqeqeq, prefer-single-boolean-return
+export function isActiveAdmin(role: string, active: boolean): boolean {
+    return role === 'admin' && active;
+}
+
+// ✅ sonarjs/no-collapsible-if & no-nested-ternary
+export function pickSummary<T extends object>(item: T, keys: Array<keyof T>): Partial<T> {
+    return pick(item, keys);
+}
+```
+
+## 3. `imports.js`
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `import/first` | Đặt toàn bộ `import` ở đầu file. |
+| `import/newline-after-import` | Chừa 1 dòng trống sau khối `import`. |
+| `import/no-duplicates` | Cấm import trùng lặp từ cùng module. |
+| `import/no-cycle` | Chặn phụ thuộc vòng (circular dependency). |
+| `simple-import-sort/imports` | Tự động xếp nhóm import: `node:` → package → `@/` → relative. |
+| `simple-import-sort/exports` | Tự động sắp xếp export. |
+
+```ts
+// ✅ Nhóm 1: Node built-in
+import path from 'node:path';
+
+// ✅ Nhóm 2: Package bên ngoài
+import { z } from 'zod';
+
+// ✅ Nhóm 3: Alias nội bộ @/
+import { loadConfig } from '@/core/config';
+
+// ✅ Nhóm 4: Relative (kèm 1 dòng trống sau khối import)
+import { formatName } from './helpers';
+
+export { formatName, loadConfig, path, z };
+```
+
+## 4. `reactjs.js`
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `react/no-multi-comp` | Mỗi file chỉ khai báo 1 React component. |
+| `react-hooks/rules-of-hooks` | Chỉ gọi Hooks ở top-level component/custom hook. |
+| `react-hooks/exhaustive-deps` | Khai báo đầy đủ dependency array của Hooks. |
+| `react-compiler/react-compiler` | Tuân thủ quy tắc tối ưu của React Compiler. |
+| `perfectionist/sort-jsx-props` | Sắp xếp JSX props ngắn → dài, nhóm `on*` handler xuống cuối. |
+
+```tsx
+// ✅ 1 component / file, props xếp ngắn → dài, handler onClick xuống cuối
+export function ActionButton({ id, label, onClick }: IActionButtonProps) {
+    return (
+        <button id={id} type="button" onClick={onClick}>
+            {label}
+        </button>
+    );
+}
+```
+
+## 5. `nextjs.js` *(kế thừa `reactjs.js`)*
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `no-relative-import-paths/no-relative-import-paths` | Dùng alias `@/` thay cho relative sâu (route `src/app/` cho phép độ sâu 2). |
+| `simple-import-sort/imports` (FE) | Xếp `react`/`next`/package → alias → relative → `.css/.scss`. |
+| `no-restricted-syntax` (`src/components/`) | Bắt buộc named export (`export const X`) trong `src/components/`. |
+| `max-lines` (`src/app/**/page.tsx`) | Giới hạn tối đa `300` dòng mỗi file `page.tsx`. |
+
+```tsx
+// ✅ Nhóm import FE: react/next → alias → relative → styles
+import { useRouter } from 'next/navigation';
+
+import { Button } from '@components';
+
+import './styles.scss';
+
+// ✅ Named export bắt buộc trong src/components/
+export const UserToolbar = () => {
+    const router = useRouter();
+
+    return <Button onClick={() => router.refresh()}>Reload</Button>;
+};
+```
+
+## 6. `nestjs.js`
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `@typescript-eslint/no-floating-promises` | Cấm bỏ quên Promise chưa `await`/`.catch()`. |
+| `@typescript-eslint/no-misused-promises` | Cấm truyền async function vào chỗ kỳ vọng void đồng bộ. |
+| `@typescript-eslint/await-thenable` | Chỉ `await` giá trị là Promise/thenable. |
+| `@typescript-eslint/return-await` | Chỉ `return await` bên trong `try/catch`. |
+| `@typescript-eslint/only-throw-error` | Chỉ `throw` đối tượng kế thừa `Error`. |
+| `no-console` | Cấm `console.log` trong backend service. |
+| `no-restricted-imports` | Cấm import `Logger` mặc định của `@nestjs/common`; dùng `LoggerService` dự án. |
+
+```ts
+// ✅ return-await chỉ dùng trong try/catch; inject LoggerService thay vì Logger mặc định
+export class UserService {
+    constructor(private readonly logger: LoggerService) {}
+
+    async loadUser(id: string): Promise<User> {
+        try {
+            return await this.repo.findById(id);
+        } catch (error) {
+            this.logger.warn(`Failed to load user ${id}`);
+            throw error;
+        }
+    }
+}
+```
+
+## 7. `jest.js` *(chỉ bật cho repo dùng Jest)*
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `jest/no-disabled-tests` | Cấm để quên `it.skip` / `describe.skip`. |
+| `jest/no-focused-tests` | Cấm để quên `it.only` / `describe.only`. |
+| `jest/no-identical-title` | Cấm trùng tên test trong cùng `describe`. |
+| `jest/valid-expect` | Đảm bảo cú pháp `expect(...)` hợp lệ kèm matcher. |
+| `jest/no-conditional-expect` | Cấm đặt `expect` bên trong `if`/`catch`. |
+| `jest/expect-expect` | Mỗi test phải có ít nhất 1 `expect`. |
+| `jest/prefer-to-be` | Ưu tiên `toBe` cho giá trị primitive. |
+| `jest/prefer-to-have-length` | Ưu tiên `toHaveLength(n)` thay cho `.length === n`. |
+
+```ts
+// ✅ prefer-to-have-length & prefer-to-be & expect-expect
+it('returns two active users', () => {
+    const users = filterActive(mockUsers);
+
+    expect(users).toHaveLength(2);
+    expect(users[0].active).toBe(true);
+});
+```
+
+## 8. `design-system.js`
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `tailwindcss/classnames-order` | Tự động xếp thứ tự class TailwindCSS chuẩn. |
+| `tailwindcss/no-contradicting-classname` | Cấm 2 class xung đột (vd `p-2 p-4`). |
+| `tailwindcss/no-custom-classname` | Cấm class lạ ngoài cấu hình Tailwind. |
+| `tailwindcss/no-arbitrary-value` | Hạn chế giá trị cứng `[13px]`, `[#fff]`; dùng token hệ thống. |
+| `no-restricted-imports` (Antd) | Cấm deep import `antd/lib/*`, `antd/es/*`. |
+
+```tsx
+// ✅ Import trực tiếp từ 'antd' và dùng token class Tailwind đúng thứ tự
+import { Card } from 'antd';
+
+export function StatCard({ title }: IStatCardProps) {
+    return <Card className="flex flex-col gap-2 rounded-lg p-4">{title}</Card>;
+}
+```
```

### 4. `[NEW]` `assets/devenv/linter/rules/README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tài liệu duy nhất trong `rules/` mô tả đủ 9 nhóm (40 custom AST rules) kèm code mẫu có comment.
- **Target Symbols / AST Seams**: 9 rule group sections (`architecture`, `typescript`, `clean-code`, `reactjs`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`).
- **Invariants**: Đủ 40 rule ID khớp tuyệt đối với `assets/devenv/linter/manifest.json`.
- **Depends On**: None.

> **Action**: Tạo `assets/devenv/linter/rules/README.md` với bảng danh sách rule và ví dụ có comment cho cả 9 nhóm.

```diff
--- /dev/null
+++ b/assets/devenv/linter/rules/README.md
@@ -0,0 +1,203 @@
+# Only-One Custom AST Rules Reference
+
+Bộ **40 custom standalone ESM rules** (mức `'error'`) phân theo **9 nhóm thư mục** trong `eslint-rules/rules/`.
+
+## 1. `architecture/` (2 rules)
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `only-one/architectural-boundaries` | Chặn import chéo sai tầng kiến trúc (domain không phụ thuộc infra). |
+| `only-one/directory-conventions` | Thư mục `constants/` phải chia subfolder; thư mục model có `index.ts`. |
+
+```ts
+// ✅ architectural-boundaries: chỉ import inward qua interface/contract
+import type { IUserRepository } from './user.repository.interface';
+
+// ✅ directory-conventions: constants đặt trong subfolder kèm barrel index.ts
+import { USER_ERRORS } from './constants';
+```
+
+## 2. `typescript/` (4 rules)
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `only-one/interface-member-ordering` | Xếp member trong `interface`/`TSTypeLiteral`: required → optional → handler, ngắn → dài (tính cả `\| null`). |
+| `only-one/no-inline-object-type` | Cấm viết object type inline ẩn danh; tách thành `interface`/`type`. |
+| `only-one/no-type-alias` | Cấm alias trực tiếp vô nghĩa (`type A = B`), trừ `*Props`. |
+| `only-one/no-type-assertion` | Cấm ép kiểu `as T` (chỉ cho `as const`, `as unknown`, `as unknown as T`). |
+
+```ts
+// ✅ interface-member-ordering: required → optional → handler, ngắn → dài
+export interface ICardConfig {
+    id: string;
+    name: string | null;
+    note?: string;
+    onClick: () => void;
+}
+
+// ✅ no-inline-object-type & no-type-assertion: dùng kiểu tường minh
+export function createCard(config: ICardConfig): ICardConfig {
+    return config;
+}
+```
+
+## 3. `clean-code/` (6 rules)
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `only-one/async-safety` | Hàm `*Async` phải được `await`; cấm `return await` ngoài `try/catch`. |
+| `only-one/max-params-interface` | Hàm vượt quá 3 tham số phải gom vào interface/DTO. |
+| `only-one/no-await-in-condition` | Cấm đặt `await` trực tiếp trong `if`/`while`/`for`/ternary. |
+| `only-one/no-plain-comments` | Cấm comment `//` thường; chỉ cho JSDoc, `TODO`, và directive. |
+| `only-one/object-key-order` | Xếp key object (`>= 3` keys): shorthand → thường → nested/function. |
+| `only-one/statement-spacing` | Cách dòng trước control/`return`; liền dòng khi biến dùng ngay hoặc `logger.*()` trước `throw`. |
+
+```ts
+/** Kiểm tra và tạo hồ sơ người dùng. */ // ✅ no-plain-comments: dùng JSDoc
+export async function createProfileAsync(input: ICreateProfileInput): Promise<IProfile> {
+    // ✅ no-await-in-condition: tách biến await trước if
+    const exists = await checkExistsAsync(input.email);
+    if (exists) {
+        this.logger.warn('Duplicate email');
+        throw new DuplicateEmailError(); // ✅ statement-spacing: liền dòng sau logger
+    }
+
+    // ✅ object-key-order: shorthand → giá trị thường → function
+    const payload = { id: input.id, active: true, onSave: () => saveProfile(input) };
+
+    return payload;
+}
+```
+
+## 4. `reactjs/` (5 rules)
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `only-one/declaration-order` | Xếp thứ tự khai báo trong React component/page hook kèm dòng trống chuẩn. |
+| `only-one/jsx-spacing` | Chừa 1 dòng trống giữa 2 khối JSX nhiều dòng liền kề. |
+| `only-one/no-manual-memo` | Cấm `useMemo`/`useCallback` thủ công (opt-in khi bật React Compiler). |
+| `only-one/no-raw-fetch-in-ui` | Cấm gọi `fetch`/`axios` trực tiếp trong UI `.tsx`. |
+| `only-one/type-conventions` | Ép `type I<Name>Props`, destructure props, cấm domain type trong `.tsx`. |
+
+```tsx
+// ✅ type-conventions: dùng I<Name>Props + destructure props
+type IUserPanelProps = {
+    userId: string;
+};
+
+export function UserPanel({ userId }: IUserPanelProps) {
+    // ✅ declaration-order: hook/state trước handler; no-raw-fetch-in-ui: gọi qua hook
+    const { data } = useUser(userId);
+
+    return (
+        <section>
+            <UserHeader
+                title={data?.name}
+            />
+
+            <UserDetails
+                userId={userId}
+            />
+        </section>
+    ); // ✅ jsx-spacing: 1 dòng trống giữa 2 khối JSX nhiều dòng
+}
+```
+
+## 5. `nextjs/` (7 rules)
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `only-one/page-file-isolation` | `page.tsx` chỉ `export default`, cấm named export thừa. |
+| `only-one/no-server-import-in-client` | Cấm `'use client'` import module server (`node:fs`, `next/headers`). |
+| `only-one/app-colocation` | Route `src/app/` chỉ chứa file Next; subfolder có `index.ts`; cấm deep import. |
+| `only-one/app-parts` | Cấm thư mục `columns/`; `index.ts` chỉ re-export; `constants/` cấm hàm. |
+| `only-one/barrel-imports` | Import shared qua alias barrel (`@components`, `@hooks`...); `@utils/server` chỉ ở server. |
+| `only-one/no-wrapper-page` | Cấm client `page.tsx` chỉ bọc duy nhất 1 component từ `./components`. |
+| `only-one/types-per-entity` | `<entity>.type.ts` chỉ export type của đúng entity đó. |
+
+```tsx
+// ✅ barrel-imports & app-colocation: import qua barrel alias & subfolder index
+import { PageShell } from '@components';
+
+import { UserTable } from './components';
+
+// ✅ page-file-isolation & no-wrapper-page: chỉ export default, không bọc 1 component rỗng
+export default function UsersPage() {
+    return (
+        <PageShell title="Users">
+            <UserTable />
+        </PageShell>
+    );
+}
+```
+
+## 6. `nestjs/` (10 rules)
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `only-one/no-db-in-controller` | Cấm controller import ORM/Entity/Repository trực tiếp. |
+| `only-one/no-http-in-service` | Cấm service import decorator HTTP/Swagger (`Body`, `Query`...). |
+| `only-one/no-types-in-service` | Cấm khai báo top-level `type`, `interface`, biến, `enum` trong file implementation. |
+| `only-one/no-db-coupling-in-dto` | Cấm DTO import ORM, entity, repository hoặc service. |
+| `only-one/no-hardcoded-exception-string` | Cấm chuỗi cứng trong `*Exception`; dùng constant lỗi chuẩn. |
+| `only-one/no-entity-in-shared` | Cấm `shared/` import feature `modules/` (trừ `modules/*/constants/`). |
+| `only-one/class-member-ordering` | Xếp thứ tự DI, cột Entity và 6 nhóm method (`public` → `protected` → `private`). |
+| `only-one/controller-response` | Cấm trả object literal thô hoặc tự bọc envelope trong controller. |
+| `only-one/controller-structure` | Xếp thứ tự endpoint (`Get` → `Delete`) và dùng custom REST decorators. |
+| `only-one/dto-layout` | DTO đặt trong `requests/` hoặc `responses/`; response DTO có optional constructor. |
+
+```ts
+// ✅ controller-structure, no-db-in-controller, controller-response
+@Controller('users')
+export class UsersController {
+    constructor(private readonly usersService: UsersService) {}
+
+    @Get(':id')
+    findOne(@Param('id') id: string): Promise<UserResponseDto> {
+        return this.usersService.findOne(id);
+    }
+}
+```
+
+## 7. `tests/` (3 rules)
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `only-one/no-trivial-assertions` | Cấm assertion mơ hồ (`toBeDefined`, `toBeTruthy`, `toBe(true)`...). |
+| `only-one/tests-folder-layout` | Chỉ cho đặt `_tests/` dưới các thư mục logic được cấu hình. |
+| `only-one/user-story-structure` | Ép prefix User Story / Given-When-Then trong `describe` và đủ nhóm kịch bản (`happy`/`error`). |
+
+```ts
+// ✅ user-story-structure: prefix US-xx + đủ nhóm happy & error
+describe('US-01: User authentication', () => {
+    it('returns access token on valid credentials', () => {
+        const result = login({ email: 'a@b.com', password: 'secret' });
+        expect(result.token).toBe('jwt-token'); // ✅ no-trivial-assertions: assert giá trị cụ thể
+    });
+
+    it('throws error on invalid password', () => {
+        expect(() => login({ email: 'a@b.com', password: 'wrong' })).toThrow('INVALID_CREDENTIALS');
+    });
+});
+```
+
+## 8. `design-system/` (2 rules)
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `only-one/no-raw-ui-primitives` | Chặn import trực tiếp component thô đã cấu hình (vd `Form`, `Table` từ `antd`) để dùng wrapper dự án. |
+| `only-one/strict-design-tokens` | Cấm mã màu hex cứng; dùng CSS var hoặc design token. |
+
+```tsx
+// ✅ no-raw-ui-primitives: dùng CustomForm thay cho Form thô của antd
+import { CustomForm } from '@components';
+
+// ✅ strict-design-tokens: dùng CSS variable thay vì '#1677ff'
+export const brandStyle = { color: 'var(--color-primary)' };
+```
+
+## 9. `i18n/` (1 rule)
+| Tên rule | Mô tả làm gì |
+| :--- | :--- |
+| `only-one/strict-i18n` | Cấm chữ hiển thị hardcode trong JSX; dùng hàm dịch i18n. |
+
+```tsx
+// ✅ strict-i18n: toàn bộ text hiển thị đi qua t(...)
+export function SaveButton({ t }: ISaveButtonProps) {
+    return <button type="submit">{t('common.save')}</button>;
+}
+```
```

### 5. `[MODIFY]` `assets/devenv/linter/README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Chuyển `assets/devenv/linter/README.md` thành tài liệu chỉ trình diễn các đoạn code mẫu chuẩn khi áp dụng toàn bộ rule.
- **Target Symbols / AST Seams**: Toàn bộ nội dung README.
- **Invariants**: Không đụng vào `assets/README.md`; dẫn liên kết sang `presets/README.md`, `rules/README.md`, và `combos.json`.
- **Depends On**: `assets/devenv/linter/presets/README.md`, `assets/devenv/linter/rules/README.md`, `assets/devenv/linter/combos.json`.

> **Action**: Thay thế bảng dài cũ bằng các cặp code mẫu đối chiếu **❌ Trước (không áp dụng rule)** và **✅ Sau (áp dụng toàn bộ rule)** rõ ràng khác biệt.

```diff
--- a/assets/devenv/linter/README.md
+++ b/assets/devenv/linter/README.md
@@ -1,91 +1,196 @@
-# Only-One ESLint Rules Reference
+# Only-One ESLint — Before / After Code Showcase
 
-Danh sách chuẩn **40 standalone ESLint v9 rules** phân theo **9 nhóm thư mục** (`architecture/`, `typescript/`, `clean-code/`, `reactjs/`, `nextjs/`, `nestjs/`, `tests/`, `design-system/`, `i18n/`) và **8 presets** (`typescript`, `clean-code`, `imports`, `reactjs`, `nextjs`, `nestjs`, `jest`, `design-system`).
+So sánh trực quan code **trước** và **sau** khi áp dụng đầy đủ bộ rule `only-one`.
+Chi tiết từng rule xem tại [presets/README.md](presets/README.md), [rules/README.md](rules/README.md) và [combos.json](combos.json).
 
-> **Ghi chú tương thích**:
-> - `only-one/statement-spacing` thay thế hoàn toàn `padding-line-between-statements` và `no-blank-line-after-declaration` (nhường top-level `.tsx` & `use*.ts` cho `declaration-order`).
-> - `only-one/async-safety` hỗ trợ `{ noDirectReturnAwait: false }` khi dùng cùng `@typescript-eslint/return-await` ở NestJS.
-> - `only-one/no-manual-memo` thuộc preset opt-in `react-compiler` (chỉ bật cho dự án dùng React Compiler).
+## 1. TypeScript & Clean Code
+### ❌ Không áp dụng rule
+```ts
+import { UserProfile } from './interfaces';
 
-## 1. `global/` (12 rules)
+// hàm lấy tóm tắt user
+export function buildUserSummary(user: any, a: string, b: number, c: boolean) {
+    const pick = (obj: any, keys: string[]) => obj;
+    if (user == null) return null;
+    const res = pick(user, ['id', 'email', 'role']) as UserProfile;
+    return res;
+}
+```
 
-| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
-| :--- | :--- | :--- | :--- | :--- |
-| `only-one/architectural-boundaries` | `**/*.{ts,tsx,js,jsx}` | Chặn import chéo layer sai quy tắc. | `import { Repo } from '../infra/repo'` | `import { IRepo } from './repo.interface'` |
-| `only-one/async-safety` | `**/*.{ts,tsx,js,jsx}` | `*Async` phải `await`; cấm `return await` ngoài `try/catch`. | `return await load();` | `const res = await load(); return res;` |
-| `only-one/directory-conventions` | `**/*.{ts,tsx}` | `constants/` chia subfolder; thư mục model có `index.ts`. | `constants/auth-error.ts` | `constants/errors/auth-error.ts` + `index.ts` |
-| `only-one/interface-member-ordering` | `**/*.{ts,tsx}` | Sắp xếp cả `interface` và `TSTypeLiteral`: required → optional → handler, ngắn → dài (tính cả `\| null`, `\| undefined`). | `type A = { name: string \| null; id: string; }` | `type A = { id: string; name: string \| null; }` |
-| `only-one/max-params-interface` | `**/*.{ts,tsx}` | Tối đa 3 params; nhiều hơn gom vào interface/DTO. | `function create(a, b, c, d) {}` | `function create(p: ICreateDto) {}` |
-| `only-one/no-await-in-condition` | `src/**/*.{ts,tsx}` | Cấm `await` trực tiếp trong `if`/`while`/`for`/ternary (autofix). | `if (await isValid()) {}` | `const ok = await isValid(); if (ok) {}` |
-| `only-one/statement-spacing` | `src/**/*.{ts,tsx}` | SSOT khoảng cách câu lệnh: cách dòng trước `return`/control block, liền dòng khi `const/let` dùng ngay hoặc `logger.*()` trước `throw` (autofix). | `logger.warn('x');\n\nthrow err;` | `logger.warn('x');\nthrow err;` |
-| `only-one/no-plain-comments` | `src/**/*.{ts,tsx}` | Cấm comment thường; chỉ cho JSDoc, `TODO`, directive (autofix). | `// lấy user` | `/** Lấy user */` |
-| `only-one/no-type-assertion` | `src/**/*.{ts,tsx}` | Cấm `as T`, trừ `as const`, `as unknown`, `as unknown as T`. | `const c = {} as ICfg;` | `const c: ICfg = {};` |
-| `only-one/object-key-order` | `src/**/*.{ts,tsx}` | Xếp key object `>= 3` keys: shorthand → thường → nested/fn; bỏ qua `return {}` trong page hooks `use*.ts` (autofix). | `{ fn: () => 1, age: 2, id }` | `{ id, age: 2, fn: () => 1 }` |
-| `only-one/no-inline-object-type` | `**/*.{ts,tsx}` | Cấm object type inline; tách thành `type`/`interface`. | `function f(p: { id: string }) {}` | `type IP = { id: string }; function f(p: IP) {}` |
-| `only-one/no-type-alias` | `**/*.{ts,tsx}` | Cấm alias trực tiếp `type A = B` (trừ `*Props`). | `type IUserRow = IUser;` | `const rows: IUser[] = [];` |
+### ✅ Đã áp dụng rule
+```ts
+import { pick } from 'lodash';
 
-## 2. `nextjs/` (12 rules)
+import type { IUserProfile } from './interfaces';
 
-| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
-| :--- | :--- | :--- | :--- | :--- |
-| `only-one/page-file-isolation` | `**/page.{ts,tsx,js,jsx}` | `page.tsx` chỉ `export default`, cấm named export thừa. | `export const COLS = [];` | `export default Page;` |
-| `only-one/declaration-order` | `src/app/**/hooks/use*.ts`, `src/**/*.tsx` | Ép thứ tự khai báo trong Component & Page Hook + autofix dòng trống. | `const fn = () => {}; const [x] = useState();` | `const [x] = useState();\n\nconst fn = () => {};` |
-| `only-one/type-conventions` | `**/*.tsx`, `**/types/**/*.ts` | `type I<Name>Props`, destructure props, cấm domain type trong `.tsx`. | `interface CardProps {}` / `(p: ICardProps)` | `type ICardProps = {};` / `({ id }: ICardProps)` |
-| `only-one/no-raw-fetch-in-ui` | `**/*.tsx` | Cấm `fetch`/`axios` trong UI component; đưa vào hook/service. | `await fetch('/users')` | `const { data } = useUsers();` |
-| `only-one/no-server-import-in-client` | `**/*.{ts,tsx}` | Cấm `'use client'` import module server (`node:fs`, `next/headers`). | `'use client'; import fs from 'node:fs';` | `'use client'; import { useAuth } from '@hooks';` |
-| `only-one/app-colocation` | `src/app/**/*.{ts,tsx}` | Route chỉ chứa file Next; subfolder có `index.ts`; cấm deep import. | `import { M } from './components/M';` | `import { M } from './components';` |
-| `only-one/app-parts` | `src/app/**/*.{ts,tsx}` | Cấm `columns/`; `index.ts` chỉ re-export; `constants/` cấm hàm. | `constants/fmt.ts: export const f = () => {};` | `utils/fmt.ts: export const f = () => {};` |
-| `only-one/barrel-imports` | `**/*.{ts,tsx}` | Import shared qua alias `@components`...; `@utils/server` chỉ ở server. | `import { Btn } from '../../../components/Btn';` | `import { Btn } from '@components';` |
-| `only-one/jsx-spacing` | `src/**/*.tsx` | Thêm 1 dòng trống giữa 2 khối JSX nhiều dòng (autofix). | `<Header ... />\n<Table ... />` | `<Header ... />\n\n<Table ... />` |
-| `only-one/no-manual-memo` | `**/*.{ts,tsx}` *(opt-in)* | Cấm `useMemo`/`useCallback` cho dự án bật React Compiler. | `const fn = useCallback(() => go(), []);` | `const fn = () => go();` |
-| `only-one/no-wrapper-page` | `src/app/**/page.tsx` | Cấm client `page.tsx` chỉ bọc 1 component từ `./components`. | `'use client'; export default () => <View />;` | Render layout/composition trực tiếp trong `page.tsx` |
-| `only-one/types-per-entity` | `src/app/**/types/*.type.ts` | `<entity>.type.ts` chỉ export type của đúng entity đó. | `user.type.ts: export interface IRole {}` | `role.type.ts: export interface IRole {}` |
+/** Chuẩn hóa dữ liệu hiển thị cho hồ sơ người dùng. */
+export function buildUserSummary(user: IUserProfile | null): Partial<IUserProfile> | null {
+    if (user === null) return null;
 
-## 3. `nestjs/` (10 rules)
+    const summary = pick(user, ['id', 'email', 'role']);
+    return summary;
+}
+```
 
-| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
-| :--- | :--- | :--- | :--- | :--- |
-| `only-one/no-db-in-controller` | `**/*.controller.ts` | Cấm controller import trực tiếp ORM/Entity/Repository. | `import { Repository } from 'typeorm';` | `constructor(private svc: UserService) {}` |
-| `only-one/no-http-in-service` | `**/*.service.ts` | Cấm service import decorator HTTP/Swagger (`Body`, `Query`, ...). | `import { Body } from '@nestjs/common';` | `async create(dto: CreateUserDto) {}` |
-| `only-one/no-types-in-service` | `**/*.{service,controller,helper,processor,strategy}.ts` | Cấm top-level `type`, `interface`, biến, `enum` (trừ fn export ở `.helper.ts`). | `const MAX = 10; enum Role {}` | Chuyển sang `constants/`, `enums/`, `interfaces/` |
-| `only-one/no-db-coupling-in-dto` | `**/*.dto.ts`, `**/dtos/**/*.ts` | Cấm DTO import ORM, entity, repository hoặc service. | `import { UserEntity } from '../entities';` | `export class UserDto { id: string; }` |
-| `only-one/no-hardcoded-exception-string` | `**/*.{service,controller}.ts` | Cấm chuỗi hardcode hoặc inline error object trong `*Exception`. | `throw new NotFoundException('Missing');` | `throw new AppException({ ...USER_ERR.NOT_FOUND });` |
-| `only-one/no-entity-in-shared` | `**/shared/**/*.ts` | Cấm `shared/` import feature `modules/` (cho phép `modules/*/constants/`). | `import { UserSvc } from '@/modules/user';` | `import { USER_ERR } from '@/modules/user/constants';` |
-| `only-one/class-member-ordering` | `**/*.{service,controller,entity}.ts` | Xếp thứ tự DI, cột Entity và 6 nhóm method (`public/protected/private`, `#private`). | `private priv() {} protected prot() {}` | `protected prot() {} private priv() {}` |
-| `only-one/controller-response` | `**/*.controller.ts` | Cấm trả object literal thô hoặc tự bọc envelope trong controller. | `return { statusCode: 200, data };` | `return this.svc.findOne(id);` |
-| `only-one/controller-structure` | `**/*.controller.ts` | Xếp thứ tự endpoint (`Get → Delete`) và dùng custom REST decorators. | `import { Get } from '@nestjs/common';` | `import { Get } from '@/decorators';` |
-| `only-one/dto-layout` | `**/dtos/**/*.ts` | DTO nằm trong `requests/` hoặc `responses/`; response DTO có optional ctor. | `dtos/user.dto.ts` | `dtos/responses/user.dto.ts` + `constructor(d?: Partial<T>)` |
+## 2. ReactJS / NextJS & Design System
+### ❌ Không áp dụng rule
+```tsx
+import Card from 'antd/lib/card';
+import { Form } from 'antd';
+import { useEffect, useState } from 'react';
 
-## 4. `tests/` (3 rules)
+interface UserCardProps {
+    onSaved: () => void;
+    userId: string;
+}
 
-| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
-| :--- | :--- | :--- | :--- | :--- |
-| `only-one/no-trivial-assertions` | `**/*.{test,spec}.{ts,tsx,js,jsx}` | Cấm assertion mơ hồ (`toBeDefined`, `toBeTruthy`, `toBe(true)`...). | `expect(res).toBeDefined();` | `expect(res.id).toBe('u-1');` |
-| `only-one/tests-folder-layout` | `**/_tests/**/*.{ts,tsx}` | Chỉ cho đặt `_tests/` dưới các thư mục logic được cấu hình. | `dtos/_tests/user.spec.ts` | `services/_tests/user.spec.ts` |
-| `only-one/user-story-structure` | `**/*.{test,spec}.{ts,tsx,js,jsx}` | Ép prefix User Story / Given-When-Then và đủ nhóm kịch bản (`happy`/`error`). | `describe('auth', () => { it('works', () => {}); })` | `describe('US-01: Auth', () => { it('returns token', ...); it('throws error', ...); })` |
+export default function UserCard(props: UserCardProps) {
+    const [data, setData] = useState<any>(null);
+    useEffect(() => {
+        fetch(`/api/users/${props.userId}`).then((r) => r.json()).then(setData);
+    }, []);
+    return (
+        <Card className="p-4 p-2 text-[#1677ff]">
+            <header style={{ color: '#1677ff' }}>Guest</header>
+            <Form onFinish={props.onSaved} initialValues={data} />
+        </Card>
+    );
+}
+```
 
-## 5. `design-system/` (2 rules)
+### ✅ Đã áp dụng rule
+```tsx
+'use client';
 
-| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
-| :--- | :--- | :--- | :--- | :--- |
-| `only-one/no-raw-ui-primitives` | `**/*.{tsx,jsx}` | Chặn import trực tiếp component thô đã cấu hình từ thư viện UI (vd `antd`) và gợi ý wrapper dự án. | `import { Form } from 'antd';` | `import { CustomForm } from '@components';` |
-| `only-one/strict-design-tokens` | `**/*.{ts,tsx,js,jsx}` | Cấm mã màu hex cứng; dùng CSS var hoặc design token. | `color: '#1677ff'` | `color: 'var(--hub-primary)'` |
+import { Card } from 'antd';
+import { useTranslations } from 'next-intl';
 
-## 6. `i18n/` (1 rule)
+import { CustomForm } from '@components';
+import { useUser } from '@hooks';
 
-| Tên rule | Phạm vi | Mô tả | Case cũ (❌) | Case mới (✅) |
-| :--- | :--- | :--- | :--- | :--- |
-| `only-one/strict-i18n` | `**/*.{tsx,jsx}` | Cấm chữ hiển thị hardcode trong JSX; dùng hàm dịch i18n. | `<Button>Save</Button>` | `<Button>{t('common.save')}</Button>` |
+type IUserCardProps = {
+    userId: string;
+    onSaved: () => void;
+};
 
-## 7. `presets/` (Built-in & Ecosystem Configs — 100% `error`)
+export const UserCard = ({ userId, onSaved }: IUserCardProps) => {
+    const t = useTranslations('users');
+    const { data } = useUser(userId);
 
-| Tệp preset | Nhóm stack | Nội dung chính |
-| :--- | :--- | :--- |
-| `presets/typescript.js` | `typescript` | TypeScript strictness, naming conventions, unused code guards. |
-| `presets/clean-code.js` | `clean-code` | `eqeqeq`, `max-depth`, `max-params`, `class-methods-use-this`, `sonarjs/*`, lodash guard, `max-lines`. |
-| `presets/imports.js` | `imports` | `simple-import-sort/*`, `import/first`, `import/newline-after-import`, `import/no-duplicates`, `import/no-cycle`. |
-| `presets/reactjs.js` | `reactjs` | `react/no-multi-comp`, `react-hooks/*`, `react-compiler`, `perfectionist/sort-jsx-props`. |
-| `presets/nextjs.js` | `nextjs` | Kế thừa `reactjs`, `no-relative-import-paths`, FE import groups, giới hạn 300 dòng cho `page.tsx`. |
-| `presets/nestjs.js` | `nestjs` | Type-checked async/promise safety, `no-console`, cấm import `Logger` từ `@nestjs/common`. |
-| `presets/jest.js` | `jest` | `eslint-plugin-jest` best practices & assertion safety (chỉ bật cho repo Jest). |
-| `presets/design-system.js` | `design-system` | `eslint-plugin-tailwindcss` hygiene & chặn deep import `antd/lib/*`, `antd/es/*`. |
+    return (
+        <Card className="flex flex-col gap-4 rounded-lg p-4">
+            <header
+                style={{ color: 'var(--color-primary)' }}
+            >
+                {data?.name ?? t('guest')}
+            </header>
+
+            <CustomForm
+                initialValues={data}
+                onFinish={onSaved}
+            />
+        </Card>
+    );
+};
+```
+
+## 3. NestJS Backend
+### ❌ Không áp dụng rule
+```ts
+import { Injectable, Logger, NotFoundException } from '@nestjs/common';
+
+@Injectable()
+export class UsersService {
+    private readonly logger = new Logger(UsersService.name);
+
+    async findOne(id: string) {
+        if (!(await this.usersRepo.findById(id))) {
+            console.log('missing', id);
+            this.logger.warn(`User not found: ${id}`);
+
+            throw new NotFoundException('User not found');
+        }
+        return await this.usersRepo.findById(id);
+    }
+}
+```
+
+### ✅ Đã áp dụng rule
+```ts
+import { Injectable } from '@nestjs/common';
+
+import { AppException } from '@/common/exceptions';
+import { LoggerService } from '@/common/logger';
+import { USER_ERRORS } from '@/modules/users/constants';
+
+import type { UserResponseDto } from './dtos/responses/user.dto';
+import { UsersRepository } from './users.repository';
+
+@Injectable()
+export class UsersService {
+    constructor(
+        private readonly logger: LoggerService,
+        private readonly usersRepo: UsersRepository,
+    ) {}
+
+    async findOne(id: string): Promise<UserResponseDto> {
+        const user = await this.usersRepo.findById(id);
+        if (!user) {
+            this.logger.warn(`User not found: ${id}`);
+            throw new AppException(USER_ERRORS.NOT_FOUND);
+        }
+
+        return user.toDto();
+    }
+}
+```
+
+## 4. Test (Jest & User Story)
+### ❌ Không áp dụng rule
+```ts
+describe('user', () => {
+    it('works', () => {
+        const profile = buildUserSummary({ id: 'u-1', email: 'a@b.com', role: 'admin' });
+        expect(profile).toBeDefined();
+    });
+});
+```
+
+### ✅ Đã áp dụng rule
+```ts
+describe('US-01: Fetch user profile', () => {
+    it('returns matching profile when user exists', () => {
+        const profile = buildUserSummary({ id: 'u-1', email: 'a@b.com', role: 'admin' });
+
+        expect(profile?.id).toBe('u-1');
+    });
+
+    it('returns null when user is missing', () => {
+        const profile = buildUserSummary(null);
+
+        expect(profile).toBeNull();
+    });
+
+    it('throws error when id format is invalid', () => {
+        expect(() => parseUserId('bad')).toThrow('INVALID_USER_ID');
+    });
+});
+```
+
+## 5. Cấu hình `eslint.config.mjs`
+### ❌ Không áp dụng rule (nhồi rule inline khó quản lý)
+```js
+export default [
+    {
+        rules: {
+            'no-console': 'warn',
+            '@typescript-eslint/no-explicit-any': 'off',
+            'max-lines': ['warn', 500],
+        },
+    },
+];
+```
+
+### ✅ Đã áp dụng rule (Import-only)
+```js
+import customConfig from './eslint-rules/custom/index.mjs';
+import onlyOneConfig from './eslint-rules/only-one.config.mjs';
+import { presets } from './eslint-rules/presets/index.js';
+
+export default [
+    { files: ['src/**/*.{ts,tsx}'], rules: presets.typescript.rules },
+    ...onlyOneConfig,
+    ...customConfig,
+];
+```
```

### 6. `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Hướng dẫn skill `/only-one-eslint-setup` đọc `assets/devenv/linter/combos.json` để xác định chính xác combo chính + add-ons cho repo đích.
- **Target Symbols / AST Seams**: Step 1 Deep Repository Profiling.
- **Invariants**: Giữ nguyên Proposal-First Approval Gate và bất biến bảo vệ `eslint-rules/custom/`.
- **Depends On**: `assets/devenv/linter/combos.json`.

> **Action**: Bổ sung bước đối chiếu `combos.json` trong Step 1.

```diff
--- a/assets/agents/skills/only-one-eslint-setup/SKILL.md
+++ b/assets/agents/skills/only-one-eslint-setup/SKILL.md
@@ -26,7 +26,8 @@
 3. **Filter to Essential Rules for Target `src/`**:
+   - Read `assets/devenv/linter/combos.json` to match **1 main combo** (`nextjs-app`, `reactjs-spa`, `nestjs-api`, or `typescript-lib`) and applicable **add-on combos** (`design-system`, `tests-jest`, `tests-vitest`, `i18n`) using `detect.anyDeps`, `detect.noneDeps`, and `detect.requiredDirsAny`.
    - Inspect top-level `src/` structure (distinguish greenfield vs brownfield repos).
    - Match exact semantic presets: `typescript`, `clean-code`, `imports`, `reactjs` (pure React SPA), `nextjs` (extends `reactjs`), `nestjs`, `jest` (ONLY for Jest repos, never Vitest), and `design-system` (`antd` / `tailwindcss`). Enable opt-in rules (`no-manual-memo`, `strict-design-tokens`, `no-raw-ui-primitives`, `strict-i18n`) ONLY when corresponding packages/wrappers exist.
```

### 7. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Bump version của `only-one-eslint-setup` lên `0.0.5` để vượt `version-gate.test.ts`.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Semver hợp lệ tăng dần.
- **Depends On**: `assets/agents/skills/only-one-eslint-setup/SKILL.md`.

> **Action**: Nâng version `only-one-eslint-setup` từ `0.0.4` lên `0.0.5`.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -413,7 +413,7 @@
     },
     {
         name: 'only-one-eslint-setup',
-        version: '0.0.4',
+        version: '0.0.5',
         description:
             'Agent-First ESLint v9 setup skill profiling stack, package.json, and src/ structure to sync minimal presets/ + rules/ + protected custom/ with import-only eslint.config.mjs.',
         sourceType: 'local',
```
