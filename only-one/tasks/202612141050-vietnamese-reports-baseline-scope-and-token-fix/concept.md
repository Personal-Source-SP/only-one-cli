---
slug: vietnamese-reports-baseline-scope-and-token-fix
created_at: 2026-12-14T03:50:33.168Z
status: concept
---

# Concept: Chuẩn hóa báo cáo tiếng Việt, sửa parser/baseline scope, thu thập token thực tế và chọn chế độ Apply

## 1. Problem & Goal (Vấn đề & Mục tiêu)

### Problem (Điểm nghẽn & Thiếu sót hiện tại)
- **Context & Trigger**: Người dùng vận hành chuỗi workflow `only-one-*` (gồm plan, debug, apply, doctor, clean, evolve, setup) trên các dự án có nhiều plan nối tiếp nhau chưa kịp commit hoặc cần cô lập nhánh khi triển khai.
- **Symptom & Defect**:
  1. Báo cáo trên khung chat của phần lớn skill `only-one-*` vẫn hiển thị tiếng Anh thay vì tiếng Việt.
  2. Tài liệu chẩn đoán sinh ra bởi `only-one-debug` dùng hoàn toàn tiếng Anh, lệch chuẩn so với `concept.md` và `plan.md`.
  3. Trình đếm tiến độ plan đếm dư 1 task pending giả khi file plan chứa ví dụ heading bên trong khối diff; đồng thời cổng đóng task (`close-out`) buộc phải bỏ qua kiểm tra phạm vi vì working tree có sẵn file chưa commit từ plan trước.
  4. Chỉ số token trong báo cáo task và bằng chứng kiểm chứng luôn trả về `0` hoặc không thu thập được số liệu thực tế.
  5. Bước kết thúc `/only-one-plan` chỉ đưa ra một lệnh tĩnh mà không cho phép chọn chế độ thực thi (nhánh hiện tại, worktree tự động merge, worktree không merge, hay nhánh mới tại chỗ).
- **Root Cause**:
  1. 13/18 skill `only-one-*` thiếu quy tắc ngôn ngữ bắt buộc và còn giữ mẫu báo cáo tiếng Anh.
  2. Skill `only-one-debug` không có ràng buộc ngôn ngữ tiếng Việt và dùng template tiếng Anh.
  3. Bộ phân tích markdown không loại bỏ các khối mã rào chắn (fenced code block) và thiếu mốc đầu dòng; bộ kiểm tra phạm vi đối chiếu toàn bộ trạng thái Git hiện tại mà không trừ phần thay đổi có sẵn trước khi chạy apply.
  4. Bộ thu thập token chỉ đọc trường lồng nhau `usage`, trong khi nhật ký phiên của IDE lưu các bộ đếm token trực tiếp ở cấp gốc bản ghi; ngoài ra thiếu cơ chế tự động định vị nhật ký phiên hiện tại và các subagent con.
  5. Schema `plan.md` và giao thức bàn giao từ `/only-one-plan` sang `/only-one-apply` chưa có metadata chế độ thực thi (`apply_mode`) và thiếu quy trình merge an toàn sau khi chạy trong worktree.
- **Impact / Blast Radius**: Giảm trải nghiệm đọc hiểu báo cáo trên khung chat, làm sai lệch số lượng task hoàn thành, vô hiệu hóa cổng kiểm tra phạm vi Fail-Closed khi làm việc liên tục nhiều plan, mất hoàn toàn dữ liệu đo lường chi phí token thực tế, và buộc người dùng tự thao tác Git/worktree thủ công khi cần cô lập thay đổi.

