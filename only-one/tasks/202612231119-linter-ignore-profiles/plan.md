---
status: planned
slug: linter-ignore-profiles
created_at: 2026-12-23T04:20:30.000Z
started_at: ~
completed_at: ~
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Plan: Centralized ESLint Global Ignore Profiles

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/linter-ignore-profiles` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/devenv/linter/
├── README.md                      [MODIFY]
├── combos.json                    [MODIFY]
├── eslint.config.mjs              [DELETE] (moved to templates/)
├── manifest.json                  [MODIFY]
├── ignores/                       [NEW]
│   ├── README.md                  [NEW]
│   ├── global.js                  [NEW]
│   ├── index.js                   [NEW]
│   ├── nestjs.js                  [NEW]
│   ├── nextjs.js                  [NEW]
│   └── reactjs.js                 [NEW]
└── templates/                     [NEW]
    └── eslint.config.mjs          [NEW]
src/core/linter/
└── sync.ts                        [MODIFY]
test/core/linter/
├── ignores-and-ssot.test.ts       [NEW]
└── sync.test.ts                   [MODIFY]
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Barrel index & metadata | `assets/devenv/linter/presets/index.js:1` | Export default object, named exports và `meta` map theo tên nhóm |
| Manifest schema | `assets/devenv/linter/manifest.json:5` | Khai báo `id`, `group`, `file`, `version`, `description` |
| Combos invariant | `test/core/linter/combos.test.ts:21` | `combos.json` không chứa từ khóa `global`; chỉ khai báo profile theo stack |
| Sync & lockfile lifecycle | `src/core/linter/sync.ts:294` | `ADD`/`KEEP`/`UPDATE` (content drift)/`DELETE`, bỏ qua vùng `custom/` |
| SSOT test style | `test/core/linter/presets-and-ssot.test.ts:26` | Kiểm thử chéo giữa module thực tế, `manifest.json` và invariant cấu hình |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Quản lý và kiểm tra SSOT cho Global Ignore Profiles [NEW]
- **User Story**: As a maintainer, I want global ESLint ignores organized into `ignores/` ESM modules registered in `manifest.json` and `combos.json` so that ignore patterns are versioned independently from CLI code.
- **Before**: Global `ignores` bị hardcode trong `src/core/linter/sync.ts` và không có profile theo framework.
- **After**: 4 ignore profile (`global`, `reactjs`, `nextjs`, `nestjs`) nằm trong `assets/devenv/linter/ignores/`, mỗi object chỉ chứa thuộc tính `ignores` và khớp SSOT với `manifest.json` và `combos.json`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Tất cả 4 module xuất object `{ ignores: string[] }` thuần túy, không chứa `files` hoặc `rules`, và đăng ký đúng `version` trong `manifest.json`.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/ignores-and-ssot.test.ts`
      - `[NEW]` `assets/devenv/linter/ignores/global.js`
      - `[NEW]` `assets/devenv/linter/ignores/reactjs.js`
      - `[NEW]` `assets/devenv/linter/ignores/nextjs.js`
      - `[NEW]` `assets/devenv/linter/ignores/nestjs.js`
      - `[NEW]` `assets/devenv/linter/ignores/index.js`
      - `[MODIFY]` `assets/devenv/linter/manifest.json`
      - `[MODIFY]` `assets/devenv/linter/combos.json`
  - *Scenario 2 (Edge Case / Invariant)*: `combos.json` giữ nguyên invariant không chứa từ khóa `global`, chỉ gán `ignores` cho `nextjs-app`, `reactjs-spa`, `nestjs-api`.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/ignores-and-ssot.test.ts`
      - `[MODIFY]` `assets/devenv/linter/combos.json`

```mermaid
flowchart LR
    A["Hardcoded ignores in sync.ts"] -->|"Extract to ESM modules"| B["ignores/ (global, reactjs, nextjs, nestjs)"]
    B -->|"Register metadata"| C["manifest.json and combos.json"]
    C -->|"Validate parity"| D["ignores-and-ssot.test.ts"]
```

### Story 2: Đồng bộ tự động Ignore Profiles theo stack và bảo vệ `custom/` [MODIFY]
- **User Story**: As a developer running `setup --linter`, I want `sync.ts` to copy `global` plus matching stack ignore modules and record them in the lockfile so that target projects get accurate global ignores without overwriting `custom/`.
- **Before**: `generateStandaloneConfig` sinh mảng `ignores` cố định trong `baseConfig` và không copy hoặc theo dõi version `ignores/`.
- **After**: `inspectLinterSync` trả `ignoreItems`, `applyLinterSync` copy active ignores vào `only-one-rule/ignores/`, import vào `baseConfig` của `only-one.config.mjs`, phát hiện drift/prune và tuyệt đối bỏ qua `custom/`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Dự án NestJS nhận `ignores/global.js` và `ignores/nestjs.js`, không nhận `ignores/nextjs.js`, và lưu version trong lockfile.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/sync.test.ts`
      - `[MODIFY]` `src/core/linter/sync.ts`
  - *Scenario 2 (Drift & Prune)*: Sửa nội dung `ignores/global.js` tại dự án đích báo `UPDATE` (`contentChanged: true`); bỏ stack `nestjs` với `prune: true` xoá `ignores/nestjs.js` khỏi đĩa và lockfile nhưng giữ nguyên `custom/`.
    - *Serving Files*:
      - `[TEST]` `test/core/linter/sync.test.ts`
      - `[MODIFY]` `src/core/linter/sync.ts`

```mermaid
flowchart LR
    A["Project stacks detected"] -->|"Select always + matching"| B["ignoreItems (ADD/KEEP/UPDATE/DELETE)"]
    B -->|"Copy to only-one-rule/ignores/"| C["only-one.config.mjs baseConfig"]
    C -->|"Record versions"| D["installed.json lockfile"]
    C -.->|"Never overwrite"| E["eslint-rules/custom/"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1` | Story 1 (Happy) | `exports 4 standalone global ignore objects containing only ignores key` | Import `ignores`, `ignoreMeta` từ `ignores/index.js` | Đúng 4 key (`global`, `nestjs`, `nextjs`, `reactjs`); mỗi object chỉ có key `ignores` là mảng string không rỗng | Unit | `[ ]` |
