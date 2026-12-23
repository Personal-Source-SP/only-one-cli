---
status: fixed
slug: 202612231107-debug-eslint-preset-diff
created_at: 2026-12-23T11:07:44+07:00
started_at: 2026-12-23 11:07:44
completed_at: 2026-12-23
reproduction_test: npx vitest run test/core/linter/sync.test.ts
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Debug: Thiếu diff phiên bản/nội dung và theo dõi lockfile cho ESLint presets

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch`
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR tiếng Việt + ghi `task name` + dọn worktree khi có PR URL
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **Thực tế**: Khi chạy `only-one setup --linter --dry-run --json`, `presetItems` chỉ trả metadata tĩnh (`id`, `group`, `file`, `version`, `requiredPlugins`, `description`) mà không có `action`, `installedVersion` hay cờ diff nội dung. `only-one/installed.json` không lưu bất kỳ key `presets/*` nào. Skill `only-one-eslint-setup` chỉ báo trạng thái plugin (`✅ Đủ plugin` / `⚠️ Thiếu`) mà không diff `presets/*.js`.
- **Kỳ vọng**: `presetItems` trả đủ `action` (`ADD`/`UPDATE`/`KEEP`/`DELETE`), `installedVersion`, và `contentChanged` (so sánh file thực tế trên đĩa). `applyLinterSync` lưu `presets/*` vào `only-one/installed.json`. Skill `only-one-eslint-setup` hiển thị hành động/phiên bản preset và liệt kê rule mới/sửa bên trong preset.
- **Phạm vi ảnh hưởng**: `src/core/linter/sync.ts`, `assets/agents/skills/only-one-eslint-setup/SKILL.md`, và `test/core/linter/sync.test.ts`.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: Cài đặt linter vào repo tạm bằng `applyLinterSync`, sửa nội dung `eslint-rules/only-one-rule/presets/clean-code.js` để giả lập preset cũ, rồi gọi `inspectLinterSync`.
- **Red Test**: Ca kiểm thử tái hiện phát hiện `lockfilePresetKeys: []` và `presetItem` thiếu `action`/`installedVersion`/`contentChanged`.
- **Lệnh chạy**: `npx tsx /Users/kiem/.gemini/antigravity/brain/a18ec905-e9d1-43aa-b27e-b35335db2790/scratch/repro-preset-drift.mts`

### Evidence (Bằng chứng thực nghiệm)
- **Dữ kiện quan sát**:
  - `lockfilePresetKeys: []` sau khi `applyLinterSync(dir, { stacks: ['clean-code', 'imports'] })` chạy thành công.
  - `presetItem` chỉ có `{ id, group, file, version: "1.5.0", requiredPlugins, description }` — không có `action`, `installedVersion`, `contentChanged`.
- **Vị trí lỗi**:
  - [sync.ts](file:///Users/kiem/Sources/Personal/only-one-cli/src/core/linter/sync.ts#L100): `LinterSyncProposal.presetItems` khai báo kiểu `LinterPresetManifest[]`.
  - [sync.ts](file:///Users/kiem/Sources/Personal/only-one-cli/src/core/linter/sync.ts#L292-L300): `inspectLinterSync` đẩy thẳng `preset` vào `presetItems` mà không đọc lockfile hay diff nội dung file.
  - [sync.ts](file:///Users/kiem/Sources/Personal/only-one-cli/src/core/linter/sync.ts#L658-L670): `applyLinterSync` chép `presets/*.js` nhưng không ghi vào `lockEntries`.
  - [SKILL.md](file:///Users/kiem/Sources/Personal/only-one-cli/assets/agents/skills/only-one-eslint-setup/SKILL.md#L48-L51): Bảng presets chỉ có cột `Tệp preset | Nhóm | Trạng thái plugin trong package.json`.

### Root Cause (Nguyên nhân gốc rễ)
- **Nguyên nhân cơ học**: CLI chỉ áp dụng vòng đời lockfile (`ADD`/`UPDATE`/`KEEP`/`DELETE`) cho `manifest.rules`, bỏ sót `manifest.presets`.
- **Cơ chế kích hoạt**: Khi CLI nâng cấp hoặc thêm rule mới vào `assets/devenv/linter/presets/*.js`, cả `installed.json`, JSON `--dry-run` lẫn báo cáo của skill đều không phát hiện thay đổi preset.
- **Ràng buộc bị vi phạm**: Hợp đồng Single Source of Truth (`only-one/installed.json`) và Proposal-First Approval Gate (hiển thị đầy đủ mọi thay đổi trước khi áp dụng).

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- **Giả thuyết người dùng thêm sai rule vào preset**: Bác bỏ bằng thực nghiệm tái hiện ở repo tạm sạch — cả 2 bước ghi lockfile và trả `presetItems` đều thiếu logic tracking ở mã nguồn CLI.

### Fix Constraints (Ràng buộc khi vá lỗi)
- Giữ nguyên toàn bộ field hiện có của `LinterPresetManifest` trong `presetItems` để tương thích ngược.
- Không để `presets/*` lọt vào mảng `items` (vốn chỉ chứa custom AST rules) khi tạo mục `DELETE`.
- Không sửa `managedRelPaths` hay logic `custom/` ngoài phạm vi lỗi đã chứng minh.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    participant Skill as only-one-eslint-setup
    participant CLI as inspectLinterSync / applyLinterSync
    participant Lock as only-one/installed.json
    participant Disk as eslint-rules/only-one-rule/presets/

    Skill->>CLI: setup --linter --dry-run --json
    CLI->>Lock: Đọc installed.linter (chỉ có rules/*)
    CLI-->>Skill: presetItems (thiếu action, installedVersion, diff)
    CLI->>Disk: applyLinterSync chép presets/*.js
    CLI--xLock: Không ghi presets/* vào installed.json
    Skill--xSkill: Chỉ hiện trạng thái plugin, bỏ qua rule mới trong preset
```

### Directory Structure Changes
```text
src/core/linter/
└── [MODIFY] sync.ts                                 # Track presets/* in lockfile and compute ADD/UPDATE/KEEP/DELETE + contentChanged
assets/agents/skills/only-one-eslint-setup/
└── [MODIFY] SKILL.md                                # Require preset action/version reporting and diffing changed rules inside presets
test/core/linter/
└── [MODIFY] sync.test.ts                            # Regression tests for preset lockfile tracking, drift diff, and orphan pruning
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: Phát hiện thay đổi trong ESLint Presets khi chạy `only-one-eslint-setup` [BUGFIX]
- **User Story**: Là lập trình viên dùng `only-one-eslint-setup`, tôi cần thấy rõ preset nào thêm mới, cập nhật hoặc lệch nội dung so với kho CLI để không bỏ sót rule mới.
- **Actual Defect Scenario**: Preset đã tồn tại bị chỉnh sửa hoặc tăng version nhưng `inspectLinterSync` vẫn chỉ trả metadata tĩnh và `installed.json` không có `presets/*`.
  - *Test trường hợp: Kiểm tra tái hiện lỗi không theo dõi preset và không phát hiện drift (TC-01)*
  - *Serving Files*:
    - `[TEST]` `test/core/linter/sync.test.ts`
    - `[MODIFY]` `src/core/linter/sync.ts`
- **Expected Acceptance Scenario**: `applyLinterSync` ghi `presets/*` vào `only-one/installed.json`; `inspectLinterSync` trả `action`, `installedVersion`, `contentChanged`; skill `only-one-eslint-setup` yêu cầu hiện action/version và diff rule trong preset.
  - *Test trường hợp: Kiểm tra vòng đời ADD/UPDATE/KEEP/DELETE và prune của preset (TC-02, TC-03)*
  - *Serving Files*:
    - `[MODIFY]` `src/core/linter/sync.ts`
    - `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`

## Section 3. Test Cases & Verification Matrix

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | `only-one/installed.json` không lưu `presets/*` | `TC-01`, Task 1, Task 2 | 🟢 100% Phủ |
| **`DEF-2`** | `presetItems` thiếu `action`, `installedVersion`, `contentChanged` | `TC-02`, Task 1, Task 2 | 🟢 100% Phủ |
| **`DEF-3`** | Preset mồ côi không được báo `DELETE` riêng và không bị lẫn vào `items` | `TC-03`, Task 1, Task 2 | 🟢 100% Phủ |
| **`DEF-4`** | Skill `only-one-eslint-setup` không yêu cầu hiển thị action/version và diff `presets/*.js` | Task 3 | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `DEF-1` | `sync.ts` | `records preset versions in installed.json` | Chạy `applyLinterSync` với `['clean-code', 'imports', 'nestjs']` | `lockfile.installed.linter['presets/clean-code']` tồn tại với đúng `version` | Unit | `[x]` |
| `TC-02` | `DEF-2` | `sync.ts` | `reports ADD, KEEP, and UPDATE with contentChanged for presetItems` | Trước cài (`ADD`), sau cài (`KEEP`), sửa file preset hoặc đổi `installed.json` version (`UPDATE`) | `action` và `installedVersion` / `contentChanged` chính xác | Unit | `[x]` |
| `TC-03` | `DEF-3` | `sync.ts` | `reports orphaned presets as DELETE in presetItems without leaking into items` | Đã cài `nestjs`, sau đó inspect/apply với `['clean-code']` và `prune: true` | `presetItems` có `presets/nestjs` (`DELETE`), `items` không chứa `presets/*`, `prune` xóa file & lockfile | Unit | `[x]` |

### Automated Test Execution Commands
- `npx vitest run test/core/linter/sync.test.ts`
- `npx vitest run test/commands/setup/linter.test.ts`

## Section 4. File Changes

### 1. `[MODIFY]` `test/core/linter/sync.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: `sync.test.ts` chưa kiểm tra việc ghi `presets/*` vào `only-one/installed.json`, trả `action`/`installedVersion`/`contentChanged` trong `presetItems`, và prune preset mồ côi.
- **Target Symbols / AST Seams**: `describe('Linter Sync Engine')`.
- **Invariants**: Mọi ca kiểm thử hiện có phải tiếp tục xanh; ca mới phải fail trước khi vá `sync.ts` và pass sau khi vá.

> **Action**: Thêm assertions và test hồi quy cho vòng đời tracking và diff của `presetItems`.

**Test checklist**
- [x] Đã tái sử dụng helper `createTempProject` hiện có.
- [x] Không lặp lại thiết lập dư thừa.
- [x] Test chỉ bao phủ hành vi lỗi cần vá.
- [x] Sử dụng Vitest sẵn có của dự án.
- **Decision**: Tái sử dụng trực tiếp fixture `createTempProject` trong `test/core/linter/sync.test.ts`.
- **Rejected alternative**: Tạo file test mới tách riêng vì sẽ nhân đôi boilerplate tạo/xóa thư mục tạm.

```diff
@@ -78,6 +78,8 @@ describe('Linter Sync Engine', () => {
 
         const lockfile = await readInstalledLockfile(dir);
         expect(lockfile.installed.linter?.['nestjs/layer-boundaries']?.version).toBe('1.0.0');
+        expect(lockfile.installed.linter?.['presets/clean-code']?.version).toBeDefined();
+        expect(lockfile.installed.linter?.['presets/nestjs']?.version).toBeDefined();
     });
 
     it('prunes orphaned linter rules from disk and lockfile when prune is enabled', async () => {
@@ -154,4 +156,39 @@ describe('Linter Sync Engine', () => {
         expect(res.prunedIds).not.toContain('custom/biz-only');
         await expect(fs.access(customRulePath)).resolves.toBeUndefined();
     });
+
+    it('reports ADD, KEEP, UPDATE (content drift), and DELETE on presetItems without leaking into items', async () => {
+        const dir = await createTempProject({
+            dependencies: { '@nestjs/core': '^11.0.0' },
+            devDependencies: { typescript: '^5.0.0' },
+        });
+
+        const beforeInstall = await inspectLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
+        expect(beforeInstall.presetItems.find((p) => p.id === 'presets/clean-code')?.action).toBe('ADD');
+
+        await applyLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
+        const afterInstall = await inspectLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
+        const cleanPreset = afterInstall.presetItems.find((p) => p.id === 'presets/clean-code');
+        expect(cleanPreset?.action).toBe('KEEP');
+        expect(cleanPreset?.installedVersion).toBe(cleanPreset?.version);
+
+        const presetPath = path.join(dir, 'eslint-rules', 'only-one-rule', 'presets', 'clean-code.js');
+        await fs.appendFile(presetPath, '\n// stale preset drift\n', 'utf-8');
+        const afterDrift = await inspectLinterSync(dir, { stacks: ['clean-code', 'nestjs'] });
+        const driftedPreset = afterDrift.presetItems.find((p) => p.id === 'presets/clean-code');
+        expect(driftedPreset?.action).toBe('UPDATE');
+        expect(driftedPreset?.contentChanged).toBe(true);
+        expect(driftedPreset?.installedVersion).toBe(driftedPreset?.version);
+
+        const orphanProposal = await inspectLinterSync(dir, { stacks: ['clean-code'] });
+        expect(orphanProposal.presetItems.find((p) => p.id === 'presets/nestjs')?.action).toBe('DELETE');
+        expect(orphanProposal.items.some((item) => item.id.startsWith('presets/'))).toBe(false);
+
+        const pruned = await applyLinterSync(dir, { prune: true, stacks: ['clean-code'] });
+        expect(pruned.prunedIds).toContain('presets/nestjs');
+        const lockfile = await readInstalledLockfile(dir);
+        expect(lockfile.installed.linter?.['presets/nestjs']).toBeUndefined();
+        await expect(fs.access(path.join(dir, 'eslint-rules', 'only-one-rule', 'presets', 'nestjs.js'))).rejects.toThrow();
+    });
 });
```

### 2. `[MODIFY]` `src/core/linter/sync.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `inspectLinterSync` chưa đối chiếu `presets/*` với lockfile hoặc file trên đĩa, và `applyLinterSync` chưa ghi/prune `presets/*` trong `only-one/installed.json`.
- **Target Symbols / AST Seams**: `LinterPresetSyncItem`, `LinterSyncProposal`, `comparePresetFile`, `inspectLinterSync`, `applyLinterSync`.
- **Invariants**: Giữ nguyên toàn bộ field `LinterPresetManifest` trong `presetItems`, không đẩy `presets/*` vào `items`, và không bao giờ prune `custom/`.

> **Action**: Bổ sung kiểu `LinterPresetSyncItem`, helper diff file `comparePresetFile`, tracking lockfile và pruning cho `presets/*`.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Lưu `presets/*` trong cùng bucket `lockfile.installed.linter` và tái sử dụng `recordInstalledAssetsBatch` / `removeInstalledAsset` sẵn có.
- **Rejected alternative**: Tạo bucket `presets` mới trong `installed.json` vì phải sửa schema lockfile dùng chung ngoài phạm vi lỗi.

```diff
@@ -39,6 +39,12 @@ export interface LinterPresetManifest {
     requiredPlugins: string[];
 }
 
+export interface LinterPresetSyncItem extends LinterPresetManifest {
+    action: 'ADD' | 'UPDATE' | 'DELETE' | 'KEEP';
+    contentChanged?: boolean;
+    installedVersion?: string;
+}
+
 export interface LinterManifest {
     pluginName: string;
     schemaVersion: number;
@@ -97,7 +103,7 @@ export interface LinterSyncProposal {
     hasTypeScriptParser: boolean;
     detectedStacks: LinterGroup[];
     selectedStacks: LinterGroup[];
-    presetItems: LinterPresetManifest[];
+    presetItems: LinterPresetSyncItem[];
     untrackedLocalRules: UntrackedLocalRule[];
     missingPresetPlugins: MissingPresetPlugin[];
     eslintVersion?: string;
@@ -273,8 +279,21 @@ async function readProjectDeps(projectDir: string): Promise<Record<string, strin
     }
 }
 
+async function comparePresetFile(srcPath: string, destPath: string): Promise<'missing' | 'same' | 'modified'> {
+    let destContent: string;
+
+    try {
+        destContent = await fs.readFile(destPath, 'utf-8');
+    } catch {
+        return 'missing';
+    }
+
+    const srcContent = await fs.readFile(srcPath, 'utf-8');
+    return srcContent === destContent ? 'same' : 'modified';
+}
+
 export async function inspectLinterSync(projectDir: string, options: LinterSyncOptions = {}): Promise<LinterSyncProposal> {
-    const { manifest } = await loadLinterManifest();
+    const { assetsDir, manifest } = await loadLinterManifest();
     const detected = await detectProjectStacks(projectDir);
     const selectedStacks = options.stacks && options.stacks.length > 0 ? options.stacks : detected.stacks;
     const selectedSet = new Set<LinterGroup>(selectedStacks);
@@ -286,15 +305,46 @@ export async function inspectLinterSync(projectDir: string, options: LinterSyncO
     const items: LinterSyncItem[] = [];
     const activeIds = new Set<string>();
     const managedRelPaths = new Set<string>();
-    const presetItems: LinterPresetManifest[] = [];
+    const presetItems: LinterPresetSyncItem[] = [];
     const missingPresetPlugins: MissingPresetPlugin[] = [];
 
     for (const preset of manifest.presets ?? []) {
         if (!selectedSet.has(preset.group)) continue;
 
-        presetItems.push(preset);
+        activeIds.add(preset.id);
         managedRelPaths.add(path.join(targetDir, PRESETS_DIR_NAME, preset.file).replace(/\\/g, '/'));
+        const current = installed[preset.id];
+        const srcPreset = path.join(assetsDir, PRESETS_DIR_NAME, preset.file);
+        const destPreset = path.join(projectDir, targetDir, ONLY_ONE_DIR_NAME, PRESETS_DIR_NAME, preset.file);
+        const fileState = await comparePresetFile(srcPreset, destPreset);
+
+        if (!current) {
+            presetItems.push({
+                ...preset,
+                action: fileState === 'missing' ? 'ADD' : fileState === 'modified' ? 'UPDATE' : 'KEEP',
+                ...(fileState === 'modified' ? { contentChanged: true } : {}),
+            });
+        } else if (current.version !== preset.version) {
+            presetItems.push({
+                ...preset,
+                action: 'UPDATE',
+                installedVersion: current.version,
+                ...(fileState !== 'same' ? { contentChanged: true } : {}),
+            });
+        } else if (fileState !== 'same') {
+            presetItems.push({
+                ...preset,
+                action: 'UPDATE',
+                contentChanged: true,
+                installedVersion: current.version,
+            });
+        } else {
+            presetItems.push({
+                ...preset,
+                action: 'KEEP',
+                installedVersion: current.version,
+            });
+        }
+
         const missing = preset.requiredPlugins.filter((pkg) => !(pkg in projectDeps));
         if (missing.length > 0) {
             missingPresetPlugins.push({ missing, file: preset.file, preset: preset.group });
@@ -341,6 +391,20 @@ export async function inspectLinterSync(projectDir: string, options: LinterSyncO
         if (isCustomRuleIdOrPath(installedId)) continue;
 
         if (!activeIds.has(installedId)) {
+            if (installedId.startsWith(`${PRESETS_DIR_NAME}/`)) {
+                const presetGroup = installedId.slice(`${PRESETS_DIR_NAME}/`.length) as LinterGroup;
+                presetItems.push({
+                    id: installedId,
+                    action: 'DELETE',
+                    group: presetGroup,
+                    version: rec.version,
+                    requiredPlugins: [],
+                    file: `${presetGroup}.js`,
+                    installedVersion: rec.version,
+                    description: 'Removed from active stacks or source manifest',
+                });
+                continue;
+            }
+
             const group = (installedId.split('/')[0] ?? 'clean-code') as unknown as LinterGroup;
             items.push({
                 group,
@@ -655,23 +719,26 @@ export async function applyLinterSync(projectDir: string, options: LinterSyncOpt
         lockEntries.push({ id: rule.id, type: 'linter', files: [relFile], version: rule.version });
     }
 
-    if (proposal.presetItems.length > 0) {
+    const activePresets = proposal.presetItems.filter((p) => p.action !== 'DELETE');
+
+    if (activePresets.length > 0) {
         const presetsDestDir = path.join(onlyOneRoot, PRESETS_DIR_NAME);
         await fs.mkdir(presetsDestDir, { recursive: true });
 
-        for (const preset of proposal.presetItems) {
+        for (const preset of activePresets) {
             const srcPreset = path.join(assetsDir, PRESETS_DIR_NAME, preset.file);
             const destPreset = path.join(presetsDestDir, preset.file);
             await fs.copyFile(srcPreset, destPreset);
-            copiedFiles.push(path.join(proposal.targetDir, ONLY_ONE_DIR_NAME, PRESETS_DIR_NAME, preset.file).replace(/\\/g, '/'));
+            const relPresetFile = path.join(proposal.targetDir, ONLY_ONE_DIR_NAME, PRESETS_DIR_NAME, preset.file).replace(/\\/g, '/');
+            copiedFiles.push(relPresetFile);
+            lockEntries.push({ id: preset.id, type: 'linter', files: [relPresetFile], version: preset.version });
         }
 
         await fs.copyFile(path.join(assetsDir, PRESETS_DIR_NAME, 'index.js'), path.join(presetsDestDir, 'index.js'));
         copiedFiles.push(path.join(proposal.targetDir, ONLY_ONE_DIR_NAME, PRESETS_DIR_NAME, 'index.js').replace(/\\/g, '/'));
     }
 
     const configPath = path.join(onlyOneRoot, 'only-one.config.mjs');
-    await fs.writeFile(configPath, generateStandaloneConfig(manifest.pluginName, proposal.presetItems, activeRules), 'utf-8');
+    await fs.writeFile(configPath, generateStandaloneConfig(manifest.pluginName, activePresets, activeRules), 'utf-8');
     await recordInstalledAssetsBatch(projectDir, lockEntries, false);
 
     const customDir = path.join(destRoot, CUSTOM_DIR_NAME);
@@ -691,8 +758,8 @@ export async function applyLinterSync(projectDir: string, options: LinterSyncOpt
     if (options.prune) {
         const lockfile = await readInstalledLockfile(projectDir);
 
-        for (const item of proposal.items) {
-            if (item.action !== 'DELETE') continue;
+        for (const item of [...proposal.items, ...proposal.presetItems]) {
+            if (item.action !== 'DELETE') continue;
 
             if (isCustomRuleIdOrPath(item.id)) continue;
```

### 3. `[MODIFY]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `docs`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 2.
- **Context**: `SKILL.md` chỉ hướng dẫn hiện bảng preset theo trạng thái plugin mà không đọc `action`/`installedVersion`/`contentChanged` hay bắt buộc diff `presets/*.js`.
- **Target Symbols / AST Seams**: `Step 1 — Deep Repository Profiling & Read-Only Preview`, `Step 2 — Present Proposal Report Table & Wait for Approval`.
- **Invariants**: Giữ nguyên quy tắc Proposal-First Approval Gate, chuẩn 100% `error`, và định dạng 1 rule trên 1 dòng.

> **Action**: Cập nhật hướng dẫn skill để đọc trạng thái preset từ CLI, diff nội dung `presets/*.js` khi có thay đổi, và báo cáo từng rule mới/sửa bên trong preset.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát cấu trúc `SKILL.md` hiện có.
- [x] Không thêm bước dư thừa ngoài quy trình 3 bước.
- [x] Diff tối thiểu, giữ nguyên văn phong ngắn gọn tiếng Việt.
- **Decision**: Mở rộng bảng Presets hiện có thêm cột `Hành động` và `Phiên bản` kèm mục bắt buộc diff rule khi `action` là `ADD`/`UPDATE`.
- **Rejected alternative**: Tạo thêm script riêng trong skill vì CLI `inspectLinterSync` đã cung cấp sẵn tín hiệu `action`/`installedVersion`/`contentChanged`.

```diff
@@ -22,7 +22,8 @@ NEVER copy ESLint rules or edit `eslint.config.*` before presenting a `[ADD]`/`[
    ```bash
    only-one setup --linter --dry-run --json
    ```
-2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, `presetItems`, `missingPresetPlugins`, `items`, `untrackedLocalRules`, and `hasCustomConfig`.
+2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, `presetItems` (including `action`, `installedVersion`, `version`, and `contentChanged`), `missingPresetPlugins`, `items`, `untrackedLocalRules`, and `hasCustomConfig`.
+   - For every preset with `action` in `['ADD', 'UPDATE']` (or `contentChanged: true`), diff `eslint-rules/only-one-rule/presets/<file>` against `assets/devenv/linter/presets/<file>` and list every newly added or changed rule inside that preset.
 3. **Filter to Essential Rules for Target `src/`**:
    - Read `assets/devenv/linter/combos.json` to match **1 main combo** (`nextjs-app`, `reactjs-spa`, `nestjs-api`, or `typescript-lib`) and applicable **add-on combos** (`design-system`, `tests-jest`, `tests-vitest`, `i18n`) using `detect.anyDeps`, `detect.noneDeps`, and `detect.requiredDirsAny`.
    - Inspect top-level `src/` structure (distinguish greenfield vs brownfield repos).
@@ -45,9 +46,9 @@ Present the Vietnamese grouped proposal report below. Put every ESLint rule on 1
 *(Cảnh báo môi trường nếu có `eslintWarning` / `parserWarning`)*
 
 #### 🧩 Presets (`eslint-rules/presets/`) & Plugin phụ thuộc
-| Tệp preset | Nhóm | Trạng thái plugin trong `package.json` |
-| :--- | :--- | :--- |
-| `eslint-rules/presets/<file>` | `<group>` | `<✅ Đủ plugin \| ⚠️ Thiếu: pkg-a, pkg-b>` |
+| Tệp preset | Nhóm | Hành động | Phiên bản | Trạng thái plugin trong `package.json` |
+| :--- | :--- | :--- | :--- | :--- |
+| `eslint-rules/only-one-rule/presets/<file>` | `<group>` | `<ADD \| UPDATE \| KEEP \| DELETE>` | `<installedVersion -> version \| version>` | `<✅ Đủ plugin \| ⚠️ Thiếu: pkg-a, pkg-b>` |
+
+*(Nếu có preset `ADD`/`UPDATE` hoặc `contentChanged: true`, liệt kê từng rule mới/sửa trong preset đó ở bảng 🟢/🟡 bên dưới, mỗi rule 1 dòng riêng.)*
 
 #### 🔴 Sắp Xóa (`Z` mục — cần bật `--prune`)
 | Rule ID | Nhóm | Lý do xóa |
```
