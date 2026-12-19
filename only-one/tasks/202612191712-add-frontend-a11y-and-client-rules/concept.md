---
slug: add-frontend-a11y-and-client-rules
created_at: 2026-12-19T10:12:06.903Z
status: concept
---

# Concept: Add NextJS Client, Design System HTML, and Icon Button A11y ESLint Rules

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Ba quy ước chất lượng frontend (`no-unnecessary-use-client`, `no-raw-html-elements`, `icon-button-a11y`) đang nằm dạng hướng dẫn văn xuôi trong `only-one-nextjs-development` thay vì bị ép tự động bằng ESLint.
- **Symptom & Defect**:
  - File Server Component bị gắn `'use client'` thừa làm phình bundle client.
  - Component giao diện dùng trực tiếp thẻ HTML thuần (`button`, `input`, `select`, `textarea`, `table`...) thay vì wrapper từ design system.
  - Nút chỉ có icon (HTML button lẫn component UI như Button có prop `icon`) thiếu `aria-label`, `aria-labelledby`, hoặc `title`.
- **Root Cause**: Đợt trước cố ý hoãn 4 rule rủi ro false-positive trung bình–cao; nay chọn triển khai 3 rule khả thi nhất với heuristic chặt.
- **Impact / Blast Radius**: Lỗi hiệu năng bundle Next.js, lệch design system và thiếu accessibility bị lặp lại khi agent hoặc lập trình viên bỏ sót hướng dẫn.

### Goal (Target Technical Outcomes)
- **Core Goal**: Bổ sung **3 custom ESLint rules độc lập** (zero dependency mới, mặc định `'error'`, heuristic chặt) vào `assets/devenv/linter/`, đăng ký đầy đủ vào SSOT và cập nhật tài liệu skill tương ứng.
- **Acceptance Criteria**:
  - **AC-1 (`nextjs/no-unnecessary-use-client`)**: Chỉ báo lỗi khi file có directive `'use client'` nhưng không dùng React hook (`use*`), event handler (`on*`), `ref`, `createContext`/`forwardRef`, browser API (`window`, `document`, `navigator`, `localStorage`, `sessionStorage`, observer APIs, `matchMedia`), hoặc import nằm trong danh sách cho phép (tùy chọn `allowedImports`); **bỏ qua `page.tsx`** để không báo trùng với `nextjs/no-wrapper-page`.
  - **AC-2 (`design-system/no-raw-html-elements`)**: Báo lỗi khi dùng thẻ HTML thuần thuộc danh sách cấu hình (`elements` map mặc định gồm `button`, `input`, `select`, `textarea`, `table`), tự động bỏ qua thư mục xây wrapper (mặc định `components/ui/`) và file test.
  - **AC-3 (`reactjs/icon-button-a11y`)**: Báo lỗi khi thẻ `<button>` hoặc component nút (ví dụ `Button` có prop `icon`) không có văn bản hiển thị và thiếu `aria-label`, `aria-labelledby`, hoặc `title`; bỏ qua nút có spread prop chưa xác định.
  - **AC-4 (SSOT & Docs)**: Cả 3 rule được đăng ký vào manifest, entrypoint, README liên quan, có unit test `RuleTester` đủ case hợp lệ/vi phạm/edge case, và giữ nguyên `'error'` mặc định.
  - **AC-5 (No Extra Plugin)**: Không thêm plugin npm mới (không cài `eslint-plugin-jsx-a11y`).

## 2. Scope Boundaries
- **In-Scope**:
  - Option 1 đã chốt: **3 custom rules độc lập**, zero dependency mới:
    | # | Rule (group) | Mục tiêu kiểm tra | Cơ chế tránh false-positive |
    | :---: | :--- | :--- | :--- |
    | 1 | `nextjs/no-unnecessary-use-client` | Phát hiện directive `'use client'` thừa ở đầu file | Bỏ qua khi có hook, event handler `on*`, `ref`, context/forwardRef, browser API, hoặc `allowedImports` |
    | 2 | `design-system/no-raw-html-elements` | Cấm thẻ HTML thuần khi đã có wrapper design system | Cho phép cấu hình `elements` map và `ignorePaths`; mặc định bỏ qua `components/ui/` và file test |
    | 3 | `reactjs/icon-button-a11y` | Bắt buộc label truy cập cho nút chỉ có icon | Bỏ qua khi có text children, `aria-label`, `aria-labelledby`, `title`, hoặc JSX spread attribute |
  - Cập nhật SSOT registry, README rules/presets, ghi chú ngắn trong `only-one-nextjs-development` (nếu có đoạn lặp), tăng version skill khi có sửa.
  - Bổ sung unit tests cho cả 3 rule mới.