| `TC-02` | `AC-2` | Story 1 (SSOT) | `matches manifest.json ignores entries and combos.json stack mappings` | Đọc `manifest.json` và `combos.json` | `manifest.ignores` khớp đúng 4 profile & version với `ignoreMeta`; `ignores/global` có `always: true`; `combos.json` chỉ tham chiếu ID hợp lệ và không chứa `global` | Unit | `[ ]` |
| `TC-03` | `AC-3` | Story 2 (Happy) | `copies global and matching stack ignore modules and imports them into baseConfig` | Temp project có `@nestjs/core`, gọi `applyLinterSync` với `stacks: ['clean-code', 'imports', 'nestjs']` | Copy `ignores/global.js`, `ignores/nestjs.js`, `ignores/index.js`; không copy `ignores/nextjs.js`; `only-one.config.mjs` chứa import và spread trong `baseConfig`; lockfile lưu version `ignores/global` và `ignores/nestjs` | Integration | `[ ]` |
| `TC-04` | `AC-3` | Story 2 (Drift/Prune) | `reports ADD, KEEP, UPDATE (content drift), and DELETE on ignoreItems without leaking into items` | Chạy `inspectLinterSync` trước cài, sau cài, sau khi append comment vào `ignores/global.js`, và sau khi bỏ `nestjs` | Lần lượt trả `ADD`, `KEEP`, `UPDATE` (`contentChanged: true`), `DELETE` trên `ignoreItems`; `items` không chứa `ignores/*`; `prune: true` xoá file `ignores/nestjs.js` và entry lockfile | Integration | `[ ]` |
| `TC-05` | `AC-4` | Story 2 (Boundary) | `never prunes custom ignore files or overwrites custom.config.mjs` | Temp project có `eslint-rules/custom/custom.config.mjs` và lockfile entry `custom/biz-only` | `applyLinterSync({ prune: true })` giữ nguyên `custom.config.mjs` và không prune `custom/biz-only` | Integration | `[ ]` |

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Xác minh toàn bộ test linter và SSOT
- **Lệnh chạy thử**: `npx vitest run test/core/linter/`
- **Kết quả kỳ vọng**: Toàn bộ test files trong `test/core/linter/` (bao gồm `ignores-and-ssot.test.ts`, `sync.test.ts`, `combos.test.ts`) PASS với exit code `0`.

### Automated Test Execution Commands
- `npx vitest run test/core/linter/ignores-and-ssot.test.ts test/core/linter/sync.test.ts test/core/linter/combos.test.ts`
- `npx vitest run test/core/linter/`

## Section 4. File Changes

### 1. `[NEW]` `test/core/linter/ignores-and-ssot.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Kiểm thử chéo giữa thư mục `ignores/`, `manifest.json` và `combos.json` để chống drift SSOT.
- **Target Symbols / AST Seams**: `describe('Linter Global Ignore Profiles & SSOT', ...)`.
- **Invariants**: Mọi ignore object chỉ chứa duy nhất key `ignores`; `combos.json` không chứa từ khóa `global`.
- **Depends On**: None.

> **Action**: Thêm suite kiểm thử xác minh 4 ignore profiles và ánh xạ SSOT.

**Test Matrix**
- [ ] Happy Path: `ignores` và `ignoreMeta` xuất đúng 4 profile thuần `{ ignores: string[] }`.
- [ ] Boundary / Edge Cases: `manifest.json` đặt `always: true` duy nhất trên `ignores/global`; `combos.json` chỉ ánh xạ ignore theo stack và không chứa `global`.
- [ ] Failure / Error Handling: Phát hiện ngay nếu thêm/sửa profile mà lệch `id`, `version`, hoặc thiếu `ignores` key.

```diff
diff --git a/test/core/linter/ignores-and-ssot.test.ts b/test/core/linter/ignores-and-ssot.test.ts
new file mode 100644
--- /dev/null
+++ b/test/core/linter/ignores-and-ssot.test.ts
@@ -0,0 +1,51 @@
+import { describe, expect, it } from 'vitest';
+
+import combosData from '../../../assets/devenv/linter/combos.json' with { type: 'json' };
+import { ignoreMeta, ignores } from '../../../assets/devenv/linter/ignores/index.js';
+import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };
+
+describe('Linter Global Ignore Profiles & SSOT', () => {
+    const expected = ['global', 'nestjs', 'nextjs', 'reactjs'];
+
+    it('exports 4 standalone global ignore objects containing only the ignores key', () => {
+        expect(Object.keys(ignores).sort()).toEqual(expected);
+        expect(Object.keys(ignoreMeta).sort()).toEqual(expected);
+
+        for (const [name, config] of Object.entries(ignores)) {
+            expect(Object.keys(config), `${name} must only define ignores`).toEqual(['ignores']);
+            expect(Array.isArray(config.ignores)).toBe(true);
+            expect(config.ignores.length).toBeGreaterThan(0);
+            expect(config.ignores.every((pattern) => typeof pattern === 'string' && pattern.length > 0)).toBe(true);
+        }
+    });
+
+    it('matches manifest.json ignores entries and keeps combos.json free of global references', () => {
+        expect(manifest.ignores.map((entry) => entry.group).sort()).toEqual(expected);
+
+        for (const entry of manifest.ignores) {
+            const meta = ignoreMeta[entry.group as keyof typeof ignoreMeta];
+            expect(meta.id).toBe(entry.id);
+            expect(meta.version).toBe(entry.version);
+
+            if (entry.group === 'global') {
+                expect(entry.always).toBe(true);
+            } else {
+                expect(entry.always).toBeUndefined();
+            }
+        }
+
+        const validIgnoreIds = new Set(manifest.ignores.map((entry) => entry.id));
+        expect(JSON.stringify(combosData)).not.toMatch(/\bglobal\b/);
+
+        for (const combo of combosData.combos) {
+            const comboIgnores = (combo as { ignores?: string[] }).ignores ?? [];
+
+            for (const ignoreId of comboIgnores) {
+                expect(validIgnoreIds.has(ignoreId), `${combo.id}: unknown ignore ${ignoreId}`).toBe(true);
+            }
+        }
+
+        expect(combosData.combos.find((c) => c.id === 'nextjs-app')?.ignores).toEqual(['ignores/reactjs', 'ignores/nextjs']);
+        expect(combosData.combos.find((c) => c.id === 'reactjs-spa')?.ignores).toEqual(['ignores/reactjs']);
+        expect(combosData.combos.find((c) => c.id === 'nestjs-api')?.ignores).toEqual(['ignores/nestjs']);
+    });
+});
```

