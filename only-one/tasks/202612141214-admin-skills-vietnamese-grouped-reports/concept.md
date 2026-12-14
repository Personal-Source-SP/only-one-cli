---
slug: admin-skills-vietnamese-grouped-reports
created_at: 2026-12-14T05:14:43.488Z
status: concept
---

# Concept: Chuẩn hóa báo cáo Tiếng Việt gom nhóm Xóa/Sửa/Thêm cho 4 Admin Skills

## 1. Problem & Goal (Vấn đề & Mục tiêu)

### Problem (Điểm nghẽn & Thiếu sót hiện tại)
- **Context & Trigger**: Người dùng vận hành 4 kỹ năng quản trị (`/only-one-doctor`, `/only-one-agent-setup`, `/only-one-ide-setup`, `/only-one-eslint-setup`) để kiểm toán môi trường và duyệt thay đổi trước khi áp dụng.
- **Symptom & Defect**:
  1. Báo cáo trên khung chat giữa 4 kỹ năng không đồng nhất, thường trộn lẫn tiếng Anh và tiếng Việt, khó quét nhanh.
  2. Không tách bạch rõ nhóm hành động **Xóa**, **Sửa/Cập nhật**, và **Thêm mới**, khiến người dùng khó nhận diện ngay hạng mục có rủi ro bị xóa.
  3. Nhiều báo cáo gộp hàng loạt tên skill, rule hoặc extension vào chung một dòng cách nhau bằng dấu phẩy, đồng thời liệt kê phẳng hàng chục mục giữ nguyên làm loãng màn hình.
- **Root Cause**: 4 kỹ năng quản trị mới chỉ có dòng quy tắc ngôn ngữ chung ở cuối mà chưa định nghĩa khuôn mẫu báo cáo Tiếng Việt thống nhất (grouped sections + 1 dòng mỗi hạng mục + thu gọn mục không đổi) và chưa có kiểm thử tự động khóa cấu trúc báo cáo.
- **Impact / Blast Radius**: Tăng thời gian đọc hiểu khi duyệt Proposal Gate, dễ bỏ sót hạng mục sắp bị xóa hoặc sửa đè, và giảm trải nghiệm sử dụng hàng ngày.

### Goal (Kết quả kỹ thuật mục tiêu)
- **Core Goal**: Xây dựng khuôn mẫu báo cáo khung chat 100% Tiếng Việt thống nhất, thân thiện và trực quan cho cả 4 Admin Skills với cơ chế gom nhóm rõ theo hành động và hiển thị từng hạng mục trên một dòng riêng biệt.
- **Acceptance Criteria**:
  - Cả 4 kỹ năng (`/only-one-doctor`, `/only-one-agent-setup`, `/only-one-ide-setup`, `/only-one-eslint-setup`) đều xuất báo cáo đề xuất và báo cáo kết quả hoàn toàn bằng **Tiếng Việt** (chỉ giữ nguyên định danh kỹ thuật, đường dẫn và lệnh CLI bằng tiếng Anh).
  - Nhóm 3 kỹ năng đồng bộ (`agent-setup`, `ide-setup`, `eslint-setup`) bắt buộc có dòng **Tổng quan đếm nhanh** ở đầu và **gom nhóm tách biệt thành 3 phần theo thứ tự ưu tiên rủi ro**: `🔴 Sắp Xóa` → `🟡 Sắp Sửa / Cập nhật` → `🟢 Sắp Thêm mới` (ẩn phần nào có `0` mục).
  - **Bất biến 1 dòng / 1 hạng mục**: Mỗi skill, rule, hook, subagent, MCP, extension, setting key hoặc ESLint rule bắt buộc hiển thị trên **đúng 1 dòng bảng riêng biệt** trong nhóm tương ứng; nghiêm cấm gộp nhiều tên bằng dấu phẩy trên cùng một dòng.
  - Mọi mục `⚪ Giữ nguyên` (hoặc `✅ Đã đạt` ở `only-one-doctor`) được thu gọn trong khối `<details>` có tổng số lượng để giữ khung chat gọn gàng.
  - Kỹ năng `/only-one-doctor` gom nhóm theo mức độ ưu tiên (`❌ Lỗi cần xử lý` → `⚠️ Cảnh báo / Cần cập nhật` → khối thu gọn `✅ Đã đạt`), mỗi phát hiện hiển thị trên 1 dòng riêng kèm đề xuất khắc phục Tiếng Việt.
  - Có kiểm thử hợp đồng tự động khóa cấu trúc báo cáo Tiếng Việt gom nhóm cho cả 4 kỹ năng đồng thời vẫn vượt qua bộ kiểm chuẩn ASD-STE100.

