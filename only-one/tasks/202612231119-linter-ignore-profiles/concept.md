---
slug: linter-ignore-profiles
created_at: 2026-12-23T04:19:46.794Z
status: concept
depends_on: []
---

# Concept: Centralized ESLint Global Ignore Profiles

> **Phụ thuộc (`depends_on`)**: Không

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Khi chạy đồng bộ bộ ESLint cho các dự án FE, BE hoặc thư viện TypeScript qua CLI `setup --linter`.
- **Symptom & Defect**: Danh sách global `ignores` bị hardcode cứng trong trình sinh cấu hình của CLI, không phân tách theo từng stack công nghệ và không có cơ chế đánh version.
- **Root Cause**: Thiếu một nhóm asset chuyên biệt cho global ignore patterns song song với `presets/` và `rules/` trong bộ linter chuẩn.
- **Impact / Blast Radius**:
  - Khó cập nhật hoặc mở rộng các thư mục bỏ qua đặc thù (như build output của Next.js, SPA hay NestJS) mà không sửa mã nguồn CLI.
  - Khó theo dõi drift/version của bộ ignore giữa repo nguồn và các dự án đích.
  - Các dự án dùng stack khác nhau bị áp cùng một danh sách cứng hoặc phải tự lặp lại ignore thủ công.

### Goal (Target Technical Outcomes)
- **Core Goal**: Quản lý tập trung global ignore patterns theo từng profile (`global`, `nextjs`, `reactjs`, `nestjs`) dưới dạng ESM module song song với `presets/` và `rules/`, đồng bộ tự động theo combo dự án.
- **Acceptance Criteria**:
  - Tồn tại thư mục `ignores/` riêng với 4 nhóm profile chuẩn: `global`, `nextjs`, `reactjs`, `nestjs`.
  - Mỗi profile được quản lý metadata/version trong manifest và ánh xạ tự động theo combo dự án đã phát hiện.
  - Dự án đích luôn nhận `global` cùng các profile tương ứng stack mà không cần hardcode mảng glob trong trình sinh cấu hình.
  - Các cấu hình `ignores` tuỳ chỉnh của dự án trong vùng `custom/` không bị ghi đè khi chạy lại đồng bộ.
  - 100% kiểm thử SSOT và đồng bộ linter pass sau khi triển khai.

## 2. Scope Boundaries
- **In-Scope**:
  - Tách global `ignores` khỏi trình sinh cấu hình của CLI sang thư mục `ignores/` theo mô hình ESM module.
  - Phân nhóm ignore profiles bám sát các combo chính hiện có: `global`, `nextjs`, `reactjs`, `nestjs`.
  - Quản lý version/metadata cho nhóm `ignores` trong manifest và ánh xạ trong cấu hình combos.
  - Bảo toàn cơ chế `custom/` được bảo vệ cho ignore riêng của từng dự án đích.
  - Đồng bộ tài liệu mô tả sử dụng và kiểm thử SSOT liên quan.
- **Explicit Out-of-Scope**:
  - Không chuyển đổi các scoped `ignores` theo từng rule (ví dụ rule bỏ qua thư mục kiểm thử hoặc hằng số).
  - Không xây dựng cơ chế per-folder rule disable/override.
  - Không thay đổi logic hay tập rule của các custom ESLint rules và community presets.
  - Không bổ sung dependency bên ngoài.

## 3. Proposed Solution & Core Mechanism
- **Selected Option**: Option 1 — Thư mục `ignores/` gồm các ESM module song song với `presets/` và `rules/`.
- **Why Option 1**:
  - Đồng nhất kiến trúc asset hiện có (`presets/`, `rules/`, `ignores/`).
  - Cho phép gắn chú thích lý do từng pattern, kiểm soát version độc lập và tái sử dụng bằng import chuẩn.
  - Tách bạch rõ ràng giữa "quy tắc kiểm tra" (`rules`/`presets`) và "danh sách loại trừ toàn cục" (`ignores`).
