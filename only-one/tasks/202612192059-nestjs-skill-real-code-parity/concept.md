---
slug: nestjs-skill-real-code-parity
created_at: 2026-12-19T13:59:20.871Z
status: concept
---

# Concept: Chuẩn hóa 11/11 reference NestJS skill theo code thật cii-tms-be

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Người dùng kiểm tra lại bộ tài liệu NestJS skill sau khi đã hoàn tất plan chuẩn hóa trước đó.
- **Symptom & Defect**: 3/11 tài liệu sai hoàn toàn (composition/shared, controller, service), 1/11 lệch nặng (response DTO), 7/11 lệch nhẹ (entity, request DTO, mapping profile, test, helper, enum, kiến trúc tổng thể).
- **Root Cause**: Vòng trước chỉ bổ sung header quy định và quét từ khóa cấm (`@mikro-orm`, `next-i18next`), không đối chiếu từng ví dụ và hợp đồng kỹ thuật với code thật của `cii-tms-be`.
- **Impact / Blast Radius**: Agent đọc skill sẽ sinh sai tên service, sai base class generic, sai custom decorator, sai kiểu trả về và sai đường dẫn import.

### Goal (Target Technical Outcomes)
- **Core Goal**: Viết lại đầy đủ nội dung 11/11 tài liệu NestJS skill khớp 100% với kiến trúc và hợp đồng code thật của `cii-tms-be`.
- **Acceptance Criteria**:
  - 100% tên thư mục và service trong tài liệu shared khớp thực tế (loại bỏ toàn bộ service không tồn tại).
  - Tài liệu controller mô tả đúng kế thừa generic, custom decorator đối tượng, phân quyền truy cập và trả DTO trực tiếp (bỏ hoàn toàn pattern `ResponseDto` cũ).
  - Tài liệu service mô tả đúng generic 2 tham số, constructor, danh sách CRUD method, hook làm giàu dữ liệu và exception nghiệp vụ.
  - Tài liệu response DTO và request DTO khớp đúng decorator phản hồi, decorator nhập liệu, hậu tố đặt tên và quy tắc `AbstractDto`.
  - Tài liệu entity, mapping profile, test, helper, enum và tổng quan kiến trúc phản ánh đúng quy ước thật (gồm `public.uuidv7()`, `AutoMap` cho enum và ngày giờ, `override get profile`, factory test và static helper).
  - Xóa hoàn toàn mâu thuẫn giữa phần header và nội dung minh họa trong từng tài liệu.
  - Bổ sung kiểm tra tự động đối chiếu từ khóa/mẫu cũ bị cấm cho bộ hợp đồng thật của `cii-tms-be`.

## 2. Scope Boundaries
- **In-Scope**:
  - Viết lại nội dung và xóa mâu thuẫn cho toàn bộ 11 tài liệu tham chiếu của NestJS skill theo code thật `cii-tms-be`.
  - Đồng bộ mô tả tóm tắt và bảng tra cứu liên quan trong tài liệu gốc của NestJS skill (nếu có sai lệch thuật ngữ).
  - Siết kiểm tra tự động để chặn tái xuất hiện các pattern cũ đã xác nhận là sai (decorator cũ, base class không generic, service giả định không tồn tại, `ResponseDto` cũ).
- **Explicit Out-of-Scope**:
  - Không sửa mã nguồn bên trong repo mẫu `cii-tms-be`.
  - Không mở rộng sang việc audit lại toàn bộ 12 tài liệu FE (sẽ tách task riêng nếu người dùng yêu cầu).
  - Không thay đổi các ESLint rule đã hoàn tất ở plan trước.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**: Áp dụng quy trình đối chiếu nguồn chuẩn duy nhất (Single Source of Truth = code thật của `cii-tms-be`). Mỗi tài liệu tham chiếu được rà soát và viết lại toàn phần dựa trên nhóm thành phần thật tương ứng, sau đó khóa lại bằng kiểm tra tự động chống hồi quy.
- **Nhóm ưu tiên chuẩn hóa**:
  - **Nhóm 1 — Sai hoàn toàn (viết lại toàn bộ)**: composition/shared, controller, service.
  - **Nhóm 2 — Lệch nặng (chuẩn hóa hợp đồng DTO)**: response DTO.
  - **Nhóm 3 — Lệch nhẹ (bổ sung và hiệu chỉnh chi tiết thật)**: entity, request DTO, mapping profile, test, helper, enum, tổng quan kiến trúc.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart TD
    A["Code thật cii-tms-be"] --> B["Trích xuất hợp đồng thật từng lớp"]
    B --> C["Viết lại 11 tài liệu tham chiếu"]
    C --> D["Loại bỏ mâu thuẫn header và ví dụ"]
    D --> E["Khóa bằng kiểm tra chống pattern cũ"]
    E --> F["NestJS skill khớp 100 phần trăm code thật"]
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Tiếp tục vá cục bộ thay vì viết lại toàn phần**
  - *Mặt tiêu cực / Nguy cơ*: Giữ lại mâu thuẫn giữa header mới và ví dụ cũ như các vòng trước.
  - *Cơ chế phòng vệ*: Đánh dấu bắt buộc rà soát xóa sạch mọi pattern cũ đã liệt kê ở 11 tài liệu và xác minh bằng test tự động.
- **Rủi ro 2: Đưa dữ liệu đặc thù nghiệp vụ dự án vào bộ skill dùng chung**
  - *Mặt tiêu cực / Nguy cơ*: Làm skill cứng nhắc, gắn chặt với 1 module nghiệp vụ cụ thể của `cii-tms-be`.
  - *Cơ chế phòng vệ*: Chỉ trích xuất kiến trúc nền, base class, decorator chung, dịch vụ shared và quy ước đặt tên; khái quát hóa tên domain nghiệp vụ khi viết ví dụ.
- **Rủi ro 3: Tài liệu hợp thức hóa cả các ngoại lệ chưa nhất quán trong repo mẫu**
  - *Mặt tiêu cực / Nguy cơ*: Agent sao chép cách viết thiếu nhất quán (như import sâu hay thiếu hậu tố `.helper.ts`/`.enum.ts`).
  - *Cơ chế phòng vệ*: Ghi rõ chuẩn khuyến nghị của repo mẫu và phân biệt minh bạch với các ngoại lệ tồn tại lịch sử để agent viết mới luôn theo chuẩn sạch.
