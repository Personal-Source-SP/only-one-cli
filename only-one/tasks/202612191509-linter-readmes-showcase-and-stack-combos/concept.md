---
slug: linter-readmes-showcase-and-stack-combos
created_at: 2026-12-19T08:09:20.000Z
status: concept
---

# Concept: Linter Presets/Rules READMEs, Full Code Showcase, and Stack Combos

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Sau khi tái cấu trúc kho linter thành 8 preset ngữ nghĩa (`presets/`) và 9 nhóm custom rule (`rules/`), người dùng và agent `/only-one-eslint-setup` cần tài liệu tra cứu trực quan và cơ chế ánh xạ chuẩn theo từng loại dự án.
- **Symptom & Defect**:
  - Chưa có file `README.md` riêng trong `presets/` và `rules/` kèm bảng mô tả và code mẫu có comment minh họa vai trò từng rule.
  - File `README.md` của linter đang là bảng danh sách dày đặc, chưa đóng vai trò bản trình diễn code mẫu tổng thể khi áp dụng toàn bộ rule.
  - Chưa có định nghĩa **combo** (vd: `nextjs-app`, `reactjs-spa`, `nestjs-api`, `typescript-lib`, kèm add-ons `design-system`, `tests-jest`, `tests-vitest`, `i18n`) ghi rõ điều kiện nhận diện và danh sách preset/rule tương ứng.
- **Root Cause**: Tài liệu bị gom chung một chỗ, còn logic chọn rule cho từng stack nằm rải rác trong mô tả chữ của skill thay vì dữ liệu cấu trúc dùng chung.
- **Impact / Blast Radius**: Người mới khó hình dung kết quả code sau khi áp đủ bộ rule; skill `/only-one-eslint-setup` dễ đoán thiếu hoặc bật dư rule khi gặp repo thực tế.

