---
slug: statement-spacing-const-separation
created_at: 2026-12-23T03:06:25.065Z
status: concept
depends_on: []
---

# Concept: Statement Spacing Const Separation

> **Phụ thuộc (`depends_on`)**: Không

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Lập trình viên viết các method hoặc hàm dài có nhiều khai báo biến cục bộ (`const`, `let`, `var`).
- **Symptom & Defect**: Các khai báo nhiều dòng dính sát nhau và cả cụm khai báo đơn dòng dính sát vào logic xử lý bên dưới.
- **Root Cause**: Rule spacing hiện tại mới tách control block, câu lệnh `return`, và khối block nhiều dòng; chưa xử lý khai báo biến.
- **Impact / Blast Radius**: Thân hàm khó đọc khi review, khó phân biệt vùng chuẩn bị dữ liệu và vùng thực thi logic.

### Goal (Target Technical Outcomes)
- **Core Goal**: Mở rộng rule spacing hiện có thành SSOT duy nhất cho khoảng cách dòng trong thân hàm mà không thêm dependency mới.
- **Acceptance Criteria**:
  - Tách khai báo biến nhiều dòng khỏi statement liền trước và liền sau bằng một dòng trống.
  - Tách cụm khai báo biến (`const`, `let`, `var`) khỏi statement không phải khai báo đứng ngay phía sau bằng một dòng trống.
  - Giữ nguyên ngoại lệ: không chèn dòng trống khi biến vừa khai báo được dùng ngay ở `if`, `return`, hoặc lời gọi method kế tiếp.
  - Giữ nguyên ngoại lệ: không chèn dòng trống giữa lời gọi logger và `throw`.
  - Giữ nguyên việc gom cụm các khai báo biến đơn dòng liên tiếp nhau.
  - Bỏ qua file test và tiếp tục nhường React component hoặc page hook cho rule declaration-order.
  - Không thêm `@stylistic/eslint-plugin` hay bất kỳ plugin ESLint nào khác.
  - Hỗ trợ autofix ổn định, chạy một lần hội tụ, không tạo vòng lặp sửa qua lại.

## 2. Scope Boundaries
- **In-Scope**:
  - Áp dụng cho các cặp statement liền kề bên trong block statement của hàm và method.
  - Tách khai báo biến nhiều dòng (object, array, destructuring, arrow function, expression dài) với statement liền kề.
  - Tách chuyển tiếp từ khai báo biến sang statement thực thi khác (trừ các ngoại lệ đã chốt).
  - Bổ sung kiểm thử tự động cho các ca hợp lệ, ca báo lỗi, autofix, và ca ngoại lệ.
- **Explicit Out-of-Scope**:
  - Không áp dụng cho phạm vi top-level của module.
  - Không tách các khai báo biến đơn dòng liên tiếp nhau.
  - Không đặt ngưỡng giới hạn số lượng dòng trong một cụm khai báo đơn dòng.
  - Không di chuyển sang `@stylistic/padding-line-between-statements`.
  - Không thay đổi các rule ESLint khác hoặc task sync đang chờ duyệt.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**: Mở rộng rule spacing hiện có (Phương án 1 — SSOT) để xử lý đồng thời hai ngoại lệ ưu tiên và hai điều kiện tách mới trong cùng một lượt duyệt AST.
  - Phương án bị loại bỏ: chuyển sang `@stylistic/padding-line-between-statements` không biểu diễn được ngoại lệ tham chiếu biến dùng ngay; chạy song song hai rule gây xung đột autofix và tăng dependency.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart TD
    A["Cap statement lien ke trong BlockStatement"] --> B{"File test hoac delegate cho declaration-order?"}
    B -->|"Co"| SKIP["Bo qua"]
    B -->|"Khong"| C{"Bien khai bao duoc dung ngay o if, return, method call sau?"}
    C -->|"Co"| COLLAPSE["Xoa dong trong neu co"]
    C -->|"Khong"| D{"Loi goi logger ngay truoc throw?"}
    D -->|"Co"| COLLAPSE
    D -->|"Khong"| E{"Control block, return, multiline block hoac multiline declaration?"}
    E -->|"Co"| ADD["Them dong trong neu thieu"]
    E -->|"Khong"| F{"Chuyen tu declaration sang non-declaration?"}
    F -->|"Co"| ADD
    F -->|"Khong"| KEEP["Giu nguyen (gom cum declaration don dong)"]
```
- **UI Wireframe**: Không áp dụng (tính năng tooling/linter, không có UI).

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Xung đột giữa tách dòng mới và ngoại lệ biến dùng ngay**
  - *Mặt tiêu cực / Nguy cơ*: Khai báo biến nhiều dòng được dùng ngay ở `if`, `return`, hoặc lời gọi method kế tiếp bị báo lỗi hoặc lặp autofix.
  - *Cơ chế phòng vệ*: Kiểm tra và kết thúc sớm cho hai ngoại lệ ưu tiên (`immediateDeclUse`, `logger-before-throw`) trước khi xét mọi điều kiện thêm dòng trống mới.
- **Rủi ro 2: Chèn dòng trống sai chỗ khi có comment xen giữa**
  - *Mặt tiêu cực / Nguy cơ*: Tách comment giải thích ra khỏi statement mà nó chú thích.
  - *Cơ chế phòng vệ*: Giữ nguyên kiểm tra khoảng trống chỉ chứa whitespace và chèn dòng trống đúng vị trí trước token liền kề kèm comment.
- **Rủi ro 3: Nhiễu lớn trên codebase cũ khi bật autofix**
  - *Mặt tiêu cực / Nguy cơ*: Nhiều đoạn code có `const` nhiều dòng hoặc cụm `const` dính logic bị báo lỗi hàng loạt.
  - *Cơ chế phòng vệ*: Rule hỗ trợ autofix deterministic và idempotent để sửa tự động an toàn trong một lượt.
- **Rủi ro 4: Tác động ngoài ý muốn lên component `.tsx` và page hook**
  - *Mặt tiêu cực / Nguy cơ*: Xung đột với bố cục khai báo của React component hoặc hook trang.
  - *Cơ chế phòng vệ*: Giữ nguyên cơ chế delegation hiện có cho declaration-order và giữ nguyên ngoại lệ bỏ qua file test.
