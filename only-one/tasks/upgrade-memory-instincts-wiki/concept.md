---
slug: upgrade-memory-instincts-wiki
created_at: 2026-12-13T16:07:55+07:00
status: concept
---

# Concept: Hệ thống Bộ nhớ Tinh gọn — Session Persistence, Project-Scoped Instincts và Archive Graph Lint

## 1. Problem & Goal (Vấn đề & Mục tiêu)

### Problem (Điểm nghẽn & Thiếu sót hiện tại)
- **Context & Trigger**: Người dùng làm việc nhiều phiên liên tiếp trên nhiều dự án khác nhau, chuyển đổi giữa các chu kỳ hoàn tất plan và khởi tạo concept mới, đồng thời cần tra cứu và tích lũy tri thức kiến trúc lâu dài.
- **Symptom & Defect**:
  - Khi hoàn thành 1 plan rồi chuyển ngay sang lên concept mới, ngữ cảnh cũ (diff, log kiểm thử, biến trung gian) vẫn chiếm đầy context window gây nhiễu và suy giảm chất lượng phân tích.
  - Khi sang phiên chat mới hoặc sau khi nén ngữ cảnh, AI quên trạng thái tác vụ đang làm dở và các tệp vừa chỉnh sửa.
  - Các lỗi lặp lại hoặc thói quen riêng của từng dự án chưa được tự động ghi nhận cô lập theo từng repo để nuôi vòng lặp nâng cấp kỹ năng.
  - Kho tri thức hiện có mới dừng ở nén lưu trữ sau khi xong task; pha khám phá ý tưởng chưa đọc chỉ mục, và kho lưu trữ chưa có bước kiểm tra liên kết gãy hay bài mồ côi.
- **Root Cause**: Thiếu sự kết nối giữa bộ nhớ ngắn hạn theo phiên (Checkpoint + Strategic Compact đúng ranh giới tác vụ), bộ nhớ hành vi theo dự án (Project-Scoped Instincts), và kiểm định đồ thị liên kết cho kho lưu trữ hiện có.
- **Impact / Blast Radius**: Tốn thời gian nhắc lại bối cảnh mỗi đầu phiên, giảm độ chính xác khi chuyển sang concept mới, nguy cơ nhiễm chéo quy ước giữa các dự án, và tri thức kiến trúc bị phân mảnh theo thời gian.

### Goal (Kết quả kỹ thuật mục tiêu)
- **Core Goal**: Triển khai **Phương án B tinh gọn (Hook-Driven Session Persistence + Project-Scoped Instincts + Archive Graph Lint gộp vào luồng dọn dẹp)**, tạo hệ thống bộ nhớ cục bộ hoàn chỉnh (zero API cost), không đẻ thêm lệnh mới và luôn giữ cổng phê duyệt của con người.
- **Acceptance Criteria**:
  - **Strategic Compact đúng ranh giới Plan → Concept mới**: Tự động phát hiện thời điểm đã hoàn thành một plan và người dùng bắt đầu khởi tạo concept mới để lưu checkpoint an toàn và nhắc kích hoạt `/compact` ngay lúc chuyển giao; không làm gián đoạn giữa lúc đang sửa mã hoặc đang debug.
  - **Session Persistence & Auto-Hydration có trần dung lượng**: Tự lưu checkpoint gọn (tác vụ hiện tại, tệp vừa sửa, bước tiếp theo) trước khi compact (`PreCompact`) và tự động nạp lại checkpoint kèm chỉ mục `INDEX.md` gọn (< 200 tokens) khi mở phiên mới (`SessionStart`); đồng thời bổ sung bước đọc chọn lọc `INDEX.md` → `rules/` + `archives/` vào pha khám phá ý tưởng (`only-one-idea`), kèm fallback thủ công trên các IDE không phát sự kiện tương ứng.
  - **Project-Scoped Instincts chống nhiễm chéo**: Ghi nhận tín hiệu mẫu lặp lại (đã tự động che secret) cô lập theo **Project Hash** (băm từ địa chỉ git remote); chắt lọc thành **Atomic Instincts** (1 điều kiện, 1 hành động, điểm tin cậy `0.3–0.9`, có bằng chứng) và tự dọn bản ghi chưa duyệt quá hạn 30 ngày (TTL).
  - **Cầu nối duyệt người dùng sang tiến hóa kỹ năng**: Instincts đạt ngưỡng tin cậy cao (`≥ 0.7`) được gom vào hàng đợi đề xuất cho luồng tiến hóa kỹ năng; hỗ trợ thăng hạng (`promote`) từ cấp dự án lên cấp global khi xuất hiện ở ≥ 2 dự án, bắt buộc có xác nhận của người dùng.
  - **Archive Graph Lint tích hợp vào luồng dọn dẹp**: Kiểm định tự động phát hiện liên kết `references` gãy và trang lưu trữ mồ côi chưa đăng ký trong chỉ mục trung tâm mà không tạo thêm lệnh riêng.

