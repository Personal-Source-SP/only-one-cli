---
slug: eliminate-ide-buffer-write-conflict
created_at: 2026-12-14T04:14:15.099Z
status: concept
---

# Concept: Loại bỏ triệt để xung đột IDE buffer khi ghi plan.md và tệp hiện hữu

## 1. Problem & Goal (Vấn đề & Mục tiêu)

### Problem (Điểm nghẽn & Thiếu sót hiện tại)
- **Context & Trigger**: Người dùng mở `plan.md` trên Antigravity IDE và chạy `/only-one-apply` ở chế độ `current-branch`.
- **Symptom & Defect**: IDE bật cảnh báo xung đột tệp: *"Failed to save 'plan.md': The content of the file is newer. Please compare your version with the file contents or overwrite the content of the file with your changes."*
- **Root Cause**:
  1. Cổng đóng task chạy từ tiến trình terminal ghi đè trực tiếp xuống đĩa lên `plan.md`, trong khi Antigravity IDE đang giữ bản chỉnh sửa hoặc tab mở của `plan.md` trong Editor Buffer (làm lệch dấu thời gian sửa đổi `mtime`).
  2. Quy trình thực thi cập nhật `plan.md` hai lần trong cùng một phiên (chuyển sang `in-progress` lúc đầu qua công cụ IDE, rồi ghi đè `done` lúc cuối qua tiến trình terminal), trộn lẫn hai kênh ghi không đồng bộ.
  3. Bản hook toàn cục cũ trên máy người dùng vẫn chạy công cụ định dạng ghi đè trực tiếp lên đĩa ở sự kiện dừng phiên, gây rủi ro xung đột tương tự trên các tệp mã nguồn đang mở.
- **Impact / Blast Radius**: Làm gián đoạn phiên làm việc bằng popup xung đột trên IDE, buộc người dùng so sánh hoặc ghi đè thủ công, và tiềm ẩn nguy cơ mất các thao tác đánh dấu hoặc ghi chú người dùng vừa sửa trên tab mở.

### Goal (Kết quả kỹ thuật mục tiêu)
- **Core Goal**: Chấm dứt 100% lỗi xung đột Editor Buffer trên `plan.md` và mọi tệp đang mở trong IDE khi chạy `/only-one-apply` ở chế độ `current-branch`.
- **Acceptance Criteria**:
  - Cổng đóng task chạy từ terminal **không tự ghi đè xuống đĩa** lên `plan.md` hay `debug.md` trong chế độ mặc định; thay vào đó chỉ xác thực, sinh các tệp bằng chứng mới và trả về dữ liệu cập nhật có cấu trúc.
  - Agent chỉ cập nhật `plan.md` (hoặc `debug.md`) **duy nhất 1 lần ở cuối phiên** thông qua công cụ chỉnh sửa gốc của IDE (đi trực tiếp qua Editor Buffer), hoàn toàn bỏ bước ghi `status: in-progress` ở đầu phiên.
  - Cổng đóng task vẫn giữ tùy chọn ghi đĩa chủ động (opt-in) dành riêng cho môi trường tự động hóa CI/headless không có IDE.
  - Các script hỗ trợ khác của chuỗi apply được kiểm tra đảm bảo không ghi đè ngoài luồng lên tệp đã có sẵn đang mở trong IDE.
  - Hướng dẫn vận hành và quy tắc hệ thống khóa rõ nguyên tắc *Single-Channel File Write* và nhắc đồng bộ bản hook toàn cục chỉ đọc (read-only) sau khi cập nhật.

## 2. Scope Boundaries (Ranh giới phạm vi)
- **In-Scope**:
  - Chuyển hành vi mặc định của cổng đóng task sang chế độ không ghi đĩa lên tài liệu kế hoạch (`plan.md` / `debug.md`), trả về gói thông tin cập nhật (`planPatch`) cho Agent thực thi qua công cụ IDE.
  - Giữ cờ opt-in ghi trực tiếp dành cho môi trường CI/headless và bảo toàn kiểm thử tương thích.
  - Cập nhật quy trình `/only-one-apply` bỏ bước sửa `plan.md` sang `in-progress` đầu phiên và quy định rõ bước cập nhật 1 lần duy nhất qua công cụ IDE sau khi cổng đóng task đạt chuẩn.
  - Rà soát toàn bộ script ghi tệp trong luồng apply để bảo đảm không còn lệnh terminal nào ghi đè lên tệp hiện hữu ngoài tệp báo cáo mới sinh.
  - Bổ sung kiểm thử tự động xác nhận mặc định cổng đóng task không làm thay đổi nội dung hay dấu thời gian trên đĩa của `plan.md`.
