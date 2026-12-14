---
status: done
slug: integrate-ecc-gap-skills
created_at: 2026-12-14T03:13:00.000Z
started_at: 2026-12-14
completed_at: 2026-12-14
pr_url: ~
branch: ~
---

# Plan: Tích hợp 6 ECC Gap Skills và Batch Install theo Repo

## Section 1. Directory Structure Changes

```text
assets/
├── [MODIFY] types.ts                                 # Cập nhật comment ví dụ skillPath sang react-performance
└── agents/
    ├── combos/
    │   └── [MODIFY] index.ts                         # Gắn 6 ECC skills vào 3 combos và bump semver
    └── skills/
        └── [MODIFY] index.ts                         # Thêm 6 ECC skills và gỡ performance-optimization
src/core/skill/
├── [MODIFY] index.ts                                 # Gom batch skills.sh theo repo nguồn và fallback cài lẻ
└── remote/
    └── [MODIFY] skills-sh-installer.ts               # Thêm installSkillsBatchViaSkillsCli hỗ trợ nhiều --skill
test/
├── commands/
│   └── [MODIFY] global-commands.test.ts              # Bổ sung mock installSkillsBatchViaSkillsCli cho test offline
└── core/
    ├── [NEW]    skill-batch-install.test.ts          # Kiểm thử gom batch theo repo và fallback khi batch lỗi
    ├── [MODIFY] combo.test.ts                        # Kiểm thử 3 combos chứa đúng 6 ECC skills
    └── [MODIFY] skill-registry.test.ts               # Kiểm thử hợp đồng 6 ECC skills và xóa performance-optimization
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Remote skill manifest | `assets/agents/skills/index.ts:148-162` | `sourceType: 'skills.sh'`, `skillPath` khớp chính xác tên thư mục upstream (`CORE-009`). |
| Registry contract test | `test/core/skill-registry.test.ts:55-72` | Kiểm tra `version`, `source`, `sourceType`, `skillPath`, và `existsSync(localDir) === false`. |
| Combo completeness test | `test/core/combo.test.ts:124-188` | Dùng `buildComboDependencyPlan` và kiểm tra `not.toContain` cho ID đã gỡ. |
| Offline CLI mock | `test/commands/global-commands.test.ts:27-43` | Dùng `vi.mock` giữ `actual` và giả lập ghi `SKILL.md` vào `resolveToolDestinationPaths`. |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Tích hợp 6 ECC Gap Skills và thay thế `performance-optimization` [MODIFY]
- **User Story**: As a developer using `only-one-cli`, I want curated ECC gap skills integrated into `only-one-setup`, `frontend-flow`, and `backend-flow` so that my agent covers DB migrations, Postgres tuning, E2E/browser QA, React performance, and external tool discovery.
- **Before**: `backend-flow` thiếu hướng dẫn migration/Postgres; `frontend-flow` thiếu browser QA, E2E, và React perf chuẩn; `only-one-setup` thiếu `search-first`; `performance-optimization` chung chung tồn đọng không thuộc combo nào.
- **After**: 6 kỹ năng ECC (`database-migrations`, `postgres-patterns`, `browser-qa`, `e2e-testing`, `react-performance`, `search-first`) được đăng ký chuẩn `skills.sh` và phân bổ đúng 3 combos; `performance-optimization` bị gỡ khỏi registry.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Cài combo `backend-flow` tự động kéo `database-migrations` và `postgres-patterns`.
  - *Scenario 2 (Boundary / Edge Cases)*: Hợp đồng `CORE-009` xác minh tên 6 kỹ năng khớp tuyệt đối thư mục `skills/<name>/SKILL.md` và không có thư mục local thừa.
  - *Scenario 3 (Failure / Error Handling)*: Bất kỳ combo nào tham chiếu `performance-optimization` sẽ fail kiểm thử preflight ngay lập tức.

```mermaid
flowchart LR
    Old["47 Skills (Có performance-optimization)"] -->|"Cập nhật Registry và 3 Combos"| New["52 Skills (6 ECC Skills, Gỡ performance-optimization)"]