- **Core Mechanism**:
  - Repo nguồn định nghĩa các profile `ignores` độc lập: `global` (bắt buộc cho mọi dự án) và các profile theo framework (`nextjs`, `reactjs`, `nestjs`).
  - Metadata của manifest và combos khai báo mối liên kết giữa từng stack với các ignore profile tương ứng.
  - Khi CLI đồng bộ linter về dự án đích, trình đồng bộ phát hiện combo, sao chép các ignore profile phù hợp và nạp chúng thành các object global `ignores` riêng biệt ở đầu cấu hình Flat Config.
  - Vùng `custom/` của dự án đích luôn được giữ nguyên để bổ sung hoặc tinh chỉnh ignore cục bộ.
- **Alternatives Considered**:
  - *Option 2 (File dữ liệu JSON tập trung)*: Ít file hơn nhưng khó chú thích lý do cho từng pattern và lệch chuẩn ESM module của `presets/`.
  - *Option 3 (Nhúng `ignores` vào từng preset)*: Trộn lẫn rule kiểm tra với global ignore, tăng nguy cơ nhầm lẫn giữa global và scoped ignore trong Flat Config.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    subgraph Source ["Linter Assets"]
        Global["ignores: global"]
        Stacks["ignores: nextjs, reactjs, nestjs"]
        Meta["manifest and combos metadata"]
    end

    subgraph Sync ["CLI Sync Engine"]
        Detect["Detect project combos"]
        Select["Select matching ignore profiles"]
    end

    subgraph Target ["Target Project"]
        Config["Generated Flat Config"]
        Custom["Protected custom ignores"]
        ESLint["ESLint Runtime"]
    end

    Global --> Select
    Stacks --> Select
    Meta --> Detect
    Detect --> Select
    Select --> Config
    Config --> ESLint
    Custom --> ESLint
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Mất hiệu lực global ignore trong ESLint Flat Config**
  - *Mặt tiêu cực / Nguy cơ*: Nếu object chứa `ignores` bị gộp chung với `files` hoặc `rules`, ESLint chỉ xem đó là scoped ignore thay vì loại trừ toàn cục.
  - *Cơ chế phòng vệ*: Đảm bảo mỗi ignore profile xuất ra object chỉ chứa duy nhất thuộc tính `ignores`, và được trải độc lập ở đầu cấu hình sinh ra.
- **Rủi ro 2: Pattern toàn cục quá rộng chặn nhầm file cần lint**
  - *Mặt tiêu cực / Nguy cơ*: Các pattern như bỏ qua toàn bộ file JavaScript có thể vô tình loại trừ mã nguồn JS hợp lệ ở một số dự án.
  - *Cơ chế phòng vệ*: Giữ phạm vi `global` ở mức tối thiểu an toàn, phân tách phần đặc thù vào profile framework và cho phép lớp `custom/` ghi đè khi cần.
- **Rủi ro 3: Ghi đè cấu hình ignore riêng của dự án khi re-sync**
  - *Mặt tiêu cực / Nguy cơ*: Chạy lại `setup --linter` có thể làm mất các đường dẫn bỏ qua đặc thù của team.
  - *Cơ chế phòng vệ*: Chỉ đồng bộ và cập nhật các profile chuẩn thuộc quản lý của CLI; tuyệt đối bỏ qua vùng `custom/` của dự án đích.
- **Rủi ro 4: Drift giữa danh sách profile trên đĩa, manifest và combo**
  - *Mặt tiêu cực / Nguy cơ*: Thêm ignore profile mới nhưng quên đăng ký metadata khiến CLI không đồng bộ được.
  - *Cơ chế phòng vệ*: Bổ sung ràng buộc kiểm tra chéo (SSOT) giữa thư mục `ignores/`, manifest và combos trong bộ test tự động.
- **Rủi ro 5: Chồng chéo khi áp dụng song song các plan linter đang chờ**
  - *Mặt tiêu cực / Nguy cơ*: Cùng chạm vào manifest và tài liệu linter với các tác vụ rule đang ở trạng thái `planned`.
  - *Cơ chế phòng vệ*: Thực thi kiểm tra overlap khi chuyển sang bước lập kế hoạch (`/only-one-plan`) và giữ phạm vi chỉnh sửa tối thiểu.
