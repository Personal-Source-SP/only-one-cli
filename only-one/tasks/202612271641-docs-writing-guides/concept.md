---
slug: docs-writing-guides
created_at: 2026-12-27T09:41:56.602Z
status: concept
depends_on: []
---

# Concept: Hướng dẫn viết và mức tối thiểu cho tài liệu

> **Phụ thuộc (`depends_on`)**: Không. Skill `only-one-docs` đã có trong nhánh `main`.

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Agent dùng `only-one-docs` để viết một tài liệu mới, ví dụ nghiệp vụ theo màn.
- **Symptom & Defect**:
  - Agent biết trang có phần nào, nhưng không biết mỗi phần cần sâu tới đâu.
  - Mẫu nghiệp vụ có 1 hình. Bản gốc có 64 hình cho 12 màn.
  - Skill không nói cách viết cho người chưa có kiến thức và không nói khi nào phải vẽ hình.
  - Trang toàn chữ vẫn đạt bước kiểm tra.
  - Nhóm `projects` có cấu trúc và quy tắc trạng thái, nhưng chưa có cách chia việc và cách viết test case.
- **Root Cause**: Skill mới chuẩn hoá khung trang. Cách viết và mức tối thiểu vẫn nằm ngầm trong bản gốc.
- **Impact / Blast Radius**: Tài liệu đúng khung nhưng người mới đọc không hiểu. Chất lượng khác nhau ở mỗi lần tạo.

### Goal (Target Technical Outcomes)
- **Core Goal**: Agent viết được tài liệu có độ sâu và cách giải thích tương đương bản gốc, không cần mở bản gốc.
- **Acceptance Criteria**:
  - Mỗi mẫu có hướng dẫn riêng: nguồn cần đọc, các bước làm, mức tối thiểu và tiêu chí hoàn thành.
  - Có quy tắc viết chung cho người chưa có kiến thức và quy tắc chọn hình.
  - Mẫu nghiệp vụ có một màn ví dụ đầy đủ, dùng dữ liệu giả.
  - Bước kiểm tra cảnh báo khi một màn nghiệp vụ thiếu phần bắt buộc hoặc thiếu hình.
  - Tester không biết code vẫn làm được theo từng test case.
  - Bước kiểm tra cảnh báo việc cần test chưa có case, case viết thiếu và case đạt mà không có bằng chứng.
  - Cảnh báo không làm tài liệu đang đạt trở thành không đạt.
  - Khi viết một tài liệu, agent chỉ đọc quy tắc chung và hướng dẫn của mẫu đang dùng.

### Số đo từ bản gốc
| Tài liệu gốc | Hình vẽ | Ảnh chụp | Bảng | Khối mở rộng | Cách giải thích chính |
| :--- | ---: | ---: | ---: | ---: | :--- |
| Luồng dữ liệu | 29 | 0 | 15 | 5 | Sơ đồ |
| Bản đồ API | 0 | 27 | 77 | 21 | Ảnh màn hình và bảng |
| Hướng dẫn dữ liệu | 1 | 0 | 42 | 274 | Bảng và khối mở rộng |
| Nghiệp vụ theo màn | 64 | 0 | 17 | 36 | Hình minh hoạ từng ý |

Mỗi loại tài liệu dùng một cách giải thích khác nhau. Vì vậy, mức tối thiểu phải đặt riêng cho từng mẫu.

## 2. Scope Boundaries
- **In-Scope**:
  - Quy tắc viết chung cho người mới và quy tắc chọn hình.
  - Hướng dẫn riêng cho 8 mẫu, gồm cách chia việc và cách viết test case của nhóm `projects`.
  - Nâng mẫu nghiệp vụ, kèm giao diện cho hình màn hình có đánh số và thẻ ý.
  - Loại cảnh báo mới trong bước kiểm tra, áp dụng cho mẫu nghiệp vụ và nhóm `projects`.
  - Luồng sửa tài liệu cũ nêu các cảnh báo này trong đề xuất.
- **Explicit Out-of-Scope**:
  - Viết lại hoặc sửa tài liệu ở `cii-tms-be` và `cii-tms-fe`.
  - Tự động chấm độ dễ hiểu hoặc độ đúng của nội dung.
  - Thêm mẫu thứ chín.
  - Sinh ảnh bằng AI hoặc tự động chụp màn hình.
  - Cảnh báo cho 5 mẫu `system-design` còn lại.
  - Thêm trường mới vào dữ liệu trạng thái của nhóm `projects`.
  - Tự động chạy test case.

