---
slug: deterministic-eslint-governance
created_at: 2026-12-14T02:20:07.823Z
status: concept
---

# Concept: Deterministic ESLint Governance & Prose-to-Linter Architecture

## 1. Problem & Goal (Vấn đề & Mục tiêu)

### Problem (Điểm nghẽn & Thiếu sót hiện tại)
- **Context & Trigger**: Khi Agent sinh code hoặc khi chạy `/only-one-clean` và `/only-one-evolve`, các quy tắc kỹ thuật mới thường được ghi thêm vào tài liệu Markdown (rules, skills, archives).
- **Symptom & Defect**: Tài liệu hướng dẫn phình to ("config slop"), Agent dễ bỏ qua hoặc lách luật viết bằng văn xuôi. Kho ESLint custom rules hiện có chưa được phân nhóm theo stack và chưa có cơ chế nạp vào dự án.
- **Root Cause**: Thiếu cổng phân tách giữa quy tắc kiểm tra tất định (deterministic AST/type/lint) và quy tắc phán đoán nghiệp vụ. Thiếu chuẩn đóng gói rule ESLint v9 độc lập và manifest quản lý theo từng loại dự án.
- **Impact / Blast Radius**: Tốn token ngữ cảnh trên mọi phiên làm việc, chất lượng code phụ thuộc xác suất tuân thủ của LLM, và không tái sử dụng được bộ custom linter across nhiều dự án.

### Goal (Kết quả kỹ thuật mục tiêu)
- **Core Goal**: Chuyển dịch quy tắc code kiểm tra được bằng máy từ Markdown sang hệ thống ESLint v9 độc lập theo nhóm stack, chỉ giữ phán đoán nghiệp vụ trong Markdown.
- **Acceptance Criteria**:
  - Hoàn tất bảng kiểm kê toàn bộ 26 skills và 3 rules hiện tại theo 3 nhóm: Xóa thừa, Chuyển sang ESLint hoặc Hook, và Giữ lại Markdown nghiệp vụ.
  - Chuẩn hóa kho ESLint v9 Flat Config thành các rule pure ESM không phụ thuộc ngoài, tổ chức theo thư mục nhóm (`global`, `nextjs`, `nestjs`, `design-system`, `i18n`) kèm Manifest Registry quản lý version và stack.
  - Cung cấp skill `/only-one-eslint-setup` áp dụng Proposal-First Approval Gate để tự nhận diện stack dự án, đề xuất `[ADD]` / `[UPDATE]` / `[DELETE]`, copy độc lập theo nhóm thư mục và nối an toàn vào Flat Config.
  - Nâng cấp `/only-one-clean` và `/only-one-evolve` với cổng định tuyến Kim tự tháp ngược: ưu tiên đề xuất tạo ESLint rule cho lỗi cú pháp/kiến trúc lặp lại và nén hoặc xóa chữ trùng lặp trong Markdown.

## 2. Scope Boundaries (Ranh giới phạm vi)
- **In-Scope**:
  - Kiểm kê toàn diện 26 skills và 3 rules hiện có; trích xuất các luật code khả thi sang ESLint rule và tinh gọn nội dung Markdown trùng lặp.
  - Chuẩn hóa cấu trúc thư mục nhóm và Manifest Registry cho kho ESLint v9 Flat Config trong thư mục assets linter.
  - Xây dựng cơ chế copy độc lập kèm theo dõi phiên bản đồng bộ (thêm, cập nhật, xóa rule lỗi thời) cho từng dự án đích.
  - Tạo skill quản trị `/only-one-eslint-setup` và tích hợp qua bề mặt lệnh setup thống nhất (giữ nguyên số lượng public commands hiện hành).
  - Nâng cấp quy trình `/only-one-clean` và `/only-one-evolve` để phân luồng luật code sang ESLint và chỉ lưu luật nghiệp vụ vào Markdown.
- **Explicit Out-of-Scope**:
  - Hỗ trợ cấu hình ESLint legacy (v8 trở xuống với `.eslintrc.*`).
  - Xuất bản bộ ESLint rules thành gói npm plugin riêng biệt yêu cầu cài vào `package.json` của dự án đích.
  - Thêm public command mới vào CLI làm phình bề mặt 5 lệnh hiện hành.
  - Tự động chạy thử nghiệm cắt bỏ mù (blind ablation) bằng LLM hàng loạt trong CI của đợt triển khai này.

