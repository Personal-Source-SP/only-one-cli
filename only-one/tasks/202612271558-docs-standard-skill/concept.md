---
slug: docs-standard-skill
created_at: 2026-12-27T08:58:41.213Z
status: concept
depends_on: []
---

# Concept: Skill tạo tài liệu theo chuẩn

> **Phụ thuộc (`depends_on`)**: Không

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Hai repo `cii-tms-be` và `cii-tms-fe` có 10 tài liệu HTML. Dự án sau cần tài liệu cùng kiểu.
- **Symptom & Defect**:
  - So với mẫu chuẩn `system-design`, 7/10 tài liệu lệch: 1 lệch nhẹ, 6 lệch nhiều.
  - Hai loại menu trái chạy bằng hai cách khác nhau. Hai tài liệu FE không dùng cách nào trong đó.
- **Root Cause**: Chuẩn chỉ nằm ngầm trong các trang đã làm. Không có mẫu trống và không có bước kiểm tra.
- **Impact / Blast Radius**: Mỗi dự án phải chép và sửa tay. Người đọc phải làm quen lại ở mỗi tài liệu.

### Goal (Target Technical Outcomes)
- **Core Goal**: Một skill tạo tài liệu HTML đúng chuẩn cho mọi dự án, từ mẫu có sẵn.
- **Acceptance Criteria**:
  - Người dùng chọn một trong 8 mẫu và nhận một tài liệu đúng chuẩn của nhóm đó.
  - Mọi tài liệu có sidebar giống nhau về giao diện và cách dùng.
  - Cả 8 khung mới tạo đạt bước kiểm tra cấu trúc.
  - Bước kiểm tra báo đúng tiêu chí thiếu, link hỏng, file thiếu và chữ mẫu còn sót.
  - Tài liệu mở được trực tiếp từ máy, không cần server hay mạng.
  - Mẫu không chứa tên, số liệu hoặc ảnh của khách hàng.
  - Tài liệu cũ được sửa về đúng chuẩn sau khi người dùng duyệt, không mất nội dung ngoài phần đã đồng ý.

### Quyết định đã chốt (27/12/2026)
| Chủ đề | Quyết định |
| :--- | :--- |
| Cách làm | Mẫu, lệnh tạo khung và lệnh kiểm tra |
| Tài liệu cũ | Có luồng sửa: đề xuất, chờ duyệt, chuyển đổi, so trước và sau |
| Mẫu chuẩn | Folder `system-design` của `cii-tms-be` |
| Tiêu chuẩn | Hai chuẩn riêng: `system-design` và `projects` |
| Phần chung | Sidebar |

## 2. Scope Boundaries
- **In-Scope**:
  - Skill mới, phát hành cùng `only-one-cli`.
  - Bộ giao diện nền, sidebar chung và hai chuẩn.
  - 8 mẫu với nội dung ví dụ giả.
  - Lệnh tạo khung và lệnh kiểm tra.
  - Luồng sửa tài liệu chưa đạt chuẩn và lệnh so nội dung trước và sau.
- **Explicit Out-of-Scope**:
  - Chạy luồng sửa trên 7 tài liệu đang lệch ở `cii-tms-be` và `cii-tms-fe`. Việc này là task riêng.
  - Sinh HTML từ Markdown hoặc dữ liệu.
  - Kiểm tra nội dung đúng hay sai.
  - Giao diện tối, trang mục lục, đưa tài liệu lên web.
  - Các tài liệu khách hàng bàn giao.

## 3. Proposed Solution & Core Mechanism

### 3.1 Cấu trúc chuẩn
```mermaid
flowchart TD
    base["Giao diện nền"] --> side["Sidebar chung"]
    side --> sys["Chuẩn system-design"]
    side --> proj["Chuẩn projects"]
    sys --> sysT["6 mẫu để đọc"]
    proj --> projT["2 mẫu để theo dõi"]
```

**Sidebar chung (bắt buộc ở cả hai chuẩn)**
- Tên tài liệu và tên dự án ở trên cùng.
- Danh sách tài liệu cùng nhóm, đánh dấu tài liệu đang mở.
- Ô tìm, có thông báo khi không thấy kết quả.
- Mục lục theo nhóm, tô mục đang đọc.
- Chấm trạng thái là phần tuỳ chọn, luôn đi kèm chữ.
- Màn hẹp: sidebar lên đầu trang. Khi in: ẩn sidebar.