```

### Story 2: Cài đặt theo lô (Batch Install) theo Repo nguồn `skills.sh` kèm Fallback [MODIFY]
- **User Story**: As a developer running `only-one setup` or `only-one skill`, I want remote skills from the same repository installed in one batch call so that large repos like ECC are cloned only once.
- **Before**: `installSkills` gọi `installSkillViaSkillsCli` riêng cho từng skill, clone lặp lại toàn bộ repo ECC 6 lần khi cài 6 skills.
- **After**: `installSkills` gom các skill `skills.sh` theo `manifest.source`, gọi `installSkillsBatchViaSkillsCli` 1 lần duy nhất cho mỗi repo, và tự động fallback cài từng skill nếu batch nhiều skill bị lỗi.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Cài `database-migrations` và `postgres-patterns` cùng lúc chỉ phát sinh 1 lệnh `npx skills add affaan-m/everything-claude-code --skill database-migrations --skill postgres-patterns`.
  - *Scenario 2 (Boundary / Edge Cases)*: Skill đã tồn tại và không nằm trong `overwriteList` được đánh dấu `skipped` trước khi gom batch, không bị tải lại.
  - *Scenario 3 (Failure / Error Handling)*: Khi batch 2 skill gặp lỗi mạng hoặc thiếu 1 skill, hệ thống fallback cài từng skill riêng để bảo toàn skill thành công và báo `failed` đúng skill lỗi.

```mermaid
flowchart LR
    List["Danh sách Skills cần cài"] -->|"Gom nhóm theo source"| Batch["1 Lần Clone / Repo"]
    Batch -->|"Lỗi khi có > 1 skill"| Fallback["Hạ cấp cài từng Skill riêng"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix (Ma trận Test Case Chi tiết - Tầng Code BDD)
| Test ID | Scenario / BDD (Given - When - Then) | Phân loại | File kiểm thử |
| :--- | :--- | :--- | :--- |
| `TC-01` | Given `SKILLS` manifest, When kiểm tra 6 ECC skills, Then tất cả có `source: 'affaan-m/everything-claude-code'`, `sourceType: 'skills.sh'`, `skillPath: 'skills/<name>/SKILL.md'`, không có thư mục local, và không còn `performance-optimization`. | Happy Path | `test/core/skill-registry.test.ts` |
| `TC-02` | Given `COMBOS`, When chạy `buildComboDependencyPlan` cho `frontend-flow`, `backend-flow`, `only-one-setup`, Then mỗi combo chứa đúng tập ECC skills tương ứng và không chứa `performance-optimization`. | Happy Path | `test/core/combo.test.ts` |
| `TC-03` | Given 2 ECC skills (`database-migrations`, `postgres-patterns`) cài cho 1 tool, When gọi `installSkills`, Then `installSkillsBatchViaSkillsCli` chỉ chạy đúng 1 lần với cả 2 skill và ghi lockfile cho cả 2. | Happy Path | `test/core/skill-batch-install.test.ts` |
| `TC-04` | Given 1 skill đã tồn tại (không overwrite) và 1 skill mới cùng repo ECC, When gọi `installSkills`, Then skill cũ trả `skipped` và batch chỉ truyền skill mới. | Boundary / Edge | `test/core/skill-batch-install.test.ts` |
| `TC-05` | Given batch 2 skill ECC ném lỗi, When fallback chạy `installSkillViaSkillsCli` cho từng skill (1 thành công, 1 lỗi), Then kết quả trả về 1 `success` và 1 `failed` kèm thông điệp lỗi chi tiết. | Failure / Error | `test/core/skill-batch-install.test.ts` |
| `TC-06` | Given `only-one-setup` cài `--global`, When chạy `createComboCommand`, Then cài đặt hoàn tất offline không chạm mạng thật nhờ mock `installSkillsBatchViaSkillsCli`. | Integration | `test/commands/global-commands.test.ts` |

### 3.2. Runtime Sanity & Trial Execution Steps (Các bước Chạy thử Nghiệm thu Thực tế - Tầng Runtime BDD)

#### Trial 1: [CLI] Chạy bộ kiểm thử đơn vị và tích hợp mục tiêu
```bash
npx vitest run test/core/skill-registry.test.ts test/core/combo.test.ts test/core/skill-batch-install.test.ts test/commands/global-commands.test.ts
```
- *Kết quả mong đợi*: Exit code `0`, toàn bộ 4 test suites PASS 100%, không phát sinh kết nối mạng.

#### Trial 2: [CLI] Xác minh 6 ECC skills trên upstream skills.sh (Read-only)
```bash
npx -y skills add affaan-m/everything-claude-code --skill database-migrations --skill postgres-patterns --skill browser-qa --skill e2e-testing --skill react-performance --skill search-first --list
```
- *Kết quả mong đợi*: Exit code `0`, danh sách trả về xác nhận đầy đủ 6 tên kỹ năng tồn tại trên `affaan-m/everything-claude-code`.

#### Trial 3: [CLI] Kiểm tra lint và build TypeScript
```bash
npm run lint && npm run build
```
- *Kết quả mong đợi*: Exit code `0`, không lỗi ESLint, không lỗi biên dịch TypeScript.

## Section 4. File Changes

### Architectural Interaction Diagram

```mermaid
sequenceDiagram
    participant Caller as "installSkills (src/core/skill/index.ts)"
    participant Installer as "skills-sh-installer.ts"
    participant CLI as "npx skills add"
    participant Lock as "lockfile.ts"

    Caller->>Caller: "Filter skipped and group skills.sh by manifest.source"
    Caller->>Installer: "installSkillsBatchViaSkillsCli(source, skillNames[])"
    Installer->>CLI: "npx -y skills add <source> --skill s1 --skill s2 --copy"
    alt "Batch succeeds"
        Installer-->>Caller: "Resolved"
        Caller->>Lock: "saveSkillToLockfile per skill"
    else "Batch fails and skillNames.length > 1"
        loop "For each skill in batch"
            Caller->>Installer: "installSkillViaSkillsCli(source, skillName)"
            Installer-->>Caller: "success or failed result"
        end
    end
```

### 1. `[MODIFY]` `test/core/skill-registry.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Bộ test registry chưa kiểm tra 6 kỹ năng ECC mới và việc gỡ bỏ `performance-optimization`.
- **Target Symbols / AST Seams**: `describe('skill registry integrity')`.
- **Invariants**: Đảm bảo 6 kỹ năng ECC đúng `source`, `sourceType`, `skillPath`, không có bản local, và `performance-optimization` bị loại bỏ.

> **Action**: Thêm ca kiểm thử xác minh 6 ECC skills và khẳng định `performance-optimization` không còn trong `SKILLS`.

**Test checklist**
- [ ] Tái sử dụng `SKILLS`, `skillsDir`, và mẫu assert có sẵn trong file.
- [ ] Không tạo fixture trùng lặp hoặc gọi mạng thật.
- [ ] Chỉ kiểm thử hành vi thay đổi (6 ECC skills và xóa `performance-optimization`).
- [ ] Dùng Vitest toolchain hiện có của dự án.
- **Decision**: Đặt test trực tiếp trong `skill-registry.test.ts` để đi chung bộ hợp đồng `SKILLS`.
- **Rejected alternative**: Tạo file test registry mới gây phân mảnh bộ kiểm tra danh mục.

```diff
--- a/test/core/skill-registry.test.ts
+++ b/test/core/skill-registry.test.ts
@@ -71,6 +71,32 @@ describe('skill registry integrity', () => {
         }
     });
 
+    it('registers the 6 curated ECC gap skills from affaan-m/everything-claude-code without local copies', () => {
+        const eccSkillNames = [
+            'database-migrations',
+            'postgres-patterns',
+            'browser-qa',
+            'e2e-testing',
+            'react-performance',
+            'search-first',
+        ];
+
+        for (const name of eccSkillNames) {
+            const skill = SKILLS.find((entry) => entry.name === name);
+
+            expect(skill, `ECC skill '${name}' must be registered`).toMatchObject({
+                version: '0.0.1',
+                source: 'affaan-m/everything-claude-code',
+                sourceType: 'skills.sh',
+                skillPath: `skills/${name}/SKILL.md`,
+            });
+            expect(existsSync(join(skillsDir, name))).toBe(false);
+        }
+
+        expect(SKILLS.some(({ name }) => name === 'performance-optimization')).toBe(false);
+        expect(existsSync(join(skillsDir, 'performance-optimization'))).toBe(false);
+    });
+
     it('requires local SKILL.md with frontmatter name matching each local manifest', () => {
         for (const skill of SKILLS) {
             if (skill.sourceType === 'skills.sh' || skill.sourceType === 'github') {
```

### 2. `[MODIFY]` `test/core/combo.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Bộ test `COMBOS` chưa kiểm chứng 6 kỹ năng ECC trong 3 combo và cấm `performance-optimization`.
- **Target Symbols / AST Seams**: `describe('prebuilt combo completeness')`.
- **Invariants**: Mọi combo phải giải đúng tập kỹ năng mới và không tham chiếu `performance-optimization`.

> **Action**: Bổ sung assert cho 6 ECC skills ở 3 combos và thêm `performance-optimization` vào danh sách ID bị cấm.

**Test checklist**
- [ ] Tái sử dụng `productionRegistries` và `buildComboDependencyPlan` có sẵn.
- [ ] Không tạo mock thừa hay sửa logic preflight hiện tại.
- [ ] Chỉ kiểm thử phần thay đổi trên 3 combos.
- [ ] Dùng Vitest toolchain hiện có.
- **Decision**: Mở rộng trực tiếp bảng `it.each` và test `only-one-setup` trong `combo.test.ts`.
- **Rejected alternative**: Tách file test riêng cho ECC combos gây trùng lặp preflight.

```diff
--- a/test/core/combo.test.ts
+++ b/test/core/combo.test.ts
@@ -125,25 +125,28 @@ describe('prebuilt combo completeness', () => {
         {
             comboId: 'frontend-flow',
             technologySkill: 'only-one-nextjs-development',
+            expectedEccSkills: ['browser-qa', 'e2e-testing', 'react-performance'],
             architectureRule: 'typescript-architecture',
             stackMcps: [],
             forbiddenSkill: 'only-one-nestjs-development',
         },
         {
             comboId: 'backend-flow',
             technologySkill: 'only-one-nestjs-development',
+            expectedEccSkills: ['database-migrations', 'postgres-patterns'],
             architectureRule: 'typescript-architecture',
             stackMcps: [],
             forbiddenSkill: 'only-one-nextjs-development',
         },
-    ])('$comboId resolves complete stack mapping', ({ comboId, technologySkill, architectureRule, stackMcps, forbiddenSkill }) => {
+    ])('$comboId resolves complete stack mapping', ({ comboId, technologySkill, expectedEccSkills, architectureRule, forbiddenSkill }) => {
         const combo = COMBOS.find(({ id }) => id === comboId);
         expect(combo).toBeDefined();
 
         if (!combo) return;
 
         const plan = buildComboDependencyPlan(combo, productionRegistries);
         expect(plan.skills).toContain(technologySkill);
+        expect(plan.skills).toEqual(expect.arrayContaining(expectedEccSkills));
         expect(plan.rules).toEqual(expect.arrayContaining([architectureRule]));
         expect(new Set(plan.skills).size).toBe(plan.skills.length);
         expect(new Set(plan.workflows).size).toBe(plan.workflows.length);
@@ -174,6 +177,7 @@ describe('prebuilt combo completeness', () => {
                 'only-one-agent-setup',
                 'only-one-ide-setup',
                 'only-one-doctor',
+                'search-first',
             ]),
         );
     });
@@ -185,6 +189,7 @@ describe('prebuilt combo completeness', () => {
         expect(referencedIds).not.toContain('architecture-stack');
         expect(referencedIds).not.toContain('conversational-english-coaching');
         expect(referencedIds).not.toContain('english-learning-extraction');
+        expect(referencedIds).not.toContain('performance-optimization');
     });
 });
 
```

### 3. `[NEW]` `test/core/skill-batch-install.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có bài kiểm thử đơn vị xác minh gom nhóm `skills.sh` theo repo và cơ chế fallback cài lẻ.
- **Target Symbols / AST Seams**: `installSkills`, `installSkillsBatchViaSkillsCli`, `installSkillViaSkillsCli`.
- **Invariants**: Kiểm thử hoàn toàn offline bằng `vi.mock`, xác minh số lần gọi batch và trạng thái từng skill.

> **Action**: Tạo bộ test kiểm chứng batch grouping theo `source`, bỏ qua skill đã tồn tại, và fallback khi batch lỗi.

**Test checklist**
- [ ] Tái sử dụng `mkdtemp`, `AI_TOOLS`, và pattern mock từ `global-commands.test.ts`.
- [ ] Dọn sạch thư mục tạm trong `afterEach` không để rác ổ đĩa.
- [ ] Tập trung kiểm thử hành vi batch, skip, và fallback theo tiêu chí nghiệm thu.
- [ ] Dùng Vitest toolchain hiện có.
- **Decision**: Tạo file `skill-batch-install.test.ts` độc lập để cô lập `vi.mock` cho `skills-sh-installer.ts`.
- **Rejected alternative**: Nhồi vào `skill-installer-global.test.ts` làm ảnh hưởng test thật của `getExternalSkillPath`.

```diff
--- /dev/null
+++ b/test/core/skill-batch-install.test.ts
@@ -0,0 +1,143 @@
+import { existsSync } from 'node:fs';
+import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
+
+import type { ProgramDeps } from '@/cli/deps.js';
+import { AI_TOOLS } from '@/core/agent/tools.js';
+import { installSkills } from '@/core/skill/index.js';
+import { installSkillsBatchViaSkillsCli, installSkillViaSkillsCli } from '@/core/skill/remote/skills-sh-installer.js';
+
+vi.mock('@/core/skill/remote/skills-sh-installer.js', async () => {
+    const actual = await vi.importActual<typeof import('@/core/skill/remote/skills-sh-installer.js')>(
+        '@/core/skill/remote/skills-sh-installer.js',
+    );
+
+    return {
+        ...actual,
+        installSkillsBatchViaSkillsCli: vi.fn(),
+        installSkillViaSkillsCli: vi.fn(),
+    };
+});
+
+describe('installSkills repo-level batching and fallback', () => {
+    let tempDir: string;
+    const antigravity = AI_TOOLS.find((tool) => tool.value === 'antigravity')!;
+    const deps = {
+        stdout: vi.fn(),
+        stderr: vi.fn(),
+        cwd: '',
+    } as unknown as ProgramDeps;
+
+    beforeEach(async () => {
+        tempDir = await mkdtemp(join(tmpdir(), 'skill-batch-test-'));
+        vi.clearAllMocks();
+    });
+
+    afterEach(async () => {
+        if (tempDir && existsSync(tempDir)) {
+            await rm(tempDir, { recursive: true, force: true });
+        }
+    });
+
+    it('batches multiple skills from the same skills.sh repository into one installer call', async () => {
+        vi.mocked(installSkillsBatchViaSkillsCli).mockResolvedValue(undefined);
+
+        const results = await installSkills({
+            deps,
+            projectDir: tempDir,
+            selectedTools: [antigravity],
+            skillNames: ['database-migrations', 'postgres-patterns'],
+            noIgnore: true,
+        });
+
+        expect(installSkillsBatchViaSkillsCli).toHaveBeenCalledTimes(1);
+        expect(installSkillsBatchViaSkillsCli).toHaveBeenCalledWith({
+            projectDir: tempDir,
+            source: 'affaan-m/everything-claude-code',
+            skillNames: ['database-migrations', 'postgres-patterns'],
+            selectedTools: [antigravity],
+            isGlobal: false,
+        });
+        expect(installSkillViaSkillsCli).not.toHaveBeenCalled();
+        expect(results).toEqual([
+            { toolId: 'antigravity', toolName: antigravity.name, skillName: 'database-migrations', status: 'success' },
+            { toolId: 'antigravity', toolName: antigravity.name, skillName: 'postgres-patterns', status: 'success' },
+        ]);
+    });
+
+    it('skips existing non-overwritten skills before forming repo batches', async () => {
+        const existingSkillDir = join(tempDir, '.agent', 'skills', 'database-migrations');
+        await mkdir(existingSkillDir, { recursive: true });
+        await writeFile(join(existingSkillDir, 'SKILL.md'), '# Existing\n', 'utf-8');
+        vi.mocked(installSkillsBatchViaSkillsCli).mockResolvedValue(undefined);
+
+        const results = await installSkills({
+            deps,
+            projectDir: tempDir,
+            selectedTools: [antigravity],
+            skillNames: ['database-migrations', 'postgres-patterns'],
+            noIgnore: true,
+        });
+
+        expect(installSkillsBatchViaSkillsCli).toHaveBeenCalledTimes(1);
+        expect(installSkillsBatchViaSkillsCli).toHaveBeenCalledWith(
+            expect.objectContaining({
+                source: 'affaan-m/everything-claude-code',
+                skillNames: ['postgres-patterns'],
+            }),
+        );
+        expect(results).toEqual([
+            { toolId: 'antigravity', toolName: antigravity.name, skillName: 'database-migrations', status: 'skipped' },
+            { toolId: 'antigravity', toolName: antigravity.name, skillName: 'postgres-patterns', status: 'success' },
+        ]);
+    });
+
+    it('falls back to per-skill installation when a multi-skill batch fails', async () => {
+        vi.mocked(installSkillsBatchViaSkillsCli).mockRejectedValue(new Error('Batch timeout'));
+        vi.mocked(installSkillViaSkillsCli).mockImplementation(async ({ skillName }) => {
+            if (skillName === 'postgres-patterns') {
+                throw new Error('Skill missing upstream');
+            }
+        });
+
+        const results = await installSkills({
+            deps,
+            projectDir: tempDir,
+            selectedTools: [antigravity],
+            skillNames: ['database-migrations', 'postgres-patterns'],
+            noIgnore: true,
+        });
+
+        expect(installSkillsBatchViaSkillsCli).toHaveBeenCalledTimes(1);
+        expect(installSkillViaSkillsCli).toHaveBeenCalledTimes(2);
+        expect(results).toEqual([
+            { toolId: 'antigravity', toolName: antigravity.name, skillName: 'database-migrations', status: 'success' },
+            {
+                toolId: 'antigravity',
+                toolName: antigravity.name,
+                skillName: 'postgres-patterns',
+                status: 'failed',
+                error: 'Skill missing upstream',
+            },
+        ]);
+    });
+
+    it('reports failure directly without retrying when a single-skill batch fails', async () => {
+        vi.mocked(installSkillsBatchViaSkillsCli).mockRejectedValue(new Error('Network offline'));
+
+        const results = await installSkills({
+            deps,
+            projectDir: tempDir,
+            selectedTools: [antigravity],
+            skillNames: ['search-first'],
+            noIgnore: true,
+        });
+
+        expect(installSkillsBatchViaSkillsCli).toHaveBeenCalledTimes(1);
+        expect(installSkillViaSkillsCli).not.toHaveBeenCalled();
+        expect(results).toEqual([
+            { toolId: 'antigravity', toolName: antigravity.name, skillName: 'search-first', status: 'failed', error: 'Network offline' },
+        ]);
+    });
+});
```

### 4. `[MODIFY]` `test/commands/global-commands.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Test cài combo `only-one-setup --global` hiện chỉ mock `installSkillViaSkillsCli`, chưa mock hàm batch mới.
- **Target Symbols / AST Seams**: `vi.mock('@/core/skill/remote/skills-sh-installer.js')`.
- **Invariants**: Giữ test `global-commands.test.ts` chạy 100% offline khi `installSkills` chuyển sang gọi batch.

> **Action**: Bổ sung mock `installSkillsBatchViaSkillsCli` ghi `SKILL.md` cho từng skill trong mảng `skillNames`.

**Test checklist**
- [ ] Tái sử dụng `resolveToolDestinationPaths` ngay trong khối `vi.mock` hiện có.
- [ ] Không sửa các assertion tích hợp hiện tại.
- [ ] Đảm bảo tương thích cả single và batch installer.
- [ ] Dùng Vitest toolchain hiện có.
- **Decision**: Thêm hàm helper cục bộ dùng chung cho cả 2 mock trong `global-commands.test.ts`.
- **Rejected alternative**: Bỏ mock khiến CI gọi mạng thật tới GitHub/skills.sh.

```diff
--- a/test/commands/global-commands.test.ts
+++ b/test/commands/global-commands.test.ts
@@ -29,15 +29,21 @@ vi.mock('@/core/skill/remote/skills-sh-installer.js', async () => {
         '@/core/skill/remote/skills-sh-installer.js',
     );
 
+    const writeMockSkills = async (projectDir: string, skillNames: string[], selectedTools: any[], isGlobal?: boolean) => {
+        for (const tool of selectedTools) {
+            const targetSkillDir = resolveToolDestinationPaths(tool, 'skills', projectDir, isGlobal);
+
+            for (const skillName of skillNames) {
+                const destPath = join(targetSkillDir, skillName);
+                await mkdir(destPath, { recursive: true });
+                await writeFile(join(destPath, 'SKILL.md'), `# ${skillName}\n`, 'utf-8');
+            }
+        }
+    };
+
     return {
         ...actual,
-        installSkillViaSkillsCli: vi.fn(async ({ projectDir, skillName, selectedTools, isGlobal }: any) => {
-            for (const tool of selectedTools) {
-                const targetSkillDir = resolveToolDestinationPaths(tool, 'skills', projectDir, isGlobal);
-                const destPath = join(targetSkillDir, skillName);
-                await mkdir(destPath, { recursive: true });
-                await writeFile(join(destPath, 'SKILL.md'), `# ${skillName}\n`, 'utf-8');
-            }
+        installSkillsBatchViaSkillsCli: vi.fn(async ({ projectDir, skillNames, selectedTools, isGlobal }: any) => {
+            await writeMockSkills(projectDir, skillNames, selectedTools, isGlobal);
+        }),
+        installSkillViaSkillsCli: vi.fn(async ({ projectDir, skillName, selectedTools, isGlobal }: any) => {
+            await writeMockSkills(projectDir, [skillName], selectedTools, isGlobal);
         }),
     };
 });
