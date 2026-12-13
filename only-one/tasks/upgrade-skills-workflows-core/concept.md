---
slug: upgrade-skills-workflows-core
created_at: 2026-12-13T13:45:36+07:00
status: concept
---

# Concept: Chuẩn hóa và Nâng cấp Hệ thống Skills & Workflows Cốt lõi (Hybrid Orchestrator)

## 1. Problem & Goal (Vấn đề & Mục tiêu)

### Problem (Điểm nghẽn & Thiếu sót hiện tại)
- **Context & Trigger**: Người dùng vận hành bộ 11 SDLC skills và cài đặt sang nhiều IDE (Antigravity, Claude, Cursor, Codex, Windsurf) trong quy trình phát triển hàng ngày.
- **Symptom & Defect**:
  - Xuất hiện 5 điểm lệch chuẩn nội bộ: xung đột schema mục lục giữa pha lập kế hoạch và pha thực thi, sai lệch đường dẫn script trợ giúp, pha sửa nhanh đọc kho luật cũ, danh sách combo thiếu kỹ năng phát hành, và thiếu đồng bộ slash command giữa các IDE.
  - Pha review mã nguồn khóa cứng vào công cụ ngoài (`ocr`), dừng hoàn toàn nếu môi trường chưa cài đặt.
  - Người dùng phải tự phán đoán nên dùng luồng sửa nhanh hay luồng đầy đủ; AI đôi khi tự sáng tạo style khác với quy ước sẵn có hoặc sửa lan man ngoài kế hoạch.
  - Một số kỹ năng cốt lõi khai báo kéo theo 12–18 kỹ năng phụ bên ngoài, gây phình ngữ cảnh và giảm độ tập trung.
- **Root Cause**: Thiếu một hợp đồng chuẩn duy nhất (Canonical Contract) được kiểm định tự động cho toàn bộ skills, thiếu lớp định tuyến theo quy mô tác vụ, và phụ thuộc hoàn toàn vào kỷ luật prompt thay vì kết hợp bước xác định (deterministic gates).
- **Impact / Blast Radius**: Tăng tỷ lệ lỗi khi bàn giao giữa các pha SDLC, lãng phí context window, gián đoạn luồng review khi thiếu công cụ ngoài, và gây trải nghiệm không đồng nhất giữa các IDE.

### Goal (Kết quả kỹ thuật mục tiêu)
- **Core Goal**: Nâng cấp toàn bộ hệ thống skills và workflows cốt lõi theo **Phương án B (Unified Orchestrator + Hybrid Deterministic Gates)**, đạt trạng thái đồng bộ schema, tự động định tuyến theo quy mô, bám chuẩn style dự án và review đa chiều độc lập với `ocr`.
- **Acceptance Criteria**:
  - **Đồng bộ 100% Canonical Contract**: Mọi SDLC skill dùng chung một chuẩn mục lục tài liệu, một chuẩn kho tri thức chỉ mục, một cơ chế phân giải script trợ giúp theo vị trí cài đặt, và vượt qua bộ kiểm định tự động không lỗi.
  - **Skills-First SSOT đa IDE**: Toàn bộ slash command và workflow shim cho mọi IDE được tự động sinh từ danh mục skills trung tâm.
  - **Tinh gọn Context**: Các kỹ năng cốt lõi chỉ nạp quy tắc lõi tối thiểu và kích hoạt kỹ năng chuyên biệt theo điều kiện (on-demand), tránh tải hàng loạt.
  - **Định tuyến 2 trục (Intent + Size Classifier)**: Cung cấp 1 cửa vào chung tự chấm loại tác vụ (`feature`, `bugfix`, `refactor`) kết hợp 4 tín hiệu (số file chạm tới, thay đổi API/DB, độ mơ hồ/trạng thái rõ nguyên nhân, yếu tố bảo mật) để phân làn nhanh (`trivial`/`small`), làn chẩn đoán lỗi (`bugfix` chưa rõ nguyên nhân hoặc rủi ro cao → luồng debug độc lập), hoặc làn đầy đủ (`standard`/`large` với 2 Human Gates), đồng thời giữ nguyên khả năng gọi trực tiếp 11 lệnh lẻ.
  - **Review Hybrid không phụ thuộc `ocr`**: Chạy 3 chiều soi độc lập (Quality, Stack, Conditional Security), gộp lỗi trùng bằng script xác định, và kiểm chứng lỗi mức cao bằng Skeptic Verifier theo nguyên tắc fail-closed; hỗ trợ `ocr` như tùy chọn bổ sung.
  - **Pattern Grounding & Scope Alignment**: Pha lập kế hoạch bắt buộc trích xuất bảng bài mẫu sẵn có (`Patterns to Mirror`); pha thực thi bắt buộc đối chiếu danh sách thay đổi thực tế với kế hoạch đã duyệt trước khi đóng tác vụ.

