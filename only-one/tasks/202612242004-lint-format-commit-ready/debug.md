---
status: fixed
slug: lint-format-commit-ready
created_at: 2026-12-24T20:04:33+07:00
started_at: 2026-12-24 20:04:33
completed_at: 2026-12-24
reproduction_test: npx vitest run test/skills/applyLintGate.test.ts test/hooks/pre-tool-dispatcher.test.ts test/skills/validatePlanWaves.test.ts test/skills/validateDebugWaves.test.ts test/skills/applyPlanStatusWaves.test.ts
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Debug: Đảm bảo file sạch lint, đúng Prettier, commit được và chỉ thuộc một wave

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch`
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR tiếng Việt
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **Thực tế**: Trên Antigravity, agent bị cấm chạy `eslint --fix`. Task vẫn chốt được khi file sai định dạng Prettier.
- **Kỳ vọng**: Mọi file JS/TS đã sửa đều qua ESLint và Prettier trước khi chốt task.
- **Phạm vi ảnh hưởng**: `/only-one-apply`, `/only-one-plan`, `/only-one-flash` và hook `pre:ide-buffer-shield`.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: File đã sửa sạch ESLint nhưng sai Prettier, sau đó chạy `close-out.ts`.
- **Red Test**: TC-08, TC-09, TC-10 và 4 ca mới của hook. Phần wave có thêm 6 ca. Tổng cộng 13 ca fail trước khi vá.
- **Lệnh chạy**: `npx vitest run test/skills/applyLintGate.test.ts test/hooks/pre-tool-dispatcher.test.ts test/skills/validatePlanWaves.test.ts test/skills/validateDebugWaves.test.ts test/skills/applyPlanStatusWaves.test.ts`

### Evidence (Bằng chứng thực nghiệm)
- **Prettier không được kiểm tra**: `close-out.ts` chỉ gọi `runLintGate`, và hàm này chỉ chạy ESLint.
- **Hook lọt lưới**: `npm run lint -- --fix` và `pnpm lint --fix` được cho qua khi phiên đã sửa file.
- **Hook chặn nhầm**: `eslint --fix src/OTHER.ts` bị chặn dù phiên chỉ sửa `src/a.ts`.
- **Một file ở hai wave**: Validator trả về `valid: true` khi `lint-gate.ts` nằm ở cả wave 2 và wave 3.
- **Bộ đọc bỏ sót task**: `plan-status.ts` chỉ đọc 7/11 task của bản `debug.md` trước, vì diff chứa một dòng code fence.
- **Phụ thuộc bị bỏ qua**: `plan-status.ts` coi task có `Depends On: ### 1.` là sẵn sàng dù task 1 chưa xong.
- **Thử bản vá trong bản sao repo**: 19 ca mới đều đạt. Cả bộ test giảm từ 17 xuống 15 ca fail; 15 ca này có sẵn từ trước.
- **Thử khả năng commit**: Chỉ thử trong repo tạm, không commit vào repo này. Repo tạm có pre-commit chạy ESLint và Prettier. Commit bị từ chối trước khi sửa và thành công sau khi sửa.

### Root Cause (Nguyên nhân gốc rễ)
- **Nguyên nhân cơ học**: Cổng chốt task không có bước Prettier. Skill cũng không nêu cách sửa Prettier trong Antigravity.
- **Quyền sở hữu file**: Validator chỉ so sánh file trong cùng một wave, không so sánh giữa các wave.
- **Cơ chế kích hoạt**: Skill và hook cấm lệnh ghi file để tránh lỗi `File Modified Since` (commit `d3eb7f8`).
- **Ràng buộc bị vi phạm**: Task ở trạng thái `done` phải có code sẵn sàng commit.

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- **"Antigravity cấm sửa lint hoàn toàn"**: Sai. Hook cho qua `--fix-dry-run`; chỉ lệnh ghi thẳng ra đĩa bị chặn.

### Fix Constraints (Ràng buộc khi vá lỗi)
- Antigravity chỉ ghi file qua `edit_file`; công cụ khác được dùng `--fix` và `--write`.
- Plan chỉ viết diff theo cấu hình, không chạy lint. Cổng close-out mới là nơi đảm bảo kết quả.
- Cổng chỉ kiểm tra file JS/TS. Prettier bỏ qua file trong `.prettierignore`.
- File cũ sai định dạng sẽ được định dạng lại toàn bộ khi nằm trong task, nên diff có thể lớn hơn.
- Agent không tự chạy `git add`, `git commit` hay `git push` ở chế độ `current-branch` và `new-branch`. Bản vá chỉ kiểm tra code hợp lệ để người dùng tự commit.
- Hai chế độ `worktree-*` vẫn commit như hiện tại, vì cần commit để merge hoặc mở PR.
- Hook riêng của repo, như kiểm tra type hay commit message, vẫn có thể từ chối commit.
- `/only-one-flash` không có `close-out.ts`, nên bước mới ở đó là chỉ dẫn, không phải cổng cưỡng chế.
- Mỗi file chỉ có một task block. Plan cũ có file lặp lại phải gộp trước khi apply.
- Validator kiểm tra plan, không giám sát agent lúc chạy. Hai chat apply hai plan khác nhau vẫn có thể sửa cùng file.
- Chưa thử trong giao diện Antigravity. Cần cập nhật bản global rồi nghiệm thu thủ công.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    participant Agent
    participant File as "File đã sửa"
    participant Gate as "close-out.ts"
    actor User as "Người dùng"
    Agent->>File: "edit_file"
    Agent->>Gate: "Chốt task"
    Gate->>File: "Chạy ESLint: đạt"
    Note over Gate,File: "Không kiểm tra Prettier"
    Gate-->>Agent: "ok: true"
    Agent-->>User: "Báo hoàn tất"
    User--xFile: "Tự commit: pre-commit từ chối vì sai Prettier"
```

### Directory Structure Changes
```text
.
├── assets/agents/hooks/
│   ├── [MODIFY] hooks.metadata.json
│   ├── lib/
│   │   └── [MODIFY] task-doc-validator.mjs      # Một file, một wave
│   └── [MODIFY] pre-tool-dispatcher.mjs         # Chặn đúng phạm vi
├── assets/agents/skills/
│   ├── [MODIFY] index.ts                        # Tăng phiên bản
│   ├── only-one-apply/
│   │   ├── [MODIFY] SKILL.md                    # Bắt buộc tự sửa
│   │   └── scripts/
│   │       ├── [MODIFY] check-scope-alignment.ts # Đọc đúng code fence
│   │       ├── [MODIFY] close-out.ts            # Gọi cả hai cổng
│   │       ├── [MODIFY] lint-gate.ts            # Thêm cổng Prettier
│   │       └── [MODIFY] plan-status.ts          # Nhận phụ thuộc ### N.
│   ├── only-one-flash/
│   │   └── [MODIFY] SKILL.md
│   └── only-one-plan/
│       ├── [MODIFY] SKILL.md                    # Viết diff theo cấu hình
│       └── assets/
│           └── [MODIFY] plan-template.md
└── test/
    ├── hooks/
    │   └── [MODIFY] pre-tool-dispatcher.test.ts
    └── skills/
        ├── [MODIFY] applyLintGate.test.ts
        ├── [MODIFY] applyPlanStatusWaves.test.ts
        └── [MODIFY] validatePlanWaves.test.ts
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: Chỉ chốt task khi file sạch lint và đúng Prettier [BUGFIX]
- **User Story**: Là developer, tôi cần tự commit được ngay sau khi agent báo hoàn tất.
- **Actual Defect Scenario**: Close-out báo đạt với file sai định dạng Prettier.
- **Expected Acceptance Scenario**: Close-out chặn lại, agent tự sửa rồi chốt task.
  - *Test trường hợp: TC-08, TC-09, TC-10, TC-11*

### Story 2: Hook chặn đúng lệnh gây xung đột [BUGFIX]
- **User Story**: Là developer, tôi cần agent sửa lint mà không gây lỗi khi lưu file.
- **Actual Defect Scenario**: Hook bỏ lọt `npm run lint -- --fix` và chặn nhầm file chưa sửa.
- **Expected Acceptance Scenario**: Hook chặn lệnh ghi đè file đã sửa và hướng dẫn cách thay thế.
  - *Test trường hợp: TC-12, TC-13*

### Story 3: Mỗi file chỉ thuộc một wave và một agent [BUGFIX]
- **User Story**: Là developer, tôi cần hai agent không bao giờ được giao cùng một file.
- **Actual Defect Scenario**: Plan đặt cùng một file ở wave 2 và wave 3 vẫn được coi là hợp lệ.
- **Expected Acceptance Scenario**: Validator từ chối plan và yêu cầu gộp thành một task block.
  - *Test trường hợp: TC-14, TC-15, TC-16, TC-17*

## Section 3. Test Cases & Verification Matrix