```

### 5. `[MODIFY]` `src/core/skill/remote/skills-sh-installer.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: Task 3, Task 4.
- **Context**: `installSkillViaSkillsCli` hiện chỉ nhận 1 `skillName`, buộc gọi `npx skills add` lặp lại nhiều lần cho cùng một repo.
- **Target Symbols / AST Seams**: `installSkillsBatchViaSkillsCli`, `installSkillViaSkillsCli`.
- **Invariants**: Giữ nguyên chữ ký `installSkillViaSkillsCli` để tương thích ngược `src/core/combo/index.ts`; kiểm tra đủ `SKILL.md` sau cài đặt.

> **Action**: Thêm `installSkillsBatchViaSkillsCli` hỗ trợ nhiều cờ `--skill` và ủy quyền `installSkillViaSkillsCli` sang hàm batch.

**Ponytail checklist**
- [ ] Bắt buộc theo đúng tiêu chí nghiệm thu batch clone 1 lần/repo.
- [ ] Tái sử dụng hoàn toàn logic `SKILLS_CLI_TARGETS`, `resolveToolDestinationPaths`, và `syncGlobalSkillsManifest`.
- [ ] Không tạo logic trùng lặp giữa bản single và bản batch.
- [ ] Diff tối thiểu, giữ nguyên timeout 120s và dọn `.agents` ở chế độ global.
- **Decision**: Biến `installSkillsBatchViaSkillsCli` thành hàm lõi và để `installSkillViaSkillsCli` gọi lại với mảng 1 phần tử.
- **Rejected alternative**: Nhân đôi toàn bộ hàm `execFileAsync` và copy/verify cho bản batch.

