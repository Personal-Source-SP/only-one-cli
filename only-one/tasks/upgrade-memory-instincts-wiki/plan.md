---
status: done
slug: upgrade-memory-instincts-wiki
created_at: 2026-12-13T16:13:27+07:00
started_at: 2026-12-13
completed_at: 2026-12-13
pr_url: ~
branch: ~
---

# Plan: Hệ thống Bộ nhớ Tinh gọn — Session Persistence, Project-Scoped Instincts và Archive Graph Lint

## Section 1. Directory Structure Changes

```text
test/
├── hooks/
│   ├── [NEW]    session-memory.test.ts                         # Kiểm thử Plan->Concept Compact, PreCompact, SessionStart & redaction
│   └── [MODIFY] hooks-integrity.test.ts                        # Cập nhật tổng 15 Hook IDs và tồn tại lib/session-memory.mjs
└── skills/
    ├── [NEW]    instinct-store.test.ts                         # Kiểm thử Project Hash isolation, confidence 0.3-0.9, TTL 30d & promote
    └── [NEW]    archive-graph-lint.test.ts                     # Kiểm thử lintArchiveGraph() phát hiện link gãy và archive mồ côi

assets/agents/
├── hooks/
│   ├── lib/
│   │   └── [NEW]    session-memory.mjs                         # Project Hash, auto-redaction, checkpoint, SessionStart hydration & compact detector
│   ├── [MODIFY] pre-tool-dispatcher.mjs                        # Thêm hook pre:strategic-compact tại ranh giới Plan done -> Concept mới
│   ├── [MODIFY] post-stop-dispatcher.mjs                       # Thêm --event precompact và --event sessionstart (fail-open)
│   ├── [MODIFY] claude-settings.json                           # Đăng ký thêm sự kiện PreCompact và SessionStart
│   └── [MODIFY] hooks.metadata.json                            # Bổ sung 3 Hook IDs mới (tổng 15 hooks)
└── skills/
    ├── [MODIFY] index.ts                                       # Tăng semver cho only-one-idea, only-one-clean, only-one-evolve
    ├── only-one-idea/
    │   └── [MODIFY] SKILL.md                                   # Bổ sung đọc INDEX.md -> rules/ + archives/ & nhắc /compact sau plan xong
    ├── only-one-clean/
    │   ├── [MODIFY] SKILL.md                                   # Bổ sung quy tắc nén Current-State Snapshot, ngưỡng dung lượng & cờ --lint
    │   └── scripts/
    │       └── [MODIFY] auto-archive.ts                        # Tích hợp lintArchiveGraph() & cờ --lint (link gãy, mồ côi, vượt ngân sách dung lượng)
    └── only-one-evolve/scripts/
        └── [NEW]    instinct-store.ts                          # Động cơ Project-Scoped Instincts cục bộ (TTL 30d, promote, evolve export)

only-one/
└── [DELETE] rules.md                                           # Xóa tệp rules.md kế thừa bị dư thừa (đã thay bởi only-one/rules/<domain>.md)

src/core/hook/
└── [MODIFY] installer.ts                                       # Bổ sung copy lib/session-memory.mjs khi cài hooks
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)

| Hạng mục | Nguồn mẫu | Quy ước cần bám theo |
| :--- | :--- | :--- |
| **Hook Libs (`.mjs`)** | `assets/agents/hooks/lib/hook-core.mjs:1-150` | ESM thuần (`.mjs`), zero external dependencies, chạy trực tiếp bằng `node` cross-platform. |
| **Skill Scripts (`.ts`)** | `assets/agents/skills/only-one-clean/scripts/auto-archive.ts:1-60` | Xuất hàm thuần + CLI guard `resolve(process.argv[1]) === resolve(import.meta.filename \|\| '')`, in JSON. |
| **Unit Tests** | `test/hooks/pre-tool-dispatcher.test.ts:1-86` | Dùng Vitest + `mkdtempSync(join(tmpdir(), ...))` và dọn sạch `rmSync` trong `afterEach`. |

---

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Plan-to-Concept Strategic Compact & SessionStart Auto-Hydration [NEW]
- **User Story**: Là lập trình viên, tôi muốn hệ thống nhắc `/compact` đúng lúc tôi vừa hoàn thành 1 plan và bắt đầu tạo concept mới, đồng thời tự nạp lại `INDEX.md` + checkpoint khi mở phiên mới.
- **Before**: Ngữ cảnh plan cũ làm nhiễu phiên lên concept mới; sang phiên mới AI quên mất task đang làm dở và có thể quên đọc `only-one/INDEX.md`.
- **After**: `pre:strategic-compact` phát hiện tạo `concept.md` mới khi có `plan.md` đã `status: done` → lưu checkpoint & nhắc `/compact`; `session:start-hydrate` tự bơm `INDEX.md` + checkpoint (≤ 4000 ký tự).
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Plan Done → New Concept)*: Đã có `tasks/a/plan.md` (`status: done`), AI ghi `tasks/b/concept.md` → lưu checkpoint và phát cảnh báo fail-open nhắc `/compact`.
  - *Scenario 2 (Boundary — Mid-Implementation)*: Đang sửa mã `src/app.ts` trong khi plan `in-progress` → KHÔNG nhắc `/compact`.
  - *Scenario 3 (Edge Case — Bounded Hydration)*: `INDEX.md` + checkpoint dài vượt 4000 ký tự → cắt gọn an toàn ≤ 4000 ký tự và đã che sạch secret.

```mermaid
flowchart LR
    PlanDone["tasks/a/plan.md (status: done)"] --> WriteConcept["Write tasks/b/concept.md"]
    WriteConcept --> Compact["pre:strategic-compact -> Luu checkpoint & Nhac /compact"]
    NewSession["SessionStart"] --> Hydrate["session:start-hydrate -> Nap INDEX.md + Checkpoint (<= 4000 chars)"]
```

### Story 2: Project-Scoped Instincts (Continuous Learning v2) [NEW]
- **User Story**: Là kỹ sư phần mềm làm nhiều repo, tôi muốn hệ thống ghi nhận lỗi/thói quen lặp lại cô lập theo từng dự án (không nhiễm chéo) và chỉ áp dụng nâng cấp khi tôi duyệt.
- **Before**: Không có tầng instincts tự động gom mẫu lặp lại theo từng dự án; phải ghi tay `improvements.md`.
- **After**: `instinct-store.ts` cô lập hoàn toàn theo Project Hash, tự che secret, tăng điểm tin cậy `0.3 → 0.9` theo bằng chứng lặp, tự dọn bản ghi > 30 ngày, và xuất danh sách `≥ 0.7` sang `/only-one-evolve` hoặc đề xuất `promote` khi thấy ở ≥ 2 repo.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Confidence Growth)*: Ghi nhận cùng 1 instinct 3 lần trong repo A → confidence tăng từ `0.3` lên `0.6` rồi `0.75` (`≥ 0.7`, đủ điều kiện evolve).
  - *Scenario 2 (Boundary — Cross-Project Isolation)*: Instinct của repo A không xuất hiện khi truy vấn repo B; chỉ khi có mặt ở ≥ 2 repo mới vào danh sách `findPromotionCandidates()`.
  - *Scenario 3 (Edge Case — TTL Prune)*: Instinct chưa duyệt cũ hơn 30 ngày → `pruneStaleInstincts()` tự xóa sạch.

```mermaid
flowchart LR
    Obs["Quan sat da che secret"] --> Hash["Co lap theo Project Hash"]
    Hash --> Store["Atomic Instinct (0.3 -> 0.9, TTL 30d)"]
    Store -->|"confidence >= 0.7"| Evolve["Hang doi /only-one-evolve (Human Gate)"]
    Store -->|"Thay o >= 2 repo"| Promote["De xuat Promote len Global"]
