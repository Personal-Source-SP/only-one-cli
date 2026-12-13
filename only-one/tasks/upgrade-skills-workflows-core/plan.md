---
status: done
slug: upgrade-skills-workflows-core
created_at: 2026-12-13T13:47:46+07:00
started_at: 2026-12-13
completed_at: 2026-12-13
pr_url: ~
branch: ~
---

# Plan: Chuẩn hóa và Nâng cấp Hệ thống Skills & Workflows Cốt lõi (Hybrid Orchestrator)

## Section 1. Directory Structure Changes

```text
test/
├── core/
│   └── [NEW]    skill-command-shims.test.ts                          # Kiểm thử tự sinh thin command/workflow shims đa IDE
└── skills/
    ├── [NEW]    classify-size.test.ts                                # Kiểm thử Size Classifier 4 tier và security tie-breaker
    ├── [NEW]    dedup-findings.test.ts                               # Kiểm thử dedup review đa chiều và Skeptic Verifier fail-closed
    ├── [NEW]    check-scope-alignment.test.ts                        # Kiểm thử đối chiếu file thực tế với plan.md
    └── [NEW]    lint-skill-contracts.test.ts                         # Kiểm thử kiểm định Canonical Contract trên toàn bộ SDLC skills

src/core/skill/
├── [NEW]    command-shims.ts                                         # Tiện ích sinh thin command/workflow shims từ CommandAdapterRegistry
└── [MODIFY] index.ts                                                 # Tích hợp syncSkillCommandShims vào installSkills()

assets/agents/
├── combos/
│   └── [MODIFY] index.ts                                             # Thêm only-one-do và only-one-publish vào combo only-one-flow
└── skills/
    ├── [MODIFY] index.ts                                             # Đăng ký only-one-do, tinh gọn requiredSkills, tăng semver
    ├── only-one-do/
    │   ├── [NEW]    SKILL.md                                         # Unified Entry Skill định tuyến Size Classifier 4 tier
    │   └── scripts/
    │       └── [NEW]    classify-size.ts                             # Bộ phân loại quy mô tác vụ xác định (deterministic)
    ├── only-one-plan/
    │   ├── [MODIFY] SKILL.md                                         # Xóa trùng heading, sửa script path, thêm Patterns to Mirror
    │   └── assets/
    │       └── [MODIFY] plan-template.md                             # Bổ sung bảng Patterns to Mirror, đồng bộ WF-012/WF-019
    ├── only-one-apply/
    │   ├── [MODIFY] SKILL.md                                         # Đồng bộ Section 4, bỏ Fast Test Command từng block, thêm Scope Alignment
    │   └── scripts/
    │       └── [NEW]    check-scope-alignment.ts                     # Đối chiếu git changed files với danh sách file duyệt trong plan.md
    ├── only-one-review/
    │   ├── [MODIFY] SKILL.md                                         # Nâng cấp Hybrid Multi-Agent Review + Verifier fail-closed, OCR tùy chọn
    │   └── scripts/
    │       ├── [NEW]    dedup-findings.ts                            # Phát hiện security trigger, gộp lỗi trùng và chấm Skeptic Verifier
    │       └── [MODIFY] validate-review.ts                           # Hỗ trợ mã REV-/OCR-/FINDING- và trạng thái fail-closed incomplete
    ├── only-one-evolve/
    │   ├── [MODIFY] SKILL.md                                         # Sửa đường dẫn stale, bổ sung lệnh audit hợp đồng --all
    │   └── scripts/
    │       └── [MODIFY] lint-skill.ts                                # Mở rộng validateSkillContracts() và chế độ CLI --all
    ├── only-one-debug/
    │   └── [MODIFY] SKILL.md                                         # Xóa mâu thuẫn Fast Test Command, thêm Available Scripts
    ├── only-one-flash/
    │   └── [MODIFY] SKILL.md                                         # Chuyển only-one/rules.md sang only-one/INDEX.md, thêm Available Scripts
    ├── only-one-idea/
    │   └── [MODIFY] SKILL.md                                         # Sửa đường dẫn script stale assets/skills/
    ├── only-one-clean/
    │   └── [MODIFY] SKILL.md                                         # Sửa đường dẫn script stale assets/skills/
    ├── only-one-conflict/
    │   └── [MODIFY] SKILL.md                                         # Sửa đường dẫn script stale assets/skills/
    ├── only-one-pr-git/
    │   └── [MODIFY] SKILL.md                                         # Sửa đường dẫn script stale assets/skills/
    └── only-one-publish/
        └── [MODIFY] SKILL.md                                         # Bổ sung Role và Guardrails đạt chuẩn lint-skill.ts
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)

| Hạng mục | Nguồn mẫu | Quy ước bắt buộc tuân theo |
| :--- | :--- | :--- |
| **Skill Script CLI** | `assets/agents/skills/only-one-evolve/scripts/lint-skill.ts:69-78` | Xuất hàm thuần (pure function) + kiểm tra `resolve(process.argv[1]) === resolve(import.meta.filename \|\| '')`, in JSON và `process.exit(1)` khi fail. |
| **Command Shims** | `src/core/agent/install.ts:76-85` | Lấy adapter qua `CommandAdapterRegistry.get(toolId)`, gọi `generateCommand(content, adapter)` và ghi qua `resolveCommandWritePath()`. |
| **Unit Tests** | `test/skills/only-one-evolve-linter.test.ts:1-39` | Dùng Vitest (`describe`, `it`, `expect`), alias `@assets/skills/...` và `@/...`, tạo thư mục tạm bằng `os.tmpdir()` + `fs.mkdtemp` và dọn sạch trong `afterEach`. |
| **Manifest Semver** | `assets/agents/skills/index.ts:298-416` | Mọi skill thay đổi template đều tăng patch/minor semver (`CORE-004`) và giữ tên khớp tuyệt đối thư mục (`CORE-009`). |

---

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Unified Entry & Intent + Size Classifier (`only-one-do`) [NEW]
- **User Story**: Là lập trình viên, tôi muốn gọi một cửa vào duy nhất `/only-one-do` cho cả feature lẫn bugfix để hệ thống tự chọn làn nhanh, làn debug RCA, hoặc làn SDLC đầy đủ.
- **Before**: Người dùng phải tự phán đoán giữa `/only-one-flash`, `/only-one-debug`, và chu trình `/only-one-idea` → `/only-one-plan` → `/only-one-apply`, dễ nhảy tắt đoán mò khi gặp bug chưa rõ nguyên nhân.
- **After**: `/only-one-do` chạy `classify-size.ts` ở bước 0 với 2 trục (`intent` + 4 tín hiệu quy mô); bug chưa rõ nguyên nhân tự vào `/only-one-debug`, bug 1 file rõ nguyên nhân vào `/only-one-flash`, feature lớn hoặc chạm bảo mật vào làn đầy đủ với 2 Human Gates.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Fast Lane)*: Sửa 1 file nội bộ (hoặc bugfix 1 file `rootCauseKnown: true`), không đổi API, không bảo mật → phân loại `trivial`/`small`, định tuyến sang `/only-one-flash`.
  - *Scenario 2 (Happy Path — Debug Lane)*: `intent: 'bugfix'` với `rootCauseKnown: false` (dù chỉ 1 file) hoặc chạm bảo mật/nhiều file → định tuyến sang `/only-one-debug` → `/only-one-apply` → `/only-one-review`.
  - *Scenario 3 (Boundary — Security Tie-Breaker)*: Feature chỉ sửa 1 file nhưng chạm `auth`/`token`/SQL → tie-breaker ép tối thiểu `standard`, đi làn đầy đủ.
  - *Scenario 4 (Failure / Invalid Input)*: Đầu vào thiếu số file hoặc âm → bộ phân loại ném lỗi kiểm định rõ ràng, không đoán bừa.

```mermaid
flowchart LR
    Input["Yeu cau nguoi dung"] --> Classifier["classify-size.ts (Intent + Size)"]
    Classifier -->|"trivial / small (ro nguyen nhan)"| Flash["/only-one-flash (Fast Lane)"]
    Classifier -->|"bugfix chua ro nguyen nhan / rui ro cao"| Debug["/only-one-debug -> /only-one-apply -> /only-one-review"]
    Classifier -->|"feature standard / large (hoac Security/API)"| Full["/only-one-idea -> /only-one-plan -> /only-one-apply"]
```

### Story 2: Hybrid Multi-Agent Review + Skeptic Verifier (`only-one-review`) [MODIFY]
- **User Story**: Là kỹ sư review mã nguồn, tôi muốn `/only-one-review` hoạt động độc lập không phụ thuộc cứng vào `ocr`, lọc sạch báo động giả nhưng vẫn giữ cơ chế chặn an toàn fail-closed.
- **Before**: `/only-one-review` dừng ngay nếu máy không cài binary `ocr`, không có bước gộp lỗi đa chiều hay phản biện độc lập.
- **After**: Soi 3 chiều (`quality`, `stack`, `security` kích hoạt tự động), gộp trùng bằng `dedup-findings.ts`, lọc lỗi mức cao qua Skeptic Verifier fail-closed, `ocr` trở thành nguồn bổ sung tùy chọn.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Dedup & Confirm)*: 2 chiều cùng báo 1 lỗi trên cùng đoạn `evidence` → gộp thành 1 finding mang đủ danh sách `dimensions` và mức `severity` cao nhất.
  - *Scenario 2 (Edge Case — Skeptic Refute)*: Skeptic trả `isReal: false` với `confidence ≥ 0.8` → hạ lỗi xuống `advisory`.
  - *Scenario 3 (Failure — Fail-Closed)*: Một chiều reviewer bị lỗi hoặc Skeptic trả `null`/`confidence ≤ 0.79` → giữ `incomplete: true`, `verdict: CHANGES_REQUESTED`, không hạ lỗi.

```mermaid
flowchart LR
    Diff["Git Diff"] --> FanOut["Reviewers: Quality, Stack, Security"]
    FanOut --> Dedup["dedup-findings.ts (Gop trung theo evidence)"]
    Dedup --> Skeptic["Skeptic Verifier (Fail-Closed)"]
    Skeptic -->|"Blocking / Incomplete"| Report["review.md (CHANGES_REQUESTED)"]
    Skeptic -->|"0 Blocking & Complete"| Pass["review.md (APPROVE)"]
```

### Story 3: Pattern Grounding & Post-Apply Scope Alignment (`only-one-plan` & `only-one-apply`) [MODIFY]
- **User Story**: Là Tech Lead, tôi muốn bản kế hoạch luôn bám quy ước sẵn có của repo và pha thực thi tự động phát hiện nếu AI sửa thêm file ngoài phạm vi đã duyệt.
- **Before**: `plan.md` không có bảng bài mẫu tham chiếu và `only-one-apply` không đối chiếu danh sách file thực tế bị sửa với `plan.md`.
- **After**: `plan.md` bắt buộc có bảng `Patterns to Mirror`; cuối `only-one-apply` chạy `check-scope-alignment.ts` báo rõ file thừa (`unexpectedFiles`) hoặc file thiếu (`missingFiles`).
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Aligned)*: Tập file git thay đổi khớp 100% Section 4 `plan.md` → `aligned: true`.
  - *Scenario 2 (Edge Case — Windows Path)*: Git trả đường dẫn dấu `\` hoặc `./` → chuẩn hóa sang POSIX trước khi đối chiếu.
  - *Scenario 3 (Failure — Scope Drift)*: Xuất hiện file sửa ngoài `plan.md` → `aligned: false`, liệt kê `unexpectedFiles` để chặn đóng tác vụ.

```mermaid
flowchart LR
    Plan["plan.md (Patterns to Mirror + File Changes)"] --> Apply["Thuc thi Wave"]
    Apply --> Check["check-scope-alignment.ts"]
    Check -->|"aligned = true"| Evidence["Xuat evidence.md"]
    Check -->|"aligned = false"| Block["Canh bao Scope Drift & Dung"]
```

### Story 4: Canonical Contract Alignment & Skills-First Multi-IDE Shims [MODIFY]
- **User Story**: Là người dùng `only-one-cli` trên nhiều IDE, tôi muốn cài đặt combo 1 lần là mọi IDE có đủ slash command đồng bộ và toàn bộ 11 SDLC skills không còn lỗi lệch chuẩn.
- **Before**: 5 lỗi drift nằm rải rác trong 11 skills; `installSkills()` chỉ copy thư mục `skills/` mà không sinh command/workflow shims cho các IDE.
- **After**: `lint-skill.ts --all` kiểm định sạch toàn bộ 12 SDLC skills (11 cũ + `only-one-do`); `installSkills()` tự sinh thin command shims qua `CommandAdapterRegistry`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path — Auto Shim Sync)*: Cài `only-one-plan` cho `antigravity`, `claude`, `cursor` → tự sinh shim đúng định dạng từng IDE.
  - *Scenario 2 (Boundary — Non-SDLC Skill)*: Cài skill vệ tinh (`c4-diagrams`, `sparring-partner`) → không sinh slash command shim dư thừa.
  - *Scenario 3 (Failure — Contract Drift)*: `SKILL.md` chứa `assets/skills/`, `only-one/rules.md`, hoặc `Fast Test Command` trong `only-one-plan` → `lint-skill.ts` báo lỗi `contract` và thoát mã 1.

```mermaid
flowchart LR
    Install["installSkills()"] --> Copy["Copy SKILL.md + scripts"]
    Copy --> CheckSDLC{"La only-one-* SDLC skill?"}
    CheckSDLC -->|"Co"| Shim["syncSkillCommandShims() -> CommandAdapterRegistry"]
    CheckSDLC -->|"Khong"| Done["Hoan tat cai dat"]
    Shim --> Done