## 2. Scope Boundaries (Ranh giới phạm vi)

- **In-Scope**:
  - Cơ chế **Strategic Compact** gắn ranh giới hoàn tất plan → bắt đầu concept mới, cùng bộ lưu/nạp checkpoint liên phiên (`PreCompact`, `SessionStart` tự bơm `INDEX.md` + checkpoint, bổ sung đọc `INDEX.md`/`archives/`/`rules/` cho `only-one-idea`, và lệnh chạy thủ công cho IDE không hỗ trợ event).
  - Động cơ **Project-Scoped Instincts** cục bộ (zero-API-cost): tính Project Hash, ghi quan sát đã che secret, trích xuất/chấm điểm tin cậy `0.3–0.9`, dọn rác TTL 30 ngày, đẩy sang hàng đợi tiến hóa và thăng hạng lên global.
  - Bộ kiểm định đồ thị liên kết (**Archive Graph Lint**) gộp thẳng vào luồng dọn dẹp hiện có để phát hiện liên kết gãy và bài lưu trữ mồ côi.
- **Explicit Out-of-Scope**:
  - Không tạo lệnh riêng cho Wiki, không tạo tệp nhật ký riêng hay luồng nạp tài liệu ngoài (giữ tối giản theo Ponytail).
  - Không dựng MCP server bộ nhớ riêng hoặc gọi LLM chạy nền tốn phí API.
  - Không biến hệ thống thành kho ghi chú đời sống đa lĩnh vực (đọc sách, tài chính cá nhân, web/PDF/YouTube clipper hay giao diện xem đồ thị kiểu Obsidian).
  - Không tự động ghi đè kỹ năng hay bộ luật dự án khi chưa có xác nhận trực tiếp từ người dùng.
  - Không triển khai Visual Plan Canvas (Hướng 4) hay Brownfield Spec Miner / Security Audit (Hướng 5).

## 3. Proposed Solution & Core Mechanism (Giải pháp đề xuất & Cơ chế cốt lõi)

- **Core Mechanism**:
  - **Tầng 1 — Bộ nhớ Phiên & Strategic Compact theo Ranh giới Tác vụ**: Mở rộng tầng Runtime Hooks hiện có để theo dõi trạng thái hoàn tất của plan. Ngay khi người dùng khởi tạo một concept mới sau khi một plan đã xong, hệ thống tự động đóng gói checkpoint phiên cũ và phát tín hiệu nhắc `/compact` trước khi bắt đầu phỏng vấn concept mới. Khi mở phiên mới, `SessionStart` nạp bản tóm tắt bị chặn trần ký tự để giữ mạch công việc mà không phình ngữ cảnh.
  - **Tầng 2 — Bộ nhớ Hành vi Cô lập (Project-Scoped Instincts)**: Các tín hiệu lặp lại (lỗi định kỳ, chỉnh sửa lặp, cảnh báo lặp) đi qua lớp che secret rồi lưu theo mã băm của repo. Bộ trích xuất xác định gom các tín hiệu giống nhau thành Atomic Instincts có điểm tin cậy tăng dần theo tần suất quan sát (`0.3` → `0.9`), tự động hết hạn sau 30 ngày nếu không được củng cố hoặc duyệt.
  - **Tầng 3 — Kiểm định Đồ thị Kho Lưu trữ (Archive Graph Lint)**: Gộp trực tiếp bước quét liên kết gãy và bài lưu trữ mồ côi vào luồng dọn dẹp sẵn có, kết hợp với việc tự nạp chỉ mục ở `SessionStart` và đọc chỉ mục ở pha khám phá ý tưởng để AI luôn tận dụng tối đa kho tri thức hiện hữu mà không cần nhớ thêm lệnh mới.
