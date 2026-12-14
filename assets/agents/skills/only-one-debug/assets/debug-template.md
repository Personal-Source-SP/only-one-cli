---
status: diagnosing | planning | in-progress | fixed | failed
slug: <kebab-case-slug>
created_at: <ISO-8601>
started_at: <YYYY-MM-DD HH:mm:ss>
completed_at: ~
reproduction_test: <Command or test path>
---

# Debug: <Defect / Issue Name>

## Section 1. Diagnosis & Directory Structure Changes

### Symptom
- **Actual**: <Observed behavior or stack trace>.
- **Expected**: <Expected behavior>.
- **Blast Radius**: <Affected users, modules, or data>.

### Reproduction
- **Trigger**: <Minimal triggering conditions>.
- **Red Test**: <Automated reproduction case>.
- **Command**: `<Exact reproduction command>`.

### Evidence
- **Observed Facts**: <Runtime evidence, logs, state, or call path>.
- **Fault Location**: <Confirmed module or boundary>.

### Root Cause
- **Mechanical Cause**: <Why code creates failure>.
- **Trigger Mechanism**: <Condition converting defect into failure>.
- **Violated Invariant**: <Broken contract or assumption>.

### Hypotheses Rejected
- <Optional: hypothesis and evidence disproving it>.

### Fix Constraints
- <Behavior and contracts that must remain unchanged>.
- <Security, data, rollback, and explicit out-of-scope boundaries>.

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
- **Context**: <Current failure mechanism in one sentence>.
- **Target Symbols / AST Seams**: `describe('reproduction')`.
- **Invariants**: <Regression constraint in one sentence>.

> **Action**: Add a deterministic Red reproduction and regression guard.

**Test checklist**
- [ ] Existing fixtures/helpers reused.
- [ ] No duplicate setup.
- [ ] Test covers changed behavior only.
- [ ] Existing test toolchain used.
- **Decision**: <Reuse or new-test evidence>.
- **Rejected alternative**: <Larger test approach rejected and reason>.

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
- **Context**: <Current mechanism causing the defect>.
- **Target Symbols / AST Seams**: `TargetClass.targetMethod`.
- **Invariants**: <Must-not-break behavior>.

> **Action**: Apply the surgical root-cause fix.

**Ponytail checklist**
- [ ] Required by proven root cause.
- [ ] Existing implementation and dependencies searched.
- [ ] No duplicate logic or speculative extension point.
- [ ] Minimum diff preserves correctness and safety.
- **Decision**: <Reuse target or evidence-backed reason for new code>.
- **Rejected alternative**: <Larger solution rejected and reason>.

```diff
@@ line N @@
- brokenBehavior();
+ fixedBehavior();
```