## 3. Proposed Solution & Core Mechanism (Giải pháp đề xuất & Cơ chế cốt lõi)
- **Core Mechanism**:
  - **Chuẩn ESLint v9 Copy-Độc-Lập (Zero-Dependency Rule Standard)**: Mọi custom rule viết theo chuẩn ESM thuần của ESLint v9, không import thư viện ngoài và không phụ thuộc chéo giữa các nhóm khác stack. Khi copy nguyên thư mục nhóm sang dự án khác, rule vận hành độc lập ngay lập tức.
  - **Phân nhóm Thư mục và Manifest Registry**: Tổ chức rules theo cấu trúc thư mục phân cấp (`global`, `nextjs`, `nestjs`, `design-system`, `i18n`). Một Registry trung tâm khai báo siêu dữ liệu cho từng rule gồm định danh, nhóm thư mục, stack áp dụng, glob tệp tin, phiên bản và mức cảnh báo mặc định.
  - **Skill `/only-one-eslint-setup` (Proposal-First)**: Quét dấu hiệu stack từ tệp cấu hình dự án và đối chiếu trạng thái đã cài trong sổ theo dõi cục bộ. Hiển thị bảng đề xuất `[ADD]` / `[UPDATE]` / `[DELETE]` kèm mức độ kiểm tra an toàn trước khi sao chép các thư mục nhóm phù hợp và nối 1 điểm tích hợp gọn vào Flat Config gốc.
  - **Cổng Kim tự tháp ngược trong `/only-one-clean` và `/only-one-evolve`**: Trước khi ghi bài học hoặc sửa skill/rule, hệ thống đánh giá khả năng kiểm tra tự động bằng AST, TypeScript hoặc Hook. Quy tắc kiểm tra được bằng máy được định tuyến thành đề xuất ESLint rule mới trong nhóm thư mục phù hợp; tài liệu Markdown chỉ ghi nhận bối cảnh nghiệp vụ và nguyên tắc phán đoán.
  - **Kiểm kê & Tinh gọn Toàn bộ 26 Skills + 3 Rules**: Rà soát từng tệp hướng dẫn hiện hành để loại bỏ câu chữ lặp lại code, chuyển quy tắc kiến trúc/cú pháp sang ESLint hoặc Hook, và giữ lại phần quy trình/nghiệp vụ cốt lõi.

- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    subgraph Audit ["1. Kiểm kê và Chuẩn hóa Nguồn"]
        A1["26 Skills và 3 Rules"] -->|"Phân loại 3 nhóm"| A2["Xóa thừa / Chuyển ESLint-Hook / Giữ MD nghiệp vụ"]
        A2 --> R1["Kho ESLint v9 phân nhóm thư mục (global, nextjs, nestjs)"]
        R1 --> R2["Manifest Registry (stack, version, severity)"]
    end

    subgraph Setup ["2. Nạp vào Dự án (/only-one-eslint-setup)"]
        R2 --> S1["Quét stack và kiểm tra parser"]
        S1 --> S2["Báo cáo đề xuất ADD / UPDATE / DELETE"]
        S2 -->|"User duyệt"| S3["Copy thư mục nhóm độc lập và nối Flat Config"]
        S3 --> S4["Cập nhật sổ theo dõi version và chạy xác minh"]
    end

    subgraph Feedback ["3. Vòng lặp Tiến hóa (/only-one-clean và /only-one-evolve)"]
        F1["Bài học và lỗi lặp lại"] --> F2{"Kiểm tra được bằng AST hoặc Type?"}
        F2 -->|"Có"| F3["Đề xuất ESLint Rule mới vào đúng nhóm thư mục"]
        F3 --> F5["Nén hoặc xóa chữ trùng lặp trong Markdown"]
        F2 -->|"Không (Nghiệp vụ)"| F4["Ghi vào Markdown (rules / SKILL)"]
    end
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Rule phân tích AST TypeScript lỗi trên dự án thiếu parser**
  - *Mặt tiêu cực / Nguy cơ*: Các rule đọc node AST của TypeScript sẽ không hoạt động hoặc gây lỗi phân tích cú pháp nếu dự án đích chưa cấu hình TypeScript parser trong ESLint v9.
  - *Cơ chế phòng vệ*: Tách rõ yêu cầu parser trong Manifest Registry và gắn glob tệp tin chính xác; `/only-one-eslint-setup` kiểm tra sẵn parser trước khi nạp và cảnh báo rõ trong báo cáo đề xuất nếu thiếu.
- **Rủi ro 2: Ghi đè hoặc làm hỏng tệp Flat Config có sẵn của dự án**
  - *Mặt tiêu cực / Nguy cơ*: Dự án đích có thể dùng nhiều biến thể cấu hình (`.mjs`, `.js`, `.ts`, `.cjs`) với logic phức tạp; tự động sửa trực tiếp dễ phá vỡ cú pháp.
  - *Cơ chế phòng vệ*: Sinh tệp cấu hình tích hợp độc lập bên trong thư mục rule đã copy; chỉ đề xuất thêm duy nhất một điểm import và spread vào tệp cấu hình gốc sau khi người dùng duyệt diff.
- **Rủi ro 3: Bật rule mức `error` gây vỡ CI trên dự án cũ (Legacy Repo)**
  - *Mặt tiêu cực / Nguy cơ*: Áp dụng ngay mức chặn lỗi cứng trên codebase lớn làm hàng loạt pipeline CI thất bại, gây phản tác dụng khi áp dụng.
  - *Cơ chế phòng vệ*: Hỗ trợ chọn mức độ nghiêm ngặt ngay trong bước Proposal (`warn` cho dự án hiện hữu đang chuyển đổi, `error` cho dự án mới hoặc nhóm quy tắc an toàn cao).
- **Rủi ro 4: Cắt nhầm ngữ cảnh nghiệp vụ khi tinh gọn Markdown**
  - *Mặt tiêu cực / Nguy cơ*: Xóa quá tay các nguyên tắc phán đoán kiến trúc khiến Agent mất tiêu chí đánh đổi khi không có ESLint rule thay thế tương ứng.
  - *Cơ chế phòng vệ*: Áp dụng nguyên tắc "chuyển đổi trước, xóa chữ sau" — chỉ được phép nén hoặc xóa một điều khoản khỏi Markdown sau khi ESLint rule hoặc Hook tương ứng đã được tạo và kiểm chứng hoạt động.
