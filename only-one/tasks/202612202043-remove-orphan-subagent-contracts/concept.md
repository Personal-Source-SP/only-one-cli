---
slug: remove-orphan-subagent-contracts
created_at: 2026-12-20T20:43:00+07:00
status: concept
depends_on: []
---

# Concept: Loại bỏ các script contract mồ côi của Subagent khỏi Skills

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Các định nghĩa subagent nằm ở nhóm `subagents`, trong khi 4 file script contract tương ứng lại nằm tách riêng bên nhóm `skills`.
- **Symptom & Defect**: 4 thư mục con bên `skills` không có tài liệu mô tả skill, chỉ chứa duy nhất file script contract không được luồng runtime nào gọi.
- **Root Cause**: Các helper kiểm định contract được tạo ra nhưng chưa bao giờ được subagent hay mã nguồn chính gọi thực tế; chỉ có 2 bộ test đơn vị import trực tiếp.
- **Impact / Blast Radius**: Gây hiểu nhầm về nguồn sự thật của subagent, làm rối cấu trúc thư mục skills, và đi ngược chuẩn native của Antigravity và Claude Code (subagent chỉ cần file định nghĩa phẳng).

### Goal (Target Technical Outcomes)
- **Core Goal**: Đưa kiến trúc subagent về đúng chuẩn tối giản và sạch sẽ của Antigravity / Claude Code bằng cách loại bỏ toàn bộ các script contract mồ côi và test chỉ phục vụ chúng.
- **Acceptance Criteria**:
  - `AC-1`: Xóa sạch 4 thư mục mồ côi không có tài liệu skill trong nhóm `skills` (cùng 4 file script contract bên trong).
  - `AC-2`: Xóa 2 bộ test đơn vị chỉ tồn tại để kiểm thử các file script contract đã loại bỏ.
  - `AC-3`: Giữ nguyên cấu trúc file `.md` phẳng và luồng đồng bộ hiện có của CLI.
  - `AC-4`: Đảm bảo không còn tham chiếu hỏng trong mã nguồn, bộ test, và nội dung subagent (gồm tham chiếu tới helper đã xóa `saveApiEvidence`).
  - `AC-5`: Đồng nhất `disallowedTools` (`write_file`, `edit_file`) cho 3 tester subagent (`api-tester`, `browser-tester`, `terminal-runner`) để chặn tự sửa mã nguồn khi kiểm thử.
  - `AC-6`: Tăng patch version trong manifest subagent cho các file có chỉnh sửa để CLI sync đúng bản mới.

## 2. Scope Boundaries
- **In-Scope**:
  - Loại bỏ 4 file script contract mồ côi của `api-tester`, `browser-tester`, `codebase-scout`, `terminal-runner`.
  - Loại bỏ 4 thư mục mồ côi chứa chúng bên nhóm `skills`.
  - Loại bỏ 2 bộ test đơn vị chỉ import trực tiếp 4 file trên.
  - Sửa chỉ thị gọi hàm đã xóa (`saveApiEvidence`) trong `api-tester` thành hướng dẫn lưu JSON đã che secret.
  - Thêm `disallowedTools` (`write_file`, `edit_file`) đồng nhất cho 3 tester subagent (`api-tester`, `browser-tester`, `terminal-runner`).
  - Tăng patch version trong manifest subagent cho các subagent có chỉnh sửa.
- **Explicit Out-of-Scope**:
  - Viết lại system prompt hoặc thay đổi vai trò cốt lõi của 6 subagent.
  - Thay đổi cấu trúc thư mục hay cơ chế đồng bộ subagent của CLI.
  - Chạm vào các script đang hoạt động của các skill `only-one-*`.
  - Xóa hoặc sửa các test khác chỉ nhắc tên contract dưới dạng dữ liệu văn bản mẫu.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**: Áp dụng hướng tối giản (**Xóa bỏ mã không dùng**):
  - Loại bỏ 4 thư mục mồ côi trong `skills` thay vì tạo thêm thư mục trung gian hoặc viết logic flatten khi sync.
  - Loại bỏ 2 bộ test đơn vị gắn chặt với 4 file contract đã xóa.
  - Giữ nguyên chuẩn native: mỗi subagent là một file `.md` phẳng, không cần script kèm theo.
  - Xác nhận toàn bộ mã nguồn, test còn lại, và build vẫn xanh sau khi dọn dẹp.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    A["Trạng thái cũ: subagents có .md, skills có 4 thư mục script mồ côi"] --> B["Xóa 4 thư mục script mồ côi và 2 test tương ứng"]
    B --> C["Giữ nguyên subagents phẳng chuẩn Antigravity và Claude"]
    C --> D["Kiểm tra không còn import hỏng và test suite xanh"]
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Sót tham chiếu import gây lỗi biên dịch hoặc gãy test**
  - *Mặt tiêu cực / Nguy cơ*: Một file test hoặc script khác vẫn import các contract đã xóa.
  - *Cơ chế phòng vệ*: Quét toàn bộ tham chiếu trước khi xóa và chạy lại test suite sau khi xóa.
- **Rủi ro 2: Xóa nhầm test có kiểm thử tính năng đang dùng thật**
  - *Mặt tiêu cực / Nguy cơ*: Một số test khác có thể chỉ dùng tên contract làm chuỗi mẫu (không import file).
  - *Cơ chế phòng vệ*: Chỉ xóa đúng 2 bộ test import trực tiếp 4 file contract; giữ nguyên các test chỉ nhắc tên dưới dạng văn bản mẫu.
