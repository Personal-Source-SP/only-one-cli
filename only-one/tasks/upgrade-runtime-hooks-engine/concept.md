---
slug: upgrade-runtime-hooks-engine
created_at: 2026-12-13T14:17:00+07:00
status: concept
---

# Concept: Nâng cấp Tầng Runtime Hooks Đa Nền Tảng (Single-Process Dispatcher & Active Guards)

## 1. Problem & Goal (Vấn đề & Mục tiêu)

### Problem (Điểm nghẽn & Thiếu sót hiện tại)
- **Context & Trigger**: Hệ thống hooks hiện tại vận hành khi AI agent gọi lệnh shell, chỉnh sửa tệp hoặc cài đặt lại cấu hình trên nhiều hệ điều hành (Windows, macOS, Linux) và nhiều IDE (Claude Code, Antigravity).
- **Symptom & Defect**:
  - Toàn bộ 4 hooks hiện có viết bằng Bash script, hoạt động thiếu ổn định trên Windows PowerShell và không có cấu hình bật/tắt theo mức độ kiểm soát.
  - Hook định dạng mã nguồn chạy sau từng thao tác chỉnh sửa riêng lẻ gây chậm, đồng thời thiếu cơ chế chặn sửa mù (chỉnh sửa tệp chưa đọc), chặn lệnh phá hủy, chặn lách kiểm tra commit (`--no-verify`), cảnh báo tệp tài liệu rác và theo dõi lỗi MCP.
  - Bộ cài đặt hooks ghi đè trực tiếp tệp cấu hình IDE thay vì gộp an toàn (merge-safe), gây rủi ro mất cấu hình cá nhân của người dùng.
- **Root Cause**: Thiếu kiến trúc Runtime Hooks thống nhất bằng Node.js có lớp chuẩn hóa payload đa IDE, chạy gộp trên một tiến trình Dispatcher và quản lý vòng đời cài đặt theo định danh hook.
- **Impact / Blast Radius**: Rủi ro mất cấu hình cá nhân khi cài đặt, độ trễ cao trên Windows, AI dễ sửa mù hoặc lách cổng chất lượng mà không bị chặn ở tầng runtime.

### Goal (Kết quả kỹ thuật mục tiêu)
- **Core Goal**: Xây dựng hệ thống Runtime Hooks đa nền tảng theo **Phương án B (Single-Process Dispatcher + Tiered Profiles + Merge-Safe Bridge)** tích hợp đầy đủ 4 lớp phòng vệ cốt lõi sẵn có và 4 hooks thực chiến mới từ ECC (Block `--no-verify` & Pre-Commit Quality, Destructive Shell Guard, Anti-Doc-Sprawl Warning, MCP Health Tracker).
- **Acceptance Criteria**:
  - **100% Node.js Cross-Platform**: Thay thế toàn bộ bash scripts bằng runtime Node.js chạy đồng nhất trên Windows, macOS và Linux với giới hạn kích thước input và timeout cứng.
  - **Single-Process Dispatcher**: Gom toàn bộ kiểm tra cùng sự kiện vào 1 tiến trình `PreToolUse` và 1 tiến trình `PostToolUse`/`Stop` để triệt tiêu độ trễ cold-start trên Windows.
  - **Tiered Profiles & Granular Control**: Hỗ trợ 3 mức cấu hình (`minimal`, `standard`, `strict`) cùng biến môi trường tắt tổng và tắt lẻ theo từng Hook ID mà không vô hiệu hóa lớp bảo vệ secret.
  - **8 Lớp Kiểm soát Runtime Phân Tách Rõ**:
    - *Nhóm Fail-Closed (`minimal`+)*: Chặn lộ secret, bảo vệ tệp cấu hình an toàn, chặn lệnh nặng khi lập kế hoạch, chặn `--no-verify` và lỗi nghiêm trọng trước `git commit`, chặn lệnh shell phá hủy trên cả Bash lẫn PowerShell.
    - *Nhóm Chủ động & Chất lượng (`standard`+)*: GateGuard chống sửa mù (yêu cầu đã đọc/tìm tệp trong phiên, có ngoại lệ hợp lý và công tắc tắt riêng), Batch `Stop` format/typecheck/quét `console.log`, cảnh báo tạo tệp Markdown rác ngoài vùng chuẩn, và theo dõi sức khỏe MCP khi gọi lỗi liên tiếp.
  - **Multi-IDE Adapter & Graceful Fallback**: Chuẩn hóa payload qua lại cho Claude Code và Antigravity; tự hạ cấp an toàn với các kiểm tra phụ thuộc sự kiện `Stop` hoặc trạng thái phiên trên IDE không hỗ trợ.
  - **Merge-Safe & Idempotent Installer**: Gắn định danh ổn định cho mọi hook do hệ thống quản lý; bảo toàn 100% hooks cá nhân của người dùng khi cài đặt, cập nhật hoặc gỡ bỏ.

