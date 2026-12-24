# Only-One Herdr Workspace (`assets/agents/herdr`)

Layout `only-one` cho Herdr Desktop: số lượng agent, bảng task, cây file có editor nhỏ và panel Git.

- Nguồn sự thật máy đọc (SSOT): [manifest.json](manifest.json)

---

## 1. Cấu trúc thư mục

```text
assets/agents/herdr/
├── manifest.json                # SSOT: các thành phần và phiên bản Herdr đã thử
├── layouts/
│   └── only-one.json            # Bố cục cửa sổ
└── mods/only-one-workspace/
    ├── mod.json                 # Khai báo mod và lệnh trong palette
    ├── main.js                  # Chọn view theo cấu hình của layout
    ├── model.js                 # Phân tích dữ liệu, không phụ thuộc Herdr
    ├── repo.js                  # Trạng thái repo và phần UI dùng chung
    └── views/                   # agents, bar, board, editor, files
```

---

## 2. Thành phần

| ID | Nguồn | Vai trò |
| :--- | :--- | :--- |
| `mods/only-one-workspace` | Repo này | Số agent, bảng task, cây file, editor và thanh Git |
| `mods/better-changes` | [munza/herdr-mods](https://github.com/munza/herdr-mods), ghim theo commit | Panel xem thay đổi Git |
| `layouts/only-one.json` | Repo này | Sắp xếp các panel trong cửa sổ |

---

## 3. Cách cài

```bash
# Xem trước, không ghi file
only-one setup --herdr --dry-run

# Cài hoặc cập nhật
only-one setup --herdr --yes

# Gỡ, file cũ được chuyển vào thư mục backup
only-one setup --herdr remove --yes

# Mở layout
herdr-app do layout.switch '{"name":"only-one"}'
```

- File bị thay thế được lưu trong `~/.config/herdr-app/only-one-backups/`.
- Muốn agent hướng dẫn từng bước, dùng `/only-one-herdr-setup`.

---

## 4. Sửa hoặc thêm thành phần

1. Sửa file trong `mods/` hoặc `layouts/`.
2. Tăng `version` của thành phần trong [manifest.json](manifest.json).
3. Với thành phần mới, thêm một dòng vào bảng ở mục 2.
4. Đặt logic thuần trong `model.js` để test được mà không cần Herdr.