### 2. `[MODIFY]` `test/core/linter/sync.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Bộ test `sync.test.ts` kiểm thử copy, lockfile, drift và prune cho `rules/` và `presets/` nhưng chưa bao phủ `ignores/`.
- **Target Symbols / AST Seams**: `describe('Linter Sync Engine', ...)`.
- **Invariants**: `ignoreItems` tách riêng khỏi `items`; `applyLinterSync` luôn copy `ignores/global.js` và không đụng `custom/`.
- **Depends On**: None.

> **Action**: Bổ sung assertion cho `ignores/` trong test copy và thêm test vòng đời `ignoreItems`.

**Test Matrix**
- [ ] Happy Path: Copy `ignores/global.js` + `ignores/nestjs.js`, import vào `baseConfig` và lưu version trong lockfile.
- [ ] Boundary / Edge Cases: Không copy `ignores/nextjs.js` khi chỉ chọn `nestjs`; không rò `ignores/*` vào `proposal.items`.
- [ ] Failure / Error Handling: Phát hiện content drift (`UPDATE`, `contentChanged: true`) và `DELETE`/prune khi bỏ stack.

```diff
diff --git a/test/core/linter/sync.test.ts b/test/core/linter/sync.test.ts
--- a/test/core/linter/sync.test.ts
+++ b/test/core/linter/sync.test.ts
@@ -58,6 +58,9 @@ describe('Linter Sync Engine', () => {
         expect(result.copiedFiles.some((f) => f.includes('rules/nestjs/layer-boundaries.js'))).toBe(true);
         expect(result.copiedFiles.some((f) => f.includes('presets/clean-code.js'))).toBe(true);
         expect(result.copiedFiles.some((f) => f.includes('presets/nestjs.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('ignores/global.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('ignores/nestjs.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('ignores/nextjs.js'))).toBe(false);
         expect(result.copiedFiles.some((f) => f.includes('rules/nextjs/'))).toBe(false);
 
         const configContent = await fs.readFile(path.join(dir, 'eslint-rules', 'only-one-rule', 'only-one.config.mjs'), 'utf-8');
@@ -67,12 +70,17 @@ describe('Linter Sync Engine', () => {
         expect(configContent).toContain('js.configs.recommended');
         expect(configContent).toContain('...tseslint.configs.recommended');
         expect(configContent).toContain("import cleanCodePreset from './presets/clean-code.js';");
         expect(configContent).toContain("import nestjsPreset from './presets/nestjs.js';");
+        expect(configContent).toContain("import globalIgnores from './ignores/global.js';");
+        expect(configContent).toContain("import nestjsIgnores from './ignores/nestjs.js';");
         expect(configContent).toContain('...(nestjsPreset.scopedConfigs ?? []),');
+        expect(configContent).not.toContain("'dist/**',");
         expect(result.proposal.missingPresetPlugins.some((p) => p.preset === 'nestjs')).toBe(true);
 
         const lockfile = await readInstalledLockfile(dir);
         expect(lockfile.installed.linter?.['nestjs/layer-boundaries']?.version).toBe('1.0.0');
         expect(lockfile.installed.linter?.['presets/clean-code']?.version).toBeDefined();
         expect(lockfile.installed.linter?.['presets/nestjs']?.version).toBeDefined();
+        expect(lockfile.installed.linter?.['ignores/global']?.version).toBe('1.0.0');
+        expect(lockfile.installed.linter?.['ignores/nestjs']?.version).toBe('1.0.0');
     });
@@ -190,4 +198,37 @@ describe('Linter Sync Engine', () => {
         expect(lockfile.installed.linter?.['presets/nestjs']).toBeUndefined();
         await expect(fs.access(path.join(dir, 'eslint-rules', 'only-one-rule', 'presets', 'nestjs.js'))).rejects.toThrow();
     });
+
+    it('reports ADD, KEEP, UPDATE (content drift), and DELETE on ignoreItems without leaking into items', async () => {
+        const dir = await createTempProject({
+            dependencies: { '@nestjs/core': '^11.0.0' },
+            devDependencies: { typescript: '^5.0.0' },
+        });
+
+        const beforeInstall = await inspectLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
+        expect(beforeInstall.ignoreItems.find((i) => i.id === 'ignores/global')?.action).toBe('ADD');
+        expect(beforeInstall.ignoreItems.find((i) => i.id === 'ignores/nestjs')?.action).toBe('ADD');
+
+        await applyLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
+        const afterInstall = await inspectLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
+        const globalIgnore = afterInstall.ignoreItems.find((i) => i.id === 'ignores/global');
+        expect(globalIgnore?.action).toBe('KEEP');
+        expect(globalIgnore?.installedVersion).toBe(globalIgnore?.version);
+
+        const ignorePath = path.join(dir, 'eslint-rules', 'only-one-rule', 'ignores', 'global.js');
+        await fs.appendFile(ignorePath, '\n// stale ignore drift\n', 'utf-8');
+        const afterDrift = await inspectLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
+        const driftedIgnore = afterDrift.ignoreItems.find((i) => i.id === 'ignores/global');
+        expect(driftedIgnore?.action).toBe('UPDATE');
+        expect(driftedIgnore?.contentChanged).toBe(true);
+        expect(driftedIgnore?.installedVersion).toBe(driftedIgnore?.version);
+
+        const orphanProposal = await inspectLinterSync(dir, { stacks: ['clean-code'] });
+        expect(orphanProposal.ignoreItems.find((i) => i.id === 'ignores/nestjs')?.action).toBe('DELETE');
+        expect(orphanProposal.items.some((item) => item.id.startsWith('ignores/'))).toBe(false);
+
+        const pruned = await applyLinterSync(dir, { prune: true, stacks: ['clean-code'] });
+        expect(pruned.prunedIds).toContain('ignores/nestjs');
+        const lockfile = await readInstalledLockfile(dir);
+        expect(lockfile.installed.linter?.['ignores/nestjs']).toBeUndefined();
+        await expect(fs.access(path.join(dir, 'eslint-rules', 'only-one-rule', 'ignores', 'nestjs.js'))).rejects.toThrow();
+    });
 });
```