```diff
--- a/src/core/skill/remote/skills-sh-installer.ts
+++ b/src/core/skill/remote/skills-sh-installer.ts
@@ -37,15 +37,19 @@ export const getExternalSkillPath = (
     return tool.skillsDir ? join(projectDir, tool.skillsDir, 'skills', skillName, 'SKILL.md') : undefined;
 };
 
-export async function installSkillViaSkillsCli(params: {
+export async function installSkillsBatchViaSkillsCli(params: {
     projectDir: string;
     source: string;
-    skillName: string;
+    skillNames: string[];
     selectedTools: AgentToolOption[];
     cliVersion?: string;
     isGlobal?: boolean;
 }): Promise<void> {
-    const { projectDir, source, skillName, selectedTools, cliVersion = '^1.0.0', isGlobal = false } = params;
+    const { projectDir, source, skillNames, selectedTools, cliVersion = '^1.0.0', isGlobal = false } = params;
+    const uniqueSkillNames = Array.from(new Set(skillNames));
+
+    if (uniqueSkillNames.length === 0) return;
+
     const unsupported = selectedTools.filter((tool) => !SKILLS_CLI_TARGETS[tool.value]);
 
     if (unsupported.length > 0) {
@@ -56,7 +60,8 @@ export async function installSkillViaSkillsCli(params: {
     const cleanVersion = cliVersion && !cliVersion.startsWith('^') && cliVersion !== '1.0.0' ? cliVersion : undefined;
     const packageSpec = cleanVersion ? `skills@${cleanVersion}` : 'skills';
 
-    const args = ['-y', packageSpec, 'add', source, '--skill', skillName, '--agent', ...agents, '--yes', '--copy'];
+    const skillArgs = uniqueSkillNames.flatMap((name) => ['--skill', name]);
+    const args = ['-y', packageSpec, 'add', source, ...skillArgs, '--agent', ...agents, '--yes', '--copy'];
 
     if (isGlobal) {
         args.push('-g');
@@ -68,28 +73,30 @@ export async function installSkillViaSkillsCli(params: {
         shell: process.platform === 'win32',
     });
 
-    for (const tool of selectedTools) {
-        const targetSkillDir = resolveToolDestinationPaths(tool, 'skills', projectDir, isGlobal);
-        const targetSkillPath = join(targetSkillDir, skillName);
-        const localSkillPath = join(projectDir, '.agents', 'skills', skillName);
+    for (const skillName of uniqueSkillNames) {
+        for (const tool of selectedTools) {
+            const targetSkillDir = resolveToolDestinationPaths(tool, 'skills', projectDir, isGlobal);
+            const targetSkillPath = join(targetSkillDir, skillName);
+            const localSkillPath = join(projectDir, '.agents', 'skills', skillName);
 
-        if (targetSkillPath !== localSkillPath && existsSync(localSkillPath)) {
-            await cp(localSkillPath, targetSkillPath, { recursive: true, force: true });
+            if (targetSkillPath !== localSkillPath && existsSync(localSkillPath)) {
+                await cp(localSkillPath, targetSkillPath, { recursive: true, force: true });
 
-            if (isGlobal) {
-                await rm(localSkillPath, { recursive: true, force: true });
+                if (isGlobal) {
+                    await rm(localSkillPath, { recursive: true, force: true });
+                }
             }
         }
-    }
 
-    const missing = selectedTools.filter((tool) => {
-        const path = getExternalSkillPath(projectDir, tool, skillName, isGlobal);
+        const missing = selectedTools.filter((tool) => {
+            const path = getExternalSkillPath(projectDir, tool, skillName, isGlobal);
 
-        return !path || !existsSync(path);
-    });
+            return !path || !existsSync(path);
+        });
 
-    if (missing.length > 0) {
-        throw new Error(`External skill '${skillName}' missing after install for: ${missing.map((tool) => tool.value).join(', ')}`);
+        if (missing.length > 0) {
+            throw new Error(`External skill '${skillName}' missing after install for: ${missing.map((tool) => tool.value).join(', ')}`);
+        }
     }
 
     if (isGlobal) {
@@ -107,3 +114,21 @@ export async function installSkillViaSkillsCli(params: {
         await syncGlobalSkillsManifest(projectDir);
     }
 }
+
+export async function installSkillViaSkillsCli(params: {
+    projectDir: string;
+    source: string;
+    skillName: string;
+    selectedTools: AgentToolOption[];
+    cliVersion?: string;
+    isGlobal?: boolean;
+}): Promise<void> {
+    await installSkillsBatchViaSkillsCli({
+        projectDir: params.projectDir,
+        source: params.source,
+        skillNames: [params.skillName],
+        selectedTools: params.selectedTools,
+        cliVersion: params.cliVersion,
+        isGlobal: params.isGlobal,
+    });
+}
```

