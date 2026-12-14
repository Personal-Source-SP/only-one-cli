---
slug: fix-doctor-subagents-skills-and-ide-prompt
created_at: 2026-12-14T04:55:47.917Z
status: concept
---

# Concept: Sửa lỗi doctor subagents/skills, dọn 5 skill thừa và thêm bước chọn IDE cho /only-one-doctor

## 1. Problem & Goal (Vấn đề & Mục tiêu)

### Problem (Điểm nghẽn & Thiếu sót hiện tại)
- **Context & Trigger**: Người dùng chạy `only-one doctor --security --json` hoặc kích hoạt `/only-one-doctor` sau khi đã cài đặt chuẩn bằng `only-one setup`.
- **Symptom & Defect**:
  1. Mục **Sub-agents Health** báo thiếu cả 6 subagent dù `only-one setup` đã cài đủ 6 subagent vào thư mục chuẩn của IDE.
  2. 5 skill không còn nằm trong 3 combos chuẩn (`codebase-scout`, `terminal-runner`, `browser-tester`, `api-tester`, `frontend-ui-engineering`) vẫn tồn tại trong manifest nên gây nhiễu và báo lệch khi kiểm toán.
  3. Khi chạy `/only-one-doctor`, hệ thống không hỏi IDE mục tiêu mà mặc định quét tất cả các IDE được hỗ trợ (bao gồm cả Cursor dù người dùng không cài), dẫn đến báo thiếu giả.
- **Root Cause**:
  1. Bộ kiểm tra subagent của `doctor` hardcode thư mục cũ `subagents` thay vì đọc đúng thư mục cài đặt `agents` được định nghĩa trong cấu hình công cụ IDE.
  2. 4 bản skill cũ trùng lặp với 4 first-class subagent (`codebase-scout`, `terminal-runner`, `browser-tester`, `api-tester`) và 1 skill remote trùng chức năng với bộ Frontend hiện có (`frontend-ui-engineering`) chưa được dọn khỏi manifest.
  3. Kỹ năng `/only-one-doctor` chạy lệnh kiểm toán ở chế độ JSON không truyền cờ `--editor`, khiến CLI tự fallback sang chế độ kiểm tra toàn bộ IDE (`all`).
- **Impact / Blast Radius**: Kết quả kiểm toán sức khỏe hệ thống xuất hiện nhiều cảnh báo giả (false-positive), làm giảm độ tin cậy của `/only-one-doctor` và gây bối rối khi người dùng đối soát môi trường thực tế.

### Goal (Kết quả kỹ thuật mục tiêu)
- **Core Goal**: Đảm bảo `only-one doctor` phản ánh chính xác 100% trạng thái thực tế của subagent và skill đã cài, loại bỏ hoàn toàn 5 skill dư thừa, và cho phép người dùng chọn đúng IDE mục tiêu ngay khi chạy `/only-one-doctor`.
- **Acceptance Criteria**:
  - Bộ kiểm tra **Sub-agents Health** tự động giải quyết đúng đường dẫn thư mục `agents` theo chuẩn cấu hình IDE (hỗ trợ Antigravity, Claude, Cursor và workspace local), trả về PASS 6/6 khi đã cài bằng `only-one setup`.
  - Xóa sạch 4 bản skill trùng lặp subagent (`codebase-scout`, `terminal-runner`, `browser-tester`, `api-tester`) và 1 skill dư thừa (`frontend-ui-engineering`) khỏi manifest và thư mục skill cục bộ; các kiểm thử hợp đồng liên quan chuyển sang xác minh trực tiếp trên tệp subagent chính thức.
  - Bộ kiểm tra **Agent Skills** chỉ kiểm toán các skill thực sự tồn tại hoặc đã ghi nhận trong lockfile/combo, không báo thiếu giả.
  - CLI `only-one doctor --editor` hỗ trợ cả một IDE đơn lẻ, danh sách nhiều IDE phân cách bằng dấu phẩy (mặc định `antigravity,claude`), hoặc `all`.
  - Quy trình `/only-one-doctor` bổ sung bước hỏi chọn IDE cần kiểm tra (Step 0) bằng tiếng Việt với **mặc định là Antigravity và Claude (`antigravity,claude`)** trước khi thực thi kiểm toán chỉ đọc, chỉ quét đúng các IDE người dùng đã chọn.
  - Thư viện cấu hình IDE chuẩn (`VS_LIBRARY`) loại bỏ 2 extension độc quyền của Cursor (`anysphere.cursorpyright`, `anysphere.remote-ssh`), đồng bộ danh sách extensions và settings hiện hành từ Antigravity trên máy (đã lọc bỏ dữ liệu nhạy cảm/cục bộ) và tăng phiên bản semver tương ứng.

## 2. Scope Boundaries (Ranh giới phạm vi)
- **In-Scope**:
  - Sửa logic định vị thư mục subagent trong bộ kiểm toán sức khỏe để khớp 100% với vị trí cài đặt thực tế của `only-one setup`.
  - Dọn sạch 5 skill dư thừa (`codebase-scout`, `terminal-runner`, `browser-tester`, `api-tester`, `frontend-ui-engineering`) khỏi manifest, xóa 4 thư mục skill trùng lặp cũ, cập nhật tham chiếu cũ trong tài liệu skill liên quan và chuyển test contract sang tệp subagent chính thức.
  - Nâng cấp tùy chọn `--editor` của lệnh `doctor` hỗ trợ lọc theo 1 IDE hoặc danh sách nhiều IDE (comma-separated).
  - Cập nhật quy trình `/only-one-doctor` thêm Step 0 hỏi IDE mục tiêu trước khi chạy kiểm toán read-only và giữ nguyên Proposal-First Approval Gate.
  - Cập nhật thư viện cấu hình IDE chuẩn: bỏ 2 extension độc quyền Cursor (`anysphere.*`), đồng bộ settings và extensions hiện hành từ Antigravity trên máy người dùng, và tăng phiên bản semver.
  - Bổ sung kiểm thử tự động xác minh các nhóm sửa lỗi.
