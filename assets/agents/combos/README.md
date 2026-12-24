# Only-One Combos (`assets/agents/combos`)

Combo gom skill, rule, hook, subagent, MCP và package thành một bộ cài bằng một lệnh.

- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)

---

## 1. Cấu trúc thư mục

```text
assets/agents/combos/
└── index.ts   # SSOT: thành phần của từng combo
```

---

## 2. Danh sách combo

| Combo ID | Dùng khi | Thành phần chính |
| :--- | :--- | :--- |
| `only-one-setup` | Mọi dự án, nên cài đầu tiên | Skill quy trình `only-one-*`, rule luôn bật, hook, MCP và toàn bộ subagent |
| `frontend-flow` | Dự án Next.js hoặc React | Skill Next.js, E2E và hiệu năng React, rule TypeScript, subagent kiểm tra giao diện |
| `backend-flow` | Dự án NestJS | Skill NestJS, migration và PostgreSQL, rule TypeScript, subagent kiểm tra API |

Chi tiết từng loại thành phần: [skills](../skills/README.md) · [rules](../rules/README.md) · [hooks](../hooks/README.md) · [subagents](../subagents/README.md) · [mcps](../mcps/README.md) · [packages](../packages/README.md)

---

## 3. Cách cài

```bash
# Xem trước, không ghi file
only-one setup --combo only-one-setup --tool antigravity,claude --global --dry-run --json

# Cài thật
only-one setup --combo only-one-setup --tool antigravity,claude --global --yes
```

- Các combo hiện có `scope` là `global`, nên hãy dùng kèm `--global`.
- Skill đã cài sẽ được giữ nguyên. Thêm `--force` để ghi đè bằng bản mới.

---

## 4. Thêm hoặc sửa combo

1. Khai báo combo trong [index.ts](index.ts). Chỉ dùng ID đã có trong manifest của từng loại.
2. Tăng `version` của combo khi đổi thành phần.
3. Với combo mới, thêm một dòng vào bảng ở mục 2.
4. Chạy `npx vitest run test/core/combo.test.ts test/core/assets`.