### Goal (Kết quả kỹ thuật mục tiêu)
- **Core Goal**: Đồng bộ 100% báo cáo khung chat và tài liệu debug sang tiếng Việt, đảm bảo bộ đếm task và kiểm tra phạm vi chính xác tuyệt đối ngay cả trên dirty working tree, tự động thu thập số liệu token thực tế (Main Agent + Subagents), và bổ sung bộ chọn chế độ Apply thông minh (Smart Default + 1 chạm) ngay tại bước `/only-one-plan`.
- **Acceptance Criteria**:
  - Toàn bộ 18 skill `only-one-*` đều áp dụng quy tắc ngôn ngữ tiếng Việt cho báo cáo khung chat và tài liệu sinh ra (giữ nguyên thuật ngữ kỹ thuật, ký hiệu code, lệnh CLI và đường dẫn bằng tiếng Anh), được khóa bằng kiểm thử tự động.
  - Tài liệu `debug.md` và mẫu báo cáo của `only-one-debug` hiển thị hoàn chỉnh bằng tiếng Việt, đồng nhất với `concept.md` và `plan.md`.
  - Trình đếm tiến độ plan và kiểm tra phạm vi bỏ qua hoàn toàn mọi dòng heading nằm trong khối mã rào chắn (fenced code block), không bao giờ đếm nhầm ví dụ trong diff thành task thật.
  - Khi bắt đầu `/only-one-apply`, hệ thống chụp ảnh nền (baseline snapshot) danh sách file dirty và hash nội dung ngoài repo; lúc đóng task, cổng kiểm tra chỉ đối chiếu phần thay đổi phát sinh trong phiên hiện tại mà không cần bỏ qua kiểm tra phạm vi.
  - Bộ thu thập token tự động tìm nhật ký phiên khớp workspace hiện tại, đọc đúng các trường số token cấp gốc, cộng gộp token từ các subagent được gọi trong phiên và hiển thị rõ nhãn `exact` hoặc `~est` trên cả báo cáo chat lẫn tài liệu bằng chứng.
  - Cuối `/only-one-plan`, hệ thống tự động gợi ý chế độ mặc định theo quy tắc minh bạch và hiển thị bảng chọn 4 chế độ Apply (`current-branch`, `worktree-auto-merge`, `worktree-no-merge`, `new-branch`), lưu lựa chọn vào frontmatter `plan.md` (`apply_mode`) và vẫn cho phép ghi đè bằng cờ lệnh khi chạy `/only-one-apply`.
  - Chế độ `worktree-auto-merge` chỉ tự động merge (hỗ trợ `--no-ff` hoặc `squash`) và dọn worktree khi 100% kiểm thử PASS cùng Close-Out Gate hợp lệ; khi phát sinh xung đột, hệ thống dừng an toàn, giữ nguyên worktree và bàn giao sang `/only-one-conflict`.

## 2. Scope Boundaries (Ranh giới phạm vi)
- **In-Scope**:
  - Chuẩn hóa quy tắc ngôn ngữ tiếng Việt và Việt hóa mẫu báo cáo khung chat cho toàn bộ 18 skill `only-one-*`.
  - Việt hóa template tài liệu `debug.md` của `only-one-debug`.
  - Xây dựng cơ chế lọc bỏ fenced code block dùng chung cho trình phân tích task và kiểm tra phạm vi.
  - Xây dựng cơ chế Baseline Snapshot (file + content hash) lưu ngoài thư mục dự án cho phiên `/only-one-apply` và tích hợp đối chiếu delta vào cổng đóng task.
  - Nâng cấp bộ thu thập token để đọc trường cấp gốc, tự động định vị nhật ký phiên khớp workspace, tổng hợp token subagent và giữ cơ chế dự phòng ước lượng.
  - Bổ sung Bộ chọn chế độ Apply thông minh (Hướng 3: Smart Default + 4 chế độ gồm `current-branch`, `worktree-auto-merge`, `worktree-no-merge`, `new-branch`) vào `/only-one-plan`, lưu `apply_mode` trong frontmatter `plan.md`, và tích hợp luồng thực thi + auto-merge an toàn vào `/only-one-apply`.
  - Bổ sung kiểm thử tự động xác minh cả 5 nhóm tính năng/sửa lỗi trên.
- **Explicit Out-of-Scope**:
  - Không dịch nội dung lệnh hướng dẫn nội bộ dành cho agent trong các skill nếu không phải mẫu báo cáo chat hoặc template tài liệu đầu ra (tránh làm tăng token hệ thống hoặc hỏng tiêu chuẩn ASD-STE100).
  - Không thay đổi giao diện người dùng (CLI không có UI web/desktop cho luồng này).
  - Không gọi API tính phí bên ngoài hay đọc/lưu nội dung văn bản hội thoại khi thống kê token.
  - Không tự động giải quyết xung đột Git trong chế độ `worktree-auto-merge` (bắt buộc dừng an toàn và bàn giao `/only-one-conflict`).
  - Không thêm hoặc bớt định danh hook mới trong bộ 15 hook hệ thống hiện có.