### 3. `[NEW]` `assets/devenv/linter/ignores/global.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tách nguyên vẹn danh sách global `ignores` hiện hardcode trong `src/core/linter/sync.ts` thành module ESM riêng.
- **Target Symbols / AST Seams**: `globalIgnoresMeta`, `globalIgnores`.
- **Invariants**: Object export chỉ chứa duy nhất key `ignores` để giữ hiệu lực global ignore trong ESLint Flat Config.
- **Depends On**: `test/core/linter/ignores-and-ssot.test.ts`.

> **Action**: Tạo module `global.js` chứa các glob bỏ qua chung cho mọi dự án.

```diff
diff --git a/assets/devenv/linter/ignores/global.js b/assets/devenv/linter/ignores/global.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/ignores/global.js
@@ -0,0 +1,22 @@
+export const globalIgnoresMeta = {
+    id: 'ignores/global',
+    group: 'global',
+    version: '1.0.0',
+    always: true,
+    description: 'Baseline global ESLint ignore patterns applied to every project',
+};
+
+export const globalIgnores = {
+    ignores: [
+        'dist/**',
+        'node_modules/**',
+        '.agents/**',
+        'only-one/**',
+        'docs/**',
+        '**/*.html',
+        '**/*.js',
+        '**/*.mjs',
+        'eslint-rules/**',
+    ],
+};
+
+export default globalIgnores;
```

### 4. `[NEW]` `assets/devenv/linter/ignores/reactjs.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Định nghĩa global ignore patterns đặc thù cho dự án ReactJS SPA / Vite.
- **Target Symbols / AST Seams**: `reactjsIgnoresMeta`, `reactjsIgnores`.
- **Invariants**: Object export chỉ chứa duy nhất key `ignores`.
- **Depends On**: `test/core/linter/ignores-and-ssot.test.ts`.

> **Action**: Tạo module `reactjs.js` cho build output React/Vite/Storybook.

```diff
diff --git a/assets/devenv/linter/ignores/reactjs.js b/assets/devenv/linter/ignores/reactjs.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/ignores/reactjs.js
@@ -0,0 +1,13 @@
+export const reactjsIgnoresMeta = {
+    id: 'ignores/reactjs',
+    group: 'reactjs',
+    version: '1.0.0',
+    description: 'Global ESLint ignore patterns for ReactJS SPA and Vite build outputs',
+};
+
+export const reactjsIgnores = {
+    ignores: ['build/**', 'storybook-static/**', '.vite/**'],
+};
+
+export default reactjsIgnores;
```

### 5. `[NEW]` `assets/devenv/linter/ignores/nextjs.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Định nghĩa global ignore patterns đặc thù cho dự án Next.js App Router.
- **Target Symbols / AST Seams**: `nextjsIgnoresMeta`, `nextjsIgnores`.
- **Invariants**: Object export chỉ chứa duy nhất key `ignores`.
- **Depends On**: `test/core/linter/ignores-and-ssot.test.ts`.

> **Action**: Tạo module `nextjs.js` cho build output và generated types của Next.js.

```diff
diff --git a/assets/devenv/linter/ignores/nextjs.js b/assets/devenv/linter/ignores/nextjs.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/ignores/nextjs.js
@@ -0,0 +1,13 @@
+export const nextjsIgnoresMeta = {
+    id: 'ignores/nextjs',
+    group: 'nextjs',
+    version: '1.0.0',
+    description: 'Global ESLint ignore patterns for Next.js build artifacts and generated env types',
+};
+
+export const nextjsIgnores = {
+    ignores: ['.next/**', 'out/**', 'next-env.d.ts', '.vercel/**'],
+};
+
+export default nextjsIgnores;
```

### 6. `[NEW]` `assets/devenv/linter/ignores/nestjs.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Định nghĩa global ignore patterns đặc thù cho dự án NestJS Backend.
- **Target Symbols / AST Seams**: `nestjsIgnoresMeta`, `nestjsIgnores`.
- **Invariants**: Object export chỉ chứa duy nhất key `ignores`.
- **Depends On**: `test/core/linter/ignores-and-ssot.test.ts`.

> **Action**: Tạo module `nestjs.js` cho coverage, migrations và mã sinh từ Prisma.

```diff
diff --git a/assets/devenv/linter/ignores/nestjs.js b/assets/devenv/linter/ignores/nestjs.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/ignores/nestjs.js
@@ -0,0 +1,13 @@
+export const nestjsIgnoresMeta = {
+    id: 'ignores/nestjs',
+    group: 'nestjs',
+    version: '1.0.0',
+    description: 'Global ESLint ignore patterns for NestJS backend artifacts, coverage, and generated code',
+};
+
+export const nestjsIgnores = {
+    ignores: ['coverage/**', 'migrations/**', 'prisma/generated/**'],
+};
+
+export default nestjsIgnores;
```

### 7. `[NEW]` `assets/devenv/linter/ignores/index.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Cung cấp barrel export cho 4 ignore profile tương tự `presets/index.js`.
- **Target Symbols / AST Seams**: `ignoreMeta`, `ignores`.
- **Invariants**: Key map khớp chính xác tên nhóm (`global`, `nestjs`, `nextjs`, `reactjs`).
- **Depends On**: `assets/devenv/linter/ignores/global.js`, `assets/devenv/linter/ignores/reactjs.js`, `assets/devenv/linter/ignores/nextjs.js`, `assets/devenv/linter/ignores/nestjs.js`.

> **Action**: Tạo barrel `index.js` xuất `ignores` và `ignoreMeta`.

```diff
diff --git a/assets/devenv/linter/ignores/index.js b/assets/devenv/linter/ignores/index.js
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/ignores/index.js
@@ -0,0 +1,22 @@
+import { globalIgnores, globalIgnoresMeta } from './global.js';
+import { nestjsIgnores, nestjsIgnoresMeta } from './nestjs.js';
+import { nextjsIgnores, nextjsIgnoresMeta } from './nextjs.js';
+import { reactjsIgnores, reactjsIgnoresMeta } from './reactjs.js';
+
+export const ignoreMeta = {
+    global: globalIgnoresMeta,
+    nestjs: nestjsIgnoresMeta,
+    nextjs: nextjsIgnoresMeta,
+    reactjs: reactjsIgnoresMeta,
+};
+
+export const ignores = {
+    global: globalIgnores,
+    nestjs: nestjsIgnores,
+    nextjs: nextjsIgnores,
+    reactjs: reactjsIgnores,
+};
+
+export { globalIgnores, nestjsIgnores, nextjsIgnores, reactjsIgnores };
+export default ignores;
```