## 3. Proposed Solution & Core Mechanism

### 3.1 Ba lớp hướng dẫn
```mermaid
flowchart TD
    A["Agent chọn mẫu"] --> B["Đọc quy tắc viết chung"]
    B --> C["Đọc hướng dẫn của mẫu đó"]
    C --> D["Đọc nguồn thật"]
    D --> E["Lập danh sách nội dung chính"]
    E --> F{"Người dùng duyệt danh sách?"}
    F -->|"Sửa"| E
    F -->|"Duyệt"| G["Viết nội dung"]
    G --> H["Chạy kiểm tra"]
    H -->|"Có lỗi hoặc cảnh báo"| I["Sửa, hoặc nêu lý do giữ cảnh báo"]
    I --> H
    H -->|"Đạt"| J["Người dùng duyệt nội dung"]
```

Danh sách gồm màn, ý và hình với `system-design`; gồm mốc, việc và case với `projects`. Bước duyệt này là mới. Đổi ý ở bước này rẻ hơn sửa một trang đã viết xong.

### 3.2 Quy tắc viết chung
**Viết cho người chưa có kiến thức**
- Xác định người đọc trước khi viết. Mẫu nghiệp vụ mặc định là người chưa biết nghiệp vụ.
- Giải thích mỗi thuật ngữ ở lần xuất hiện đầu tiên, bằng từ thường ngày.
- Mở đầu ý khó bằng một chuyện đời thường, rồi mới nói tới hệ thống.
- Mỗi đoạn một ý, câu ngắn. Chi tiết kỹ thuật đặt trong khối mở rộng hoặc tài liệu khác.
- Dùng số giả nhỏ, dễ nhẩm, và ghi rõ là số giả.

**Chọn cách thể hiện**
| Nội dung cần giải thích | Cách thể hiện ưu tiên |
| :--- | :--- |
| Thứ tự, dòng chảy, quan hệ | Sơ đồ |
| Phần và tổng, tăng và giảm | Hình khối hoặc thanh có số |
| Vị trí trên màn hình | Hình vẽ lại màn, có đánh số |
| Bằng chứng về màn đang chạy | Ảnh chụp, đã che dữ liệu thật |
| Tra cứu nhiều dòng | Bảng |
| Một sự thật đơn giản | Một câu, không vẽ hình |

- Mỗi hình chỉ nói một ý và có câu kết luận ngay bên dưới.
- Hình không thay được chữ: phải có mô tả cho trình đọc màn hình.

### 3.3 Hướng dẫn riêng cho từng mẫu
Mỗi hướng dẫn trả lời bốn câu: đọc nguồn nào, làm theo thứ tự nào, tối thiểu có gì, khi nào xong.

| Mẫu | Đơn vị nội dung | Mức tối thiểu |
| :--- | :--- | :--- |
| Luồng dữ liệu | Một bước xử lý | Sơ đồ toàn cảnh; mỗi bước có đầu vào, đầu ra và cách xử lý lỗi |
| Bản đồ API | Một màn hình | Ảnh hoặc hình màn; bảng khu vực, API và trạng thái |
| Hướng dẫn dữ liệu | Một bảng hoặc một con số | Nghĩa, nguồn, cách tính, điều dễ nhầm và một ví dụ số |
| Nghiệp vụ theo màn | Một màn hình | Xem mục 3.4 |
| Hướng dẫn từng bước | Một việc | Mục tiêu, thao tác, dấu hiệu xong; ảnh ở bước khó tìm |
| Đối soát | Một khu vực | Bản chuẩn, bản hiện tại, mức độ và bằng chứng |
| Checklist | Một việc | Xem mục 3.5 |
| Test case | Một case | Xem mục 3.5 |

### 3.4 Chuẩn một màn trong tài liệu nghiệp vụ
| Phần | Bắt buộc | Mức trong bản gốc |
| :--- | :--- | :--- |
| Câu hỏi màn này trả lời | 1 câu | 1 câu |
| Chuyện đời thường | 1 câu | 1 câu |
| Nhìn màn trong 1 phút | 1 hình màn có đánh số và giải nghĩa từng số | 1 hình |
| Điều cần hiểu | Ít nhất 1 ý, nên có 3 tới 6 ý; ý khó có hình | 3 tới 6 ý, riêng một màn có 18 ý |
| Hệ thống còn thiếu gì | Có, hoặc ghi "Không có" | Có ở 11/12 màn |
| Tự kiểm tra | Ít nhất 1 phép thử, nên có 2 tới 4 | 2 tới 4 phép thử |