```

### Story 3: Archive Graph Lint trong `/only-one-clean` & `only-one-idea` Ingestion [MODIFY]
- **User Story**: Là Tech Lead, tôi muốn `only-one-idea` tự đọc `INDEX.md` + `archives/` ngay từ đầu và `/only-one-clean` tự phát hiện link gãy hoặc bài archive mồ côi mà không cần thêm lệnh mới.
- **Before**: `only-one-idea` chưa đọc `INDEX.md`/`archives/`/`rules/`; `auto-archive.ts` chưa kiểm tra `references:` gãy hay archive chưa đăng ký vào `INDEX.md`.
- **After**: `auto-archive.ts` xuất thêm `lintArchiveGraph()` (và cờ `--lint`); `only-one-idea` đọc chọn lọc `INDEX.md` ngay đầu Step 1.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Clean Graph)*: Mọi archive đều có mặt trong `INDEX.md` và mọi `references:` đều tồn tại → `lintArchiveGraph()` trả `valid: true`.
  - *Scenario 2 (Failure — Broken Links & Orphans)*: Một archive tham chiếu link không tồn tại hoặc không có tên trong `INDEX.md` → `lintArchiveGraph()` báo `valid: false` kèm `brokenLinks` và `orphanArchives`.

```mermaid
flowchart LR
    Clean["only-one-clean (auto-archive.ts --lint)"] --> Lint["lintArchiveGraph()"]
    Lint -->|"Broken Links / Orphans"| Fix["Canh bao & Dong bo INDEX.md"]
    Index["only-one/INDEX.md"] --> Idea["only-one-idea (Doc chon loc ngay Step 1)"]
```

---

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix

| Test ID | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | Story 1 (`session-memory`) | `nhắc /compact khi ghi concept mới sau khi đã có plan status: done` | `tasks/a/plan.md` (`status: done`) + `Write tasks/b/concept.md` | `decision: 'allow'`, `warnings` chứa `[pre:strategic-compact]` | Unit | `[x]` |
| `TC-02` | Story 1 (`session-memory`) | `không nhắc /compact khi đang sửa code sản xuất` | `tasks/a/plan.md` (`status: in-progress`) + `Edit src/a.ts` | Không có cảnh báo `[pre:strategic-compact]` | Unit | `[x]` |
| `TC-03` | Story 1 (`session-memory`) | `SessionStart nạp INDEX.md + checkpoint có trần <= 4000 ký tự và che secret` | `INDEX.md` + checkpoint chứa `ghp_...` dài 5000 ký tự | Output `<= 4000` ký tự, chứa `[REDACTED]`, chứa nội dung `INDEX.md` | Unit | `[x]` |
| `TC-04` | Story 2 (`instinct-store`) | `cô lập instincts theo Project Hash và tăng confidence khi lặp bằng chứng` | Upsert 3 lần cùng ID ở repo A, kiểm tra repo B | Repo A `confidence >= 0.6`; repo B trả mảng rỗng | Unit | `[x]` |
| `TC-05` | Story 2 (`instinct-store`) | `dọn sạch instincts chưa duyệt quá 30 ngày và tìm ứng viên promote >= 2 repo` | 1 instinct cũ 35 ngày; 1 instinct xuất hiện ở cả repo A và B | `pruneStaleInstincts` xóa bản 35 ngày; `findPromotionCandidates` chứa bản lặp 2 repo | Unit | `[x]` |
| `TC-06` | Story 3 (`archive-graph-lint`) | `lintArchiveGraph trả valid: true khi mọi archive đồng bộ với INDEX.md` | `INDEX.md` liệt kê đủ archive và mọi `references:` đều tồn tại | `valid: true`, `orphanArchives: []`, `brokenLinks: []` | Unit | `[x]` |
| `TC-07` | Story 3 (`archive-graph-lint`) | `lintArchiveGraph bắt lỗi broken link, archive mồ côi và vượt ngưỡng dung lượng` | `INDEX.md > 2.5 KB`, `archives/orphan.md` không có trong `INDEX.md`, `references: [missing.md]`, `archives/huge.md > 10 KB` | `valid: false`, báo đủ `orphanArchives`, `brokenLinks` và `oversizedFiles` | Unit | `[x]` |
| `TC-08` | Story 1 (`hooks-integrity`) | `hooks.metadata.json chứa đủ 15 Hook IDs và lib/session-memory.mjs tồn tại` | Thư mục `assets/agents/hooks/` | `meta.hooks.length === 15`, chứa `pre:strategic-compact`, `precompact:save-checkpoint`, `session:start-hydrate` | Integration | `[x]` |

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Chạy kiểm thử toàn bộ hệ thống bộ nhớ mới
- **Lệnh chạy thử**:
  ```bash
  npx vitest run test/hooks/session-memory.test.ts test/hooks/hooks-integrity.test.ts test/skills/instinct-store.test.ts test/skills/archive-graph-lint.test.ts
  ```
- **Kết quả kỳ vọng**: Exit code `0`, toàn bộ `TC-01` đến `TC-08` đạt `PASS`.

#### Trial 2: [CLI] Chạy Archive Graph Lint trên chính kho `only-one/` của repo hiện tại
- **Lệnh chạy thử**:
  ```bash
  npx tsx assets/agents/skills/only-one-clean/scripts/auto-archive.ts --lint
  ```
- **Kết quả kỳ vọng**: Exit code `0` hoặc JSON báo cáo chi tiết trạng thái `orphanArchives` và `brokenLinks`.

#### Trial 3: [CLI] Kiểm định toàn bộ SDLC skills qua Contract Linter
- **Lệnh chạy thử**:
  ```bash
  npx tsx assets/agents/skills/only-one-evolve/scripts/lint-skill.ts --all assets/agents/skills
  ```
- **Kết quả kỳ vọng**: Exit code `0`, JSON trả về `"allValid": true`, `totalChecked >= 12`, `failedSkills: []`.

---

## Section 4. File Changes

### Architectural Interaction Diagram

```mermaid
flowchart TD
    subgraph Hooks ["Runtime Hooks Layer (assets/agents/hooks)"]
        Pre["pre-tool-dispatcher.mjs (pre:strategic-compact)"] --> Mem["lib/session-memory.mjs"]
        PostStop["post-stop-dispatcher.mjs (precompact / sessionstart)"] --> Mem
        Installer["src/core/hook/installer.ts"] --> Mem
    end

    subgraph Skills ["Memory & Lint Skills Layer (assets/agents/skills)"]
        Idea["only-one-idea (Doc INDEX.md + Nhac Compact)"]
        Clean["only-one-clean/scripts/auto-archive.ts (lintArchiveGraph)"]
        Evolve["only-one-evolve/scripts/instinct-store.ts"] --> GlobalStore["~/.only-one/instincts/"]
    end

    Mem --> Index["only-one/INDEX.md"]
    Clean --> Index
```

### 1. `[NEW]` `test/hooks/session-memory.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Tạo bộ test định nghĩa trước cho Strategic Compact (Plan done → Concept mới), PreCompact checkpoint và SessionStart auto-hydration.
- **Target Symbols / AST Seams**: `shouldSuggestPlanToConceptCompact`, `saveSessionCheckpoint`, `buildSessionStartContext`, `evaluatePreToolUse`.
- **Invariants**: Không nhắc compact khi đang sửa code; SessionStart luôn bị chặn trần `<= 4000` ký tự và đã che secret.

> **Action**: Viết unit test kiểm chứng ranh giới Plan → Concept compact và nạp `INDEX.md` + checkpoint an toàn.

**Test checklist**
- [ ] Tái sử dụng Vitest và `mkdtempSync(join(tmpdir(), ...))`.
- [ ] Dọn sạch thư mục tạm trong `afterEach`.
- [ ] Bao phủ đủ happy path, boundary (đang sửa code) và secret redaction.
- [ ] Dùng toolchain Vitest sẵn có.
- **Decision**: Import trực tiếp từ `lib/session-memory.mjs` và `pre-tool-dispatcher.mjs`.
- **Rejected alternative**: Ghi vào `~/.only-one` thật của máy gây bẩn môi trường dev.

