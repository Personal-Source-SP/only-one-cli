---
slug: upgrade-subagents-ide-compat
created_at: 2026-12-13T15:03:08+07:00
status: concept
---

# Concept: Chuẩn hóa Tương thích Công cụ Đa IDE và Nâng cấp Hệ thống Subagents

## 1. Problem & Goal (Vấn đề & Mục tiêu)

### Problem (Điểm nghẽn & Thiếu sót hiện tại)
- **Context & Trigger**: Hệ thống phân phối 4 subagents (`codebase-scout`, `terminal-runner`, `api-tester`, `browser-tester`) sang nhiều IDE khác nhau (Antigravity, Claude Code, Cursor) và vận hành luồng Hybrid Review đa chiều.
- **Symptom & Defect**:
  - Subagent khảo sát mã nguồn (`codebase-scout`) bị lỗi khởi chạy trên Antigravity vì khai báo tên công cụ không tồn tại trong registry của IDE đích (`unknown tool`).
  - Khảo sát mã nguồn hiện chưa có vòng lặp tinh chỉnh ngữ cảnh có giới hạn cho các kho mã nguồn lớn và chưa chuẩn hóa đầu ra bảng mẫu tham chiếu (`Patterns to Mirror`).
  - Luồng Hybrid Review đã có động cơ gộp lỗi và phản biện nhưng vẫn thiếu 2 subagents chỉ đọc chuyên trách (`security-reviewer` và `skeptic-verifier`) để tách bạch ngữ cảnh và quyền hạn.
  - Các subagents hiện có tồn tại lỗi/thiếu sót thực chiến: bộ sinh script kiểm thử API tuần tự hóa JSON sai cho `body` và chưa che secret khi lưu bằng chứng; danh sách tool của `browser-tester` bị lệch giữa manifest và file đặc tả; log terminal chưa che secret và chưa phân loại lỗi tự động; thiếu lớp phòng vệ chống prompt-injection gián tiếp trên toàn bộ subagents.
- **Root Cause**: Định nghĩa subagent hiện viết cứng một danh sách tên công cụ dùng chung cho mọi IDE thay vì ánh xạ theo từng IDE đích và kiểm định tính hợp lệ trước khi phân phối.
- **Impact / Blast Radius**: Subagent khảo sát bị vô hiệu hóa khi chạy thực tế trên Antigravity, tăng nguy cơ lỗi tương tự khi cài sang Claude Code hoặc Cursor, và giảm tính độc lập của pha review bảo mật/phản biện.

### Goal (Kết quả kỹ thuật mục tiêu)
- **Core Goal**: Triển khai **Phương án B (IDE-Aware Tool Mapping + Iterative Scout + 2 Dedicated Review Subagents)** nhằm loại bỏ vĩnh viễn lỗi không tương thích tên công cụ đa IDE, nâng cấp chất lượng khảo sát ngữ cảnh và hoàn thiện đội hình 6 subagents gọn nhẹ, chuẩn lockfile.
- **Acceptance Criteria**:
  - **Ánh xạ công cụ theo từng IDE (IDE-Aware Tool Mapping)**: Tách năng lực công cụ trừu tượng khỏi tên công cụ cụ thể; bộ cài đặt tự động chuyển đổi sang tên công cụ hợp lệ của Antigravity, Claude Code và Cursor khi ghi tệp subagent.
  - **Kiểm định tương thích tự động**: Bộ kiểm định phát hiện và chặn mọi tên công cụ không thuộc danh mục hợp lệ của IDE đích trước khi phát hành.
  - **Khảo sát lặp có trần (`codebase-scout`)**: Hỗ trợ chu trình **Iterative Retrieval** (`DISPATCH` → `EVALUATE` → `REFINE`, tối đa 3 chu kỳ), giữ nguyên chế độ chỉ đọc và trả về Technical Digest kèm bảng `Patterns to Mirror`.
  - **2 Subagents chuyên trách Hybrid Review (Read-Only)**:
    - `security-reviewer`: Chỉ đọc, tập trung OWASP, xác thực/phân quyền, SQL, quản lý secret và path traversal trên diff; bắt buộc kèm `evidence` và `proof`.
    - `skeptic-verifier`: Chỉ đọc, cô lập ngữ cảnh hoàn toàn (chỉ nhận diff và từng finding mức cao), trả kết quả `isReal` cùng `confidence` theo nguyên tắc fail-closed.
  - **Nâng cấp chất lượng & bảo mật cho 4 Subagents hiện có**:
    - `api-tester`: Sửa lỗi tuần tự hóa JSON cho `body` khi bắn request đồng thời, bổ sung timeout cứng + đo độ trễ, và tự động che token/mật khẩu (`auto-redaction`) trước khi lưu bằng chứng.
    - `browser-tester`: Đồng bộ đủ 7 công cụ Playwright trong manifest và bổ sung kiểm tra đa khung hình (mobile/desktop) cùng lỗi hydration/a11y cơ bản.
    - `terminal-runner`: Bổ sung che secret trước khi lưu log và phân loại lỗi cấu trúc (`TS_COMPILE`, `LINT`, `TEST_ASSERTION`, `TIMEOUT`) phục vụ Red Loop.
    - `codebase-scout`: Bổ sung lệnh tìm kiếm dự phòng khi thiếu `ast-grep` và hỗ trợ thoát ký tự an toàn trên Windows PowerShell.
    - **Toàn bộ 6 Subagents**: Bổ sung ranh giới phòng vệ dữ liệu không tin cậy (**Untrusted Data Boundary**) chống prompt-injection gián tiếp từ log, API, DOM và mã nguồn.
  - **Quản trị phiên bản đồng bộ**: Toàn bộ 6 subagents có phiên bản semver hợp lệ, được đăng ký vào combo chuẩn và theo dõi đầy đủ trong lockfile cài đặt.