```

---

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix

| Test ID | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | Story 1 (`classify-size`) | `phân loại trivial/small vào làn nhanh only-one-flash` | `filesTouched: 1`, không đổi contract, không mơ hồ, không bảo mật | `tier: 'trivial'`, `lane: 'fast'`, `entrySkill: 'only-one-flash'` | Unit | `[x]` |
| `TC-02` | Story 1 (`classify-size`) | `ép tối thiểu standard khi chạm security hoặc public API` | `filesTouched: 1`, `touchesSecurity: true` | `tier: 'standard'`, `lane: 'full'`, `humanGates: 2` | Unit | `[x]` |
| `TC-03` | Story 1 (`classify-size`) | `phân loại large khi sửa nhiều file và nhiều câu hỏi mở` | `filesTouched: 8`, `designAmbiguity: 'high'` | `tier: 'large'`, `lane: 'full'`, `phases` gồm `idea, plan, apply, review, pr` | Unit | `[x]` |
| `TC-04` | Story 1 (`classify-size`) | `định tuyến bugfix chưa rõ nguyên nhân vào làn debug độc lập` | `intent: 'bugfix'`, `filesTouched: 1`, `rootCauseKnown: false` | `lane: 'debug'`, `entrySkill: 'only-one-debug'`, `humanGates: 2` | Unit | `[x]` |
| `TC-04b` | Story 1 (`classify-size`) | `cho phép bugfix 1 file rõ nguyên nhân đi làn nhanh flash` | `intent: 'bugfix'`, `filesTouched: 1`, `rootCauseKnown: true` | `lane: 'fast'`, `entrySkill: 'only-one-flash'`, `humanGates: 1` | Unit | `[x]` |
| `TC-04c` | Story 1 (`classify-size`) | `ném lỗi khi filesTouched âm hoặc không hợp lệ` | `filesTouched: -1` | `throws Error` với thông báo biên hợp lệ | Unit | `[x]` |
| `TC-05` | Story 2 (`dedup-findings`) | `kích hoạt security trigger khi diff chạm auth/sql/secret` | Diff chứa `jwt.verify` hoặc path `src/auth/login.ts` | `detectSecurityTrigger(...) === true`; diff CSS thuần trả `false` | Unit | `[x]` |
| `TC-06` | Story 2 (`dedup-findings`) | `gộp finding trùng evidence và giữ severity cao nhất` | `quality` báo `MEDIUM`, `security` báo `CRITICAL` cùng file + evidence | `unique.length === 1`, `severity === 'CRITICAL'`, `dimensions` có đủ 2 chiều | Unit | `[x]` |
| `TC-07` | Story 2 (`dedup-findings`) | `hạ lỗi xuống advisory chỉ khi skeptic refute với confidence >= 0.8` | 1 finding bị refute `0.9`, 1 finding bị refute `0.6` | Finding `0.9` vào `advisory`; finding `0.6` giữ ở `blocking` | Unit | `[x]` |
| `TC-08` | Story 2 (`dedup-findings`) | `fail-closed khi reviewer lỗi hoặc skeptic trả null` | `failedDimensions: ['security']` hoặc skeptic verdict `null` | `incomplete: true`, `verdict: 'CHANGES_REQUESTED'`, finding giữ ở `blocking` | Unit | `[x]` |
| `TC-09` | Story 3 (`scope-alignment`) | `xác nhận aligned khi tập file sửa khớp 100% plan.md` | `plan.md` có 2 file, `actualChangedFiles` đúng 2 file (kể cả dấu `\`) | `aligned: true`, `unexpectedFiles: []`, `missingFiles: []` | Unit | `[x]` |
| `TC-10` | Story 3 (`scope-alignment`) | `phát hiện scope drift và file thiếu so với plan.md` | Sửa thừa `src/extra.ts`, thiếu `src/planned.ts` | `aligned: false`, `unexpectedFiles: ['src/extra.ts']`, `missingFiles: ['src/planned.ts']` | Unit | `[x]` |
| `TC-11` | Story 4 (`lint-skill`) | `bắt lỗi contract drift: assets/skills/, rules.md, Fast Test Command` | Nội dung `SKILL.md` chứa 3 mẫu vi phạm | `valid: false`, có đủ 3 violation loại `contract` | Unit | `[x]` |
| `TC-12` | Story 4 (`lint-skill`) | `chế độ validateAllSkills quét toàn bộ 12 SDLC skills đạt 100% pass` | Thư mục `assets/agents/skills/` sau chuẩn hóa | `allValid: true`, `failedSkills: []` | Integration | `[x]` |
| `TC-13` | Story 4 (`command-shims`) | `sinh thin shims đúng đường dẫn cho antigravity, claude, cursor` | Cài `only-one-do`, `only-one-plan` vào thư mục tạm | Tạo đủ file shim với tên sạch không dính prefix `opsx-` | Unit | `[x]` |
| `TC-14` | Story 4 (`command-shims`) | `bỏ qua không sinh shim cho skill vệ tinh không phải SDLC` | Cài `c4-diagrams` | Trả mảng kết quả rỗng, không ghi file command | Unit | `[x]` |

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Kiểm định toàn bộ 12 SDLC skills qua Contract Linter
- **Lệnh chạy thử**:
  ```bash
  npx tsx assets/agents/skills/only-one-evolve/scripts/lint-skill.ts --all assets/agents/skills
  ```
- **Kết quả kỳ vọng**: Exit code `0`, JSON trả về `"allValid": true`, `totalChecked >= 12`, `failedSkills: []`.

#### Trial 2: [CLI] Chạy thử bộ phân loại Intent + Size Classifier (Feature Security & Bugfix RCA)
- **Lệnh chạy thử**:
  ```bash
  npx tsx assets/agents/skills/only-one-do/scripts/classify-size.ts --files 1 --security
  npx tsx assets/agents/skills/only-one-do/scripts/classify-size.ts --intent bugfix --files 1 --unknown-cause
  ```
- **Kết quả kỳ vọng**: Exit code `0`; lệnh 1 trả `"tier": "standard"`, `"lane": "full"`; lệnh 2 trả `"lane": "debug"`, `"entrySkill": "only-one-debug"`, `"humanGates": 2`.

#### Trial 3: [CLI] Chạy thử bộ gộp lỗi & Skeptic Fail-Closed
- **Lệnh chạy thử**:
  ```bash
  npx tsx assets/agents/skills/only-one-review/scripts/dedup-findings.ts --self-test
  ```
- **Kết quả kỳ vọng**: Exit code `0`, JSON chứng minh dedup 2 finding trùng thành 1 và fail-closed khi thiếu verifier.

#### Trial 4: [CLI] Chạy thử bộ đối chiếu Scope Alignment trên chính `plan.md` này
- **Lệnh chạy thử**:
  ```bash
  npx tsx assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts only-one/tasks/upgrade-skills-workflows-core/plan.md
  ```
- **Kết quả kỳ vọng**: Exit code `0` hoặc `1` kèm JSON liệt kê chính xác `plannedFiles`, `unexpectedFiles`, `missingFiles`.

---

## Section 4. File Changes

### Architectural Interaction Diagram

```mermaid
flowchart TD
    subgraph CLI ["CLI Install Layer (src/core/skill)"]
        Install["installSkills()"] --> ShimSync["syncSkillCommandShims()"]
        ShimSync --> Registry["CommandAdapterRegistry (26 IDEs)"]
    end

    subgraph Skills ["SDLC Skills & Deterministic Scripts (assets/agents/skills)"]
        Do["only-one-do (Size Router)"] --> SizeScript["classify-size.ts"]
        Plan["only-one-plan (Patterns to Mirror)"] --> PlanVal["validate-plan.ts"]
        Apply["only-one-apply (Wave Engine)"] --> ScopeScript["check-scope-alignment.ts"]
        Review["only-one-review (Hybrid 3-Dim)"] --> DedupScript["dedup-findings.ts"]
        Review --> RevVal["validate-review.ts"]
        Evolve["only-one-evolve"] --> ContractLint["lint-skill.ts (--all)"]
    end

    Install --> Skills
    ContractLint --> Skills
```

### 1. `[NEW]` `test/skills/classify-size.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Tạo bộ test định nghĩa trước cho bộ phân loại kích thước tác vụ 4 tier và tie-breaker bảo mật.
- **Target Symbols / AST Seams**: `classifyTaskSize`.
- **Invariants**: Mọi trường hợp chạm bảo mật hoặc public API phải đạt tối thiểu `standard` dù chỉ sửa 1 file.

> **Action**: Viết unit test kiểm chứng 4 tier kích thước, tie-breaker bảo mật và đầu vào biên lỗi.

**Test checklist**
- [ ] Tái sử dụng chuẩn Vitest và alias `@assets/skills` của dự án.
- [ ] Không lặp lại cấu hình thừa.
- [ ] Chỉ kiểm thử hành vi mới của `classifyTaskSize`.
- [ ] Dùng toolchain Vitest sẵn có.
- **Decision**: Tạo file test mới theo quy ước `test/skills/*.test.ts`.
- **Rejected alternative**: Gộp vào `skill-sdlc-scripts.test.ts` vì làm file test phình to và khó cô lập lỗi.

```diff
--- /dev/null
+++ b/test/skills/classify-size.test.ts
@@ -0,0 +1,46 @@
+import { classifyTaskSize } from '@assets/skills/only-one-do/scripts/classify-size.js';
+import { describe, expect, it } from 'vitest';
+
+describe('only-one-do Size Classifier', () => {
+    it('phân loại tác vụ 1 file rõ ràng vào trivial và làn nhanh', () => {
+        const res = classifyTaskSize({
+            filesTouched: 1,
+            hasContractOrDepChange: false,
+            designAmbiguity: 'none',
+        });
+        expect(res.tier).toBe('trivial');
+        expect(res.lane).toBe('fast');
+        expect(res.entrySkill).toBe('only-one-flash');
+        expect(res.humanGates).toBe(1);
+    });
+
+    it('ép tối thiểu standard khi chạm security dù chỉ 1 file', () => {
+        const res = classifyTaskSize({
+            filesTouched: 1,
+            hasContractOrDepChange: false,
+            designAmbiguity: 'none',
+            touchesSecurity: true,
+        });
+        expect(res.tier).toBe('standard');
+        expect(res.lane).toBe('full');
+        expect(res.humanGates).toBe(2);
+    });
+
+    it('phân loại large khi sửa nhiều file và có nhiều câu hỏi mở', () => {
+        const res = classifyTaskSize({
+            filesTouched: 8,
+            hasContractOrDepChange: true,
+            designAmbiguity: 'high',
+        });
+        expect(res.tier).toBe('large');
+        expect(res.lane).toBe('full');
+        expect(res.phases).toContain('idea');
+        expect(res.phases).toContain('plan');
+    });
+
+    it('định tuyến bugfix chưa rõ nguyên nhân vào làn debug độc lập dù chỉ 1 file', () => {
+        const res = classifyTaskSize({
+            intent: 'bugfix',
+            filesTouched: 1,
+            hasContractOrDepChange: false,
+            designAmbiguity: 'none',
+            rootCauseKnown: false,
+        });
+        expect(res.lane).toBe('debug');
+        expect(res.entrySkill).toBe('only-one-debug');
+        expect(res.humanGates).toBe(2);
+        expect(res.phases).toEqual(['debug', 'apply', 'review', 'pr']);
+    });
+
+    it('cho phép bugfix 1 file rõ nguyên nhân không bảo mật đi làn nhanh flash', () => {
+        const res = classifyTaskSize({
+            intent: 'bugfix',
+            filesTouched: 1,
+            hasContractOrDepChange: false,
+            designAmbiguity: 'none',
+            rootCauseKnown: true,
+        });
+        expect(res.lane).toBe('fast');
+        expect(res.entrySkill).toBe('only-one-flash');
+    });
+
+    it('ném lỗi khi filesTouched âm', () => {
+        expect(() =>
+            classifyTaskSize({ filesTouched: -1, hasContractOrDepChange: false, designAmbiguity: 'none' }),
+        ).toThrow(/filesTouched/i);
+    });
+});
```

### 2. `[NEW]` `test/skills/dedup-findings.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Tạo bộ test cho cơ chế kích hoạt bảo mật, gộp lỗi trùng đa chiều và Skeptic Verifier fail-closed.
- **Target Symbols / AST Seams**: `detectSecurityTrigger`, `deduplicateFindings`, `evaluateSkepticVerdicts`.
- **Invariants**: Mọi lỗi không được xác minh hoặc thuộc chiều thất bại phải giữ trạng thái chặn (`blocking`).

> **Action**: Viết unit test bao phủ trigger bảo mật, gộp trùng bằng chứng và nguyên tắc fail-closed.

**Test checklist**
- [ ] Tái sử dụng chuẩn Vitest và alias `@assets/skills`.
- [ ] Không tạo mock thừa, kiểm thử trực tiếp dữ liệu thật.
- [ ] Bao phủ đủ happy path, edge case và failure mode fail-closed.
- [ ] Dùng toolchain Vitest sẵn có.
- **Decision**: Tạo file test riêng cho động cơ review xác định.
- **Rejected alternative**: Kiểm thử bằng regex trên markdown vì không kiểm chứng được logic gộp trùng và fail-closed.