### 8. `[MODIFY]` `assets/devenv/linter/manifest.json`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Đăng ký nhóm tài nguyên `ignores` vào SSOT `manifest.json` để CLI đồng bộ và theo dõi version.
- **Target Symbols / AST Seams**: JSON key `ignores`.
- **Invariants**: `ignores/global` có `"always": true`; không thêm `global` vào mảng `groups`.
- **Depends On**: `assets/devenv/linter/ignores/global.js`, `assets/devenv/linter/ignores/reactjs.js`, `assets/devenv/linter/ignores/nextjs.js`, `assets/devenv/linter/ignores/nestjs.js`.

> **Action**: Thêm mảng `ignores` gồm 4 profile vào `manifest.json`.

```diff
diff --git a/assets/devenv/linter/manifest.json b/assets/devenv/linter/manifest.json
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
@@ -2,6 +2,12 @@
   "schemaVersion": 1,
   "pluginName": "only-one",
   "groups": ["architecture", "typescript", "clean-code", "imports", "reactjs", "nextjs", "nestjs", "tests", "jest", "design-system", "i18n"],
+  "ignores": [
+    { "id": "ignores/global", "group": "global", "file": "global.js", "version": "1.0.0", "always": true, "description": "Baseline global ESLint ignore patterns applied to every project" },
+    { "id": "ignores/reactjs", "group": "reactjs", "file": "reactjs.js", "version": "1.0.0", "description": "Global ESLint ignore patterns for ReactJS SPA and Vite build outputs" },
+    { "id": "ignores/nextjs", "group": "nextjs", "file": "nextjs.js", "version": "1.0.0", "description": "Global ESLint ignore patterns for Next.js build artifacts and generated env types" },
+    { "id": "ignores/nestjs", "group": "nestjs", "file": "nestjs.js", "version": "1.0.0", "description": "Global ESLint ignore patterns for NestJS backend artifacts, coverage, and generated code" }
+  ],
   "presets": [
```

### 9. `[MODIFY]` `assets/devenv/linter/combos.json`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Liên kết các combo FE/BE với các ignore profile tương ứng.
- **Target Symbols / AST Seams**: `combos[nextjs-app]`, `combos[reactjs-spa]`, `combos[nestjs-api]`.
- **Invariants**: Tuyệt đối không chứa từ khóa `global` trong `combos.json` (invariant của `combos.test.ts`).
- **Depends On**: `assets/devenv/linter/ignores/reactjs.js`, `assets/devenv/linter/ignores/nextjs.js`, `assets/devenv/linter/ignores/nestjs.js`.

> **Action**: Khai báo trường `ignores` cho 3 combo framework chính.

```diff
diff --git a/assets/devenv/linter/combos.json b/assets/devenv/linter/combos.json
--- a/assets/devenv/linter/combos.json
+++ b/assets/devenv/linter/combos.json
@@ -10,6 +10,7 @@
         "requiredDirsAny": ["src/app", "app"]
       },
       "presets": ["presets/typescript", "presets/clean-code", "presets/imports", "presets/reactjs", "presets/nextjs"],
+      "ignores": ["ignores/reactjs", "ignores/nextjs"],
       "ruleGroups": ["architecture", "typescript", "clean-code", "reactjs", "nextjs"],
       "suggestedAddons": ["design-system", "i18n", "tests-jest", "tests-vitest"]
     },
@@ -22,6 +23,7 @@
         "noneDeps": ["next"]
       },
       "presets": ["presets/typescript", "presets/clean-code", "presets/imports", "presets/reactjs"],
+      "ignores": ["ignores/reactjs"],
       "excludePresets": ["presets/nextjs"],
       "ruleGroups": ["architecture", "typescript", "clean-code", "reactjs"],
       "suggestedAddons": ["design-system", "i18n", "tests-jest", "tests-vitest"]
@@ -34,6 +36,7 @@
         "anyDeps": ["@nestjs/core", "@nestjs/common"]
       },
       "presets": ["presets/typescript", "presets/clean-code", "presets/imports", "presets/nestjs"],
+      "ignores": ["ignores/nestjs"],
       "ruleGroups": ["architecture", "typescript", "clean-code", "nestjs"],
       "suggestedAddons": ["tests-jest", "tests-vitest"]
     },
```

### 10. `[MODIFY]` `src/core/linter/sync.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: `sync.ts` đang hardcode mảng `ignores` trong `generateStandaloneConfig` và chỉ quản lý `rules/` + `presets/`.
- **Target Symbols / AST Seams**: `LinterIgnoreManifest`, `LinterIgnoreSyncItem`, `LinterManifest`, `LinterSyncProposal`, `scanUntrackedLocalRules`, `inspectLinterSync`, `generateStandaloneConfig`, `applyLinterSync`.
- **Invariants**: Reuse `comparePresetFile` (dùng chung cho preset & ignore); `custom/` không bao giờ bị ghi đè hoặc prune; mỗi ignore import nằm độc lập trong `baseConfig`.
- **Depends On**: `test/core/linter/sync.test.ts`, `assets/devenv/linter/ignores/global.js`, `assets/devenv/linter/ignores/reactjs.js`, `assets/devenv/linter/ignores/nextjs.js`, `assets/devenv/linter/ignores/nestjs.js`.

> **Action**: Bổ sung đồng bộ `ignores/`, phát hiện drift/prune và thay mảng hardcode trong `baseConfig` bằng import module.