## 2. Scope Boundaries (Ranh giới phạm vi)

- **In-Scope**:
  - Cơ chế ánh xạ tên công cụ (`tools` và `disallowedTools`) theo từng IDE đích (Antigravity, Claude Code, Cursor) trong quy trình cài đặt subagent kèm bộ kiểm định hợp lệ.
  - Sửa lỗi công cụ không tồn tại và nâng cấp `codebase-scout` với giao thức Iterative Retrieval (tối đa 3 chu kỳ) và bảng `Patterns to Mirror`.
  - Bổ sung 2 subagents read-only chuyên trách: `security-reviewer` và `skeptic-verifier`, kèm cập nhật danh mục đăng ký phiên bản và combo mặc định.
  - Nâng cấp 3 subagents hiện hữu (`terminal-runner`, `api-tester`, `browser-tester`) đi qua cùng cơ chế ánh xạ công cụ theo IDE, sửa lỗi tuần tự hóa `body` của `api-tester`, đồng bộ đủ 7 tools của `browser-tester`, thêm tự động che secret ở log/evidence, phân loại lỗi terminal, fallback tìm kiếm đa nền tảng cho `codebase-scout`, và áp dụng Untrusted Data Boundary cho cả 6 subagents.
- **Explicit Out-of-Scope**:
  - Không tạo hàng loạt reviewer tách rời theo từng ngôn ngữ/framework (Python, Go, Rust, Next.js, NestJS) để tránh trùng lặp với stack skills.
  - Không triển khai phần Context Lifecycle, Session Persistence hay Continuous Learning v2 (thuộc Hướng 3).
  - Không thay đổi giao diện người dùng hoặc Visual Plan Canvas (thuộc Hướng 4).

## 3. Proposed Solution & Core Mechanism (Giải pháp đề xuất & Cơ chế cốt lõi)

- **Core Mechanism**:
  - **Tầng Ánh xạ Năng lực Công cụ (Capability-to-IDE Mapper)**: Mỗi subagent khai báo danh sách năng lực cốt lõi (đọc tệp, chạy lệnh, thao tác trình duyệt, cấm ghi/sửa). Khi phân phối sang từng IDE, bộ ánh xạ dịch tự động sang tên công cụ bản địa của IDE đó (ví dụ Antigravity dùng nhóm công cụ đọc/chạy lệnh hợp lệ, loại bỏ tên không tồn tại; Claude Code dùng tên chuẩn của Claude).
  - **Khảo sát Lặp Tiết kiệm Ngữ cảnh (`codebase-scout`)**: Thay vì đọc dàn trải hoặc bỏ sót tệp liên quan ở kho mã lớn, subagent chạy vòng lặp tối đa 3 pass: quét rộng ban đầu (`DISPATCH`) → chấm điểm độ liên quan và tìm khoảng trống (`EVALUATE`) → thu hẹp truy vấn và loại trừ tệp nhiễu (`REFINE`), cuối cùng nén thành Technical Digest + `Patterns to Mirror`.
  - **Tách Bạch Quyền Hạn & Ngữ Cảnh Review**: `security-reviewer` tập trung tìm lỗ hổng thực tế có chứng cứ trên diff; `skeptic-verifier` chạy ở ngữ cảnh sạch hoàn toàn, không nhìn thấy lập luận ban đầu của reviewer để tránh thiên kiến xác nhận, chỉ hạ lỗi xuống mức tham khảo khi chứng minh được là báo động giả với độ tin cậy cao (`≥ 0.8`).