```diff
--- /dev/null
+++ b/test/skills/dedup-findings.test.ts
@@ -0,0 +1,54 @@
+import {
+    deduplicateFindings,
+    detectSecurityTrigger,
+    evaluateSkepticVerdicts,
+} from '@assets/skills/only-one-review/scripts/dedup-findings.js';
+import { describe, expect, it } from 'vitest';
+
+describe('only-one-review Hybrid Deduplicator & Fail-Closed Verifier', () => {
+    it('kích hoạt security trigger khi diff hoặc path chứa yếu tố nhạy cảm', () => {
+        expect(detectSecurityTrigger('const token = jwt.verify(raw, secret);')).toBe(true);
+        expect(detectSecurityTrigger('color: red;', ['src/styles/button.css'])).toBe(false);
+    });
+
+    it('gộp finding trùng evidence giữa nhiều chiều và giữ severity cao nhất', () => {
+        const deduped = deduplicateFindings([
+            {
+                dimension: 'quality',
+                ok: true,
+                findings: [{ title: 'Raw SQL', severity: 'MEDIUM', file: 'src/db.ts', evidence: 'db.query(rawSql)' }],
+            },
+            {
+                dimension: 'security',
+                ok: true,
+                findings: [{ title: 'SQL Injection', severity: 'CRITICAL', file: 'src/db.ts', evidence: 'db.query(rawSql)', proof: 'Unsanitized input' }],
+            },
+        ]);
+        expect(deduped.unique).toHaveLength(1);
+        expect(deduped.unique[0].severity).toBe('CRITICAL');
+        expect(deduped.unique[0].dimensions).toEqual(['quality', 'security']);
+        expect(deduped.incomplete).toBe(false);
+    });
+
+    it('chỉ hạ lỗi xuống advisory khi skeptic bác bỏ với confidence >= 0.8', () => {
+        const blocking = [
+            { id: 'REV-HIGH-001', title: 'FP', severity: 'HIGH' as const, file: 'a.ts', evidence: 'x', dimensions: ['quality'] },
+            { id: 'REV-HIGH-002', title: 'Uncertain', severity: 'HIGH' as const, file: 'b.ts', evidence: 'y', dimensions: ['quality'] },
+        ];
+        const out = evaluateSkepticVerdicts(blocking, {
+            'REV-HIGH-001': { isReal: false, confidence: 0.9, reasoning: 'Guarded upstream' },
+            'REV-HIGH-002': { isReal: false, confidence: 0.6, reasoning: 'Not sure' },
+        });
+        expect(out.advisory.map((f) => f.id)).toEqual(['REV-HIGH-001']);
+        expect(out.blocking.map((f) => f.id)).toEqual(['REV-HIGH-002']);
+        expect(out.verdict).toBe('CHANGES_REQUESTED');
+    });
+
+    it('giữ trạng thái fail-closed khi chiều reviewer thất bại hoặc verdict null', () => {
+        const deduped = deduplicateFindings([{ dimension: 'security', ok: false, error: 'timeout', findings: [] }]);
+        expect(deduped.incomplete).toBe(true);
+        expect(deduped.failedDimensions).toHaveLength(1);
+        const out = evaluateSkepticVerdicts([], {}, deduped.failedDimensions);
+        expect(out.verdict).toBe('CHANGES_REQUESTED');
+    });
+});
```

### 3. `[NEW]` `test/skills/check-scope-alignment.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Tạo bộ test kiểm chứng việc đối chiếu danh sách file git thay đổi với Section 4 của `plan.md`.
- **Target Symbols / AST Seams**: `checkScopeAlignment`.
- **Invariants**: Đường dẫn Windows và POSIX phải chuẩn hóa đồng nhất trước khi so khớp phạm vi.

> **Action**: Viết unit test kiểm tra khớp hoàn toàn, phát hiện file thừa và phát hiện file thiếu.

**Test checklist**
- [ ] Tái sử dụng chuẩn Vitest và alias `@assets/skills`.
- [ ] Không tạo fixture đĩa thừa; truyền chuỗi markdown trực tiếp.
- [ ] Kiểm thử đủ khớp 100%, scope drift và chuẩn hóa path Windows.
- [ ] Dùng toolchain Vitest sẵn có.
- **Decision**: Tách file test độc lập cho bước Post-Apply Scope Alignment.
- **Rejected alternative**: Chạy lệnh `git` thật trong test vì phụ thuộc trạng thái repo cục bộ.

```diff
--- /dev/null
+++ b/test/skills/check-scope-alignment.test.ts
@@ -0,0 +1,28 @@
+import { checkScopeAlignment } from '@assets/skills/only-one-apply/scripts/check-scope-alignment.js';
+import { describe, expect, it } from 'vitest';
+
+const SAMPLE_PLAN = `
+## Section 4. File Changes
+### 1. \`[NEW]\` \`src/a.ts\`
+### 2. \`[MODIFY]\` \`src/sub/b.ts\`
+`;
+
+describe('only-one-apply Scope Alignment Checker', () => {
+    it('xác nhận aligned khi tập file thực tế khớp plan.md kể cả path Windows', () => {
+        const res = checkScopeAlignment(SAMPLE_PLAN, ['src\\a.ts', './src/sub/b.ts']);
+        expect(res.aligned).toBe(true);
+        expect(res.unexpectedFiles).toEqual([]);
+        expect(res.missingFiles).toEqual([]);
+    });
+
+    it('phát hiện scope drift và file chưa triển khai', () => {
+        const res = checkScopeAlignment(SAMPLE_PLAN, ['src/a.ts', 'src/unplanned.ts']);
+        expect(res.aligned).toBe(false);
+        expect(res.unexpectedFiles).toEqual(['src/unplanned.ts']);
+        expect(res.missingFiles).toEqual(['src/sub/b.ts']);
+    });
+});
```

### 4. `[NEW]` `test/skills/lint-skill-contracts.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Tạo bộ test cho luật kiểm định Canonical Contract mới bổ sung vào `lint-skill.ts`.
- **Target Symbols / AST Seams**: `lintSkill`, `validateAllSkills`.
- **Invariants**: Mọi SDLC skill không được chứa `assets/skills/`, `only-one/rules.md` hoặc mâu thuẫn `Fast Test Command`.

> **Action**: Viết unit và integration test cho kiểm định hợp đồng trên cả mẫu lỗi và toàn bộ thư mục skills.

**Test checklist**
- [ ] Tái sử dụng chuẩn Vitest và alias `@assets/skills`.
- [ ] Kiểm chứng cả trường hợp vi phạm tổng hợp lẫn dữ liệu thật trong `assets/agents/skills`.
- [ ] Không sửa đổi file trên đĩa trong quá trình test.
- [ ] Dùng toolchain Vitest sẵn có.
- **Decision**: Tạo file test riêng cho `lint-skill.ts` vì `only-one-evolve-linter.test.ts` chỉ test `scaffold-linter-rule.ts`.
- **Rejected alternative**: Trộn chung vào `only-one-evolve-linter.test.ts` vì khác hẳn module mục tiêu.

```diff
--- /dev/null
+++ b/test/skills/lint-skill-contracts.test.ts
@@ -0,0 +1,33 @@
+import path from 'node:path';
+
+import { lintSkill, validateAllSkills } from '@assets/skills/only-one-evolve/scripts/lint-skill.js';
+import { describe, expect, it } from 'vitest';
+
+describe('only-one-evolve Canonical Skill Contract Linter', () => {
+    it('phát hiện đường dẫn stale assets/skills/ và bộ nhớ cũ only-one/rules.md', () => {
+        const badSkill = `---
+name: only-one-demo
+description: Demo skill
+---
+# Demo
+## Overview
+Read only-one/rules.md and run npx tsx assets/skills/only-one-demo/scripts/run.ts
+## Guardrails
+- Keep safe.
+`;
+        const res = lintSkill(badSkill);
+        expect(res.valid).toBe(false);
+        expect(res.violations.some((v) => v.type === 'contract' && v.message.includes('assets/skills/'))).toBe(true);
+        expect(res.violations.some((v) => v.type === 'contract' && v.message.includes('only-one/rules.md'))).toBe(true);
+    });
+
+    it('quét toàn bộ SDLC skills trong assets/agents/skills đạt 100% hợp lệ', () => {
+        const skillsRoot = path.resolve(process.cwd(), 'assets/agents/skills');
+        const report = validateAllSkills(skillsRoot);
+        expect(report.totalChecked).toBeGreaterThanOrEqual(12);
+        expect(report.failedSkills).toEqual([]);
+        expect(report.allValid).toBe(true);
+    });
+});
```

### 5. `[NEW]` `test/core/skill-command-shims.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Tạo bộ test cho cơ chế tự sinh thin command/workflow shims đa IDE từ danh mục SDLC skills.
- **Target Symbols / AST Seams**: `syncSkillCommandShims`.
- **Invariants**: Chỉ sinh shim cho `only-one-*` SDLC skills, chuẩn hóa tên không dính prefix `opsx-`.

> **Action**: Viết unit test kiểm tra sinh shim trên thư mục tạm cho Antigravity, Claude và Cursor.

**Test checklist**
- [ ] Tái sử dụng `os.tmpdir()` + `fs.mkdtemp` và dọn sạch trong `afterEach`.
- [ ] Không chạm vào thư mục home thật của người dùng.
- [ ] Kiểm thử cả SDLC skills lẫn skill vệ tinh bị bỏ qua.
- [ ] Dùng toolchain Vitest sẵn có.
- **Decision**: Kiểm thử trực tiếp `syncSkillCommandShims` bằng filesystem tạm.
- **Rejected alternative**: Mock `fs/promises` vì dễ tạo tautological test không chứng minh được đường dẫn sinh thật.

```diff
--- /dev/null
+++ b/test/core/skill-command-shims.test.ts
@@ -0,0 +1,41 @@
+import fs from 'node:fs/promises';
+import os from 'node:os';
+import path from 'node:path';
+
+import { syncSkillCommandShims } from '@/core/skill/command-shims.js';
+import { afterEach, beforeEach, describe, expect, it } from 'vitest';
+
+describe('Skills-First Multi-IDE Thin Command Shims', () => {
+    let tempDir: string;
+
+    beforeEach(async () => {
+        tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'only-one-shims-'));
+    });
+
+    afterEach(async () => {
+        await fs.rm(tempDir, { recursive: true, force: true });
+    });
+
+    it('tự sinh thin shims chuẩn cho antigravity, claude và cursor với only-one-* SDLC skills', async () => {
+        const written = await syncSkillCommandShims({
+            projectDir: tempDir,
+            toolIds: ['antigravity', 'claude', 'cursor'],
+            skillNames: ['only-one-do', 'only-one-plan'],
+            isGlobal: false,
+        });
+        expect(written.length).toBe(6);
+        const agyPath = path.join(tempDir, '.agents', 'workflows', 'only-one-do.md');
+        const content = await fs.readFile(agyPath, 'utf-8');
+        expect(content).toContain('only-one-do');
+    });
+
+    it('bỏ qua không sinh shim cho skill vệ tinh không phải SDLC', async () => {
+        const written = await syncSkillCommandShims({
+            projectDir: tempDir,
+            toolIds: ['antigravity', 'claude'],
+            skillNames: ['c4-diagrams', 'sparring-partner'],
+            isGlobal: false,
+        });
+        expect(written).toEqual([]);
+    });
+});
```

### 6. `[NEW]` `assets/agents/skills/only-one-do/scripts/classify-size.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/skills/classify-size.test.ts`.
- **Context**: Triển khai bộ phân loại quy mô tác vụ xác định 4 tier phục vụ Unified Entry Skill `only-one-do`.
- **Target Symbols / AST Seams**: `SizeSignals`, `SizeClassification`, `classifyTaskSize`.
- **Invariants**: Mọi tác vụ chạm bảo mật hoặc public API luôn có tier tối thiểu là `standard` và 2 Human Gates.

> **Action**: Viết script `classify-size.ts` hỗ trợ gọi thư viện lẫn CLI trả JSON.