- **Explicit Out-of-Scope**:
  - **Bỏ** rule `return-by-variable` (tiếp tục giữ làm quy ước hướng dẫn trong skill Next.js).
  - **Không** bổ sung rule cấu trúc source (NestJS module layout, allowlist subfolder, file naming) ở đợt này.
  - **Không** thêm `eslint-plugin-jsx-a11y` hoặc dependency mới.
  - **Không** gộp `no-raw-html-elements` vào `no-raw-ui-primitives` vì khác loại AST (JSX element vs import declaration).
  - **Không** hạ mức `'error'` hoặc sửa behavior của 40 rule hiện hành.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**:
  - Triển khai **3 rule ESM thuần** theo đúng cấu trúc `assets/devenv/linter/rules/<group>/`:
    1. `nextjs/no-unnecessary-use-client`: quét AST toàn file một lượt để thu thập tín hiệu client; chỉ báo lỗi tại directive `'use client'` khi không tìm thấy bất kỳ tín hiệu nào.
    2. `design-system/no-raw-html-elements`: đọc tên thẻ JSX viết thường (intrinsic HTML element), đối chiếu bảng `elements` cấu hình, bỏ qua đường dẫn nằm trong `ignorePaths` và file test.
    3. `reactjs/icon-button-a11y`: kiểm tra intrinsic `<button>` và các component nút cấu hình (mặc định `Button`), xác nhận nút chỉ có icon và thiếu thuộc tính nhãn truy cập.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart TD
    subgraph Input ["File JSX / TSX"]
        F["Source AST"]
    end

    subgraph Rules ["3 Custom Rules (Option 1 - Zero New Plugin)"]
        R1["nextjs/no-unnecessary-use-client"]
        R2["design-system/no-raw-html-elements"]
        R3["reactjs/icon-button-a11y"]
    end

    subgraph Guards ["Co che giam false-positive"]
        G1["Bo qua neu co hook, on*, ref, browser API, allowedImports"]
        G2["Bo qua thu muc wrapper ui va file test"]
        G3["Bo qua neu co text, aria-label, title, hoac spread props"]
    end

    F --> R1
    F --> R2
    F --> R3
    R1 --> G1
    R2 --> G2
    R3 --> G3
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: `no-unnecessary-use-client` báo sai ở file bọc component của thư viện client-only**
  - *Mặt tiêu cực / Nguy cơ*: Xóa `'use client'` làm Next.js build lỗi runtime ở Server Component.
  - *Cơ chế phòng vệ*: Hỗ trợ option `allowedImports` để dự án khai báo module client-only và bỏ qua file chỉ re-export hoặc có biểu thức gọi hook/event/browser API.
- **Rủi ro 2: `no-raw-html-elements` chặn chính file xây design system wrapper**
  - *Mặt tiêu cực / Nguy cơ*: Không thể viết component wrapper nội bộ khi rule bật mặc định `'error'`.
  - *Cơ chế phòng vệ*: Loại trừ mặc định đường dẫn thư mục wrapper UI (`components/ui/`) cùng file test, đồng thời hỗ trợ tùy biến `ignorePaths` và `elements`.
- **Rủi ro 3: `icon-button-a11y` báo sai với button nhận label động qua spread props**
  - *Mặt tiêu cực / Nguy cơ*: Báo lỗi giả trên wrapper truyền `{...props}` từ bên ngoài.
  - *Cơ chế phòng vệ*: Bỏ qua nút có JSX spread attribute hoặc có biểu thức `children` không tĩnh (như biến/hàm chưa xác định).