## 2. Scope Boundaries (Ranh giới phạm vi)
- **In-Scope**:
  - Chuẩn hóa khuôn mẫu báo cáo đề xuất (Step 2) và báo cáo kết quả (Step 3) bằng Tiếng Việt gom nhóm Xóa/Sửa/Thêm + 1 dòng/mục cho 4 Admin Skills (`only-one-doctor`, `only-one-agent-setup`, `only-one-ide-setup`, `only-one-eslint-setup`).
  - Quy định rõ quy tắc ẩn nhóm trống (`0` mục) và thu gọn nhóm không đổi / đã đạt trong `<details>`.
  - Bổ sung kiểm thử tự động xác minh khuôn mẫu báo cáo gom nhóm Tiếng Việt và tính hợp lệ ASD-STE100 trên cả 4 kỹ năng.
- **Explicit Out-of-Scope**:
  - Không thay đổi logic nghiệp vụ hay định dạng JSON đầu ra của các lệnh CLI (`only-one setup`, `only-one doctor`, `setting-vs`, `extensions-vs`).
  - Không thay đổi mẫu báo cáo Walkthrough của `/only-one-apply` (đã có chuẩn riêng và test riêng).
  - Không bỏ qua cổng xác nhận người dùng Proposal-First Approval Gate hoặc bước hỏi chọn IDE ở `/only-one-doctor`.