## 2. Scope Boundaries (Ranh giới phạm vi)

- **In-Scope**:
  - Chuẩn hóa toàn bộ 11 SDLC skills cốt lõi, xử lý dứt điểm 5 điểm lệch chuẩn nội bộ và tinh gọn phụ thuộc kỹ năng bên ngoài.
  - Thiết kế cơ chế **Skills-First SSOT** tự sinh thin command/workflow shims cho các IDE được hỗ trợ và cơ chế kiểm định hợp đồng (contract validation).
  - Thiết kế **Unified Entry Skill (Intent + Size Router)** tích hợp bộ phân loại 2 trục (`feature`/`bugfix`/`refactor` + 4 tier với tie-breaker bảo mật và hợp đồng công khai), điều hướng tác vụ bug phức tạp/chưa rõ nguyên nhân sang luồng debug độc lập.
  - Nâng cấp luồng Review sang kiến trúc **Hybrid Multi-Agent Review + Deterministic Deduplicator + Adversarial Skeptic Verifier** kèm cơ chế graceful degradation đa IDE.
  - Bổ sung bảng **Patterns to Mirror** vào luồng khảo sát/lập kế hoạch và bước **Post-Apply Scope Alignment** vào luồng thực thi.
- **Explicit Out-of-Scope**:
  - Không thay thế tầng Hooks runtime sang Node.js (GateGuard, Context Gate, Stop batch format/typecheck) — tách sang đợt nâng cấp riêng.
  - Không xây dựng hệ thống Continuous Learning v2.1 (Instincts) hoặc Cross-Harness Memory CLI.
  - Không triển khai Multi-PR Blueprint, Browser Plan Canvas, GAN Build Loop, Dual-Model Cross-Review (`santa-loop`) hay Brownfield Spec Miner.
  - Không chỉnh sửa logic ứng dụng ngoài phạm vi hệ thống quản trị skills, workflows và shims.

## 3. Proposed Solution & Core Mechanism (Giải pháp đề xuất & Cơ chế cốt lõi)

- **Core Mechanism**:
  - **Nguyên tắc phân tách Hybrid**: Giao các tác vụ cần suy luận (phân loại độ khó, khám phá ý tưởng, lập kế hoạch, soi mã nguồn, phản biện lỗi) cho AI; giao các tác vụ cần độ chính xác tuyệt đối (kiểm định chuẩn tài liệu, gộp lỗi review trùng lặp, đối chiếu phạm vi file bị sửa, tự sinh shims đa IDE) cho lớp kiểm soát xác định (deterministic checks).
  - **Cửa vào thống nhất 2 trục có giữ nguyên lệnh lẻ**: Router đứng ở tầng điều phối đầu vào, đánh giá cả loại tác vụ (`feature` hay `bugfix`) và mức rủi ro ngay bước 0. Tác vụ nhỏ và rõ ràng (kể cả lỗi 1 file đã biết rõ nguyên nhân) đi thẳng làn nhanh. Tác vụ lỗi chưa rõ nguyên nhân hoặc chạm nhiều file/bảo mật đi thẳng sang luồng chẩn đoán lỗi độc lập (Red Test Loop) rồi hội tụ về pha thực thi. Tác vụ tính năng lớn hoặc chạm bảo mật/hợp đồng công khai bắt buộc đi làn đầy đủ qua đúng 2 chốt duyệt của con người.
  - **Bám mẫu dự án và Khóa phạm vi**: Khâu khảo sát trích xuất các mẫu thực tế trong dự án (đặt tên, xử lý lỗi, truy xuất dữ liệu, kiểm thử) làm chuẩn tham chiếu cho kế hoạch. Sau khi thực thi, bước đối chiếu phạm vi so khớp tập thay đổi thực tế với kế hoạch được duyệt để phát hiện ngay mọi thay đổi ngoài dự kiến.
  - **Review Đa chiều Fail-Closed**: Chạy 3 vai trò đánh giá độc lập (Chất lượng chung, Chuẩn công nghệ mục tiêu, và Bảo mật kích hoạt theo tín hiệu rủi ro). Kết quả đi qua bộ gộp trùng theo đoạn bằng chứng, sau đó mọi lỗi nghiêm trọng phải vượt qua vai trò Phản biện độc lập dựa trên diff thực tế. Nếu bộ đánh giá hoặc bộ phản biện lỗi giữa chừng, hệ thống giữ trạng thái chặn (fail-closed) thay vì tự động phê duyệt.
- **Conceptual Flow / Domain Model**:

