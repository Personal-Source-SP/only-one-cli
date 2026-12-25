---
slug: merge-setup-skills
created_at: 2026-12-25T15:00:54.771Z
status: concept
depends_on: []
---

# Concept: Gộp các skill setup thành /only-one-setup

> **Phụ thuộc (`depends_on`)**: Không *(nếu phụ thuộc task khác, ghi `depends_on: [<slug>]` để đợi đợt teamwork trước xong)*

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Người dùng muốn setup Agents, IDE, ESLint hoặc Herdr qua lệnh `/only-one-*`.
- **Symptom & Defect**: Danh sách skill có 4 lệnh setup riêng. Người dùng phải nhớ đúng tên lệnh.
- **Root Cause**: Mỗi loại setup là một skill độc lập và không có điểm vào chung.
- **Impact / Blast Radius**: Các skill lặp lại luật duyệt đề xuất và phải chuyển hướng người dùng qua lại.

### Goal (Target Technical Outcomes)
- **Core Goal**: `/only-one-setup` là skill setup duy nhất và thay thế 4 skill cũ.
- **Acceptance Criteria**:
  - Lệnh không kèm nội dung hiển thị menu 4 loại. Agents đứng đầu và là lựa chọn mặc định.
  - Mỗi lần chạy chỉ chọn 1 loại setup.
  - Lệnh kèm loại rõ ràng (ví dụ `/only-one-setup eslint`) bỏ qua menu và chạy đúng luồng.
  - Lệnh kèm nội dung mơ hồ hiển thị menu, không tự đoán.
  - Skill chỉ nạp tài liệu của luồng đã chọn.
  - Cả 4 luồng giữ nguyên hành vi, mẫu đề xuất và bước xác minh hiện có.
  - Không luồng nào ghi thay đổi trước khi người dùng duyệt đề xuất.
  - Danh mục skill, combo và tài liệu hiện hành không còn tham chiếu 4 tên cũ.
  - Toàn bộ test và typecheck đạt.

## 2. Scope Boundaries
- **In-Scope**:
  - Tạo skill `only-one-setup` gồm menu, luật duyệt chung và 4 tài liệu luồng.
  - Xóa hẳn `only-one-agent-setup`, `only-one-ide-setup`, `only-one-eslint-setup` và `only-one-herdr-setup`.
  - Đổi tham chiếu trong danh mục skill, combo, gợi ý CLI, skill liên quan, luật, test và README.
  - Ghi hướng dẫn chuyển đổi vào CHANGELOG.
- **Explicit Out-of-Scope**:
  - Chọn nhiều loại setup trong một lần chạy.
  - Alias cho 4 lệnh cũ.
  - Đổi lệnh CLI `only-one setup`, các flag của lệnh hoặc cơ chế `--update --prune`.
  - Đổi tên combo `only-one-setup`.
  - Gộp `only-one-doctor` hoặc `only-one-eslint-rule`.
  - Sửa lịch sử trong CHANGELOG.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**: Router kèm tài liệu riêng cho từng luồng.
  - Phần chính giữ menu, bảng định tuyến và luật duyệt chung.
  - Mỗi luồng giữ quy trình, mẫu đề xuất và cách khôi phục riêng.
- **Phương án đã so sánh**:

| Phương án | Ưu điểm | Nhược điểm | Độ phức tạp | Quyết định |
| :--- | :--- | :--- | :--- | :--- |
| A. Router + tài liệu riêng | Tốn ít context, bảo trì độc lập | Đọc thêm 1 tài liệu | Trung bình | **Chọn** |
| B. Một file duy nhất | Ít file nhất | Nạp khoảng 400 dòng mỗi lần, dễ lẫn luật | Thấp | Loại |
| C. Giữ 4 skill, thêm menu | Ít thay đổi nhất | Tăng lên 5 skill | Thấp | Loại |

- **Conceptual Flow / Domain Model**:
```mermaid
flowchart TD
    startCmd["Gõ /only-one-setup"] --> hasTarget{"Loại setup đã rõ?"}
    hasTarget -->|"Có"| loadFlow["Nạp tài liệu của 1 luồng"]
    hasTarget -->|"Không"| showMenu["Hiển thị menu, mặc định Agents"]
    showMenu --> loadFlow
    loadFlow --> preview["Kiểm tra chỉ đọc"]
    preview --> proposal["Trình bày đề xuất"]
    proposal --> approved{"Người dùng duyệt?"}
    approved -->|"Có"| applyStep["Áp dụng và xác minh"]
    approved -->|"Không"| stopStep["Dừng, không ghi thay đổi"]
```
- **UI Wireframe (Mandatory for features with UI)**:
```text
+-----------------------------------------------------------+
| Bạn muốn setup gì?                                        |
+-----------------------------------------------------------+
| (*) 1. Agents (mặc định)  skills, rules, hooks, MCP       |
| ( ) 2. IDE                settings, extensions, Git/shell |
| ( ) 3. ESLint             ESLint v9 presets và rules      |
| ( ) 4. Herdr              layout trong Herdr Desktop      |
+-----------------------------------------------------------+
```
- **Trạng thái menu**:

| Trạng thái | Hành vi |
| :--- | :--- |
| Chưa có loại setup | Hiển thị menu và chờ trả lời |
| Người dùng xác nhận mặc định | Chạy luồng Agents |
| IDE không có hộp chọn | Hiển thị danh sách đánh số trong chat |
| Lựa chọn không hợp lệ | Hỏi lại, không chạy luồng nào |

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Người dùng cũ mất toàn bộ skill setup**
  - *Mặt tiêu cực / Nguy cơ*: `--update --prune` xóa 4 skill cũ nhưng không tự cài skill mới của combo.
  - *Cơ chế phòng vệ*: Hướng dẫn cài lại combo trước, sau đó mới chạy `--update --prune`. Kiểm thử đúng thứ tự này.
- **Rủi ro 2: Lệnh cũ vẫn còn trên máy**
  - *Mặt tiêu cực / Nguy cơ*: Cập nhật không kèm `--prune` để lại skill cũ và gây trùng chức năng.
  - *Cơ chế phòng vệ*: CHANGELOG ghi rõ thay đổi phá vỡ tương thích và bước dọn skill cũ.
- **Rủi ro 3: Mất luật khi chuyển nội dung**
  - *Mặt tiêu cực / Nguy cơ*: Một luồng mất bước duyệt, sao lưu hoặc xác minh.
  - *Cơ chế phòng vệ*: Chuyển nguyên quy trình từng luồng. Test hợp đồng kiểm tra cả 4 tài liệu.
- **Rủi ro 4: Sai đường dẫn script sau khi cài**
  - *Mặt tiêu cực / Nguy cơ*: Trình cài đặt chỉ đổi đường dẫn script trong phần chính, không đổi trong tài liệu luồng.
  - *Cơ chế phòng vệ*: Tài liệu luồng không gọi script qua đường dẫn nguồn của skill.
- **Rủi ro 5: Trùng tên với combo `only-one-setup`**
  - *Mặt tiêu cực / Nguy cơ*: Người đọc nhầm skill với combo.
  - *Cơ chế phòng vệ*: Tài liệu luôn ghi rõ "skill `/only-one-setup`" hoặc "combo `only-one-setup`".