```diff
--- /dev/null
+++ b/test/hooks/session-memory.test.ts
@@ -0,0 +1,57 @@
+import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { afterEach, beforeEach, describe, expect, it } from 'vitest';
+
+import { normalizeHookPayload } from '../../assets/agents/hooks/lib/hook-core.mjs';
+import {
+    buildSessionStartContext,
+    saveSessionCheckpoint,
+    shouldSuggestPlanToConceptCompact,
+} from '../../assets/agents/hooks/lib/session-memory.mjs';
+import { evaluatePreToolUse } from '../../assets/agents/hooks/pre-tool-dispatcher.mjs';
+
+describe('Session Memory, Strategic Compact & Auto-Hydration', () => {
+    let tempDir: string;
+    let storeDir: string;
+
+    beforeEach(() => {
+        tempDir = mkdtempSync(join(tmpdir(), 'only-one-mem-repo-'));
+        storeDir = mkdtempSync(join(tmpdir(), 'only-one-mem-store-'));
+    });
+
+    afterEach(() => {
+        rmSync(tempDir, { recursive: true, force: true });
+        rmSync(storeDir, { recursive: true, force: true });
+    });
+
+    it('nhắc /compact khi tạo concept mới sau khi đã có plan hoàn tất (status: done)', () => {
+        const doneDir = join(tempDir, 'only-one', 'tasks', 'old-plan');
+        mkdirSync(doneDir, { recursive: true });
+        writeFileSync(join(doneDir, 'plan.md'), '---\nstatus: done\nslug: old-plan\n---\n', 'utf8');
+
+        const check = shouldSuggestPlanToConceptCompact(tempDir, 'only-one/tasks/new-idea/concept.md');
+        expect(check.suggest).toBe(true);
+
+        const res = evaluatePreToolUse(
+            normalizeHookPayload({ tool_name: 'Write', tool_input: { file_path: 'only-one/tasks/new-idea/concept.md', content: '# Concept' } }),
+            { cwd: tempDir, env: {} },
+        );
+        expect(res.decision).toBe('allow');
+        expect(res.warnings.some((w: string) => w.includes('pre:strategic-compact'))).toBe(true);
+    });
+
+    it('không nhắc /compact khi sửa mã nguồn bình thường', () => {
+        const check = shouldSuggestPlanToConceptCompact(tempDir, 'src/index.ts');
+        expect(check.suggest).toBe(false);
+    });
+
+    it('SessionStart nạp INDEX.md + checkpoint có giới hạn <= 4000 ký tự và che secret', () => {
+        mkdirSync(join(tempDir, 'only-one'), { recursive: true });
+        writeFileSync(join(tempDir, 'only-one', 'INDEX.md'), '# Only-One Knowledge Index\n- core.md\n', 'utf8');
+        saveSessionCheckpoint(tempDir, { activeTask: 'demo', editedFiles: ['src/a.ts'], note: `Bearer ghp_1234567890abcdefghij ${'x'.repeat(5000)}` }, storeDir);
+
+        const ctx = buildSessionStartContext(tempDir, { maxChars: 4000, storeRoot: storeDir });
+        expect(ctx.length).toBeLessThanOrEqual(4000);
+        expect(ctx).toContain('Only-One Knowledge Index');
+        expect(ctx).toContain('[REDACTED]');
+        expect(ctx).not.toContain('ghp_1234567890abcdefghij');
+    });
+});
```

### 2. `[NEW]` `test/skills/instinct-store.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Tạo bộ unit test cho Project-Scoped Instincts: cô lập theo repo, tăng confidence, TTL 30 ngày và promotion.
- **Target Symbols / AST Seams**: `upsertInstinct`, `listProjectInstincts`, `pruneStaleInstincts`, `findPromotionCandidates`, `promoteInstinct`.
- **Invariants**: Instinct của repo A tuyệt đối không rò rỉ sang repo B; secret luôn bị che trước khi lưu.

> **Action**: Viết unit test kiểm chứng cô lập theo Project Hash, tăng điểm tin cậy, dọn TTL 30 ngày và thăng hạng.

**Test checklist**
- [ ] Tái sử dụng Vitest và thư mục tạm `os.tmpdir()`.
- [ ] Không chạm thư mục `~/.only-one` thật.
- [ ] Bao phủ đủ cô lập dự án, TTL 30 ngày và promotion `>= 2` repo.
- [ ] Dùng toolchain Vitest sẵn có.
- **Decision**: Truyền `storeRoot` tạm vào mọi hàm của `instinct-store.ts`.
- **Rejected alternative**: Mock `os.homedir()` dễ gây flaky trên Windows.

```diff
--- /dev/null
+++ b/test/skills/instinct-store.test.ts
@@ -0,0 +1,52 @@
+import { mkdtempSync, rmSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import {
+    findPromotionCandidates,
+    listProjectInstincts,
+    promoteInstinct,
+    pruneStaleInstincts,
+    upsertInstinct,
+} from '@assets/skills/only-one-evolve/scripts/instinct-store.js';
+import { afterEach, beforeEach, describe, expect, it } from 'vitest';
+
+describe('Project-Scoped Instincts Store (Continuous Learning v2)', () => {
+    let storeDir: string;
+
+    beforeEach(() => {
+        storeDir = mkdtempSync(join(tmpdir(), 'only-one-instincts-'));
+    });
+
+    afterEach(() => {
+        rmSync(storeDir, { recursive: true, force: true });
+    });
+
+    it('cô lập instincts theo project hash và tăng confidence khi lặp bằng chứng', () => {
+        upsertInstinct('repo-a', { id: 'prefer-pure-fn', trigger: 'writing helper', action: 'Use pure functions', evidence: 'obs1' }, storeDir);
+        upsertInstinct('repo-a', { id: 'prefer-pure-fn', trigger: 'writing helper', action: 'Use pure functions', evidence: 'obs2' }, storeDir);
+        const updated = upsertInstinct('repo-a', { id: 'prefer-pure-fn', trigger: 'writing helper', action: 'Use pure functions', evidence: 'obs3' }, storeDir);
+
+        expect(updated.confidence).toBeGreaterThanOrEqual(0.6);
+        expect(listProjectInstincts('repo-a', storeDir)).toHaveLength(1);
+        expect(listProjectInstincts('repo-b', storeDir)).toHaveLength(0);
+    });
+
+    it('tìm ứng viên promote khi xuất hiện ở >= 2 repo và thăng hạng lên global', () => {
+        upsertInstinct('repo-a', { id: 'validate-boundary', trigger: 'API input', action: 'Validate DTO', evidence: 'e1' }, storeDir);
+        upsertInstinct('repo-b', { id: 'validate-boundary', trigger: 'API input', action: 'Validate DTO', evidence: 'e2' }, storeDir);
+
+        const candidates = findPromotionCandidates(storeDir);
+        expect(candidates.map((c) => c.id)).toContain('validate-boundary');
+
+        const promoted = promoteInstinct('repo-a', 'validate-boundary', storeDir);
+        expect(promoted.scope).toBe('global');
+    });
+
+    it('xóa sạch instincts chưa duyệt quá hạn TTL 30 ngày', () => {
+        const oldDate = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString();
+        upsertInstinct('repo-a', { id: 'stale-rule', trigger: 'old', action: 'old action', evidence: 'e0', updatedAt: oldDate }, storeDir);
+        const pruned = pruneStaleInstincts(storeDir, 30);
+        expect(pruned.removedCount).toBe(1);
+        expect(listProjectInstincts('repo-a', storeDir)).toHaveLength(0);
+    });
+});
```

### 3. `[NEW]` `test/skills/archive-graph-lint.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Tạo bộ unit test cho `lintArchiveGraph()` tích hợp trong `auto-archive.ts`.
- **Target Symbols / AST Seams**: `lintArchiveGraph`.
- **Invariants**: Phát hiện đủ `orphanArchives`, `brokenLinks` và `oversizedFiles` (`INDEX.md > 2.5 KB`, `archive > 10 KB`); trả `valid: true` khi đồ thị sạch.

> **Action**: Viết unit test kiểm chứng `lintArchiveGraph()` với kho sạch, kho có lỗi liên kết và kho có tệp vượt ngưỡng dung lượng.

**Test checklist**
- [ ] Tái sử dụng Vitest và thư mục tạm `os.tmpdir()`.
- [ ] Không chạm thư mục `only-one/` thật của repo.
- [ ] Dùng toolchain Vitest sẵn có.
- **Decision**: Kiểm thử trực tiếp `lintArchiveGraph` từ `auto-archive.ts`.
- **Rejected alternative**: Tạo thêm skill wiki riêng gây dư thừa lệnh.