## 3. Proposed Solution & Core Mechanism (Giải pháp đề xuất & Cơ chế cốt lõi)
- **Core Mechanism** (Chọn **Option A + Hướng 3 Smart Apply Mode Picker**):
  1. **Chuẩn hóa ngôn ngữ toàn hệ sinh thái**: Bổ sung ràng buộc ngôn ngữ tiếng Việt thống nhất vào toàn bộ 18 skill `only-one-*`, Việt hóa toàn bộ khung báo cáo chat và template `debug.md`, kèm bộ kiểm tra tự động đảm bảo mọi skill `only-one-*` luôn tuân thủ chuẩn này.
  2. **Bộ phân tích Markdown an toàn**: Trước khi trích xuất danh sách task hoặc tệp mục tiêu từ tài liệu kế hoạch, hệ thống loại bỏ toàn bộ nội dung bên trong các khối mã rào chắn và chỉ nhận diện tiêu đề task bắt đầu ngay đầu dòng.
  3. **Kiểm tra phạm vi dựa trên Baseline Snapshot**: Ngay khi bắt đầu phiên thực thi plan, hệ thống chụp danh sách tệp đang thay đổi sẵn kèm chữ ký nội dung (hash) vào thư mục tạm ngoài repo. Tại cổng đóng task, hệ thống tính phần thay đổi thực sự phát sinh trong phiên (tệp mới thay đổi hoặc tệp cũ có hash bị biến đổi thêm) để đối chiếu với kế hoạch, sau đó tự động dọn ảnh nền khi đóng task thành công.
  4. **Thu thập Token đa nguồn tự động**: Bộ thu thập ưu tiên đọc đường dẫn nhật ký do người dùng chỉ định; nếu không có, hệ thống tự động tìm nhật ký phiên mới nhất khớp với workspace hiện tại. Bộ đọc hỗ trợ cả cấu trúc trường token lồng nhau lẫn trường cấp gốc (`input_tokens`, `cache_read_tokens`, `output_tokens`), tự động lần theo các lệnh gọi subagent để cộng gộp token nhánh con, và tự động chuyển sang cơ chế ước lượng từ dữ liệu phiên nếu nhật ký cục bộ không khả dụng.
  5. **Bộ chọn chế độ Apply thông minh (Smart Default + Override)**:
     - Cuối `/only-one-plan`, hệ thống đặt mặc định là `current-branch` (chạy trực tiếp trên nhánh hiện tại kết hợp Baseline Snapshot) và hiển thị bảng chọn 4 chế độ (`current-branch`, `worktree-auto-merge`, `worktree-no-merge`, `new-branch`); chỉ gợi ý `worktree-no-merge` khi là refactor breaking lớn hoặc khi người dùng chủ động yêu cầu cô lập worktree.
     - Người dùng duyệt 1 chạm hoặc đổi số, lựa chọn được ghi vào frontmatter `apply_mode` của `plan.md` và vẫn cho phép ghi đè bằng cờ lệnh lúc chạy `/only-one-apply`.
     - Khi chạy ở chế độ `worktree-auto-merge`, hệ thống chỉ thực hiện merge về nhánh gốc (theo kiểu `--no-ff` hoặc `squash`) và dọn worktree sau khi toàn bộ kiểm thử PASS và Close-Out Gate đạt chuẩn.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    Plan["Kết thúc /only-one-plan"] --> Suggest["Gợi ý Smart Default và hiện bảng 4 chế độ Apply"]
    Suggest --> Mode{"Chế độ Apply đã chốt"}
    Mode -->|"current-branch hoặc new-branch"| Snap["Chụp Baseline Snapshot (file và hash) ngoài repo"]
    Mode -->|"worktree-auto-merge hoặc worktree-no-merge"| WT["Khởi tạo Worktree riêng trên nhánh task"]
    Snap --> Parse["Phân tích plan (đã lọc fenced code block)"]
    WT --> Parse
    Parse --> Exec["Thực thi Waves và kiểm thử"]
    Exec --> Close["Kích hoạt Close-Out Gate"]
    Close --> Delta["Tính Delta thay đổi thực tế (trừ Baseline)"]
    Close --> Token["Tự động dò Transcript khớp Workspace và Subagents"]
    Delta --> Verify{"Khớp phạm vi và đủ bằng chứng?"}
    Token --> Verify
    Verify -->|"Lệch phạm vi"| Reject["Chặn Fail-Closed và liệt kê file lệch"]
    Verify -->|"Hợp lệ"| MergeGate{"Chế độ worktree-auto-merge?"}
    MergeGate -->|"Không"| Report["Ghi evidence (kèm Token) và báo cáo Tiếng Việt"]
    MergeGate -->|"Có"| AutoMerge["Thử merge về nhánh gốc (--no-ff hoặc squash)"]
    AutoMerge -->|"Thành công"| Cleanup["Dọn Worktree và xuất báo cáo Tiếng Việt"]
    AutoMerge -->|"Xung đột"| Conflict["Giữ nguyên Worktree và bàn giao /only-one-conflict"]
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Rò rỉ nội dung nhạy cảm khi quét nhật ký phiên cục bộ**
  - *Mặt tiêu cực / Nguy cơ*: Đọc nhầm chuỗi văn bản hội thoại hoặc secret vào tài liệu bằng chứng hoặc log đầu ra.
  - *Cơ chế phòng vệ*: Bộ đọc chỉ trích xuất các trường số học đếm token và mã định danh subagent; tuyệt đối bỏ qua nội dung tin nhắn, prompt và kết quả công cụ.
