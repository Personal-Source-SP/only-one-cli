---
slug: eslint-skills-custom-folder-and-rule-authoring
created_at: 2026-12-17T11:36:28.529Z
status: concept
---

# Concept: Standardize ESLint Skills, Custom Folder and Rule Authoring Skill

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Kho linter chuẩn đã nâng cấp lên 6 nhóm rule (`global`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`), và các dự án thực tế có sẵn nhiều rule nghiệp vụ đặc thù.
- **Symptom & Defect**:
  - Các skill liên quan đến ESLint vẫn tham chiếu cấu trúc 5 nhóm cũ và thiếu nhóm `tests` cùng tầng `custom`.
  - Khi chạy setup linter trên dự án đã có rule sẵn, hệ thống chưa phân loại, chuẩn hóa sang Standalone ESM hoặc gom rule nghiệp vụ về thư mục riêng.
  - Chưa có skill chuyên biệt hỗ trợ thiết kế, kiểm tra mâu thuẫn, kiểm tra nâng cấp rule cũ và sinh rule ESLint mới theo chuẩn.
- **Root Cause**: Thiếu ranh giới kiến trúc giữa rule do CLI quản lý và rule nghiệp vụ riêng của dự án (`custom/`), đồng thời thiếu cơ chế phát hiện rule địa phương chưa quản lý.
- **Impact / Blast Radius**: Rule nghiệp vụ của dự án dễ bị mất hoặc lẫn lộn khi đồng bộ; người dùng dễ tạo rule trùng lặp hoặc mâu thuẫn với bộ rule chuẩn.

### Goal (Target Technical Outcomes)
- **Core Goal**: Chuẩn hóa toàn bộ hệ sinh thái skill ESLint theo kiến trúc **Hybrid CLI + Agent Skills** (Option 1), tách bạch 6 nhóm CLI chuẩn và tầng `custom/` cho nghiệp vụ dự án, đồng thời bổ sung skill **`only-one-eslint-rule`**.
- **Acceptance Criteria**:
  - Thư mục `custom/` của dự án có file cấu hình tách riêng, không bao giờ bị CLI ghi đè hoặc xóa khi bật `--prune`.
  - Lệnh kiểm tra đồng bộ linter báo cáo đầy đủ danh sách rule địa phương chưa được CLI quản lý.
  - Skill `only-one-eslint-setup` phân loại toàn bộ rule sẵn có của dự án (trùng CLI chuẩn / nghiệp vụ riêng về `custom/` / tiềm năng gom về kho CLI), chuẩn hóa sang Standalone ESM và đồng bộ rule CLI sau khi người dùng xác nhận.
  - Tất cả các skill liên quan đến linter thống nhất danh sách 6 nhóm CLI chuẩn và tầng `custom`.
  - Skill mới `only-one-eslint-rule` hoạt động được ở cả dự án thường lẫn kho CLI chuẩn: kiểm tra mâu thuẫn, đánh giá nâng cấp rule cũ, gợi ý đúng thư mục nhóm, trình bày báo cáo mô tả kèm ví dụ Trước/Sau và chỉ tạo hoặc sửa sau khi người dùng xác nhận.

## 2. Scope Boundaries
- **In-Scope**:
  - Cơ chế bảo vệ thư mục `custom/`, khởi tạo khung cấu hình `custom` rỗng nếu chưa có, và phát hiện các rule địa phương chưa quản lý trong luồng đồng bộ linter của CLI.
  - Nâng cấp skill `only-one-eslint-setup` hỗ trợ kiểm kê, phân loại, di chuyển về `custom/`, chuẩn hóa sang Standalone ESM và gộp chung báo cáo duyệt Tiếng Việt.
  - Đồng bộ danh sách nhóm rule (`global`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`, `custom`) trên toàn bộ skill liên quan (`only-one-clean`, `only-one-evolve`, `only-one-nextjs-development`, `only-one-nestjs-development`, và manifest đăng ký skill).
  - Xây dựng mới skill `only-one-eslint-rule` kèm template chuẩn Standalone ESM và quy trình kiểm tra 5 bước bắt buộc.
  - Bổ sung unit test xác minh cơ chế bảo vệ `custom/` và phát hiện rule địa phương.
