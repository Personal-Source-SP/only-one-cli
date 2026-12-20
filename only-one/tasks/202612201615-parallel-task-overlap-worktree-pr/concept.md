---
slug: parallel-task-overlap-worktree-pr
created_at: 2026-12-20T16:15:00+07:00
status: concept
depends_on: []
---

# Concept: Phát hiện trùng lặp Task, Worktree Branch riêng & Tự động mở PR

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Người dùng tạo trước nhiều concept và plan cho các task khác nhau trước khi giao agent thực thi.
- **Symptom & Defect**: Hai task chưa thực hiện dễ xử lý trùng cùng một vấn đề hoặc sửa cùng phạm vi.
- **Symptom & Defect**: Khi thực thi xong trên worktree, agent chưa tự động push nhánh và mở Pull Request theo mẫu chuẩn.
- **Root Cause**: Các task được quản lý tách rời mà thiếu bước quét chéo trạng thái chờ.
- **Root Cause**: Luồng thực thi worktree dừng lại ở bước giữ nhánh cục bộ và thiếu kết nối tự động sang luồng PR.
- **Impact / Blast Radius**: Tốn công sửa trùng lặp, dễ phát sinh merge conflict khi chạy song song, và giảm tốc độ review trên GitHub.

### Goal (Target Technical Outcomes)
- **Core Goal**: Chuẩn hóa vòng đời từ lên concept/plan, cô lập từng task trên worktree riêng, đến tự động mở PR để review.
- **Acceptance Criteria**:
  - `AC-1`: Cảnh báo ngay khi task mới trùng chủ đề hoặc phạm vi với task đang chờ khác (không chặn cứng).
  - `AC-2`: Gợi ý rõ 3 hướng xử lý khi có trùng lặp: gộp task, xếp thứ tự chạy sau, hoặc tiếp tục tạo mới.
  - `AC-3`: Cho phép người tạo task tự chọn chế độ thực thi khi lập task (không chọn cứng); luồng worktree + PR chỉ áp dụng cho các task được chọn theo hướng này.
  - `AC-4`: Hỗ trợ người dùng kết hợp teamwork của Antigravity để thực thi các task đã chọn theo hướng worktree + PR song song, mỗi task một worktree branch riêng.
  - `AC-5`: Khi toàn bộ test PASS trên task thuộc hướng này, agent tự động rebase, push nhánh (không dùng force-push), và mở PR thật vào nhánh chính.
  - `AC-6`: Cập nhật quy chuẩn PR để **title summary và nội dung PR viết bằng tiếng Việt**, bắt buộc ghi nhận **task name** (`task/<slug>` hoặc tên thư mục task) trên PR để truy vết hai chiều (giữ tag Conventional Commit, symbol, command, và path bằng tiếng Anh).
  - `AC-7`: Ghi nhận nhánh và URL PR vào tài liệu task, sau đó dọn worktree cục bộ ngay khi mở PR thành công.
  - `AC-8`: Hỗ trợ khai báo và hiển thị `depends_on` ngay trên `concept.md` và `plan.md`; khi chạy teamwork, task còn chờ task khác sẽ tự vào `blockedTasks` để đợi đợt sau.

## 2. Scope Boundaries
- **In-Scope**:
  - Quét trực tiếp các task chưa hoàn tất để cảnh báo trùng chủ đề và trùng phạm vi.
  - Cho phép người tạo task chọn chế độ thực thi (không ép mặc định cứng).
  - Kết hợp teamwork của Antigravity để chỉ chạy các task được người dùng chọn theo hướng worktree + PR.
  - Push nhánh an toàn với cơ chế chặn nhánh bảo vệ và cấm force-push.
  - Kiểm tra độ sẵn sàng git ngay trên worktree mục tiêu.
  - Chỉnh quy chuẩn PR sang **tiếng Việt** cho phần mô tả PR và bắt buộc ghi nhận **task name** trên PR (giữ Conventional Commit tag, code symbol, path, command bằng tiếng Anh).
  - Tự động mở PR thật khi hoàn tất task từ chế độ worktree hướng PR (chỉ bỏ qua bước hỏi xác nhận trong handoff tự động).
  - Dọn thư mục worktree cục bộ ngay sau khi push và mở PR thành công (giữ nhánh trên remote).