**Hai chuẩn**
| Tiêu chí | `system-design` | `projects` |
| :--- | :--- | :--- |
| Mục đích | Đọc để hiểu và làm theo | Theo dõi và cập nhật trạng thái |
| Folder | Một folder đánh số cho mỗi tài liệu | Như bên trái |
| Tiêu đề | `NN · Tên` | `NN · Tên` |
| Nguồn hoặc ngày cập nhật | Bắt buộc | Bắt buộc |
| Khung vai trò (trả lời câu hỏi, dành cho, không có ở đây) | Bắt buộc | Không dùng |
| Mục đầu tiên | "Cách đọc" | Tổng quan tiến độ và quy ước |
| Đánh số | `1`, `1.1` | Nhóm `A`, `B` theo mốc |
| Bộ lọc | Không bắt buộc | Bắt buộc |
| Dữ liệu | Nằm trong trang | Trạng thái dùng chung, tách khỏi trang |

Cả hai chuẩn đều yêu cầu bảng rộng có khung cuộn ngang và sơ đồ có nhãn cho trình đọc màn hình. Mẫu gốc còn thiếu hai điểm này: 62/151 bảng và 26 sơ đồ.

### 3.2 Danh mục 8 mẫu
| Chuẩn | Mẫu | Nguồn tham khảo |
| :--- | :--- | :--- |
| `system-design` | Luồng dữ liệu | BE |
| `system-design` | Bản đồ API | BE |
| `system-design` | Hướng dẫn dữ liệu | BE |
| `system-design` | Nghiệp vụ theo màn | BE |
| `system-design` | Hướng dẫn từng bước | FE, chỉnh theo chuẩn |
| `system-design` | Đối soát | FE, chỉnh theo chuẩn |
| `projects` | Checklist | BE và FE, chỉnh theo chuẩn |
| `projects` | Test case và nghiệm thu | BE và FE, chỉnh theo chuẩn |

### 3.3 Luồng sử dụng
```mermaid
flowchart TD
    A["Người dùng nêu nhu cầu"] --> B["Skill đề xuất mẫu"]
    B --> C{"Người dùng đồng ý?"}
    C -->|"Đổi mẫu"| B
    C -->|"Có"| D["Lệnh tạo khung"]
    D --> E["Agent điền nội dung từ nguồn thật"]
    E --> F["Lệnh kiểm tra"]
    F -->|"Có lỗi"| E
    F -->|"Đạt"| G["Người dùng duyệt nội dung"]
```

**Sửa tài liệu cũ**
```mermaid
flowchart TD
    A["Kiểm tra và nêu phần lệch"] --> B["Đề xuất chuẩn, mẫu và phần sẽ đổi"]
    B --> C{"Người dùng duyệt?"}
    C -->|"Không"| D["Giữ nguyên tài liệu"]
    C -->|"Có"| E["Lưu bản sao"]
    E --> F["Agent chuyển sang khung chuẩn"]
    F --> G["Kiểm tra và so trước, sau"]
    G -->|"Mất nội dung"| F
    G -->|"Đủ"| H["Người dùng duyệt kết quả"]
```

### 3.4 UI Wireframe
```text
SYSTEM-DESIGN
+--------------------+--------------------------------------------------+
| 01 · Tên tài liệu  | 01 · Tên tài liệu                                |
| Dự án              | +---------------+-------------+----------------+ |
| 01 Tài liệu này  < | | Trả lời       | Dành cho    | Không có ở đây | |
| 02 Tài liệu khác   | +---------------+-------------+----------------+ |
| [Tìm...          ] | Nguồn · ngày cập nhật                            |
| 1 Cách đọc         | (1) Cách đọc                                     |
|   1.1 Bắt đầu    < |     1.1 Bắt đầu từ đâu                           |
| 2 Nội dung         | (2) Nội dung                                     |
+--------------------+--------------------------------------------------+

PROJECTS
+--------------------+--------------------------------------------------+
| 01 · Checklist     | 01 · Checklist                                   |
| Dự án              | Nguồn · ngày cập nhật                            |
| 01 Checklist     < | [Task xong] [Bước 1] [Bước 2]   Tiến độ ===----- |
| 02 Test case       | Lọc: [Mốc v] [Trạng thái v] [ ] Ẩn việc xong     |
| [Tìm...          ] | A. Mốc 1                                         |
| A Mốc 1            | | Mã  | Việc        | Bước 1 | Bước 2 | Case  |  |
|   * T-01 (xong)    | | T-01| Ví dụ       |   x    |   x    | 3/3   |  |
+--------------------+--------------------------------------------------+
```