```diff
--- /dev/null
+++ b/test/skills/archive-graph-lint.test.ts
@@ -0,0 +1,45 @@
+import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join } from 'node:path';
+
+import { lintArchiveGraph } from '@assets/skills/only-one-clean/scripts/auto-archive.js';
+import { afterEach, beforeEach, describe, expect, it } from 'vitest';
+
+describe('Archive Graph Lint (only-one-clean)', () => {
+    let tempDir: string;
+
+    beforeEach(() => {
+        tempDir = mkdtempSync(join(tmpdir(), 'only-one-graph-lint-'));
+        mkdirSync(join(tempDir, 'only-one', 'archives'), { recursive: true });
+    });
+
+    afterEach(() => {
+        rmSync(tempDir, { recursive: true, force: true });
+    });
+
+    it('xác nhận valid: true khi mọi archive có trong INDEX.md, references hợp lệ và trong ngưỡng dung lượng', () => {
+        writeFileSync(join(tempDir, 'only-one', 'INDEX.md'), '# Index\n| `valid-doc` | [archives/valid-doc.md](archives/valid-doc.md) |\n', 'utf8');
+        writeFileSync(join(tempDir, 'only-one', 'archives', 'valid-doc.md'), '---\nid: valid-doc\nreferences: []\n---\n# Valid\n', 'utf8');
+        const report = lintArchiveGraph(tempDir);
+        expect(report.valid).toBe(true);
+        expect(report.orphanArchives).toEqual([]);
+        expect(report.brokenLinks).toEqual([]);
+        expect(report.oversizedFiles).toEqual([]);
+    });
+
+    it('phát hiện orphan archives, broken references và tệp vượt ngưỡng dung lượng', () => {
+        writeFileSync(
+            join(tempDir, 'only-one', 'INDEX.md'),
+            `# Index\n| \`valid-doc\` | [archives/valid-doc.md](archives/valid-doc.md) |\n${'x'.repeat(2700)}\n`,
+            'utf8',
+        );
+        writeFileSync(join(tempDir, 'only-one', 'archives', 'valid-doc.md'), `---\nid: valid-doc\nreferences:\n  - only-one/archives/missing.md\n---\n# Valid\n${'y'.repeat(10500)}\n`, 'utf8');
+        writeFileSync(join(tempDir, 'only-one', 'archives', 'orphan-doc.md'), '---\nid: orphan-doc\n---\n# Orphan\n', 'utf8');
+        const report = lintArchiveGraph(tempDir);
+        expect(report.valid).toBe(false);
+        expect(report.orphanArchives).toContain('orphan-doc.md');
+        expect(report.brokenLinks.some((b) => b.includes('missing.md'))).toBe(true);
+        expect(report.oversizedFiles.some((f) => f.file === 'only-one/INDEX.md')).toBe(true);
+        expect(report.oversizedFiles.some((f) => f.file === 'only-one/archives/valid-doc.md')).toBe(true);
+    });
+});
```

### 4. `[MODIFY]` `test/hooks/hooks-integrity.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Cập nhật kiểm định `hooks-integrity.test.ts` sang 15 Hook IDs (thêm 3 hooks bộ nhớ phiên) và kiểm tra `lib/session-memory.mjs`.
- **Target Symbols / AST Seams**: `declares all 15 canonical hook IDs`.
- **Invariants**: Đảm bảo cả 15 Hook IDs khớp `hooks.metadata.json`.

> **Action**: Cập nhật assertion kiểm tra `lib/session-memory.mjs` và đủ 15 Hook IDs.

**Test checklist**
- [ ] Giữ nguyên kiểm tra xóa 4 file `.sh` cũ.
- [ ] Thêm assertion cho 3 Hook IDs mới (`pre:strategic-compact`, `precompact:save-checkpoint`, `session:start-hydrate`).
- **Decision**: Sửa trực tiếp `hooks-integrity.test.ts`.
- **Rejected alternative**: Không có.

```diff
@@ -8,6 +8,7 @@
 
     it('contains cross-platform Node.js dispatchers and removes legacy .sh hooks', () => {
         expect(existsSync(join(hooksDir, 'lib', 'hook-core.mjs'))).toBe(true);
+        expect(existsSync(join(hooksDir, 'lib', 'session-memory.mjs'))).toBe(true);
         expect(existsSync(join(hooksDir, 'pre-tool-dispatcher.mjs'))).toBe(true);
         expect(existsSync(join(hooksDir, 'post-stop-dispatcher.mjs'))).toBe(true);
         expect(existsSync(join(hooksDir, 'block-heavy-scripts.sh'))).toBe(false);
@@ -16,15 +17,18 @@
         expect(existsSync(join(hooksDir, 'format-on-edit.sh'))).toBe(false);
     });
 
-    it('declares all 12 canonical hook IDs in hooks.metadata.json', () => {
+    it('declares all 15 canonical hook IDs in hooks.metadata.json', () => {
         const metaPath = join(hooksDir, 'hooks.metadata.json');
         expect(existsSync(metaPath)).toBe(true);
         const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
-        expect(meta.hooks).toHaveLength(12);
+        expect(meta.hooks).toHaveLength(15);
         const ids = meta.hooks.map((h: { id: string }) => h.id);
         expect(ids).toContain('pre:no-secrets');
         expect(ids).toContain('pre:gateguard-read-before-edit');
         expect(ids).toContain('pre:pre-commit-quality');
         expect(ids).toContain('stop:batch-format-typecheck');
+        expect(ids).toContain('pre:strategic-compact');
+        expect(ids).toContain('precompact:save-checkpoint');
+        expect(ids).toContain('session:start-hydrate');
     });
 });
```

### 5. `[NEW]` `assets/agents/hooks/lib/session-memory.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/hooks/session-memory.test.ts`.
- **Context**: Module Node.js thuần cung cấp Project Hash, auto-redaction, lưu checkpoint, nạp `SessionStart` có trần và phát hiện ranh giới Plan done → Concept mới.
- **Target Symbols / AST Seams**: `resolveProjectHash`, `redactMemorySecrets`, `saveSessionCheckpoint`, `buildSessionStartContext`, `shouldSuggestPlanToConceptCompact`.
- **Invariants**: Zero dependency ngoài Node.js stdlib; mọi dữ liệu ghi hoặc nạp đều qua `redactMemorySecrets()`.

> **Action**: Viết `lib/session-memory.mjs` phục vụ Strategic Compact, PreCompact và SessionStart auto-hydration.

**Ponytail checklist**
- [ ] Bắt buộc theo AC-1 và AC-2.
- [ ] Tách gọn để dùng chung ở cả `pre-tool-dispatcher.mjs` và `post-stop-dispatcher.mjs`.
- [ ] Khóa trần dung lượng `maxChars` chống phình ngữ cảnh đầu phiên.
- **Decision**: Dùng `.mjs` thuần đồng bộ với `lib/hook-core.mjs`.
- **Rejected alternative**: Gọi thêm tiến trình CLI nặng gây trễ `SessionStart`.