### 6. `[MODIFY]` `src/core/skill/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: Task 3, Task 5.
- **Context**: `installSkills` duyệt tuần tự từng skill và gọi `installSkillViaSkillsCli` đơn lẻ, gây clone trùng lặp trên cùng repo.
- **Target Symbols / AST Seams**: `installSkills`.
- **Invariants**: Tôn trọng `overwriteList` (skip trước khi batch), ghi đầy đủ lockfile, và fallback cài lẻ khi batch nhiều skill thất bại.

> **Action**: Gom nhóm skill `skills.sh` theo `manifest.source` mỗi tool, gọi `installSkillsBatchViaSkillsCli`, và thêm fallback cài lẻ.

**Ponytail checklist**
- [ ] Đáp ứng đủ tiêu chí batch 1x clone và fallback bảo vệ lỗi từng phần.
- [ ] Tái sử dụng `saveSkillToLockfile`, `recordInstalledAssetsBatch`, và `syncSkillCommandShims`.
- [ ] Không thay đổi hành vi của local skills hay legacy `github` skills.
- [ ] Diff tập trung trong `installSkills`, không tạo module mới không cần thiết.
- **Decision**: Gom batch ngay trong vòng lặp mỗi `tool` bằng `Map<string, BatchItem[]>` để giữ thứ tự và logic skip đơn giản.
- **Rejected alternative**: Tách lớp orchestrator/queue mới gây thừa độ phức tạp cho tác vụ tuần tự.