| Trạng thái | Hiển thị |
| :--- | :--- |
| Tìm không thấy | Thông báo trong sidebar, nội dung chính giữ nguyên |
| Mục được chọn đang bị lọc ẩn | Bỏ lọc rồi cuộn tới mục |
| Thiếu dữ liệu trạng thái | Báo lỗi rõ, không hiện 0 đạt |
| Chưa có việc nào | Hiện hướng dẫn thêm việc đầu tiên |
| Trình duyệt tắt script | Vẫn đọc được nội dung tĩnh và mục lục tĩnh |

### 3.5 Phương án đã xem xét
| Phương án | Ưu điểm | Nhược điểm | Kết quả |
| :--- | :--- | :--- | :--- |
| A. Mẫu và hướng dẫn | Ít bảo trì | Không có gì kiểm chứng, dễ lệch lại | Loại |
| **B. Mẫu, tạo khung, kiểm tra** | Khung đúng và kiểm chứng được | Phải bảo trì hai lệnh | **Chọn** |
| C. Sinh HTML từ dữ liệu | Đồng nhất nhất | Khó làm sơ đồ và bố cục riêng | Loại |

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Lộ thông tin khách hàng**
  - *Mặt tiêu cực / Nguy cơ*: Package được phát hành kèm tên, số liệu hoặc ảnh của khách hàng.
  - *Cơ chế phòng vệ*: Viết mẫu mới với dữ liệu giả, không chép trang gốc. Test tự động chặn các tên đã biết.
- **Rủi ro 2: Ghi đè tài liệu đang có**
  - *Mặt tiêu cực / Nguy cơ*: Lệnh tạo khung làm mất nội dung hoặc giao diện đã chỉnh.
  - *Cơ chế phòng vệ*: Dừng khi folder đích đã có. File dùng chung khác bản chuẩn thì báo và hỏi trước.
- **Rủi ro 3: Sidebar chung làm hỏng một trong hai nhóm**
  - *Mặt tiêu cực / Nguy cơ*: Menu mục lục tĩnh và menu dựng từ danh sách task có nhu cầu khác nhau.
  - *Cơ chế phòng vệ*: Sidebar nhận cả hai nguồn mục. Kiểm tra tìm, tô mục và cuộn trên cả 8 mẫu.
- **Rủi ro 4: Danh sách tài liệu cùng nhóm bị cũ**
  - *Mặt tiêu cực / Nguy cơ*: Thêm tài liệu mới nhưng sidebar của tài liệu cũ không có link.
  - *Cơ chế phòng vệ*: Mỗi nhóm chỉ có một danh sách dùng chung. Lệnh kiểm tra so danh sách với folder thật.
- **Rủi ro 5: Đúng định dạng nhưng sai nội dung**
  - *Mặt tiêu cực / Nguy cơ*: Người đọc tin vào con số do agent suy đoán.
  - *Cơ chế phòng vệ*: Bắt buộc ghi nguồn. Phần chưa có dữ liệu phải ghi "Chưa xác định". Người dùng duyệt cuối.
- **Rủi ro 6: Skill quá nặng**
  - *Mặt tiêu cực / Nguy cơ*: Agent nạp cả 8 mẫu vào context.
  - *Cơ chế phòng vệ*: Chỉ đọc chuẩn và mẫu của loại tài liệu đã chọn.
- **Rủi ro 7: Mất nội dung khi sửa tài liệu cũ**
  - *Mặt tiêu cực / Nguy cơ*: Chuyển khung làm mất đoạn chữ, link hoặc hành vi của trang cũ.
  - *Cơ chế phòng vệ*: Lưu bản sao trước. So từng đoạn chữ, link, ảnh, bảng và sơ đồ sau khi chuyển.
- **Rủi ro 8: Mất dấu tick của checklist cũ**
  - *Mặt tiêu cực / Nguy cơ*: Dấu tick chỉ nằm trong trình duyệt, file không có.
  - *Cơ chế phòng vệ*: Hỏi người dùng trạng thái hiện tại trước khi chuyển. So số việc và số case trước, sau.