- **Explicit Out-of-Scope**:
  - Không thay đổi cấu trúc 6 first-class subagent hiện có hay cơ chế cài đặt của `only-one setup`.
  - Không thêm hoặc bớt định danh trong bộ 15 hook hệ thống.
  - Không tự động sửa lỗi hay cài đặt tài nguyên trong `/only-one-doctor` trước khi người dùng duyệt đề xuất.

## 3. Proposed Solution & Core Mechanism (Giải pháp đề xuất & Cơ chế cốt lõi)
- **Core Mechanism**:
  1. **Đồng bộ đường dẫn Sub-agents theo cấu hình IDE chuẩn**: Thay vì hardcode danh sách thư mục cũ, bộ kiểm tra subagent đọc trực tiếp đường dẫn thư mục `agents` chuẩn từ bảng cấu hình IDE dùng chung với bộ cài đặt, kèm hỗ trợ thư mục workspace cục bộ.
  2. **Dọn sạch 5 skill thừa & giữ Single Source of Truth**: Loại bỏ 4 bản skill cũ đã được thay thế hoàn toàn bởi first-class subagent và loại bỏ `frontend-ui-engineering` (đã bị bao phủ hoàn toàn bởi bộ `only-one-nextjs-development`, `ui-ux-pro-max-cli`, `react-performance`, `browser-qa` trong combo `frontend-flow`).
  3. **Kiểm toán chọn lọc theo IDE mục tiêu (Mặc định Antigravity & Claude)**: Mở rộng bộ phân giải đối tượng IDE của lệnh `doctor` để nhận 1 IDE, nhiều IDE ngăn cách bằng dấu phẩy, hoặc `all`. Tại `/only-one-doctor`, thêm bước hỏi chọn IDE ngay đầu phiên (Step 0) với mặc định là **Antigravity và Claude (`antigravity,claude`)** và truyền chính xác cờ `--editor` vào lệnh kiểm toán chỉ đọc.
  4. **Đồng bộ thư viện cấu hình IDE chuẩn theo Antigravity**: Loại bỏ 2 extension độc quyền của Cursor, thu thập và đối chiếu settings cùng danh sách extensions đang dùng trên Antigravity của máy hiện tại để cập nhật vào cấu hình chuẩn (loại bỏ khóa chứa đường dẫn máy cục bộ hoặc thông tin nhạy cảm), đồng thời tăng phiên bản semver theo quy tắc quản lý phiên bản.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    User["Người dùng gọi /only-one-doctor"] --> Ask["Step 0: Hỏi chọn IDE (mặc định antigravity,claude)"]
    Ask --> Run["Chạy doctor --editor <selected> --security --json"]
    Run --> IDE["Chỉ kiểm tra IDE đã chọn (bỏ qua IDE không dùng)"]
    Run --> Sub["Kiểm tra 6 subagents tại thư mục agents chuẩn của AI_TOOLS"]
    Run --> Skill["Kiểm tra skills sạch (không còn 5 skill thừa)"]
    IDE --> Report["Báo cáo Tiếng Việt và Đề xuất khắc phục (STOP & WAIT)"]
    Sub --> Report
    Skill --> Report
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Kiểm thử cũ hoặc tài liệu skill còn trỏ tới 4 thư mục skill đã xóa**
  - *Mặt tiêu cực / Nguy cơ*: Bộ test hợp đồng bị lỗi không tìm thấy tệp sau khi xóa 4 bản skill trùng subagent.
  - *Cơ chế phòng vệ*: Quét toàn bộ tham chiếu trong test và tài liệu skill trước khi lập kế hoạch; chuyển hướng kiểm thử hợp đồng sang tệp subagent chính thức tương ứng.
- **Rủi ro 2: Người dùng truyền tên IDE không hợp lệ hoặc có khoảng trắng trong danh sách `--editor`**
  - *Mặt tiêu cực / Nguy cơ*: Lệnh `doctor` bỏ qua im lặng hoặc crash khi phân tách chuỗi danh sách IDE.
  - *Cơ chế phòng vệ*: Chuẩn hóa trim/lowercase danh sách IDE đầu vào, đối chiếu với danh sách IDE được hỗ trợ và báo lỗi rõ ràng nếu chứa định danh không hợp lệ.
- **Rủi ro 3: Lệch phiên bản lockfile hoặc manifest khi xóa 5 skill khỏi danh sách**
  - *Mặt tiêu cực / Nguy cơ*: Các bài kiểm thử tính toàn vẹn của manifest hoặc combo thất bại nếu còn tham chiếu sót.
  - *Cơ chế phòng vệ*: Kiểm tra chéo toàn bộ bộ kiểm thử `skill-registry`, `version-gate` và `lint-skill-contracts` ngay trong kế hoạch triển khai.
- **Rủi ro 4: Đưa nhầm đường dẫn cục bộ, token hoặc thông tin máy cá nhân khi đồng bộ settings từ Antigravity**
  - *Mặt tiêu cực / Nguy cơ*: Làm rò rỉ dữ liệu cá nhân hoặc gây hỏng cấu hình khi chia sẻ trên máy khác.
  - *Cơ chế phòng vệ*: Kiểm duyệt và lọc bỏ mọi khóa settings chứa đường dẫn tuyệt đối cục bộ, khóa xác thực hoặc thông tin riêng tư trước khi ghi vào thư viện cấu hình chuẩn.