- **Conceptual Flow / Domain Model**:

```mermaid
flowchart TD
    subgraph T1 ["1. Session Persistence & Plan-to-Concept Compact"]
        PlanDone["Hoan tat 1 Plan"] --> NewIdea["Nguoi dung khoi tao Concept moi"]
        NewIdea --> SaveCkpt["Luu Session Checkpoint (PreCompact)"]
        SaveCkpt --> Compact["Nhac /compact de lam sach ngu canh"]
        Start["Mo phien moi (SessionStart)"] --> Hydrate["Nap bounded INDEX + Checkpoint"]
    end

    subgraph T2 ["2. Project-Scoped Instincts (Zero API Cost)"]
        Work["Thao tac SDLC"] --> Redact["Che Secret + Gan Project Hash"]
        Redact --> Instinct["Atomic Instincts (Confidence 0.3 - 0.9, TTL 30d)"]
        Instinct -->|"Confidence >= 0.7 (Human Gate)"| Evolve["Hang doi nang cap Ky nang"]
        Instinct -->|"Lap o >= 2 Repo (Human Gate)"| Global["Promote len Global"]
    end

    subgraph T3 ["3. Integrated Archive Graph Lint"]
        Clean["Luong don dep (Auto-Archive)"] --> Lint["Graph Lint (Link gay & Bai mo coi)"]
        Lint --> Index["Dong bo chi muc trung tam (INDEX)"]
    end
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)

- **Rủi ro 1 — Nhắc `/compact` sai thời điểm làm mất mạch đang sửa code hoặc debug**: Nén ngữ cảnh giữa lúc đang xử lý lỗi sẽ làm mất biến và dấu vết kiểm thử đang theo dõi.
  - *Cơ chế phòng vệ*: Chỉ kích hoạt nhắc `/compact` tại ranh giới chuyển pha sạch (sau khi hoàn tất một plan và bắt đầu tạo concept mới), luôn lưu checkpoint xuống đĩa trước khi nhắc và luôn giữ chế độ fail-open (không cưỡng chế chặn thao tác).
- **Rủi ro 2 — Nhiễm chéo thói quen giữa các dự án khác stack**: Quy ước của repo Frontend có thể làm nhiễu repo Backend hoặc CLI.
  - *Cơ chế phòng vệ*: Mọi bản ghi quan sát và instinct mặc định gắn chặt theo Project Hash băm từ `git remote`; chỉ cho phép thăng hạng lên global khi xuất hiện ở ít nhất 2 dự án và có xác nhận của người dùng.
- **Rủi ro 3 — Rò rỉ secret vào kho quan sát hoặc checkpoint**: Dữ liệu từ log lỗi hoặc thao tác tool có thể chứa token, mật khẩu hoặc chuỗi kết nối.
  - *Cơ chế phòng vệ*: Bắt buộc chạy bộ lọc che secret (auto-redaction) trước mọi thao tác ghi checkpoint, ghi observation hoặc ghi trang wiki.
- **Rủi ro 4 — Phình ngữ cảnh đầu phiên hoặc rác ổ đĩa do dữ liệu cũ**: Checkpoint quá dài sẽ ăn bớt context window ngay từ lượt đầu; instincts/observations tích tụ lâu ngày gây rác.
  - *Cơ chế phòng vệ*: Khóa trần dung lượng cứng cho ngữ cảnh nạp ở `SessionStart` (tối đa vài nghìn ký tự) và áp dụng cơ chế tự dọn TTL 30 ngày cho observations và instincts chưa được duyệt.
- **Rủi ro 5 — IDE không phát sự kiện `PreCompact` / `SessionStart`**: Không phải mọi IDE đều hỗ trợ đầy đủ vòng đời hook như Claude Code.
  - *Cơ chế phòng vệ*: Đóng gói toàn bộ logic checkpoint, instincts và wiki thành module độc lập; hooks chỉ là lớp kích hoạt tự động trên IDE có hỗ trợ, còn người dùng trên mọi IDE khác vẫn gọi trực tiếp được qua kỹ năng và lệnh trợ giúp.