```diff
--- a/src/core/skill/index.ts
+++ b/src/core/skill/index.ts
@@ -3,6 +3,7 @@ import { cp, mkdir, writeFile } from 'node:fs/promises';
 import { dirname, join } from 'node:path';
 
 import { SKILLS } from '@assets/agents/skills/index.js';
+import type { SkillManifest } from '@assets/types.js';
 
 import type { ProgramDeps } from '@/cli/deps.js';
 import type { AgentToolOption } from '@/core/agent/tools.js';
@@ -13,7 +14,7 @@ import { resolvePackageRoot } from '@/core/runtime/package-root.js';
 
 import { fetchSkillContentFromGitHub } from './remote/github-fetcher.js';
 import { saveSkillToLockfile } from './remote/lockfile.js';
-import { installSkillViaSkillsCli } from './remote/skills-sh-installer.js';
+import { installSkillsBatchViaSkillsCli, installSkillViaSkillsCli } from './remote/skills-sh-installer.js';
 import { syncSkillCommandShims } from './command-shims.js';
 import { syncGlobalSkillsManifest } from './manifest-bridge.js';
 
@@ -35,6 +36,12 @@ export interface SkillInstallResult {
     error?: string;
 }
 
+interface SkillsShBatchItem {
+    skillName: string;
+    manifest: SkillManifest;
+    exists: boolean;
+}
+
 export const checkExistingSkills = async (
     projectDir: string,
     selectedTools: AgentToolOption[],
@@ -80,6 +87,9 @@ export const installSkills = async (request: {
     for (const tool of selectedTools) {
         if (!tool.skillsDir) continue;
 
+        const toolSkillsDir = resolveToolDestinationPaths(tool, 'skills', projectDir, isGlobal);
+        const skillsShBatches = new Map<string, SkillsShBatchItem[]>();
+
         for (const skillName of skillNames) {
             const check = existingChecks.find((c) => c.toolId === tool.value && c.skillName === skillName);
             const exists = check ? check.exists : false;
@@ -98,37 +108,21 @@ export const installSkills = async (request: {
                 }
             }
 
-            const toolSkillsDir = resolveToolDestinationPaths(tool, 'skills', projectDir, isGlobal);
+            const manifest = SKILLS.find((s) => s.name === skillName || s.aliases?.includes(skillName));
+
+            if (manifest?.sourceType === 'skills.sh' && manifest.source) {
+                const batch = skillsShBatches.get(manifest.source) ?? [];
+                batch.push({ skillName, manifest, exists });
+                skillsShBatches.set(manifest.source, batch);
+                continue;
+            }
+
             const destPath = join(toolSkillsDir, skillName);
             const srcPath = join(skillsDir, skillName);
 
             try {
                 await mkdir(toolSkillsDir, { recursive: true });
                 await mkdir(destPath, { recursive: true });
 
-                const manifest = SKILLS.find((s) => s.name === skillName || s.aliases?.includes(skillName));
-
-                if (manifest?.sourceType === 'skills.sh' && manifest.source) {
-                    await installSkillViaSkillsCli({
-                        projectDir,
-                        source: manifest.source,
-                        skillName: manifest.name,
-                        selectedTools: [tool],
-                        isGlobal,
-                    });
-                    await saveSkillToLockfile(
-                        projectDir,
-                        skillName,
-                        {
-                            name: skillName,
-                            description: manifest.description,
-                            source: manifest.source,
-                            sourceType: 'skills.sh',
-                            computedHash: 'skills.sh-managed',
-                        },
-                        isGlobal,
-                    );
-                } else if (manifest?.sourceType === 'github' && manifest.source && manifest.skillPath) {
+                if (manifest?.sourceType === 'github' && manifest.source && manifest.skillPath) {
                     // Fetch remote skill from GitHub (legacy fallback)
                     const { content, hash } = await fetchSkillContentFromGitHub(manifest.source, manifest.skillPath);
                     await writeFile(join(destPath, 'SKILL.md'), content, 'utf-8');
@@ -168,6 +162,79 @@ export const installSkills = async (request: {
                 });
             }
         }
+
+        for (const [source, batchItems] of skillsShBatches.entries()) {
+            try {
+                await mkdir(toolSkillsDir, { recursive: true });
+
+                for (const item of batchItems) {
+                    await mkdir(join(toolSkillsDir, item.skillName), { recursive: true });
+                }
+
+                await installSkillsBatchViaSkillsCli({
+                    projectDir,
+                    source,
+                    skillNames: batchItems.map((item) => item.manifest.name),
+                    selectedTools: [tool],
+                    isGlobal,
+                });
+
+                for (const item of batchItems) {
+                    await saveSkillToLockfile(
+                        projectDir,
+                        item.skillName,
+                        {
+                            name: item.skillName,
+                            description: item.manifest.description,
+                            source,
+                            sourceType: 'skills.sh',
+                            computedHash: 'skills.sh-managed',
+                        },
+                        isGlobal,
+                    );
+                    results.push({
+                        toolId: tool.value,
+                        toolName: tool.name,
+                        skillName: item.skillName,
+                        status: item.exists ? 'overwritten' : 'success',
+                    });
+                }
+            } catch (batchError: any) {
+                if (batchItems.length === 1) {
+                    const [singleItem] = batchItems;
+                    results.push({
+                        toolId: tool.value,
+                        toolName: tool.name,
+                        skillName: singleItem.skillName,
+                        status: 'failed',
+                        error: batchError instanceof Error ? batchError.message : String(batchError),
+                    });
+                    continue;
+                }
+
+                for (const item of batchItems) {
+                    try {
+                        await installSkillViaSkillsCli({
+                            projectDir,
+                            source,
+                            skillName: item.manifest.name,
+                            selectedTools: [tool],
+                            isGlobal,
+                        });
+                        await saveSkillToLockfile(
+                            projectDir,
+                            item.skillName,
+                            {
+                                name: item.skillName,
+                                description: item.manifest.description,
+                                source,
+                                sourceType: 'skills.sh',
+                                computedHash: 'skills.sh-managed',
+                            },
+                            isGlobal,
+                        );
+                        results.push({
+                            toolId: tool.value,
+                            toolName: tool.name,
+                            skillName: item.skillName,
+                            status: item.exists ? 'overwritten' : 'success',
+                        });
+                    } catch (itemError: any) {
+                        results.push({
+                            toolId: tool.value,
+                            toolName: tool.name,
+                            skillName: item.skillName,
+                            status: 'failed',
+                            error: itemError instanceof Error ? itemError.message : String(itemError),
+                        });
+                    }
+                }
+            }
+        }
     }
 
     if (!noIgnore && !isGlobal && selectedTools.length > 0) {
```