- **Explicit Out-of-Scope**:
  - Không thay đổi cơ chế tạo mới `evidence.md` hay `improvements.md` (tệp mới chưa mở trong IDE buffer nên không gây xung đột).
  - Không can thiệp vào cấu hình nội bộ của Antigravity IDE hay tắt tính năng bảo vệ xung đột của trình soạn thảo.
  - Không thay đổi định danh hay số lượng 15 hook hệ thống.

## 3. Proposed Solution & Core Mechanism (Giải pháp đề xuất & Cơ chế cốt lõi)
- **Core Mechanism** (Chọn **Option A — Tách kênh ghi hoàn toàn / Single-Channel File Write**):
  1. **Độc quyền kênh IDE cho tệp hiện hữu**: Mọi tệp có khả năng đang mở trên IDE (`plan.md`, `debug.md`, tệp mã nguồn, tệp kiểm thử) chỉ được chỉnh sửa thông qua công cụ biên tập gốc của IDE để đồng bộ hoàn toàn với Editor Buffer.
  2. **Giảm ghi `plan.md` xuống đúng 1 lần duy nhất**: Loại bỏ hoàn toàn thao tác chuyển `status: in-progress` ở đầu phiên apply; trạng thái thực thi trong phiên được quản lý trong bộ nhớ phiên.
  3. **Cổng đóng task không chạm đĩa tài liệu kế hoạch (Read-Only on Plan by Default)**: Khi chạy ở chế độ mặc định, cổng đóng task vẫn thực hiện đầy đủ kiểm tra phạm vi Fail-Closed, thu thập token và tạo tệp bằng chứng mới; sau đó trả về đối tượng hướng dẫn cập nhật (trạng thái hoàn tất, ngày hoàn tất, đường dẫn bằng chứng, danh sách đánh dấu hoàn thành) để Agent áp dụng đúng một lần qua công cụ IDE.
  4. **Chế độ CI/Headless opt-in**: Cung cấp cờ tường minh để các luồng tự động không có IDE vẫn có thể ghi trực tiếp tài liệu kế hoạch khi cần.
  5. **Đảm bảo Hook toàn cục chỉ đọc**: Xác nhận quy trình đồng bộ lại bộ hook toàn cục sau khi cập nhật để triệt tiêu hoàn toàn lệnh định dạng ghi đè trên đĩa từ phiên bản cũ.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    Start["Bắt đầu /only-one-apply"] -->|"Không ghi plan.md"| Exec["Thực thi Waves qua công cụ chỉnh sửa IDE"]
    Exec --> Gate["Chạy cổng đóng task (chỉ đọc trên plan.md)"]
    Gate -->|"Tạo tệp mới chưa mở trên IDE"| Ev["Sinh evidence và conditional improvements"]
    Gate -->|"Trả về gói cập nhật trạng thái"| Patch["Agent cập nhật plan.md đúng 1 lần qua công cụ IDE"]
    Patch --> Done["Hoàn tất với 0 phần trăm xung đột IDE Buffer"]
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Agent quên cập nhật `plan.md` sau khi cổng đóng task trả về thành công**
  - *Mặt tiêu cực / Nguy cơ*: `evidence.md` đã được tạo nhưng `plan.md` vẫn giữ `status: planned` và các mục `[ ]`.
  - *Cơ chế phòng vệ*: Quy định bắt buộc trong quy trình đóng task của skill rằng bước áp dụng `planPatch` qua công cụ IDE là điều kiện tiên quyết ngay trước khi xuất báo cáo Walkthrough trên khung chat.
- **Rủi ro 2: Phá vỡ các bài kiểm thử tự động hoặc quy trình CI đang kỳ vọng cổng đóng task tự cập nhật `plan.md`**
  - *Mặt tiêu cực / Nguy cơ*: Bộ kiểm thử hiện hữu hoặc pipeline không có IDE bị lỗi do `plan.md` chưa đổi trạng thái.
  - *Cơ chế phòng vệ*: Cung cấp cờ opt-in tường minh cho hành vi ghi đĩa trực tiếp và cập nhật bộ kiểm thử phủ rõ cả hai chế độ (mặc định không ghi đĩa cho IDE và opt-in ghi đĩa cho CI).
- **Rủi ro 3: Bản hook toàn cục cũ trên máy người dùng vẫn tiếp tục chạy ghi đè định dạng mã nguồn**
  - *Mặt tiêu cực / Nguy cơ*: Dù `plan.md` hết xung đột nhưng tệp mã nguồn vẫn bị IDE báo lỗi khi kết thúc lượt chạy.
  - *Cơ chế phòng vệ*: Đưa bước kiểm tra và đồng bộ lại hook toàn cục vào bước nghiệm thu thực tế sau khi áp dụng bản sửa lỗi.