```diff
--- /dev/null
+++ b/assets/agents/hooks/lib/session-memory.mjs
@@ -0,0 +1,105 @@
+import { execFileSync } from 'node:child_process';
+import { createHash } from 'node:crypto';
+import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
+import { homedir } from 'node:os';
+import { join, resolve } from 'node:path';
+
+const SECRET_PATTERNS = /(Bearer\s+[A-Za-z0-9._-]+|sk-[a-zA-Z0-9]{16,}|ghp_[a-zA-Z0-9]{16,}|AKIA[0-9A-Z]{16}|postgres:\/\/[^:\s]+:[^@\s]+@|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY)/g;
+
+export function redactMemorySecrets(text) {
+    return String(text || '').replace(SECRET_PATTERNS, '[REDACTED]');
+}
+
+export function resolveProjectHash(cwd = process.cwd()) {
+    let seed = resolve(cwd);
+    try {
+        const remote = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
+        if (remote) seed = remote;
+    } catch {
+        // Fallback to absolute cwd when not a git repo or no remote
+    }
+    return createHash('sha256').update(seed).digest('hex').slice(0, 12);
+}
+
+function checkpointFilePath(cwd, storeRoot) {
+    const root = storeRoot || join(homedir(), '.only-one', 'sessions');
+    const dir = join(root, resolveProjectHash(cwd));
+    mkdirSync(dir, { recursive: true });
+    return join(dir, 'latest.json');
+}
+
+export function saveSessionCheckpoint(cwd, data, storeRoot) {
+    const sanitized = {
+        updatedAt: new Date().toISOString(),
+        activeTask: data.activeTask || null,
+        editedFiles: Array.isArray(data.editedFiles) ? data.editedFiles.slice(0, 30) : [],
+        note: redactMemorySecrets(data.note || ''),
+    };
+    writeFileSync(checkpointFilePath(cwd, storeRoot), JSON.stringify(sanitized, null, 2), 'utf8');
+    return sanitized;
+}
+
+export function loadSessionCheckpoint(cwd, storeRoot) {
+    const file = checkpointFilePath(cwd, storeRoot);
+    if (!existsSync(file)) return null;
+    try {
+        return JSON.parse(readFileSync(file, 'utf8'));
+    } catch {
+        return null;
+    }
+}
+
+export function shouldSuggestPlanToConceptCompact(cwd, targetFilePath) {
+    const norm = String(targetFilePath || '').replace(/\\/g, '/').replace(/^\.\//, '');
+    const conceptMatch = norm.match(/^only-one\/tasks\/([^/]+)\/concept\.md$/i);
+    if (!conceptMatch) return { suggest: false, completedSlugs: [] };
+
+    const incomingSlug = conceptMatch[1];
+    const tasksDir = join(cwd, 'only-one', 'tasks');
+    if (!existsSync(tasksDir)) return { suggest: false, completedSlugs: [] };
+
+    const completedSlugs = [];
+    try {
+        for (const entry of readdirSync(tasksDir, { withFileTypes: true })) {
+            if (!entry.isDirectory() || entry.name === incomingSlug) continue;
+            const planFile = join(tasksDir, entry.name, 'plan.md');
+            if (existsSync(planFile) && /^status:\s*(done|fixed)\b/m.test(readFileSync(planFile, 'utf8'))) {
+                completedSlugs.push(entry.name);
+            }
+        }
+    } catch {
+        return { suggest: false, completedSlugs: [] };
+    }
+
+    return {
+        suggest: completedSlugs.length > 0,
+        completedSlugs,
+        message: completedSlugs.length > 0
+            ? `💡 [pre:strategic-compact] Plan '${completedSlugs.join(', ')}' đã hoàn tất. Bạn đang khởi tạo concept mới ('${incomingSlug}') — hãy chạy /compact lúc này để làm sạch ngữ cảnh trước khi phỏng vấn.`
+            : '',
+    };
+}
+
+export function buildSessionStartContext(cwd, options = {}) {
+    const maxChars = Number(options.maxChars || process.env.ONLY_ONE_SESSION_START_MAX_CHARS || 4000);
+    const parts = [];
+
+    const indexPath = join(cwd, 'only-one', 'INDEX.md');
+    if (existsSync(indexPath)) {
+        parts.push(`## Project Knowledge Index (only-one/INDEX.md)\n${readFileSync(indexPath, 'utf8').trim()}`);
+    }
+
+    const ckpt = loadSessionCheckpoint(cwd, options.storeRoot);
+    if (ckpt) {
+        parts.push(
+            [
+                '## Latest Session Checkpoint',
+                `- Updated: ${ckpt.updatedAt}`,
+                `- Active Task: ${ckpt.activeTask || 'None'}`,
+                `- Edited Files: ${(ckpt.editedFiles || []).join(', ') || 'None'}`,
+                ckpt.note ? `- Note: ${ckpt.note}` : '',
+            ]
+                .filter(Boolean)
+                .join('\n'),
+        );
+    }
+
+    const combined = redactMemorySecrets(parts.join('\n\n'));
+    return combined.length > maxChars ? `${combined.slice(0, maxChars - 18)}\n... [truncated]` : combined;
+}
```

### 6. `[MODIFY]` `assets/agents/hooks/pre-tool-dispatcher.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `assets/agents/hooks/lib/session-memory.mjs`.
- **Context**: Nối hook #13 `pre:strategic-compact` vào `pre-tool-dispatcher.mjs` khi bắt đầu tạo `concept.md` mới sau khi có plan `done`.
- **Target Symbols / AST Seams**: `evaluatePreToolUse`.
- **Invariants**: Luôn fail-open (`decision: 'allow'`), chỉ phát cảnh báo nhắc `/compact` và tự lưu checkpoint an toàn.

> **Action**: Thêm kiểm tra `pre:strategic-compact` vào `evaluatePreToolUse()`.

**Ponytail checklist**
- [ ] Chạy trong cùng 1 tiến trình `pre-tool-dispatcher.mjs`, không thêm cold-start.
- [ ] Diff tối thiểu 10 dòng.
- **Decision**: Kích hoạt khi `event.tool === 'Write'` nhắm vào `only-one/tasks/*/concept.md`.
- **Rejected alternative**: Đếm tool call mù quáng gây nhắc giữa lúc đang code/debug.

```diff
@@ -11,6 +11,7 @@
     normalizePath,
     readBoundedStdin,
 } from './lib/hook-core.mjs';
+import { saveSessionCheckpoint, shouldSuggestPlanToConceptCompact } from './lib/session-memory.mjs';
 
 const SECRET_REGEX = /(sk-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16}|postgres:\/\/[^:\s]+:[^@\s]+@|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY)/;
@@ -110,6 +111,15 @@
         }
     }
 
+    // 9. pre:strategic-compact (standard+, fail-open: Plan done -> New Concept boundary)
+    if (event.tool === 'Write' && isHookEnabled('pre:strategic-compact', 'standard', env)) {
+        const compactCheck = shouldSuggestPlanToConceptCompact(cwd, normFile);
+        if (compactCheck.suggest) {
+            saveSessionCheckpoint(cwd, { activeTask: compactCheck.completedSlugs[0], editedFiles: state.editedFiles || [], note: `Transitioning to new concept: ${normFile}` });
+            warnings.push(compactCheck.message);
+        }
+    }
+
     return { decision: 'allow', warnings };
 }
```

### 7. `[MODIFY]` `assets/agents/hooks/post-stop-dispatcher.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `assets/agents/hooks/lib/session-memory.mjs`.
- **Context**: Mở rộng `post-stop-dispatcher.mjs` hỗ trợ thêm `--event precompact` (lưu checkpoint) và `--event sessionstart` (nạp `INDEX.md` + checkpoint).
- **Target Symbols / AST Seams**: `main`.
- **Invariants**: Luôn fail-open, giới hạn `SessionStart` trong trần ký tự cấu hình.

> **Action**: Thêm 2 nhánh `--event precompact` và `--event sessionstart` vào `post-stop-dispatcher.mjs`.

**Ponytail checklist**
- [ ] Tái sử dụng cùng 1 entrypoint `post-stop-dispatcher.mjs`.
- [ ] Diff tối thiểu 12 dòng.
- **Decision**: Tích hợp trực tiếp vào nhánh `mode` của `main()`.
- **Rejected alternative**: Tạo thêm 2 file dispatcher mới làm tăng độ phức tạp installer.

```diff
@@ -12,6 +12,7 @@
     readBoundedStdin,
     saveSessionState,
 } from './lib/hook-core.mjs';
+import { buildSessionStartContext, saveSessionCheckpoint } from './lib/session-memory.mjs';
 
 const TEST_FILE_REGEX = /(\.test\.|\.spec\.|_test\.)/i;
@@ -109,6 +110,16 @@
         } else if (mode === 'stop') {
             const { warnings, nextState } = evaluateStopBatch(state, { cwd: event.cwd });
             saveSessionState(event.sessionId, nextState);
             for (const w of warnings) process.stderr.write(`${w}\n`);
+        } else if (mode === 'precompact' && isHookEnabled('precompact:save-checkpoint', 'standard')) {
+            saveSessionCheckpoint(event.cwd, { editedFiles: state.editedFiles || [], note: 'Saved automatically before compaction' });
+        } else if (mode === 'sessionstart' && isHookEnabled('session:start-hydrate', 'standard')) {
+            const hydrated = buildSessionStartContext(event.cwd);
+            if (hydrated) {
+                process.stdout.write(`${JSON.stringify({ additionalContext: hydrated })}\n`);
+            }
         }
     } catch {
         // Fail-open for post/stop quality hooks
```

### 8. `[MODIFY]` `src/core/hook/installer.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `assets/agents/hooks/lib/session-memory.mjs`.
- **Context**: `installer.ts` cần copy thêm `lib/session-memory.mjs` khi cài đặt hooks sang IDE đích.
- **Target Symbols / AST Seams**: `installHooks`.
- **Invariants**: Giữ nguyên cơ chế Merge-Safe và `uninstallHooks()`.

> **Action**: Thêm `'lib/session-memory.mjs'` vào mảng `hookScripts` trong `installHooks()`.

**Ponytail checklist**
- [ ] Diff đúng 1 dòng.
- **Decision**: Bổ sung vào danh sách copy sẵn có.
- **Rejected alternative**: Không có.