- **Conceptual Flow / Domain Model**:

```mermaid
flowchart TD
    subgraph Dist ["1. IDE-Aware Subagent Distribution"]
        Catalog["6 Canonical Subagents (Tool Capabilities)"] --> Validator["Per-IDE Tool Compatibility Validator"]
        Catalog --> Mapper["Tool Mapper (Antigravity / Claude / Cursor)"]
        Mapper --> Lock["Versioned Lockfile & Combo Sync"]
    end

    subgraph Scout ["2. Upgraded Codebase Scout (Read-Only)"]
        Req["Yeu cau khao sat"] --> Loop["Iterative Retrieval (DISPATCH -> EVALUATE -> REFINE, <= 3 cycles)"]
        Loop --> Digest["Technical Digest + Patterns to Mirror"]
    end

    subgraph Review ["3. Dedicated Hybrid Review Subagents (Read-Only)"]
        Diff["Unified Git Diff"] --> SecRev["security-reviewer (OWASP, Auth, SQL, Secrets)"]
        SecRev --> Dedup["Deterministic Deduplicator"]
        Dedup --> Skeptic["skeptic-verifier (Isolated Context, Fail-Closed)"]
        Skeptic --> Verdict["Confirmed Blocking / Advisory Findings"]
    end
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)

- **Rủi ro 1 — IDE cập nhật hoặc đổi tên công cụ trong registry**: Tên công cụ bản địa của Antigravity, Claude Code hoặc Cursor có thể thay đổi theo phiên bản mới.
  - *Cơ chế phòng vệ*: Tập trung toàn bộ bảng ánh xạ tên công cụ tại một nơi duy nhất và khóa bằng bộ kiểm định tự động; khi IDE đổi tên công cụ chỉ cần cập nhật tại một bảng ánh xạ duy nhất.
- **Rủi ro 2 — `codebase-scout` lặp quá sâu làm tốn token và thời gian**: Vòng lặp Iterative Retrieval có thể kéo dài nếu không có điều kiện dừng rõ ràng.
  - *Cơ chế phòng vệ*: Khóa trần cứng tối đa 3 chu kỳ, giới hạn tổng số tệp đọc sâu mỗi phiên khảo sát và cấm tuyệt đối in thân hàm dài quá 20 dòng vào Digest.
- **Rủi ro 3 — Subagent chỉ đọc vô tình ghi hoặc sửa tệp qua lệnh shell**: Ngay cả khi bị cấm công cụ ghi tệp, subagent có quyền chạy lệnh vẫn có thể vô tình chạy lệnh ghi đè.
  - *Cơ chế phòng vệ*: Khóa cả `disallowedTools` lẫn quy tắc bất biến trong prompt cấm mọi lệnh shell ghi/xóa/cài đặt, đồng thời được bảo vệ thêm bởi lớp Runtime Hooks ở tầng hệ thống.
- **Rủi ro 4 — `skeptic-verifier` bác bỏ nhầm lỗi thật do thiếu tệp trên đĩa (PR chưa áp dụng)**: Khi review diff chưa áp dụng, tệp mới có thể chưa tồn tại trong thư mục làm việc.
  - *Cơ chế phòng vệ*: Quy định rõ `skeptic-verifier` chỉ đánh giá dựa trên nội dung diff được cung cấp, cấm bác bỏ chỉ vì tệp chưa có trên đĩa, và giữ nguyên nguyên tắc fail-closed khi không đủ chắc chắn.
