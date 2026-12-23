---
slug: agent-readability-eslint-presets
created_at: 2026-12-23T03:36:03.042Z
status: concept
depends_on: []
---

# Concept: Agent Readability ESLint Presets

> **Phụ thuộc (`depends_on`)**: Không

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Nhóm giao việc viết code cho AI agent và cần quản lý cấu trúc code rõ ràng, dễ đọc.
- **Symptom & Defect**: Code do agent sinh ra vẫn có nhánh `else` thừa sau `return`, thiếu `{}` quanh block, hàm phẳng quá dài, biến tạm dư thừa, shadowing biến, và dùng lẫn lộn `type` với `interface` cho object shape.
- **Root Cause**: Các preset cộng đồng hiện tại chưa bật nhóm rule zero-dependency về luồng điều khiển, an toàn biến, giới hạn số câu lệnh, và phân tách rạch ròi `interface` với `type`.
- **Impact / Blast Radius**: Thời gian review PR của con người tăng lên, cấu trúc hàm thiếu nhất quán giữa các module, và tăng rủi ro bug ngầm khi agent sửa code tiếp.

### Goal (Target Technical Outcomes)
- **Core Goal**: Bổ sung bộ rule cộng đồng **zero-dependency** (Option 2: Strict Contract) để giữ code phẳng, dễ quét, và chuẩn hóa ranh giới `interface` so với `type`.
- **Acceptance Criteria**:
  - Không cài thêm bất kỳ dependency hoặc ESLint plugin mới nào.
  - Không bật các rule đòi hỏi type-checked parser mới ngoài cấu hình sẵn có.
  - Tất cả rule mới dùng mức độ `error` đồng bộ với tiêu chuẩn preset hiện hành.
  - Ép early return, block `{}` bắt buộc, gộp `else if`, bỏ ternary/return thừa, và giới hạn `max-nested-callbacks` (3), `max-statements` (25 trên source code không phải test/constants).
  - Bật nhóm kiểm soát biến và biểu thức: `prefer-const`, `object-shorthand`, `no-param-reassign` (cho phép sửa property để an toàn với Immer/middleware), `@typescript-eslint/no-shadow`, `@typescript-eslint/array-type`.
  - Bật nhóm SonarJS sẵn có: `sonarjs/no-inverted-boolean-check`, `sonarjs/no-redundant-boolean`, `sonarjs/prefer-immediate-return`, `sonarjs/no-nested-template-literals`.
  - Bật `@typescript-eslint/consistent-type-definitions` với chế độ `interface` để `type` chỉ đảm nhiệm union, intersection, tuple, và mapped/utility types.
  - Cập nhật tài liệu mô tả preset và giữ toàn bộ test kiểm tra SSOT/preset vượt qua khi triển khai.

## 2. Scope Boundaries
- **In-Scope**:
  - Bổ sung 11 rule luồng điều khiển, giới hạn cấu trúc hàm và SonarJS vào nhóm clean-code preset.
  - Bổ sung 3 rule an toàn biến và cú pháp (`prefer-const`, `object-shorthand`, `no-param-reassign` với `props: false`) vào nhóm clean-code preset.
  - Bổ sung 3 rule TypeScript (`no-shadow`, `array-type`, `consistent-type-definitions: interface`) vào nhóm typescript preset.
  - Cập nhật metadata phiên bản, mô tả preset, và test liên quan ở giai đoạn lập kế hoạch.