```diff
@@ -57,7 +57,7 @@
     const packageRoot = resolvePackageRoot(import.meta.url);
     const srcHooksDir = join(packageRoot, 'assets', 'agents', 'hooks');
 
-    const hookScripts = ['lib/hook-core.mjs', 'pre-tool-dispatcher.mjs', 'post-stop-dispatcher.mjs', 'hooks.metadata.json'];
+    const hookScripts = ['lib/hook-core.mjs', 'lib/session-memory.mjs', 'pre-tool-dispatcher.mjs', 'post-stop-dispatcher.mjs', 'hooks.metadata.json'];
 
     const installedFiles: string[] = [];
```

### 9. `[NEW]` `assets/agents/skills/only-one-evolve/scripts/instinct-store.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/skills/instinct-store.test.ts`.
- **Context**: Động cơ Project-Scoped Instincts cục bộ (zero API cost): cô lập theo Project Hash, chấm điểm tin cậy `0.3–0.9`, TTL 30 ngày và promotion.
- **Target Symbols / AST Seams**: `AtomicInstinct`, `upsertInstinct`, `listProjectInstincts`, `pruneStaleInstincts`, `findPromotionCandidates`, `promoteInstinct`, `exportHighConfidenceForEvolve`.
- **Invariants**: Tự che secret trước khi ghi đĩa; không bao giờ tự sửa `SKILL.md` hay `only-one/rules/`.

> **Action**: Viết `instinct-store.ts` hỗ trợ thư viện lẫn CLI (`status`, `prune`, `promote`, `candidates`).