- **Verification Evidence**: [evidence.md](file:///Users/kiem/Sources/Personal/only-one-cli/only-one/tasks/202612242004-lint-format-commit-ready/evidence.md)

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | Close-out bỏ sót lỗi Prettier | `TC-08`, `TC-09`, `TC-10`, Task 1, 8, 9 | 🟢 100% Phủ |
| **`DEF-2`** | Hook lọt lưới và chặn nhầm | `TC-12`, `TC-13`, Task 2, 10 | 🟢 100% Phủ |
| **`DEF-3`** | Skill không bắt buộc tự sửa | Task 12, 13, 14, 15 | 🟡 Nghiệm thu thủ công |
| **`DEF-4`** | Một file ở hai wave, phụ thuộc ngược | `TC-14`, `TC-15`, Task 3, 5 | 🟢 100% Phủ |
| **`DEF-5`** | Bộ đọc bỏ sót task và phụ thuộc | `TC-16`, `TC-17`, Task 4, 6, 7 | 🟢 100% Phủ |
| **`INV-1`** | Repo không dùng Prettier không bị chặn | `TC-11` | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-08` | `DEF-1` | Story 1 | chặn khi sai định dạng Prettier | ESLint sạch, Prettier lỗi | `ok: false`, lỗi nêu tên file | Integration | `[x]` |
| `TC-09` | `DEF-1` | Story 1 | ghi kết quả Prettier vào evidence | File đúng định dạng | `evidence.md` có `prettier --check` | Integration | `[x]` |
| `TC-10` | `DEF-1` | Story 1 | nhận cấu hình trong package.json | Khóa `prettier` | Lỗi Prettier | Integration | `[x]` |
| `TC-11` | `INV-1` | Story 1 | bỏ qua khi không áp dụng | Không cấu hình hoặc bị ignore | `ok: true` | Integration | `[x]` |
| `TC-12` | `DEF-2` | Story 2 | chặn terminal ghi đè file đã sửa | 7 lệnh mới | `blockedBy: pre:ide-buffer-shield` | Unit | `[x]` |
| `TC-13` | `DEF-2` | Story 2 | cho qua lệnh không ghi đè | 4 lệnh mới | `decision: allow` | Unit | `[x]` |
| `TC-14` | `DEF-4` | Story 3 | chặn một file ở hai wave | `src/shared.ts` và `./src/shared.ts` | Lỗi `Wave 1 and Wave 2 target the same file` | Unit | `[x]` |
| `TC-15` | `DEF-4` | Story 3 | chặn phụ thuộc trỏ tới wave sau | Test có sẵn, đang fail | Lỗi `Wave dependency inversion` | Unit | `[x]` |
| `TC-16` | `DEF-5` | Story 3 | chờ phụ thuộc `### N.` | Task 1 chưa xong | Chỉ trả về task 1 | Unit | `[x]` |
| `TC-17` | `DEF-5` | Story 3 | đọc đủ task khi diff có code fence | Dòng fence thụt lề | `total` bằng 3 | Unit | `[x]` |

### Automated Test Execution Commands
- `npx vitest run test/skills/applyLintGate.test.ts test/hooks/pre-tool-dispatcher.test.ts test/skills/validatePlanWaves.test.ts test/skills/validateDebugWaves.test.ts test/skills/applyPlanStatusWaves.test.ts`
- `npx tsc --noEmit -p tsconfig.json`
- `npx eslint assets/agents/skills/only-one-apply/scripts/lint-gate.ts assets/agents/skills/only-one-apply/scripts/close-out.ts test/skills/applyLintGate.test.ts test/hooks/pre-tool-dispatcher.test.ts assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts assets/agents/skills/only-one-apply/scripts/plan-status.ts test/skills/validatePlanWaves.test.ts test/skills/applyPlanStatusWaves.test.ts`
- `npx prettier --check assets/agents/hooks/pre-tool-dispatcher.mjs assets/agents/skills/index.ts assets/agents/skills/only-one-apply/scripts/lint-gate.ts assets/agents/skills/only-one-apply/scripts/close-out.ts test/skills/applyLintGate.test.ts test/hooks/pre-tool-dispatcher.test.ts assets/agents/hooks/lib/task-doc-validator.mjs assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts assets/agents/skills/only-one-apply/scripts/plan-status.ts test/skills/validatePlanWaves.test.ts test/skills/applyPlanStatusWaves.test.ts`

## Section 4. File Changes

### 1. `[MODIFY]` `test/skills/applyLintGate.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có test cho file sai định dạng Prettier.
- **Target Symbols / AST Seams**: `describe('only-one-apply Lint Gate')`.
- **Invariants**: Repo không cấu hình Prettier vẫn chốt được task.

> **Action**: Thêm TC-08 đến TC-11 cho cổng Prettier.

**Test checklist**
- [x] Đã tái sử dụng fixture/helper hiện có.
- [x] Không lặp lại thiết lập dư thừa.
- [x] Test chỉ bao phủ hành vi lỗi cần vá.
- [x] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Tái sử dụng fixture `write` và `closeOut` có sẵn.
- **Rejected alternative**: Mock Prettier; không chứng minh được công cụ thật chạy.

```diff
diff --git a/test/skills/applyLintGate.test.ts b/test/skills/applyLintGate.test.ts
index 65c502c..9717586 100644
--- a/test/skills/applyLintGate.test.ts
+++ b/test/skills/applyLintGate.test.ts
@@ -84,4 +84,34 @@ describe('only-one-apply Lint Gate', () => {
         git('-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '--no-verify', '-m', 'base');
         expect(closeOut([PLANNED, COMPANION], [COMPANION]).error).toContain('scope drift');
     });
+
+    it('TC-08: chặn close-out khi file đã sửa sai định dạng Prettier dù ESLint sạch', () => {
+        write('.prettierrc.json', '{ "singleQuote": true }\n');
+        write(PLANNED, 'export const x = "a"\n');
+        const result = closeOut([PLANNED]);
+        expect(result.ok).toBe(false);
+        expect(result.error).toContain('Prettier');
+        expect(result.error).toContain(PLANNED);
+    });
+
+    it('TC-09: đạt khi đúng định dạng và ghi kết quả Prettier vào evidence.md', () => {
+        write('.prettierrc.json', '{ "singleQuote": true }\n');
+        const result = closeOut([PLANNED]);
+        expect(result.ok).toBe(true);
+        expect(readFileSync(result.evidencePath!, 'utf8')).toContain(`prettier --check ${PLANNED}`);
+    });
+
+    it('TC-10: nhận cấu hình Prettier khai báo trong package.json', () => {
+        write('package.json', '{ "prettier": { "singleQuote": true } }\n');
+        write(PLANNED, 'export const x = "a";\n');
+        expect(closeOut([PLANNED]).error).toContain('Prettier');
+    });
+
+    it('TC-11: bỏ qua Prettier khi repo không cấu hình hoặc file nằm trong .prettierignore', () => {
+        write(PLANNED, 'export const x = "a"\n');
+        expect(closeOut([PLANNED]).ok).toBe(true);
+        write('.prettierrc.json', '{ "singleQuote": true }\n');
+        write('.prettierignore', `${PLANNED}\n`);
+        expect(closeOut([PLANNED]).ok).toBe(true);
+    });
 });
```

### 2. `[MODIFY]` `test/hooks/pre-tool-dispatcher.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có test cho lệnh lọt lưới và lệnh bị chặn nhầm.
- **Target Symbols / AST Seams**: `describe('pre:ide-buffer-shield')`.
- **Invariants**: Giữ nguyên mọi ca chặn và cho qua hiện có.

> **Action**: Thêm 7 lệnh phải chặn và 4 lệnh phải cho qua.

**Test checklist**
- [x] Đã tái sử dụng fixture/helper hiện có.
- [x] Không lặp lại thiết lập dư thừa.
- [x] Test chỉ bao phủ hành vi lỗi cần vá.
- [x] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Thêm dòng vào hai bảng `it.each` có sẵn.
- **Rejected alternative**: Tạo file test mới; lặp lại thiết lập.

```diff
diff --git a/test/hooks/pre-tool-dispatcher.test.ts b/test/hooks/pre-tool-dispatcher.test.ts
index cb6630b..9923621 100644
--- a/test/hooks/pre-tool-dispatcher.test.ts
+++ b/test/hooks/pre-tool-dispatcher.test.ts
@@ -134,6 +134,13 @@ describe('PreToolUse Single-Process Dispatcher (8 Hooks)', () => {
             'npx prettier --write src',
             'npm run lint:fix',
             'npm run format && npm test',
+            'npm run lint -- --fix',
+            'pnpm lint --fix',
+            'npx eslint --fix src/b.ts src/a.ts',
+            'npx eslint --fix "src/**/*.ts"',
+            'npx eslint --config eslint.config.mjs --fix',
+            'cd src && npx eslint --fix a.ts',
+            'npx eslint --fix . && node src/b.ts',
             `node -e 'fs.writeFileSync("src/a.ts", s)'`,
             "sed -i '' 's/a/b/' src/a.ts",
         ])('chặn terminal ghi đè file đã sửa qua IDE: %s', (command) => {
@@ -145,6 +152,10 @@ describe('PreToolUse Single-Process Dispatcher (8 Hooks)', () => {
             'npx eslint --fix-dry-run --format json src/a.ts',
             'npm run format:check',
             'npx prettier --check src/a.ts',
+            'npx prettier src/a.ts | diff -u src/a.ts -',
+            'npm run lint',
+            'npx eslint --fix src/b.ts',
+            'npx prettier --write src/b.ts',
             `node -e 'fs.writeFileSync("tmp/out.json", s)'`,
         ])('cho qua lệnh không ghi đè file đã sửa: %s', (command) => {
             expect(run(command).decision).toBe('allow');
```

### 3. `[MODIFY]` `test/skills/validatePlanWaves.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có test cho một file nằm ở hai wave.
- **Target Symbols / AST Seams**: `describe('validatePlan Execution Waves & Builder/Tester Separation')`.
- **Invariants**: Giữ nguyên ca trùng file trong cùng wave.

> **Action**: Thêm hai ca trùng file giữa hai wave, gồm đường dẫn có `./`.

**Test checklist**
- [x] Đã tái sử dụng fixture/helper hiện có.
- [x] Không lặp lại thiết lập dư thừa.
- [x] Test chỉ bao phủ hành vi lỗi cần vá.
- [x] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Dùng lại `basePlanHeader`.
- **Rejected alternative**: Chỉ sửa ca cũ; mất phần kiểm tra trong cùng wave.

```diff
diff --git a/test/skills/validatePlanWaves.test.ts b/test/skills/validatePlanWaves.test.ts
index aa16c02..b1ec5ea 100644
--- a/test/skills/validatePlanWaves.test.ts
+++ b/test/skills/validatePlanWaves.test.ts
@@ -161,4 +161,35 @@ flowchart LR
         expect(result.valid).toBe(false);
         expect(result.errors.some((e) => e.includes('Multiple tasks in Wave 1 target the same file'))).toBe(true);
     });
+
+    it.each(['src/shared.ts', './src/shared.ts'])('should report an error when two Waves target the same file: %s', (secondPath) => {
+        const crossWavePlan = `${basePlanHeader}
+### 1. \`[MODIFY]\` \`src/shared.ts\`
+
+- **Status**: \`[ ]\`
+- **Task Type**: \`code\`
+- **Wave**: \`1 (Track Dev)\`
+- **Depends On**: None.
+
+\`\`\`diff
+@@ -1,1 +1,2 @@
+++export const Part1 = true;
+\`\`\`
+
+### 2. \`[MODIFY]\` \`${secondPath}\`
+
+- **Status**: \`[ ]\`
+- **Task Type**: \`code\`
+- **Wave**: \`2 (Track Dev)\`
+- **Depends On**: ### 1.
+
+\`\`\`diff
+@@ -1,1 +1,2 @@
+++export const Part2 = true;
+\`\`\`
+`;
+        const result = validatePlan(crossWavePlan);
+        expect(result.valid).toBe(false);
+        expect(result.errors.some((e) => e.includes('Wave 1 and Wave 2 target the same file'))).toBe(true);
+    });
 });
