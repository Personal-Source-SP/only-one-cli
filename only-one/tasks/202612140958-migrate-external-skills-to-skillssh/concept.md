---
slug: migrate-external-skills-to-skillssh
created_at: 2026-12-14T02:58:39.875Z
status: concept
---

# Concept: Chuyển c4-diagrams và gherkin-authoring sang nguồn skills.sh

## 1. Problem & Goal (Vấn đề & Mục tiêu)

### Problem (Điểm nghẽn & Thiếu sót hiện tại)
- **Context & Trigger**: Hệ thống đang lưu trữ bản sao tĩnh (local copy) của `c4-diagrams` và `gherkin-authoring` trong kho mã nguồn nội bộ thay vì tải từ registry `skills.sh`.
- **Symptom & Defect**: Hai skill bên thứ ba này không tự động nhận bản cập nhật từ tác giả gốc và làm phình kích thước kho local assets.
- **Root Cause**: Hai skill được sao chép thủ công vào local trước khi xác nhận nguồn phát hành chuẩn `intent-driven-dev/skills` trên `skills.sh`.
- **Impact / Blast Radius**: Tăng gánh nặng bảo trì tài liệu trùng lặp trong repository nội bộ và gây lệch chuẩn quản trị nguồn skill giữa nhóm `only-one-*` (tự xây dựng) với nhóm skill cộng đồng.

### Goal (Kết quả kỹ thuật mục tiêu)
- **Core Goal**: Chuyển đổi `c4-diagrams` và `gherkin-authoring` từ nguồn `local` sang nguồn `skills.sh` (`intent-driven-dev/skills`) mà không làm vỡ bất kỳ phụ thuộc nào của bộ `only-one-*`.
- **Acceptance Criteria**:
  - Danh mục skill khai báo `c4-diagrams` và `gherkin-authoring` với nguồn `skills.sh`, giữ nguyên tên định danh và tăng phiên bản để kích hoạt đồng bộ lại trên máy đã cài.
  - Xóa hoàn toàn hai thư mục bản sao cục bộ khỏi kho assets nội bộ.
  - Mọi skill phụ thuộc (`requiredSkills`) tiếp tục phân giải đúng tên `c4-diagrams` và `gherkin-authoring` mà không cần sửa đổi cấu trúc hợp đồng.
  - Bộ kiểm thử hợp đồng registry xác nhận khớp 100% giữa tên định danh skill và đường dẫn upstream trên `skills.sh`.
  - Lệnh cài đặt và đồng bộ skill tải thành công hai skill mới từ `skills.sh` và ghi nhận đầy đủ vào lockfile.

## 2. Scope Boundaries (Ranh giới phạm vi)
- **In-Scope**:
  - Chuyển đổi khai báo nguồn và tăng phiên bản cho `c4-diagrams` và `gherkin-authoring` sang `intent-driven-dev/skills` trên `skills.sh`.
  - Gỡ bỏ bản sao local dư thừa của hai skill này.
  - Kiểm chứng lại tính hợp lệ của registry contract và luồng cài đặt qua `skills.sh`.
- **Explicit Out-of-Scope**:
  - Không chuyển đổi 7 local skills còn lại ngoài nhóm `only-one-*`: `karpathy-ste100-discipline`, `sparring-partner`, `anti-tautology-testing`, và 4 companion skills của subagent (`codebase-scout`, `terminal-runner`, `browser-tester`, `api-tester`).
  - Không thay đổi sang các repo thay thế khác tên (như `c4-architecture` hoặc `cucumber-gherkin`) để tránh vỡ tương thích `requiredSkills`.
  - Không chỉnh sửa logic nội tại của các `only-one-*` SDLC skills.

## 3. Proposed Solution & Core Mechanism (Giải pháp đề xuất & Cơ chế cốt lõi)
- **Core Mechanism**:
  - **Chuyển nguồn 1:1 (Drop-in Source Migration)**: Chuyển hai mục `c4-diagrams` và `gherkin-authoring` trong danh mục skill từ chế độ đóng gói cục bộ sang chế độ tham chiếu từ xa qua `skills.sh`, trỏ trực tiếp về kho nguồn gốc `intent-driven-dev/skills`.
  - **Dọn sạch bản sao tĩnh (Local Asset Pruning)**: Xóa hai thư mục bản sao nội bộ để đảm bảo Single Source of Truth (SSOT) thuộc về upstream và tránh xung đột giữa bản local với bản cài qua `skills.sh`.
  - **Kích hoạt nâng cấp tự động qua Lockfile**: Tăng phiên bản khai báo của hai skill để cơ chế kiểm tra drift hiện có tự động nhận diện thay đổi (`UPDATE`) trên máy người dùng và đồng bộ lại từ `skills.sh`.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart TD
    subgraph BeforeState ["Trạng thái hiện tại (Local Copy)"]
        L1["Danh mục Skill: sourceType = local"] --> L2["Đọc bản sao tĩnh trong kho nội bộ"]
        L2 --> L3["Sao chép tệp local sang máy người dùng"]
    end

    subgraph AfterState ["Trạng thái mục tiêu (skills.sh Upstream)"]
        R1["Danh mục Skill: sourceType = skills.sh"] --> R2["Tăng phiên bản và xóa bản sao tĩnh"]
        R2 --> R3["Cơ chế Sync phát hiện thay đổi phiên bản"]
        R3 --> R4["Tải skill chuẩn từ intent-driven-dev/skills"]
        R4 --> R5["Cập nhật Lockfile và giữ nguyên requiredSkills"]
    end

    BeforeState -->|"Chuyển đổi 1:1"| AfterState
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Lệch đường dẫn upstream hoặc đổi tên thư mục trên `skills.sh`**
  - *Mặt tiêu cực / Nguy cơ*: Trình cài đặt `skills.sh` báo lỗi không tìm thấy skill phù hợp nếu đường dẫn upstream không khớp cấu trúc thực tế của kho `intent-driven-dev/skills`.
  - *Cơ chế phòng vệ*: Xác minh đường dẫn thực tế trên upstream trước khi lập kế hoạch và chạy bộ kiểm thử hợp đồng registry để khóa chặt quy tắc khớp tên định danh với thư mục upstream.
- **Rủi ro 2: Máy người dùng cũ vẫn giữ bản cài `local` và bỏ qua bản `skills.sh`**
  - *Mặt tiêu cực / Nguy cơ*: Nếu không thay đổi phiên bản khai báo, cơ chế so sánh lockfile coi skill đã khớp phiên bản và bỏ qua bước đồng bộ sang `skills.sh`.
  - *Cơ chế phòng vệ*: Bắt buộc tăng phiên bản của cả hai skill trong danh mục để cơ chế đồng bộ đánh dấu trạng thái nâng cấp và ghi đè sạch từ nguồn `skills.sh`.
- **Rủi ro 3: Mất kết nối mạng hoặc kho upstream tạm gián đoạn khi cài đặt**
  - *Mặt tiêu cực / Nguy cơ*: Người dùng không thể cài mới hai skill này trong môi trường hoàn toàn ngoại tuyến.
  - *Cơ chế phòng vệ*: Giữ nguyên cơ chế báo lỗi rõ ràng và cô lập lỗi theo từng skill trong luồng đồng bộ để không làm gián đoạn việc cài đặt các `only-one-*` local skills khác.
