# Only-One Subagents (`assets/agents/subagents`)

Các agent phụ chạy trong ngữ cảnh riêng, nhận một việc hẹp và chỉ trả về kết quả tóm tắt.

- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)

---

## 1. Cấu trúc thư mục

```text
assets/agents/subagents/
├── index.ts           # SSOT: id, version, target và quyền dùng tool
└── <subagent-id>.md   # Vai trò và chỉ dẫn của từng subagent
```

---

## 2. Danh sách subagent

| Subagent | Vai trò |
| :--- | :--- |
| [`codebase-scout`](codebase-scout.md) | Khảo sát code và tìm nơi sử dụng |
| [`terminal-runner`](terminal-runner.md) | Chạy lệnh, test CLI và tóm tắt log |
| [`browser-tester`](browser-tester.md) | Kiểm tra giao diện bằng Playwright và chụp ảnh |
| [`api-tester`](api-tester.md) | Kiểm tra API, độ trễ và race condition |
| [`security-reviewer`](security-reviewer.md) | Soát lỗi bảo mật trong diff |
| [`skeptic-verifier`](skeptic-verifier.md) | Kiểm chứng lại phát hiện mức CRITICAL và HIGH |
| [`github-analyst`](github-analyst.md) | Tóm tắt PR, issue, commit và nhận xét review |
| [`ui-ux-designer`](ui-ux-designer.md) | Góp ý bố cục, accessibility và responsive |
| [`progress-assistant`](progress-assistant.md) | Tổng hợp tiến độ và soạn báo cáo |
| [`project-ba`](project-ba.md) | Trả lời câu hỏi nghiệp vụ từ tài liệu và code |
| [`database-advisor`](database-advisor.md) | Soát schema, index, query và migration |

Manifest cấm mọi subagent dùng `write_file` và `edit_file`.

---

## 3. Cách cài

Subagent được cài cùng combo:

```bash
# Xem trước, không ghi file
only-one setup --combo backend-flow --tool claude --global --dry-run --json

# Cài thật
only-one setup --combo backend-flow --tool claude --global --yes
```

- Combo `only-one-setup` cài toàn bộ subagent. Xem [../combos/README.md](../combos/README.md).
- Target hỗ trợ: `antigravity`, `claude`, `cursor`.

---

## 4. Thêm subagent mới

1. Tạo `<subagent-id>.md` trong thư mục này.
2. Khai báo subagent trong [index.ts](index.ts), gồm `tools` và `disallowedTools`.
3. Thêm subagent vào combo trong [../combos/index.ts](../combos/index.ts).
4. Thêm một dòng vào bảng ở mục 2.
5. Chạy `npx vitest run test/core/assets`.