## 2. Scope Boundaries (Ranh giới phạm vi)

- **In-Scope**:
  - Kiến trúc 2 Single-Process Dispatchers bằng Node.js (`PreToolUse` và `PostToolUse`/`Stop`/`PostToolUseFailure`) kèm lớp Adapter đa IDE (Claude Code, Antigravity).
  - Bộ 3 Runtime Profiles (`minimal`, `standard`, `strict`) và cơ chế cờ bật/tắt theo Hook ID.
  - 4 hooks nâng cấp từ bản cũ (No-Secrets, Protect-Configs, Block-Heavy-Planning, Batch Stop Format/Typecheck/Console.log) + GateGuard + 4 hooks mới từ ECC (Block `--no-verify` & Pre-Commit Guard, Destructive Shell Guard, Anti-Doc-Sprawl Warning, MCP Health Tracker).
  - Bộ quản lý trạng thái phiên nhẹ phục vụ GateGuard (lưu lịch sử đọc/tìm), Batch Stop (lưu danh sách tệp vừa sửa) và MCP Health Tracker (đếm lỗi liên tiếp).
  - Nâng cấp trình cài đặt hooks sang cơ chế Merge-Safe quản lý theo định danh hook và metadata kiểm định tính toàn vẹn.
- **Explicit Out-of-Scope**:
  - Không triển khai các hooks thuộc tầng Context & Learning (`suggest-compact`, `context-gate`, `SessionStart`/`PreCompact` memory persistence, `continuous-learning` observer) — giữ cho Hướng 3.
  - Không triển khai Hookify DSL runtime, Dev server / Tmux blocker, Desktop notification hay Cost tracker / Metrics SQLite.
  - Không chỉnh sửa nội dung các SDLC skills đã hoàn thiện ở đợt trước.

## 3. Proposed Solution & Core Mechanism (Giải pháp đề xuất & Cơ chế cốt lõi)

- **Core Mechanism**:
  - **Lớp Chuẩn hóa Đa IDE (Normalization Adapter)**: Mọi sự kiện từ Claude Code hoặc Antigravity đều đi qua lớp chuyển đổi sang định dạng trung lập trước khi vào Dispatcher, sau đó ánh xạ ngược kết quả quyết định (allow/deny/warn) đúng giao thức của từng IDE.
  - **Phân tách Fail-Closed và Fail-Open**: Các kiểm tra bảo mật và chống phá hủy áp dụng **fail-closed** (nếu input bị cắt cụt, quá hạn timeout hoặc lỗi thực thi thì chặn an toàn). Các kiểm tra chất lượng và cảnh báo áp dụng **fail-open** (ghi cảnh báo rõ ràng nhưng không làm tê liệt phiên làm việc).
  - **Quản lý Trạng thái Phiên Nhẹ (Ephemeral Session State)**: Lưu tệp trạng thái nhỏ theo phiên để ghi nhận 3 thông tin: danh sách tệp đã đọc/tìm (phục vụ GateGuard), danh sách tệp đã chỉnh sửa trong lượt (phục vụ Batch `Stop`), và bộ đếm lỗi liên tiếp theo tên MCP server (phục vụ MCP Health Tracker).
  - **Cài đặt Merge-Safe Theo Định Danh**: Mỗi mục hook do hệ thống sở hữu mang một định danh ổn định. Khi cài đặt hoặc cập nhật, trình cài đặt chỉ thay thế đúng các mục mang định danh quản lý và giữ nguyên toàn bộ cấu hình khác của người dùng.
- **Conceptual Flow / Domain Model**:

```mermaid
flowchart TD
    subgraph Adapter ["1. Multi-IDE Normalization & Profile Gate"]
        IDE["IDE Event (Claude Code / Antigravity)"] --> Norm["Payload Adapter + Input Limit + Timeout"]
        Norm --> Profile["Profile & Hook-ID Filter (minimal / standard / strict)"]
    end

    subgraph Pre ["2. PreToolUse Single Dispatcher"]
        Profile -->|"PreToolUse"| Safety["Fail-Closed Safety: No-Secrets, Protect-Configs, Block-Heavy, Block --no-verify, Destructive Shell"]
        Safety -->|"Pass"| Active["Active Guards: GateGuard, Anti-Doc-Sprawl, MCP Health Check"]
        Active -->|"Allow / Deny / Warn"| Exec["Tool Execution"]
    end

    subgraph PostStop ["3. PostToolUse, Failure & Batch Stop Dispatcher"]
        Exec -->|"PostToolUse"| State["Session State Tracker (Read History & Edited Files)"]
        Exec -->|"PostToolUseFailure"| McpFail["MCP Failure Counter"]
        State -->|"Event Stop"| Batch["Fail-Open Batch Quality: Format, Typecheck, Console.log"]
    end

    subgraph Lifecycle ["4. Merge-Safe Hook Installer"]
        CLI["Hook Installer"] -->|"Managed Stable IDs"| Merge["Merge Into User Settings + Idempotent Uninstall"]
    end
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)

- **Rủi ro 1 — Khác biệt Event & Payload giữa các IDE (Antigravity vs Claude Code)**: Một số IDE không phát sự kiện `Stop` hoặc `PostToolUseFailure`, hoặc gửi cấu trúc tham số khác biệt.
  - *Cơ chế phòng vệ*: Tách biệt hoàn toàn Adapter khỏi lõi Dispatcher; tự động hạ cấp (graceful fallback) cho Batch `Stop` và MCP Failure Tracker khi IDE không phát sự kiện tương ứng, tuyệt đối không làm hỏng thao tác chính.
- **Rủi ro 2 — GateGuard chặn nhầm gây ức chế cho lập trình viên**: Chặn thao tác chỉnh sửa tệp mới tạo, sửa khoảng trắng/comment hoặc chỉnh sửa hợp lệ sau khi đã tìm kiếm sẽ khiến người dùng tắt toàn bộ hooks.
  - *Cơ chế phòng vệ*: Chỉ bật GateGuard từ profile `standard` trở lên; tự động miễn trừ khi tệp đã có trong lịch sử đọc/tìm của phiên hoặc thay đổi nhỏ không ảnh hưởng logic; cung cấp công tắc tắt riêng Hook ID của GateGuard mà vẫn giữ nguyên lớp bảo vệ secret và chống phá hủy.
- **Rủi ro 3 — Độ trễ cao hoặc treo tiến trình trên Windows**: Quá tải stdin, chạy `tsc` trên dự án lớn hoặc lệnh ngoài không kết thúc kịp có thể làm đơ phiên làm việc của agent.
  - *Cơ chế phòng vệ*: Chạy gộp trên 1 tiến trình Dispatcher duy nhất mỗi event, áp đặt giới hạn dung lượng stdin tối đa và timeout cứng (idle timeout + execution timeout), chạy Batch `Stop` theo phạm vi tệp đã sửa.
- **Rủi ro 4 — Xung đột hoặc mất cấu hình cá nhân khi cài/gỡ hooks**: Người dùng có sẵn hooks hoặc cài đặt riêng trong tệp cấu hình IDE.
  - *Cơ chế phòng vệ*: Merge JSON theo định danh hook quản lý (idempotent), sao lưu trước khi ghi khi tệp gốc có cú pháp lỗi (fail-closed không ghi đè tệp JSON hỏng), và chỉ xóa đúng các mục do hệ thống sở hữu khi gỡ cài đặt.
- **Rủi ro 5 — Nhận diện nhầm lệnh phá hủy trên PowerShell & Bash**: Chuỗi lệnh phức tạp hoặc câu lệnh chứa tham số giống lệnh nguy hiểm trong chuỗi văn bản có thể gây chặn nhầm hoặc bỏ lọt.
  - *Cơ chế phòng vệ*: Chuẩn hóa bộ nhận diện riêng cho cả cú pháp Bash và PowerShell, tách rõ danh sách lệnh chặn cứng (như `--no-verify`, `push --force` lên nhánh chính, `reset --hard`, `rm -rf`) và bao phủ đầy đủ bằng test case biên trước khi kích hoạt.
