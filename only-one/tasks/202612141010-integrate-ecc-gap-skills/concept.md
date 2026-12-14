---
slug: integrate-ecc-gap-skills
created_at: 2026-12-14T03:10:06.651Z
status: concept
---

# Concept: Tích hợp 6 ECC Gap Skills và Batch Install theo Repo

## 1. Problem & Goal (Vấn đề & Mục tiêu)

### Problem (Điểm nghẽn & Thiếu sót hiện tại)
- **Context & Trigger**: Người dùng cài đặt bộ kỹ năng `only-one` cho dự án Frontend, Backend và quy trình SDLC tổng quát.
- **Symptom & Defect**: Hệ sinh thái kỹ năng thiếu hướng dẫn chuyên sâu cho 3 mảng thực chiến: zero-downtime database migration và tối ưu PostgreSQL, kiểm thử E2E/post-deploy browser QA, và kỷ luật tìm kiếm công cụ bên ngoài trước khi tự viết code. Kỹ năng tối ưu hiệu năng hiện tại quá chung chung và chưa gắn vào bất kỳ combo nào.
- **Root Cause**: Danh mục skill chưa bao phủ các khoảng trống chuyên biệt của stack thực tế. Cơ chế cài đặt từ `skills.sh` hiện gọi lệnh riêng cho từng skill, khiến việc kéo nhiều skill từ một kho lớn như ECC (`everything-claude-code`) phải clone lặp lại toàn bộ kho nhiều lần.
- **Impact / Blast Radius**: Agent dễ tự viết lại tiện ích đã có sẵn, sinh migration gây khóa bảng trên production, bỏ sót lỗi UI sau deploy, hoặc gây timeout và kéo dài thời gian cài đặt trên máy người dùng.

### Goal (Kết quả kỹ thuật mục tiêu)
- **Core Goal**: Tích hợp 6 kỹ năng chọn lọc từ ECC để lấp đúng các khoảng trống kỹ thuật của 3 combo (`only-one-setup`, `frontend-flow`, `backend-flow`), thay thế kỹ năng tối ưu hiệu năng chung chung, và nâng cấp cơ chế cài đặt `skills.sh` theo lô (batch) trên từng kho nguồn.
- **Acceptance Criteria**:
  - Combo `backend-flow` bổ sung 2 kỹ năng: `database-migrations` và `postgres-patterns`.
  - Combo `frontend-flow` bổ sung 3 kỹ năng: `browser-qa`, `e2e-testing`, và `react-performance` (thay thế `performance-optimization`).
  - Combo `only-one-setup` bổ sung 1 kỹ năng: `search-first`.
  - Danh mục skill loại bỏ `performance-optimization` và tự động gắn cờ dọn dẹp khi đồng bộ trên máy đã cài bản cũ.
  - Cơ chế cài đặt `skills.sh` gom toàn bộ kỹ năng cùng kho nguồn thành một lần clone duy nhất, giảm thời gian cài đặt 6 kỹ năng ECC xuống còn 1 chu kỳ clone.
  - Toàn bộ kỹ năng mới ghi nhận đúng phiên bản và trạng thái vào hệ thống theo dõi tài sản cài đặt (lockfile).

## 2. Scope Boundaries (Ranh giới phạm vi)
- **In-Scope**:
  - Đăng ký 6 kỹ năng ECC nguồn `skills.sh`: `database-migrations`, `postgres-patterns`, `browser-qa`, `e2e-testing`, `react-performance`, `search-first`.
  - Thay thế `performance-optimization` bằng `react-performance` và gỡ bỏ khỏi danh mục đăng ký.
  - Phân bổ 6 kỹ năng vào đúng 3 combo tương ứng (`backend-flow`, `frontend-flow`, `only-one-setup`) và đồng bộ phiên bản combo.
  - Nâng cấp cơ chế cài đặt `skills.sh` để gom nhóm (batch) nhiều kỹ năng chung kho nguồn trong một lệnh cài duy nhất.
  - Cập nhật tài liệu hướng dẫn và bộ kiểm thử tự động để bảo vệ hợp đồng danh mục và logic batch install.
- **Explicit Out-of-Scope**:
  - Không thay thế bất kỳ kỹ năng cốt lõi `only-one-*` nào bằng kỹ năng ECC.
  - Không kéo hàng loạt các kỹ năng ECC bị trùng lặp với luật, hook hoặc quy trình hiện tại (như `continuous-learning-v2`, `rules-distill`, `verification-loop`, `security-scan`, `nestjs-patterns`, `typescript-patterns`).
  - Không copy nội dung 6 kỹ năng về lưu local hay chỉnh sửa thủ công văn bản upstream của ECC.
  - Không bổ sung `i18n-sync` hoặc `iterative-retrieval` trong phạm vi đợt này.