```

### 4. `[MODIFY]` `test/skills/applyPlanStatusWaves.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có test cho phụ thuộc dạng `### N.` và diff chứa code fence.
- **Target Symbols / AST Seams**: `describe('parsePlanTasks Wave Extraction')`.
- **Invariants**: Giữ nguyên các ca hiện có.

> **Action**: Thêm ca chờ phụ thuộc và ca đọc đủ task.

**Test checklist**
- [x] Đã tái sử dụng fixture/helper hiện có.
- [x] Không lặp lại thiết lập dư thừa.
- [x] Test chỉ bao phủ hành vi lỗi cần vá.
- [x] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Dùng lại `sampleMultiWavePlan`.
- **Rejected alternative**: Tạo plan mẫu mới; lặp dữ liệu.

```diff
diff --git a/test/skills/applyPlanStatusWaves.test.ts b/test/skills/applyPlanStatusWaves.test.ts
index 8663509..51a75c9 100644
--- a/test/skills/applyPlanStatusWaves.test.ts
+++ b/test/skills/applyPlanStatusWaves.test.ts
@@ -127,4 +127,16 @@ describe('parsePlanTasks Wave Extraction', () => {
         expect(result.completed).toBe(1);
         expect(result.pending).toBe(0);
     });
+
+    it('should hold back tasks whose numbered dependency is not done', () => {
+        const pendingPlan = sampleMultiWavePlan.replace('`[x]`', '`[ ]`');
+        const result = parsePlanTasks(pendingPlan);
+        expect(result.nextWave.map((task) => task.filePath)).toEqual(['test/service.test.ts']);
+    });
+
+    it('should keep reading tasks after a diff that contains an indented code fence', () => {
+        const diffWithFence = '\n```diff\n@@ -1,2 +1,2 @@\n ```\n+new line\n```\n';
+        const result = parsePlanTasks(sampleMultiWavePlan.replace('\n### 2.', `${diffWithFence}\n### 2.`));
+        expect(result.total).toBe(3);
+    });
 });
```

### 5. `[MODIFY]` `assets/agents/hooks/lib/task-doc-validator.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 3.
- **Context**: Validator chỉ bắt trùng file trong cùng một wave.
- **Target Symbols / AST Seams**: `validateTaskBlocks`.
- **Invariants**: Áp dụng cho cả `plan.md` và `debug.md`.

> **Action**: Báo lỗi khi file nằm ở hai wave hoặc phụ thuộc trỏ tới wave sau.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Mở rộng vòng lặp có sẵn. Diff gồm cả phần Prettier định dạng lại file.
- **Rejected alternative**: Chỉ cảnh báo; agent có thể bỏ qua.

```diff
diff --git a/assets/agents/hooks/lib/task-doc-validator.mjs b/assets/agents/hooks/lib/task-doc-validator.mjs
index b225d32..c40f259 100644
--- a/assets/agents/hooks/lib/task-doc-validator.mjs
+++ b/assets/agents/hooks/lib/task-doc-validator.mjs
@@ -85,7 +85,9 @@ export function validateMermaidBlocks(content) {
             for (const nodeMatch of text.matchAll(/\b[A-Za-z0-9_]+\[([^\]"]+)\]/g)) {
                 const rawLabel = nodeMatch[1];
                 if (/[()&/:]/.test(rawLabel)) {
-                    errors.push(`Mermaid block #${num} (line ${line}): Unquoted node label with special chars "${rawLabel}" — wrap in double quotes`);
+                    errors.push(
+                        `Mermaid block #${num} (line ${line}): Unquoted node label with special chars "${rawLabel}" — wrap in double quotes`,
+                    );
                 }
             }
             const subgraphMatch = text.match(/^subgraph\s+(.+)$/);
@@ -148,7 +150,14 @@ function validateTaskBlocks(sFileContent, errors, warnings, requireTaskType) {
         return 0;
     }
 