### Goal (Target Technical Outcomes)
- **Core Goal**: Tách rõ 3 tầng tài liệu trực quan (**presets README**, **rules README**, **linter showcase README**) và chuẩn hóa **Linter Combos** dạng dữ liệu có cấu trúc để `/only-one-eslint-setup` áp dụng chính xác theo từng stack.
- **Acceptance Criteria**:
  - `presets/README.md` (1 file duy nhất): mô tả toàn bộ 8 preset (`typescript`, `clean-code`, `imports`, `reactjs`, `nextjs`, `nestjs`, `jest`, `design-system`) gồm bảng danh sách rule (tên rule, mô tả ngắn) và đoạn code mẫu có comment thể hiện vai trò từng rule.
  - `rules/README.md` (1 file duy nhất): mô tả toàn bộ 9 nhóm custom rule (`architecture`, `typescript`, `clean-code`, `reactjs`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`) gồm bảng danh sách rule và đoạn code mẫu có comment thể hiện vai trò từng rule.
  - `assets/devenv/linter/README.md`: tinh gọn thành các đoạn code mẫu chuẩn chỉnh thể hiện diện mạo code thực tế khi áp dụng toàn bộ bộ rule (FE NextJS/ReactJS, BE NestJS, TypeScript, Test/User Story, Design System).
  - Giữ nguyên `assets/README.md` (tài liệu tổng quan toàn thư mục `assets/`).
  - Định nghĩa bộ **Linter Combos** chuẩn (4 combo chính + 4 add-on combos) gồm: ID, mô tả, tiêu chí nhận diện (`dependencies`, cấu trúc thư mục), danh sách `presets`, danh sách `rules`, và điều kiện loại trừ (vd: không bật `jest` trên repo Vitest).
  - Cập nhật skill `/only-one-eslint-setup` đọc và đối chiếu trực tiếp bộ combo khi phân tích dự án và lập bảng đề xuất.

## 2. Scope Boundaries
- **In-Scope**:
  - Tạo 1 file `presets/README.md` cho 8 presets (bảng rule + code mẫu có comment).
  - Tạo 1 file `rules/README.md` cho 9 nhóm rule (bảng rule + code mẫu có comment).
  - Viết lại `assets/devenv/linter/README.md` thành tài liệu code mẫu tổng hợp (khi áp dụng toàn bộ rule).
  - Tạo file định nghĩa **Linter Combos** (`combos.json`) gồm:
    - **4 combo chính**: `nextjs-app`, `reactjs-spa`, `nestjs-api`, `typescript-lib`.
    - **4 add-on combos**: `design-system`, `tests-jest`, `tests-vitest`, `i18n`.
  - Cập nhật skill `/only-one-eslint-setup` để tham chiếu `combos.json` trong bước nhận diện repo và trình bày đề xuất.
  - Thêm test kiểm tra tính toàn vẹn của `combos.json` (mọi preset/rule ID đều tồn tại trong manifest, không tham chiếu `global`, không ghép `jest` cho `tests-vitest`).
- **Explicit Out-of-Scope**:
  - Không chỉnh sửa `assets/README.md` (giữ nguyên tài liệu tổng quan `assets/`).
  - Không thay đổi logic AST của các custom rule hiện có.
  - Không tạo 9 file `README.md` con trong từng thư mục của `rules/` (chỉ dùng 1 file `rules/README.md` duy nhất).
  - Không thêm combo `nextjs-pages` riêng trong đợt này.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**: Tách biệt rõ **Tài liệu tham chiếu chi tiết** (`presets/README.md`, `rules/README.md`), **Code mẫu tổng thể** (`assets/devenv/linter/README.md`), và **Dữ liệu định tuyến stack** (`combos.json` làm SSOT cho `/only-one-eslint-setup`).
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    subgraph Docs ["Linter Documentation"]
        PR["presets/README.md (Bảng + Code mẫu có comment)"]
        RR["rules/README.md (Bảng + Code mẫu có comment)"]
        LR["linter/README.md (Showcase khi áp đủ rule)"]
    end

    subgraph Routing ["Stack Combo Routing"]
        CJ["combos.json (4 main + 4 add-on combos)"]
        M["manifest.json (SSOT presets and rules)"]
        SK["/only-one-eslint-setup"]
    end

    CJ -->|"Validates against"| M
    SK -->|"Reads detect rules"| CJ
    SK -->|"Presents proposal"| U["User Approval"]
```
- **Thiết kế 2 lựa chọn triển khai (đã cân nhắc)**:
  - **Hướng A (Khuyến nghị)**: Lưu combo tại `combos.json` làm dữ liệu SSOT độc lập cho skill `/only-one-eslint-setup`, kèm unit test đối chiếu chéo với `manifest.json`. Nhẹ, không phá CLI contract hiện tại.
  - **Hướng B**: Thêm cờ `--combo` trực tiếp vào CLI `only-one setup --linter`. Tiện cho CI nhưng tăng phạm vi sửa `src/commands/setup/` và `sync.ts`. *(Ưu tiên Hướng A trước, chỉ mở rộng cờ CLI nếu thực sự cần.)*

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Lệch đồng bộ giữa `combos.json` và `manifest.json`**
  - *Mặt tiêu cực / Nguy cơ*: Sau này đổi tên hoặc xóa rule trong `manifest.json` nhưng quên cập nhật `combos.json` gây lỗi khi setup.
  - *Cơ chế phòng vệ*: Bổ sung unit test xác thực 100% preset ID và rule ID trong `combos.json` đều tồn tại trong `manifest.json`.
- **Rủi ro 2: Ghi đè nhầm `assets/README.md`**
  - *Mặt tiêu cực / Nguy cơ*: Mất tài liệu tổng quan của toàn bộ thư mục `assets/`.
  - *Cơ chế phòng vệ*: Khóa chặt phạm vi chỉ viết lại `assets/devenv/linter/README.md`; ghi rõ `assets/README.md` thuộc `Explicit Out-of-Scope`.
- **Rủi ro 3: Code mẫu trong README quá dài hoặc mâu thuẫn chính bộ rule**
  - *Mặt tiêu cực / Nguy cơ*: Người đọc làm theo code mẫu lại bị ESLint báo lỗi.
  - *Cơ chế phòng vệ*: Giữ mỗi đoạn code mẫu súc tích, đúng thực tế theo từng tầng (FE/BE/TS/Test/Design System) và chú thích ngắn vai trò từng rule.