**Ponytail checklist**
- [ ] Bắt buộc theo đúng tiêu chí nghiệm thu AC-3.
- [ ] Đã rà soát code hiện có, chưa có bộ phân loại size nào tương đương.
- [ ] Không tạo logic trùng lặp hoặc điểm mở rộng suy đoán.
- [ ] Diff tối thiểu, đảm bảo an toàn và tính đúng đắn.
- **Decision**: Viết hàm thuần TypeScript không phụ thuộc thư viện ngoài.
- **Rejected alternative**: Chấm điểm bằng LLM hoàn toàn vì thiếu tính nhất quán ở tie-breaker bảo mật.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-do/scripts/classify-size.ts
@@ -0,0 +1,80 @@
+import { resolve } from 'node:path';
+
+export type SizeTier = 'trivial' | 'small' | 'standard' | 'large';
+export type AmbiguityLevel = 'none' | 'low' | 'medium' | 'high';
+export type TaskIntent = 'feature' | 'bugfix' | 'refactor';
+
+export interface SizeSignals {
+    intent?: TaskIntent;
+    filesTouched: number;
+    hasContractOrDepChange: boolean;
+    designAmbiguity: AmbiguityLevel;
+    rootCauseKnown?: boolean;
+    touchesSecurity?: boolean;
+    touchesPublicApi?: boolean;
+}
+
+export interface SizeClassification {
+    intent: TaskIntent;
+    tier: SizeTier;
+    lane: 'fast' | 'debug' | 'full';
+    entrySkill: 'only-one-flash' | 'only-one-debug' | 'only-one-idea' | 'only-one-plan';
+    humanGates: 1 | 2;
+    phases: string[];
+    reason: string;
+}
+
+const TIER_ORDER: SizeTier[] = ['trivial', 'small', 'standard', 'large'];
+
+function maxTier(a: SizeTier, b: SizeTier): SizeTier {
+    return TIER_ORDER.indexOf(a) >= TIER_ORDER.indexOf(b) ? a : b;
+}
+
+export function classifyTaskSize(signals: SizeSignals): SizeClassification {
+    if (!Number.isFinite(signals.filesTouched) || signals.filesTouched < 0) {
+        throw new Error(`Invalid filesTouched: ${signals.filesTouched}. Must be >= 0.`);
+    }
+
+    const intent: TaskIntent = signals.intent ?? 'feature';
+    let tier: SizeTier = 'trivial';
+    if (signals.filesTouched > 5) tier = maxTier(tier, 'large');
+    else if (signals.filesTouched >= 2) tier = maxTier(tier, 'standard');
+    else if (signals.filesTouched === 1 && signals.designAmbiguity === 'low') tier = maxTier(tier, 'small');
+
+    if (signals.hasContractOrDepChange) tier = maxTier(tier, 'standard');
+    if (signals.designAmbiguity === 'high') tier = maxTier(tier, 'large');
+    else if (signals.designAmbiguity === 'medium') tier = maxTier(tier, 'standard');
+
+    const securityTieBreaker = Boolean(signals.touchesSecurity || signals.touchesPublicApi);
+    if (securityTieBreaker) {
+        tier = maxTier(tier, 'standard');
+    }
+
+    if (intent === 'bugfix') {
+        const unknownCause = signals.rootCauseKnown !== true;
+        if (!unknownCause && (tier === 'trivial' || tier === 'small')) {
+            return {
+                intent,
+                tier,
+                lane: 'fast',
+                entrySkill: 'only-one-flash',
+                humanGates: 1,
+                phases: ['flash', 'verify'],
+                reason: 'Known root-cause bug in small bounded scope without security risk.',
+            };
+        }
+        const debugTier = unknownCause ? maxTier(tier, 'standard') : tier;
+        return {
+            intent,
+            tier: debugTier,
+            lane: 'debug',
+            entrySkill: 'only-one-debug',
+            humanGates: 2,
+            phases: ['debug', 'apply', 'review', 'pr'],
+            reason: unknownCause
+                ? 'Bugfix with unproven root cause requires isolated Red Test Loop & RCA via only-one-debug.'
+                : 'Multi-file or security-sensitive bugfix requires structured debug blueprint before apply.',
+        };
+    }
+
+    if (tier === 'trivial' || tier === 'small') {
+        return {
+            intent,
+            tier,
+            lane: 'fast',
+            entrySkill: 'only-one-flash',
+            humanGates: 1,
+            phases: ['flash', 'verify'],
+            reason: 'Small bounded scope without security or public contract risk.',
+        };
+    }
+
+    const needsIdea = tier === 'large' || signals.designAmbiguity === 'medium' || signals.designAmbiguity === 'high';
+    return {
+        intent,
+        tier,
+        lane: 'full',
+        entrySkill: needsIdea ? 'only-one-idea' : 'only-one-plan',
+        humanGates: 2,
+        phases: needsIdea ? ['idea', 'plan', 'apply', 'review', 'pr'] : ['plan', 'apply', 'review', 'pr'],
+        reason: securityTieBreaker
+            ? 'Escalated to full SDLC lane due to security or public API tie-breaker.'
+            : 'Multi-file or ambiguous scope requires full 2-gate SDLC pipeline.',
+    };
+}
+
+if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
+    const args = process.argv.slice(2);
+    const filesIdx = args.indexOf('--files');
+    const filesTouched = filesIdx !== -1 ? Number(args[filesIdx + 1]) : 1;
+    const ambiguityIdx = args.indexOf('--ambiguity');
+    const designAmbiguity = (ambiguityIdx !== -1 ? args[ambiguityIdx + 1] : 'none') as AmbiguityLevel;
+    const intentIdx = args.indexOf('--intent');
+    const intent = (intentIdx !== -1 ? args[intentIdx + 1] : 'feature') as TaskIntent;
+    const result = classifyTaskSize({
+        intent,
+        filesTouched,
+        hasContractOrDepChange: args.includes('--contract'),
+        designAmbiguity,
+        rootCauseKnown: args.includes('--known-cause') ? true : args.includes('--unknown-cause') ? false : undefined,
+        touchesSecurity: args.includes('--security'),
+        touchesPublicApi: args.includes('--public-api'),
+    });
+    console.log(JSON.stringify(result, null, 2));
+}
```

### 7. `[NEW]` `assets/agents/skills/only-one-review/scripts/dedup-findings.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/skills/dedup-findings.test.ts`.
- **Context**: Triển khai động cơ gộp lỗi review đa chiều và đánh giá Skeptic Verifier fail-closed.
- **Target Symbols / AST Seams**: `detectSecurityTrigger`, `deduplicateFindings`, `evaluateSkepticVerdicts`.
- **Invariants**: Không bao giờ hạ lỗi mức cao nếu thiếu chứng minh `confidence >= 0.8` hoặc chiều review lỗi.

> **Action**: Viết script `dedup-findings.ts` hỗ trợ dedup theo evidence key, fail-closed và `--self-test`.

**Ponytail checklist**
- [ ] Bắt buộc theo đúng tiêu chí nghiệm thu AC-4.
- [ ] Đã rà soát `only-one-review/scripts/`, chưa có bộ dedup hoặc security trigger.
- [ ] Không tạo logic trùng lặp hoặc phụ thuộc ngoài.
- [ ] Diff tối thiểu, giữ nguyên cấu trúc chuẩn hóa cho `review.md`.
- **Decision**: Thiết kế 3 hàm thuần dễ kiểm thử và gọi trực tiếp từ CLI.
- **Rejected alternative**: Giao việc gộp trùng cho LLM vì dễ sót hoặc biến đổi nội dung evidence.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-review/scripts/dedup-findings.ts
@@ -0,0 +1,123 @@
+import { existsSync, readFileSync } from 'node:fs';
+import { resolve } from 'node:path';
+
+export type ReviewSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
+
+export interface RawFinding {
+    title: string;
+    severity: ReviewSeverity;
+    file: string;
+    line?: number | null;
+    evidence: string;
+    proof?: string;
+    fix?: string;
+}
+
+export interface DimensionReviewResult {
+    dimension: string;
+    ok: boolean;
+    error?: string;
+    findings: RawFinding[];
+}
+
+export interface DeduplicatedFinding extends RawFinding {
+    id: string;
+    dimensions: string[];
+}
+
+export interface SkepticVerdict {
+    isReal: boolean;
+    confidence: number;
+    reasoning: string;
+}
+
+const SEVERITY_RANK: Record<ReviewSeverity, number> = { LOW: 0, MEDIUM: 1, HIGH: 2, CRITICAL: 3 };
+const SECURITY_TRIGGER =
+    /\b(auth|login|password|passwd|token|secret|credential|api[_-]?key|session|jwt|oauth|cookie|sql|query|exec|eval|crypto|cipher|hash|hmac|sign|fs\.|readFile|writeFile|fetch|axios|subprocess)\b/i;
+
+const normalize = (value: string): string => value.replace(/\s+/g, ' ').trim().toLowerCase();
+
+export function detectSecurityTrigger(diff: string, changedFiles: string[] = []): boolean {
+    return SECURITY_TRIGGER.test(`${diff}\n${changedFiles.join('\n')}`);
+}
+
+export function deduplicateFindings(reviews: DimensionReviewResult[]) {
+    const failedDimensions = reviews
+        .filter((r) => !r.ok)
+        .map((r) => ({ dimension: r.dimension, error: r.error || 'review dimension failed' }));
+
+    const byKey = new Map<string, Omit<DeduplicatedFinding, 'id'>>();
+    for (const review of reviews.filter((r) => r.ok)) {
+        for (const finding of review.findings) {
+            const evKey = normalize(finding.evidence || '');
+            const key = evKey
+                ? `${finding.file}::${evKey}`
+                : `${finding.file}::${normalize(finding.title)}::${finding.line ?? 'na'}`;
+            const prev = byKey.get(key);
+            if (!prev) {
+                byKey.set(key, { ...finding, dimensions: [review.dimension] });
+            } else {
+                const dimensions = prev.dimensions.includes(review.dimension)
+                    ? prev.dimensions
+                    : [...prev.dimensions, review.dimension];
+                const severity =
+                    SEVERITY_RANK[finding.severity] > SEVERITY_RANK[prev.severity] ? finding.severity : prev.severity;
+                byKey.set(key, { ...prev, severity, proof: prev.proof || finding.proof, dimensions });
+            }
+        }
+    }
+
+    const unique: DeduplicatedFinding[] = [...byKey.values()].map((item, idx) => ({
+        ...item,
+        id: `REV-${item.severity}-${String(idx + 1).padStart(3, '0')}`,
+    }));
+
+    return {
+        unique,
+        failedDimensions,
+        incomplete: failedDimensions.length > 0,
+    };
+}
+
+export function evaluateSkepticVerdicts(
+    candidates: DeduplicatedFinding[],
+    verdicts: Record<string, SkepticVerdict | null | undefined>,
+    failedDimensions: Array<{ dimension: string; error: string }> = [],
+) {
+    const blocking: DeduplicatedFinding[] = [];
+    const advisory: DeduplicatedFinding[] = [];
+
+    for (const finding of candidates) {
+        const isHighImpact = finding.severity === 'CRITICAL' || finding.severity === 'HIGH';
+        if (!isHighImpact) {
+            advisory.push(finding);
+            continue;
+        }
+        const verdict = verdicts[finding.id];
+        if (verdict && verdict.isReal === false && verdict.confidence >= 0.8) {
+            advisory.push(finding);
+        } else {
+            blocking.push(finding);
+        }
+    }
+
+    const incomplete = failedDimensions.length > 0;
+    return {
+        verdict: blocking.length > 0 || incomplete ? 'CHANGES_REQUESTED' : 'APPROVE',
+        incomplete,
+        failedDimensions,
+        blocking,
+        advisory,
+    };
+}
+
+if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
+    if (process.argv.includes('--self-test')) {
+        const deduped = deduplicateFindings([
+            { dimension: 'quality', ok: true, findings: [{ title: 'A', severity: 'HIGH', file: 'a.ts', evidence: 'x()' }] },
+            { dimension: 'security', ok: true, findings: [{ title: 'B', severity: 'CRITICAL', file: 'a.ts', evidence: 'x()', proof: 'p' }] },
+        ]);
+        const evaluated = evaluateSkepticVerdicts(deduped.unique, {}, deduped.failedDimensions);
+        console.log(JSON.stringify({ deduped, evaluated }, null, 2));
+    } else if (process.argv[2] && existsSync(process.argv[2])) {
+        const payload = JSON.parse(readFileSync(process.argv[2], 'utf8'));
+        const deduped = deduplicateFindings(payload.reviews || []);
+        const evaluated = evaluateSkepticVerdicts(deduped.unique, payload.verdicts || {}, deduped.failedDimensions);
+        console.log(JSON.stringify(evaluated, null, 2));
+    }
+}
```

### 8. `[NEW]` `assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/skills/check-scope-alignment.test.ts`.
- **Context**: Triển khai tiện ích đối chiếu file thực tế bị sửa với danh sách file duyệt trong `plan.md`.
- **Target Symbols / AST Seams**: `ScopeAlignmentResult`, `checkScopeAlignment`.
- **Invariants**: Mọi đường dẫn đều chuẩn hóa POSIX, bỏ qua chính thư mục `only-one/tasks/` khi đọc git diff.

> **Action**: Viết script `check-scope-alignment.ts` phát hiện chính xác `unexpectedFiles` và `missingFiles`.

