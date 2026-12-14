---
slug: apply-closeout-gate-and-token-metrics
created_at: 2026-12-14T03:23:55.889Z
status: concept
---

# Concept: Apply Close-Out Gate & Hybrid Token Metrics

## 1. Problem & Goal (Vấn đề & Mục tiêu)

### Problem (Điểm nghẽn & Thiếu sót hiện tại)
- **Context & Trigger**: Kết thúc phiên thực thi `/only-one-apply` và đánh dấu nhiệm vụ hoàn tất (`status: done`).
- **Symptom & Defect**: Nhiệm vụ thường thiếu báo cáo bằng chứng (`evidence.md`), bỏ sót ghi nhận cải tiến (`improvements.md`) khi có lỗi/retry, thiếu thống kê token tiêu thụ, và hay bị Antigravity báo xung đột tệp (IDE file conflict) trên `plan.md` cũng như các tệp mã nguồn trong lúc thực thi.
- **Root Cause**:
  1. Không có cổng chốt nhiệm vụ tập trung (Fail-Closed Gate) trước khi chuyển trạng thái sang `status: done`.
  2. Tiện ích sinh bằng chứng thiếu giao diện dòng lệnh thực thi trực tiếp; tài liệu quy chuẩn tự mâu thuẫn khi bỏ sót `evidence.md`.
  3. Bước ghi nhận cải tiến nằm sau báo cáo Walkthrough cuối hội thoại nên bị bỏ qua khi phiên dừng.
  4. Bộ ghi nhận không tự phân giải thư mục mang tiền tố thời gian (`YYYYMMDDHHmm-<slug>`), dễ ghi lệch thư mục.
  5. Chưa có cơ chế thu thập và hiển thị số lượng token tiêu thụ của phiên thực thi.
  6. Hook kết thúc lượt (`stop:batch-format-typecheck`) âm thầm chạy định dạng ghi đè trực tiếp lên đĩa ngoài kiểm soát của editor buffer IDE.
  7. `/only-one-apply` sửa `plan.md` liên tục sau từng task nhỏ, ép chuyển đổi CRLF sang LF thủ công trên Windows cho mọi tệp, và chưa khóa cứng quyền sở hữu tệp độc quyền giữa Main Agent và Subagents.
- **Impact / Blast Radius**: Mất bằng chứng kiểm thử độc lập, đứt gãy vòng lặp tiến hóa `/only-one-evolve` khi xảy ra lỗi thật, thiếu dữ liệu đo lường chi phí token, và gián đoạn liên tục do phải xử lý IDE file conflict thủ công trên nhiều tệp.

### Goal (Kết quả kỹ thuật mục tiêu)
- **Core Goal**: Đảm bảo mọi phiên `/only-one-apply` phải vượt qua một cổng chốt tự động (Atomic Close-Out Gate) trước khi chuyển `status: done`, đồng thời xuất thống kê token minh bạch dạng Hybrid.
- **Acceptance Criteria**:
  - Cổng chốt tự động phân giải chính xác thư mục task mang tiền tố thời gian `YYYYMMDDHHmm-<slug>`.
  - Cổng chốt bắt buộc sinh thành công `evidence.md` (chứa kết quả test, runtime trials, và bảng Token Usage) trước khi cho phép ghi `status: done`.
  - Nếu thiếu `evidence.md` hoặc lệch phạm vi (scope drift), cổng chốt chặn đóng task và báo lỗi rõ ràng.
  - Nếu phiên chạy phát sinh lỗi, test retry, hoặc ma sát do người dùng báo, hệ thống tự động tạo `improvements.md` trước khi kết thúc phiên.
  - Nếu phiên chạy hoàn toàn trơn tru (không lỗi, không retry, không ma sát), hệ thống không tạo `improvements.md` để tránh sinh file thừa.
  - Bảng thống kê token trong `evidence.md` và báo cáo chat hiển thị tổng token cho lần chạy `only-one-apply`, tách biệt Main Agent và Subagents (nếu có), gắn rõ nhãn độ chính xác (`exact` hoặc `~est`).
  - Triệt tiêu IDE file conflict trên toàn bộ tệp (không riêng `plan.md`): chuyển Hook hậu kiểm sang chế độ chỉ đọc (không tự ghi đè đĩa sau lưng IDE), giữ nguyên line endings gốc trên mọi tệp, khóa quyền sở hữu tệp độc quyền cho từng worker, gom thay đổi trên mỗi tệp thành 1 lần sửa, và giới hạn ghi `plan.md`/`debug.md` tối đa 2 lần/phiên.