- **Explicit Out-of-Scope**:
  - Ép buộc mọi task phải chạy theo hướng worktree + PR hoặc tự động chọn cứng chế độ thực thi.
  - Tạo file registry hoặc cơ sở dữ liệu chỉ mục tập trung cho toàn bộ task.
  - Bộ điều phối nền tự động chạy không giám sát cho toàn bộ task chưa phân loại.
  - Tự động merge PR vào nhánh chính hoặc tự động phản hồi comment review trên GitHub.
  - Xóa nhánh trên remote sau khi mở PR.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**: Áp dụng **Phương án A (Quét trực tiếp và Nối luồng skill)** để giữ một nguồn sự thật duy nhất:
  - Bước lập concept/plan quét trực tiếp các tài liệu task đang chờ (`draft`, `concept`, `planned`, `planning`, `in-progress`) và bỏ qua task đã xong.
  - Hệ thống so sánh hai tín hiệu: trùng phạm vi triển khai (mức cảnh báo cao) và độ tương đồng chủ đề (mức cảnh báo trung bình).
  - Người tạo task chủ động chọn chế độ thực thi phù hợp (không chọn cứng); chỉ những task được chọn theo hướng worktree + PR mới đi vào luồng tự động mở PR.
  - Khi người dùng kích hoạt teamwork của Antigravity, chỉ các task đã chọn theo hướng worktree + PR được phân phối chạy song song trên các worktree branch riêng.
  - Bước thực thi dùng worktree riêng; sau khi test PASS và rebase sạch, agent đẩy nhánh mới lên remote.
  - Hệ thống kiểm tra trạng thái git của worktree, tạo PR thật bằng **tiếng Việt** theo mẫu PR đã cập nhật, lưu URL PR vào tài liệu task, rồi dọn thư mục worktree cục bộ.
  - Luồng PR chạy độc lập (người dùng tự gọi thủ công) vẫn giữ nguyên bước xác nhận trước khi gọi GitHub API.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart TD
    A["Tạo concept hoặc plan mới"] --> B["Quét trực tiếp các task chưa hoàn tất"]
    B --> C{"Có trùng chủ đề hoặc phạm vi?"}
    C -->|"Có"| D["Cảnh báo và gợi ý: gộp, xếp thứ tự, hoặc tiếp tục"]
    C -->|"Không"| E["Người tạo task tự chọn chế độ thực thi"]
    D --> E
    E --> F{"Task thuộc hướng worktree + PR?"}
    F -->|"Không"| M["Thực thi theo chế độ đã chọn (luồng thông thường)"]
    F -->|"Có"| G["Antigravity teamwork chạy song song trên worktree riêng"]
    G --> H{"Test PASS và rebase sạch?"}
    H -->|"Không"| I["Dừng, giữ worktree để xử lý lỗi hoặc conflict"]
    H -->|"Có"| J["Push nhánh an toàn lên remote"]
    J --> K["Tự động mở PR thật bằng tiếng Việt"]
    K --> L["Lưu branch, PR URL và dọn worktree cục bộ"]
    L --> N["Người dùng review và comment trên GitHub"]
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Push nhầm lên nhánh bảo vệ hoặc ghi đè lịch sử git**
  - *Mặt tiêu cực / Nguy cơ*: Làm hỏng nhánh chính hoặc mất commit của người khác khi tự động hóa bước push.
  - *Cơ chế phòng vệ*: Chặn cứng danh sách nhánh bảo vệ, cấm hoàn toàn force-push, và chỉ cho phép push từ nhánh task riêng.
- **Rủi ro 2: Mở PR khi test chưa đạt, worktree còn file chưa commit, hoặc không có commit mới**
  - *Mặt tiêu cực / Nguy cơ*: Tạo PR rác hoặc PR lỗi lên GitHub làm mất thời gian review.
  - *Cơ chế phòng vệ*: Cổng kiểm tra trước khi mở PR bắt buộc working tree sạch, có commit vượt trước nhánh gốc, và test suite PASS.
- **Rủi ro 3: Lỗi kết nối GitHub hoặc thiếu công cụ tích hợp khi tự động mở PR**
  - *Mặt tiêu cực / Nguy cơ*: Nhánh đã push nhưng không mở được PR; nếu dọn worktree sớm sẽ khó xử lý.
  - *Cơ chế phòng vệ*: Chỉ dọn worktree cục bộ sau khi đã nhận được URL PR hợp lệ từ GitHub; nếu lỗi thì giữ nguyên worktree và báo rõ lý do.
- **Rủi ro 4: Báo trùng nhầm với task đã hoàn tất hoặc bị hủy**
  - *Mặt tiêu cực / Nguy cơ*: Gây nhiễu cảnh báo khiến người dùng bỏ qua cảnh báo thật.
  - *Cơ chế phòng vệ*: Lọc bỏ hoàn toàn các trạng thái đã kết thúc (`done`, `fixed`, `archived`, `cancelled`) trước khi so sánh trùng lặp.
- **Rủi ro 5: Teamwork chạy nhầm vào task không thuộc hướng worktree + PR**
  - *Mặt tiêu cực / Nguy cơ*: Tự động mở PR cho những task người dùng muốn làm trực tiếp trên nhánh hiện tại.
  - *Cơ chế phòng vệ*: Chỉ lọc và phân phối cho teamwork những task có chế độ thực thi là worktree hướng PR; bỏ qua toàn bộ task chọn chế độ khác.
