# Only-One Assets (`assets`)

Nội dung mà `only-one-cli` cài vào công cụ AI, editor, shell và dự án của người dùng.
Thư mục này được phát hành cùng package, nên không đặt công cụ nội bộ hoặc thông tin bí mật ở đây.

---

## 1. Cấu trúc thư mục

```text
assets/
├── agents/       # Tài nguyên cho AI agent
├── devenv/       # Môi trường phát triển: editor, shell, linter
├── templates/    # File mẫu cho dự án
└── types.ts      # Kiểu dữ liệu chung của các manifest
```

---

## 2. Danh mục

### 2.1 `agents/`

| Thư mục | Nội dung |
| :--- | :--- |
| [combos](agents/combos/README.md) | Bộ cài gom nhiều thành phần. Nên xem đầu tiên |
| [skills](agents/skills/README.md) | Hướng dẫn cho agent theo từng loại việc |
| [rules](agents/rules/README.md) | Quy tắc agent phải tuân theo |
| [hooks](agents/hooks/README.md) | Kiểm tra tự động trước và sau thao tác của agent |
| [subagents](agents/subagents/README.md) | Agent phụ chạy trong ngữ cảnh riêng |
| [mcps](agents/mcps/README.md) | Cấu hình mẫu của MCP server |
| [packages](agents/packages/README.md) | Công cụ và skill bên thứ ba |
| [herdr](agents/herdr/README.md) | Layout cho Herdr Desktop |

### 2.2 `devenv/`

| Thư mục | Nội dung |
| :--- | :--- |
| [editor](devenv/editor/README.md) | Settings và extension cho VS Code, Cursor, Antigravity |
| [shell](devenv/shell/README.md) | Profile và snippet cho Git Bash, Zsh |
| [linter](devenv/linter/README.md) | Preset và custom rule cho ESLint v9 |

### 2.3 `templates/`

| Thư mục | Nội dung |
| :--- | :--- |
| [templates](templates/README.md) | File ignore và cấu hình mẫu |

---

## 3. Bắt đầu nhanh

```bash
# Xem trước, không ghi file
only-one setup --combo only-one-setup --tool claude --global --dry-run --json

# Cài thật
only-one setup --combo only-one-setup --tool claude --global --yes
```

---

## 4. Quy ước khi thay đổi

1. Khai báo mọi tài nguyên trong manifest của thư mục (`index.ts` hoặc file JSON).
2. Tăng `version` trong manifest khi đổi nội dung tài nguyên.
3. Thêm một dòng vào README khi thêm tài nguyên mới. Không ghi số version vào README.
4. Chạy `npx vitest run test/core/assets` để kiểm tra manifest, README và link nội bộ.