**Ponytail checklist**
- [ ] Bắt buộc theo đúng tiêu chí nghiệm thu AC-5.
- [ ] Tái sử dụng cùng quy ước regex task block của `plan-status.ts`.
- [ ] Không tạo lớp trừu tượng thừa.
- [ ] Diff tối thiểu, chạy được cả dạng thư viện lẫn CLI.
- **Decision**: So khớp trực tiếp tập file khai báo ở Section 4 với danh sách file thay đổi.
- **Rejected alternative**: Parse AST của toàn bộ diff vì phức tạp và không cần thiết cho scope alignment.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts
@@ -0,0 +1,52 @@
+import { execFileSync } from 'node:child_process';
+import { existsSync, readFileSync } from 'node:fs';
+import { resolve } from 'node:path';
+
+export interface ScopeAlignmentResult {
+    aligned: boolean;
+    plannedFiles: string[];
+    unexpectedFiles: string[];
+    missingFiles: string[];
+}
+
+const normalizePath = (p: string): string => p.replace(/\\/g, '/').replace(/^\.\//, '').trim();
+
+export function checkScopeAlignment(planContent: string, actualChangedFiles: string[]): ScopeAlignmentResult {
+    const taskBlockRegex = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;
+    const plannedSet = new Set<string>();
+    for (const match of planContent.matchAll(taskBlockRegex)) {
+        plannedSet.add(normalizePath(match[2]));
+    }
+
+    const actualSet = new Set(
+        actualChangedFiles
+            .map(normalizePath)
+            .filter((p) => Boolean(p) && !p.startsWith('only-one/tasks/')),
+    );
+
+    const plannedFiles = [...plannedSet];
+    const unexpectedFiles = [...actualSet].filter((file) => !plannedSet.has(file));
+    const missingFiles = plannedFiles.filter((file) => !actualSet.has(file));
+
+    return {
+        aligned: unexpectedFiles.length === 0 && missingFiles.length === 0,
+        plannedFiles,
+        unexpectedFiles,
+        missingFiles,
+    };
+}
+
+if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
+    const planPath = process.argv[2];
+    if (!planPath || !existsSync(planPath)) {
+        console.error('Usage: npx tsx check-scope-alignment.ts <path-to-plan.md>');
+        process.exit(1);
+    }
+    const rawDiff = execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' });
+    const changed = rawDiff
+        .split(/\r?\n/)
+        .map((line) => line.slice(3).trim())
+        .filter(Boolean);
+    const result = checkScopeAlignment(readFileSync(planPath, 'utf8'), changed);
+    console.log(JSON.stringify(result, null, 2));
+    if (!result.aligned) process.exit(1);
+}
```

### 9. `[MODIFY]` `assets/agents/skills/only-one-evolve/scripts/lint-skill.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/skills/lint-skill-contracts.test.ts`.
- **Context**: Mở rộng `lint-skill.ts` sẵn có để kiểm định Canonical Contract và hỗ trợ quét hàng loạt `--all`.
- **Target Symbols / AST Seams**: `LintViolation`, `lintSkill`, `validateAllSkills`.
- **Invariants**: Giữ nguyên tương thích ngược với kiểm định cũ; thêm loại lỗi `contract` cho path cũ và rules cũ.

> **Action**: Bổ sung luật kiểm định `contract` và hàm `validateAllSkills()` với cờ CLI `--all`.

**Ponytail checklist**
- [ ] Bắt buộc theo đúng tiêu chí nghiệm thu AC-1.
- [ ] Tái sử dụng trực tiếp `lint-skill.ts` thay vì tạo script linter thứ hai.
- [ ] Không làm hỏng API hiện có của `lintSkill()`.
- [ ] Diff tối thiểu, rõ ràng.
- **Decision**: Mở rộng `lint-skill.ts` tại chỗ.
- **Rejected alternative**: Tạo file `validate-all-skills.ts` tách rời gây phân mảnh công cụ kiểm định.

```diff
@@ -1,11 +1,11 @@
-import { existsSync, readFileSync } from 'node:fs';
-import { resolve } from 'node:path';
+import { existsSync, readdirSync, readFileSync } from 'node:fs';
+import { join, resolve } from 'node:path';
 import yaml from 'js-yaml';
 
 export interface LintViolation {
-    type: 'frontmatter' | 'section' | 'ste100_length' | 'bloat';
+    type: 'frontmatter' | 'section' | 'ste100_length' | 'bloat' | 'contract';
     message: string;
     line?: number;
 }
@@ -52,6 +52,18 @@
         }
     });
 