## 3. Proposed Solution & Core Mechanism (Giải pháp đề xuất & Cơ chế cốt lõi)
- **Core Mechanism** (Chọn **Option A nâng cấp — Gom nhóm theo hành động + 1 dòng/hạng mục + Khóa bằng Contract Test**):
  1. **Cấu trúc 4 tầng đồng nhất cho 3 skill cài đặt** (`agent-setup`, `ide-setup`, `eslint-setup`):
     - *Tầng 1 (Tổng quan 1 ánh nhìn)*: Tiêu đề Tiếng Việt + phạm vi (IDE / Scope) + dòng đếm nhanh `🔴 Xóa: Z | 🟡 Sửa: Y | 🟢 Thêm mới: X | ⚪ Giữ nguyên: W`.
     - *Tầng 2 (Các nhóm thay đổi tách biệt)*: Lần lượt hiển thị tối đa 3 bảng riêng cho `🔴 Sắp Xóa`, `🟡 Sắp Sửa / Cập nhật`, `🟢 Sắp Thêm mới`. Trong mỗi bảng, từng skill, rule, hook, subagent, extension, setting hoặc ESLint rule chiếm **đúng 1 dòng bảng** kèm cột Loại và Mô tả/Ảnh hưởng bằng Tiếng Việt. Ẩn nhóm nếu số lượng bằng `0`.
     - *Tầng 3 (Thu gọn mục không đổi)*: Toàn bộ mục `⚪ Giữ nguyên` nằm trong 1 khối `<details>` thu gọn.
     - *Tầng 4 (Cổng xác nhận Tiếng Việt)*: Hiển thị lệnh dự kiến và câu hỏi xác nhận rõ ràng (nhấn mạnh cảnh báo riêng nếu có nhóm `🔴 Sắp Xóa` hoặc `--prune`).
  2. **Cấu trúc 4 tầng đồng nhất cho `/only-one-doctor`**:
     - *Tầng 1 (Tổng quan)*: IDE đã kiểm tra + dòng đếm `❌ Lỗi: Z | ⚠️ Cảnh báo: Y | ✅ Đạt: X`.
     - *Tầng 2 (Nhóm vấn đề tách biệt)*: Bảng `❌ Lỗi cần xử lý ngay` (ưu tiên bảo mật lên đầu) và bảng `⚠️ Cảnh báo / Cần cập nhật`, mỗi hạng mục 1 dòng riêng kèm đề xuất khắc phục cụ thể.
     - *Tầng 3 (Thu gọn mục đạt)*: Khối `<details>` chứa danh sách `✅ Đã đạt`.
     - *Tầng 4 (Cổng chọn sửa)*: Đánh số các đề xuất để người dùng chọn duyệt từng mục hoặc duyệt toàn bộ.
  3. **Khóa chất lượng tự động**: Bổ sung bộ kiểm thử hợp đồng xác minh 4/4 kỹ năng quản trị đều có đủ tiêu đề nhóm Tiếng Việt, quy tắc 1 dòng/mục, khối `<details>` thu gọn và tuân thủ giới hạn câu ASD-STE100.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    ReadOnly["Bước 1: Chạy kiểm tra chỉ đọc (JSON)"] --> Group["Phân loại theo nhóm hành động hoặc mức độ"]
    Group --> Del["Nhóm 1: 🔴 Sắp Xóa hoặc ❌ Lỗi (1 dòng mỗi mục)"]
    Group --> Upd["Nhóm 2: 🟡 Sắp Sửa hoặc ⚠️ Cảnh báo (1 dòng mỗi mục)"]
    Group --> Add["Nhóm 3: 🟢 Sắp Thêm mới (1 dòng mỗi mục)"]
    Group --> Keep["Nhóm 4: ⚪ Giữ nguyên hoặc ✅ Đạt (Thu gọn details)"]
    Del --> Gate["Bước 2: Trình bày Báo cáo Tiếng Việt và chờ duyệt"]
    Upd --> Gate
    Add --> Gate
    Keep --> Gate
    Gate -->|"Người dùng duyệt"| Exec["Bước 3: Thực thi và xuất Báo cáo Kết quả Tiếng Việt"]
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Bổ sung mẫu báo cáo làm vi phạm chuẩn độ dài câu ASD-STE100 của `lintSkill`**
  - *Mặt tiêu cực / Nguy cơ*: Bộ kiểm thử `lint-skill-contracts.test.ts` thất bại nếu các dòng hướng dẫn ngoài code block vượt quá 20–25 từ hoặc dùng câu bị động.
  - *Cơ chế phòng vệ*: Đặt toàn bộ khung mẫu báo cáo bên trong khối fenced markdown (` ```markdown ... ``` `) giống chuẩn đang áp dụng thành công ở `only-one-apply`, viết câu hướng dẫn ngắn gọn và chạy kiểm thử `lintSkill` trên toàn bộ 4 tệp.
- **Rủi ro 2: Báo cáo vẫn dài khi người dùng chạy cài mới toàn bộ combo (nhiều mục `🟢 Thêm mới`)**
  - *Mặt tiêu cực / Nguy cơ*: Nhóm `🟢 Sắp Thêm mới` có thể chứa 20–30 dòng khi bootstrap lần đầu.
  - *Cơ chế phòng vệ*: Giữ nguyên bất biến 1 dòng/mục để người dùng thấy đầy đủ từng skill/rule, đồng thời sắp xếp theo cột Loại (Skills → Rules → Hooks → Subagents → MCPs) để mắt quét cực nhanh theo cụm.
- **Rủi ro 3: Hiển thị bảng rỗng gây rối mắt khi một nhóm không có mục nào**
  - *Mặt tiêu cực / Nguy cơ*: Ví dụ không có mục nào bị xóa nhưng vẫn in bảng `🔴 Sắp Xóa` trống.
  - *Cơ chế phòng vệ*: Quy định tường minh trong cả 4 kỹ năng: chỉ hiển thị tiêu đề và bảng của nhóm có số lượng `≥ 1`; số `0` chỉ thể hiện trên dòng Tổng quan đầu báo cáo.
