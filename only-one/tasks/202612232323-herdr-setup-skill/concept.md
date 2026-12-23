---
slug: herdr-setup-skill
created_at: 2026-12-23T16:23:35.046Z
status: concept
depends_on: [herdr-workspace-board]
---

# Concept: Skill only-one-herdr-setup

> **Phụ thuộc (`depends_on`)**: `herdr-workspace-board`. Task đó cung cấp lệnh `setup --herdr` và layout `only-one`.

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Người dùng muốn cài, cập nhật hoặc gỡ layout `only-one` trong Herdr Desktop.
- **Symptom & Defect**: Người dùng phải nhớ lệnh cài, lệnh đổi layout và các lệnh kiểm tra.
- **Root Cause**: CLI chỉ ghi file. Chưa có quy trình nối bước cài với bước mở layout và kiểm tra lỗi.
- **Impact / Blast Radius**: Người dùng dễ bỏ sót bước kiểm tra và không biết layout đang lỗi.

### Goal (Target Technical Outcomes)
- **Core Goal**: Người dùng gọi `/only-one-herdr-setup`, duyệt một lần, rồi nhận layout đã mở và đã kiểm tra.
- **Acceptance Criteria**:
  - `AC-1`: Skill kiểm tra Herdr Desktop và CLI trước. Nếu thiếu, skill hướng dẫn cài rồi dừng, không ghi file.
  - `AC-2`: Skill xem trước ở chế độ chỉ đọc và hiện bảng đề xuất tiếng Việt.
  - `AC-3`: Skill chỉ ghi file sau khi người dùng duyệt. Sau đó skill chạy đến hết mà không hỏi thêm.
  - `AC-4`: Mỗi lần cài đưa layout và mod của `only-one` về đúng bản trong `only-one-cli`, kể cả khi người dùng đã sửa.
  - `AC-5`: Bảng đề xuất ghi rõ mục nào có sửa đổi tại máy và sẽ bị ghi đè.
  - `AC-6`: Layout, mod và phím tắt riêng của người dùng giữ nguyên.
  - `AC-7`: Sau khi cài, skill chuyển sang layout `only-one`, đọc trạng thái Herdr và chụp màn hình.
  - `AC-8`: Skill chỉ báo thành công khi Herdr không báo lỗi. Nếu có lỗi, skill báo nguyên văn và đề xuất gỡ.
  - `AC-9`: Skill hỗ trợ gỡ. Skill chuyển về layout `main` trước khi gỡ.

## 2. Scope Boundaries
- **In-Scope**:
  - Một skill mới điều phối lệnh `setup --herdr` có sẵn: cài, cập nhật và gỡ.
  - Bước mở layout, đọc lỗi và chụp màn hình sau khi cài.
  - Đăng ký skill trong danh mục asset, tài liệu và test hợp đồng của skill.
- **Explicit Out-of-Scope**:
  - Tự cài Herdr Desktop.
  - Tuỳ chỉnh layout, giữ hoặc trộn sửa đổi tại máy.
  - Đổi logic ghi file, sao lưu hoặc khôi phục của CLI.
  - Đội agent (Quản lý, Dev, Tester, Trợ lý, BA).

## 3. Proposed Solution & Core Mechanism

### Các phương án đã xét

| Phương án | Ưu điểm | Nhược điểm | Độ phức tạp |
| :--- | :--- | :--- | :---: |
| **1. Skill luôn cài với `--force` (chọn)** | Dùng lại CLI, không đổi mã nguồn CLI; vẫn có bản sao lưu | Người gõ lệnh CLI trực tiếp vẫn phải tự thêm `--force` | Thấp |
| **2. CLI luôn ghi đè theo mặc định** | Skill và CLI hành xử giống nhau | Đổi hành vi và test vừa hoàn thành; mất lớp chặn khi gõ nhầm | Trung bình |
| **3. Skill tự chép file** | Không phụ thuộc CLI | Lặp logic sao lưu, khôi phục và lockfile | Cao |

