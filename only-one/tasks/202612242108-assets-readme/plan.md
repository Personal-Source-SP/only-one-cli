---
status: done
slug: assets-readme
created_at: 2026-12-24T14:20:00.000Z
started_at: ~
completed_at: 2026-12-24
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Plan: README cho các thư mục trong assets

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/
├── README.md                      [MODIFY]
├── agents/
│   ├── combos/README.md           [NEW]
│   ├── skills/README.md           [NEW]
│   ├── rules/README.md            [NEW]
│   ├── hooks/README.md            [NEW]
│   ├── subagents/README.md        [NEW]
│   ├── mcps/README.md             [NEW]
│   ├── packages/README.md         [NEW]
│   └── herdr/README.md            [NEW]
├── devenv/
│   ├── editor/README.md           [NEW]
│   ├── shell/README.md            [NEW]
│   └── linter/README.md           [MODIFY]
└── templates/README.md            [NEW]
test/core/assets/
└── readme-parity.test.ts          [NEW]
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)

| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Bố cục README | `assets/devenv/linter/README.md:1` | Tiêu đề kèm đường dẫn, link SSOT, mục đánh số, bảng ID và vai trò |
| Import manifest trong test | `test/core/linter/ignores-and-ssot.test.ts:3` | Import tương đối, JSON dùng `with { type: 'json' }` |
| Đối chiếu tài liệu với manifest | `test/core/skill-registry.test.ts:25` | Đọc danh sách từ nguồn thật, không ghi cứng số lượng |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Tra cứu tài nguyên trong assets [NEW]

- **User Story**: Là người phát triển, tôi muốn mở README của từng thư mục để hiểu nhanh nội dung và cách cài.
- **Before**: 11 thư mục không có README, trang gốc mô tả cấu trúc cũ.
- **After**: Trang gốc dẫn đến README của từng thư mục, mỗi trang có bảng tra cứu và cách cài hoặc cách dùng.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Người đọc đi từ trang gốc đến đúng thư mục và file gốc.
    - *Serving Files*:
      - `[TEST]` `test/core/assets/readme-parity.test.ts`
      - `[MODIFY]` `assets/README.md`
      - `[NEW]` 11 README ở Section 1

```mermaid
flowchart LR
    A["assets/README.md"] --> B["README của thư mục"]
    B --> C["Manifest hoặc file gốc"]
    B --> D["Cách cài hoặc cách dùng"]
```

### Story 2: Phát hiện README lỗi thời [NEW]

- **User Story**: Là người bảo trì, tôi muốn test báo lỗi khi thêm tài nguyên mà quên cập nhật README.
- **Before**: README linter đã sai mà không có cảnh báo.
- **After**: Test nêu tên mục thiếu hoặc link hỏng.
- **Key Scenarios**:
  - *Scenario 1 (Failure)*: Manifest có mục mới, README chưa có.
    - *Serving Files*:
      - `[TEST]` `test/core/assets/readme-parity.test.ts`

```mermaid
flowchart LR
    A["Thêm mục vào manifest"] --> B["Chạy test"]
    B --> C{"README có mục này?"}
    C -->|"Không"| D["Test lỗi, nêu tên mục"]
    C -->|"Có"| E["Test qua"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix

`AC-n` là tiêu chí thứ n trong mục Acceptance Criteria của `concept.md`.

| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-5` | Story 2 (Failure) | `reports an item that is missing or only mentioned outside a table` | README mẫu có 1 mục trong bảng, 1 mục ngoài bảng | Trả về đúng `prose-only` và `absent` | Unit | `[ ]` |
| `TC-02` | `AC-1`, `AC-3` | Story 1 (Happy) | `lists every manifest item in %s/README.md` | 11 thư mục có manifest | Danh sách mục thiếu là `[]` | Unit | `[ ]` |
| `TC-03` | `AC-4` | Story 1 (Happy) | `links every documented folder from assets/README.md` | 12 thư mục, gồm linter | Danh sách thư mục thiếu link là `[]` | Unit | `[ ]` |
| `TC-04` | `AC-6` | Story 1 (Edge) | `has no broken local link in %s/README.md` | Trang gốc và 12 README con | Danh sách link hỏng là `[]` | Unit | `[ ]` |

- Sau Wave 1, `TC-01` phải qua. Các test đọc README mới phải lỗi vì file chưa tồn tại.
- `AC-2` (đủ các phần của khung) được kiểm tra bằng mắt khi review diff.

### 3.2. Runtime Sanity & Trial Execution Steps

#### Trial 1: [CLI] Lệnh cài trong README chạy được ở chế độ xem trước

- **Lệnh chạy thử**:

```bash
npx tsx src/index.ts setup --combo only-one-setup --tool antigravity,claude --global --dry-run --json
npx tsx src/index.ts setup --combo backend-flow --tool claude --global --dry-run --json
npx tsx src/index.ts setup --skill only-one-note --tool claude --global --dry-run --json
npx tsx src/index.ts setup --rule context-and-tools --tool claude --global --dry-run --json
npx tsx src/index.ts setup --mcp fetch,github --tool claude --dry-run --json
npx tsx src/index.ts setup --package ux-flow-designer --dry-run --json
npx tsx src/index.ts setup --herdr --dry-run
```

- **Kết quả kỳ vọng**: Exit code 0. Output JSON có `"dryRun": true` và `targets` đúng với lệnh.

#### Trial 2: [CLI] Lệnh không có `--dry-run`

- **Lệnh chạy thử**:

```bash
npx tsx src/index.ts git --help
npx tsx src/index.ts setting-vs --help
npx tsx src/index.ts extensions-vs --help
```

- **Kết quả kỳ vọng**: Help có đủ cờ dùng trong README: `--snippets`, `--all`, `--editors`, `--prune`.
- **Lưu ý**: `AC-7` yêu cầu `--dry-run`, nhưng 3 lệnh này không hỗ trợ. Không chạy thật để tránh đổi cấu hình máy.

#### Trial 3: [CLI] README không bị cài kèm

- **Lệnh chạy thử**:

```bash
TRIAL_HOME="$(mktemp -d)"
HOME="$TRIAL_HOME" npx tsx src/index.ts setup --combo backend-flow --tool antigravity,claude --global --yes --json
find "$TRIAL_HOME/.claude" "$TRIAL_HOME/.gemini" -maxdepth 4 -name README.md
```

- **Kết quả kỳ vọng**: Rule, subagent và skill được cài. `find` không in ra README nào của `assets`.
- **Lưu ý**: Combo này không có hook. `src/core/hook/installer.ts` chỉ chép một danh sách file cố định, không có README.

### Automated Test Execution Commands

- `npx vitest run test/core/assets/readme-parity.test.ts`
- `npx vitest run test/core/assets test/core/skill-registry.test.ts test/core/combo.test.ts test/core/linter`
- `npx vitest run` *(so với 15 lỗi có sẵn, không được có lỗi mới)*
- `npx eslint test/core/assets/readme-parity.test.ts`
- `npx prettier --check test/core/assets/readme-parity.test.ts`

Các lệnh format của repo không kiểm tra Markdown trong `assets`, nên không chạy Prettier trên README.

## Section 4. File Changes

```mermaid
flowchart TD
    T["Wave 1: test đối chiếu"] --> R["Wave 2: 11 README mới và sửa linter"]
    R --> X["Wave 3: trang gốc assets"]
    M["Manifest các thư mục"] --> T
```

### 1. `[NEW]` `test/core/assets/readme-parity.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Chưa có test nào phát hiện README thiếu mục hoặc có link hỏng.
- **Target Symbols / AST Seams**: `describe('assets README parity')`, `findUndocumented`, `listLocalLinks`.
- **Invariants**: Test đọc ID trực tiếp từ manifest. Không ghi cứng danh sách ID hoặc số lượng.
- **Depends On**: None.

> **Action**: Thêm test đối chiếu README với manifest và kiểm tra link nội bộ.

**Test Matrix**
- [ ] Happy Path: README chứa đủ mục của manifest và README gốc link đến mọi thư mục.
- [ ] Boundary / Edge Cases: Mục chỉ được nhắc ngoài bảng vẫn bị tính là thiếu.
- [ ] Failure / Error Handling: Test nêu tên mục thiếu hoặc link hỏng.