- **Rủi ro 2: Chọn nhầm nhật ký phiên của dự án khác khi mở nhiều workspace song song**
  - *Mặt tiêu cực / Nguy cơ*: Báo cáo hiển thị số token sai lệch lấy từ một cuộc hội thoại thuộc repo khác.
  - *Cơ chế phòng vệ*: Đối chiếu đường dẫn workspace trong metadata phiên và ưu tiên nhật ký có thời điểm cập nhật nằm trong khung thời gian thực thi từ lúc chụp baseline.
- **Rủi ro 3: Phình hoặc sót phạm vi khi 2 plan liên tiếp chỉnh sửa trên cùng một tệp**
  - *Mặt tiêu cực / Nguy cơ*: Nếu baseline chỉ lưu tên tệp, việc agent sửa nhầm vào một tệp vốn đã dirty từ plan trước sẽ bị bỏ lọt.
  - *Cơ chế phòng vệ*: Baseline lưu kèm hash nội dung của từng tệp dirty ban đầu; nếu hash thay đổi trong phiên hiện tại, tệp đó vẫn được tính vào danh sách thay đổi thực tế để kiểm tra phạm vi.
- **Rủi ro 4: Ảnh nền Baseline làm bẩn Git working tree hoặc còn tồn dư khi phiên bị hủy giữa chừng**
  - *Mặt tiêu cực / Nguy cơ*: Tệp snapshot xuất hiện trong trạng thái Git gây sai lệch ngược lại cho chính bộ kiểm tra phạm vi.
  - *Cơ chế phòng vệ*: Lưu ảnh nền hoàn toàn trong thư mục tạm của hệ điều hành (định danh theo hash của workspace và task), tự động xóa sau khi đóng task thành công và ghi đè sạch khi khởi chạy phiên mới.
- **Rủi ro 5: Mất dữ liệu hoặc hỏng nhánh gốc khi tự động merge worktree gặp xung đột hoặc nhánh gốc đang dirty**
  - *Mặt tiêu cực / Nguy cơ*: Lệnh merge tự động làm hỏng thay đổi chưa commit trên nhánh gốc hoặc xóa mất worktree trước khi xử lý conflict.
  - *Cơ chế phòng vệ*: Kiểm tra nhánh gốc sạch trước khi merge; nếu nhánh gốc đang dirty hoặc merge phát sinh xung đột, hủy thao tác merge ngay lập tức, giữ nguyên toàn vẹn nhánh và thư mục worktree, sau đó hướng dẫn người dùng chuyển sang `/only-one-conflict` hoặc commit nhánh gốc trước.
- **Rủi ro 6: Phá vỡ kiểm chuẩn ASD-STE100 khi bổ sung quy tắc tiếng Việt vào 18 skill**
  - *Mặt tiêu cực / Nguy cơ*: Văn bản mới làm vượt giới hạn độ dài câu hoặc vi phạm bộ lint tự động của skill.
  - *Cơ chế phòng vệ*: Viết quy tắc ngắn gọn theo chuẩn câu chủ động và chạy bộ kiểm thử chất lượng skill trên toàn bộ 18 tệp trước khi hoàn tất.
