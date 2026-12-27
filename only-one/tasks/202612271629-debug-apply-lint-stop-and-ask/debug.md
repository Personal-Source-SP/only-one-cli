---
status: fixed
slug: debug-apply-lint-stop-and-ask
created_at: 2026-12-27T16:29:39+07:00
started_at: ~
completed_at: 2026-12-27
reproduction_test: npx vitest run test/skills/plan-and-debug-contracts.test.ts
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Debug: only-one-apply dừng hỏi thay vì tự sửa lỗi ESLint

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch`
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **Thực tế**: `/only-one-apply` thấy lỗi ESLint, đưa ra 2 lựa chọn và chờ người dùng gõ "Thực hiện".
- **Kỳ vọng**: Agent tự sửa lỗi lint trong file thuộc plan, tối đa 3 lần, không hỏi.
- **Phạm vi ảnh hưởng**: Plan có câu yêu cầu báo cáo hoặc dừng hỏi khi gặp lỗi lint.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: `plan.md` ghi "dừng hỏi" cho lỗi lint, và ESLint báo lỗi trong file thuộc plan.
- **Red Test**: `TC-01`, `TC-02` và `TC-03` kiểm tra hợp đồng trong hai file `SKILL.md`.
- **Lệnh chạy**: `npx vitest run test/skills/plan-and-debug-contracts.test.ts`.

### Evidence (Bằng chứng thực nghiệm)
- **Phiên thật**: Antigravity `92dd51ea`, ngày 2026-12-26, task `202612262124-move-bank-crawler-drivers` của `cii-tms-be`.
- **Plan dòng 141**: "nếu `bank-driver-layout` phát hiện lỗi cũ […] báo cáo rõ file/dòng và dừng hỏi trước khi refactor ngoài phạm vi".
- **Plan dòng 128**: `TC-04` chấp nhận "Exit code 0 hoặc ghi nhận lỗi pre-existing cần xử lý".
- **Bước 77**: Agent dừng với 6 lỗi ở `vib.driver.ts` và dẫn chính Trial 3 của plan làm lý do.
- **Bước 79-102**: Sau "Thực hiện", agent sửa đủ 6 lỗi. `close-out.ts` trả `ok: true` sau khoảng 67 giây.
- **Phạm vi sửa**: Chỉ `vib.driver.ts` và `vib.constant.ts`. Cả hai đều có trong plan.

### Root Cause (Nguyên nhân gốc rễ)
- **Nguyên nhân cơ học**: Plan bảo "dừng hỏi", còn Step 4 mục 5 của only-one-apply bảo tự sửa. Skill không nói bên nào ưu tiên.
- **Cơ chế kích hoạt**: `/only-one-plan` không được chạy lint, nên không biết số lỗi. Plan đẩy quyết định sang lúc apply.
- **Ràng buộc bị vi phạm**: "Sửa thủ công lỗi còn lại trong chính các file đó, kể cả lỗi có sẵn từ trước."

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- **Agent không sửa được lỗi**: Sai. Agent sửa xong ngay sau khi được xác nhận.
- **Hết 3 lần thử**: Sai. Agent chưa thử sửa lần nào cho 6 lỗi này.
- **Cách sửa cần file ngoài plan**: Sai. Plan có cả hai file.
- **Bản cài trên Antigravity cũ**: Sai. `SKILL.md` đã cài chỉ khác bản nguồn ở đường dẫn script.

### Fix Constraints (Ràng buộc khi vá lỗi)
- Giữ 2 điều kiện dừng hợp lệ: sau 3 lần vẫn lỗi, hoặc cách sửa cần file ngoài plan.
- Giữ lệnh cấm `eslint-disable`, cấm sửa cấu hình ESLint và cấm hạ mức rule.
- `/only-one-plan` vẫn không được chạy lint.
- Khi sửa 3 lần vẫn lỗi, báo cáo phải nổi bật: tiêu đề, vướng mắc, bảng lỗi, đề xuất, cách trả lời.
- Quyền ưu tiên chỉ áp dụng cho lint. Mọi quyết định khác vẫn theo plan.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    participant P as "only-one-plan"
    participant A as "only-one-apply"
    participant E as "ESLint"
    participant U as "Người dùng"
    P->>A: plan.md ghi "dừng hỏi" khi có lỗi lint cũ
    A->>E: Lint file thuộc plan
    E-->>A: 6 lỗi trong vib.driver.ts
    Note over A: Step 4 mục 5 yêu cầu tự sửa
    A--xU: Làm theo plan, dừng và hỏi
    U->>A: "Thực hiện"
    A->>E: Sửa 6 lỗi, lint sạch
```