**Ponytail checklist**
- [ ] Bắt buộc theo AC-3 và AC-4.
- [ ] Zero API cost, thuần JSON trên đĩa, cô lập theo Project Hash.
- **Decision**: Lưu tại `~/.only-one/instincts/projects/<hash>/` và `~/.only-one/instincts/global/`.
- **Rejected alternative**: Lưu chung 1 file global gây nhiễm chéo giữa các dự án.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-evolve/scripts/instinct-store.ts
@@ -0,0 +1,115 @@
+import { createHash } from 'node:crypto';
+import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
+import { homedir } from 'node:os';
+import { join, resolve } from 'node:path';
+
+export interface AtomicInstinct {
+    id: string;
+    trigger: string;
+    action: string;
+    confidence: number;
+    evidence: string[];
+    scope: 'project' | 'global';
+    projectHash: string;
+    updatedAt: string;
+}
+
+export interface UpsertInstinctInput {
+    id: string;
+    trigger: string;
+    action: string;
+    evidence: string;
+    updatedAt?: string;
+}
+
+const SECRET_REGEX = /(Bearer\s+[A-Za-z0-9._-]+|sk-[a-zA-Z0-9]{16,}|ghp_[a-zA-Z0-9]{16,}|AKIA[0-9A-Z]{16}|postgres:\/\/[^:\s]+:[^@\s]+@)/g;
+const redact = (value: string): string => value.replace(SECRET_REGEX, '[REDACTED]');
+const hashProject = (id: string): string => createHash('sha256').update(id).digest('hex').slice(0, 12);
+const defaultRoot = (): string => join(homedir(), '.only-one', 'instincts');
+
+function projectDir(projectId: string, storeRoot = defaultRoot()): { hash: string; dir: string } {
+    const hash = hashProject(projectId);
+    const dir = join(storeRoot, 'projects', hash);
+    mkdirSync(dir, { recursive: true });
+    return { hash, dir };
+}
+
+export function upsertInstinct(projectId: string, input: UpsertInstinctInput, storeRoot = defaultRoot()): AtomicInstinct {
+    const { hash, dir } = projectDir(projectId, storeRoot);
+    const file = join(dir, `${input.id}.json`);
+    const cleanEvidence = redact(input.evidence);
+    const now = input.updatedAt || new Date().toISOString();
+
+    if (existsSync(file)) {
+        const prev: AtomicInstinct = JSON.parse(readFileSync(file, 'utf8'));
+        const next: AtomicInstinct = {
+            ...prev,
+            trigger: redact(input.trigger),
+            action: redact(input.action),
+            confidence: Math.min(0.9, Number((prev.confidence + 0.15).toFixed(2))),
+            evidence: prev.evidence.includes(cleanEvidence) ? prev.evidence : [...prev.evidence, cleanEvidence],
+            updatedAt: now,
+        };
+        writeFileSync(file, JSON.stringify(next, null, 2), 'utf8');
+        return next;
+    }
+
+    const created: AtomicInstinct = {
+        id: input.id,
+        trigger: redact(input.trigger),
+        action: redact(input.action),
+        confidence: 0.3,
+        evidence: [cleanEvidence],
+        scope: 'project',
+        projectHash: hash,
+        updatedAt: now,
+    };
+    writeFileSync(file, JSON.stringify(created, null, 2), 'utf8');
+    return created;
+}
+
+export function listProjectInstincts(projectId: string, storeRoot = defaultRoot()): AtomicInstinct[] {
+    const hash = hashProject(projectId);
+    const dir = join(storeRoot, 'projects', hash);
+    if (!existsSync(dir)) return [];
+    return readdirSync(dir)
+        .filter((f) => f.endsWith('.json'))
+        .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as AtomicInstinct);
+}
+
+export function exportHighConfidenceForEvolve(projectId: string, minConfidence = 0.7, storeRoot = defaultRoot()): AtomicInstinct[] {
+    return listProjectInstincts(projectId, storeRoot).filter((item) => item.confidence >= minConfidence);
+}
+
+export function findPromotionCandidates(storeRoot = defaultRoot()): Array<{ id: string; projectCount: number }> {
+    const projectsRoot = join(storeRoot, 'projects');
+    if (!existsSync(projectsRoot)) return [];
+    const counts = new Map<string, number>();
+    for (const entry of readdirSync(projectsRoot, { withFileTypes: true })) {
+        if (!entry.isDirectory()) continue;
+        for (const file of readdirSync(join(projectsRoot, entry.name)).filter((f) => f.endsWith('.json'))) {
+            const id = file.replace(/\.json$/, '');
+            counts.set(id, (counts.get(id) || 0) + 1);
+        }
+    }
+    return [...counts.entries()].filter(([, c]) => c >= 2).map(([id, projectCount]) => ({ id, projectCount }));
+}
+
+export function promoteInstinct(projectId: string, instinctId: string, storeRoot = defaultRoot()): AtomicInstinct {
+    const { dir } = projectDir(projectId, storeRoot);
+    const src = join(dir, `${instinctId}.json`);
+    if (!existsSync(src)) throw new Error(`Instinct '${instinctId}' not found for project.`);
+    const item: AtomicInstinct = { ...JSON.parse(readFileSync(src, 'utf8')), scope: 'global', updatedAt: new Date().toISOString() };
+    const globalDir = join(storeRoot, 'global');
+    mkdirSync(globalDir, { recursive: true });
+    writeFileSync(join(globalDir, `${instinctId}.json`), JSON.stringify(item, null, 2), 'utf8');
+    return item;
+}
+
+export function pruneStaleInstincts(storeRoot = defaultRoot(), ttlDays = 30): { removedCount: number; removedIds: string[] } {
+    const projectsRoot = join(storeRoot, 'projects');
+    if (!existsSync(projectsRoot)) return { removedCount: 0, removedIds: [] };
+    const cutoff = Date.now() - ttlDays * 24 * 60 * 60 * 1000;
+    const removedIds: string[] = [];
+    for (const entry of readdirSync(projectsRoot, { withFileTypes: true })) {
+        if (!entry.isDirectory()) continue;
+        const dir = join(projectsRoot, entry.name);
+        for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
+            const full = join(dir, file);
+            const parsed = JSON.parse(readFileSync(full, 'utf8')) as AtomicInstinct;
+            if (Date.parse(parsed.updatedAt) < cutoff) {
+                rmSync(full, { force: true });
+                removedIds.push(parsed.id);
+            }
+        }
+    }
+    return { removedCount: removedIds.length, removedIds };
+}
+
+if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
+    const cmd = process.argv[2] || 'candidates';
+    if (cmd === 'prune') console.log(JSON.stringify(pruneStaleInstincts(), null, 2));
+    else if (cmd === 'candidates') console.log(JSON.stringify(findPromotionCandidates(), null, 2));
+    else console.log(JSON.stringify(listProjectInstincts(process.argv[3] || process.cwd()), null, 2));
+}
```

### 10. `[MODIFY]` `assets/agents/skills/only-one-clean/scripts/auto-archive.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/skills/archive-graph-lint.test.ts`.
- **Context**: Bổ sung `lintArchiveGraph()` và cờ CLI `--lint` trực tiếp vào `auto-archive.ts` thay vì tạo skill wiki riêng.
- **Target Symbols / AST Seams**: `OversizedDocEntry`, `ArchiveGraphLintReport`, `lintArchiveGraph`.
- **Invariants**: Không làm thay đổi hành vi `runAutoArchive()`; báo đủ `orphanArchives`, `brokenLinks` và `oversizedFiles` (`INDEX.md > 2560` bytes, `archives/*.md > 10240` bytes).

> **Action**: Thêm hàm `lintArchiveGraph()` (kèm kiểm tra ngưỡng dung lượng) và nhánh CLI `--lint` vào `auto-archive.ts`.

**Ponytail checklist**
- [ ] Tái sử dụng trực tiếp `auto-archive.ts`, không tạo thêm skill hay file `LOG.md` thừa.
- [ ] Dùng `js-yaml` đã import sẵn trong file.
- **Decision**: Gộp Graph Lint và kiểm tra ngân sách dung lượng ngay trong `only-one-clean`.
- **Rejected alternative**: Tách skill `/only-one-wiki` mới làm tăng số lệnh phải nhớ.

```diff
@@ -10,6 +10,59 @@
     improvementsStaged: boolean;
 }
 
+export interface OversizedDocEntry {
+    file: string;
+    bytes: number;
+    limitBytes: number;
+}
+
+export interface ArchiveGraphLintReport {
+    valid: boolean;
+    orphanArchives: string[];
+    brokenLinks: string[];
+    oversizedFiles: OversizedDocEntry[];
+}
+
+const INDEX_MAX_BYTES = 2560;
+const ARCHIVE_MAX_BYTES = 10240;
+
+export function lintArchiveGraph(baseDir = process.cwd()): ArchiveGraphLintReport {
+    const indexPath = join(baseDir, 'only-one', 'INDEX.md');
+    const archivesDir = join(baseDir, 'only-one', 'archives');
+    const indexContent = existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : '';
+    const orphanArchives: string[] = [];
+    const brokenLinks: string[] = [];
+    const oversizedFiles: OversizedDocEntry[] = [];
+
+    if (indexContent) {
+        const indexBytes = Buffer.byteLength(indexContent, 'utf8');
+        if (indexBytes > INDEX_MAX_BYTES) {
+            oversizedFiles.push({ file: 'only-one/INDEX.md', bytes: indexBytes, limitBytes: INDEX_MAX_BYTES });
+        }
+    }
+
+    if (existsSync(archivesDir)) {
+        for (const file of readdirSync(archivesDir).filter((f) => f.endsWith('.md'))) {
+            if (indexContent && !indexContent.includes(file)) {
+                orphanArchives.push(file);
+            }
+            const content = readFileSync(join(archivesDir, file), 'utf8');
+            const fileBytes = Buffer.byteLength(content, 'utf8');
+            if (fileBytes > ARCHIVE_MAX_BYTES) {
+                oversizedFiles.push({ file: `only-one/archives/${file}`, bytes: fileBytes, limitBytes: ARCHIVE_MAX_BYTES });
+            }
+            const fmMatch = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
+            if (!fmMatch) continue;
+            try {
+                const fm = (yaml.load(fmMatch[1]) || {}) as { references?: string[] };
+                for (const ref of fm.references || []) {
+                    if (typeof ref === 'string' && !existsSync(join(baseDir, ref))) {
+                        brokenLinks.push(`${file} -> ${ref}`);
+                    }
+                }
+            } catch {
+                // Ignore malformed optional frontmatter
+            }
+        }
+    }
+
+    return {
+        valid: orphanArchives.length === 0 && brokenLinks.length === 0 && oversizedFiles.length === 0,
+        orphanArchives,
+        brokenLinks,
+        oversizedFiles,
+    };
+}
+
 export function runAutoArchive(baseDir = process.cwd(), dryRun = false): ArchiveTaskSummary[] {
@@ -134,6 +187,12 @@
 if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
+    if (process.argv.includes('--lint')) {
+        const report = lintArchiveGraph(process.cwd());
+        console.log(JSON.stringify(report, null, 2));
+        if (!report.valid) process.exit(1);
+        process.exit(0);
+    }
     const dryRun = process.argv.includes('--dry-run');
```

### 11. `[MODIFY]` `assets/agents/skills/only-one-idea/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: None.
- **Context**: `only-one-idea/SKILL.md` hiện chưa đọc `only-one/INDEX.md`, `rules/` và `archives/` ở Step 1 và chưa nhắc `/compact` sau khi xong plan cũ.
- **Target Symbols / AST Seams**: `Step 1 — Discovery & Requirements Clarification`.
- **Invariants**: Đọc chọn lọc `only-one/INDEX.md` (< 200 tokens) trước khi phỏng vấn, không bulk-load.

> **Action**: Bổ sung bước đọc `only-one/INDEX.md` + `rules/`/`archives/` chọn lọc và nhắc `/compact` vào Step 1.

**Ponytail checklist**
- [ ] Khắc phục thiếu sót đã đối soát giữa `idea` và `plan`/`debug`/`flash`.
- [ ] Diff tối thiểu 4 dòng.
- **Decision**: Chèn ngay đầu Step 1 trong `only-one-idea/SKILL.md`.
- **Rejected alternative**: Không có.

```diff
@@ -86,6 +86,10 @@
 ### Step 1 — Discovery & Requirements Clarification (Role: Senior BA)
 
+0. **Context Hygiene & Governance Ingestion**:
+   - Nếu vừa hoàn thành 1 `plan.md` trước đó, nhắc người dùng chạy `/compact` trước khi bắt đầu concept mới.
+   - Đọc `only-one/INDEX.md` (< 200 tokens), sau đó nạp chọn lọc `only-one/rules/<domain>.md` và `only-one/archives/*.md` liên quan (không bulk-load) để tránh đề xuất phương án vi phạm luật hoặc quyết định kiến trúc cũ.
+
 1. **One-Question-At-A-Time Problem Discovery**:
```

### 12. `[MODIFY]` `assets/agents/hooks/claude-settings.json`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/hooks/post-stop-dispatcher.mjs`.
- **Context**: Đăng ký thêm 2 sự kiện `PreCompact` và `SessionStart` trong `claude-settings.json`.
- **Target Symbols / AST Seams**: `hooks.PreCompact`, `hooks.SessionStart`.
- **Invariants**: Trỏ vào `post-stop-dispatcher.mjs` để `installer.ts` quản lý merge-safe tự động.

> **Action**: Bổ sung sự kiện `PreCompact` và `SessionStart` vào `claude-settings.json`.

**Ponytail checklist**
- [ ] Tương thích 100% với `MANAGED_MARKERS` của `installer.ts`.
- **Decision**: Dùng chung `post-stop-dispatcher.mjs` với `--event precompact` và `--event sessionstart`.
- **Rejected alternative**: Không có.

```diff
@@ -43,6 +43,28 @@
           }
         ]
       }
+    ],
+    "PreCompact": [
+      {
+        "matcher": ".*",
+        "hooks": [
+          {
+            "type": "command",
+            "command": "node $CLAUDE_PROJECT_DIR/.agents/hooks/post-stop-dispatcher.mjs --event precompact"
+          }
+        ]
+      }
+    ],
+    "SessionStart": [
+      {
+        "matcher": ".*",
+        "hooks": [
+          {
+            "type": "command",
+            "command": "node $CLAUDE_PROJECT_DIR/.agents/hooks/post-stop-dispatcher.mjs --event sessionstart"
+          }
+        ]
+      }
     ]
   }
 }
```

### 13. `[MODIFY]` `assets/agents/hooks/hooks.metadata.json`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/hooks/pre-tool-dispatcher.mjs`, `assets/agents/hooks/post-stop-dispatcher.mjs`.
- **Context**: Bổ sung 3 Hook IDs mới (`pre:strategic-compact`, `precompact:save-checkpoint`, `session:start-hydrate`) nâng tổng số lên 15.
- **Target Symbols / AST Seams**: `hooks`.
- **Invariants**: Khớp 100% với `hooks-integrity.test.ts` và 2 dispatchers.

> **Action**: Thêm 3 Hook IDs bộ nhớ phiên và nâng version metadata lên `1.1.0`.

**Ponytail checklist**
- [ ] Diff tối thiểu 4 dòng.
- **Decision**: Cập nhật trực tiếp `hooks.metadata.json`.
- **Rejected alternative**: Không có.

```diff
@@ -1,5 +1,5 @@
 {
-  "version": "1.0.0",
+  "version": "1.1.0",
   "managedMarkers": ["pre-tool-dispatcher.mjs", "post-stop-dispatcher.mjs"],
   "hooks": [
@@ -13,6 +13,9 @@
     { "id": "post:session-state-tracker", "event": "PostToolUse", "profile": "standard", "mode": "fail-open" },
     { "id": "post:mcp-failure-tracker", "event": "PostToolUseFailure", "profile": "standard", "mode": "fail-open" },
     { "id": "stop:batch-format-typecheck", "event": "Stop", "profile": "standard", "mode": "fail-open" },
-    { "id": "stop:check-console-log", "event": "Stop", "profile": "standard", "mode": "fail-open" }
+    { "id": "stop:check-console-log", "event": "Stop", "profile": "standard", "mode": "fail-open" },
+    { "id": "pre:strategic-compact", "event": "PreToolUse", "profile": "standard", "mode": "fail-open" },
+    { "id": "precompact:save-checkpoint", "event": "PreCompact", "profile": "standard", "mode": "fail-open" },
+    { "id": "session:start-hydrate", "event": "SessionStart", "profile": "standard", "mode": "fail-open" }
   ]
 }
```

### 14. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/skills/only-one-idea/SKILL.md`, `assets/agents/skills/only-one-clean/scripts/auto-archive.ts`, `assets/agents/skills/only-one-evolve/scripts/instinct-store.ts`.
- **Context**: Tăng semver cho `only-one-idea`, `only-one-clean`, `only-one-evolve` theo `CORE-004`.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Mọi skill thay đổi đều tăng semver hợp lệ (`CORE-004`).

> **Action**: Tăng patch version cho 3 skills đã cập nhật.

**Ponytail checklist**
- [ ] Không đăng ký thêm skill thừa.
- **Decision**: Chỉ bump version 3 skills bị chỉnh sửa.
- **Rejected alternative**: Không có.

```diff
@@ -302,7 +302,7 @@
     },
     {
         name: 'only-one-idea',
-        version: '0.0.14',
+        version: '0.0.15',
         description: 'Clarify business problems, define strict scope boundaries, build domain models, update CONTEXT.md & ADRs, and produce a lean concept.md specification.',
@@ -340,13 +340,13 @@
     },
     {
         name: 'only-one-clean',
-        version: '0.0.8',
+        version: '0.0.9',
         description: 'Consolidate related archives, verify deep logic against codebase, and purge stale documents.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd', 'ponytail', 'karpathy-ste100-discipline'],
     },
     {
         name: 'only-one-evolve',
-        version: '0.0.2',
+        version: '0.0.3',
         description: 'Consolidate pending task improvements and apply lean, verified upgrades to target only-one-* skills.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd', 'karpathy-ste100-discipline'],
     },
```

### 15. `[MODIFY]` `assets/agents/skills/only-one-clean/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/skills/only-one-clean/scripts/auto-archive.ts`.
- **Context**: Bổ sung hướng dẫn cờ `--lint`, quy tắc nén **Current-State Snapshot** (Lossless Invariants — Lossy History) và định dạng rút gọn 1 dòng `[ENFORCED BY HOOK/LINTER]` cho các rule đã được hook/linter tự động cưỡng chế.
- **Target Symbols / AST Seams**: `Available Scripts`, `Step 1 — Domain Grouping & Consolidation`, `Guardrails`.
- **Invariants**: Giữ cấu trúc phẳng `only-one/archives/` và `only-one/rules/`; không cắt mất contracts, file paths hay invariants đang sống.

> **Action**: Bổ sung tài liệu cờ `--lint` và quy tắc nén dung lượng (`INDEX.md <= 2.5 KB`, `archives/*.md <= 10 KB / <= 150 lines`, `[ENFORCED BY HOOK/LINTER]`) vào `only-one-clean/SKILL.md`.

**Ponytail checklist**
- [ ] Chỉ cập nhật đúng 3 đoạn cần thiết trong `SKILL.md`.
- [ ] Không tạo thêm lệnh hay thư mục con thừa.
- **Decision**: Ghi rõ ngưỡng dung lượng và quy tắc nén trực tiếp trong `only-one-clean/SKILL.md` để mọi phiên `/only-one-clean` áp dụng nhất quán.
- **Rejected alternative**: Viết script nén AI tự động riêng làm tăng chi phí token và phức tạp hóa pipeline.

```diff
@@ -21,8 +21,9 @@
 
 - **`scripts/auto-archive.ts`**: Deterministically scans completed tasks, stages improvements, generates archives, and cleans task folders.
   ```bash
   npx tsx assets/agents/skills/only-one-clean/scripts/auto-archive.ts [--dry-run]
+  npx tsx assets/agents/skills/only-one-clean/scripts/auto-archive.ts --lint
   ```
 
 ## Role
@@ -148,8 +149,11 @@
 3. For each group with multiple fragmented archives:
    - Generate a single unified archive file: `only-one/archives/<domain-slug>.md` (clean slug; store `archived_at: <ISO-8601>` in frontmatter).
    - Merge the architectural decisions, component flows, and active contracts into a unified domain summary.
+   - **Current-State Snapshot Compression (Lossless Invariants — Lossy History)**: Keep 100% active contracts, real file paths, system invariants, and 1-line ADR rationale; cut superseded historical steps, verbose prose, and raw code snippets > 10 lines (replace with `file:line` references). Target `only-one/archives/<domain>.md <= 10 KB` (`<= 150 lines`) and `only-one/INDEX.md <= 2.5 KB`.
+   - **Hook/Linter Rule Compaction**: In `only-one/rules/<domain>.md`, compress rules already enforced automatically by hooks or linters to a single line tagged `[ENFORCED BY HOOK/LINTER]` so prompt tokens focus on rules only humans/AI can judge.
    - Aggregate all active `references` and `affected_modules`.
    - Update `only-one/INDEX.md` to synchronize catalog entries.
+4. Run `npx tsx assets/agents/skills/only-one-clean/scripts/auto-archive.ts --lint` to verify zero orphan archives, zero broken `references:`, and zero oversized docs (`INDEX.md <= 2.5 KB`, `archives/*.md <= 10 KB`).
 
 ---
 
@@ -211,4 +215,5 @@
 - Always ground logic verification in real source code files, never in speculative assumptions.
 - Maintain timestamps representing the clean execution moment in frontmatter (`archived_at: <ISO-8601>`).
 - Always produce clean kebab-case slugs for archive filenames (`only-one/archives/<slug>.md`) without timestamp prefixes.
 - Always keep `only-one/INDEX.md` synchronized when distilling rules or authoring/consolidating archives.
+- Keep `only-one/archives/` and `only-one/rules/` flat (no nested domain subfolders); enforce size budgets via `--lint`.
```

### 16. `[DELETE]` `only-one/rules.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: None.
- **Context**: `only-one/rules.md` (1,058 bytes) là tệp kế thừa cũ trước khi tách sang `only-one/rules/<domain>.md` và không còn được trỏ trong `only-one/INDEX.md`.
- **Target Symbols / AST Seams**: `only-one/rules.md`.
- **Invariants**: Không ảnh hưởng đến các tệp đang dùng trong `only-one/rules/*.md`.

> **Action**: Xóa tệp kế thừa `only-one/rules.md` để tránh gây nhiễu cho AI khi quét thư mục `only-one/`.

**Ponytail checklist**
- [ ] Xóa 1 tệp dư thừa duy nhất, không đụng vào `only-one/rules/*.md`.
- **Decision**: Xóa trực tiếp tệp kế thừa `only-one/rules.md`.
- **Rejected alternative**: Giữ lại tệp cũ làm AI đọc nhầm luật đã hết hạn.

```diff
--- a/only-one/rules.md
+++ /dev/null
@@ -1 +0,0 @@
-# Legacy rules.md removed (superseded by only-one/rules/<domain>.md)
```