```diff
diff --git a/src/core/linter/sync.ts b/src/core/linter/sync.ts
--- a/src/core/linter/sync.ts
+++ b/src/core/linter/sync.ts
@@ -43,12 +43,28 @@ export interface LinterPresetSyncItem extends LinterPresetManifest {
     installedVersion?: string;
 }
 
+export interface LinterIgnoreManifest {
+    id: string;
+    file: string;
+    version: string;
+    always?: boolean;
+    description: string;
+    group: LinterGroup | 'global';
+}
+
+export interface LinterIgnoreSyncItem extends LinterIgnoreManifest {
+    action: 'ADD' | 'UPDATE' | 'DELETE' | 'KEEP';
+    contentChanged?: boolean;
+    installedVersion?: string;
+}
+
 export interface LinterManifest {
     pluginName: string;
     schemaVersion: number;
     groups: LinterGroup[];
     rules: LinterRuleManifest[];
     presets?: LinterPresetManifest[];
+    ignores?: LinterIgnoreManifest[];
 }
 
 export interface DetectedStackInfo {
@@ -101,6 +117,7 @@ export interface LinterSyncProposal {
     detectedStacks: LinterGroup[];
     selectedStacks: LinterGroup[];
     presetItems: LinterPresetSyncItem[];
+    ignoreItems: LinterIgnoreSyncItem[];
     untrackedLocalRules: UntrackedLocalRule[];
     missingPresetPlugins: MissingPresetPlugin[];
     eslintVersion?: string;
@@ -122,6 +139,7 @@ export interface LinterSyncResult {
 const CUSTOM_DIR_NAME = 'custom';
 const CUSTOM_CONFIG_FILENAME = 'custom.config.mjs';
 const ONLY_ONE_DIR_NAME = 'only-one-rule';
+const IGNORES_DIR_NAME = 'ignores';
 const PRESETS_DIR_NAME = 'presets';
 const RULES_DIR_NAME = 'rules';
 
@@ -181,6 +199,8 @@ async function scanUntrackedLocalRules(
             if (relFromTarget === `${ONLY_ONE_DIR_NAME}/only-one.config.mjs`) continue;
 
             if (relFromTarget === `${ONLY_ONE_DIR_NAME}/${PRESETS_DIR_NAME}/index.js`) continue;
+
+            if (relFromTarget === `${ONLY_ONE_DIR_NAME}/${IGNORES_DIR_NAME}/index.js`) continue;
 
             if (relFromTarget === `${CUSTOM_DIR_NAME}/${CUSTOM_CONFIG_FILENAME}`) {
                 hasCustomConfig = true;
@@ -306,8 +326,44 @@ export async function inspectLinterSync(projectDir: string, options: LinterSyncO
     const items: LinterSyncItem[] = [];
     const activeIds = new Set<string>();
     const managedRelPaths = new Set<string>();
+    const ignoreItems: LinterIgnoreSyncItem[] = [];
     const presetItems: LinterPresetSyncItem[] = [];
     const missingPresetPlugins: MissingPresetPlugin[] = [];
+
+    for (const ignoreProfile of manifest.ignores ?? []) {
+        if (!ignoreProfile.always && ignoreProfile.group !== 'global' && !selectedSet.has(ignoreProfile.group)) continue;
+
+        activeIds.add(ignoreProfile.id);
+        managedRelPaths.add(path.join(targetDir, IGNORES_DIR_NAME, ignoreProfile.file).replace(/\\/g, '/'));
+        const current = installed[ignoreProfile.id];
+        const srcIgnore = path.join(assetsDir, IGNORES_DIR_NAME, ignoreProfile.file);
+        const destIgnore = path.join(projectDir, targetDir, ONLY_ONE_DIR_NAME, IGNORES_DIR_NAME, ignoreProfile.file);
+        const fileState = await comparePresetFile(srcIgnore, destIgnore);
+
+        if (!current) {
+            ignoreItems.push({
+                ...ignoreProfile,
+                action: fileState === 'missing' ? 'ADD' : fileState === 'modified' ? 'UPDATE' : 'KEEP',
+                ...(fileState === 'modified' ? { contentChanged: true } : {}),
+            });
+        } else if (current.version !== ignoreProfile.version) {
+            ignoreItems.push({
+                ...ignoreProfile,
+                action: 'UPDATE',
+                installedVersion: current.version,
+                ...(fileState !== 'same' ? { contentChanged: true } : {}),
+            });
+        } else if (fileState !== 'same') {
+            ignoreItems.push({
+                ...ignoreProfile,
+                action: 'UPDATE',
+                contentChanged: true,
+                installedVersion: current.version,
+            });
+        } else {
+            ignoreItems.push({
+                ...ignoreProfile,
+                action: 'KEEP',
+                installedVersion: current.version,
+            });
+        }
+    }
 
     for (const preset of manifest.presets ?? []) {
         if (!selectedSet.has(preset.group)) continue;
@@ -391,6 +447,20 @@ export async function inspectLinterSync(projectDir: string, options: LinterSyncO
         if (isCustomRuleIdOrPath(installedId)) continue;
 
         if (!activeIds.has(installedId)) {
+            if (installedId.startsWith(`${IGNORES_DIR_NAME}/`)) {
+                const ignoreGroup = installedId.slice(`${IGNORES_DIR_NAME}/`.length) as LinterGroup | 'global';
+                ignoreItems.push({
+                    id: installedId,
+                    action: 'DELETE',
+                    group: ignoreGroup,
+                    version: rec.version,
+                    file: `${ignoreGroup}.js`,
+                    installedVersion: rec.version,
+                    description: 'Removed from active stacks or source manifest',
+                });
+                continue;
+            }
+
             if (installedId.startsWith(`${PRESETS_DIR_NAME}/`)) {
                 const presetGroup = installedId.slice(`${PRESETS_DIR_NAME}/`.length) as LinterGroup;
                 presetItems.push({
@@ -422,6 +492,7 @@ export async function inspectLinterSync(projectDir: string, options: LinterSyncO
         items,
         targetDir,
         projectDir,
+        ignoreItems,
         presetItems,
         selectedStacks,
         hasCustomConfig,
@@ -468,6 +539,7 @@ function formatGroupedRuleBlocks(pluginName: string, rules: Array<{ severity: Li
 
 function generateStandaloneConfig(
     pluginName: string,
+    ignores: LinterIgnoreManifest[],
     presets: LinterPresetManifest[],
     rules: Array<{ severity: LinterSeverity; manifest: LinterRuleManifest }>,
 ): string {
@@ -495,6 +567,12 @@ function generateStandaloneConfig(
 
     if (presetByGroup.has('design-system')) extraPluginImports.push("import tailwindcss from 'eslint-plugin-tailwindcss';");
 
+    const ignoreImportLines = ignores.map((ig) => {
+        const varName = `${toCamelVar(ig.group)}Ignores`;
+        return `import ${varName} from './${IGNORES_DIR_NAME}/${ig.file}';`;
+    });
+    const ignoreSpreadLines = ignores.map((ig) => `    ${toCamelVar(ig.group)}Ignores,`);
+
     const presetImportLines = presets.map((p) => {
         const varName = `${toCamelVar(p.group)}Preset`;
         return `import ${varName} from './${PRESETS_DIR_NAME}/${p.file}';`;
@@ -629,6 +707,7 @@ function generateStandaloneConfig(
         ...extraPluginImports,
         "import tseslint from 'typescript-eslint';",
         '',
+        ...ignoreImportLines,
         ...presetImportLines,
         ruleImports,
         '',
@@ -643,18 +722,7 @@ function generateStandaloneConfig(
         '',
         '// --- base ---',
         'const baseConfig = [',
-        '    {',
-        '        ignores: [',
-        "            'dist/**',",
-        "            'node_modules/**',",
-        "            '.agents/**',",
-        "            'docs/**',",
-        "            '**/*.html',",
-        "            '**/*.js',",
-        "            '**/*.mjs',",
-        "            'eslint-rules/**',",
-        '        ],',
-        '    },',
+        ...ignoreSpreadLines,
         '    {',
         '        linterOptions: {',
         '            noInlineConfig: true,',
@@ -721,6 +789,22 @@ export async function applyLinterSync(projectDir: string, options: LinterSyncO
         lockEntries.push({ id: rule.id, type: 'linter', files: [relFile], version: rule.version });
     }
 
+    const activeIgnores = proposal.ignoreItems.filter((i) => i.action !== 'DELETE');
+    if (activeIgnores.length > 0) {
+        const ignoresDestDir = path.join(onlyOneRoot, IGNORES_DIR_NAME);
+        await fs.mkdir(ignoresDestDir, { recursive: true });
+
+        for (const ignoreProfile of activeIgnores) {
+            const srcIgnore = path.join(assetsDir, IGNORES_DIR_NAME, ignoreProfile.file);
+            const destIgnore = path.join(ignoresDestDir, ignoreProfile.file);
+            await fs.copyFile(srcIgnore, destIgnore);
+            const relIgnoreFile = path.join(proposal.targetDir, ONLY_ONE_DIR_NAME, IGNORES_DIR_NAME, ignoreProfile.file).replace(/\\/g, '/');
+            copiedFiles.push(relIgnoreFile);
+            lockEntries.push({ id: ignoreProfile.id, type: 'linter', files: [relIgnoreFile], version: ignoreProfile.version });
+        }
+
+        await fs.copyFile(path.join(assetsDir, IGNORES_DIR_NAME, 'index.js'), path.join(ignoresDestDir, 'index.js'));
+        copiedFiles.push(path.join(proposal.targetDir, ONLY_ONE_DIR_NAME, IGNORES_DIR_NAME, 'index.js').replace(/\\/g, '/'));
+    }
+
     const activePresets = proposal.presetItems.filter((p) => p.action !== 'DELETE');
     if (activePresets.length > 0) {
         const presetsDestDir = path.join(onlyOneRoot, PRESETS_DIR_NAME);
@@ -741,7 +825,7 @@ export async function applyLinterSync(projectDir: string, options: LinterSyncO
     }
 
     const configPath = path.join(onlyOneRoot, 'only-one.config.mjs');
-    await fs.writeFile(configPath, generateStandaloneConfig(manifest.pluginName, activePresets, activeRules), 'utf-8');
+    await fs.writeFile(configPath, generateStandaloneConfig(manifest.pluginName, activeIgnores, activePresets, activeRules), 'utf-8');
     await recordInstalledAssetsBatch(projectDir, lockEntries, false);
 
     const customDir = path.join(destRoot, CUSTOM_DIR_NAME);
@@ -762,7 +846,7 @@ export async function applyLinterSync(projectDir: string, options: LinterSyncO
     if (options.prune) {
         const lockfile = await readInstalledLockfile(projectDir);
 
-        for (const item of [...proposal.items, ...proposal.presetItems]) {
+        for (const item of [...proposal.items, ...proposal.ignoreItems, ...proposal.presetItems]) {
             if (item.action !== 'DELETE') continue;
 
             if (isCustomRuleIdOrPath(item.id)) continue;
```