- **Core Mechanism**:
  - `only-one-cli` là nguồn duy nhất của layout và mod `only-one`. Bản trên máy chỉ là bản sao.
  - Skill gọi CLI với `--force`. CLI thay bản đã sửa và chuyển bản cũ vào thư mục sao lưu.
  - Skill không hỏi cách xử lý xung đột. Skill chỉ nêu mục sẽ bị ghi đè trong bảng đề xuất.
  - Better Changes là mod bên thứ ba. CLI giữ bản mà người dùng tự cài và giữ nguyên bản đã đúng phiên bản.

- **Conceptual Flow / Domain Model**:
```mermaid
flowchart TD
    A["Gọi /only-one-herdr-setup"] --> B{"Có Herdr và CLI?"}
    B -->|"Không"| C["Hướng dẫn cài rồi dừng"]
    B -->|"Có"| D["Xem trước, chỉ đọc"]
    D --> E["Hiện bảng đề xuất"]
    E --> F{"Người dùng duyệt?"}
    F -->|"Không"| G["Dừng, không đổi gì"]
    F -->|"Cài hoặc cập nhật"| H["Sao lưu và ghi đè"]
    F -->|"Gỡ"| I["Về layout main rồi gỡ"]
    H --> J["Mở layout only-one"]
    J --> K{"Herdr báo lỗi?"}
    K -->|"Không"| L["Chụp màn hình và báo xong"]
    K -->|"Có"| M["Báo lỗi và đề xuất gỡ"]
```

- **Mẫu đề xuất trong khung chat**:
```text
+--------------------------------------------------------------+
| Đề xuất cài layout Herdr                                     |
| Thêm mới: 1 | Ghi đè: 1 | Giữ nguyên: 1                      |
+--------------------------------------------------------------+
| Ghi đè      layout only-one       (đã sửa trên máy, có sao lưu) |
| Thêm mới    mod only-one-workspace                           |
| Giữ nguyên  mod better-changes                               |
+--------------------------------------------------------------+
| Bạn duyệt thực hiện không?                                   |
+--------------------------------------------------------------+
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Layout chưa chạy trên Herdr thật**
  - *Mặt tiêu cực / Nguy cơ*: Skill tự động hoá một bản cài còn lỗi.
  - *Cơ chế phòng vệ*: Chạy các bước thử tay của `herdr-workspace-board` trước khi apply task này.
- **Rủi ro 2: Ghi đè làm mất sửa đổi của người dùng**
  - *Mặt tiêu cực / Nguy cơ*: Người dùng mất tuỳ chỉnh đã làm trên layout `only-one`.
  - *Cơ chế phòng vệ*: Bảng đề xuất nêu mục bị ghi đè. CLI giữ bản cũ và skill báo đường dẫn sao lưu.
- **Rủi ro 3: CLI đã phát hành chưa có `--herdr`**
  - *Mặt tiêu cực / Nguy cơ*: Skill gọi một tuỳ chọn không tồn tại và dừng với lỗi khó hiểu.
  - *Cơ chế phòng vệ*: Skill kiểm tra tuỳ chọn trước và yêu cầu cập nhật CLI. Phát hành CLI cùng lúc hoặc trước skill.
- **Rủi ro 4: Cửa sổ Herdr đang đóng**
  - *Mặt tiêu cực / Nguy cơ*: Cài xong nhưng không thể mở layout hoặc chụp màn hình.
  - *Cơ chế phòng vệ*: Skill báo "đã cài, chưa kiểm tra" và yêu cầu mở Herdr. Skill không báo thành công.
- **Rủi ro 5: Mất mạng khi tải Better Changes**
  - *Mặt tiêu cực / Nguy cơ*: Lần cài đầu thất bại.
  - *Cơ chế phòng vệ*: CLI tải xong mới ghi file, nên Herdr giữ nguyên. Skill báo lỗi và cách chạy lại.
- **Rủi ro 6: Ảnh chụp chứa nội dung terminal**
  - *Mặt tiêu cực / Nguy cơ*: Ảnh lộ thông tin nhạy cảm nếu vào Git.
  - *Cơ chế phòng vệ*: Skill lưu ảnh vào thư mục tạm ngoài repo.