```diff
--- /dev/null
+++ b/test/core/assets/readme-parity.test.ts
@@ -0,0 +1,69 @@
+import { existsSync, readFileSync } from 'node:fs';
+import { join, resolve } from 'node:path';
+
+import { describe, expect, it } from 'vitest';
+
+import { COMBOS } from '../../../assets/agents/combos/index.js';
+import herdrManifest from '../../../assets/agents/herdr/manifest.json' with { type: 'json' };
+import hooksMetadata from '../../../assets/agents/hooks/hooks.metadata.json' with { type: 'json' };
+import { MCPS } from '../../../assets/agents/mcps/index.js';
+import { PACKAGES } from '../../../assets/agents/packages/index.js';
+import { RULES } from '../../../assets/agents/rules/index.js';
+import { SKILLS } from '../../../assets/agents/skills/index.js';
+import { SUBAGENTS } from '../../../assets/agents/subagents/index.js';
+import { VS_LIBRARY } from '../../../assets/devenv/editor/index.js';
+import { GIT_MANIFESTS, GIT_SNIPPETS } from '../../../assets/devenv/shell/index.js';
+import { CONFIGS } from '../../../assets/templates/configs/index.js';
+import { IGNORE_TEMPLATES } from '../../../assets/templates/ignore/index.js';
+
+const assetsDir = resolve(process.cwd(), 'assets');
+
+const inventories: Record<string, string[]> = {
+    'agents/combos': COMBOS.map(({ id }) => id),
+    'agents/herdr': herdrManifest.items.map(({ id }) => id),
+    'agents/hooks': hooksMetadata.hooks.map(({ id }) => id),
+    'agents/mcps': MCPS.map(({ id }) => id),
+    'agents/packages': PACKAGES.map(({ id }) => id),
+    'agents/rules': RULES.map(({ id }) => id),
+    'agents/skills': SKILLS.map(({ name }) => name),
+    'agents/subagents': SUBAGENTS.map(({ id }) => id),
+    'devenv/editor': VS_LIBRARY.extensions,
+    'devenv/shell': [...Object.keys(GIT_MANIFESTS), ...GIT_SNIPPETS.map(({ id }) => id)],
+    templates: [...Object.keys(CONFIGS), ...Object.keys(IGNORE_TEMPLATES)],
+};
+const documentedFolders = [...Object.keys(inventories), 'devenv/linter'];
+
+const readReadme = (folder: string): string => readFileSync(join(assetsDir, folder, 'README.md'), 'utf8');
+
+function findUndocumented(readme: string, ids: string[]): string[] {
+    const tableRows = readme.split(/\r?\n/).filter((line) => line.startsWith('|'));
+
+    return ids.filter((id) => !tableRows.some((row) => row.includes(`\`${id}\``)));
+}
+
+const listLocalLinks = (readme: string): string[] =>
+    [...readme.matchAll(/\]\(([^)#\s]+)/g)].map(([, target]) => target).filter((target) => !/^https?:/.test(target));
+
+describe('assets README parity', () => {
+    it('reports an item that is missing or only mentioned outside a table', () => {
+        const readme = '| `listed` | Role |\n\nSee `prose-only` for details.';
+
+        expect(findUndocumented(readme, ['listed', 'prose-only', 'absent'])).toEqual(['prose-only', 'absent']);
+    });
+
+    it.each(Object.entries(inventories))('lists every manifest item in %s/README.md', (folder, ids) => {
+        expect(findUndocumented(readReadme(folder), ids)).toEqual([]);
+    });
+
+    it('links every documented folder from assets/README.md', () => {
+        const links = listLocalLinks(readReadme('.'));
+
+        expect(documentedFolders.filter((folder) => !links.includes(`${folder}/README.md`))).toEqual([]);
+    });
+
+    it.each(['.', ...documentedFolders])('has no broken local link in %s/README.md', (folder) => {
+        const links = listLocalLinks(readReadme(folder));
+
+        expect(links.filter((target) => !existsSync(join(assetsDir, folder, target)))).toEqual([]);
+    });
+});
```

### 2. `[NEW]` `assets/agents/combos/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: 3 combo chỉ được mô tả trong README gốc của repo.
- **Target Symbols / AST Seams**: Toàn bộ file mới.
- **Invariants**: Liệt kê đủ combo và link sang README của từng loại thành phần.
- **Depends On**: `### 1`.

> **Action**: Tạo README tổng quan theo khung chung của linter.

**Ponytail**
- [ ] Decision: Viết tay, link đến README khác thay vì chép danh sách thành phần.
- [ ] Reuse: Khung tiêu đề và bảng của `assets/devenv/linter/README.md`.

```diff
--- /dev/null
+++ b/assets/agents/combos/README.md
@@ -0,0 +1,50 @@
+# Only-One Combos (`assets/agents/combos`)
+
+Combo gom skill, rule, hook, subagent, MCP và package thành một bộ cài bằng một lệnh.
+
+- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)
+
+---
+
+## 1. Cấu trúc thư mục
+
+```text
+assets/agents/combos/
+└── index.ts   # SSOT: thành phần của từng combo
+```
+
+---
+
+## 2. Danh sách combo
+
+| Combo ID | Dùng khi | Thành phần chính |
+| :--- | :--- | :--- |
+| `only-one-setup` | Mọi dự án, nên cài đầu tiên | Skill quy trình `only-one-*`, rule luôn bật, hook, MCP và toàn bộ subagent |
+| `frontend-flow` | Dự án Next.js hoặc React | Skill Next.js, E2E và hiệu năng React, rule TypeScript, subagent kiểm tra giao diện |
+| `backend-flow` | Dự án NestJS | Skill NestJS, migration và PostgreSQL, rule TypeScript, subagent kiểm tra API |
+
+Chi tiết từng loại thành phần: [skills](../skills/README.md) · [rules](../rules/README.md) · [hooks](../hooks/README.md) · [subagents](../subagents/README.md) · [mcps](../mcps/README.md) · [packages](../packages/README.md)
+
+---
+
+## 3. Cách cài
+
+```bash
+# Xem trước, không ghi file
+only-one setup --combo only-one-setup --tool antigravity,claude --global --dry-run --json
+
+# Cài thật
+only-one setup --combo only-one-setup --tool antigravity,claude --global --yes
+```
+
+- Các combo hiện có `scope` là `global`, nên hãy dùng kèm `--global`.
+- Skill đã cài sẽ được giữ nguyên. Thêm `--force` để ghi đè bằng bản mới.
+
+---
+
+## 4. Thêm hoặc sửa combo
+
+1. Khai báo combo trong [index.ts](index.ts). Chỉ dùng ID đã có trong manifest của từng loại.
+2. Tăng `version` của combo khi đổi thành phần.
+3. Với combo mới, thêm một dòng vào bảng ở mục 2.
+4. Chạy `npx vitest run test/core/combo.test.ts test/core/assets`.
```

### 3. `[NEW]` `assets/agents/skills/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Manifest có cả skill local lẫn remote, chưa có trang tra cứu.
- **Target Symbols / AST Seams**: Toàn bộ file mới.
- **Invariants**: Tách bảng local và remote. Mỗi skill local link đến `SKILL.md`.
- **Depends On**: `### 1`.

> **Action**: Tạo README tổng quan, chia skill theo nhóm công việc.

**Ponytail**
- [ ] Decision: Mỗi skill một dòng, chi tiết nằm trong `SKILL.md`.
- [ ] Reuse: Khung tiêu đề và bảng của `assets/devenv/linter/README.md`.

```diff
--- /dev/null
+++ b/assets/agents/skills/README.md
@@ -0,0 +1,155 @@
+# Only-One Skills (`assets/agents/skills`)
+
+Danh mục skill cho AI agent. Mỗi skill là một bộ hướng dẫn mà agent đọc khi gặp đúng loại việc.
+
+- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)
+- Nhóm skill cài theo combo: [../combos/README.md](../combos/README.md)
+
+---
+
+## 1. Cấu trúc thư mục
+
+```text
+assets/agents/skills/
+├── index.ts               # SSOT: tên, version, nguồn và skill phụ thuộc
+└── <tên-skill>/           # Chỉ có với skill local
+    ├── SKILL.md           # Hướng dẫn agent đọc
+    ├── scripts/           # Script hỗ trợ (tùy chọn)
+    ├── assets/            # Template (tùy chọn)
+    └── references/        # Tài liệu nạp khi cần (tùy chọn)
+```
+
+- **Local**: nội dung nằm trong thư mục này.
+- **Remote**: repo chỉ khai báo nguồn. CLI tải nội dung khi cài.
+
+---
+
+## 2. Skill local
+
+### 2.1 Quy trình phát triển
+
+| Skill | Vai trò |
+| :--- | :--- |
+| [`only-one-do`](only-one-do/SKILL.md) | Điểm vào chung: đo độ lớn công việc rồi chọn quy trình phù hợp |
+| [`only-one-idea`](only-one-idea/SKILL.md) | Làm rõ yêu cầu và phạm vi, tạo `concept.md` |
+| [`only-one-plan`](only-one-plan/SKILL.md) | Nghiên cứu code và viết `plan.md` kèm diff |
+| [`only-one-apply`](only-one-apply/SKILL.md) | Thực thi `plan.md`, `debug.md` hoặc `review.md` và chạy kiểm tra |
+| [`only-one-flash`](only-one-flash/SKILL.md) | Làm nhanh thay đổi nhỏ, không tạo file plan |
+| [`only-one-debug`](only-one-debug/SKILL.md) | Tìm nguyên nhân gốc và viết bản vá trong `debug.md` |
+| [`only-one-review`](only-one-review/SKILL.md) | Review code, lọc trùng và kiểm chứng lại phát hiện |
+| [`only-one-conflict`](only-one-conflict/SKILL.md) | Xử lý conflict khi merge hoặc rebase |
+| [`only-one-pr-git`](only-one-pr-git/SKILL.md) | Tạo hoặc cập nhật Pull Request trên GitHub |
+| [`only-one-publish`](only-one-publish/SKILL.md) | Tăng version, ghi CHANGELOG, gắn tag và phát hành package |
+| [`only-one-teamwork`](only-one-teamwork/SKILL.md) | Chia các plan độc lập cho nhiều worker chạy song song |
+
+### 2.2 Bảo trì tri thức
+
+| Skill | Vai trò |
+| :--- | :--- |
+| [`only-one-clean`](only-one-clean/SKILL.md) | Gộp tài liệu task đã xong vào archives và dọn task cũ |
+| [`only-one-note`](only-one-note/SKILL.md) | Lưu ý tưởng hoặc lỗi skill vào `~/.only-one/notes` |
+| [`only-one-evolve`](only-one-evolve/SKILL.md) | Xem lại ghi chú và nâng cấp `only-one-cli` |
+
+### 2.3 Cài đặt và kiểm tra môi trường
+
+| Skill | Vai trò |
+| :--- | :--- |
+| [`only-one-agent-setup`](only-one-agent-setup/SKILL.md) | Cài và đồng bộ skill, rule, hook, MCP, subagent |
+| [`only-one-ide-setup`](only-one-ide-setup/SKILL.md) | Đồng bộ cấu hình editor, extension và shell |
+| [`only-one-herdr-setup`](only-one-herdr-setup/SKILL.md) | Cài layout `only-one` cho Herdr Desktop |
+| [`only-one-eslint-setup`](only-one-eslint-setup/SKILL.md) | Cài bộ ESLint theo stack của dự án |
+| [`only-one-eslint-rule`](only-one-eslint-rule/SKILL.md) | Viết mới hoặc nâng cấp ESLint rule |
+| [`only-one-doctor`](only-one-doctor/SKILL.md) | Kiểm tra sức khỏe và bảo mật của môi trường agent |
+
+### 2.4 Tiêu chuẩn code và cách làm việc
+
+| Skill | Vai trò |
+| :--- | :--- |
+| [`only-one-nestjs-development`](only-one-nestjs-development/SKILL.md) | Chuẩn phát triển NestJS |
+| [`only-one-nextjs-development`](only-one-nextjs-development/SKILL.md) | Chuẩn phát triển Next.js và React |
+| [`sparring-partner`](sparring-partner/SKILL.md) | Phản biện giả định và đề xuất phương án khác |
+| [`karpathy-ste100-discipline`](karpathy-ste100-discipline/SKILL.md) | Viết tài liệu ngắn gọn theo ASD-STE100 |
+| [`anti-tautology-testing`](anti-tautology-testing/SKILL.md) | Tránh test luôn đúng hoặc chỉ lặp lại mock |
+
+---
+
+## 3. Skill remote
+
+### 3.1 Làm rõ yêu cầu
+
+| Skill | Nguồn | Vai trò |
+| :--- | :--- | :--- |
+| `i-have-adhd` | `ayghri/i-have-adhd` | Trình bày câu trả lời theo hướng hành động trước |
+| `grill-with-docs` | `mattpocock/skills` | Phỏng vấn sâu và cập nhật `CONTEXT.md`, ADR |
+| `grill-me` | `mattpocock/skills` | Phỏng vấn sâu, không tạo file |
+| `interview-me` | `addyosmani/agent-skills` | Hỏi từng câu để tìm nhu cầu thật |
+| `idea-refine` | `addyosmani/agent-skills` | Mài giũa ý tưởng và chốt phạm vi |
+| `domain-modeling` | `mattpocock/skills` | Xây dựng mô hình nghiệp vụ và bảng thuật ngữ |
+| `wait-what` | `mattpocock/skills` | Giải thích lại nội dung khó bằng lời đơn giản |
+| `search-first` | `affaan-m/everything-claude-code` | Tìm công cụ có sẵn trước khi tự viết |
+
+### 3.2 Thiết kế và lập kế hoạch
+
+| Skill | Nguồn | Vai trò |
+| :--- | :--- | :--- |
+| `to-tickets` | `mattpocock/skills` | Chia plan thành ticket có thứ tự phụ thuộc |
+| `codebase-design` | `mattpocock/skills` | Thiết kế module sâu với interface nhỏ |
+| `api-and-interface-design` | `addyosmani/agent-skills` | Thiết kế API và ranh giới module |
+| `source-driven-development` | `addyosmani/agent-skills` | Dựa vào tài liệu chính thức khi dùng API |
+| `doubt-driven-development` | `addyosmani/agent-skills` | Kiểm tra lại quyết định rủi ro cao |
+| `c4-diagrams` | `intent-driven-dev/skills` | Vẽ sơ đồ kiến trúc C4 và Mermaid |
+| `gherkin-authoring` | `intent-driven-dev/skills` | Viết kịch bản nghiệm thu Gherkin |
+
+### 3.3 Triển khai
+
+| Skill | Nguồn | Vai trò |
+| :--- | :--- | :--- |
+| `incremental-implementation` | `addyosmani/agent-skills` | Làm từng lát mỏng, dễ hoàn tác |
+| `test-driven-development` | `addyosmani/agent-skills` | Phát triển theo vòng lặp Red-Green-Refactor |
+| `context-engineering` | `addyosmani/agent-skills` | Chọn đúng ngữ cảnh cần nạp cho agent |
+| `ponytail` | `DietrichGebert/ponytail` | Chọn giải pháp đủ dùng nhỏ nhất |
+| `prototype` | `mattpocock/skills` | Dựng bản thử để trả lời câu hỏi thiết kế |
+| `wizard` | `mattpocock/skills` | Sinh bash wizard cho bước con người phải làm |
+| `database-migrations` | `affaan-m/everything-claude-code` | Viết migration an toàn, không gián đoạn |
+| `postgres-patterns` | `affaan-m/everything-claude-code` | Tối ưu query, schema và index PostgreSQL |
+
+### 3.4 Kiểm tra và chất lượng
+
+| Skill | Nguồn | Vai trò |
+| :--- | :--- | :--- |
+| `diagnosing-bugs` | `mattpocock/skills` | Chẩn đoán lỗi theo vòng lặp có kiểm chứng |
+| `resolve-merge-conflicts` | `warpdotdev/common-skills` | Giải conflict theo từng hunk |
+| `browser-qa` | `affaan-m/everything-claude-code` | Kiểm tra giao diện sau khi deploy |
+| `e2e-testing` | `affaan-m/everything-claude-code` | Mẫu kiểm thử E2E với Playwright |
+| `code-review-and-quality` | `addyosmani/agent-skills` | Review code theo nhiều tiêu chí |
+| `code-simplification` | `addyosmani/agent-skills` | Đơn giản hóa code, giữ nguyên hành vi |
+| `security-and-hardening` | `addyosmani/agent-skills` | Phòng lỗ hổng theo OWASP Top 10 |
+| `react-performance` | `affaan-m/everything-claude-code` | Tối ưu hiệu năng React và Next.js |
+
+---
+
+## 4. Cách cài
+
+```bash
+# Xem trước, không ghi file
+only-one setup --skill only-one-note --tool claude --global --dry-run --json
+
+# Cài thật
+only-one setup --skill only-one-note --tool claude --global --yes
+```
+
+- Skill đã cài sẽ được giữ nguyên. Thêm `--force` để ghi đè bằng bản mới.
+- Muốn agent đề xuất và chờ duyệt trước khi cài, dùng `/only-one-agent-setup`.
+
+---
+
+## 5. Thêm skill mới
+
+1. Với skill local, tạo `<tên-skill>/SKILL.md`. Với skill remote, bỏ qua bước này.
+2. Khai báo skill trong [index.ts](index.ts) với `sourceType` là `local` hoặc `skills.sh`.
+3. Thêm tên skill vào combo phù hợp trong [../combos/index.ts](../combos/index.ts).
+4. Thêm một dòng vào bảng ở mục 2 hoặc 3.
+5. Chạy `npx vitest run test/core/skill-registry.test.ts test/core/assets`.
+
+Script của skill local chỉ nên dùng module có sẵn của Node.js, vì bản đã cài không có `node_modules`.
+Khi sửa nội dung skill, tăng `version` trong [index.ts](index.ts).
```

### 4. `[NEW]` `assets/agents/rules/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Thư mục có 3 file rule nhưng chưa giải thích cách kích hoạt.
- **Target Symbols / AST Seams**: Toàn bộ file mới.
- **Invariants**: Giải thích đúng `always_on` và `model_decision` theo manifest.
- **Depends On**: `### 1`.

> **Action**: Tạo README tổng quan theo khung chung của linter.

**Ponytail**
- [ ] Decision: Link đến file rule thay vì chép lại nội dung rule.
- [ ] Reuse: Khung tiêu đề và bảng của `assets/devenv/linter/README.md`.

```diff
--- /dev/null
+++ b/assets/agents/rules/README.md
@@ -0,0 +1,55 @@
+# Only-One Rules (`assets/agents/rules`)
+
+Các quy tắc chung mà agent phải tuân theo khi làm việc.
+
+- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)
+
+---
+
+## 1. Cấu trúc thư mục
+
+```text
+assets/agents/rules/
+├── index.ts                         # SSOT: id, version, target và cách kích hoạt
+├── 01-context-and-tools.md
+├── 02-typescript-architecture.md
+└── 03-execution-terminal.md
+```
+
+---
+
+## 2. Danh sách rule
+
+| Rule ID | Kích hoạt | Vai trò | Nội dung |
+| :--- | :--- | :--- | :--- |
+| `context-and-tools` | `always_on` | Chỉ đọc đúng phạm vi cần, hỏi lại khi yêu cầu chưa rõ | [01-context-and-tools.md](01-context-and-tools.md) |
+| `typescript-architecture` | `model_decision` | Chuẩn kiến trúc, kiểu dữ liệu và kiểm tra cho TypeScript | [02-typescript-architecture.md](02-typescript-architecture.md) |
+| `execution-terminal` | `always_on` | Cấm `sleep` và vòng lặp chờ trong terminal | [03-execution-terminal.md](03-execution-terminal.md) |
+
+- `always_on`: agent luôn nạp rule.
+- `model_decision`: agent chỉ nạp rule khi công việc liên quan.
+
+---
+
+## 3. Cách cài
+
+```bash
+# Xem trước, không ghi file
+only-one setup --rule context-and-tools --tool claude --global --dry-run --json
+
+# Cài thật
+only-one setup --rule context-and-tools --tool claude --global --yes
+```
+
+Target hỗ trợ: `antigravity`, `claude`, `cursor`.
+
+---
+
+## 4. Thêm rule mới
+
+1. Tạo file `NN-<tên-rule>.md` trong thư mục này.
+2. Khai báo rule trong [index.ts](index.ts), trỏ `sourceFile` đến file vừa tạo.
+3. Thêm rule vào combo trong [../combos/index.ts](../combos/index.ts) nếu cần.
+4. Thêm một dòng vào bảng ở mục 2.
+
+Quy ước code mà máy kiểm tra được nên viết thành ESLint rule. Xem [../../devenv/linter/README.md](../../devenv/linter/README.md).
```

### 5. `[NEW]` `assets/agents/hooks/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tên hook có trong metadata, nhưng tác dụng chỉ nằm trong code.
- **Target Symbols / AST Seams**: Toàn bộ file mới.
- **Invariants**: Mô tả khớp với hành vi trong hai dispatcher.
- **Depends On**: `### 1`.

> **Action**: Tạo README mô tả từng hook và cách bật tắt.

**Ponytail**
- [ ] Decision: Mỗi hook một dòng, không chép regex hoặc thông báo lỗi.
- [ ] Reuse: Khung tiêu đề và bảng của `assets/devenv/linter/README.md`.

```diff
--- /dev/null
+++ b/assets/agents/hooks/README.md
@@ -0,0 +1,96 @@
+# Only-One Hooks (`assets/agents/hooks`)
+
+Các bước kiểm tra tự động chạy trước và sau thao tác của agent, dùng cho Antigravity và Claude Code.
+
+- Nguồn sự thật máy đọc (SSOT): [hooks.metadata.json](hooks.metadata.json)
+
+---
+
+## 1. Cấu trúc thư mục
+
+```text
+assets/agents/hooks/
+├── hooks.metadata.json          # SSOT: id, sự kiện, profile và chế độ của từng hook
+├── pre-tool-dispatcher.mjs      # Chạy các hook trước khi agent dùng tool
+├── post-stop-dispatcher.mjs     # Chạy các hook còn lại
+├── hooks.json                   # Cấu hình mẫu cho Antigravity
+├── claude-settings.json         # Cấu hình mẫu cho Claude Code
+└── lib/
+    ├── hook-core.mjs            # Đọc payload, bật tắt hook, lưu trạng thái phiên
+    ├── session-memory.mjs       # Lưu và nạp lại checkpoint của phiên
+    ├── task-doc-validator.mjs   # Kiểm tra concept, plan, debug và review
+    └── task-doc-validator.d.mts
+```
+
+---
+
+## 2. Danh sách hook
+
+### 2.1 Chặn thao tác (`fail-closed`)
+
+| Hook ID | Profile | Vai trò |
+| :--- | :--- | :--- |
+| `pre:no-secrets` | `minimal` | Chặn ghi token hoặc private key vào file |
+| `pre:protect-configs` | `minimal` | Chặn sửa cấu hình hook, ESLint và Prettier |
+| `pre:validate-task-doc` | `minimal` | Chặn tài liệu task sai cấu trúc hoặc lỗi Mermaid |
+| `pre:block-heavy-planning` | `minimal` | Chặn build, lint và `tsc` khi đang lập kế hoạch |
+| `pre:pre-commit-quality` | `minimal` | Chặn `--no-verify`, commit message sai chuẩn và task chưa chốt |
+| `pre:destructive-shell` | `minimal` | Chặn lệnh phá hủy như `git reset --hard` |
+| `pre:ide-buffer-shield` | `standard` | Chặn lệnh ghi đè file đang sửa trong Antigravity |
+| `pre:gateguard-read-before-edit` | `standard` | Yêu cầu đọc file trước khi sửa |
+
+### 2.2 Cảnh báo và theo dõi (`fail-open`)
+
+Các hook trong bảng này đều có profile `standard`.
+
+| Hook ID | Sự kiện | Vai trò |
+| :--- | :--- | :--- |
+| `pre:doc-file-warning` | `PreToolUse` | Cảnh báo khi tạo Markdown ngoài vùng tài liệu chuẩn |
+| `pre:mcp-health-check` | `PreToolUse` | Cảnh báo khi MCP server lỗi nhiều lần liên tiếp |
+| `pre:strategic-compact` | `PreToolUse` | Nhắc chạy `/compact` khi chuyển sang concept mới |
+| `post:session-state-tracker` | `PostToolUse` | Ghi lại file đã đọc, đã sửa và lượng token |
+| `post:mcp-failure-tracker` | `PostToolUseFailure` | Đếm số lần MCP server lỗi |
+| `stop:batch-format-typecheck` | `Stop` | Kiểm tra Prettier và TypeScript khi agent dừng |
+| `stop:check-console-log` | `Stop` | Cảnh báo `console.log` còn sót trong file đã sửa |
+| `precompact:save-checkpoint` | `PreCompact` | Lưu checkpoint trước khi nén ngữ cảnh |
+| `session:start-hydrate` | `SessionStart` | Nạp `only-one/INDEX.md` và checkpoint khi mở phiên |
+
+Cấu hình mẫu của Antigravity chỉ đăng ký `PreToolUse` và `PostToolUse`. Các sự kiện khác chỉ chạy trên Claude Code.
+
+---
+
+## 3. Cách cài
+
+Hook được cài cùng combo `only-one-setup`:
+
+```bash
+# Xem trước, không ghi file
+only-one setup --combo only-one-setup --tool claude --global --dry-run --json
+
+# Cài thật
+only-one setup --combo only-one-setup --tool claude --global --yes
+```
+
+Trình cài đặt chỉ thay các mục do only-one quản lý và giữ nguyên hook riêng của bạn.
+
+---
+
+## 4. Bật và tắt hook
+
+| Biến môi trường | Mặc định | Tác dụng |
+| :--- | :--- | :--- |
+| `ONLY_ONE_HOOKS_ENABLED` | `true` | Bật hoặc tắt toàn bộ hook |
+| `ONLY_ONE_HOOK_PROFILE` | `standard` | Chọn mức `minimal`, `standard` hoặc `strict` |
+| `ONLY_ONE_DISABLED_HOOKS` | Trống | Danh sách hook ID cần tắt, cách nhau bằng dấu phẩy |
+
+Hook có profile `minimal` chạy ở mọi mức. Hook `standard` không chạy khi chọn `minimal`.
+
+---
+
+## 5. Thêm hook mới
+
+1. Khai báo hook trong [hooks.metadata.json](hooks.metadata.json).
+2. Viết logic trong dispatcher phù hợp và kiểm tra `isHookEnabled` trước khi chạy.
+3. Nếu thêm file vào `lib/`, khai báo file đó trong `src/core/hook/installer.ts`.
+4. Thêm test trong `test/hooks/`.
+5. Thêm một dòng vào bảng ở mục 2.
```

### 6. `[NEW]` `assets/agents/subagents/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Mỗi subagent có file riêng, chưa có trang tổng hợp.
- **Target Symbols / AST Seams**: Toàn bộ file mới.
- **Invariants**: Mỗi subagent link đến file `.md` của nó.
- **Depends On**: `### 1`.

> **Action**: Tạo README tổng quan theo khung chung của linter.

**Ponytail**
- [ ] Decision: Mỗi subagent một dòng, chi tiết nằm trong file riêng.
- [ ] Reuse: Khung tiêu đề và bảng của `assets/devenv/linter/README.md`.

```diff
--- /dev/null
+++ b/assets/agents/subagents/README.md
@@ -0,0 +1,62 @@
+# Only-One Subagents (`assets/agents/subagents`)
+
+Các agent phụ chạy trong ngữ cảnh riêng, nhận một việc hẹp và chỉ trả về kết quả tóm tắt.
+
+- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)
+
+---
+
+## 1. Cấu trúc thư mục
+
+```text
+assets/agents/subagents/
+├── index.ts           # SSOT: id, version, target và quyền dùng tool
+└── <subagent-id>.md   # Vai trò và chỉ dẫn của từng subagent
+```
+
+---
+
+## 2. Danh sách subagent
+
+| Subagent | Vai trò |
+| :--- | :--- |
+| [`codebase-scout`](codebase-scout.md) | Khảo sát code và tìm nơi sử dụng |
+| [`terminal-runner`](terminal-runner.md) | Chạy lệnh, test CLI và tóm tắt log |
+| [`browser-tester`](browser-tester.md) | Kiểm tra giao diện bằng Playwright và chụp ảnh |
+| [`api-tester`](api-tester.md) | Kiểm tra API, độ trễ và race condition |
+| [`security-reviewer`](security-reviewer.md) | Soát lỗi bảo mật trong diff |
+| [`skeptic-verifier`](skeptic-verifier.md) | Kiểm chứng lại phát hiện mức CRITICAL và HIGH |
+| [`github-analyst`](github-analyst.md) | Tóm tắt PR, issue, commit và nhận xét review |
+| [`ui-ux-designer`](ui-ux-designer.md) | Góp ý bố cục, accessibility và responsive |
+| [`progress-assistant`](progress-assistant.md) | Tổng hợp tiến độ và soạn báo cáo |
+| [`project-ba`](project-ba.md) | Trả lời câu hỏi nghiệp vụ từ tài liệu và code |
+| [`database-advisor`](database-advisor.md) | Soát schema, index, query và migration |
+
+Manifest cấm mọi subagent dùng `write_file` và `edit_file`.
+
+---
+
+## 3. Cách cài
+
+Subagent được cài cùng combo:
+
+```bash
+# Xem trước, không ghi file
+only-one setup --combo backend-flow --tool claude --global --dry-run --json
+
+# Cài thật
+only-one setup --combo backend-flow --tool claude --global --yes
+```
+
+- Combo `only-one-setup` cài toàn bộ subagent. Xem [../combos/README.md](../combos/README.md).
+- Target hỗ trợ: `antigravity`, `claude`, `cursor`.
+
+---
+
+## 4. Thêm subagent mới
+
+1. Tạo `<subagent-id>.md` trong thư mục này.
+2. Khai báo subagent trong [index.ts](index.ts), gồm `tools` và `disallowedTools`.
+3. Thêm subagent vào combo trong [../combos/index.ts](../combos/index.ts).
+4. Thêm một dòng vào bảng ở mục 2.
+5. Chạy `npx vitest run test/core/assets`.
```

### 7. `[NEW]` `assets/agents/mcps/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Người dùng chưa biết phải điền biến môi trường nào.
- **Target Symbols / AST Seams**: Toàn bộ file mới.
- **Invariants**: Chỉ ghi tên biến môi trường. Không ghi giá trị thật.
- **Depends On**: `### 1`.

> **Action**: Tạo README tổng quan theo khung chung của linter.

**Ponytail**
- [ ] Decision: Chỉ nêu vai trò và biến cần điền, không chép cấu hình server.
- [ ] Reuse: Khung tiêu đề và bảng của `assets/devenv/linter/README.md`.

```diff
--- /dev/null
+++ b/assets/agents/mcps/README.md
@@ -0,0 +1,52 @@
+# Only-One MCP Servers (`assets/agents/mcps`)
+
+Cấu hình mẫu của các MCP server mà CLI thêm vào công cụ AI.
+
+- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)
+
+---
+
+## 1. Cấu trúc thư mục
+
+```text
+assets/agents/mcps/
+└── index.ts   # SSOT: id, version, lệnh chạy và tên biến môi trường
+```
+
+---
+
+## 2. Danh sách MCP server
+
+| MCP ID | Vai trò | Biến môi trường cần điền |
+| :--- | :--- | :--- |
+| `fetch` | Tải nội dung trang web | Không |
+| `github` | Làm việc với repo, issue và Pull Request | `GITHUB_PERSONAL_ACCESS_TOKEN` |
+| `playwright-browser` | Điều khiển trình duyệt để kiểm tra giao diện | Không |
+| `postgres` | Truy vấn cơ sở dữ liệu PostgreSQL | `PG_CONNECTION_STRING` |
+| `tavily` | Tìm kiếm web | `TAVILY_API_KEY` |
+
+- Giá trị biến môi trường trong manifest phải để trống.
+- `playwright-browser` có đường dẫn `--user-data-dir` mẫu. Hãy sửa lại theo máy của bạn sau khi cài.
+
+---
+
+## 3. Cách cài
+
+```bash
+# Xem trước, không ghi file
+only-one setup --mcp fetch,github --tool claude --dry-run --json
+
+# Cài thật
+only-one setup --mcp fetch,github --tool claude --yes
+```
+
+- CLI ghi vào file cấu hình trong thư mục home của từng công cụ.
+- Sau khi cài, tự điền token vào file cấu hình đó. Không commit token vào repo.
+
+---
+
+## 4. Thêm MCP server mới
+
+1. Khai báo server trong [index.ts](index.ts). Để trống mọi giá trị trong `env`.
+2. Thêm server vào combo trong [../combos/index.ts](../combos/index.ts) nếu cần.
+3. Thêm một dòng vào bảng ở mục 2.
```

### 8. `[NEW]` `assets/agents/packages/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Manifest có hai kiểu cài `npm` và `skills`.
- **Target Symbols / AST Seams**: Toàn bộ file mới.
- **Invariants**: Lệnh mẫu không dùng `--tool`. `setup` chuyển cờ này thành `--target`, nhưng lệnh `package` không khai báo `--target`.
- **Depends On**: `### 1`.

> **Action**: Tạo README tổng quan theo khung chung của linter.

**Ponytail**
- [ ] Decision: Viết tay, mỗi package một dòng.
- [ ] Reuse: Khung tiêu đề và bảng của `assets/devenv/linter/README.md`.

```diff
--- /dev/null
+++ b/assets/agents/packages/README.md
@@ -0,0 +1,47 @@
+# Only-One Packages (`assets/agents/packages`)
+
+Công cụ và skill bên thứ ba mà CLI cài qua `npm` hoặc `skills`.
+
+- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)
+
+---
+
+## 1. Cấu trúc thư mục
+
+```text
+assets/agents/packages/
+└── index.ts   # SSOT: id, version, cách cài và yêu cầu môi trường
+```
+
+---
+
+## 2. Danh sách package
+
+| Package ID | Cách cài | Vai trò |
+| :--- | :--- | :--- |
+| `ui-ux-pro-max-cli` | `npm` (global) | Cài bộ kiến thức thiết kế UI/UX cho agent |
+| `wondelai/skills/system-design` | `skills` | Hướng dẫn thiết kế hệ thống phân tán |
+| `ux-flow-designer` | `skills` | Thiết kế luồng UX và design system |
+| `doubt-driven-development` | `skills` | Kiểm tra lại quyết định rủi ro cao |
+
+---
+
+## 3. Cách cài
+
+```bash
+# Xem trước, không ghi file
+only-one setup --package ux-flow-designer --dry-run --json
+
+# Cài thật
+only-one setup --package ux-flow-designer --yes
+```
+
+Máy cần có sẵn `node` và `npm` hoặc `npx`.
+
+---
+
+## 4. Thêm package mới
+
+1. Khai báo package trong [index.ts](index.ts) với `installer.kind` là `npm` hoặc `skills`.
+2. Thêm package vào combo trong [../combos/index.ts](../combos/index.ts) nếu cần.
+3. Thêm một dòng vào bảng ở mục 2.
```

### 9. `[NEW]` `assets/agents/herdr/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Hướng dẫn Herdr chỉ có trong README gốc của repo.
- **Target Symbols / AST Seams**: Toàn bộ file mới.
- **Invariants**: Nêu nguồn của mod bên thứ ba. Đặt README ở gốc `herdr/`, ngoài `mods/`, để không bị cài kèm.
- **Depends On**: `### 1`.

> **Action**: Tạo README tổng quan theo khung chung của linter.

**Ponytail**
- [ ] Decision: Viết tay, mỗi thành phần một dòng.
- [ ] Reuse: Lệnh Herdr trong README gốc của repo.

```diff
--- /dev/null
+++ b/assets/agents/herdr/README.md
@@ -0,0 +1,62 @@
+# Only-One Herdr Workspace (`assets/agents/herdr`)
+
+Layout `only-one` cho Herdr Desktop: số lượng agent, bảng task, cây file có editor nhỏ và panel Git.
+
+- Nguồn sự thật máy đọc (SSOT): [manifest.json](manifest.json)
+
+---
+
+## 1. Cấu trúc thư mục
+
+```text
+assets/agents/herdr/
+├── manifest.json                # SSOT: các thành phần và phiên bản Herdr đã thử
+├── layouts/
+│   └── only-one.json            # Bố cục cửa sổ
+└── mods/only-one-workspace/
+    ├── mod.json                 # Khai báo mod và lệnh trong palette
+    ├── main.js                  # Chọn view theo cấu hình của layout
+    ├── model.js                 # Phân tích dữ liệu, không phụ thuộc Herdr
+    ├── repo.js                  # Trạng thái repo và phần UI dùng chung
+    └── views/                   # agents, bar, board, editor, files
+```
+
+---
+
+## 2. Thành phần
+
+| ID | Nguồn | Vai trò |
+| :--- | :--- | :--- |
+| `mods/only-one-workspace` | Repo này | Số agent, bảng task, cây file, editor và thanh Git |
+| `mods/better-changes` | [munza/herdr-mods](https://github.com/munza/herdr-mods), ghim theo commit | Panel xem thay đổi Git |
+| `layouts/only-one.json` | Repo này | Sắp xếp các panel trong cửa sổ |
+
+---
+
+## 3. Cách cài
+
+```bash
+# Xem trước, không ghi file
+only-one setup --herdr --dry-run
+
+# Cài hoặc cập nhật
+only-one setup --herdr --yes
+
+# Gỡ, file cũ được chuyển vào thư mục backup
+only-one setup --herdr remove --yes
+
+# Mở layout
+herdr-app do layout.switch '{"name":"only-one"}'
+```
+
+- File bị thay thế được lưu trong `~/.config/herdr-app/only-one-backups/`.
+- Muốn agent hướng dẫn từng bước, dùng `/only-one-herdr-setup`.
+
+---
+
+## 4. Sửa hoặc thêm thành phần
+
+1. Sửa file trong `mods/` hoặc `layouts/`.
+2. Tăng `version` của thành phần trong [manifest.json](manifest.json).
+3. Với thành phần mới, thêm một dòng vào bảng ở mục 2.
+4. Đặt logic thuần trong `model.js` để test được mà không cần Herdr.
```

### 10. `[NEW]` `assets/devenv/editor/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Trang gốc `assets` còn trỏ đến `vs/settings.json` không tồn tại.
- **Target Symbols / AST Seams**: Toàn bộ file mới.
- **Invariants**: Liệt kê đủ extension. Cảnh báo rõ tác dụng của `--prune`.
- **Depends On**: `### 1`.

> **Action**: Tạo README tổng quan, chia extension theo nhóm.

**Ponytail**
- [ ] Decision: Gom extension theo nhóm để bảng ngắn, không mô tả từng cái.
- [ ] Reuse: Khung tiêu đề và bảng của `assets/devenv/linter/README.md`.

```diff
--- /dev/null
+++ b/assets/devenv/editor/README.md
@@ -0,0 +1,67 @@
+# Only-One Editor (`assets/devenv/editor`)
+
+Bộ `settings.json` và extension dùng chung cho VS Code, Cursor và Antigravity.
+
+- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)
+
+---
+
+## 1. Cấu trúc thư mục
+
+```text
+assets/devenv/editor/
+└── index.ts   # SSOT: version, danh sách extension và settings
+```
+
+---
+
+## 2. Extensions
+
+| Nhóm | Extension ID |
+| :--- | :--- |
+| Định dạng và kiểm tra code | `dbaeumer.vscode-eslint`<br>`esbenp.prettier-vscode`<br>`sibiraj-s.vscode-scss-formatter`<br>`usernamehw.errorlens`<br>`streetsidesoftware.code-spell-checker`<br>`streetsidesoftware.code-spell-checker-vietnamese` |
+| Gợi ý và import | `christian-kohler.npm-intellisense`<br>`christian-kohler.path-intellisense`<br>`steoates.autoimport`<br>`wix.vscode-import-cost`<br>`pflannery.vscode-versionlens` |
+| Web và React | `bradlc.vscode-tailwindcss`<br>`dsznajder.es7-react-js-snippets`<br>`xabikos.javascriptsnippets`<br>`ecmel.vscode-html-css`<br>`formulahendry.auto-rename-tag`<br>`ms-vscode.live-server`<br>`naumovs.color-highlight` |
+| Test | `firsttris.vscode-jest-runner`<br>`orta.vscode-jest` |
+| Git | `donjayamanne.githistory`<br>`eamodio.gitlens` |
+| Ngôn ngữ và định dạng file | `golang.go`<br>`meta.pyrefly`<br>`mikestead.dotenv`<br>`redhat.vscode-xml`<br>`qwtel.sqlite-viewer`<br>`tomoki1207.pdf` |
+| Markdown | `bierner.markdown-mermaid`<br>`bierner.markdown-preview-github-styles` |
+| Giao diện và ghi chú | `aaron-bond.better-comments`<br>`adpyke.codesnap`<br>`dracula-theme.theme-dracula`<br>`johnpapa.vscode-peacock`<br>`pkief.material-icon-theme` |
+| AI và kết nối từ xa | `anthropic.claude-code`<br>`anysphere.remote-ssh` |
+
+---
+
+## 3. Settings
+
+Các nhóm cấu hình chính:
+
+- **Định dạng**: dùng Prettier, tự định dạng khi lưu.
+- **Import**: dùng đường dẫn tương đối, tự cập nhật khi di chuyển file.
+- **Giao diện**: theme Dracula, Material Icon và font Fira Code.
+- **Khác**: GitLens, Jest, terminal và từ điển cSpell.
+
+Xem giá trị cụ thể trong [index.ts](index.ts).
+
+---
+
+## 4. Cách đồng bộ
+
+```bash
+# Đồng bộ settings
+only-one setting-vs --editors antigravity,cursor
+
+# Cài extension còn thiếu
+only-one extensions-vs --editors cursor
+```
+
+- Khi trùng key, giá trị trong repo được ưu tiên. Key chỉ có trên máy bạn được giữ lại.
+- `extensions-vs --prune` gỡ mọi extension không có trong danh sách. Hãy kiểm tra trước khi dùng.
+- Hai lệnh này không có `--dry-run`. Muốn xem đề xuất trước, dùng `/only-one-ide-setup`.
+
+---
+
+## 5. Thêm extension hoặc setting
+
+1. Sửa `extensions` hoặc `settings` trong [index.ts](index.ts).
+2. Tăng `version` trong cùng file.
+3. Với extension mới, thêm ID vào nhóm phù hợp ở mục 2.
```

### 11. `[NEW]` `assets/devenv/shell/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Snippet chỉ có mô tả ngắn trong manifest.
- **Target Symbols / AST Seams**: Toàn bộ file mới.
- **Invariants**: Không chép tên tài khoản hoặc đường dẫn SSH key vào README.
- **Depends On**: `### 1`.

> **Action**: Tạo README tổng quan theo khung chung của linter.

**Ponytail**
- [ ] Decision: Mỗi snippet một dòng, link đến file `.sh`.
- [ ] Reuse: Khung tiêu đề và bảng của `assets/devenv/linter/README.md`.

```diff
--- /dev/null
+++ b/assets/devenv/shell/README.md
@@ -0,0 +1,62 @@
+# Only-One Shell (`assets/devenv/shell`)
+
+Profile cho Git Bash và Zsh, cùng các đoạn cấu hình có thể chọn riêng.
+
+- Nguồn sự thật máy đọc (SSOT): [index.ts](index.ts)
+
+---
+
+## 1. Cấu trúc thư mục
+
+```text
+assets/devenv/shell/
+├── index.ts     # SSOT: profile và snippet
+├── bash/        # .bashrc, .bash_profile
+├── zsh/         # .zshrc
+└── snippets/    # Các đoạn cấu hình chọn thêm
+```
+
+---
+
+## 2. Profile
+
+| Profile ID | Hệ điều hành | File đích |
+| :--- | :--- | :--- |
+| `gitbash` | Windows, macOS | `~/.bashrc`, `~/.bash_profile` |
+| `zsh` | macOS | `~/.zshrc` |
+
+---
+
+## 3. Snippet
+
+| Snippet ID | Chọn sẵn | Vai trò |
+| :--- | :--- | :--- |
+| [`nvm`](snippets/nvm.sh) | Có | Nạp NVM và tự hoàn thành lệnh |
+| [`ssh-alias`](snippets/ssh-alias.sh) | Có | Đổi SSH key và danh tính Git. Alias gắn với tài khoản cụ thể, hãy sửa trước khi dùng |
+| [`git-alias`](snippets/git-alias.sh) | Có | Lệnh Git viết tắt như `gps`, `gcm`, `gbc` và hàm `gsq` |
+| [`system-alias`](snippets/system-alias.sh) | Có | Lệnh tiện ích như `cls`, `mrun`, `mrevert`, `cft` |
+| [`gitnexus`](snippets/gitnexus.sh) | Không | Lệnh viết tắt cho GitNexus |
+| [`antigravity`](snippets/antigravity.sh) | Có | Thêm Antigravity IDE và `agy` vào `PATH` |
+
+---
+
+## 4. Cách đồng bộ
+
+```bash
+# Chọn từng snippet
+only-one git --snippets nvm,git-alias
+
+# Chỉ đồng bộ Bash với toàn bộ snippet
+only-one git bash --all
+```
+
+- CLI ghi nội dung vào khối `ONLY-ONE-GIT` trong file profile. Phần bên ngoài khối được giữ nguyên.
+- Lệnh này không có `--dry-run`. Muốn xem đề xuất trước, dùng `/only-one-ide-setup`.
+
+---
+
+## 5. Thêm snippet mới
+
+1. Tạo `snippets/<snippet-id>.sh`. Không ghi token hoặc mật khẩu vào file.
+2. Khai báo snippet trong `GIT_SNIPPETS` của [index.ts](index.ts).
+3. Thêm một dòng vào bảng ở mục 3.
```

### 12. `[NEW]` `assets/templates/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Có 3 mẫu ignore, danh sách config đang trống.
- **Target Symbols / AST Seams**: Toàn bộ file mới.
- **Invariants**: Ghi rõ hiện chưa có mẫu config nào.
- **Depends On**: `### 1`.

> **Action**: Tạo README tổng quan theo khung chung của linter.

**Ponytail**
- [ ] Decision: Một README chung cho `configs/` và `ignore/` vì nội dung ít.
- [ ] Reuse: Khung tiêu đề và bảng của `assets/devenv/linter/README.md`.

```diff
--- /dev/null
+++ b/assets/templates/README.md
@@ -0,0 +1,47 @@
+# Only-One Templates (`assets/templates`)
+
+File mẫu mà CLI chép hoặc gộp vào dự án của người dùng.
+
+- Nguồn sự thật máy đọc (SSOT): [ignore/index.ts](ignore/index.ts) · [configs/index.ts](configs/index.ts)
+
+---
+
+## 1. Cấu trúc thư mục
+
+```text
+assets/templates/
+├── configs/
+│   └── index.ts        # SSOT: mẫu cấu hình dự án, hiện chưa có mẫu nào
+└── ignore/
+    ├── index.ts        # SSOT: loại mẫu và file đích
+    ├── docker.ignore
+    ├── git.ignore
+    └── npm.ignore
+```
+
+---
+
+## 2. Mẫu ignore
+
+| ID | File đích | Mẫu |
+| :--- | :--- | :--- |
+| `docker` | `.dockerignore` | [docker.ignore](ignore/docker.ignore) |
+| `git` | `.gitignore` | [git.ignore](ignore/git.ignore) |
+| `npm` | `.npmignore` | [npm.ignore](ignore/npm.ignore) |
+
+---
+
+## 3. Cách dùng
+
+- Khi cài ở chế độ tương tác, CLI hỏi bạn muốn cập nhật file ignore nào.
+- CLI chỉ thêm dòng còn thiếu và giữ nguyên nội dung có sẵn.
+- Thêm `--no-ignore` nếu không muốn CLI cập nhật `.gitignore`.
+
+---
+
+## 4. Thêm mẫu mới
+
+1. Với mẫu ignore, tạo `ignore/<id>.ignore` và khai báo trong [ignore/index.ts](ignore/index.ts).
+2. Thêm tên file mẫu ignore vào `src/core/ignore/index.ts`.
+3. Với mẫu config, khai báo trong [configs/index.ts](configs/index.ts).
+4. Thêm một dòng vào bảng trong README này.
```

### 13. `[MODIFY]` `assets/devenv/linter/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Sơ đồ ghi thư mục `templates/` không tồn tại và sai số rule của `clean-code`, `nextjs`.
- **Target Symbols / AST Seams**: Mục `1. Cấu trúc thư mục`.
- **Invariants**: Chỉ sửa sơ đồ. Giữ nguyên các mục khác.
- **Depends On**: `### 1`.

> **Action**: Xóa 2 dòng về `templates/` và sửa 2 số lượng rule.

**Ponytail**
- [ ] Decision: Sửa đúng 4 dòng sai, không viết lại README.

```diff
--- a/assets/devenv/linter/README.md
+++ b/assets/devenv/linter/README.md
@@ -23,8 +23,6 @@
 │   ├── reactjs.js
 │   ├── nextjs.js
 │   └── nestjs.js
-├── templates/                     # Mẫu cấu hình import-only cho project đích
-│   └── eslint.config.mjs
 ├── presets/                       # 8 preset config rules có sẵn từ ESLint & plugins
 │   ├── README.md
 │   ├── index.js
@@ -40,9 +38,9 @@
     ├── README.md
     ├── architecture/              # 3 rules (architectural-boundaries, nestjs-structure, nextjs-structure)
     ├── typescript/                # 4 rules
-    ├── clean-code/                # 4 rules
+    ├── clean-code/                # 5 rules
     ├── reactjs/                   # 6 rules (reactjs/no-manual-memo là opt-in)
-    ├── nextjs/                    # 5 rules
+    ├── nextjs/                    # 6 rules
     ├── nestjs/                    # 9 rules
     ├── tests/                     # 3 rules
     ├── design-system/             # 3 rules
```

### 14. `[MODIFY]` `assets/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Trang gốc còn mô tả cấu trúc phẳng cũ (`vs/`, `configs/`).
- **Target Symbols / AST Seams**: Toàn bộ file.
- **Invariants**: Link đến đủ 11 README mới và README linter.
- **Depends On**: `### 2`, `### 3`, `### 4`, `### 5`, `### 6`, `### 7`, `### 8`, `### 9`, `### 10`, `### 11`, `### 12`, `### 13`.

> **Action**: Viết lại thành trang mục lục của `assets`.

**Ponytail**
- [ ] Decision: Thay toàn bộ nội dung vì hầu hết đường dẫn cũ không còn tồn tại.

```diff
--- a/assets/README.md
+++ b/assets/README.md
@@ -1,36 +1,68 @@
-# assets
-
-Thư mục lưu trữ external libraries, skills, templates, packages cho init command và các command đồng bộ editor.
-
-## Cấu trúc
-
-```
-assets/
-├── skills/       # Pre-copied agent skills (từng skill 1 subdir, chứa SKILL.md)
-├── templates/    # Init templates
-├── packages/     # Package manifests (.ts) — npm package name + global scope
-├── rules/        # Persistent agent rule manifests (.ts) and markdown instructions (.md)
-├── configs/      # Configuration templates
-├── vs/           # VS Code/Cursor/Antigravity settings + extension manifest
-└── README.md     # File này
-```
-
-## Sử dụng
-
-Init command và CLI subcommands (`skill`, `rule`, `mcp`, `combo`) đọc các manifest trong thư mục này:
-1. **skills/**: Mỗi subdir là 1 skill. Copy vào tool's skillsDir khi user chọn.
-2. **packages/**: Manifest package npm.
-3. **rules/**: Persistent agent rules (vd: `context-and-tools`). Copy vào path native của target (`.agents/rules`, `.claude/rules`, `.cursor/rules`). Tự động trigger dependency packages/MCPs trước khi ghi rule file.
-3. **templates/**: Sử dụng cho scaffolding (WIP).
-4. **configs/**: Các template cấu hình cho project.
-5. **mcps/**: Các file manifest cấu hình MCP servers (ví dụ: `github.json`, `clockify.json`). Được dùng bởi `init mcp` hoặc bước đồng bộ MCP của `init` để merge cấu hình global vào Cursor/Antigravity.
-6. **vs/**: `setting-vs` merge `settings.json`; `extensions-vs` cài extension ID còn thiếu qua CLI editor.
-
-## VS sync
-
-- `vs/settings.json`: source settings dùng cho `setting-vs`.
-- `vs/extensions.json`: danh sách extension ID dùng cho `extensions-vs`.
-- Khi merge settings, source trong `assets/vs` thắng nếu trùng key; key chỉ có ở máy đích được giữ lại.
-- Extensions hiện có được giữ; command chỉ cài extension ID còn thiếu.
-- Commands hỗ trợ VS Code, Cursor, Antigravity trên macOS và Windows.
-- Commands dùng journal trong `.only-one/vs-sync-journal.json` để rollback khi lỗi hoặc phục hồi lần chạy bị gián đoạn.
+# Only-One Assets (`assets`)
+
+Nội dung mà `only-one-cli` cài vào công cụ AI, editor, shell và dự án của người dùng.
+Thư mục này được phát hành cùng package, nên không đặt công cụ nội bộ hoặc thông tin bí mật ở đây.
+
+---
+
+## 1. Cấu trúc thư mục
+
+```text
+assets/
+├── agents/       # Tài nguyên cho AI agent
+├── devenv/       # Môi trường phát triển: editor, shell, linter
+├── templates/    # File mẫu cho dự án
+└── types.ts      # Kiểu dữ liệu chung của các manifest
+```
+
+---
+
+## 2. Danh mục
+
+### 2.1 `agents/`
+
+| Thư mục | Nội dung |
+| :--- | :--- |
+| [combos](agents/combos/README.md) | Bộ cài gom nhiều thành phần. Nên xem đầu tiên |
+| [skills](agents/skills/README.md) | Hướng dẫn cho agent theo từng loại việc |
+| [rules](agents/rules/README.md) | Quy tắc agent phải tuân theo |
+| [hooks](agents/hooks/README.md) | Kiểm tra tự động trước và sau thao tác của agent |
+| [subagents](agents/subagents/README.md) | Agent phụ chạy trong ngữ cảnh riêng |
+| [mcps](agents/mcps/README.md) | Cấu hình mẫu của MCP server |
+| [packages](agents/packages/README.md) | Công cụ và skill bên thứ ba |
+| [herdr](agents/herdr/README.md) | Layout cho Herdr Desktop |
+
+### 2.2 `devenv/`
+
+| Thư mục | Nội dung |
+| :--- | :--- |
+| [editor](devenv/editor/README.md) | Settings và extension cho VS Code, Cursor, Antigravity |
+| [shell](devenv/shell/README.md) | Profile và snippet cho Git Bash, Zsh |
+| [linter](devenv/linter/README.md) | Preset và custom rule cho ESLint v9 |
+
+### 2.3 `templates/`
+
+| Thư mục | Nội dung |
+| :--- | :--- |
+| [templates](templates/README.md) | File ignore và cấu hình mẫu |
+
+---
+
+## 3. Bắt đầu nhanh
+
+```bash
+# Xem trước, không ghi file
+only-one setup --combo only-one-setup --tool claude --global --dry-run --json
+
+# Cài thật
+only-one setup --combo only-one-setup --tool claude --global --yes
+```
+
+---
+
+## 4. Quy ước khi thay đổi
+
+1. Khai báo mọi tài nguyên trong manifest của thư mục (`index.ts` hoặc file JSON).
+2. Tăng `version` trong manifest khi đổi nội dung tài nguyên.
+3. Thêm một dòng vào README khi thêm tài nguyên mới. Không ghi số version vào README.
+4. Chạy `npx vitest run test/core/assets` để kiểm tra manifest, README và link nội bộ.
```