-    const filesByWave = new Map();
+    const readWave = (block) => Number(block.match(/-\s*\*\*Wave\*\*:\s*`?(\d+)/i)?.[1] ?? 1);
+    const waveByOrder = new Map(
+        taskMatches.map((match, idx) => [
+            Number(match[0].match(/\d+/)[0]),
+            readWave(sFileContent.slice(match.index, taskMatches[idx + 1]?.index)),
+        ]),
+    );
+    const waveByFile = new Map();
     taskMatches.forEach((match, idx) => {
         const filePath = match[2].trim();
         const startIdx = match.index;
@@ -181,19 +190,35 @@ function validateTaskBlocks(sFileContent, errors, warnings, requireTaskType) {
             errors.push(`Task ${idx + 1} (${filePath}): Missing Git Unified Diff block`);
         }
 
-        if (!filesByWave.has(waveNum)) filesByWave.set(waveNum, new Set());
-        const waveFiles = filesByWave.get(waveNum);
-        if (waveFiles.has(filePath)) {
+        const fileKey = filePath.replace(/\\/g, '/').replace(/^\.\//, '');
+        const firstWave = waveByFile.get(fileKey);
+        if (firstWave === undefined) {
+            waveByFile.set(fileKey, waveNum);
+        } else if (firstWave === waveNum) {
             errors.push(`Task ${idx + 1} (${filePath}): Multiple tasks in Wave ${waveNum} target the same file`);
         } else {
-            waveFiles.add(filePath);
+            errors.push(
+                `Task ${idx + 1} (${filePath}): Wave ${firstWave} and Wave ${waveNum} target the same file; merge them into one task block`,
+            );
+        }
+
+        const dependsOn = singleBlock.match(/-\s*\*\*Depends On\*\*:\s*([^\r\n]+)/i)?.[1] ?? '';
+        for (const [, order] of dependsOn.matchAll(/###\s*(\d+)/g)) {
+            const dependencyWave = waveByOrder.get(Number(order));
+            if (dependencyWave > waveNum) {
+                errors.push(
+                    `Task ${idx + 1} (${filePath}): Wave dependency inversion - Wave ${waveNum} depends on task ${order} in Wave ${dependencyWave}`,
+                );
+            }
         }
 
         if (TEST_FILE_REGEX.test(filePath)) {
             const basePath = filePath.replace(/\.(test|spec)\./, '.').replace(/_test\./, '.');
             const codeTaskIdx = taskMatches.findIndex((m) => m[2].trim() === basePath);
             if (codeTaskIdx !== -1 && codeTaskIdx < idx) {
-                errors.push(`Task ${idx + 1} (${filePath}): Pragmatic TDD violation - test task must appear before code task '${basePath}'`);
+                errors.push(
+                    `Task ${idx + 1} (${filePath}): Pragmatic TDD violation - test task must appear before code task '${basePath}'`,
+                );
             }
         }
     });
@@ -215,9 +240,8 @@ export function validatePlanDoc(content) {
     if (sFileIndex === -1) errors.push('Missing ## Section 4 (or 2/3). File Changes');
     if (sTestIndex === -1) errors.push('Missing ## Section 3 (or 4). Test Cases & Verification Matrix');
 
-    const sFileContent = sFileIndex !== -1
-        ? (sTestIndex > sFileIndex ? content.slice(sFileIndex, sTestIndex) : content.slice(sFileIndex))
-        : '';
+    const sFileContent =
+        sFileIndex !== -1 ? (sTestIndex > sFileIndex ? content.slice(sFileIndex, sTestIndex) : content.slice(sFileIndex)) : '';
     const taskCount = sFileContent ? validateTaskBlocks(sFileContent, errors, warnings, true) : 0;
 
     const mermaidRes = validateMermaidBlocks(content);
@@ -241,9 +265,8 @@ export function validateDebugDoc(content) {
     if (s3Matches.length > 1) errors.push('Duplicate Section 3 heading detected in debug.md');
     else if (s3Matches.length === 0 && sTestIndex === -1) errors.push('Missing ## Section 3 (or 4). Test Cases & Verification Matrix');
 
-    const sFileContent = sFileIndex !== -1
-        ? (sTestIndex > sFileIndex ? content.slice(sFileIndex, sTestIndex) : content.slice(sFileIndex))
-        : '';
+    const sFileContent =
+        sFileIndex !== -1 ? (sTestIndex > sFileIndex ? content.slice(sFileIndex, sTestIndex) : content.slice(sFileIndex)) : '';
     const taskCount = sFileContent ? validateTaskBlocks(sFileContent, errors, warnings, false) : 0;
 
     const mermaidRes = validateMermaidBlocks(content);
```

### 6. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 4.
- **Context**: Code fence trong diff làm bộ đọc bỏ sót các task phía sau.
- **Target Symbols / AST Seams**: `stripFencedCodeBlocks`.
- **Invariants**: Vẫn hỗ trợ fence lồng nhau cùng mức thụt lề.

> **Action**: Chỉ đóng fence khi cùng mức thụt lề với fence mở.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Sửa một chỗ; cả ba script dùng chung hàm này.
- **Rejected alternative**: Sửa riêng trong từng script; trùng logic.

```diff
diff --git a/assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts b/assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts
index f4acb02..215e186 100644
--- a/assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts
+++ b/assets/agents/skills/only-one-apply/scripts/check-scope-alignment.ts
@@ -21,16 +21,17 @@ const normalizePath = (p: string): string => p.replace(/\\/g, '/').replace(/^\.\
 export function stripFencedCodeBlocks(content: string): string {
     const lines = content.split(/\r?\n/);
     const output: string[] = [];
-    let activeFence: string | null = null;
+    let activeFence: { indent: string; marker: string } | null = null;
     for (const line of lines) {
-        const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
+        const fenceMatch = line.match(/^(\s*)(`{3,}|~{3,})/);
         if (fenceMatch) {
-            const marker = fenceMatch[1][0];
+            const [indent, marker] = [fenceMatch[1], fenceMatch[2][0]];
             if (!activeFence) {
-                activeFence = marker;
+                activeFence = { indent, marker };
                 continue;
             }
-            if (activeFence === marker) {
+            // A diff context line prefixes its own fence with a space, so it must not close the outer fence.
+            if (activeFence.marker === marker && activeFence.indent === indent) {
                 activeFence = null;
                 continue;
             }
@@ -51,7 +52,10 @@ function hashFile(baseDir: string, relPath: string): string {
 }
 
 function baselinePath(baseDir: string, taskKey: string): string {
-    const key = createHash('sha256').update(`${resolve(baseDir)}::${taskKey}`).digest('hex').slice(0, 16);
+    const key = createHash('sha256')
+        .update(`${resolve(baseDir)}::${taskKey}`)
+        .digest('hex')
+        .slice(0, 16);
     const dir = join(tmpdir(), 'only-one-baselines');
     mkdirSync(dir, { recursive: true });
     return join(dir, `${key}.json`);
@@ -98,11 +102,7 @@ export function checkScopeAlignment(planContent: string, actualChangedFiles: str
         plannedSet.add(normalizePath(match[2]));
     }
 
-    const actualSet = new Set(
-        actualChangedFiles
-            .map(normalizePath)
-            .filter((p) => Boolean(p) && !p.startsWith('only-one/tasks/')),
-    );
+    const actualSet = new Set(actualChangedFiles.map(normalizePath).filter((p) => Boolean(p) && !p.startsWith('only-one/tasks/')));
 
     const plannedFiles = [...plannedSet];
     const unexpectedFiles = [...actualSet].filter((file) => !plannedSet.has(file));
@@ -133,14 +133,11 @@ if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename
 
     const planPath = args[0];
     if (!planPath || !existsSync(planPath)) {
-        console.error(
-            'Usage: npx tsx check-scope-alignment.ts <path-to-plan.md> [--baseline <taskKey>] | --capture-baseline <taskKey>',
-        );
+        console.error('Usage: npx tsx check-scope-alignment.ts <path-to-plan.md> [--baseline <taskKey>] | --capture-baseline <taskKey>');
         process.exit(1);
     }
     const baseIdx = args.indexOf('--baseline');
-    const effectiveChanged =
-        baseIdx !== -1 && args[baseIdx + 1] ? computeSessionDelta(process.cwd(), args[baseIdx + 1], changed) : changed;
+    const effectiveChanged = baseIdx !== -1 && args[baseIdx + 1] ? computeSessionDelta(process.cwd(), args[baseIdx + 1], changed) : changed;
     const result = checkScopeAlignment(readFileSync(planPath, 'utf8'), effectiveChanged);
     console.log(JSON.stringify(result, null, 2));
     if (!result.aligned) process.exit(1);
```

### 7. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/plan-status.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 4.
- **Context**: Phụ thuộc `### N.` bị bỏ qua, nên task được mở quá sớm.
- **Target Symbols / AST Seams**: `parsePlanTasks`.
- **Invariants**: Phụ thuộc ghi bằng đường dẫn vẫn hoạt động.

> **Action**: Nhận phụ thuộc theo số thứ tự task.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng trường `order` có sẵn.
- **Rejected alternative**: Bắt plan ghi đường dẫn; trái với template debug.

```diff
diff --git a/assets/agents/skills/only-one-apply/scripts/plan-status.ts b/assets/agents/skills/only-one-apply/scripts/plan-status.ts
index def7838..aaab07c 100644
--- a/assets/agents/skills/only-one-apply/scripts/plan-status.ts
+++ b/assets/agents/skills/only-one-apply/scripts/plan-status.ts
@@ -51,7 +51,7 @@ export function parsePlanTasks(content: string): PlanStatusResult {
 
         const waveMatch = blockContent.match(/-\s*\*\*Wave\*\*:\s*`?(\d+)(?:\s*\(([^)]+)\))?`?/i);
         const wave = waveMatch ? parseInt(waveMatch[1], 10) : 1;
-        const track = waveMatch && waveMatch[2] ? waveMatch[2].trim() : (testFileRegex.test(filePath) ? 'Track QA' : 'Track Dev');
+        const track = waveMatch && waveMatch[2] ? waveMatch[2].trim() : testFileRegex.test(filePath) ? 'Track QA' : 'Track Dev';
 
         const depMatch = blockContent.match(/-\s*\*\*Depends On\*\*:\s*`?([^`\r\n]+)`?/i);
         const dependsOn = depMatch ? depMatch[1].trim() : 'None';
@@ -70,7 +70,10 @@ export function parsePlanTasks(content: string): PlanStatusResult {
     const touchedFiles = new Set<string>();
 
     for (const task of pendingTasks) {
-        const hasUnmetDep = task.dependsOn !== 'None' && tasks.some((t) => task.dependsOn.includes(t.filePath) && t.status !== '[x]');
+        const dependencyOrders = [...task.dependsOn.matchAll(/###\s*(\d+)/g)].map((match) => Number(match[1]));
+        const hasUnmetDep = tasks.some(
+            (t) => t.status !== '[x]' && (dependencyOrders.includes(t.order) || task.dependsOn.includes(t.filePath)),
+        );
         if (!hasUnmetDep && !touchedFiles.has(task.filePath)) {
             nextWave.push(task);
             touchedFiles.add(task.filePath);
@@ -91,7 +94,7 @@ export function parsePlanTasks(content: string): PlanStatusResult {
         const devTasks = waveTasks.filter((t) => !qaTasks.includes(t));
         const isDone = waveTasks.every((t) => t.status === '[x]');
         const isInProgress = waveTasks.some((t) => t.status === '[/]' || t.status === '[x]') && !isDone;
-        const status = isDone ? 'completed' : (isInProgress ? 'in-progress' : 'pending');
+        const status = isDone ? 'completed' : isInProgress ? 'in-progress' : 'pending';
         waves.push({ wave: wNum, tasks: waveTasks, qaTasks, devTasks, status });
     });
 
```

### 8. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/lint-gate.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: Cổng chỉ chạy ESLint.
- **Target Symbols / AST Seams**: `runToolGate`, `runLintGate`, `runFormatGate`, `resolveBin`.
- **Invariants**: Cổng chỉ đọc, không ghi file; giữ nguyên chữ ký `runLintGate`.

> **Action**: Tách phần chạy công cụ dùng chung và thêm cổng `prettier --check`.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng lại toàn bộ logic của `runLintGate` cho Prettier.
- **Rejected alternative**: Viết `format-gate.ts` riêng; trùng logic tìm cấu hình.

```diff
diff --git a/assets/agents/skills/only-one-apply/scripts/lint-gate.ts b/assets/agents/skills/only-one-apply/scripts/lint-gate.ts
index 171ec97..fd913e7 100644
--- a/assets/agents/skills/only-one-apply/scripts/lint-gate.ts
+++ b/assets/agents/skills/only-one-apply/scripts/lint-gate.ts
@@ -1,5 +1,5 @@
 import { execFileSync, spawnSync } from 'node:child_process';
-import { existsSync, readdirSync } from 'node:fs';
+import { existsSync, readdirSync, readFileSync } from 'node:fs';
 import { basename, dirname, join, relative, resolve } from 'node:path';
 import { createRequire } from 'node:module';
 
@@ -12,12 +12,19 @@ export interface LintGateResult {
 const LINTABLE_FILE = /\.[cm]?[jt]sx?$/;
 const INDEX_FILE = /^index\.[jt]sx?$/;
 const ESLINT_CONFIG = /^(eslint\.config\.[cm]?[jt]s|\.eslintrc(\..+)?)$/;
+const PRETTIER_CONFIG = /^(prettier\.config\.[cm]?[jt]s|\.prettierrc(\..+)?)$/;
 
-function findConfigDir(baseDir: string, file: string): string | null {
+type ConfigMatcher = (dir: string, entry: string) => boolean;
+
+const isEslintConfig: ConfigMatcher = (_dir, entry) => ESLINT_CONFIG.test(entry);
+const isPrettierConfig: ConfigMatcher = (dir, entry) =>
+    PRETTIER_CONFIG.test(entry) || (entry === 'package.json' && 'prettier' in JSON.parse(readFileSync(join(dir, entry), 'utf8')));
+
+function findConfigDir(baseDir: string, file: string, isConfig: ConfigMatcher): string | null {
     const root = resolve(baseDir);
     let dir = dirname(resolve(root, file));
     while (true) {
-        if (readdirSync(dir).some((entry) => ESLINT_CONFIG.test(entry))) return dir;
+        if (readdirSync(dir).some((entry) => isConfig(dir, entry))) return dir;
         const parent = dirname(dir);
         if (dir === root || parent === dir) return null;
         dir = parent;
@@ -41,11 +48,17 @@ export function isLintCompanion(baseDir: string, file: string, plannedFiles: str
     );
 }
 
-export function runLintGate(baseDir: string, changedFiles: string[]): LintGateResult {
+function resolveBin(configDir: string, tool: string): string {
+    const packagePath = createRequire(join(configDir, 'package.json')).resolve(`${tool}/package.json`);
+    const { bin } = JSON.parse(readFileSync(packagePath, 'utf8')) as { bin: string | Record<string, string> };
+    return join(dirname(packagePath), typeof bin === 'string' ? bin : bin[tool]);
+}
+
+function runToolGate(baseDir: string, changedFiles: string[], tool: string, flags: string[], isConfig: ConfigMatcher): LintGateResult {
     const filesByConfig = new Map<string, string[]>();
     for (const file of changedFiles) {
         if (!LINTABLE_FILE.test(file) || !existsSync(resolve(baseDir, file))) continue;
-        const configDir = findConfigDir(baseDir, file);
+        const configDir = findConfigDir(baseDir, file, isConfig);
         if (configDir) filesByConfig.set(configDir, [...(filesByConfig.get(configDir) ?? []), file]);
     }
 
@@ -55,9 +68,8 @@ export function runLintGate(baseDir: string, changedFiles: string[]): LintGateRe
     const failures: string[] = [];
     for (const [configDir, group] of filesByConfig) {
         try {
-            const eslintPackage = createRequire(join(configDir, 'package.json')).resolve('eslint/package.json');
             const targets = group.map((file) => relative(configDir, resolve(baseDir, file)));
-            const run = spawnSync(process.execPath, [join(dirname(eslintPackage), 'bin/eslint.js'), ...targets], {
+            const run = spawnSync(process.execPath, [resolveBin(configDir, tool), ...flags, ...targets], {
                 cwd: configDir,
                 encoding: 'utf8',
             });
@@ -68,3 +80,9 @@ export function runLintGate(baseDir: string, changedFiles: string[]): LintGateRe
     }
     return { status: failures.length === 0 ? 'PASS' : 'FAIL', files, output: failures.join('\n') };
 }
+
+export const runLintGate = (baseDir: string, changedFiles: string[]): LintGateResult =>
+    runToolGate(baseDir, changedFiles, 'eslint', [], isEslintConfig);
+
+export const runFormatGate = (baseDir: string, changedFiles: string[]): LintGateResult =>
+    runToolGate(baseDir, changedFiles, 'prettier', ['--check'], isPrettierConfig);
```

### 9. `[MODIFY]` `assets/agents/skills/only-one-apply/scripts/close-out.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 8.
- **Context**: Close-out báo đạt dù Prettier còn lỗi.
- **Target Symbols / AST Seams**: `runCloseOutGate`.
- **Invariants**: Lỗi ở một trong hai cổng đều chặn chốt task.

> **Action**: Gọi cả hai cổng, gộp lỗi và ghi kết quả vào `evidence.md`.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng lại `runtimeSanityChecks` để ghi bằng chứng.
- **Rejected alternative**: Dừng ở lỗi ESLint đầu tiên; agent phải chạy lại nhiều vòng.

```diff
diff --git a/assets/agents/skills/only-one-apply/scripts/close-out.ts b/assets/agents/skills/only-one-apply/scripts/close-out.ts
index 705cd11..d45d24b 100644
--- a/assets/agents/skills/only-one-apply/scripts/close-out.ts
+++ b/assets/agents/skills/only-one-apply/scripts/close-out.ts
@@ -8,7 +8,7 @@ import { loadLatestSessionMetrics } from '../../../hooks/lib/hook-core.mjs';
 import type { ConceptCriterion, ImageArtifact, RuntimeSanityCheck, TokenUsageSummary } from './aggregate-evidence.js';
 import { extractPlannedTestsFromPlan, resolveTaskDir, saveEvidenceDoc } from './aggregate-evidence.js';
 import { checkScopeAlignment, clearBaselineSnapshot, computeSessionDelta } from './check-scope-alignment.js';
-import { isLintCompanion, runLintGate } from './lint-gate.js';
+import { isLintCompanion, runFormatGate, runLintGate } from './lint-gate.js';
 import { recordTaskImprovement } from './record-improvement.js';
 
 export interface HookSessionMetrics {
@@ -342,10 +342,15 @@ export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
     }
 
     const lint = runLintGate(baseDir, changedFiles);
-    if (lint.status === 'FAIL') {
+    const format = runFormatGate(baseDir, changedFiles);
+    if (lint.status === 'FAIL' || format.status === 'FAIL') {
+        const errors = [
+            lint.status === 'FAIL' ? `Lint Gate: ESLint chưa đạt trên file đã sửa:\n${lint.output}` : '',
+            format.status === 'FAIL' ? `Format Gate: Prettier chưa đạt trên file đã sửa:\n${format.output}` : '',
+        ];
         return {
             ok: false,
-            error: `Lint Gate: ESLint chưa đạt trên file đã sửa:\n${lint.output}`,
+            error: errors.filter(Boolean).join('\n'),
             resolvedTaskDir: resolved.taskDir,
             folderName: resolved.folderName,
             slug: resolved.slug,
@@ -355,10 +360,18 @@ export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
             planUpdated: false,
         };
     }
-    const lintChecks: RuntimeSanityCheck[] =
-        lint.status === 'PASS'
-            ? [{ command: `eslint ${lint.files.join(' ')}`, exitCode: 0, outputSnippet: 'No ESLint errors', status: 'PASS' }]
-            : [];
+    const lintChecks: RuntimeSanityCheck[] = [];
+    if (lint.status === 'PASS') {
+        lintChecks.push({ command: `eslint ${lint.files.join(' ')}`, exitCode: 0, outputSnippet: 'No ESLint errors', status: 'PASS' });
+    }
+    if (format.status === 'PASS') {
+        lintChecks.push({
+            command: `prettier --check ${format.files.join(' ')}`,
+            exitCode: 0,
+            outputSnippet: 'All files formatted',
+            status: 'PASS',
+        });
+    }
 
     const plannedTestCases = extractPlannedTestsFromPlan(planPath);
     const evidenceLink = saveEvidenceDoc(
```

### 10. `[MODIFY]` `assets/agents/hooks/pre-tool-dispatcher.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 2.
- **Context**: Hook chặn nhầm file chưa sửa và bỏ lọt `npm run lint -- --fix`.
- **Target Symbols / AST Seams**: `BULK_REWRITE_REGEX`, `targetsOnlyUneditedFiles`, `rewritesEditedFile`.
- **Invariants**: Chỉ chặn trong Antigravity; lệnh không phân tích được vẫn bị chặn.

> **Action**: Thu hẹp phạm vi chặn, bịt lệnh lọt và hướng dẫn cách sửa Prettier.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Mở rộng regex và hàm có sẵn. Diff gồm cả phần Prettier định dạng lại file này.
- **Rejected alternative**: Xóa danh sách file ở sự kiện `Stop`; nội dung trong IDE vẫn có thể chưa lưu.

```diff
diff --git a/assets/agents/hooks/pre-tool-dispatcher.mjs b/assets/agents/hooks/pre-tool-dispatcher.mjs
index 720641e..7dbf307 100644
--- a/assets/agents/hooks/pre-tool-dispatcher.mjs
+++ b/assets/agents/hooks/pre-tool-dispatcher.mjs
@@ -15,18 +15,43 @@ import {
 import { saveSessionCheckpoint, shouldSuggestPlanToConceptCompact } from './lib/session-memory.mjs';
 import { validateTaskDocByPath } from './lib/task-doc-validator.mjs';
 
-const SECRET_REGEX = /(sk-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16}|postgres:\/\/[^:\s]+:[^@\s]+@|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY)/;
-const PROTECTED_CONFIG_REGEX = /(\.agents\/hooks|\.claude\/hooks|\.gemini\/(config\/)?hooks|\.claude\/settings\.json|hooks\.json|eslint\.config\.|\.prettierrc)/i;
+const SECRET_REGEX =
+    /(sk-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16}|postgres:\/\/[^:\s]+:[^@\s]+@|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY)/;
+const PROTECTED_CONFIG_REGEX =
+    /(\.agents\/hooks|\.claude\/hooks|\.gemini\/(config\/)?hooks|\.claude\/settings\.json|hooks\.json|eslint\.config\.|\.prettierrc)/i;
 const HEAVY_CMD_REGEX = /\b(npm run build|npm run lint|npm run format:check|tsc\s+--noEmit)\b/i;
-const DESTRUCTIVE_SHELL_REGEX = /(\bgit\s+push\b[^\n]*(--force|-f)\b[^\n]*\b(main|master|production)\b|\bgit\s+reset\s+--hard\b|\brm\s+-[a-z]*r[a-z]*f\s+(\/|\.|~|\*)(\s|$)|\bRemove-Item\b[^\n]*-Recurse[^\n]*-Force[^\n]*([A-Za-z]:\\(\s|$)|\/(\s|$)))/i;
-const BULK_REWRITE_REGEX = /(\beslint\b[^\n|;&]*\s--fix(?=\s|$)|\bprettier\b[^\n|;&]*\s(--write|-w)(?=\s|$)|\b(npm|pnpm|yarn)\s+(run\s+)?(lint:fix|format|prettier|prettier:write)(?=\s|$|[;&|]))/i;
+const DESTRUCTIVE_SHELL_REGEX =
+    /(\bgit\s+push\b[^\n]*(--force|-f)\b[^\n]*\b(main|master|production)\b|\bgit\s+reset\s+--hard\b|\brm\s+-[a-z]*r[a-z]*f\s+(\/|\.|~|\*)(\s|$)|\bRemove-Item\b[^\n]*-Recurse[^\n]*-Force[^\n]*([A-Za-z]:\\(\s|$)|\/(\s|$)))/i;
+const BULK_REWRITE_REGEX =
+    /(\beslint\b[^\n|;&]*\s--fix(?=\s|$)|\bprettier\b[^\n|;&]*\s(--write|-w)(?=\s|$)|\b(npm|pnpm|yarn)\s+(run\s+)?(lint:fix|format|prettier|prettier:write)(?=\s|$|[;&|])|\b(npm|pnpm|yarn)\s+(run\s+)?lint\b[^\n|;&]*\s--fix(?=\s|$))/i;
+const DIRECT_REWRITE_REGEX = /^(?:npx\s+)?(?:eslint|prettier)\s+(.+)$/i;
+const REWRITE_FLAGS = new Set(['--fix', '--write', '-w']);
+const SOURCE_FILE_REGEX = /^[^*?{}$`]+\.[a-z]+$/i;
 const SCRIPT_WRITE_REGEX = /(\bsed\s+-i|\bperl\s+-[a-z]*i|writeFileSync|write_text|\bopen\([^)]*['"][wa]['"])/i;
 const CONVENTIONAL_MSG_REGEX = /^(feat|fix|refactor|docs|test|chore|perf|ci|build|style)(\([^)]+\))?!?:\s+.+/;
-const ALLOWED_DOC_REGEX = /(^|\/)(only-one\/(tasks|archives|rules)\/|docs\/|README\.md$|CHANGELOG\.md$|CONTRIBUTING\.md$|LICENSE(\.md)?$|SKILL\.md$|CONTEXT\.md$|CLAUDE\.md$|AGENTS\.md$)/i;
+const ALLOWED_DOC_REGEX =
+    /(^|\/)(only-one\/(tasks|archives|rules)\/|docs\/|README\.md$|CHANGELOG\.md$|CONTRIBUTING\.md$|LICENSE(\.md)?$|SKILL\.md$|CONTEXT\.md$|CLAUDE\.md$|AGENTS\.md$)/i;
+
+// Only a direct eslint/prettier call that lists plain files can be proven safe; anything else stays blocked.
+function targetsOnlyUneditedFiles(command, editedFiles, cwd) {
+    if (/(^|[\s;&|])cd\s/.test(command)) return false;
+    const edited = new Set(editedFiles.map((file) => normalizePath(resolve(cwd, file))));
+    const segments = command.split(/&&|\|\||[;|\n]/).map((part) => part.trim());
+    return segments
+        .filter((segment) => BULK_REWRITE_REGEX.test(segment))
+        .every((segment) => {
+            const args = (segment.match(DIRECT_REWRITE_REGEX)?.[1] ?? '').split(/\s+/).map((arg) => arg.replace(/^["']|["']$/g, ''));
+            const targets = args.filter((arg) => !REWRITE_FLAGS.has(arg));
+            return (
+                targets.length > 0 &&
+                targets.every((arg) => !arg.startsWith('-') && SOURCE_FILE_REGEX.test(arg) && !edited.has(normalizePath(resolve(cwd, arg))))
+            );
+        });
+}
 
 function rewritesEditedFile(command, editedFiles, cwd) {
     if (editedFiles.length === 0) return false;
-    if (BULK_REWRITE_REGEX.test(command)) return true;
+    if (BULK_REWRITE_REGEX.test(command) && !targetsOnlyUneditedFiles(command, editedFiles, cwd)) return true;
     if (!SCRIPT_WRITE_REGEX.test(command)) return false;
     const root = `${normalizePath(resolve(cwd))}/`;
     return editedFiles.some((file) => command.includes(normalizePath(file).replace(root, '')));
@@ -57,7 +82,10 @@ function checkStagedTaskCloseOut(cwd) {
             encoding: 'utf8',
             stdio: ['ignore', 'pipe', 'ignore'],
         });
-        stagedFiles = out.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
+        stagedFiles = out
+            .split(/\r?\n/)
+            .map((line) => line.trim())
+            .filter(Boolean);
     } catch {
         return null;
     }
@@ -93,14 +121,24 @@ export function evaluatePreToolUse(event, options = {}) {
     // 1. pre:no-secrets (minimal+, fail-closed)
     if ((event.tool === 'Write' || event.tool === 'Edit') && isHookEnabled('pre:no-secrets', 'minimal', env)) {
         if (SECRET_REGEX.test(event.content)) {
-            return { decision: 'deny', blockedBy: 'pre:no-secrets', reason: '🛑 [pre:no-secrets] Phát hiện secret/token hardcode. Hãy dùng biến môi trường.', warnings };
+            return {
+                decision: 'deny',
+                blockedBy: 'pre:no-secrets',
+                reason: '🛑 [pre:no-secrets] Phát hiện secret/token hardcode. Hãy dùng biến môi trường.',
+                warnings,
+            };
         }
     }
 
     // 2. pre:protect-configs (minimal+, fail-closed)
     if ((event.tool === 'Write' || event.tool === 'Edit') && isHookEnabled('pre:protect-configs', 'minimal', env)) {
         if (PROTECTED_CONFIG_REGEX.test(normFile)) {
-            return { decision: 'deny', blockedBy: 'pre:protect-configs', reason: `🛑 [pre:protect-configs] Không được phép tự ý chỉnh sửa cấu hình nhạy cảm: ${event.filePath}`, warnings };
+            return {
+                decision: 'deny',
+                blockedBy: 'pre:protect-configs',
+                reason: `🛑 [pre:protect-configs] Không được phép tự ý chỉnh sửa cấu hình nhạy cảm: ${event.filePath}`,
+                warnings,
+            };
         }
     }
 
@@ -108,7 +146,10 @@ export function evaluatePreToolUse(event, options = {}) {
     if ((event.tool === 'Write' || event.tool === 'Edit') && isHookEnabled('pre:validate-task-doc', 'minimal', env)) {
         const docCheck = validateTaskDocByPath(normFile, event.content, { isPartialEdit: event.tool === 'Edit' });
         if (docCheck.checked && !docCheck.valid) {
-            const preview = docCheck.errors.slice(0, 5).map((err) => `- ${err}`).join('\n');
+            const preview = docCheck.errors
+                .slice(0, 5)
+                .map((err) => `- ${err}`)
+                .join('\n');
             const extra = docCheck.errors.length > 5 ? `\n- ... (+${docCheck.errors.length - 5} lỗi khác)` : '';
             return {
                 decision: 'deny',
@@ -122,7 +163,12 @@ export function evaluatePreToolUse(event, options = {}) {
     // 3. pre:block-heavy-planning (minimal+, fail-closed)
     if ((event.tool === 'Bash' || event.tool === 'PowerShell') && isHookEnabled('pre:block-heavy-planning', 'minimal', env)) {
         if (HEAVY_CMD_REGEX.test(event.command) && isInPlanningPhase(cwd)) {
-            return { decision: 'deny', blockedBy: 'pre:block-heavy-planning', reason: `🛑 [pre:block-heavy-planning] Chặn lệnh nặng '${event.command}' trong pha lập kế hoạch.`, warnings };
+            return {
+                decision: 'deny',
+                blockedBy: 'pre:block-heavy-planning',
+                reason: `🛑 [pre:block-heavy-planning] Chặn lệnh nặng '${event.command}' trong pha lập kế hoạch.`,
+                warnings,
+            };
         }
     }
 
@@ -130,11 +176,21 @@ export function evaluatePreToolUse(event, options = {}) {
     if ((event.tool === 'Bash' || event.tool === 'PowerShell') && isHookEnabled('pre:pre-commit-quality', 'minimal', env)) {
         if (/\bgit\s+commit\b/i.test(event.command)) {
             if (/(^|\s)(--no-verify|-n)(\s|$)/.test(event.command)) {
-                return { decision: 'deny', blockedBy: 'pre:pre-commit-quality', reason: '🛑 [pre:pre-commit-quality] Cấm dùng --no-verify để lách kiểm tra chất lượng.', warnings };
+                return {
+                    decision: 'deny',
+                    blockedBy: 'pre:pre-commit-quality',
+                    reason: '🛑 [pre:pre-commit-quality] Cấm dùng --no-verify để lách kiểm tra chất lượng.',
+                    warnings,
+                };
             }
             const msgMatch = event.command.match(/-m\s+["']([^"']+)["']/);
             if (msgMatch && !CONVENTIONAL_MSG_REGEX.test(msgMatch[1].trim())) {
-                return { decision: 'deny', blockedBy: 'pre:pre-commit-quality', reason: `🛑 [pre:pre-commit-quality] Commit message không đúng chuẩn Conventional Commits: "${msgMatch[1]}"`, warnings };
+                return {
+                    decision: 'deny',
+                    blockedBy: 'pre:pre-commit-quality',
+                    reason: `🛑 [pre:pre-commit-quality] Commit message không đúng chuẩn Conventional Commits: "${msgMatch[1]}"`,
+                    warnings,
+                };
             }
             const closeOutError = checkStagedTaskCloseOut(cwd);
             if (closeOutError) {
@@ -146,7 +202,12 @@ export function evaluatePreToolUse(event, options = {}) {
     // 5. pre:destructive-shell (minimal+, fail-closed)
     if ((event.tool === 'Bash' || event.tool === 'PowerShell') && isHookEnabled('pre:destructive-shell', 'minimal', env)) {
         if (DESTRUCTIVE_SHELL_REGEX.test(event.command)) {
-            return { decision: 'deny', blockedBy: 'pre:destructive-shell', reason: `🛑 [pre:destructive-shell] Chặn lệnh phá hủy nguy hiểm: ${event.command}`, warnings };
+            return {
+                decision: 'deny',
+                blockedBy: 'pre:destructive-shell',
+                reason: `🛑 [pre:destructive-shell] Chặn lệnh phá hủy nguy hiểm: ${event.command}`,
+                warnings,
+            };
         }
     }
 
@@ -156,7 +217,7 @@ export function evaluatePreToolUse(event, options = {}) {
             return {
                 decision: 'deny',
                 blockedBy: 'pre:ide-buffer-shield',
-                reason: '🛑 [pre:ide-buffer-shield] Lệnh này ghi đè file đang mở trong IDE và gây xung đột khi lưu. Hãy xem lỗi bằng `npx eslint <file>` hoặc `npx eslint --fix-dry-run --format json <file>`, rồi sửa qua edit_file.',
+                reason: '🛑 [pre:ide-buffer-shield] Lệnh này ghi đè file đang mở trong IDE và gây xung đột khi lưu. Hãy lấy bản sửa bằng `npx eslint --fix-dry-run --format json <file>` và `npx prettier <file> | diff -u <file> -`, rồi áp dụng qua edit_file.',
                 warnings,
             };
         }
@@ -169,7 +230,12 @@ export function evaluatePreToolUse(event, options = {}) {
             const readSet = new Set((state.readFiles || []).map((f) => normalizePath(resolve(cwd, f))));
             const targetNorm = normalizePath(absTarget);
             if (!readSet.has(targetNorm) && event.content.trim().length > 0) {
-                return { decision: 'deny', blockedBy: 'pre:gateguard-read-before-edit', reason: `🛑 [pre:gateguard-read-before-edit] Hãy đọc hoặc tìm kiếm '${basename(absTarget)}' trước khi sửa để tránh sửa mù.`, warnings };
+                return {
+                    decision: 'deny',
+                    blockedBy: 'pre:gateguard-read-before-edit',
+                    reason: `🛑 [pre:gateguard-read-before-edit] Hãy đọc hoặc tìm kiếm '${basename(absTarget)}' trước khi sửa để tránh sửa mù.`,
+                    warnings,
+                };
             }
         }
     }
@@ -177,7 +243,9 @@ export function evaluatePreToolUse(event, options = {}) {
     // 7. pre:doc-file-warning (standard+, fail-open)
     if (event.tool === 'Write' && /\.md$/i.test(normFile) && isHookEnabled('pre:doc-file-warning', 'standard', env)) {
         if (!ALLOWED_DOC_REGEX.test(normFile)) {
-            warnings.push(`⚠️ [pre:doc-file-warning] Tệp Markdown '${event.filePath}' nằm ngoài vùng tài liệu chuẩn (only-one/tasks/, archives/, README).`);
+            warnings.push(
+                `⚠️ [pre:doc-file-warning] Tệp Markdown '${event.filePath}' nằm ngoài vùng tài liệu chuẩn (only-one/tasks/, archives/, README).`,
+            );
         }
     }
 
@@ -209,14 +277,20 @@ async function main() {
     const ideHint = process.argv.includes('--ide') ? process.argv[process.argv.indexOf('--ide') + 1] : undefined;
     const { raw, truncated } = await readBoundedStdin(process.stdin);
     if (truncated || !raw.trim()) {
-        emitHookOutcome(ideHint || 'claude', { decision: 'deny', reason: '🛑 [only-one-hook] Stdin rỗng hoặc vượt giới hạn an toàn (fail-closed).' });
+        emitHookOutcome(ideHint || 'claude', {
+            decision: 'deny',
+            reason: '🛑 [only-one-hook] Stdin rỗng hoặc vượt giới hạn an toàn (fail-closed).',
+        });
         return;
     }
     try {
         const event = normalizeHookPayload(JSON.parse(raw), ideHint);
         emitHookOutcome(event.ide, evaluatePreToolUse(event));
     } catch (error) {
-        emitHookOutcome(ideHint || 'claude', { decision: 'deny', reason: `🛑 [only-one-hook] Lỗi phân tích payload (fail-closed): ${error.message}` });
+        emitHookOutcome(ideHint || 'claude', {
+            decision: 'deny',
+            reason: `🛑 [only-one-hook] Lỗi phân tích payload (fail-closed): ${error.message}`,
+        });
     }
 }
 
```

### 11. `[MODIFY]` `assets/agents/hooks/hooks.metadata.json`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 5., ### 10.
- **Context**: Nội dung hook thay đổi.
- **Target Symbols / AST Seams**: `version`.
- **Invariants**: Giữ nguyên danh sách hook ID.

> **Action**: Tăng phiên bản hook lên `1.3.1`.

```diff
diff --git a/assets/agents/hooks/hooks.metadata.json b/assets/agents/hooks/hooks.metadata.json
index f61a2b9..bd9164d 100644
--- a/assets/agents/hooks/hooks.metadata.json
+++ b/assets/agents/hooks/hooks.metadata.json
@@ -1,5 +1,5 @@
 {
-  "version": "1.3.0",
+  "version": "1.3.1",
   "managedMarkers": ["pre-tool-dispatcher.mjs", "post-stop-dispatcher.mjs"],
   "hooks": [
     { "id": "pre:no-secrets", "event": "PreToolUse", "profile": "minimal", "mode": "fail-closed" },
```

### 12. `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 9.
- **Context**: Bước lint không nhắc Prettier và không ghi rõ là bắt buộc.
- **Target Symbols / AST Seams**: Step 4 mục 5, Step 5 mục 3.
- **Invariants**: Antigravity vẫn chỉ ghi file qua `edit_file`.

> **Action**: Bắt buộc tự sửa ESLint, Prettier giao mỗi file cho một agent và cấm tự commit.

```diff
diff --git a/assets/agents/skills/only-one-apply/SKILL.md b/assets/agents/skills/only-one-apply/SKILL.md
index bdf18e4..87dea66 100644
--- a/assets/agents/skills/only-one-apply/SKILL.md
+++ b/assets/agents/skills/only-one-apply/SKILL.md
@@ -39 +39 @@ This skill executes an approved plan, debug document, or review finding set with
-- **`scripts/close-out.ts`**: Cổng chốt nhiệm vụ Fail-Closed (kiểm tra scope, chạy ESLint trên file đã sửa, đo token Hybrid, sinh `evidence.md`, ghi có điều kiện `improvements.md`, cập nhật `plan.md` giữ nguyên EOL).
+- **`scripts/close-out.ts`**: Cổng chốt nhiệm vụ Fail-Closed (kiểm tra scope, chạy ESLint và `prettier --check` trên file đã sửa, đo token Hybrid, sinh `evidence.md`, ghi có điều kiện `improvements.md`, cập nhật `plan.md` giữ nguyên EOL).
@@ -185 +185,2 @@ For `review.md`:
-     - **Disjoint File Invariant**: Tasks in the same wave MUST target distinct files. If two independent tasks modify the same file, assign them to sequential sub-waves.
+     - **Disjoint File Invariant**: Each file belongs to exactly one task block and one wave. If two tasks change the same file, merge them into one block before execution.
+     - **Single-Owner Invariant**: Assign each file to one Sub-agent. A Sub-agent edits only its assigned files.
@@ -211,3 +212,5 @@ Main Agent directly executes task blocks in sequence adhering strictly to `Depen
-5. **Lint Self-Healing (Tối đa 3 lần thử)**:
-   - Sau khi test Green, nếu repo có cấu hình ESLint: chạy `npx eslint <changed-files>` trên các file đã sửa trong phiên.
-   - Trong Antigravity: lấy bản sửa bằng `npx eslint --fix-dry-run --format json <file>`, rồi áp dụng qua `edit_file`.
+5. **Lint & Format Self-Healing (Bắt buộc, tối đa 3 lần thử)**:
+   - Sau khi sửa xong file và test Green: tự chạy bước này, không hỏi người dùng.
+   - Chạy `npx eslint <changed-files>` và `npx prettier --check <changed-files>`; bỏ qua công cụ repo không cấu hình.
+   - Trong Antigravity, sửa ESLint trước: lấy bản sửa bằng `npx eslint --fix-dry-run --format json <file>`, rồi áp dụng qua `edit_file`.
+   - Sau đó sửa Prettier: lấy diff bằng `npx prettier <file> | diff -u <file> -`, rồi áp dụng qua `edit_file`.
@@ -215 +218,2 @@ Main Agent directly executes task blocks in sequence adhering strictly to `Depen
-   - Ở công cụ khác: được chạy `npx eslint --fix <changed-files>`.
+   - Ở công cụ khác: chạy `npx eslint --fix <changed-files>`, rồi `npx prettier --write <changed-files>`.
+   - Chạy lại cả hai lệnh kiểm tra; chỉ đi tiếp khi cả hai trả về exit code 0.
@@ -249 +253 @@ Main Agent directly executes task blocks in sequence adhering strictly to `Depen
-   - BẮT BUỘC chạy `scripts/close-out.ts` trước khi in Walkthrough để kiểm tra scope, chạy ESLint, đo token Hybrid (`exact` / `~est`), sinh `evidence.md`, chỉ tạo `improvements.md` khi có retry/ma sát, và trả về `planPatch`.
+   - BẮT BUỘC chạy `scripts/close-out.ts` trước khi in Walkthrough để kiểm tra scope, chạy ESLint và Prettier, đo token Hybrid (`exact` / `~est`), sinh `evidence.md`, chỉ tạo `improvements.md` khi có retry/ma sát, và trả về `planPatch`.
@@ -272,0 +277 @@ Main Agent directly executes task blocks in sequence adhering strictly to `Depen
+     - Cấm tự chạy `git add`, `git commit` hoặc `git push`. Chỉ báo code đã sẵn sàng để người dùng tự commit.
```

### 13. `[MODIFY]` `assets/agents/skills/only-one-plan/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: None.
- **Context**: Plan không yêu cầu đọc cấu hình lint và Prettier.
- **Target Symbols / AST Seams**: Step 3 (Pre-Diff Compliance Gate).
- **Invariants**: Plan vẫn không chạy lint (`WF-001`).

> **Action**: Yêu cầu viết diff theo cấu hình của repo và cấm một file nằm ở hai wave.

```diff
diff --git a/assets/agents/skills/only-one-plan/SKILL.md b/assets/agents/skills/only-one-plan/SKILL.md
index 9c5aa88..b25dfea 100644
--- a/assets/agents/skills/only-one-plan/SKILL.md
+++ b/assets/agents/skills/only-one-plan/SKILL.md
@@ -108,6 +108,8 @@ Do NOT bulk-load all rules, skills, and archives blindly (avoids context polluti
    - Record the first sufficient decision rung, reuse target, or evidence-backed reason for new code.
    - **Activate `sparring-partner`**: Challenge proposed file diffs for unnecessary complexity, speculative abstraction, or unhandled failure modes.
    - Safety and acceptance criteria override minimization.
+   - **Lint & Format Compliance**: Read the ESLint and Prettier configs that govern each target file. Write every diff to match them.
+   - Add `npx eslint <planned-files>` and `npx prettier --check <planned-files>` to the Section 3 commands when the repo configures them. Never run them during planning.
    - 🛑 **Zero-Tolerance Anti-Agent-Drift**: All proposed code changes in `plan.md` must be 100% compliant with the project's loaded skills and repository negative rules.
 
 ---
@@ -199,7 +201,7 @@ Use the canonical 4-section template in `assets/plan-template.md` and verify out
 - **Enforce 80% ASD-STE100 & Karpathy Surgical Discipline**: Restrict task block instructions to <= 20 words, context to <= 25 words, prohibit passive voice, eliminate prose filler, and ensure strict surgical code changes.
 - **Enforce Mandatory Multi-Module Visual Diagrams**: When changes touch >= 2 modules or async pipelines, provide a Mermaid/ASCII interaction diagram at the top of Section 4 before file blocks.
 - **🛑 Anti-Current-State-Duplication**: Never recreate Current State or high-level solution narratives in `plan.md`; `concept.md` is their authoritative Single Source of Truth when present.
-- **🛑 Machine-Readable Task Block Contract**: One Section 4 block equals one changed file. Preserve exact heading format and mandatory metadata labels.
+- **🛑 Machine-Readable Task Block Contract**: One Section 4 block equals one changed file. Never list the same file in two blocks or two waves. Preserve exact heading format and mandatory metadata labels.
 - **🛑 Mandatory File-Centric Research & Compliance Gate**: Always identify target files first, then selectively load matching IDE framework skills and `only-one` rules/archives. Proposed diffs must comply 100% with loaded skills and rules.
 - **🛑 Strict Single-Document Invariant (Zero IDE Plan Artifacts)**: Only produce the canonical `only-one/tasks/<slug>/plan.md`. Never generate duplicate IDE internal plan files (e.g. `implementation_plan.md`).
 - **Enforce Reuse-First Invariant**: Always identify and declare reused existing utilities/helpers in Section 4; never propose reinventing existing functions.
```

### 14. `[MODIFY]` `assets/agents/skills/only-one-plan/assets/plan-template.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 13.
- **Context**: Template chưa có lệnh lint và Prettier.
- **Target Symbols / AST Seams**: `Automated Test Execution Commands`.
- **Invariants**: Giữ nguyên cấu trúc 4 section.

> **Action**: Thêm hai lệnh kiểm tra vào Section 3.

```diff
diff --git a/assets/agents/skills/only-one-plan/assets/plan-template.md b/assets/agents/skills/only-one-plan/assets/plan-template.md
index e48c0ce..f6104c1 100644
--- a/assets/agents/skills/only-one-plan/assets/plan-template.md
+++ b/assets/agents/skills/only-one-plan/assets/plan-template.md
@@ -65,6 +65,8 @@ flowchart LR
 
 ### Automated Test Execution Commands
 - `<Test execution commands for full suite or specific modules>`
+- `npx eslint <planned-files>` *(khi repo có cấu hình ESLint)*
+- `npx prettier --check <planned-files>` *(khi repo có cấu hình Prettier)*
 
 ## Section 4. File Changes
 
```

### 15. `[MODIFY]` `assets/agents/skills/only-one-flash/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: None.
- **Context**: Flash không có bước sửa lint và Prettier.
- **Target Symbols / AST Seams**: Step 4.
- **Invariants**: Giữ nguyên Review Gate.

> **Action**: Thêm bước tự kiểm tra và sửa trước khi báo hoàn tất.

```diff
diff --git a/assets/agents/skills/only-one-flash/SKILL.md b/assets/agents/skills/only-one-flash/SKILL.md
index 47c3209..bd653c3 100644
--- a/assets/agents/skills/only-one-flash/SKILL.md
+++ b/assets/agents/skills/only-one-flash/SKILL.md
@@ -155,8 +155,12 @@ Use heading order as execution order. Keep Flash blocks compact: do not add `Sta
 ### Step 4 — Fast Verification & Walkthrough
 
 1. Execute comprehensive verification (`npm test`, `npm run lint`, `npm run build`) strictly after all file changes are applied.
-2. If any test or build fails, enter the Auto-Remediation Loop immediately to isolate and fix errors without stopping.
-3. Provide a brief completion summary in chat (1–3 sentences) highlighting changed files and test results.
+2. Run `npx eslint <changed-files>` and `npx prettier --check <changed-files>` when the repo configures them. Fix every error without asking:
+   - In Antigravity: get fixes from `npx eslint --fix-dry-run --format json <file>`, then `npx prettier <file> | diff -u <file> -`. Apply them with the edit tool.
+   - In other tools: run `npx eslint --fix <changed-files>`, then `npx prettier --write <changed-files>`.
+   - Finish only when both checks exit with code 0.
+3. If any test or build fails, enter the Auto-Remediation Loop immediately to isolate and fix errors without stopping.
+4. Provide a brief completion summary in chat (1–3 sentences) highlighting changed files and test results.
 
 ---
 
```

### 16. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: ### 12., ### 13., ### 15.
- **Context**: Nội dung ba skill thay đổi.
- **Target Symbols / AST Seams**: `only-one-plan`, `only-one-apply`, `only-one-flash`.
- **Invariants**: Chỉ đổi trường `version`.

> **Action**: Tăng phiên bản ba skill.

```diff
diff --git a/assets/agents/skills/index.ts b/assets/agents/skills/index.ts
index 295ddd3..425aeae 100644
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -315,7 +315,7 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-plan',
-        version: '0.0.19',
+        version: '0.0.20',
         description:
             'Research current code and create a focused, diff-centric implementation plan with Directory Structure, machine-readable File Changes, Unified Diffs, and Verification.',
         sourceType: 'local',
@@ -323,7 +323,7 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-apply',
-        version: '0.0.17',
+        version: '0.0.18',
         description:
             'Implement tasks from an approved plan.md, debug.md, or selected findings in review.md with dependency-ordered verification.',
         sourceType: 'local',
@@ -382,7 +382,7 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-flash',
-        version: '0.0.3',
+        version: '0.0.4',
         description: 'Execute small, rapid tasks with zero disk plan footprint, clean in-chat plan, and fast verification.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd', 'ponytail', 'karpathy-ste100-discipline'],
```