### Directory Structure Changes
```text
only-one-cli/
├── assets/agents/skills/
│   ├── only-one-apply/
│   │   └── [MODIFY] SKILL.md
│   └── only-one-plan/
│       └── [MODIFY] SKILL.md
└── test/skills/
    └── [MODIFY] plan-and-debug-contracts.test.ts
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: Tự sửa lỗi lint trong plan [BUGFIX]
- **User Story**: Là người dùng, tôi muốn `/only-one-apply` tự sửa lỗi lint để không phải xác nhận thêm.
- **Actual Defect Scenario**: Plan ghi "dừng hỏi", nên agent dừng dù sửa được lỗi.
  - *Test trường hợp: Hợp đồng lint của hai skill (TC-01, TC-02, TC-03)*
  - *Serving Files*:
    - `[TEST]` `test/skills/plan-and-debug-contracts.test.ts`
- **Expected Acceptance Scenario**: Agent sửa lỗi trong file thuộc plan và chỉ dừng ở 2 điều kiện hợp lệ.
  - *Test trường hợp: Hợp đồng lint của hai skill (TC-01, TC-02, TC-03)*
  - *Serving Files*:
    - `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`
    - `[MODIFY]` `assets/agents/skills/only-one-plan/SKILL.md`

## Section 3. Test Cases & Verification Matrix

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | Apply dừng hỏi vì làm theo câu "dừng hỏi" trong plan | `TC-01`, Task 1, Task 2 | 🟢 100% Phủ |
| **`INV-1`** | Báo cáo dừng sau 3 lần sửa phải nổi bật và dễ nắm bắt (người dùng yêu cầu) | `TC-03`, Task 1, Task 2 | 🟢 100% Phủ |
| **`DEF-2`** | Plan được phép chấp nhận lỗi lint | `TC-02`, Task 1, Task 3 | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `DEF-1` | Story 1 | `it('TC-01: only-one-apply sửa lỗi lint trong plan mà không hỏi…')` | Step 4 mục 5 của `only-one-apply/SKILL.md` | Có luật ưu tiên, luật cấm hỏi, và giữ 2 điều kiện dừng | Contract | `[x]` |
| `TC-02` | `DEF-2` | Story 1 | `it('TC-02: only-one-plan không được lập kết quả lint kiểu…')` | `only-one-plan/SKILL.md` | Lint chỉ chấp nhận exit code 0, có luật cho rule mới kích hoạt | Contract | `[x]` |
| `TC-03` | `INV-1` | Story 1 | `it('TC-03: only-one-apply báo cáo nổi bật khi sửa lint 3 lần vẫn lỗi')` | Mẫu báo cáo trong Step 4 mục 5 | Tiêu đề 🛑 đứng đầu, đủ 4 phần theo đúng thứ tự | Contract | `[x]` |

### Automated Test Execution Commands
- `npx vitest run test/skills/plan-and-debug-contracts.test.ts`
- `npx vitest run test/skills`
- `npx eslint test/skills/plan-and-debug-contracts.test.ts`
- `npx prettier --check test/skills/plan-and-debug-contracts.test.ts`

> **Kết quả trên bản sao của HEAD `7ad4a91`**: trước vá, `TC-01`, `TC-02` và `TC-03` đỏ. Sau vá, cả ba xanh.
> `test/skills` có 216 test xanh và 4 test đỏ. HEAD có đúng 4 test đỏ này, gồm test version trong cùng file.
> Test hợp đồng chỉ xác nhận câu chữ của skill. Hành vi của agent cần một lần apply thật để xác nhận.

## Section 4. File Changes

### 1. `[MODIFY]` `test/skills/plan-and-debug-contracts.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có test nào khóa thứ tự ưu tiên giữa plan và bước lint.
- **Target Symbols / AST Seams**: `describe('Plan & Debug Skill Governance Contracts')`.
- **Invariants**: Giữ nguyên các test hiện có, kể cả test version đang đỏ.

