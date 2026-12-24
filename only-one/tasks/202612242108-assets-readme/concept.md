---
slug: assets-readme
created_at: 2026-12-24T14:08:10.927Z
status: concept
depends_on: []
---

# Concept: README cho các thư mục trong assets

> **Phụ thuộc (`depends_on`)**: Không _(nếu phụ thuộc task khác, ghi `depends_on: [<slug>]` để đợi đợt teamwork trước xong)_

## 1. Problem & Goal

### Problem

- **Context & Trigger**: Người phát triển mở một thư mục trong `assets` để tra cứu hoặc thêm mục mới.
- **Symptom & Defect**:
    - 11 thư mục chưa có README: `skills`, `rules`, `hooks`, `subagents`, `mcps`, `combos`, `packages`, `herdr`, `editor`, `shell`, `templates`.
    - README gốc của `assets` vẫn mô tả cấu trúc cũ, không khớp với 3 nhóm `agents`, `devenv`, `templates`.
    - README linter ghi một thư mục không tồn tại và sai số rule của nhóm `clean-code` (sơ đồ ghi 4, bảng ghi 5).
- **Root Cause**: Tài liệu viết tay, không có bước nào đối chiếu với manifest.
- **Impact**: Người đọc phải mở code để hiểu, và có thể làm sai theo tài liệu cũ.

### Goal

- **Core Goal**: Mỗi thư mục có một trang tổng quan, dựa theo README linter, và test phát hiện khi thiếu mục.
- **Acceptance Criteria**:
    - Đủ 11 README mới, viết bằng tiếng Việt; giữ tiếng Anh cho thuật ngữ, lệnh và đường dẫn.
    - Mỗi README nêu đủ: mục đích, cấu trúc, bảng liệt kê, cách cài, cách thêm mục mới.
    - Bảng liệt kê chứa đủ mọi mục có trong manifest của thư mục đó.
    - README gốc mô tả đúng cấu trúc hiện tại và link đến từng README con.
    - Thêm một mục vào manifest mà quên README thì test báo lỗi và nêu tên mục thiếu.
    - Mọi link nội bộ trong các README này đều trỏ đến file có thật.
    - Mọi lệnh cài trong README đã được chạy thử ở chế độ `--dry-run`.

## 2. Scope Boundaries

- **In-Scope**:
    - Viết 11 README mới ở mức tổng quan.
    - Viết lại README gốc của `assets` theo cấu trúc hiện tại.
    - Sửa 2 chỗ sai đã tìm thấy trong README linter.
    - Thêm 1 test đối chiếu README với manifest và kiểm tra link nội bộ.
- **Explicit Out-of-Scope**:
    - Trang chi tiết hoặc ví dụ ❌/✅ cho từng skill, hook, subagent.
    - README riêng cho từng skill (đã có `SKILL.md`).
    - Script tự sinh README.
    - Thay đổi manifest, version hoặc hành vi của CLI.
    - Viết lại các phần khác của bộ README linter.

## 3. Proposed Solution & Core Mechanism

### Phương án đã cân nhắc

| Phương án           | Ưu điểm                     | Nhược điểm                           | Độ phức tạp | Kết luận    |
| :------------------ | :-------------------------- | :----------------------------------- | :---------- | :---------- |
| Viết tay + test     | Dễ đọc, phát hiện mục thiếu | Thêm mục mới phải thêm 1 dòng README | Thấp        | **Đã chọn** |
| Chỉ viết tay        | Nhanh nhất                  | Lệch dần mà không ai biết            | Rất thấp    | Loại        |
| Script tự sinh bảng | Bảng luôn đúng              | Thêm script phải bảo trì             | Trung bình  | Loại        |

### Khung chung của mỗi README

```text
# Tên thư mục
Một câu mô tả mục đích + link đến manifest
1. Cấu trúc thư mục
2. Bảng liệt kê: ID | Vai trò | Link chi tiết (nếu có)
3. Cách cài qua CLI
4. Cách thêm mục mới
```

- Bỏ phần không áp dụng. Ví dụ: `templates` hiện chưa có config template nào.
- Bảng không ghi số version. Manifest là nơi duy nhất giữ version.
- Bảng `skills` chia theo nhóm vì có nhiều mục. Phân biệt skill có sẵn trong repo với skill tải từ xa.

### Luồng hoạt động

```mermaid
flowchart TD
    A["Thêm mục mới vào manifest"] --> B["Test đối chiếu README"]
    B --> C{"README có mục này?"}
    C -->|"Có"| D["Test qua"]
    C -->|"Không"| E["Test lỗi, nêu tên mục thiếu"]
    E --> F["Thêm 1 dòng vào README"]
    F --> B
```

## 4. Critical Risks & Edge Cases

- **Rủi ro 1: README bị cài nhầm như một tài nguyên**
    - _Nguy cơ_: `rules`, `subagents` và `hooks` có thể bị sao chép cả README vào máy người dùng.
    - _Hiện trạng_: Khảo sát ban đầu chưa thấy chỗ nào trong trình cài đặt quét file `.md` ở `assets`.
    - _Cơ chế phòng vệ_: Cài thử vào HOME tạm và xác nhận không có README nào bị cài kèm.
- **Rủi ro 2: Test chỉ kiểm tra tên, không kiểm tra mô tả**
    - _Nguy cơ_: Mô tả vai trò vẫn có thể lỗi thời.
    - _Cơ chế phòng vệ_: Giữ mô tả trong một câu và link đến file gốc để xem chi tiết.
- **Rủi ro 3: Dữ liệu riêng trong shell và MCP**
    - _Nguy cơ_: README có thể lộ token, SSH host hoặc đường dẫn cá nhân.
    - _Cơ chế phòng vệ_: Chỉ ghi tên biến môi trường và giá trị giả. Không sao chép giá trị thật.
- **Rủi ro 4: Gói phát hành nặng hơn**
    - _Nguy cơ_: Thư mục `assets` nằm trong gói npm nên README được phát hành kèm.
    - _Cơ chế phòng vệ_: Chỉ viết văn bản ở mức tổng quan, không thêm ảnh.
