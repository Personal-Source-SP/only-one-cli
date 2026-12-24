# Only-One Skills (`assets/agents/skills`)

Danh mục skill cho AI agent. Mỗi skill là một bộ hướng dẫn mà agent đọc khi gặp đúng loại việc.

- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)
- Nhóm skill cài theo combo: [../combos/README.md](../combos/README.md)

---

## 1. Cấu trúc thư mục

```text
assets/agents/skills/
├── index.ts               # SSOT: tên, version, nguồn và skill phụ thuộc
└── <tên-skill>/           # Chỉ có với skill local
    ├── SKILL.md           # Hướng dẫn agent đọc
    ├── scripts/           # Script hỗ trợ (tùy chọn)
    ├── assets/            # Template (tùy chọn)
    └── references/        # Tài liệu nạp khi cần (tùy chọn)
```

- **Local**: nội dung nằm trong thư mục này.
- **Remote**: repo chỉ khai báo nguồn. CLI tải nội dung khi cài.

---

## 2. Skill local

### 2.1 Quy trình phát triển

| Skill | Vai trò |
| :--- | :--- |
| [`only-one-do`](only-one-do/SKILL.md) | Điểm vào chung: đo độ lớn công việc rồi chọn quy trình phù hợp |
| [`only-one-idea`](only-one-idea/SKILL.md) | Làm rõ yêu cầu và phạm vi, tạo `concept.md` |
| [`only-one-plan`](only-one-plan/SKILL.md) | Nghiên cứu code và viết `plan.md` kèm diff |
| [`only-one-apply`](only-one-apply/SKILL.md) | Thực thi `plan.md`, `debug.md` hoặc `review.md` và chạy kiểm tra |
| [`only-one-flash`](only-one-flash/SKILL.md) | Làm nhanh thay đổi nhỏ, không tạo file plan |
| [`only-one-debug`](only-one-debug/SKILL.md) | Tìm nguyên nhân gốc và viết bản vá trong `debug.md` |
| [`only-one-review`](only-one-review/SKILL.md) | Review code, lọc trùng và kiểm chứng lại phát hiện |
| [`only-one-conflict`](only-one-conflict/SKILL.md) | Xử lý conflict khi merge hoặc rebase |
| [`only-one-pr-git`](only-one-pr-git/SKILL.md) | Tạo hoặc cập nhật Pull Request trên GitHub |
| [`only-one-publish`](only-one-publish/SKILL.md) | Tăng version, ghi CHANGELOG, gắn tag và phát hành package |
| [`only-one-teamwork`](only-one-teamwork/SKILL.md) | Chia các plan độc lập cho nhiều worker chạy song song |

### 2.2 Bảo trì tri thức

| Skill | Vai trò |
| :--- | :--- |
| [`only-one-clean`](only-one-clean/SKILL.md) | Gộp tài liệu task đã xong vào archives và dọn task cũ |
| [`only-one-note`](only-one-note/SKILL.md) | Lưu ý tưởng hoặc lỗi skill vào `~/.only-one/notes` |
| [`only-one-evolve`](only-one-evolve/SKILL.md) | Xem lại ghi chú và nâng cấp `only-one-cli` |

### 2.3 Cài đặt và kiểm tra môi trường

| Skill | Vai trò |
| :--- | :--- |
| [`only-one-agent-setup`](only-one-agent-setup/SKILL.md) | Cài và đồng bộ skill, rule, hook, MCP, subagent |
| [`only-one-ide-setup`](only-one-ide-setup/SKILL.md) | Đồng bộ cấu hình editor, extension và shell |
| [`only-one-herdr-setup`](only-one-herdr-setup/SKILL.md) | Cài layout `only-one` cho Herdr Desktop |
| [`only-one-eslint-setup`](only-one-eslint-setup/SKILL.md) | Cài bộ ESLint theo stack của dự án |
| [`only-one-eslint-rule`](only-one-eslint-rule/SKILL.md) | Viết mới hoặc nâng cấp ESLint rule |
| [`only-one-doctor`](only-one-doctor/SKILL.md) | Kiểm tra sức khỏe và bảo mật của môi trường agent |

### 2.4 Tiêu chuẩn code và cách làm việc

| Skill | Vai trò |
| :--- | :--- |
| [`only-one-nestjs-development`](only-one-nestjs-development/SKILL.md) | Chuẩn phát triển NestJS |
| [`only-one-nextjs-development`](only-one-nextjs-development/SKILL.md) | Chuẩn phát triển Next.js và React |
| [`sparring-partner`](sparring-partner/SKILL.md) | Phản biện giả định và đề xuất phương án khác |
| [`karpathy-ste100-discipline`](karpathy-ste100-discipline/SKILL.md) | Viết tài liệu ngắn gọn theo ASD-STE100 |
| [`anti-tautology-testing`](anti-tautology-testing/SKILL.md) | Tránh test luôn đúng hoặc chỉ lặp lại mock |

---

## 3. Skill remote

### 3.1 Làm rõ yêu cầu