## 2. Scope Boundaries (Ranh giới phạm vi)
- **In-Scope**:
  - Thiết kế Atomic Close-Out Gate hợp nhất việc phân giải thư mục timestamp, kiểm tra scope alignment, sinh `evidence.md`, ghi nhận có điều kiện `improvements.md`, và chuyển `status: done`.
  - Bộ thu thập Token Hybrid (ưu tiên số liệu `exact` từ metadata/log phiên cục bộ, tự động fallback sang `~est` từ bộ đếm sự kiện Hook nội bộ).
  - Bổ sung khu vực Token Usage Summary vào cấu trúc `evidence.md` và báo cáo Walkthrough trong chat.
  - Cơ chế chống IDE file conflict toàn diện trên mọi tệp: chuyển Hook hậu kiểm sang chế độ chỉ kiểm tra (read-only), bỏ ép đổi CRLF/LF thủ công trên Windows, khóa quyền sở hữu tệp độc quyền theo Wave/Subagent, gom nhiều sửa đổi trên cùng 1 tệp thành 1 lần ghi, và giảm ghi `plan.md`/`debug.md` xuống tối đa 2 lần/phiên.
  - Chuẩn hóa quy chuẩn `/only-one-apply` để loại bỏ mâu thuẫn tài liệu và đồng bộ thứ tự chốt phiên.
- **Explicit Out-of-Scope**:
  - Không tạo `improvements.md` rỗng hoặc trạng thái `no-friction` khi phiên chạy không có lỗi.
  - Không cộng dồn token xuyên suốt nhiều phiên `/only-one-idea` và `/only-one-plan` (chỉ đo phạm vi phiên `/only-one-apply`).
  - Không gửi request ra ngoài internet hoặc gọi API billing của nhà cung cấp LLM.
  - Không thay đổi kiến trúc kho lưu trữ trung tâm của `/only-one-clean` và `/only-one-evolve`.

## 3. Proposed Solution & Core Mechanism (Giải pháp đề xuất & Cơ chế cốt lõi)
- **Core Mechanism**:
  - **Atomic Close-Out Gate (Fail-Closed)**: Thay thế chuỗi bước chốt rời rạc bằng một cổng đóng gói duy nhất chạy trước khi in báo cáo Walkthrough. Cổng tự động nhận diện thư mục task theo timestamp, chạy kiểm tra scope, thu thập số liệu token, tạo `evidence.md`, chỉ tạo `improvements.md` khi có ghi nhận lỗi/retry/ma sát, rồi mới cập nhật trạng thái `status: done`.
  - **Hybrid Token Collector (Adapter Strategy)**:
    - *Tầng ưu tiên 1 (`exact`)*: Đọc trường đếm token chuẩn từ metadata hoặc nhật ký phiên cục bộ của môi trường IDE nếu sẵn có.
    - *Tầng dự phòng 2 (`~est`)*: Mở rộng bộ theo dõi trạng thái phiên (Hook) để tích lũy số lượt gọi công cụ và dung lượng dữ liệu trao đổi, quy đổi sang ước lượng token và tách riêng phần của Main Agent với Subagents.
    - *Nguyên tắc minh bạch*: Mọi con số bắt buộc gắn nhãn nguồn (`exact` hoặc `~est`) để người dùng phân biệt dữ liệu chính xác và dữ liệu ước lượng.
  - **Universal IDE File Conflict Shield (Áp dụng cho toàn bộ tệp)**:
    - *Hook hậu kiểm không ghi đè ngầm*: Chuyển Hook kết thúc lượt từ tự động ghi đè định dạng trên đĩa sang chế độ chỉ kiểm tra và cảnh báo (read-only), tránh làm lệch editor buffer của IDE sau lưng Agent.
    - *Bảo toàn Line Endings gốc trên mọi tệp*: Loại bỏ yêu cầu ép chuyển đổi CRLF sang LF thủ công trước khi sửa tệp trên Windows; giữ nguyên EOL gốc của từng tệp để tránh tạo diff toàn bộ tệp với tab đang mở.
    - *Quyền sở hữu tệp độc quyền và gom sửa đổi*: Mỗi Subagent chỉ được sửa tập tệp được cấp riêng trong Wave (cấm tuyệt đối chạm `plan.md`/`debug.md` hoặc tệp của worker khác); mọi thay đổi trên cùng 1 tệp phải gom thành 1 lượt sửa duy nhất.
    - *Batch Write cho tài liệu nhiệm vụ*: Giảm số lần ghi `plan.md`/`debug.md` xuống tối đa 2 lần/phiên (đầu phiên `in-progress`, cuối phiên 1 lượt duy nhất qua Atomic Close-Out Gate).
- **Conceptual Flow / Domain Model**:

```mermaid
flowchart LR
    subgraph ApplySession ["Phiên thực thi only-one-apply"]
        Exec["Chạy Waves, Tests và Runtime Trials"]
        Tracker["Hook theo dõi sự kiện, lỗi retry và dung lượng"]
        Exec --> Tracker
    end

    subgraph CloseOutGate ["Atomic Close-Out Gate"]
        Resolve["Phân giải thư mục timestamp task"]
        Scope["Kiểm tra Scope Alignment"]
        Token["Hybrid Token Collector (exact hoặc ~est)"]
        GenEv["Sinh evidence.md (Tests + Trials + Token)"]
        HasFriction{"Có lỗi, retry hoặc ma sát?"}
        GenImp["Tạo improvements.md (pending)"]
        SkipImp["Bỏ qua improvements.md (giữ sạch)"]
        GateCheck{"Đủ evidence.md và sạch scope?"}
        MarkDone["Cập nhật status: done"]
        FailGate["Chặn đóng task và báo lỗi"]
    end

    Exec --> Resolve
    Tracker --> Token
    Tracker --> HasFriction
    Resolve --> Scope
    Scope --> Token
    Token --> GenEv
    GenEv --> HasFriction
    HasFriction -->|"Có"| GenImp
    HasFriction -->|"Không"| SkipImp
    GenImp --> GateCheck
    SkipImp --> GateCheck
    GateCheck -->|"Đạt"| MarkDone
    GateCheck -->|"Thất bại"| FailGate
    MarkDone --> Report["In Walkthrough + Bảng Token + Hỏi bổ sung ma sát"]
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: IDE thay đổi định dạng log nội bộ hoặc chặn quyền đọc nhật ký phiên**
  - *Mặt tiêu cực / Nguy cơ*: Bộ đọc `exact` ném ngoại lệ khiến toàn bộ cổng chốt bị treo và không thể đóng task.
  - *Cơ chế phòng vệ*: Tách riêng tầng thu thập token theo cơ chế fail-open; khi không đọc được nguồn `exact`, tự động chuyển sang nguồn `~est` từ Hook nội bộ và ghi rõ trạng thái dự phòng.
- **Rủi ro 2: Rò rỉ dữ liệu nhạy cảm khi đọc nhật ký phiên**
  - *Mặt tiêu cực / Nguy cơ*: Trích xuất nhầm nội dung prompt hoặc bí mật (secrets) từ log IDE vào `evidence.md`.
  - *Cơ chế phòng vệ*: Bộ đọc chỉ trích xuất các trường số học (input/output/cache tokens, tool call count, byte size) và bỏ qua hoàn toàn nội dung văn bản thô.
- **Rủi ro 3: Ghi nhầm hoặc tạo trùng thư mục task khi thiếu tiền tố thời gian**
  - *Mặt tiêu cực / Nguy cơ*: Sinh ra thư mục task mới không có tiền tố `YYYYMMDDHHmm-`, làm gãy liên kết với `plan.md` và bước lưu trữ `/only-one-clean`.
  - *Cơ chế phòng vệ*: Chuẩn hóa bộ phân giải thư mục chấp nhận cả đường dẫn trực tiếp, tên thư mục đầy đủ, hoặc slug sạch rồi khớp duy nhất với thư mục timestamp hiện có; báo lỗi nếu không tìm thấy hoặc trùng lặp.
- **Rủi ro 4: Số liệu ước lượng `~est` sai lệch so với hóa đơn thực tế**
  - *Mặt tiêu cực / Nguy cơ*: Người dùng hiểu nhầm số ước lượng là chi phí billing chính xác tuyệt đối.
  - *Cơ chế phòng vệ*: Hiển thị bắt buộc ký hiệu `~est` kèm chú thích phương pháp tính trong cả `evidence.md` lẫn báo cáo chat.
- **Rủi ro 5: Người dùng phát hiện ma sát mới sau khi cổng chốt đã đóng task sạch**
  - *Mặt tiêu cực / Nguy cơ*: Không thể ghi nhận thêm điểm cải tiến sau khi báo cáo Walkthrough đã in xong.
  - *Cơ chế phòng vệ*: Duy trì câu hỏi xác nhận cuối chat và cho phép kích hoạt ghi bổ sung `improvements.md` vào đúng thư mục task đã phân giải ngay cả sau khi `status: done`.
- **Rủi ro 6: Mất tiến độ đã làm nếu phiên bị ngắt giữa chừng khi chưa ghi `[x]` vào `plan.md`**
  - *Mặt tiêu cực / Nguy cơ*: Khi không ghi `[x]` sau từng file, nếu phiên bị dừng đột ngột thì `plan.md` chưa phản ánh các task đã hoàn tất.
  - *Cơ chế phòng vệ*: Khi có lỗi dừng giữa chừng (abort/retry ceiling), thực hiện 1 lần flush trạng thái `[x]`/`[/]` an toàn trước khi thoát; ở lần chạy lại, đối chiếu thêm trạng thái file thực tế trên git working tree để khôi phục đúng điểm dừng.