- **Explicit Out-of-Scope**:
  - Không thay đổi logic kiểm tra AST của 38 rule chuẩn hiện có trong kho linter.
  - Không hỗ trợ định dạng cũ `.eslintrc.*` (chỉ áp dụng cho ESLint v9+ Flat Config).
  - Không tự động sửa trực tiếp các dự án bên ngoài repo này.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism (Option 1 — Hybrid CLI + Agent Skills)**:
  - **Tầng cơ học (CLI)**:
    - Bảo vệ tuyệt đối thư mục `custom/` trong mọi thao tác đồng bộ và dọn dẹp (`--prune`).
    - Tự khởi tạo file cấu hình riêng cho tầng `custom` nếu dự án chưa có, giữ tách biệt hoàn toàn với file cấu hình do CLI tự sinh.
    - Trả về danh sách các file rule địa phương đang tồn tại nhưng chưa nằm trong trạng thái quản lý của CLI để Agent phân loại chính xác.
  - **Tầng ngữ nghĩa (`only-one-eslint-setup`)**:
    - Đọc dữ liệu kiểm tra từ CLI kết hợp danh sách rule địa phương sẵn có.
    - Phân loại từng rule địa phương vào 3 nhóm: thay thế bằng rule CLI chuẩn, chuyển về `custom/` kèm chuẩn hóa Standalone ESM, hoặc đánh dấu đề xuất gom về kho chuẩn.
    - Xuất 1 báo cáo Tiếng Việt gom nhóm rõ ràng (mỗi rule 1 dòng) và dừng chờ xác nhận trước khi thực thi.
  - **Tầng thiết kế rule (`only-one-eslint-rule`)**:
    - Hoạt động theo 2 ngữ cảnh: trong dự án thường (tạo/nâng cấp ở `custom/` hoặc phân loại đúng nhóm chuẩn kèm gợi ý gom về kho CLI) và trong kho CLI (tạo/nâng cấp trực tiếp vào đúng nhóm chuẩn kèm cập nhật metadata, tài liệu và test).
    - Chạy bắt buộc 5 bước: Kiểm tra mâu thuẫn → Kiểm tra nâng cấp rule cũ → Đề xuất thư mục đích → Báo cáo mô tả kèm ví dụ Trước/Sau → Đợi xác nhận rồi mới ghi file theo template Standalone ESM.

- **Conceptual Flow / Domain Model**:
```mermaid
flowchart TD
    subgraph SetupFlow ["1. Luong /only-one-eslint-setup"]
        S1["Kiem tra stack + CLI rules + Rule dia phuong san co"] --> S2["Phan loai rule dia phuong"]
        S2 --> S3["Trung CLI chuan -> Thay bang rule CLI"]
        S2 --> S4["Nghiep vu du an -> Chuyen ve custom/ va chuan hoa ESM"]
        S2 --> S5["Tai su dung chung -> De xuat gom ve kho CLI"]
        S3 --> S6["Bao cao gom nhom Tieng Viet + Doi xac nhan"]
        S4 --> S6
        S5 --> S6
        S6 -->|"Nguoi dung duyet"| S7["Sync CLI config + Giu nguyen custom config + Di chuyen rule"]
        S7 --> S8["Chay ESLint kiem chung"]
    end

    subgraph AuthorFlow ["2. Luong /only-one-eslint-rule"]
        A1["Nhan yeu cau rule moi"] --> A2["Kiem tra mau thuan voi rule CLI va custom"]
        A2 --> A3["Kiem tra nang cap duoc tu rule hien co khong"]
        A3 --> A4["Chon dung nhom: global / nextjs / nestjs / tests / design-system / i18n / custom"]
        A4 --> A5["Bao cao: Mo ta + Phan tich + Code Truoc va Sau"]
        A5 -->|"Nguoi dung duyet"| A6["Sinh hoac nang cap rule theo template Standalone ESM"]
        A6 --> A7["Cap nhat config / manifest / tai lieu / unit test theo boi canh"]
    end
```