> **Action**: Thêm `TC-01`, `TC-02` và `TC-03`.

**Test checklist**
- [x] Đã tái sử dụng fixture/helper hiện có.
- [x] Không lặp lại thiết lập dư thừa.
- [x] Test chỉ bao phủ hành vi lỗi cần vá.
- [x] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Dùng lại file test hợp đồng đang đọc `SKILL.md`.
- **Rejected alternative**: Validator dùng regex tìm câu "dừng hỏi" trong plan. Cách này dễ báo nhầm và dễ lọt.

```diff
--- a/test/skills/plan-and-debug-contracts.test.ts
+++ b/test/skills/plan-and-debug-contracts.test.ts
@@ -41,4 +41,30 @@ describe('Plan & Debug Skill Governance Contracts', () => {
         expect(planSkill?.version).toBe('0.0.18');
         expect(debugSkill?.version).toBe('0.0.15');
     });
+
+    it('TC-01: only-one-apply sửa lỗi lint trong plan mà không hỏi, kể cả khi plan ghi "dừng hỏi"', async () => {
+        const applyDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-apply/SKILL.md'), 'utf-8');
+        const lintStep = applyDoc.split('**Lint & Format Self-Healing')[1].split('### Step 4b')[0];
+        expect(lintStep).toContain('Bước này ưu tiên hơn plan: bỏ qua câu "dừng hỏi" hoặc "ghi nhận lỗi" về lint.');
+        expect(lintStep).toContain('Cấm hỏi xác nhận khi còn lượt sửa và cách sửa nằm trong file thuộc plan.');
+        expect(lintStep).toContain('Sau 3 lần vẫn lỗi, hoặc cách sửa cần file khác ngoài plan: dừng và báo cáo người dùng.');
+    });
+
+    it('TC-02: only-one-plan không được lập kết quả lint kiểu "dừng hỏi" hoặc "báo cáo lỗi có sẵn"', async () => {
+        const planDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-plan/SKILL.md'), 'utf-8');
+        expect(planDoc).toContain('Expect exit code 0 from every lint command.');
+        expect(planDoc).toContain('Never plan "stop and ask" or "report pre-existing errors" as an outcome.');
+        expect(planDoc).toContain('When a move or config change activates a lint rule, read that rule and plan its fixes in Section 4.');
+    });
+
+    it('TC-03: only-one-apply báo cáo nổi bật khi sửa lint 3 lần vẫn lỗi', async () => {
+        const applyDoc = await fs.readFile(path.resolve('assets/agents/skills/only-one-apply/SKILL.md'), 'utf-8');
+        const lintStep = applyDoc.split('**Lint & Format Self-Healing')[1].split('### Step 4b')[0];
+        const report = lintStep.split('```markdown')[1]?.split('```')[0] ?? '';
+        expect(report.trim()).toMatch(/^# 🛑 CẦN BẠN QUYẾT ĐỊNH: còn <n> lỗi ESLint sau 3 lần sửa/);
+        const parts = ['**Vướng mắc**', '| File:dòng | Rule | Lỗi | Đã thử | Vì sao chưa được |', '**Đề xuất**', '👉 **Trả lời**'];
+        const positions = parts.map((part) => report.indexOf(part));
+        expect(positions).not.toContain(-1);
+        expect(positions).toEqual([...positions].sort((a, b) => a - b));
+    });
 });
```

### 2. `[MODIFY]` `assets/agents/skills/only-one-apply/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/skills/plan-and-debug-contracts.test.ts`.
- **Context**: Step 4 mục 5 không nói cách xử lý khi plan yêu cầu dừng hỏi.
- **Target Symbols / AST Seams**: Step 4, mục `Lint & Format Self-Healing`.
- **Invariants**: Giữ giới hạn 3 lần thử và điều kiện dừng khi cần file ngoài plan.

> **Action**: Thêm luật ưu tiên, luật cấm hỏi xác nhận và mẫu báo cáo khi sửa 3 lần vẫn lỗi.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Thêm luật và mẫu báo cáo ngay trong mục lint sẵn có.
- **Rejected alternative**: Thêm hook chặn agent dừng. Hook không phân biệt được dừng hợp lệ và không hợp lệ.

