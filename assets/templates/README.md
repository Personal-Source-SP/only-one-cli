# Only-One Templates (`assets/templates`)

File mẫu mà CLI chép hoặc gộp vào dự án của người dùng.

- Nguồn sự thật máy đọc (SSOT): [ignore/index.ts](ignore/index.ts) · [configs/index.ts](configs/index.ts)

---

## 1. Cấu trúc thư mục

```text
assets/templates/
├── configs/
│   └── index.ts        # SSOT: mẫu cấu hình dự án, hiện chưa có mẫu nào
└── ignore/
    ├── index.ts        # SSOT: loại mẫu và file đích
    ├── docker.ignore
    ├── git.ignore
    └── npm.ignore
```

---

## 2. Mẫu ignore

| ID | File đích | Mẫu |
| :--- | :--- | :--- |
| `docker` | `.dockerignore` | [docker.ignore](ignore/docker.ignore) |
| `git` | `.gitignore` | [git.ignore](ignore/git.ignore) |
| `npm` | `.npmignore` | [npm.ignore](ignore/npm.ignore) |

---

## 3. Cách dùng

- Khi cài ở chế độ tương tác, CLI hỏi bạn muốn cập nhật file ignore nào.
- CLI chỉ thêm dòng còn thiếu và giữ nguyên nội dung có sẵn.
- Thêm `--no-ignore` nếu không muốn CLI cập nhật `.gitignore`.

---

## 4. Thêm mẫu mới

1. Với mẫu ignore, tạo `ignore/<id>.ignore` và khai báo trong [ignore/index.ts](ignore/index.ts).
2. Thêm tên file mẫu ignore vào `src/core/ignore/index.ts`.
3. Với mẫu config, khai báo trong [configs/index.ts](configs/index.ts).
4. Thêm một dòng vào bảng trong README này.