+    if (/\bassets\/skills\//.test(content)) {
+        violations.push({
+            type: 'contract',
+            message: 'Stale script path detected: use assets/agents/skills/ instead of assets/skills/',
+        });
+    }
+    if (/\bonly-one\/rules\.md\b/.test(content)) {
+        violations.push({
+            type: 'contract',
+            message: 'Legacy memory reference detected: use only-one/INDEX.md instead of only-one/rules.md',
+        });
+    }
+
     if (wordCount > 2500) {
         violations.push({
             type: 'bloat',
@@ -66,13 +78,34 @@
     };
 }
 
+export function validateAllSkills(skillsDir: string) {
+    const entries = readdirSync(skillsDir, { withFileTypes: true }).filter(
+        (entry) => entry.isDirectory() && entry.name.startsWith('only-one-'),
+    );
+    const failedSkills: Array<{ skill: string; violations: LintViolation[] }> = [];
+    for (const entry of entries) {
+        const skillFile = join(skillsDir, entry.name, 'SKILL.md');
+        if (!existsSync(skillFile)) continue;
+        const res = lintSkill(readFileSync(skillFile, 'utf8'));
+        if (!res.valid) {
+            failedSkills.push({ skill: entry.name, violations: res.violations });
+        }
+    }
+    return { allValid: failedSkills.length === 0, totalChecked: entries.length, failedSkills };
+}
+
 if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
+    if (process.argv[2] === '--all') {
+        const root = process.argv[3] || resolve(process.cwd(), 'assets/agents/skills');
+        const report = validateAllSkills(root);
+        console.log(JSON.stringify(report, null, 2));
+        if (!report.allValid) process.exit(1);
+        process.exit(0);
+    }
     const targetFile = process.argv[2];
     if (!targetFile || !existsSync(targetFile)) {
-        console.error('Usage: npx tsx lint-skill.ts <path-to-SKILL.md>');
+        console.error('Usage: npx tsx lint-skill.ts <path-to-SKILL.md> | --all [skills-dir]');
         process.exit(1);
     }
     const result = lintSkill(readFileSync(targetFile, 'utf8'));
```

### 10. `[MODIFY]` `assets/agents/skills/only-one-review/scripts/validate-review.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/skills/dedup-findings.test.ts`.
- **Context**: `validate-review.ts` hiện chỉ nhận `FINDING-NNN`, chưa tương thích mã `REV-*` / `OCR-*` và trạng thái `incomplete`.
- **Target Symbols / AST Seams**: `validateReviewDoc`.
- **Invariants**: Chấp nhận đủ các mã finding hợp lệ và báo lỗi nếu frontmatter đánh dấu `incomplete: true` nhưng ghi `verdict: APPROVE`.

> **Action**: Cập nhật regex mã finding và thêm kiểm tra nhất quán fail-closed trong `validateReviewDoc`.

**Ponytail checklist**
- [ ] Bắt buộc để khớp định dạng đầu ra của `dedup-findings.ts` và `only-one-review/SKILL.md`.
- [ ] Tái sử dụng trực tiếp script `validate-review.ts` hiện có.
- [ ] Không phá vỡ định dạng `FINDING-NNN` cũ.
- [ ] Diff tối thiểu, an toàn.
- **Decision**: Mở rộng regex và thêm 1 kiểm tra fail-closed.
- **Rejected alternative**: Viết validator mới làm trùng lặp trách nhiệm.

```diff
@@ -10,7 +10,7 @@
 
 export function validateReviewDoc(content: string): ReviewValidationResult {
     const errors: string[] = [];
-    const findingMatches = [...content.matchAll(/### (FINDING-\d+):\s*([^\r\n]+)/g)];
+    const findingMatches = [...content.matchAll(/### ((?:FINDING|REV-[A-Z]+|OCR-[A-Z]+)-\d+)\s*[:—-]\s*([^\r\n]+)/g)];
     const statusCounts: Record<string, number> = {};
 
     findingMatches.forEach((m) => {
@@ -27,6 +27,10 @@
         }
     });
 
+    if (/^incomplete:\s*true/m.test(content) && /^verdict:\s*APPROVE/m.test(content)) {
+        errors.push('Fail-closed violation: incomplete review cannot carry verdict APPROVE');
+    }
+
     if (findingMatches.length === 0 && !content.includes('Zero actionable findings')) {
         errors.push('Review document contains no structured findings');
     }
```

### 11. `[NEW]` `src/core/skill/command-shims.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/core/skill-command-shims.test.ts`.
- **Context**: Tạo lớp cầu nối Skills-First SSOT sinh thin command/workflow shims đa IDE bằng `CommandAdapterRegistry`.
- **Target Symbols / AST Seams**: `SyncSkillShimsOptions`, `syncSkillCommandShims`.
- **Invariants**: Tuân thủ `CORE-008` (chỉ import trong `src/core/` và `@assets/`), không sinh shim cho skill ngoài `only-one-*`.

> **Action**: Viết `syncSkillCommandShims` tái sử dụng `CommandAdapterRegistry` và `generateCommand` sẵn có.

**Ponytail checklist**
- [ ] Bắt buộc theo đúng tiêu chí nghiệm thu AC-2.
- [ ] Tái sử dụng 100% 26 adapters trong `src/core/command-generation/registry.ts`.
- [ ] Không viết lại formatter riêng cho từng IDE.
- [ ] Diff tối thiểu, an toàn đường dẫn tuyệt đối/tương đối.
- **Decision**: Gom logic shim vào 1 module gọn trong `src/core/skill/`.
- **Rejected alternative**: Chèn thẳng vào `installSkills()` làm hàm cài đặt quá dài và khó test độc lập.

```diff
--- /dev/null
+++ b/src/core/skill/command-shims.ts
@@ -0,0 +1,52 @@
+import { mkdir, writeFile } from 'node:fs/promises';
+import { dirname } from 'node:path';
+
+import { SKILLS } from '@assets/agents/skills/index.js';
+
+import { generateCommand, resolveCommandWritePath } from '@/core/command-generation/generator.js';
+import { CommandAdapterRegistry } from '@/core/command-generation/registry.js';
+import type { CommandContent } from '@/core/command-generation/types.js';
+
+export interface SyncSkillShimsOptions {
+    projectDir: string;
+    toolIds: string[];
+    skillNames: string[];
+    isGlobal?: boolean;
+}
+
+const SDLC_SKILL_PREFIX = 'only-one-';
+
+function buildThinShimContent(skillName: string, description: string): CommandContent {
+    return {
+        id: skillName,
+        name: skillName,
+        category: 'SDLC Workflow',
+        description,
+        tags: ['only-one', 'sdlc', 'skill-shim'],
+        body: `Load and execute canonical skill \`${skillName}\` (\`SKILL.md\`) with the user's input.\n\nDo not override skill guardrails or skip required confirmation gates.\n`,
+    };
+}
+
+export async function syncSkillCommandShims(options: SyncSkillShimsOptions): Promise<string[]> {
+    const { projectDir, toolIds, skillNames, isGlobal = false } = options;
+    if (isGlobal) return [];
+
+    const sdlcSkills = skillNames.filter((name) => name.startsWith(SDLC_SKILL_PREFIX));
+    if (sdlcSkills.length === 0) return [];
+
+    const writtenPaths: string[] = [];
+    for (const toolId of toolIds) {
+        const adapter = CommandAdapterRegistry.get(toolId);
+        if (!adapter) continue;
+        for (const skillName of sdlcSkills) {
+            const manifest = SKILLS.find((s) => s.name === skillName);
+            const content = buildThinShimContent(skillName, manifest?.description || `Run ${skillName} workflow`);
+            const generated = generateCommand(content, adapter);
+            const cleanRelPath = generated.path.replace(/opsx[\\/]/g, '').replace(`opsx-${skillName}`, skillName);
+            const absPath = resolveCommandWritePath(projectDir, cleanRelPath);
+            await mkdir(dirname(absPath), { recursive: true });
+            await writeFile(absPath, generated.content, 'utf-8');
+            writtenPaths.push(absPath);
+        }
+    }
+    return writtenPaths;
+}
```

### 12. `[MODIFY]` `src/core/skill/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `src/core/skill/command-shims.ts`.
- **Context**: `installSkills()` hiện chỉ copy `SKILL.md` mà chưa gọi sinh thin command shims cho các SDLC skills.
- **Target Symbols / AST Seams**: `installSkills`.
- **Invariants**: Chỉ gọi `syncSkillCommandShims` cho các skill cài đặt thành công, không làm lỗi tiến trình cài đặt chính.

> **Action**: Nối `syncSkillCommandShims()` vào cuối `installSkills()` khi có skill cài thành công.

**Ponytail checklist**
- [ ] Bắt buộc để hoàn thiện cơ chế Skills-First SSOT khi chạy `only-one init` / `only-one skill`.
- [ ] Tái sử dụng `syncSkillCommandShims`.
- [ ] Không thay đổi chữ ký hàm `installSkills`.
- [ ] Diff tối thiểu 6 dòng.
- **Decision**: Gọi sau khi lọc `successfulSkills` trong `installSkills()`.
- **Rejected alternative**: Gọi riêng ở từng command CLI gây lặp code ở `init`, `combo`, `skill`.

```diff
@@ -15,6 +15,7 @@
 import { fetchSkillContentFromGitHub } from './remote/github-fetcher.js';
 import { saveSkillToLockfile } from './remote/lockfile.js';
 import { installSkillViaSkillsCli } from './remote/skills-sh-installer.js';
+import { syncSkillCommandShims } from './command-shims.js';
 import { syncGlobalSkillsManifest } from './manifest-bridge.js';
 
 const skillsDir = join(resolvePackageRoot(import.meta.url), 'assets/agents/skills');
@@ -191,6 +192,13 @@
             };
         });
         await recordInstalledAssetsBatch(projectDir, entries, isGlobal);
+        await syncSkillCommandShims({
+            projectDir,
+            toolIds: selectedTools.map((t) => t.value),
+            skillNames: uniqueSkillNames,
+            isGlobal,
+        });
     }
 
     if (isGlobal) {
```

### 13. `[NEW]` `assets/agents/skills/only-one-do/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/skills/only-one-do/scripts/classify-size.ts`.
- **Context**: Tạo Unified Entry Skill định tuyến người dùng qua Size Classifier 4 tier mà không phá vỡ các lệnh lẻ.
- **Target Symbols / AST Seams**: `only-one-do`.
- **Invariants**: Tuân thủ ASD-STE100, giữ đúng 2 Human Gates cho làn đầy đủ và 1 gate cho làn nhanh.

> **Action**: Soạn `only-one-do/SKILL.md` với bảng phân loại 4 tier, tie-breaker bảo mật và lệnh chạy `classify-size.ts`.

**Ponytail checklist**
- [ ] Bắt buộc theo AC-3.
- [ ] Ủy thác hoàn toàn cho các skill `only-one-*` sẵn có, không viết lại logic thực thi.
- [ ] Gọn dưới 100 dòng, đạt chuẩn `lint-skill.ts`.
- **Decision**: Thiết kế làm thin router skill.
- **Rejected alternative**: Gộp toàn bộ `flash`/`plan`/`apply` vào một file khổng lồ gây nổ context.

```diff
--- /dev/null
+++ b/assets/agents/skills/only-one-do/SKILL.md
@@ -0,0 +1,52 @@
+---
+name: only-one-do
+description: Unified SDLC entry router using deterministic Size Classifier (trivial, small, standard, large) to select Fast Lane or Full 2-Gate SDLC Lane.
+---
+
+# Only-One Do (Unified SDLC Entry Router)
+
+## Overview
+
+Định tuyến yêu cầu phát triển hoặc sửa lỗi vào làn nhanh (`/only-one-flash`), làn chẩn đoán lỗi (`/only-one-debug`), hoặc làn đầy đủ (`/only-one-idea` → `/only-one-plan` → `/only-one-apply` → `/only-one-review` → `/only-one-pr-git`) dựa trên loại tác vụ và mức độ rủi ro.
+
+## Input
+
+```text
+/only-one-do <mô tả tính năng, lỗi, stack trace hoặc refactor>
+```
+
+## Available Scripts
+
+- **`scripts/classify-size.ts`**: Phân loại 2 trục (`intent` + 4 tier quy mô + tie-breaker bảo mật).
+  ```bash
+  npx tsx assets/agents/skills/only-one-do/scripts/classify-size.ts --intent feature|bugfix|refactor --files <N> [--known-cause|--unknown-cause] [--contract] [--ambiguity none|low|medium|high] [--security] [--public-api]
+  ```
+
+## Role
+
+### Assigned Persona & Authority
+- **Assigned Persona**: **SDLC Triage Router**.
+- **Core Mindset**: Chọn đúng quy trình tối thiểu an toàn cho cả feature lẫn bugfix theo bán kính tác động.
+
+## Step-by-Step Protocol
+
+### Step 0 — Classify Intent & Size
+1. Xác định `intent` (`feature`, `bugfix`, `refactor`) và 4 tín hiệu: số file dự kiến, thay đổi API/DB, độ mơ hồ / rõ nguyên nhân (`rootCauseKnown`), và yếu tố bảo mật.
+2. Chạy `scripts/classify-size.ts` và công bố 1 dòng kết quả định tuyến để người dùng có thể ghi đè.
+
+| Intent & Tier | Dấu hiệu chính | Làn thực thi | Human Gates |
+| :--- | :--- | :--- | :---: |
+| `feature` / `bugfix` (`trivial`/`small`) | 1 file, đã rõ nguyên nhân, không đổi API/DB, không bảo mật | `/only-one-flash` | 1 (In-chat) |
+| `bugfix` (RCA / rủi ro cao) | Nguyên nhân chưa chứng minh HOẶC > 1 file / chạm bảo mật | `/only-one-debug` → `/only-one-apply` → `/only-one-review` → `/only-one-pr-git` | 2 |
+| `feature` (`standard`) | 2–5 file HOẶC chạm bảo mật/public API | `/only-one-plan` → `/only-one-apply` → `/only-one-review` → `/only-one-pr-git` | 2 |
+| `feature` (`large`) | > 5 file HOẶC nhiều câu hỏi mở | `/only-one-idea` → `/only-one-plan` → `/only-one-apply` → `/only-one-review` → `/only-one-pr-git` | 2 |
+
+### Step 1 — Delegate
+1. Chuyển giao ngay cho skill mục tiêu tương ứng.
+2. Không sửa mã nguồn trực tiếp trong bước định tuyến.
+
+## Guardrails
+
+- 🛑 Mọi bug chưa chứng minh nguyên nhân gốc rễ bắt buộc đi qua `/only-one-debug` (Red Test Loop).
+- 🛑 Mọi thay đổi chạm auth, token, SQL, secret hoặc public API bắt buộc tối thiểu tier `standard`.
+- 🛑 Không viết mã nguồn trước khi người dùng duyệt kế hoạch/patch blueprint ở Gate 1.
+- 🛑 Giữ nguyên quyền gọi trực tiếp mọi lệnh lẻ `only-one-*` của người dùng.
```

### 14. `[MODIFY]` `assets/agents/skills/only-one-plan/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: None.
- **Context**: `only-one-plan/SKILL.md` có đường dẫn `assets/skills/`, lặp tiêu đề `## 1.` và `## Section 3.`, thiếu `Patterns to Mirror`.
- **Target Symbols / AST Seams**: `Available Scripts`, `Section 1`, `Section 3`.
- **Invariants**: Giữ nguyên cấu trúc 4-section chuẩn `WF-012` và không chứa `Fast Test Command` trong Section 4.

> **Action**: Sửa đường dẫn script, xóa tiêu đề trùng và thêm yêu cầu bảng `Patterns to Mirror`.

**Ponytail checklist**
- [ ] Khắc phục drift đã định danh ở Concept.
- [ ] Bổ sung Pattern Grounding tối giản không gây bloat.
- [ ] Đạt 100% chuẩn `lint-skill.ts`.
- **Decision**: Sửa phẫu thuật đúng 4 vị trí lỗi trong file.
- **Rejected alternative**: Viết lại toàn bộ `SKILL.md` dễ làm mất các invariant đã kiểm chứng.

```diff
@@ -24,7 +24,7 @@
 - **`scripts/validate-plan.ts`**: Deterministically verifies plan.md sections, diff syntax, and DAG dependencies.
   ```bash
-  npx tsx assets/skills/only-one-plan/scripts/validate-plan.ts <path-to-plan.md>
+  npx tsx assets/agents/skills/only-one-plan/scripts/validate-plan.ts <path-to-plan.md>
   ```
@@ -114,7 +114,7 @@
 `i-have-adhd` is a presentation adapter, not an execution policy. Priority: safety → workflow lifecycle, gates, artifacts, and order → domain-skill completeness and evidence → ADHD-friendly formatting → generic style. Preserve domain-skill completeness, source evidence, all canonical `plan.md` sections, file task-block order, Unified Diffs, and verification rigor. Structured tables, sources, and diffs are exempt from prose list limits.
 
-## 1. Skills Catalog (Plan — Research & Design Execution)
+## 2. Skills Catalog (Plan — Research & Design Execution)
@@ -179,6 +179,11 @@
 └── components/
     └── [MODIFY] StationsPage.tsx     # Controlled Select components & event handlers
 ```
+
+### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
+| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
+| :--- | :--- | :--- |
+| Naming / Error / Test | `path/to/sample.ts:10` | <Quy ước đặt tên, xử lý lỗi hoặc test sẵn có trong repo> |
 
 ## Section 2. Story Board (User Journey & Feature Scenarios)
@@ -242,11 +247,6 @@
 *(For `[DELETE]` files: state reason for deletion and verified references.)
 
 For test files, use **Test checklist** covering fixture/helper reuse, no duplicate setup, changed behavior only, existing toolchain, Decision, and Rejected alternative.
-
-## Section 3. Test Cases & Verification Matrix
-- **Test Case Matrix Table**: Liệt kê các Test Cases chi tiết (| Test ID | Module | Kịch bản | Mong đợi |).
-- **Runtime Sanity & Trial Execution**:
-  - `<Lệnh chạy thử CLI / kịch bản Web / endpoint API thật kèm kết quả in ra mong đợi>`
 ```
```

### 15. `[MODIFY]` `assets/agents/skills/only-one-plan/assets/plan-template.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/skills/only-one-plan/SKILL.md`.
- **Context**: Template `plan-template.md` thiếu bảng `Patterns to Mirror` và còn giữ bảng Concept Traceability trái `WF-019`.
- **Target Symbols / AST Seams**: `Section 1`, `Section 3`.
- **Invariants**: Khớp 100% với `only-one-plan/SKILL.md` và `validate-plan.ts`.

> **Action**: Thêm bảng `Patterns to Mirror` ở Section 1 và đồng bộ Section 3 theo `WF-019`.

**Ponytail checklist**
- [ ] Giữ template gọn và đúng 4 section.
- [ ] Khớp hoàn toàn với kiểm định của `validate-plan.ts`.
- **Decision**: Sửa trực tiếp `plan-template.md`.
- **Rejected alternative**: Để nguyên template cũ gây lệch hướng khi scaffold plan mới.

```diff
@@ -16,6 +16,12 @@
 <visual tree of files to be added, modified, or deleted>
 ```
 
+### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
+| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
+| :--- | :--- | :--- |
+| Naming / Error / Data / Test | `path/to/sample.ts:1` | <Quy ước hiện có cần tuân thủ> |
+
 ## Section 2. Story Board (User Journey & Feature Scenarios)
@@ -38,14 +44,12 @@
 
 ## Section 3. Test Cases & Verification Matrix
 
-### 3.1. Concept Coverage & Traceability Matrix
-| Tiêu chí Concept | Mô tả Nghiệm thu | Test Cases / Tasks Đáp ứng | Trạng thái |
-| :--- | :--- | :--- | :---: |
-| **`AC-1`** | <Acceptance Criteria 1> | `TC-01`, Task 1 | 🟢 100% Phủ |
-
-### 3.2. Test Case Specification Matrix
+### 3.1. Test Case Specification Matrix
 | Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
 | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
 | `TC-01` | `AC-1` | Story 1 (Happy) | `it('...')` | <Input / Precondition> | <Expected Assertion> | Unit | `[x]` |
+
+### 3.2. Runtime Sanity & Trial Execution Steps
+#### Trial 1: [CLI] <Tên kiểm thử chạy thử thực tế>
+- **Lệnh chạy thử**: `<command>`
+- **Kết quả kỳ vọng**: `<expected output>`
```

### 16. `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts`.
- **Context**: `only-one-apply/SKILL.md` bị lệch Section 2/4, đòi `Fast Test Command` từng block, ngược thứ tự Step và thiếu bước Scope Alignment.
- **Target Symbols / AST Seams**: `Available Scripts`, `Step 3`, `Step 5`.
- **Invariants**: Đồng bộ 100% với `WF-012` (Section 4 File Changes, test tập trung ở Section 3) và chạy `check-scope-alignment.ts` trước khi xuất `evidence.md`.

> **Action**: Đồng bộ Section 4, gỡ yêu cầu `Fast Test Command` từng block và nối `check-scope-alignment.ts` vào Step 5.

**Ponytail checklist**
- [ ] Xóa triệt để mâu thuẫn schema với `only-one-plan`.
- [ ] Bổ sung `aggregate-evidence.ts` và `check-scope-alignment.ts` vào `Available Scripts`.
- **Decision**: Sửa trực tiếp các đoạn lệch chuẩn trong `SKILL.md`.
- **Rejected alternative**: Giữ nguyên mô tả cũ khiến agent nhầm lẫn giữa Section 2 và Section 4.

```diff
@@ -38,6 +38,14 @@
 - **`scripts/worktree-runner.ts`**: Điều phối vòng đời worktree, junction và rebase git an toàn.
   ```bash
   npx tsx assets/agents/skills/only-one-apply/scripts/worktree-runner.ts
   ```
+- **`scripts/check-scope-alignment.ts`**: Đối chiếu danh sách file thực tế bị sửa với `plan.md` để chặn scope drift.
+  ```bash
+  npx tsx assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts <path-to-plan.md>
+  ```
+- **`scripts/aggregate-evidence.ts`**: Tổng hợp bằng chứng kiểm thử và xuất `evidence.md`.
@@ -175,8 +183,8 @@
    - For `plan.md`, ingest Section 1 Directory Structure Changes.
    - For `debug.md`, ingest Section 1 Diagnosis to understand the proven root cause and fix constraints. For `review.md`, ingest each selected finding Diagnosis and its finding-local File Changes.
 2. **Parse executable tasks**:
-   - For `plan.md`, `debug.md`, or `review.md`, jump to **Section 2 File Changes** and read ordered headings `### <order>. [<ACTION>] <path>`.
-   - Require each task block to contain `Status`, `Context`, `Target Symbols / AST Seams`, `Invariants`, `Depends On`, and `Fast Test Command` before its checklist and unified diff.
+   - For `plan.md` or `debug.md`, jump to **Section 4 File Changes** (or finding-local `File Changes` in `review.md`) and read ordered headings `### <order>. [<ACTION>] <path>`.
+   - Require each task block to contain `Status`, `Task Type`, `Wave`, `Depends On`, `Context`, `Target Symbols / AST Seams`, and `Invariants` before its checklist and unified diff. Look up test commands in **Section 3**.
@@ -233,6 +241,9 @@
    - Đọc Section 3.2 của `plan.md`: BẮT BUỘC thực thi các lệnh chạy thử thật (CLI commands, Web flows, hoặc API curl probes) trên terminal.
    - Bắt và ghi nhận output in ra màn hình thực tế (stdout/stderr và exit code) để đối soát kết quả.
 
+2b. **Post-Apply Scope Alignment Gate**:
+   - Chạy `npx tsx assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts <path-to-plan.md>`.
+   - Nếu phát hiện `unexpectedFiles` (scope drift), báo cáo ngay cho PM trước khi xuất `evidence.md`.
```

### 17. `[MODIFY]` `assets/agents/skills/only-one-review/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/skills/only-one-review/scripts/dedup-findings.ts`, `assets/agents/skills/only-one-review/scripts/validate-review.ts`.
- **Context**: `only-one-review/SKILL.md` khóa cứng vào `ocr` CLI và thiếu mục `Available Scripts`.
- **Target Symbols / AST Seams**: `Available Scripts`, `Execution Protocol`, `Guardrails`.
- **Invariants**: Không phụ thuộc cứng `ocr`; hỗ trợ graceful degradation đa IDE và fail-closed khi reviewer/verifier lỗi.

> **Action**: Nâng cấp giao thức review sang Hybrid 3 pha (Multi-Dimension → Dedup → Skeptic Verifier), hạ `ocr` thành tùy chọn.

**Ponytail checklist**
- [ ] Bắt buộc theo AC-4.
- [ ] Giữ định dạng `review.md` tương thích trực tiếp với `/only-one-apply`.
- **Decision**: Chuyển `ocr` thành optional input dimension thay vì hard blocker.
- **Rejected alternative**: Xóa hoàn toàn hỗ trợ `ocr` gây mất tính năng cho người dùng đã cài sẵn.

```diff
@@ -22,12 +22,22 @@
 
 - No argument means current branch against `main`.
-- `branch` means `ocr review --from <from> --to <to> --output <review-path>`.
-- `commit` without SHA means latest commit: `ocr review --commit HEAD --output <review-path>`; with SHA: `ocr review --commit <sha> --output <review-path>`.
-- `changes` means staged, unstaged, and untracked workspace files: `ocr review --output <review-path>`.
-- Never auto-install or configure OCR.
+- `branch`, `commit`, or `changes` computes the target unified git diff (`git diff`).
+- Nếu `ocr --version` có sẵn, có thể dùng `ocr` như một chiều bổ sung tùy chọn; KHÔNG dừng nếu thiếu `ocr`.
+
+## Available Scripts
+
+- **`scripts/dedup-findings.ts`**: Phát hiện security trigger, gộp lỗi trùng theo đoạn bằng chứng và chấm Skeptic Verifier fail-closed.
+  ```bash
+  npx tsx assets/agents/skills/only-one-review/scripts/dedup-findings.ts <raw-review.json>
+  ```
+- **`scripts/validate-review.ts`**: Kiểm định cấu trúc `review.md` và ràng buộc fail-closed.
+  ```bash
+  npx tsx assets/agents/skills/only-one-review/scripts/validate-review.ts <path-to-review.md>
+  ```
@@ -66,18 +76,22 @@
 ### Step 1 — Preflight
 
 1. Verify Git repository, requested refs, and SHA.
-2. Run `ocr --version`; stop if unavailable. Do not install or configure it.
-3. Create output directory and unique review path.
-4. Run exactly one OCR command for selected mode. Stop on non-zero exit or empty output; do not publish partial report.
+2. Compute unified git diff and changed file list for the selected mode.
+3. Check optional `ocr --version`; continue seamlessly using Native Multi-Agent Review if absent.
 
-### Step 2 — Normalize findings
+### Step 2 — Hybrid Multi-Dimension Review, Dedup & Skeptic Verify
 
-Translate narrative to Vietnamese while preserving paths, symbols, commands, snippets, evidence, severity, and technical meaning. Do not add, merge, split, suppress, or reprioritize OCR findings. Preserve OCR severity; missing severity becomes `UNCLASSIFIED`.
+1. **Multi-Dimension Review** (song song nếu IDE hỗ trợ, tuần tự cô lập vai trò nếu không):
+   - `quality`: Logic, edge cases, error handling, maintainability.
+   - `stack`: Quy ước framework mục tiêu (TypeScript / Next.js / NestJS).
+   - `security`: Tự động bật khi `detectSecurityTrigger(diff, changedFiles)` trả `true`.
+2. **Deterministic Deduplication**: Chạy `scripts/dedup-findings.ts` gộp trùng theo `file::evidence`, giữ mức `severity` cao nhất.
+3. **Adversarial Skeptic Verifier (Fail-Closed)**: Mọi lỗi `CRITICAL`/`HIGH` phải qua kiểm chứng độc lập. Chỉ hạ xuống `advisory` khi chứng minh false-positive với `confidence >= 0.8`. Mọi lỗi agent hoặc `incomplete: true` giữ nguyên `verdict: CHANGES_REQUESTED`.
@@ -140,6 +154,6 @@
 ## Guardrails
 
-- OCR remains sole source of findings.
-- No source mutation, auto-install, or OCR configuration.
-- Do not route findings through `only-one-debug`.
+- 🛑 Không sửa mã nguồn trong lúc review.
+- 🛑 Fail-closed: mọi chiều review lỗi hoặc không thể kiểm chứng phải giữ trạng thái `CHANGES_REQUESTED`.
+- 🛑 Không chặn luồng review nếu thiếu `ocr`; chỉ dùng `ocr` khi đã cài sẵn.
 - Keep finding IDs stable within report and preserve one finding as one isolated apply group.
```

### 18. `[MODIFY]` `assets/agents/skills/only-one-debug/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: None.
- **Context**: `only-one-debug/SKILL.md` tự mâu thuẫn ở dòng 116 về `Fast Test Command` và thiếu mục `Available Scripts`.
- **Target Symbols / AST Seams**: `Available Scripts`, `Step 4`.
- **Invariants**: Đồng bộ 100% với `WF-012` (tests tập trung ở Section 3, File Changes ở Section 4).

> **Action**: Thêm `Available Scripts` (`validate-debug.ts`) và xóa yêu cầu `Fast Test Command` ở Step 4.

**Ponytail checklist**
- [ ] Sửa đúng 2 lỗi drift đã phát hiện.
- [ ] Không thay đổi quy trình RCA đã ổn định.
- **Decision**: Sửa phẫu thuật 2 khối nhỏ.
- **Rejected alternative**: Bỏ qua khiến agent nhận chỉ dẫn mâu thuẫn giữa L116 và L291.

```diff
@@ -20,6 +20,13 @@
 - **With `<error log / description>`**: create `only-one/tasks/<YYYYMMDD-HHmmss>-debug-<slug>/debug.md`.
 - **Missing input**: ask for error stack trace, log, or unexpected behavior.
 
+## Available Scripts
+
+- **`scripts/validate-debug.ts`**: Kiểm định cấu trúc 4-section và khối diff trong `debug.md`.
+  ```bash
+  npx tsx assets/agents/skills/only-one-debug/scripts/validate-debug.ts <path-to-debug.md>
+  ```
+
 ## Role
@@ -113,7 +120,7 @@
 1. Update frontmatter to `status: planning`.
 2. Include an ASCII Directory Structure tree diagram at the top of Section 2 showing affected tests and source files with standard action tags (`[NEW]`, `[MODIFY]`, `[DELETE]`).
 3. Create ordered Section 2 task blocks for the regression test first, then production changes.
-4. Require every block to contain `Status`, `Context`, `Target Symbols / AST Seams`, `Invariants`, `Depends On`, and `Fast Test Command`.
+4. Require every Section 4 block to contain `Status`, `Task Type`, `Wave`, `Depends On`, `Context`, `Target Symbols / AST Seams`, and `Invariants` (centralize test commands in Section 3).
```

### 19. `[MODIFY]` `assets/agents/skills/only-one-flash/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: None.
- **Context**: `only-one-flash/SKILL.md` vẫn đọc `only-one/rules.md` cũ và chưa khai báo `Available Scripts`.
- **Target Symbols / AST Seams**: `Available Scripts`, `Step 1`, `Step 3`.
- **Invariants**: Chuyển toàn bộ sang `only-one/INDEX.md` + `only-one/rules/<domain>.md` theo chuẩn dự án.

> **Action**: Thay 4 chỗ `only-one/rules.md` bằng `only-one/INDEX.md` và bổ sung `validate-flash-diff.ts`.

**Ponytail checklist**
- [ ] Đạt 100% chuẩn `lint-skill.ts` mới.
- [ ] Giữ nguyên cơ chế Zero Disk Plan Footprint.
- **Decision**: Sửa trực tiếp 4 dòng tham chiếu và thêm mục script.
- **Rejected alternative**: Giữ file `only-one/rules.md` song song gây lệch bộ nhớ.

```diff
@@ -18,6 +18,13 @@
 
 If input is missing or empty, ask the user to provide a brief description of the task.
 
+## Available Scripts
+
+- **`scripts/validate-flash-diff.ts`**: Kiểm tra biên giới sửa nhanh (<= 3 files, < 100 dòng).
+  ```bash
+  npx tsx assets/agents/skills/only-one-flash/scripts/validate-flash-diff.ts <diff-file>
+  ```
+
 ## Role
@@ -35,7 +42,7 @@
 - Perform rapid, targeted codebase research without generating task folders or markdown planning files on disk (**Zero Disk Plan Footprint**).
 - Output an ultra-clean, structured plan directly into the chat response and **pause for user confirmation/feedback** before applying code changes. Include **Description**, **Target Structure**, compact **File Changes**, and **Verification**.
 - Compact File Changes use heading order as execution order and contain only `Target`, `Change`, `Preserve`, and `Fast Test`.
-- Ingest and strictly enforce `only-one/rules.md`, relevant `only-one/archives/*.md`, `only-one/CONTEXT.md`, and framework-specific skills (`SKILL.md`) in working memory without cluttering the chat output.
+- Ingest and strictly enforce `only-one/INDEX.md` (`only-one/rules/<domain>.md`), relevant `only-one/archives/*.md`, `only-one/CONTEXT.md`, and framework-specific skills (`SKILL.md`) in working memory without cluttering the chat output.
@@ -56,7 +63,7 @@
 | :--- | :--- | :--- |
 | **`i-have-adhd`** | Every user-visible turn | Action-first progress output without changing review gates, execution, or verification. |
-| **`context-engineering`** | Step 1 (Ingesting rules & skills) | Load only the essential negative rules in `only-one/rules.md`, relevant `archives/`, and framework skills into working memory. |
+| **`context-engineering`** | Step 1 (Ingesting rules & skills) | Load only the essential negative rules via `only-one/INDEX.md`, relevant `archives/`, and framework skills into working memory. |
@@ -73,7 +80,7 @@
    - Perform **Mandatory Reuse-First Audit**: Check `src/utils/`, `src/helpers/`, `src/hooks/`, `src/common/`, `src/components/` to reuse existing utilities and avoid duplicate logic.
 2. **Only-One Governance Ingestion**:
-   - Read `only-one/rules.md` to strictly enforce mandatory negative rules (`[NEVER]`, `[ALWAYS]`, `[AVOID]`).
+   - Read `only-one/INDEX.md` (< 200 tokens) and match `Trigger Globs` to load `only-one/rules/<domain>.md` + `only-one/rules/core.md`.
@@ -140,7 +147,7 @@
 2. **Strict Quality Invariants**:
-    - 100% compliance with `only-one/rules.md` and loaded framework skills.
+    - 100% compliance with loaded `only-one/rules/<domain>.md` and framework skills.
```

### 20. `[MODIFY]` `assets/agents/skills/only-one-idea/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: None.
- **Context**: `only-one-idea/SKILL.md` vẫn chứa đường dẫn script cũ `assets/skills/`.
- **Target Symbols / AST Seams**: `Available Scripts`.
- **Invariants**: Đường dẫn script phải trỏ đúng `assets/agents/skills/only-one-idea/scripts/scaffold-concept.ts`.

> **Action**: Sửa đường dẫn script stale trong `only-one-idea/SKILL.md`.

**Ponytail checklist**
- [ ] Khớp `CORE-006` (3-domain asset hierarchy).
- [ ] Diff tối thiểu 1 dòng.
- **Decision**: Sửa trực tiếp dòng lệnh `scaffold-concept.ts`.
- **Rejected alternative**: Không có.

```diff
@@ -21,7 +21,7 @@
 - **`scripts/scaffold-concept.ts`**: Deterministically scaffolds concept.md with validated slug and STE-100 sections.
   ```bash
-  npx tsx assets/skills/only-one-idea/scripts/scaffold-concept.ts <slug> [Title]
+  npx tsx assets/agents/skills/only-one-idea/scripts/scaffold-concept.ts <slug> [Title]
   ```
```

### 21. `[MODIFY]` `assets/agents/skills/only-one-clean/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: None.
- **Context**: `only-one-clean/SKILL.md` vẫn chứa đường dẫn script cũ `assets/skills/`.
- **Target Symbols / AST Seams**: `Available Scripts`.
- **Invariants**: Đường dẫn script phải trỏ đúng `assets/agents/skills/only-one-clean/scripts/auto-archive.ts`.

> **Action**: Sửa đường dẫn script stale trong `only-one-clean/SKILL.md`.

**Ponytail checklist**
- [ ] Khớp `CORE-006`.
- [ ] Diff tối thiểu 1 dòng.
- **Decision**: Sửa trực tiếp dòng lệnh `auto-archive.ts`.
- **Rejected alternative**: Không có.

```diff
@@ -21,7 +21,7 @@
 - **`scripts/auto-archive.ts`**: Deterministically scans completed tasks, stages improvements, generates archives, and cleans task folders.
   ```bash
-  npx tsx assets/skills/only-one-clean/scripts/auto-archive.ts [--dry-run]
+  npx tsx assets/agents/skills/only-one-clean/scripts/auto-archive.ts [--dry-run]
   ```
```

### 22. `[MODIFY]` `assets/agents/skills/only-one-conflict/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: None.
- **Context**: `only-one-conflict/SKILL.md` vẫn chứa đường dẫn script cũ `assets/skills/`.
- **Target Symbols / AST Seams**: `Available Scripts`.
- **Invariants**: Đường dẫn script phải trỏ đúng `assets/agents/skills/only-one-conflict/scripts/scan-conflicts.ts`.

> **Action**: Sửa đường dẫn script stale trong `only-one-conflict/SKILL.md`.

**Ponytail checklist**
- [ ] Khớp `CORE-006`.
- [ ] Diff tối thiểu 1 dòng.
- **Decision**: Sửa trực tiếp dòng lệnh `scan-conflicts.ts`.
- **Rejected alternative**: Không có.

```diff
@@ -19,7 +19,7 @@
 - **`scripts/scan-conflicts.ts`**: Scans the workspace deterministically for merge conflict markers (`<<<<<<<`).
   ```bash
-  npx tsx assets/skills/only-one-conflict/scripts/scan-conflicts.ts
+  npx tsx assets/agents/skills/only-one-conflict/scripts/scan-conflicts.ts
   ```
```

### 23. `[MODIFY]` `assets/agents/skills/only-one-pr-git/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: None.
- **Context**: `only-one-pr-git/SKILL.md` vẫn chứa đường dẫn script cũ `assets/skills/`.
- **Target Symbols / AST Seams**: `Available Scripts`.
- **Invariants**: Đường dẫn script phải trỏ đúng `assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts`.

> **Action**: Sửa đường dẫn script stale trong `only-one-pr-git/SKILL.md`.

**Ponytail checklist**
- [ ] Khớp `CORE-006`.
- [ ] Diff tối thiểu 1 dòng.
- **Decision**: Sửa trực tiếp dòng lệnh `check-git-status.ts`.
- **Rejected alternative**: Không có.

```diff
@@ -23,7 +23,7 @@
 - **`scripts/check-git-status.ts`**: Deterministically checks branch readiness, uncommitted files, and unpushed commits.
   ```bash
-  npx tsx assets/skills/only-one-pr-git/scripts/check-git-status.ts
+  npx tsx assets/agents/skills/only-one-pr-git/scripts/check-git-status.ts
   ```
```

### 24. `[MODIFY]` `assets/agents/skills/only-one-evolve/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/skills/only-one-evolve/scripts/lint-skill.ts`.
- **Context**: `only-one-evolve/SKILL.md` còn 1 chỗ ghi `assets/skills/<skill>/` và chưa ghi nhận cờ `--all`.
- **Target Symbols / AST Seams**: `Available Scripts`, `Allowed Actions`.
- **Invariants**: Đồng bộ 100% đường dẫn `assets/agents/skills/` và tài liệu hóa cờ `--all`.

> **Action**: Sửa đường dẫn cũ ở dòng 46 và bổ sung cú pháp `lint-skill.ts --all`.

**Ponytail checklist**
- [ ] Khớp `CORE-006` và `lint-skill.ts` mới.
- [ ] Diff tối thiểu 3 dòng.
- **Decision**: Cập nhật tại chỗ.
- **Rejected alternative**: Không có.

```diff
@@ -29,7 +29,7 @@
 - **`scripts/lint-skill.ts`**: Audits `SKILL.md` for frontmatter integrity, ASD-STE100 sentence lengths, and token bloat.
   ```bash
-  npx tsx assets/agents/skills/only-one-evolve/scripts/lint-skill.ts <path-to-skill>
+  npx tsx assets/agents/skills/only-one-evolve/scripts/lint-skill.ts <path-to-skill> | --all [skills-dir]
   ```
@@ -43,7 +43,7 @@
 - **Allowed Actions**:
   - Run `scripts/aggregate.ts` to fetch pending improvements.
   - Group improvements by target skill.
-  - Read target `SKILL.md` files in `assets/skills/<skill>/` and active config directories.
+  - Read target `SKILL.md` files in `assets/agents/skills/<skill>/` and active config directories.
```

### 25. `[MODIFY]` `assets/agents/skills/only-one-publish/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: None.
- **Context**: `only-one-publish/SKILL.md` thiếu `## Role` và `## Guardrails` nên sẽ không vượt qua `lint-skill.ts --all`.
- **Target Symbols / AST Seams**: `Role`, `Guardrails`.
- **Invariants**: Bổ sung tối thiểu `Role` và `Guardrails` tuân thủ `WF-021` và ASD-STE100.

> **Action**: Bổ sung mục `## Role` và `## Guardrails` vào `only-one-publish/SKILL.md`.

**Ponytail checklist**
- [ ] Đạt 100% kiểm định `lint-skill.ts`.
- [ ] Giữ nguyên hướng dẫn cấu hình package private sẵn có.
- **Decision**: Bổ sung hai mục bắt buộc gọn dưới 15 dòng.
- **Rejected alternative**: Bỏ qua `only-one-publish` trong `lint-skill.ts` tạo ngoại lệ sai chuẩn.

```diff
@@ -31,6 +31,18 @@
   node scripts/publish.js --target github [--dry-run]
   ```
 
+## Role
+
+### Assigned Persona & Authority
+- **Assigned Persona**: **Release Manager**.
+- **Core Mindset**: Phát hành an toàn theo Conventional Commits và kiểm tra sạch working tree.
+
+## Guardrails
+
+- 🛑 Không sửa tay version trong `package.json` khi chưa chạy `release-helper.ts`.
+- 🛑 Không phát hành hoặc gắn tag khi git working tree còn thay đổi chưa commit.
+- 🛑 Bắt buộc chạy `--dry-run` và xin xác nhận trước khi publish.
+
 ## Hướng dẫn Cài đặt Package Private cho Thành viên
```

### 26. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/skills/only-one-do/SKILL.md`.
- **Context**: Cần đăng ký `only-one-do`, tinh gọn `requiredSkills` gây phình ngữ cảnh và tăng semver theo `CORE-004`.
- **Target Symbols / AST Seams**: `SKILLS`.
- **Invariants**: Mọi skill sửa đổi đều tăng semver hợp lệ (`CORE-004`) và giữ tên khớp thư mục (`CORE-009`).

> **Action**: Thêm `only-one-do`, rút gọn `requiredSkills` về lõi tối thiểu và tăng version các SDLC skills đã cập nhật.

**Ponytail checklist**
- [ ] Tuân thủ `CORE-004` (semver compliance) và `CORE-009`.
- [ ] Giảm mạnh danh sách `requiredSkills` tải mặc định.
- **Decision**: Chỉ giữ `i-have-adhd`, `ponytail`, `karpathy-ste100-discipline` làm lõi mặc định; các skill chuyên biệt kích hoạt on-demand.
- **Rejected alternative**: Giữ nguyên 12–15 `requiredSkills` làm nặng context mỗi phiên.

```diff
@@ -295,122 +295,62 @@
     },
 
     // --- 9. SDLC Core Skills (Converged from Workflows) ---
+    {
+        name: 'only-one-do',
+        version: '0.0.1',
+        description: 'Unified SDLC entry router using deterministic Size Classifier (trivial, small, standard, large).',
+        sourceType: 'local',
+        requiredSkills: ['i-have-adhd', 'ponytail'],
+    },
     {
         name: 'only-one-idea',
-        version: '0.0.13',
+        version: '0.0.14',
         description: 'Clarify business problems, define strict scope boundaries, build domain models, update CONTEXT.md & ADRs, and produce a lean concept.md specification.',
         sourceType: 'local',
-        requiredSkills: [
-            'i-have-adhd',
-            'grill-with-docs',
-            'grill-me',
-            'sparring-partner',
-            'domain-modeling',
-            'interview-me',
-            'idea-refine',
-            'wait-what',
-            'c4-diagrams',
-            'ponytail',
-            'karpathy-ste100-discipline',
-        ],
+        requiredSkills: ['i-have-adhd', 'sparring-partner', 'c4-diagrams', 'ponytail', 'karpathy-ste100-discipline'],
     },
     {
         name: 'only-one-plan',
-        version: '0.0.16',
+        version: '0.0.17',
         description: 'Research current code and create a focused, diff-centric implementation plan with Directory Structure, machine-readable File Changes, Unified Diffs, and Verification.',
         sourceType: 'local',
-        requiredSkills: [
-            'i-have-adhd',
-            'to-tickets',
-            'codebase-design',
-            'grill-me',
-            'sparring-partner',
-            'c4-diagrams',
-            'api-and-interface-design',
-            'frontend-ui-engineering',
-            'source-driven-development',
-            'doubt-driven-development',
-            'ponytail',
-            'karpathy-ste100-discipline',
-        ],
+        requiredSkills: ['i-have-adhd', 'sparring-partner', 'c4-diagrams', 'ponytail', 'karpathy-ste100-discipline'],
     },
     {
         name: 'only-one-apply',
-        version: '0.0.14',
+        version: '0.0.15',
         description: 'Implement tasks from an approved plan.md, debug.md, or selected findings in review.md with dependency-ordered verification.',
         sourceType: 'local',
-        requiredSkills: [
-            'i-have-adhd',
-            'context-engineering',
-            'incremental-implementation',
-            'code-simplification',
-            'test-driven-development',
-            'diagnosing-bugs',
-            'ponytail',
-        ],
+        requiredSkills: ['i-have-adhd', 'test-driven-development', 'ponytail'],
     },
     {
         name: 'only-one-debug',
-        version: '0.0.13',
+        version: '0.0.14',
         description: 'Perform systematic RCA in a three-section debug.md and formulate executable file-centric patch blocks with a red feedback loop.',
         sourceType: 'local',
-        requiredSkills: [
-            'i-have-adhd',
-            'diagnosing-bugs',
-            'doubt-driven-development',
-            'test-driven-development',
-            'code-simplification',
-            'c4-diagrams',
-            'ponytail',
-            'karpathy-ste100-discipline',
-        ],
+        requiredSkills: ['i-have-adhd', 'diagnosing-bugs', 'ponytail', 'karpathy-ste100-discipline'],
     },
     {
         name: 'only-one-review',
-        version: '0.0.5',
-        description: 'Run Open CodeReview and produce selectable debug-grade executable findings.',
+        version: '0.0.6',
+        description: 'Run Hybrid Multi-Agent Review with deterministic dedup and fail-closed Skeptic Verifier (OCR optional).',
         sourceType: 'local',
-        requiredSkills: ['sparring-partner', 'diagnosing-bugs', 'doubt-driven-development', 'test-driven-development', 'code-simplification', 'ponytail'],
+        requiredSkills: ['sparring-partner', 'ponytail'],
     },
     {
         name: 'only-one-conflict',
-        version: '0.0.4',
+        version: '0.0.5',
         description: 'Resolve in-progress git merge or rebase conflicts hunk by hunk based on intent without aborting.',
         sourceType: 'local',
         requiredSkills: ['resolve-merge-conflicts'],
     },
     {
         name: 'only-one-pr-git',
-        version: '0.0.5',
+        version: '0.0.6',
         description: 'Create or update a GitHub PR from the current branch using validated Git state and GitHub MCP.',
         sourceType: 'local',
         requiredMcps: ['github'],
     },
     {
         name: 'only-one-clean',
-        version: '0.0.7',
+        version: '0.0.8',
         description: 'Consolidate related archives, verify deep logic against codebase, and purge stale documents.',
         sourceType: 'local',
-        requiredSkills: ['i-have-adhd', 'sparring-partner', 'c4-diagrams', 'ponytail', 'karpathy-ste100-discipline'],
+        requiredSkills: ['i-have-adhd', 'ponytail', 'karpathy-ste100-discipline'],
     },
     {
         name: 'only-one-evolve',
-        version: '0.0.1',
+        version: '0.0.2',
         description: 'Consolidate pending task improvements and apply lean, verified upgrades to target only-one-* skills.',
         sourceType: 'local',
-        requiredSkills: ['i-have-adhd', 'sparring-partner', 'karpathy-ste100-discipline'],
+        requiredSkills: ['i-have-adhd', 'karpathy-ste100-discipline'],
     },
     {
         name: 'only-one-flash',
-        version: '0.0.2',
+        version: '0.0.3',
         description: 'Execute small, rapid tasks with zero disk plan footprint, clean in-chat plan, and fast verification.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd', 'ponytail', 'karpathy-ste100-discipline'],
     },
     {
         name: 'only-one-publish',
-        version: '0.0.1',
+        version: '0.0.2',
         description: 'Automate semantic version bumping, CHANGELOG generation, git tagging, and package publishing to GitHub Packages or npm registry.',
         sourceType: 'local',
-        requiredSkills: ['i-have-adhd', 'sparring-partner', 'karpathy-ste100-discipline'],
+        requiredSkills: ['i-have-adhd', 'karpathy-ste100-discipline'],
     },
```

### 27. `[MODIFY]` `assets/agents/combos/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Doc)`
- **Depends On**: `assets/agents/skills/index.ts`.
- **Context**: Combo `only-one-flow` đang thiếu `only-one-publish` và cần bổ sung `only-one-do`.
- **Target Symbols / AST Seams**: `COMBOS`.
- **Invariants**: Tăng version `only-one-flow` lên `0.0.20` theo `CORE-004`.

> **Action**: Thêm `only-one-do` và `only-one-publish` vào combo `only-one-flow` và tăng semver.

**Ponytail checklist**
- [ ] Khắc phục thiếu sót `only-one-publish` đã phát hiện.
- [ ] Diff tối thiểu 3 dòng.
- **Decision**: Bổ sung trực tiếp vào danh sách skills của `only-one-flow`.
- **Rejected alternative**: Tách combo mới làm phân mảnh trải nghiệm cài đặt.

```diff
@@ -26,7 +26,7 @@
     },
     {
         id: 'only-one-flow',
-        version: '0.0.19',
+        version: '0.0.20',
         name: 'Only One Universal Flow Setup',
         description:
             'Stack-agnostic end-to-end SDLC and MCP toolkit: Ideation, dual-layer planning, quality gates, security, testing, review, and PR automation',
@@ -65,6 +65,7 @@
             'karpathy-ste100-discipline',
             'anti-tautology-testing',
             'task-lifecycle-resolution',
+            'only-one-do',
             'only-one-idea',
             'only-one-plan',
             'only-one-apply',
@@ -75,6 +76,7 @@
             'only-one-clean',
             'only-one-evolve',
             'only-one-pr-git',
+            'only-one-publish',
         ],
         rules: ['context-and-tools', 'execution-terminal', 'karpathy-ste100-discipline'],
         hooks: ['block-heavy-scripts', 'no-secrets', 'format-on-edit', 'protect-configs'],
```