- **Report Layout Wireframe (Proposal Approval Gate)**:
```text
+-------------------------------------------------------------------+
| [Bao cao /only-one-eslint-rule — Cho xac nhan]                    |
| Hanh dong : Tao moi | Nang cap rule cu (<rule-id>)                |
| Thu muc   : global | nextjs | nestjs | tests | design-system      |
|             | i18n | custom                                       |
| Mau thuan : Khong co | Canh bao trung lap voi <rule-khac>         |
| Mo ta     : <Chuc nang chinh cua rule>                            |
|                                                                   |
| Truoc sua (Vi pham):                                              |
|   <Doan code minh hoa truong hop bi bao loi>                      |
| Sau sua (Hop le):                                                 |
|   <Doan code da tuan thu rule>                                    |
|                                                                   |
| Xac nhan: Dong y tao/nang cap rule theo de xuat tren?             |
+-------------------------------------------------------------------+
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: `--prune` xóa nhầm rule nghiệp vụ trong `custom/`**
  - *Mặt tiêu cực / Nguy cơ*: Mất toàn bộ rule nghiệp vụ riêng của dự án khi chạy đồng bộ có bật `--prune`.
  - *Cơ chế phòng vệ*: Chặn tuyệt đối mọi đường dẫn thuộc tiền tố `custom/` ở tầng code xử lý đồng bộ và dọn dẹp; không bao giờ ghi đè file cấu hình `custom` khi file đã tồn tại.
- **Rủi ro 2: Rule địa phương dạng CommonJS hoặc import helper nội bộ bị lỗi sau khi chuyển về `custom/`**
  - *Mặt tiêu cực / Nguy cơ*: ESLint v9 Flat Config báo lỗi nạp module hoặc lỗi thiếu import khi chạy sau chuẩn hóa.
  - *Cơ chế phòng vệ*: Quy trình chuẩn hóa của `only-one-eslint-setup` bắt buộc chuyển đổi sang Standalone ESM (inline helper cần thiết, có named và default export) và chạy kiểm chứng ESLint ngay sau khi di chuyển.
- **Rủi ro 3: Tạo rule thuộc nhóm chuẩn (`global`, `nextjs`, …) ngay trong dự án thường bị xung đột khi sync lần sau**
  - *Mặt tiêu cực / Nguy cơ*: Nếu đặt file trực tiếp vào thư mục do CLI quản lý mà chưa đưa lên kho chuẩn, lần chạy đồng bộ sau có thể ghi đè hoặc báo lệch trạng thái.
  - *Cơ chế phòng vệ*: Trong ngữ cảnh dự án thường, khi rule thuộc nhóm tái sử dụng chung, skill `only-one-eslint-rule` thông báo rõ 2 lựa chọn cho người dùng: đặt tạm tại `custom/` kèm tạo đề xuất gom về kho CLI qua `/only-one-evolve`, hoặc bổ sung trực tiếp tại kho CLI rồi đồng bộ xuống.
- **Rủi ro 4: Rule mới mâu thuẫn với rule định dạng hoặc sắp xếp đang bật**
  - *Mặt tiêu cực / Nguy cơ*: Hai rule autofix qua lại gây vòng lặp vô hạn hoặc báo lỗi trái ngược trên cùng 1 đoạn code.
  - *Cơ chế phòng vệ*: Bước 1 của `only-one-eslint-rule` bắt buộc đối chiếu toàn bộ rule đang hoạt động (CLI manifest, `custom/`, và cấu hình ESLint hiện tại) và cảnh báo rõ điểm giao thoa trước khi cho phép tạo rule.
