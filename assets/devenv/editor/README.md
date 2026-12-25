# Only-One Editor (`assets/devenv/editor`)

Bộ `settings.json` và extension dùng chung cho VS Code, Cursor và Antigravity.

- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)

---

## 1. Cấu trúc thư mục

```text
assets/devenv/editor/
└── index.ts   # SSOT: version, danh sách extension và settings
```

---

## 2. Extensions

| Nhóm | Extension ID |
| :--- | :--- |
| Định dạng và kiểm tra code | `dbaeumer.vscode-eslint`<br>`esbenp.prettier-vscode`<br>`sibiraj-s.vscode-scss-formatter`<br>`usernamehw.errorlens`<br>`streetsidesoftware.code-spell-checker`<br>`streetsidesoftware.code-spell-checker-vietnamese` |
| Gợi ý và import | `christian-kohler.npm-intellisense`<br>`christian-kohler.path-intellisense`<br>`steoates.autoimport`<br>`wix.vscode-import-cost`<br>`pflannery.vscode-versionlens` |
| Web và React | `bradlc.vscode-tailwindcss`<br>`dsznajder.es7-react-js-snippets`<br>`xabikos.javascriptsnippets`<br>`ecmel.vscode-html-css`<br>`formulahendry.auto-rename-tag`<br>`ms-vscode.live-server`<br>`naumovs.color-highlight` |
| Test | `firsttris.vscode-jest-runner`<br>`orta.vscode-jest` |
| Git | `donjayamanne.githistory`<br>`eamodio.gitlens` |
| Ngôn ngữ và định dạng file | `golang.go`<br>`meta.pyrefly`<br>`mikestead.dotenv`<br>`redhat.vscode-xml`<br>`qwtel.sqlite-viewer`<br>`tomoki1207.pdf` |
| Markdown | `bierner.markdown-mermaid`<br>`bierner.markdown-preview-github-styles` |
| Giao diện và ghi chú | `aaron-bond.better-comments`<br>`adpyke.codesnap`<br>`dracula-theme.theme-dracula`<br>`johnpapa.vscode-peacock`<br>`pkief.material-icon-theme` |
| AI và kết nối từ xa | `anthropic.claude-code`<br>`anysphere.remote-ssh` |

---

## 3. Settings

Các nhóm cấu hình chính:

- **Định dạng**: dùng Prettier, tự định dạng khi lưu.
- **Import**: dùng đường dẫn tương đối, tự cập nhật khi di chuyển file.
- **Giao diện**: theme Dracula, Material Icon và font Fira Code.
- **Khác**: GitLens, Jest, terminal và từ điển cSpell.

Xem giá trị cụ thể trong [index.ts](index.ts).

---

## 4. Cách đồng bộ

```bash
# Đồng bộ settings
only-one setting-vs --editors antigravity,cursor

# Cài extension còn thiếu
only-one extensions-vs --editors cursor
```

- Khi trùng key, giá trị trong repo được ưu tiên. Key chỉ có trên máy bạn được giữ lại.
- `extensions-vs --prune` gỡ mọi extension không có trong danh sách. Hãy kiểm tra trước khi dùng.
- Hai lệnh này không có `--dry-run`. Muốn xem đề xuất trước, dùng `/only-one-setup ide`.

---

## 5. Thêm extension hoặc setting

1. Sửa `extensions` hoặc `settings` trong [index.ts](index.ts).
2. Tăng `version` trong cùng file.
3. Với extension mới, thêm ID vào nhóm phù hợp ở mục 2.
