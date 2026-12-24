---
status: planned
slug: {{slug}}
created_at: {{created_at}}
started_at: ~
completed_at: ~
pr_url: ~
branch: ~
apply_mode: current-branch | worktree-auto-merge | worktree-no-merge | new-branch
depends_on: []
---

# Plan: {{title}}

> **Phụ thuộc (`depends_on`)**: Không *(nếu phụ thuộc task khác, ghi `depends_on: [<slug>]` để đợi đợt teamwork trước xong)*
>
> **Chế độ Apply (`apply_mode`)**: `{{apply_mode}}` *(Gợi ý mặc định)*
> - [ ] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
src/
└── path/
    └── to/
        ├── [NEW]    sample.test.ts # One file per line, one tag per file
        └── [MODIFY] sample.ts      # Never put a tag inside a path
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Naming / Error / Data / Test | `path/to/sample.ts:1` | <Quy ước hiện có cần tuân thủ> |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Feature / Component Name [NEW|MODIFY|DELETE]
- **User Story**: As a <role>, I want <goal> so that <benefit>.
- **Before**: <Behavior or state before change in one sentence>.
- **After**: <Behavior or state after change in one sentence>.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: ...
    - *Serving Files*:
      - `[TEST]` `path/to/test.spec.ts`
      - `[MODIFY]` `path/to/file.ts`
  - *Scenario 2 (Edge Case / Failure)*: ...
    - *Serving Files*:
      - `[MODIFY]` `path/to/error-handler.ts`

```mermaid
flowchart LR
    A[Before State] -->|User Action| B[After State]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1` | Story 1 (Happy) | `it('...')` | <Input / Precondition> | <Expected Assertion> | Unit | `[ ]` |

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] <Tên kiểm thử chạy thử thực tế>
- **Lệnh chạy thử**: `<command>`
- **Kết quả kỳ vọng**: `<expected output>`

### Automated Test Execution Commands
- `<Test execution commands for full suite or specific modules>`
- `npx eslint <planned-files>` *(khi repo có cấu hình ESLint)*
- `npx prettier --check <planned-files>` *(khi repo có cấu hình Prettier)*

## Section 4. File Changes

### 1. `[NEW]` `path/to/file.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: <Test suite purpose>.
- **Target Symbols / AST Seams**: `describe('...')`.
- **Invariants**: <Invariants>.
- **Depends On**: None.

> **Action**: <Add test cases specifying target behavior>.

**Test Matrix**
- [ ] Happy Path: <Scenario>.
- [ ] Boundary / Edge Cases: <Scenario>.
- [ ] Failure / Error Handling: <Scenario>.

```diff
<unified diff>
```

### 2. `[MODIFY]` `path/to/file.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: <Current mechanism in one sentence>.
- **Target Symbols / AST Seams**: `Class.methodName`.
- **Invariants**: <Constraint that must not be broken in one sentence>.
- **Depends On**: `path/to/file.test.ts`.

> **Action**: <Brief one-sentence description of modification purpose>.

```diff
<unified diff>
```

### 3. `[MODIFY]` `path/to/doc.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `1 (Track Dev)`
- **Context**: <Documentation update>.
- **Target Symbols / AST Seams**: <Section header>.
- **Invariants**: <Invariants>.
- **Depends On**: None.

> **Action**: <Update documentation content>.

```diff
<unified diff>
```