## 3. Proposed Solution & Core Mechanism (Giải pháp đề xuất & Cơ chế cốt lõi)
- **Core Mechanism**:
  - Áp dụng chiến lược **Option A (`skills.sh` thuần + Batch Install theo Repo)**.
  - Hệ thống giữ toàn bộ 6 kỹ năng ở nguồn từ xa `skills.sh` để tự động kế thừa bản vá từ cộng đồng và giữ kho `only-one-cli` gọn nhẹ.
  - Khi cài đặt danh sách nhiều kỹ năng, bộ điều phối tách kỹ năng local và kỹ năng từ xa, sau đó nhóm các kỹ năng từ xa theo kho nguồn (repository source). Mỗi kho nguồn chỉ chạy một phiên tải duy nhất cho toàn bộ danh sách kỹ năng được yêu cầu thuộc kho đó.
  - Các kỹ năng mới chỉ kích hoạt theo ngữ cảnh (progressive disclosure) để tránh làm phình bộ nhớ ngữ cảnh khi làm tác vụ không liên quan.
  - Kỹ năng `browser-qa` bổ trợ trực tiếp quy trình hậu kiểm UI cho subagent `browser-tester`; `postgres-patterns` bổ trợ trực tiếp cho MCP `postgres`; `search-first` bổ sung lớp tìm kiếm thư viện ngoài cho quy trình Reuse-First cùng `codebase-scout`.
- **Conceptual Flow / Domain Model**:

```mermaid
flowchart TD
    Req["User or Combo Requests Skill List"] --> Split{"Classify by Source Type"}

    Split -->|"Local Skills"| LocalSync["Copy Local Assets Directly"]
    Split -->|"Remote skills.sh"| Group["Group Remote Skills by Repository Source"]

    Group --> BatchECC["Single Clone Batch for ECC Repo (6 Skills)"]
    Group --> BatchOther["Single Clone Batch per Other Repo"]

    BatchECC --> MapCombos["Assign to Target Combos"]
    MapCombos --> Backend["backend-flow: database-migrations, postgres-patterns"]
    MapCombos --> Frontend["frontend-flow: browser-qa, e2e-testing, react-performance"]
    MapCombos --> Universal["only-one-setup: search-first"]

    LocalSync --> Lock["Update Lockfile and Prune Removed Skills"]
    BatchOther --> Lock
    Backend --> Lock
    Frontend --> Lock
    Universal --> Lock
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Kho ECC quá lớn gây lỗi timeout hoặc lỗi một phần trong lệnh batch**
  - *Mặt tiêu cực / Nguy cơ*: Nếu một trong 6 kỹ năng đổi tên hoặc mất kết nối mạng giữa chừng, toàn bộ lệnh batch thất bại và chặn cả các kỹ năng còn lại.
  - *Cơ chế phòng vệ*: Nếu lệnh batch thất bại, hệ thống tự động hạ cấp (fallback) về chế độ cài từng kỹ năng với thông báo lỗi rõ ràng cho từng mục, đồng thời giữ nguyên trạng thái an toàn của các kỹ năng đã cài thành công.
- **Rủi ro 2: Nội dung kỹ năng ECC chứa tham chiếu đặc thù của Claude Code**
  - *Mặt tiêu cực / Nguy cơ*: Kỹ năng ECC nhắc tới thư mục hoặc công cụ đặc thù của Claude Code, dễ gây nhầm lẫn khi chạy trên Antigravity, Cursor hoặc Codex.
  - *Cơ chế phòng vệ*: Duy trì quy tắc ưu tiên kiến trúc (workflow và quy tắc IDE hiện hành luôn đứng trên hướng dẫn chung của kỹ năng ngoài) và kiểm chứng tương thích tên thư mục chuẩn theo quy định hợp đồng registry.
- **Rủi ro 3: Tồn đọng kỹ năng cũ `performance-optimization` trên máy người dùng**
  - *Mặt tiêu cực / Nguy cơ*: Người dùng đã cài trước đó có đồng thời cả `performance-optimization` và `react-performance`, gây trùng lặp trigger khi làm việc với React/Next.js.
  - *Cơ chế phòng vệ*: Gỡ bỏ `performance-optimization` khỏi danh mục chính thức để quy trình đồng bộ quản trị tự động phát hiện bản thừa (orphan) và đề xuất xóa trong bảng duyệt trước khi thực thi.
- **Rủi ro 4: Bộ kiểm thử offline bị gọi mạng ngoài ý muốn**
  - *Mặt tiêu cực / Nguy cơ*: Các bài kiểm thử tự động chạy nhầm lệnh tải ECC từ mạng thật sẽ làm chậm hoặc hỏng CI khi không có mạng.
  - *Cơ chế phòng vệ*: Mọi kiểm thử đơn vị về batch grouping và registry chỉ dùng dữ liệu giả lập (mock) hoặc kiểm tra hợp đồng tĩnh; lệnh xác minh upstream chỉ chạy như bước kiểm tra thủ công độc lập.