Mỗi ý ghi thêm dòng "Trên màn ghi" để người đọc tìm đúng chữ trên màn thật.

### 3.5 Chuẩn nội dung cho nhóm `projects`
Người đọc là người làm, tester và người theo dõi tiến độ. Nhóm này không ưu tiên hình vẽ. Ảnh chỉ dùng làm bằng chứng hoặc để chỉ vị trí khó tìm.

**Checklist**
- Mỗi việc cho ra một kết quả kiểm tra được. Tên việc nói rõ kết quả đó.
- Tách việc khi nó có nhiều kết quả độc lập hoặc thuộc nhiều mốc.
- Xếp việc theo thứ tự phụ thuộc trong từng mốc.
- Mỗi việc cần test có ít nhất một case bắt buộc. Việc không cần test ghi "không áp dụng" ở bước test.

**Test case**
| Phần | Yêu cầu | Ví dụ chưa đạt | Ví dụ đạt |
| :--- | :--- | :--- | :--- |
| Tên | Nêu tình huống | Test đăng nhập | Đăng nhập sai mật khẩu |
| Điều kiện | Tài khoản, quyền và dữ liệu cần có | Đã có dữ liệu | Có một tài khoản test đang hoạt động |
| Thao tác | Màn nào, bấm gì, nhập gì; mỗi bước một thao tác | Thử đăng nhập | Nhập đúng email và sai mật khẩu |
| Kết quả mong đợi | Nhìn thấy hoặc đo được | Hoạt động đúng | Trang báo sai thông tin, vẫn ở màn đăng nhập |
| Bằng chứng | Ảnh, kết quả lệnh hoặc phản hồi đã che dữ liệu thật | Đã test | Ảnh màn báo lỗi |

- Mỗi chức năng có case đúng và case lỗi. Thêm case giá trị biên khi có giới hạn số, ngày hoặc độ dài.
- Case so số liệu ghi đáp án đã duyệt và nguồn đáp án trong kết quả mong đợi.
- Agent không lấy số đang hiện trên màn làm đáp án.
- Chưa có đáp án thì ghi "Chưa xác định" và nêu người cần trả lời.

**Bước duyệt trước khi viết**: agent đưa danh sách mốc, việc và tên case. Người dùng duyệt rồi agent mới viết chi tiết.

### 3.6 UI Wireframe
```text
2.1 Màn Tồn kho
Còn đủ hàng để bán không?
Như tủ lạnh ở nhà: xem còn gì trước khi hứa nấu món nào.

Nhìn màn trong 1 phút
+------------------------------------+   (1) Còn trong kho
| Tồn kho            Ngày 30/09      |       Số hàng đang nằm ở kho
| Còn trong kho (1)   Có thể bán (2) |   (2) Có thể bán
|       100                 70       |       Đã trừ hàng khách đặt
+------------------------------------+
  Hình minh hoạ, số giả

Điều cần hiểu
+----------------------------+  +----------------------------+
| 1 Có hàng chưa chắc bán    |  | 2 Hàng đang về chưa tính   |
|   [ hình: 100 = 70 + 30 ]  |  |   [ hình: xe -> kho ]      |
|   30 món đã có người đặt.  |  |   Chưa tới kho thì chưa    |
|   Trên màn ghi: Có thể bán |  |   được bán.                |
+----------------------------+  +----------------------------+

Hệ thống còn thiếu gì: Chưa có số hàng đang về.

Tự kiểm tra
[ ] Có thể bán + đã đặt = còn trong kho
[ ] Đặt thử 1 món: số có thể bán giảm 1
```

| Trạng thái | Hiển thị |
| :--- | :--- |
| Màn hình hẹp | Thẻ ý xếp một cột, hình cuộn ngang được |
| Màn chưa xây xong | Ghi rõ "Chưa có", vẽ theo thiết kế và nêu nguồn |
| Chưa đủ nguồn | Ghi "Chưa xác định", không vẽ hình suy đoán |
| Khi in | Mọi ý và hình đều hiện |

