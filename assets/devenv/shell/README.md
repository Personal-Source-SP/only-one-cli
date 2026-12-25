# Only-One Shell (`assets/devenv/shell`)

Profile cho Git Bash và Zsh, cùng các đoạn cấu hình có thể chọn riêng.

- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)

---

## 1. Cấu trúc thư mục

```text
assets/devenv/shell/
├── index.ts     # SSOT: profile và snippet
├── bash/        # .bashrc, .bash_profile
├── zsh/         # .zshrc
└── snippets/    # Các đoạn cấu hình chọn thêm
```

---

## 2. Profile

| Profile ID | Hệ điều hành | File đích |
| :--- | :--- | :--- |
| `gitbash` | Windows, macOS | `~/.bashrc`, `~/.bash_profile` |
| `zsh` | macOS | `~/.zshrc` |

---

## 3. Snippet

| Snippet ID | Chọn sẵn | Vai trò |
| :--- | :--- | :--- |
| [`nvm`](snippets/nvm.sh) | Có | Nạp NVM và tự hoàn thành lệnh |
| [`ssh-alias`](snippets/ssh-alias.sh) | Có | Đổi SSH key và danh tính Git. Alias gắn với tài khoản cụ thể, hãy sửa trước khi dùng |
| [`git-alias`](snippets/git-alias.sh) | Có | Lệnh Git viết tắt như `gps`, `gcm`, `gbc` và hàm `gsq` |
| [`system-alias`](snippets/system-alias.sh) | Có | Lệnh tiện ích như `cls`, `mrun`, `mrevert`, `cft` |
| [`gitnexus`](snippets/gitnexus.sh) | Không | Lệnh viết tắt cho GitNexus |
| [`antigravity`](snippets/antigravity.sh) | Có | Thêm Antigravity IDE và `agy` vào `PATH` |

---

## 4. Cách đồng bộ

```bash
# Chọn từng snippet
only-one git --snippets nvm,git-alias

# Chỉ đồng bộ Bash với toàn bộ snippet
only-one git bash --all
```

- CLI ghi nội dung vào khối `ONLY-ONE-GIT` trong file profile. Phần bên ngoài khối được giữ nguyên.
- Lệnh này không có `--dry-run`. Muốn xem đề xuất trước, dùng `/only-one-setup ide`.

---

## 5. Thêm snippet mới

1. Tạo `snippets/<snippet-id>.sh`. Không ghi token hoặc mật khẩu vào file.
2. Khai báo snippet trong `GIT_SNIPPETS` của [index.ts](index.ts).
3. Thêm một dòng vào bảng ở mục 3.