### 7. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: Task 1.
- **Context**: Danh mục `SKILLS` hiện còn `performance-optimization` chung chung và chưa khai báo 6 kỹ năng ECC mới.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Tuân thủ `CORE-004` (semver `0.0.1`) và `CORE-009` (`name` khớp tuyệt đối thư mục `skills/<name>/SKILL.md`).

> **Action**: Đăng ký 6 ECC skills nguồn `skills.sh` và gỡ `performance-optimization` khỏi mảng `SKILLS`.

**Ponytail checklist**
- [ ] Đúng danh sách 6 kỹ năng đã chốt trong `concept.md`.
- [ ] Không tạo bản local nào trong `assets/agents/skills/`.
- [ ] Không đăng ký thêm kỹ năng ECC ngoài phạm vi.
- [ ] Diff tối thiểu, giữ đúng phân nhóm phase trong file.
- **Decision**: Phân bổ 6 mục đúng nhóm chức năng (`search-first` ở Define, `browser-qa`/`e2e-testing` ở Verify, `react-performance` thay `performance-optimization` ở Review, `database-migrations`/`postgres-patterns` ở Build/Backend).
- **Rejected alternative**: Giữ lại `performance-optimization` gây trùng lặp trigger với `react-performance`.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -94,6 +94,14 @@ export const SKILLS: SkillManifest[] = [
         sourceType: 'skills.sh',
         skillPath: 'skills/productivity/wait-what/SKILL.md',
     },