- **Explicit Out-of-Scope**:
  - Không cài plugin cộng đồng mới (`eslint-plugin-unicorn`, `eslint-plugin-perfectionist`, `eslint-plugin-boundaries`, `@stylistic/eslint-plugin`).
  - Không bật `import/no-cycle` (để riêng do chi phí hiệu năng CI).
  - Không bật các rule cần type-checked parser (`prefer-optional-chain`, `prefer-nullish-coalescing`, `explicit-function-return-type`).
  - Không viết thêm custom rule mới ngoài các rule cộng đồng sẵn có.
  - Không sửa đổi code của các dự án tiêu thụ preset (chỉ cập nhật định nghĩa preset gốc).

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**: Mở rộng trực tiếp hai preset cộng đồng sẵn có (**Option 2: Strict Contract**) bằng 17 rule zero-dependency, giữ nguyên SSOT hiện hành và tận dụng autofix sẵn có của ESLint.
  - **Nhóm luồng điều khiển và độ rõ ràng (clean-code)**: `no-else-return`, `curly`, `no-lonely-if`, `no-unneeded-ternary`, `no-useless-return`, `max-nested-callbacks` (3), `max-statements` (25, áp dụng scoped giống `max-lines-per-function`), `sonarjs/no-inverted-boolean-check`, `sonarjs/no-redundant-boolean`, `sonarjs/prefer-immediate-return`, `sonarjs/no-nested-template-literals`.
  - **Nhóm an toàn biến và cú pháp (clean-code)**: `prefer-const`, `object-shorthand`, `no-param-reassign` (`props: false`).
  - **Nhóm chuẩn hóa kiểu (typescript)**: `@typescript-eslint/no-shadow`, `@typescript-eslint/array-type`, `@typescript-eslint/consistent-type-definitions` (`interface`).
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    subgraph CleanCode ["Preset clean-code (Zero-dep)"]
        C1["no-else-return, curly, no-lonely-if"]
        C2["no-unneeded-ternary, no-useless-return"]
        C3["max-nested-callbacks (3), max-statements (25)"]
        C4["prefer-const, object-shorthand, no-param-reassign"]
        C5["sonarjs inverted, redundant, immediate-return, nested-template"]
    end

    subgraph TypeScript ["Preset typescript (Strict Contract)"]
        T1["no-shadow, array-type"]
        T2["consistent-type-definitions (interface)"]
    end

    subgraph Existing ["Rule hien co"]
        E1["statement-spacing"]
        E2["naming-convention (interface I*)"]
    end

    C1 -->|"autofix lam phang nhanh else"| E1
    C5 -->|"loai bo bien tam truoc return"| E1
    T2 -->|"autofix object type thanh interface"| E2
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: `consistent-type-definitions` kích hoạt lỗi `naming-convention` trên code cũ**
  - *Mặt tiêu cực / Nguy cơ*: Autofix của `consistent-type-definitions` đổi `type Foo = { ... }` thành `interface Foo { ... }` nhưng không tự đổi tên thành `IFoo`, gây lỗi dây chuyền ở các repo cũ.
  - *Cơ chế phòng vệ*: Chấp nhận trade-off đã chốt ở Option 2 để ưu tiên chuẩn hóa rõ ràng cho code mới do agent viết; không ảnh hưởng union, intersection, tuple hay utility types. Tài liệu hóa rõ để đội dự án xử lý khi nâng cấp phiên bản preset.
- **Rủi ro 2: Hai rule autofix chạy tuần tự với `statement-spacing`**
  - *Mặt tiêu cực / Nguy cơ*: Sau khi `no-else-return` bỏ `else` hoặc `sonarjs/prefer-immediate-return` bỏ biến tạm, bố cục dòng trống có thể cần pass autofix thứ hai.
  - *Cơ chế phòng vệ*: Các rule đều tự hội tụ sau tối đa 2 pass của `eslint --fix` và không tạo vòng lặp xung đột; cần bổ sung test kiểm chứng tương thích ở giai đoạn plan/apply.
- **Rủi ro 3: `no-param-reassign` báo lỗi giả trên Immer, middleware hoặc `reduce`**
  - *Mặt tiêu cực / Nguy cơ*: Nếu bật `props: true`, các thao tác hợp lệ như gán thuộc tính trên draft/accumulator/request sẽ bị chặn.
  - *Cơ chế phòng vệ*: Cấu hình `props: false` để chỉ chặn gán lại trực tiếp biến tham số.
- **Rủi ro 4: `max-statements` gây ồn trên file test hoặc file cấu hình hằng số**
  - *Mặt tiêu cực / Nguy cơ*: Test case dài hoặc bảng hằng số bị đánh lỗi không cần thiết.
  - *Cơ chế phòng vệ*: Đặt `max-statements: 25` trong phạm vi scoped configs giống `max-lines-per-function`, bỏ qua file test và thư mục `constants`.
