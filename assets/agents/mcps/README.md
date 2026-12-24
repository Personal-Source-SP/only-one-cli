# Only-One MCP Servers (`assets/agents/mcps`)

Cấu hình mẫu của các MCP server mà CLI thêm vào công cụ AI.

- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)

---

## 1. Cấu trúc thư mục

```text
assets/agents/mcps/
└── index.ts   # SSOT: id, version, lệnh chạy và tên biến môi trường
```

---

## 2. Danh sách MCP server

| MCP ID | Vai trò | Biến môi trường cần điền |
| :--- | :--- | :--- |
| `github` | Làm việc với repo, issue và Pull Request | `GITHUB_PERSONAL_ACCESS_TOKEN` |
| `playwright-browser` | Điều khiển trình duyệt để kiểm tra giao diện | Không |
| `postgres` | Truy vấn cơ sở dữ liệu PostgreSQL | `DSN` |

- Giá trị biến môi trường trong manifest phải để trống.
- `playwright-browser` dùng `--isolated`: profile nằm trong bộ nhớ, không giữ đăng nhập sau khi đóng trình duyệt.
- Muốn giữ đăng nhập: thay `--isolated` bằng `--user-data-dir=<thư mục riêng>`. Không trỏ vào profile Chrome đang dùng.
- `postgres` dùng `@bytebase/dbhub`. Server này có thể ghi dữ liệu, nên hãy điền tài khoản chỉ có quyền đọc.
- `github`: dùng fine-grained token, chỉ cấp repo và quyền cần thiết, có ngày hết hạn.

---

## 3. Cách cài

```bash
# Xem trước, không ghi file
only-one setup --mcp postgres,github --tool claude --dry-run --json

# Cài thật
only-one setup --mcp postgres,github --tool claude --yes
```

- CLI ghi vào file cấu hình trong thư mục home của từng công cụ.
- Sau khi cài, tự điền token vào file cấu hình đó. Không commit token vào repo.

---

## 4. Thêm MCP server mới

1. Khai báo server trong [index.ts](index.ts). Để trống mọi giá trị trong `env`.
2. Thêm server vào combo trong [../combos/index.ts](../combos/index.ts) nếu cần.
3. Thêm một dòng vào bảng ở mục 2.