+    {
+        name: 'search-first',
+        version: '0.0.1',
+        description: 'Research-before-coding workflow: search npm, MCP servers, skills, and GitHub before writing custom utilities.',
+        source: 'affaan-m/everything-claude-code',
+        sourceType: 'skills.sh',
+        skillPath: 'skills/search-first/SKILL.md',
+    },
 
     // --- 2. Plan Phase: Architecture, Contracts & Task Graph ---
     {
@@ -202,6 +210,22 @@ export const SKILLS: SkillManifest[] = [
         sourceType: 'skills.sh',
         skillPath: 'skills/engineering/wizard/SKILL.md',
     },
+    {
+        name: 'database-migrations',
+        version: '0.0.1',
+        description: 'Zero-downtime expand-contract schema migrations, concurrent indexes, batched backfills, and safe rollbacks.',
+        source: 'affaan-m/everything-claude-code',
+        sourceType: 'skills.sh',
+        skillPath: 'skills/database-migrations/SKILL.md',
+    },
+    {
+        name: 'postgres-patterns',
+        version: '0.0.1',
+        description: 'PostgreSQL query optimization, schema design, indexing, and RLS security patterns.',
+        source: 'affaan-m/everything-claude-code',
+        sourceType: 'skills.sh',
+        skillPath: 'skills/postgres-patterns/SKILL.md',
+    },
 
     // --- 4. Verify & Debug Phase: RCA & Recovery ---
     {
@@ -221,6 +245,22 @@ export const SKILLS: SkillManifest[] = [
         skillPath: 'skills/resolve-merge-conflicts/SKILL.md',
         aliases: ['resolving-merge-conflicts'],
     },
+    {
+        name: 'browser-qa',
+        version: '0.0.1',
+        description: 'Post-deploy Playwright UI verification: console errors, Core Web Vitals, responsive breakpoints, and axe-core a11y.',
+        source: 'affaan-m/everything-claude-code',
+        sourceType: 'skills.sh',
+        skillPath: 'skills/browser-qa/SKILL.md',
+    },
+    {
+        name: 'e2e-testing',
+        version: '0.0.1',
+        description: 'Playwright E2E testing patterns, Page Object Model, CI/CD artifacts, and flaky test mitigation.',
+        source: 'affaan-m/everything-claude-code',
+        sourceType: 'skills.sh',
+        skillPath: 'skills/e2e-testing/SKILL.md',
+    },
 
     // --- 5. Review & Quality Gates Phase ---
     {
@@ -248,12 +288,12 @@ export const SKILLS: SkillManifest[] = [
         skillPath: 'skills/security-and-hardening/SKILL.md',
     },
     {
-        name: 'performance-optimization',
+        name: 'react-performance',
         version: '0.0.1',
-        description: 'Core Web Vitals, N+1 database queries, bundle budgets, and memoization.',
-        source: 'addyosmani/agent-skills',
+        description: 'React and Next.js performance optimization rules covering waterfalls, bundle size, SSR, and re-renders.',
+        source: 'affaan-m/everything-claude-code',
         sourceType: 'skills.sh',
-        skillPath: 'skills/performance-optimization/SKILL.md',
+        skillPath: 'skills/react-performance/SKILL.md',
     },
 
     // --- 6. Local Project Specific Skills ---
```

### 8. `[MODIFY]` `assets/agents/combos/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: Task 2, Task 7.
- **Context**: 3 combos hiện chưa gắn 6 kỹ năng ECC mới và cần nâng semver theo `CORE-004`.
- **Target Symbols / AST Seams**: `COMBOS`.
- **Invariants**: Mọi skill ID tham chiếu phải tồn tại trong `SKILLS` và vượt qua `validateComboManifestReferences`.

> **Action**: Gắn 6 ECC skills vào `frontend-flow`, `backend-flow`, `only-one-setup` và tăng version semver tương ứng.

**Ponytail checklist**
- [ ] Khớp chính xác phân bổ 3 combos trong `concept.md`.
- [ ] Tăng patch version cho cả 3 combos để `only-one update` phát hiện thay đổi.
- [ ] Không thay đổi `rules`, `mcps`, `subagents`, hay `hooks` hiện có.
- [ ] Diff tối thiểu, giữ thứ tự khai báo sạch.
- **Decision**: Tăng patch version (`0.0.13` -> `0.0.14` và `0.0.25` -> `0.0.26`) để đảm bảo drift detection.
- **Rejected alternative**: Giữ nguyên version cũ khiến `installed.json` không nhận ra combo đã bổ sung skills.

```diff
--- a/assets/agents/combos/index.ts
+++ b/assets/agents/combos/index.ts
@@ -3,30 +3,30 @@ import type { ComboManifest } from '../../types.js';
 export const COMBOS: ComboManifest[] = [
     {
         id: 'frontend-flow',
-        version: '0.0.13',
+        version: '0.0.14',
         name: 'Frontend Flow Setup',
         description: 'Next.js and React frontend development toolkit',
         scope: 'global',
         supportedAgents: ['antigravity', 'cursor', 'claude', 'windsurf', 'codex'],
         packages: ['ui-ux-pro-max-cli'],
-        skills: ['only-one-nextjs-development'],
+        skills: ['only-one-nextjs-development', 'browser-qa', 'e2e-testing', 'react-performance'],
         rules: ['typescript-architecture'],
         subagents: ['browser-tester', 'codebase-scout'],
     },
     {
         id: 'backend-flow',
-        version: '0.0.13',
+        version: '0.0.14',
         name: 'Backend Flow Setup',
         description: 'NestJS backend development toolkit with architecture design, security audit, and API standards',
         scope: 'global',
         supportedAgents: ['antigravity', 'cursor', 'claude', 'codex'],
-        skills: ['only-one-nestjs-development'],
+        skills: ['only-one-nestjs-development', 'database-migrations', 'postgres-patterns'],
         rules: ['typescript-architecture'],
         subagents: ['api-tester', 'terminal-runner', 'codebase-scout'],
     },
     {
         id: 'only-one-setup',
-        version: '0.0.25',
+        version: '0.0.26',
         name: 'Only One Universal Setup',
         description:
             'Stack-agnostic end-to-end SDLC and MCP toolkit: Ideation, dual-layer planning, quality gates, security, testing, review, and PR automation',
@@ -43,6 +43,7 @@ export const COMBOS: ComboManifest[] = [
             'idea-refine',
             'domain-modeling',
             'wait-what',
+            'search-first',
             'to-tickets',
             'codebase-design',
             'c4-diagrams',
```

### 9. `[MODIFY]` `assets/types.ts`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: Task 7.
- **Context**: Comment minh họa `skillPath` trong `SkillManifest` vẫn nhắc tên kỹ năng cũ `performance-optimization`.
- **Target Symbols / AST Seams**: `SkillManifest.skillPath`.
- **Invariants**: Không thay đổi cấu trúc type runtime hay compile-time của `SkillManifest`.

> **Action**: Cập nhật ví dụ trong comment `skillPath` từ `performance-optimization` sang `react-performance`.

**Ponytail checklist**
- [ ] Giữ đồng bộ 100% tài liệu inline với danh mục `SKILLS`.
- [ ] Không thay đổi bất kỳ field hoặc type signature nào.
- [ ] Không phát sinh logic thừa.
- [ ] Diff 1 dòng tối thiểu.
- **Decision**: Sửa trực tiếp dòng comment để loại bỏ hoàn toàn tham chiếu tên skill đã gỡ.
- **Rejected alternative**: Để nguyên comment cũ gây nhầm lẫn khi tra cứu.

```diff
--- a/assets/types.ts
+++ b/assets/types.ts
@@ -59,7 +59,7 @@ export interface SkillManifest {
     description: string;
     source?: string; // remote repository, e.g. "addyosmani/agent-skills"
     sourceType?: 'github' | 'local' | 'skills.sh';
-    skillPath?: string; // path in repo, e.g. "skills/performance-optimization/SKILL.md"
+    skillPath?: string; // path in repo, e.g. "skills/react-performance/SKILL.md"
     aliases?: string[];
     requiredSkills?: string[];
     requiredMcps?: string[];
```
