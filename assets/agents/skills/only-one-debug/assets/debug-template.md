---
status: diagnosing | planning | in-progress | fixed | failed
slug: <kebab-case-slug>
created_at: <ISO-8601>
started_at: <YYYY-MM-DD HH:mm:ss>
completed_at: ~
reproduction_test: <Command or test path>
pr_url: ~
branch: ~
apply_mode: current-branch | worktree-auto-merge | worktree-no-merge | new-branch
depends_on: []
---

# Debug: <Defect / Issue Name>

> **Phụ thuộc (`depends_on`)**: Không *(nếu phụ thuộc task khác, ghi `depends_on: [<slug>]` để đợi đợt teamwork trước xong)*
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Mặc định; người tạo task tự đổi nếu cần)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR tiếng Việt + ghi `task name` + dọn worktree khi có PR URL
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **Thực tế**: <Hành vi lỗi quan sát được hoặc stack trace>.
- **Kỳ vọng**: <Hành vi đúng theo hợp đồng>.
- **Phạm vi ảnh hưởng**: <Người dùng, module hoặc dữ liệu chịu tác động>.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: <Điều kiện tối thiểu gây ra lỗi>.
- **Red Test**: <Ca kiểm thử tự động tái hiện lỗi>.
- **Lệnh chạy**: `<Lệnh tái hiện chính xác>`.

### Evidence (Bằng chứng thực nghiệm)
- **Dữ kiện quan sát**: <Log runtime, trạng thái hoặc luồng gọi hàm>.
- **Vị trí lỗi**: <Module hoặc ranh giới đã xác nhận>.

### Root Cause (Nguyên nhân gốc rễ)
- **Nguyên nhân cơ học**: <Lý do mã nguồn tạo ra lỗi>.
- **Cơ chế kích hoạt**: <Điều kiện chuyển khuyết tật thành sự cố>.
- **Ràng buộc bị vi phạm**: <Hợp đồng hoặc giả định bị phá vỡ>.

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- <Tùy chọn: giả thuyết và bằng chứng thực nghiệm bác bỏ>.

### Fix Constraints (Ràng buộc khi vá lỗi)
- <Hành vi và hợp đồng bắt buộc phải giữ nguyên>.
- <Ranh giới bảo mật, dữ liệu, rollback và ngoài phạm vi>.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    Caller->>TargetModule: Invokes method with trigger payload
    TargetModule--xBrokenBoundary: Contract violated / unexpected failure state
```

### Directory Structure Changes
```text
src/path/to/module/
├── [NEW]    __tests__/defect-reproduction.test.ts # Red test reproducing defect & regression lock
└── [MODIFY] target.service.ts                     # Root-cause fix patch
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: Defect / Regression Name [BUGFIX]
- **User Story**: Là người dùng, tôi gặp sự cố <lỗi> khi <hành động>.
- **Actual Defect Scenario**: Kịch bản tái hiện hành vi sai lệch hiện tại.
  - *Test trường hợp: Kiểm tra tái hiện lỗi (TC-01)*
  - *Serving Files*:
    - `[TEST]` `path/to/test.spec.ts`
    - `[MODIFY]` `path/to/target.ts`
- **Expected Acceptance Scenario**: Kịch bản hành vi chính xác sau khi sửa lỗi.
  - *Test trường hợp: Kiểm tra hành vi đúng sau sửa bản vá (TC-02)*
  - *Serving Files*:
    - `[MODIFY]` `path/to/target.ts`

## Section 3. Test Cases & Verification Matrix

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | <Mô tả lỗi> | `TC-01`, Task 1 | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `DEF-1` | Story 1 | `it('reproduces defect')` | <Input / Trigger> | <Expected Red -> Green> | Unit | `[ ]` |

### Automated Test Execution Commands
- `<Specific test execution commands>`

## Section 4. File Changes

### 1. `[MODIFY]` `path/to/test.spec.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: <Mô tả cơ chế lỗi hiện tại trong một câu tiếng Việt>.
- **Target Symbols / AST Seams**: `describe('reproduction')`.
- **Invariants**: <Ràng buộc chống hồi quy trong một câu tiếng Việt>.

> **Action**: Thêm bài test tái hiện Red và khóa hồi quy cho lỗi đã chứng minh.

**Test checklist**
- [ ] Đã tái sử dụng fixture/helper hiện có.
- [ ] Không lặp lại thiết lập dư thừa.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- [ ] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: <Bằng chứng tái sử dụng hoặc lý do tạo test mới>.
- **Rejected alternative**: <Phương án kiểm thử cồng kềnh bị từ chối và lý do>.

```diff
@@ line N @@
+it('reproduces the defect', async () => {
+  // Arrange, Act, Assert
+});
```

### 2. `[MODIFY]` `path/to/target.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: <Cơ chế hiện tại gây ra lỗi bằng tiếng Việt>.
- **Target Symbols / AST Seams**: `TargetClass.targetMethod`.
- **Invariants**: <Hành vi cốt lõi bắt buộc không được phá vỡ>.

> **Action**: Áp dụng bản vá tối thiểu xử lý triệt để nguyên nhân gốc.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: <Mục tiêu tái sử dụng hoặc lý do viết mã mới>.
- **Rejected alternative**: <Giải pháp phức tạp hơn bị từ chối và lý do>.

```diff
@@ line N @@
- brokenBehavior();
+ fixedBehavior();
```
