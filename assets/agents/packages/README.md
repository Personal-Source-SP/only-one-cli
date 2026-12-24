# Only-One Packages (`assets/agents/packages`)

Công cụ và skill bên thứ ba mà CLI cài qua `npm` hoặc `skills`.

- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)

---

## 1. Cấu trúc thư mục

```text
assets/agents/packages/
└── index.ts   # SSOT: id, version, cách cài và yêu cầu môi trường
```

---

## 2. Danh sách package

| Package ID | Cách cài | Vai trò |
| :--- | :--- | :--- |
| `ui-ux-pro-max-cli` | `npm` (global) | Cài bộ kiến thức thiết kế UI/UX cho agent |
| `wondelai/skills/system-design` | `skills` | Hướng dẫn thiết kế hệ thống phân tán |
| `ux-flow-designer` | `skills` | Thiết kế luồng UX và design system |
| `doubt-driven-development` | `skills` | Kiểm tra lại quyết định rủi ro cao |

---

## 3. Cách cài

```bash
# Xem trước, không ghi file
only-one setup --package ux-flow-designer --dry-run --json

# Cài thật
only-one setup --package ux-flow-designer --yes
```

Máy cần có sẵn `node` và `npm` hoặc `npx`.

---

## 4. Thêm package mới

1. Khai báo package trong [index.ts](index.ts) với `installer.kind` là `npm` hoặc `skills`.
2. Thêm package vào combo trong [../combos/index.ts](../combos/index.ts) nếu cần.
3. Thêm một dòng vào bảng ở mục 2.