### 3.7 Cảnh báo của bước kiểm tra
| Mức | Ý nghĩa | Kết quả |
| :--- | :--- | :--- |
| Lỗi (đang có) | Sai cấu trúc hoặc còn chữ mẫu | Không đạt |
| Cảnh báo (mới) | Nội dung viết thiếu theo bảng dưới | Vẫn đạt, agent phải sửa hoặc nêu lý do |

| Nơi áp dụng | Cảnh báo khi |
| :--- | :--- |
| Nghiệp vụ theo màn | Màn thiếu phần bắt buộc hoặc thiếu hình |
| Checklist | Việc cần test chưa có case bắt buộc |
| Test case | Thiếu thao tác hoặc kết quả mong đợi |
| Test case | Đã ghi đạt nhưng không có bằng chứng |

- Bước kiểm tra chỉ tìm phần bị thiếu. Nó không biết câu viết có cụ thể hay đúng nghiệp vụ không.
- Checklist và test case dùng chung dữ liệu, nên mỗi cảnh báo chỉ báo một lần.
- Người dùng vẫn đánh giá độ dễ hiểu.

### 3.8 Phương án đã xem xét
| Phương án | Ưu điểm | Nhược điểm | Độ phức tạp | Kết quả |
| :--- | :--- | :--- | :--- | :--- |
| A. Chỉ thêm quy tắc chung | Nhanh, ít file | Không có mức riêng, agent vẫn viết sơ sài | Thấp | Loại |
| **B. Quy tắc chung, hướng dẫn riêng, cảnh báo** | Đủ sâu, chỉ đọc phần cần | Phải bảo trì 8 hướng dẫn ngắn | Trung bình | **Đề xuất** |
| C. Đặt mức tối thiểu thành lỗi bắt buộc | Kiểm soát chặt | Agent vẽ hình thừa để đạt, trang cũ bị hỏng kết quả | Trung bình | Loại |

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Vẽ hình cho đủ số**
  - *Mặt tiêu cực / Nguy cơ*: Trang nhiều hình nhưng không giúp hiểu thêm.
  - *Cơ chế phòng vệ*: Mỗi hình phải có một câu kết luận. Sự thật đơn giản không cần hình.
- **Rủi ro 2: Hình sai nghiệp vụ**
  - *Mặt tiêu cực / Nguy cơ*: Người mới tin vào hình hơn chữ và hiểu sai.
  - *Cơ chế phòng vệ*: Người dùng duyệt danh sách ý trước. Mỗi ý phải có nguồn; thiếu nguồn thì không vẽ.
- **Rủi ro 3: Ví dụ đời thường làm sai bản chất**
  - *Mặt tiêu cực / Nguy cơ*: Câu chuyện dễ nhớ nhưng bỏ mất quy tắc quan trọng.
  - *Cơ chế phòng vệ*: Nêu chỗ ví dụ khác thực tế khi chỗ đó làm đổi kết luận.
- **Rủi ro 4: Skill quá nặng**
  - *Mặt tiêu cực / Nguy cơ*: Agent nạp cả 8 hướng dẫn vào context.
  - *Cơ chế phòng vệ*: Tách hướng dẫn theo mẫu. Mỗi lần chỉ đọc một hướng dẫn.
- **Rủi ro 5: Tài liệu cũ bị ảnh hưởng**
  - *Mặt tiêu cực / Nguy cơ*: Giao diện chung đổi, các dự án đã tạo tài liệu bị báo lệch.
  - *Cơ chế phòng vệ*: Chỉ thêm kiểu mới, không đổi kiểu cũ. Giữ bước hỏi trước khi cập nhật file dùng chung.
- **Rủi ro 6: Lộ dữ liệu khách hàng**
  - *Mặt tiêu cực / Nguy cơ*: Màn ví dụ hoặc ảnh chụp chứa tên hay số thật.
  - *Cơ chế phòng vệ*: Màn ví dụ dùng chủ đề kho hàng giả. Ảnh chụp phải che dữ liệu thật. Giữ test chặn tên đã biết.
- **Rủi ro 7: Test case viết theo code thay vì theo yêu cầu**
  - *Mặt tiêu cực / Nguy cơ*: Code sai nhưng case vẫn đạt, vì đáp án lấy từ chính màn đang chạy.
  - *Cơ chế phòng vệ*: Kết quả mong đợi phải đến từ yêu cầu hoặc đáp án đã duyệt. Thiếu nguồn thì ghi "Chưa xác định".