```mermaid
flowchart TD
    subgraph SSOT ["Skills-First SSOT & Contract Gate"]
        Catalog["Canonical 11 SDLC Skills + On-Demand Sub-Skills"] --> Validator["Contract & Schema Validator"]
        Catalog --> ShimGen["Multi-IDE Thin Command/Workflow Shims"]
    end

    subgraph Entry ["1. Unified Entry & Intent + Size Triage"]
        Req["Yeu cau nguoi dung"] --> Router["Intent + Size Classifier (Feature/Bugfix, Files, Ambiguity, Security)"]
        Router -->|"trivial / small (ro nguyen nhan)"| FastLane["Fast Lane (In-Chat Plan + Review Gate)"]
        Router -->|"bugfix (chua ro nguyen nhan / rui ro cao)"| DebugLane["Debug Lane (Red Test Loop & RCA)"]
        Router -->|"feature standard / large"| FullLane["Full SDLC Lane (2 Human Gates)"]
    end

    subgraph PlanExec ["2. Grounded Planning, RCA & Scope-Aligned Apply"]
        FullLane --> Idea["Concept Discovery"]
        Idea --> Plan["Plan + Patterns to Mirror"]
        Plan -->|"Human Gate 1: Approve Plan"| Apply["Wave Apply + Runtime Evidence"]
        DebugLane -->|"Human Gate 1: Approve Patch Blueprint"| Apply
        FastLane --> Apply
        Apply --> Align["Post-Apply Scope Alignment & Verification"]
    end

    subgraph ReviewGate ["3. Hybrid Multi-Agent Review (OCR Optional)"]
        Align --> FanOut["Reviewers: Quality, Stack, Conditional Security"]
        FanOut --> Dedup["Deterministic Deduplicator (Evidence Key)"]
        Dedup --> Skeptic["Adversarial Skeptic Verifier (Fail-Closed)"]
        Skeptic -->|"Blocking Findings"| ReviewDoc["Normalized Executable Findings"]
        ReviewDoc -->|"Select & Fix"| Apply
        Skeptic -->|"Clean / Approved"| PR["Human Gate 2: PR & Clean/Evolve"]
    end
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)

- **Rủi ro 1 — Khác biệt năng lực chạy song song giữa các IDE**: Một số harness không hỗ trợ triệu hồi nhiều subagent đồng thời hoặc không có lớp kiểm tra định dạng phản hồi cứng.
  - *Cơ chế phòng vệ*: Thiết kế **graceful degradation** cho pha Review; tự động chuyển từ chạy song song sang chạy tuần tự cô lập vai trò mà vẫn giữ nguyên bước gộp lỗi xác định và bước phản biện fail-closed.
- **Rủi ro 2 — Phình ngược kích thước Core Skills khi cắt giảm phụ thuộc ngoài**: Chép toàn bộ nội dung kỹ năng phụ vào 11 kỹ năng lõi sẽ gây quá tải ngữ cảnh và vi phạm chuẩn viết súc tích ASD-STE100.
  - *Cơ chế phòng vệ*: Chỉ giữ quy tắc bất biến tối thiểu trong kỹ năng lõi, kích hoạt kỹ năng chuyên sâu theo điều kiện thực tế (on-demand), và khóa trần chất lượng bằng bộ kiểm định độ dài câu và token bloat.
- **Rủi ro 3 — Báo động giả hoặc tự phê duyệt nhầm khi Review gặp sự cố**: AI reviewer có thể báo lỗi trùng lặp, bịa lỗi không có trong diff, hoặc một nhánh bảo mật bị treo giữa chừng khiến kết quả bị hiểu nhầm là sạch lỗi.
  - *Cơ chế phòng vệ*: Bắt buộc mỗi lỗi mức cao phải kèm bằng chứng cụ thể từ diff, gộp trùng bằng script xác định theo đoạn bằng chứng, lọc qua Skeptic Verifier độc lập, và áp dụng **fail-closed** (mọi nhánh lỗi hoặc không thể kiểm chứng đều giữ trạng thái chặn).
- **Rủi ro 4 — Sửa đổi ngoài kế hoạch (Scope Drift) hoặc phá vỡ thói quen người dùng cũ**: AI tự ý sửa thêm file ngoài danh sách duyệt, hoặc việc thêm cửa vào chung làm rối quy trình quen thuộc của người dùng cũ.
  - *Cơ chế phòng vệ*: Bổ sung bước Post-Apply Scope Alignment đối chiếu thay đổi thực tế với kế hoạch đã duyệt; giữ nguyên 100% lệnh SDLC lẻ hoạt động song song với Size Router.
- **Rủi ro 5 — Lệch đường dẫn script khi cài đặt ra dự án khác**: Các lệnh gọi script trợ giúp dùng đường dẫn tương đối theo repo gốc sẽ thất bại khi chạy ở workspace người dùng cuối.
  - *Cơ chế phòng vệ*: Chuẩn hóa cơ chế phân giải vị trí script theo ngữ cảnh cài đặt thực tế (project hoặc global) và kiểm tra tự động trong bộ validator hợp đồng.