### 11. `[NEW]` `assets/devenv/linter/ignores/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Chưa có tài liệu mô tả 4 global ignore profile và cách override qua `custom/`.
- **Target Symbols / AST Seams**: Overview table & `custom/` override guidance.
- **Invariants**: Ghi rõ mọi object chỉ chứa duy nhất `ignores` để giữ hiệu lực global trong ESLint Flat Config.
- **Depends On**: `assets/devenv/linter/ignores/global.js`, `assets/devenv/linter/ignores/reactjs.js`, `assets/devenv/linter/ignores/nextjs.js`, `assets/devenv/linter/ignores/nestjs.js`.

> **Action**: Tạo `ignores/README.md` liệt kê 4 profile và patterns mặc định.

```diff
diff --git a/assets/devenv/linter/ignores/README.md b/assets/devenv/linter/ignores/README.md
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/ignores/README.md
@@ -0,0 +1,24 @@
+# Only-One ESLint Global Ignore Profiles (`assets/devenv/linter/ignores`)
+
+Thư mục này quản lý tập trung các **global ignore patterns** cho ESLint v9 Flat Config, tách khỏi `src/core/linter/sync.ts`.
+Mỗi module xuất duy nhất một object `{ ignores: [...] }` (không kèm `files` hoặc `rules`) để giữ hiệu lực toàn cục.
+
+| Profile ID | Version | Phạm vi áp dụng | Patterns mặc định |
+| :--- | :--- | :--- | :--- |
+| `ignores/global` | `1.0.0` | Luôn bật cho mọi dự án (`always: true`) | `dist/**`, `node_modules/**`, `.agents/**`, `only-one/**`, `docs/**`, `**/*.html`, `**/*.js`, `**/*.mjs`, `eslint-rules/**` |
+| `ignores/reactjs` | `1.0.0` | `reactjs-spa`, `nextjs-app` | `build/**`, `storybook-static/**`, `.vite/**` |
+| `ignores/nextjs` | `1.0.0` | `nextjs-app` | `.next/**`, `out/**`, `next-env.d.ts`, `.vercel/**` |
+| `ignores/nestjs` | `1.0.0` | `nestjs-api` | `coverage/**`, `migrations/**`, `prisma/generated/**` |
+
+## Tùy chỉnh riêng theo dự án
+
+Không sửa trực tiếp các file trong `eslint-rules/only-one-rule/ignores/` vì CLI sẽ phát hiện drift và ghi đè khi đồng bộ lại.
+Đặt các pattern riêng của dự án trong `eslint-rules/custom/custom.config.mjs`:
+
+```js
+export default [
+    {
+        ignores: ['src/generated/**'],
+    },
+];
+```
```

### 12. `[MODIFY]` `assets/devenv/linter/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Tài liệu tổng quan `assets/devenv/linter/README.md` chưa liệt kê thư mục `ignores/`.
- **Target Symbols / AST Seams**: Header summary, `## 1. Cấu trúc thư mục`.
- **Invariants**: Giữ nguyên thông tin `presets/` và `rules/`; chỉ bổ sung nhánh `ignores/`.
- **Depends On**: `assets/devenv/linter/ignores/global.js`, `assets/devenv/linter/ignores/reactjs.js`, `assets/devenv/linter/ignores/nextjs.js`, `assets/devenv/linter/ignores/nestjs.js`.

> **Action**: Bổ sung mục `ignores/` vào mô tả và cây thư mục trong `README.md`.

```diff
diff --git a/assets/devenv/linter/README.md b/assets/devenv/linter/README.md
--- a/assets/devenv/linter/README.md
+++ b/assets/devenv/linter/README.md
@@ -1,7 +1,8 @@
 # Only-One ESLint Suite (`assets/devenv/linter`)
 
-Bộ ESLint tập trung gồm **8 presets** và **40 custom rules** (mặc định `'error'`), đi kèm **8 combos** (4 main + 4 addon) để thiết lập nhanh và đồng nhất cho TypeScript, ReactJS, Next.js App Router, NestJS, Test và Design System.
+Bộ ESLint tập trung gồm **4 global ignore profiles**, **8 presets** và **40 custom rules** (mặc định `'error'`), đi kèm **8 combos** (4 main + 4 addon) để thiết lập nhanh và đồng nhất cho TypeScript, ReactJS, Next.js App Router, NestJS, Test và Design System.
 
+- Chi tiết từng ignore profile: [ignores/README.md](ignores/README.md)
 - Chi tiết từng preset: [presets/README.md](presets/README.md)
 - Chi tiết từng custom rule: [rules/README.md](rules/README.md)
 - Nguồn sự thật máy đọc (SSOT): [manifest.json](manifest.json) · [combos.json](combos.json)
@@ -15,6 +16,13 @@ assets/devenv/linter/
 ├── combos.json                    # SSOT: 4 main combos + 4 addons & quy tắc nhận diện tự động
 ├── index.js                       # Plugin entrypoint xuất toàn bộ custom rules
-├── eslint.config.mjs              # Mẫu cấu hình import-only cho project đích
+├── ignores/                       # 4 global ignore profiles (global, reactjs, nextjs, nestjs)
+│   ├── README.md
+│   ├── index.js
+│   ├── global.js
+│   ├── reactjs.js
+│   ├── nextjs.js
+│   └── nestjs.js
+├── templates/                     # Mẫu cấu hình import-only cho project đích
+│   └── eslint.config.mjs
 ├── presets/                       # 8 preset config rules có sẵn từ ESLint & plugins
 │   ├── README.md
 │   ├── index.js
@@ -42,6 +50,7 @@ assets/devenv/linter/
 ```
 
 Khi chạy `/only-one-eslint-setup` trên project đích:
+- `eslint-rules/only-one-rule/ignores/` — chứa global ignore profiles được chọn theo combo (`global` luôn bật).
 - `eslint-rules/presets/` — chứa preset được chọn theo combo.
 - `eslint-rules/rules/` — chứa custom rule mặc định từ `only-one-cli`.
 - `eslint-rules/custom/` — chứa rule nghiệp vụ đặc thù của riêng project (không ghi đè).
```

### 13. `[NEW]` `assets/devenv/linter/templates/eslint.config.mjs`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Di chuyển file mẫu cấu hình `eslint.config.mjs` khỏi root vào `templates/` để root chỉ giữ `README.md`, `index.js`, `manifest.json`, `combos.json`.
- **Target Symbols / AST Seams**: Default export array (`[...onlyOneConfig, ...customConfig]`).
- **Invariants**: Giữ nguyên nội dung import-only 4 dòng để không thay đổi mẫu cấu hình dự án đích.
- **Depends On**: None.

> **Action**: Tạo bản sao file mẫu `templates/eslint.config.mjs`.

```diff
diff --git a/assets/devenv/linter/templates/eslint.config.mjs b/assets/devenv/linter/templates/eslint.config.mjs
new file mode 100644
--- /dev/null
+++ b/assets/devenv/linter/templates/eslint.config.mjs
@@ -0,0 +1,4 @@
+import customConfig from './eslint-rules/custom/index.mjs';
+import onlyOneConfig from './eslint-rules/only-one.config.mjs';
+
+export default [...onlyOneConfig, ...customConfig];
```

### 14. `[DELETE]` `assets/devenv/linter/eslint.config.mjs`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Xoá file mẫu cũ ở root sau khi chuyển sang `templates/eslint.config.mjs`.
- **Target Symbols / AST Seams**: Legacy root template file.
- **Invariants**: Không có file `src/` hoặc `test/` nào import trực tiếp `assets/devenv/linter/eslint.config.mjs`.
- **Depends On**: None.

> **Action**: Xoá file `eslint.config.mjs` cũ ở root.

```diff
diff --git a/assets/devenv/linter/eslint.config.mjs b/assets/devenv/linter/eslint.config.mjs
deleted file mode 100644
--- a/assets/devenv/linter/eslint.config.mjs
+++ /dev/null
@@ -1,4 +0,0 @@
-import customConfig from './eslint-rules/custom/index.mjs';
-import onlyOneConfig from './eslint-rules/only-one.config.mjs';
-
-export default [...onlyOneConfig, ...customConfig];
```
