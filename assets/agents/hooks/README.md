# Only-One Hooks (`assets/agents/hooks`)

Các bước kiểm tra tự động chạy trước và sau thao tác của agent, dùng cho Antigravity và Claude Code.

- Nguồn sự thật máy đọc (SSOT): [hooks.metadata.json](hooks.metadata.json)

---

## 1. Cấu trúc thư mục

```text
assets/agents/hooks/
├── hooks.metadata.json          # SSOT: id, sự kiện, profile và chế độ của từng hook
├── pre-tool-dispatcher.mjs      # Chạy các hook trước khi agent dùng tool
├── post-stop-dispatcher.mjs     # Chạy các hook còn lại
├── hooks.json                   # Cấu hình mẫu cho Antigravity
├── claude-settings.json         # Cấu hình mẫu cho Claude Code
└── lib/
    ├── hook-core.mjs            # Đọc payload, bật tắt hook, lưu trạng thái phiên
    ├── session-memory.mjs       # Lưu và nạp lại checkpoint của phiên
    ├── task-doc-validator.mjs   # Kiểm tra concept, plan, debug và review
    └── task-doc-validator.d.mts
```

---

## 2. Danh sách hook

### 2.1 Chặn thao tác (`fail-closed`)

| Hook ID | Profile | Vai trò |
| :--- | :--- | :--- |
| `pre:no-secrets` | `minimal` | Chặn ghi token hoặc private key vào file |
| `pre:protect-configs` | `minimal` | Chặn sửa cấu hình hook, ESLint và Prettier |
| `pre:validate-task-doc` | `minimal` | Chặn tài liệu task sai cấu trúc hoặc lỗi Mermaid |
| `pre:block-heavy-planning` | `minimal` | Chặn build, lint và `tsc` khi đang lập kế hoạch |
| `pre:pre-commit-quality` | `minimal` | Chặn `--no-verify`, commit message sai chuẩn và task chưa chốt |
| `pre:destructive-shell` | `minimal` | Chặn lệnh phá hủy như `git reset --hard` |
| `pre:ide-buffer-shield` | `standard` | Chặn lệnh ghi đè file đang sửa trong Antigravity |
| `pre:gateguard-read-before-edit` | `standard` | Yêu cầu đọc file trước khi sửa |

### 2.2 Cảnh báo và theo dõi (`fail-open`)

Các hook trong bảng này đều có profile `standard`.

| Hook ID | Sự kiện | Vai trò |
| :--- | :--- | :--- |
| `pre:doc-file-warning` | `PreToolUse` | Cảnh báo khi tạo Markdown ngoài vùng tài liệu chuẩn |
| `pre:mcp-health-check` | `PreToolUse` | Cảnh báo khi MCP server lỗi nhiều lần liên tiếp |
| `pre:strategic-compact` | `PreToolUse` | Nhắc chạy `/compact` khi chuyển sang concept mới |
| `post:session-state-tracker` | `PostToolUse` | Ghi lại file đã đọc, đã sửa và lượng token |
| `post:mcp-failure-tracker` | `PostToolUseFailure` | Đếm số lần MCP server lỗi |
| `stop:batch-format-typecheck` | `Stop` | Kiểm tra Prettier và TypeScript khi agent dừng |
| `stop:check-console-log` | `Stop` | Cảnh báo `console.log` còn sót trong file đã sửa |
| `precompact:save-checkpoint` | `PreCompact` | Lưu checkpoint trước khi nén ngữ cảnh |
| `session:start-hydrate` | `SessionStart` | Nạp `only-one/INDEX.md` và checkpoint khi mở phiên |

Cấu hình mẫu của Antigravity chỉ đăng ký `PreToolUse` và `PostToolUse`. Các sự kiện khác chỉ chạy trên Claude Code.

---

## 3. Cách cài

Hook được cài cùng combo `only-one-setup`:

```bash
# Xem trước, không ghi file
only-one setup --combo only-one-setup --tool claude --global --dry-run --json

# Cài thật
only-one setup --combo only-one-setup --tool claude --global --yes
```

Trình cài đặt chỉ thay các mục do only-one quản lý và giữ nguyên hook riêng của bạn.

---

## 4. Bật và tắt hook

| Biến môi trường | Mặc định | Tác dụng |
| :--- | :--- | :--- |
| `ONLY_ONE_HOOKS_ENABLED` | `true` | Bật hoặc tắt toàn bộ hook |
| `ONLY_ONE_HOOK_PROFILE` | `standard` | Chọn mức `minimal`, `standard` hoặc `strict` |
| `ONLY_ONE_DISABLED_HOOKS` | Trống | Danh sách hook ID cần tắt, cách nhau bằng dấu phẩy |

Hook có profile `minimal` chạy ở mọi mức. Hook `standard` không chạy khi chọn `minimal`.

---

## 5. Thêm hook mới

1. Khai báo hook trong [hooks.metadata.json](hooks.metadata.json).
2. Viết logic trong dispatcher phù hợp và kiểm tra `isHookEnabled` trước khi chạy.
3. Nếu thêm file vào `lib/`, khai báo file đó trong `src/core/hook/installer.ts`.
4. Thêm test trong `test/hooks/`.
5. Thêm một dòng vào bảng ở mục 2.
