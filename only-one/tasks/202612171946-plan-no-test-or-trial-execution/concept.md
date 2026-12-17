---
slug: plan-no-test-or-trial-execution
created_at: 2026-12-17T12:46:09.409Z
status: concept
---

# Concept: Chặn Chạy Test & Trial Trong `/only-one-plan` & Chuẩn Hóa Bàn Giao `/only-one-debug`

## 1. Problem & Goal

### Problem (Điểm nghẽn & Khiếm khuyết hiện tại)
- **Context & Trigger**: Khi người dùng kích hoạt quy trình lập kế hoạch thực thi để chuyển đổi bản đề xuất thành kế hoạch chi tiết.
- **Symptom & Defect**: Quy trình lập kế hoạch vẫn cho phép chạy lệnh kiểm thử nhanh và chứa chỉ dẫn thực thi vốn thuộc pha triển khai.
- **Root Cause**: Tài liệu đặc tả quy trình lập kế hoạch còn dòng cho phép chạy lệnh kiểm thử hiện tại, liệt kê các công cụ chạy thử thực tế và giữ nhầm quy tắc vòng lặp sửa lỗi của pha áp dụng.
- **Impact / Blast Radius**: Agent dễ chạy thử code hoặc test trước khi người dùng duyệt kế hoạch, làm mờ ranh giới trách nhiệm và giảm giá trị của pha triển khai chính thức.

### Goal (Mục tiêu kỹ thuật)
- **Core Goal**: Khóa chặt pha lập kế hoạch ở chế độ phân tích tĩnh thuần túy (giữ nguyên Unified Diff chi tiết, cấm tuyệt đối mọi hành vi chạy test, build, lint hoặc chạy thử trên môi trường thật).
- **Acceptance Criteria**:
  - **AC-1**: Quy trình lập kế hoạch giữ nguyên định dạng đề xuất code chi tiết dạng Unified Diff để người dùng rà soát trước khi triển khai.
  - **AC-2**: Tài liệu đặc tả quy trình lập kế hoạch xóa bỏ quyền chạy lệnh kiểm thử nhanh và cấm tuyệt đối mọi trình chạy test, build, lint, và lệnh chạy thử thực tế.
  - **AC-3**: Chỉ cho phép chạy duy nhất công cụ kiểm tra cấu trúc tài liệu kế hoạch ở chế độ đọc-only trong suốt pha lập kế hoạch.
  - **AC-4**: Làm rõ các công cụ chạy thử giao diện, API, dòng lệnh chỉ dùng để viết đặc tả kịch bản, tuyệt đối không thực thi trong pha lập kế hoạch.
  - **AC-5**: Loại bỏ các quy tắc thực thi thuộc pha triển khai (vòng lặp tự sửa lỗi khi test thất bại) ra khỏi tài liệu pha lập kế hoạch.
  - **AC-6**: Phần bàn giao kết thúc của quy trình gỡ lỗi trình bày ngắn gọn bằng tiếng Việt (không lan man) và xuất khối lệnh tiếp theo chỉ gồm đúng 1 dòng lệnh duy nhất để dễ sao chép.

## 2. Scope Boundaries
- **In-Scope**:
  - Cập nhật quy tắc hành vi, danh mục kỹ năng và rào chắn an toàn của quy trình lập kế hoạch theo Phương án 3.
  - Cập nhật bước bàn giao kết thúc và quy tắc ngôn ngữ tiếng Việt của quy trình gỡ lỗi (gọn gàng, không lan man, khối copy 1 dòng duy nhất cho lệnh tiếp theo).
  - Rà soát tài liệu quy trình vòng đời liên quan để đảm bảo nhất quán ranh giới tĩnh giữa lập kế hoạch và triển khai.
  - Cập nhật phiên bản gói kỹ năng tương ứng theo chuẩn quản trị phiên bản.
- **Explicit Out-of-Scope**:
  - Không gỡ bỏ hoặc đơn giản hóa Unified Diff trong kế hoạch thực thi.
  - Không thay đổi logic kiểm định cấu trúc kế hoạch đối với khối diff.
  - Không thay đổi cơ chế thực thi code, kiểm thử hay nghiệm thu của pha triển khai hoặc đánh giá mã nguồn; không thay đổi quy trình điều tra nguyên nhân gốc của pha gỡ lỗi.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**: Áp dụng mô hình **Phân Tích Tĩnh Thuần Túy (Static-Only Planning — Phương án 3)**. Pha lập kế hoạch chỉ đọc mã nguồn, đối chiếu quy ước và soạn sẵn bản kế hoạch kèm Unified Diff gần như hoàn thiện cùng kịch bản kiểm thử trên giấy. Mọi hành vi sửa tệp mã nguồn, chạy bộ kiểm thử, biên dịch hay chạy thử trên môi trường thực đều bị chặn tuyệt đối và bàn giao trọn vẹn cho pha triển khai.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    Read["Đọc mã nguồn & quy ước (Tĩnh)"] --> Draft["Soạn kế hoạch, Unified Diff & Kịch bản Test"]
    Draft --> Validate["Kiểm tra cấu trúc kế hoạch (Read-Only)"]
    Validate --> Gate{"Người dùng duyệt?"}
    Gate -->|"Chưa duyệt"| Stop["Dừng hoàn toàn (0 sửa code, 0 chạy test)"]
    Gate -->|"Đã duyệt"| Apply["Pha triển khai (Ghi code, Chạy Test & Trial)"]
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Diff dự kiến có thể lệch nhẹ so với thực tế biên dịch khi không chạy thử trước**
  - *Mặt tiêu cực / Nguy cơ*: Một số lỗi kiểu dữ liệu hoặc định dạng nhỏ chỉ phát hiện khi bắt đầu chạy kiểm thử ở pha triển khai.
  - *Cơ chế phòng vệ*: Giữ nguyên bước đọc kỹ kiểu dữ liệu và quy ước mã nguồn trước khi viết diff; giao toàn bộ việc kiểm chứng biên dịch và vòng lặp tự sửa lỗi cho pha triển khai đảm nhiệm.
- **Rủi ro 2: Agent vẫn tự ý chạy lệnh kiểm thử do thói quen cũ từ các quy tắc chồng chéo**
  - *Mặt tiêu cực / Nguy cơ*: Vi phạm ranh giới vòng đời, làm chậm quá trình lập kế hoạch và gây nhiễu trạng thái môi trường.
  - *Cơ chế phòng vệ*: Đặt điều khoản cấm chạy mọi lệnh kiểm thử, biên dịch và chạy thử ngay đầu danh sách hành vi bị cấm với danh mục rõ ràng, đồng thời tách sạch hướng dẫn chạy thử khỏi pha lập kế hoạch.
- **Rủi ro 3: Lệch phiên bản đồng bộ kỹ năng khi phân phối xuống các IDE**
  - *Mặt tiêu cực / Nguy cơ*: Bản kỹ năng cũ trên máy người dùng vẫn giữ hướng dẫn cho phép chạy test.
  - *Cơ chế phòng vệ*: Tăng phiên bản kỹ năng và gói tổng hợp tương ứng để công cụ kiểm tra sức khỏe và đồng bộ nhận diện bản cập nhật mới.