| Skill | Nguồn | Vai trò |
| :--- | :--- | :--- |
| `i-have-adhd` | `ayghri/i-have-adhd` | Trình bày câu trả lời theo hướng hành động trước |
| `grill-with-docs` | `mattpocock/skills` | Phỏng vấn sâu và cập nhật `CONTEXT.md`, ADR |
| `grill-me` | `mattpocock/skills` | Phỏng vấn sâu, không tạo file |
| `interview-me` | `addyosmani/agent-skills` | Hỏi từng câu để tìm nhu cầu thật |
| `idea-refine` | `addyosmani/agent-skills` | Mài giũa ý tưởng và chốt phạm vi |
| `domain-modeling` | `mattpocock/skills` | Xây dựng mô hình nghiệp vụ và bảng thuật ngữ |
| `wait-what` | `mattpocock/skills` | Giải thích lại nội dung khó bằng lời đơn giản |
| `search-first` | `affaan-m/everything-claude-code` | Tìm công cụ có sẵn trước khi tự viết |

### 3.2 Thiết kế và lập kế hoạch

| Skill | Nguồn | Vai trò |
| :--- | :--- | :--- |
| `to-tickets` | `mattpocock/skills` | Chia plan thành ticket có thứ tự phụ thuộc |
| `codebase-design` | `mattpocock/skills` | Thiết kế module sâu với interface nhỏ |
| `api-and-interface-design` | `addyosmani/agent-skills` | Thiết kế API và ranh giới module |
| `source-driven-development` | `addyosmani/agent-skills` | Dựa vào tài liệu chính thức khi dùng API |
| `doubt-driven-development` | `addyosmani/agent-skills` | Kiểm tra lại quyết định rủi ro cao |
| `c4-diagrams` | `intent-driven-dev/skills` | Vẽ sơ đồ kiến trúc C4 và Mermaid |
| `gherkin-authoring` | `intent-driven-dev/skills` | Viết kịch bản nghiệm thu Gherkin |

### 3.3 Triển khai

| Skill | Nguồn | Vai trò |
| :--- | :--- | :--- |
| `incremental-implementation` | `addyosmani/agent-skills` | Làm từng lát mỏng, dễ hoàn tác |
| `test-driven-development` | `addyosmani/agent-skills` | Phát triển theo vòng lặp Red-Green-Refactor |
| `context-engineering` | `addyosmani/agent-skills` | Chọn đúng ngữ cảnh cần nạp cho agent |
| `ponytail` | `DietrichGebert/ponytail` | Chọn giải pháp đủ dùng nhỏ nhất |
| `prototype` | `mattpocock/skills` | Dựng bản thử để trả lời câu hỏi thiết kế |
| `wizard` | `mattpocock/skills` | Sinh bash wizard cho bước con người phải làm |
| `database-migrations` | `affaan-m/everything-claude-code` | Viết migration an toàn, không gián đoạn |
| `postgres-patterns` | `affaan-m/everything-claude-code` | Tối ưu query, schema và index PostgreSQL |

### 3.4 Kiểm tra và chất lượng

| Skill | Nguồn | Vai trò |
| :--- | :--- | :--- |
| `diagnosing-bugs` | `mattpocock/skills` | Chẩn đoán lỗi theo vòng lặp có kiểm chứng |
| `resolve-merge-conflicts` | `warpdotdev/common-skills` | Giải conflict theo từng hunk |
| `browser-qa` | `affaan-m/everything-claude-code` | Kiểm tra giao diện sau khi deploy |
| `e2e-testing` | `affaan-m/everything-claude-code` | Mẫu kiểm thử E2E với Playwright |
| `code-review-and-quality` | `addyosmani/agent-skills` | Review code theo nhiều tiêu chí |
| `code-simplification` | `addyosmani/agent-skills` | Đơn giản hóa code, giữ nguyên hành vi |
| `security-and-hardening` | `addyosmani/agent-skills` | Phòng lỗ hổng theo OWASP Top 10 |
| `react-performance` | `affaan-m/everything-claude-code` | Tối ưu hiệu năng React và Next.js |

---

## 4. Cách cài

```bash
# Xem trước, không ghi file
only-one setup --skill only-one-note --tool claude --global --dry-run --json

# Cài thật
only-one setup --skill only-one-note --tool claude --global --yes
```

- Skill đã cài sẽ được giữ nguyên. Thêm `--force` để ghi đè bằng bản mới.
- Muốn agent đề xuất và chờ duyệt trước khi cài, dùng `/only-one-agent-setup`.

---

## 5. Thêm skill mới

1. Với skill local, tạo `<tên-skill>/SKILL.md`. Với skill remote, bỏ qua bước này.
2. Khai báo skill trong [index.ts](index.ts) với `sourceType` là `local` hoặc `skills.sh`.
3. Thêm tên skill vào combo phù hợp trong [../combos/index.ts](../combos/index.ts).
4. Thêm một dòng vào bảng ở mục 2 hoặc 3.
5. Chạy `npx vitest run test/core/skill-registry.test.ts test/core/assets`.

Script của skill local chỉ nên dùng module có sẵn của Node.js, vì bản đã cài không có `node_modules`.
Khi sửa nội dung skill, tăng `version` trong [index.ts](index.ts).