```diff
--- a/assets/agents/skills/only-one-apply/SKILL.md
+++ b/assets/agents/skills/only-one-apply/SKILL.md
@@ -214,10 +214,29 @@ Main Agent directly executes task blocks in sequence adhering strictly to `Depen
    - Ở công cụ khác: chạy `npx eslint --fix <changed-files>`, rồi `npx prettier --write <changed-files>`.
    - Chạy lại cả hai lệnh kiểm tra; chỉ đi tiếp khi cả hai trả về exit code 0.
    - Sửa thủ công lỗi còn lại trong chính các file đó, kể cả lỗi có sẵn từ trước.
+   - Bước này ưu tiên hơn plan: bỏ qua câu "dừng hỏi" hoặc "ghi nhận lỗi" về lint.
+   - Cấm hỏi xác nhận khi còn lượt sửa và cách sửa nằm trong file thuộc plan.
    - Nếu rule đòi thêm `index.*`: tạo file cạnh file trong plan và truyền `--lint-companion <file>` cho `close-out.ts`.
    - Cấm thêm `eslint-disable`, sửa cấu hình ESLint hoặc hạ mức rule để vượt cổng.
    - Chạy lại test Section 3 nếu bước lint làm thay đổi code.
    - Sau 3 lần vẫn lỗi, hoặc cách sửa cần file khác ngoài plan: dừng và báo cáo người dùng.
+   - Sau 3 lần vẫn lỗi: mở đầu tin nhắn bằng đúng mẫu dưới đây, không đặt nội dung nào phía trước.
+   - Gộp lỗi cùng nguyên nhân vào một dòng. Đặt log dài trong `<details>` ở cuối.
+
+     ```markdown
+     # 🛑 CẦN BẠN QUYẾT ĐỊNH: còn <n> lỗi ESLint sau 3 lần sửa
+
+     **Vướng mắc**: <1 câu dễ hiểu, nêu lý do chưa sửa được>
+
+     | File:dòng | Rule | Lỗi | Đã thử | Vì sao chưa được |
+     | :--- | :--- | :--- | :--- | :--- |
+     | `<file>:<line>` | `<rule>` | <mô tả ngắn> | <cách sửa của 3 lần> | <kết quả> |
+
+     **Đề xuất**: <1 cách xử lý và ảnh hưởng của nó>
+
+     👉 **Trả lời**: `1` để làm theo đề xuất, `2` để <lựa chọn khác>
+     ```
+
 
 ### Step 4b — Quy trình Điều phối Sóng (Wave Orchestration Protocol)
 
```

### 3. `[MODIFY]` `assets/agents/skills/only-one-plan/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: `test/skills/plan-and-debug-contracts.test.ts`.
- **Context**: Skill không cấm plan chấp nhận lỗi lint như một kết quả hợp lệ.
- **Target Symbols / AST Seams**: Step 3, mục `Lint & Format Compliance`.
- **Invariants**: Giữ lệnh cấm chạy lint khi lập plan.

> **Action**: Buộc plan kỳ vọng exit code 0 và lập sẵn cách sửa khi một rule mới được kích hoạt.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [x] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [x] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Thêm 2 dòng cạnh luật lint sẵn có.
- **Rejected alternative**: Cho phép chạy ESLint khi lập plan. Cách này phá luật static-only `WF-001`.

```diff
--- a/assets/agents/skills/only-one-plan/SKILL.md
+++ b/assets/agents/skills/only-one-plan/SKILL.md
@@ -110,6 +110,8 @@ Do NOT bulk-load all rules, skills, and archives blindly (avoids context polluti
    - Safety and acceptance criteria override minimization.
    - **Lint & Format Compliance**: Read the ESLint and Prettier configs that govern each target file. Write every diff to match them.
    - Add `npx eslint <planned-files>` and `npx prettier --check <planned-files>` to the Section 3 commands when the repo configures them. Never run them during planning.
+   - Expect exit code 0 from every lint command. Never plan "stop and ask" or "report pre-existing errors" as an outcome.
+   - When a move or config change activates a lint rule, read that rule and plan its fixes in Section 4.
    - 🛑 **Zero-Tolerance Anti-Agent-Drift**: All proposed code changes in `plan.md` must be 100% compliant with the project's loaded skills and repository negative rules.
 
 ---
```
