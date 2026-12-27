---
status: done
slug: docs-standard-skill
created_at: 2026-12-27T09:30:00.000Z
started_at: ~
completed_at: 2026-12-27
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Plan: Skill tạo tài liệu theo chuẩn (`only-one-docs`)

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
only-one-cli/
├── [MODIFY] README.md
├── assets/agents/
│   ├── combos/
│   │   └── [MODIFY] index.ts
│   └── skills/
│       ├── [MODIFY] index.ts
│       ├── [MODIFY] README.md
│       └── only-one-docs/
│           ├── [NEW] SKILL.md
│           ├── references/
│           │   ├── [NEW] system-design.md
│           │   ├── [NEW] projects.md
│           │   └── [NEW] fix-existing.md
│           ├── scripts/
│           │   └── [NEW] docs-kit.ts
│           └── assets/
│               ├── [NEW] page.html
│               ├── [NEW] tracker-data.js
│               ├── shared/
│               │   ├── [NEW] doc-kit.css
│               │   ├── [NEW] doc-sidebar.js
│               │   └── [NEW] doc-tracker.js
│               └── templates/
│                   ├── [NEW] data-pipeline.html
│                   ├── [NEW] api-map.html
│                   ├── [NEW] data-guide.html
│                   ├── [NEW] business-guide.html
│                   ├── [NEW] step-guide.html
│                   ├── [NEW] audit.html
│                   ├── [NEW] checklist.html
│                   └── [NEW] test-cases.html
└── test/
    ├── combo/
    │   └── [MODIFY] smartOverwriteSync.test.ts
    ├── packages/
    │   └── [MODIFY] doubtDrivenDevelopmentPackage.test.ts
    └── skills/
        └── [NEW] docs-kit.test.ts
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Script của skill | `assets/agents/skills/only-one-note/scripts/note-store.ts:5` | Chỉ import module của Node.js, in JSON, lỗi thì thoát mã 1 |
| Test script | `test/skills/note-store.test.ts:1` | Dùng thư mục tạm, dọn trong `afterEach` |
| Nội dung skill | `assets/agents/skills/only-one-evolve/scripts/lint-skill.ts:19` | Có `Overview`, `Guardrails`, câu lệnh tối đa 25 từ |
| Đăng ký skill | `test/core/skill-registry.test.ts:44` | Thư mục local phải khớp `SKILLS` |

### Quyết định kỹ thuật
| Chủ đề | Quyết định | Lý do |
| :--- | :--- | :--- |
| Danh sách tài liệu cùng nhóm | Lấy từ folder thật, ghi sẵn vào từng sidebar | Không có danh sách thứ hai để bị cũ |
| Tên file dùng chung | `doc-kit.css`, `doc-sidebar.js`, `doc-tracker.js` | Không đè `doc.css` đang có ở dự án khác |
| Trang ngoài bộ mẫu | Script chỉ báo lỗi. Agent chuyển đổi sau khi người dùng duyệt | Script không biết người đọc và nguồn của tài liệu |
| Kiểm chứng chuyển đổi | So bản sao với trang mới theo từng đoạn chữ, `id`, link, ảnh, bảng, sơ đồ | Phát hiện nội dung bị mất mà mắt dễ bỏ sót |
| Trang `projects` khi tắt script | Vẫn đọc quy ước, mục lục tĩnh và chỉ dẫn tới file trạng thái | Bảng dựng từ một file trạng thái chung |

## Section 2. Story Board (User Journey & Feature Scenarios)

```mermaid
flowchart LR
    skill["SKILL.md"] --> kit["docs-kit.ts"]
    kit --> page["Khung trang và 8 mẫu"]
    kit --> shared["CSS, sidebar, tracker"]
    page --> docs["Folder docs của dự án"]
    shared --> docs
    state["tracker-data.js"] --> docs
```

### Story 1: Tạo tài liệu từ mẫu [NEW]
- **User Story**: Là người dùng, tôi muốn chọn mẫu để có ngay một tài liệu đúng chuẩn.
- **Before**: Người dùng chép và sửa tay tài liệu của dự án cũ.
- **After**: Một lệnh tạo trang đánh số, đủ sidebar và đúng chuẩn của nhóm.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given folder tài liệu trống, When tạo từ một mẫu, Then trang đạt kiểm tra cấu trúc.
    - *Serving Files*:
      - `[TEST]` `test/skills/docs-kit.test.ts`
      - `[NEW]` `scripts/docs-kit.ts`, `page.html`, 8 mẫu
  - *Scenario 2 (Failure)*: Given tài liệu đã có hoặc file chung bị sửa, When tạo, Then lệnh dừng và không ghi gì.
    - *Serving Files*:
      - `[NEW]` `scripts/docs-kit.ts`

```mermaid
flowchart LR
    A["Chọn mẫu"] --> B{"Hợp lệ và chưa có?"}
    B -->|"Không"| C["Dừng, không ghi"]
    B -->|"Có"| D["Tạo trang"]
    D --> E["Cập nhật sidebar cả nhóm"]
```

### Story 2: Kiểm tra tài liệu [NEW]
- **User Story**: Là người viết, tôi muốn biết chính xác tài liệu lệch chuẩn ở đâu.
- **Before**: Người viết phải so bằng mắt.
- **After**: Lệnh kiểm tra nêu file, tiêu chí thiếu và cách nhận ra lỗi.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given mọi chữ mẫu đã thay, When kiểm tra, Then kết quả là `ok: true`.
    - *Serving Files*:
      - `[TEST]` `test/skills/docs-kit.test.ts`
  - *Scenario 2 (Edge Case)*: Given tiêu đề mục đã đổi, When chạy `--fix`, Then chỉ sidebar được sửa.
    - *Serving Files*:
      - `[NEW]` `scripts/docs-kit.ts`

```mermaid
flowchart LR
    A["Đọc trang"] --> B["Kiểm tra cấu trúc"]
    B --> C["Kiểm tra link và file"]
    C --> D["Tìm chữ mẫu"]
    D --> E["Báo cáo JSON"]
```

### Story 3: Theo dõi việc và test case [NEW]
- **User Story**: Là tester, tôi muốn checklist và test case luôn ra cùng một con số.
- **Before**: Hai trang có cách tính và menu riêng.
- **After**: Hai trang đọc một file trạng thái và dùng một cách tính.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given tester chọn "Đạt", When mở checklist, Then số case đạt tăng theo.
    - *Serving Files*:
      - `[NEW]` `doc-tracker.js`, `tracker-data.js`
  - *Scenario 2 (Edge Case)*: Given bước kiểm thử đã tick mà case chưa xác nhận, Then trang hiện "Tick sớm".
    - *Serving Files*:
      - `[TEST]` `test/skills/docs-kit.test.ts`

```mermaid
flowchart LR
    A["tracker-data.js"] --> B["Checklist"]
    A --> C["Test case"]
    C --> D["Thay đổi trong trình duyệt"]
    B --> D
    D -->|"Sao chép thay đổi"| E["Agent cập nhật file"]
    E --> A
```

### Story 4: Sửa tài liệu chưa đạt chuẩn [NEW]
- **User Story**: Là người dùng, tôi muốn đưa tài liệu cũ về chuẩn mà không mất nội dung.
- **Before**: Lệnh kiểm tra chỉ nêu lỗi của tài liệu cũ.
- **After**: Agent đề xuất, chờ duyệt, chuyển đổi, rồi chứng minh nội dung còn đủ.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given người dùng đã duyệt, When agent chuyển trang, Then trang đạt chuẩn và `compare` không báo mất.
    - *Serving Files*:
      - `[TEST]` `test/skills/docs-kit.test.ts`
      - `[NEW]` `references/fix-existing.md`, `scripts/docs-kit.ts`
  - *Scenario 2 (Failure)*: Given trang mới thiếu một đoạn, When chạy `compare`, Then lệnh nêu đúng đoạn bị mất.
    - *Serving Files*:
      - `[NEW]` `scripts/docs-kit.ts`

```mermaid
flowchart LR
    A["Kiểm tra"] --> B["Đề xuất"]
    B --> C{"Người dùng duyệt?"}
    C -->|"Không"| D["Giữ nguyên"]
    C -->|"Có"| E["Lưu bản sao"]
    E --> F["Chuyển đổi"]
    F --> G["So trước và sau"]
    G -->|"Mất nội dung"| F
    G -->|"Đủ"| H["Báo kết quả"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
Mã `AC-1` tới `AC-7` theo thứ tự tiêu chí nghiệm thu trong `concept.md`.

| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1` | Story 1 | `ships exactly 8 templates...` | Danh mục và folder mẫu | Khớp nhau, chia 6 và 2 | Unit | `[x]` |
| `TC-02` | `AC-3` | Story 1 | `a new %s page passes the structure check...` | Từng mẫu trong 8 mẫu | Không lỗi cấu trúc, còn báo chữ mẫu | Integration | `[x]` |
| `TC-03` | `AC-2` | Story 1 | `numbers pages in order...` | Hai trang cùng nhóm, tiêu đề có `&` | Số `01`, `02`; link hai chiều | Integration | `[x]` |
| `TC-04` | `AC-1` | Story 1 (Failure) | `refuses invalid input...` | Trùng tên, mẫu lạ, slug sai | Báo lỗi, file cũ giữ nguyên | Unit | `[x]` |
| `TC-05` | `AC-1` | Story 1 (Failure) | `stops before writing when a shared file was changed...` | CSS chung bị sửa | Không ghi gì cho tới khi đồng ý | Integration | `[x]` |
| `TC-06` | `AC-2` | Story 3 | `keeps the shared project status...` | Thêm trang thứ hai | File trạng thái giữ nguyên | Integration | `[x]` |
| `TC-07` | `AC-4` | Story 2 (Failure) | `reports a broken system-design page as %s` | 14 kiểu làm hỏng | Báo đúng mã lỗi | Unit | `[x]` |
| `TC-08` | `AC-4` | Story 2 (Failure) | `reports a broken projects page as %s` | 3 kiểu làm hỏng | Báo đúng mã lỗi | Unit | `[x]` |
| `TC-09` | `AC-2` | Story 2 (Edge) | `repairs an outdated sidebar...` | Đổi tên một mục | Sidebar mới, nội dung giữ nguyên | Integration | `[x]` |
| `TC-10` | `AC-4` | Story 2 (Edge) | `reports a page that was not made from the kit...` | Trang ngoài bộ mẫu | Có báo lỗi, không ghi vào trang | Integration | `[x]` |
| `TC-11` | `AC-4` | Story 2 | `passes completely once all sample text is replaced` | Thay hết chữ mẫu | `ok: true`, không còn lỗi | Integration | `[x]` |
| `TC-12` | `AC-4` | Story 2 (Failure) | `rejects a folder without numbered documents` | Folder trống | Báo lỗi rõ | Unit | `[x]` |
| `TC-13` | `AC-5, AC-6` | Bộ mẫu | `ships no customer name...` | Toàn bộ 13 file | Không tên khách hàng, không tải mạng | Unit | `[x]` |
| `TC-14` | `AC-2` | Story 3 | `counts only required cases...` | Case bắt buộc và không bắt buộc | Đếm `1/2` | Unit | `[x]` |
| `TC-15` | `AC-2` | Story 3 (Edge) | `maps steps %j and cases %j...` | 4 tổ hợp | Đúng nhãn việc và nhãn test | Unit | `[x]` |
| `TC-16` | `AC-2` | Story 3 (Edge) | `applies a browser change and drops it...` | File trạng thái đã đổi | Bỏ thay đổi cũ | Unit | `[x]` |
| `TC-17` | `AC-1` | Đăng ký | `should declare core rules... 0.0.34` | Combo `only-one-setup` | Version là `0.0.34` | Unit | `[x]` |
| `TC-18` | `AC-7` | Story 4 | `completes a converted page...` | Trang cũ đã có khung và `<nav>` rỗng | Có sidebar, đạt cấu trúc, hiện ở trang cùng nhóm | Integration | `[x]` |
| `TC-19` | `AC-7` | Story 4 | `accepts a new frame...` | Đổi khung, giữ nội dung | `ok: true` | Unit | `[x]` |
| `TC-20` | `AC-7` | Story 4 (Failure) | `reports lost %s...` | 9 kiểu làm mất nội dung | Nêu đúng loại và giá trị bị mất | Unit | `[x]` |
| `TC-21` | `AC-7` | Story 4 (Edge) | `finds tracking content that moved...` | Việc chuyển sang file trạng thái | Chỉ báo phần thật sự thiếu | Integration | `[x]` |

### 3.2. Runtime Sanity & Trial Execution Steps
Tạo mọi tài liệu thử trong một thư mục tạm ngoài repo. Thay `<tmp>` bằng thư mục đó.

#### Trial 1: [CLI] Tạo hai trang và kiểm tra
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-docs/scripts/docs-kit.ts new --template data-pipeline --slug pipeline --title "Luồng dữ liệu" --project "Dự án A" --docs <tmp>/docs`
- Lặp lại với `api-map`, `checklist`, `test-cases`, rồi chạy `check --docs <tmp>/docs`.
- **Kết quả kỳ vọng**: `new` thoát mã `0`. `check` có `"structureOk": true`, `"ok": false`, thoát mã `1` vì còn chữ mẫu.

#### Trial 2: [WEB] Sidebar của hai chuẩn
- **Given** trang `data-pipeline` và trang `checklist` mở qua một server tĩnh tạm thời.
- **When** tìm "nguồn", tìm "zzz", bấm một mục, rồi thu khung nhìn còn 800px.
- **Then** sidebar lọc đúng, hiện "Không có mục phù hợp", tô đúng mục và chuyển lên đầu trang.
- Không có lỗi console. Mở thêm một trang bằng `file://` nếu công cụ cho phép; nếu không, ghi là chưa kiểm tra.

#### Trial 3: [WEB] Trạng thái chung
- **Given** trang `test-cases` và `checklist` của cùng một folder.
- **When** chọn "Đạt" cho case `T-01-01`, rồi mở checklist.
- **Then** checklist hiện `1/1 đạt` cho `T-01` và có nút "Sao chép thay đổi".
- **When** chọn "Ẩn việc xong", rồi bấm một việc đang bị ẩn trong sidebar.
- **Then** bộ lọc được bỏ và trang cuộn tới việc đó.

#### Trial 4: [WEB] Rà giao diện cả 8 mẫu
- **Given** mỗi mẫu có một trang vừa tạo.
- **When** chụp từng trang ở 1440px và 800px.
- **Then** bảng không tràn khung, sơ đồ không cắt chữ, sidebar giống nhau.

#### Trial 5: [CLI] Sửa thử một bản sao tài liệu thật
- **Given** bản sao của một tài liệu cũ trong `<tmp>`. Không sửa trong repo gốc và không ghi nội dung của nó vào `evidence.md`.
- **When** làm theo `references/fix-existing.md`, rồi chạy `check --fix` và `compare`.
- **Then** trang đạt cấu trúc. Mỗi mục trong `lost` đã được khôi phục hoặc có lý do.

### Automated Test Execution Commands
- `npx prettier --write assets/agents/skills/only-one-docs/scripts/docs-kit.ts assets/agents/skills/only-one-docs/assets/shared/doc-sidebar.js assets/agents/skills/only-one-docs/assets/shared/doc-tracker.js assets/agents/skills/only-one-docs/assets/tracker-data.js test/skills/docs-kit.test.ts`
- `npx vitest run test/skills/docs-kit.test.ts test/skills/lint-skill-contracts.test.ts test/core/skill-registry.test.ts test/core/assets test/core/combo.test.ts test/combo test/packages`
- `npx tsc -p tsconfig.json --noEmit`
- `npx eslint assets/agents/skills/only-one-docs/scripts/docs-kit.ts test/skills/docs-kit.test.ts assets/agents/skills/index.ts assets/agents/combos/index.ts`
- `npx prettier --check assets/agents/skills/only-one-docs/scripts/docs-kit.ts test/skills/docs-kit.test.ts`
- `npx vitest run`

## Section 4. File Changes

### 1. `[NEW]` `test/skills/docs-kit.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Bài test khoá hành vi của lệnh tạo, lệnh kiểm tra và cách tính trạng thái.
- **Target Symbols / AST Seams**: `describe('only-one-docs kit')`, `describe('only-one-docs tracker status')`
- **Invariants**: Test chỉ ghi trong thư mục tạm và tự dọn sau mỗi case.
- **Depends On**: None.

> **Action**: Thêm test trước khi viết script.

**Test Matrix**
- [ ] Happy Path: Tạo đủ 8 mẫu, đánh số, dựng sidebar, giữ trạng thái chung (TC-01, 02, 03, 06, 11, 18, 19).
- [ ] Boundary / Edge Cases: Sidebar cũ, trang ngoài bộ mẫu, ký tự đặc biệt, thay đổi đã lỗi thời (TC-03, 09, 10, 16, 21).
- [ ] Failure / Error Handling: Đầu vào sai, tài liệu đã có, file chung bị sửa, từng lỗi cấu trúc (TC-04, 05, 07, 08, 12, 20).

```diff
diff --git b/test/skills/docs-kit.test.ts b/test/skills/docs-kit.test.ts
new file mode 100644
index 0000000..9c197b9
--- /dev/null
+++ b/test/skills/docs-kit.test.ts
@@ -0,0 +1,294 @@
+import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { join, resolve } from 'node:path';
+import { runInNewContext } from 'node:vm';
+
+import { checkDocs, compareDocs, createDoc, TEMPLATES } from '@assets/skills/only-one-docs/scripts/docs-kit.js';
+import { afterEach, beforeEach, describe, expect, it } from 'vitest';
+
+const kitDir = resolve(process.cwd(), 'assets/agents/skills/only-one-docs/assets');
+const now = new Date('2026-12-27T09:00:00.000Z');
+
+describe('only-one-docs kit', () => {
+    let docsDir: string;
+
+    const create = (template: string, slug: string, title = 'Tài liệu mẫu'): string =>
+        createDoc({ now, slug, title, docsDir, template, project: 'Dự án A' }).path;
+    const edit = (file: string, from: string | RegExp, to: string): void => {
+        const before = readFileSync(file, 'utf8');
+        const after = before.replace(from, () => to);
+        expect(after).not.toBe(before);
+        writeFileSync(file, after, 'utf8');
+    };
+    const structureCodes = (): string[] =>
+        checkDocs(docsDir)
+            .issues.filter(({ kind }) => kind === 'structure')
+            .map(({ code }) => code);
+
+    beforeEach(() => {
+        docsDir = join(mkdtempSync(join(tmpdir(), 'only-one-docs-')), 'docs');
+    });
+
+    afterEach(() => {
+        rmSync(resolve(docsDir, '..'), { force: true, recursive: true });
+    });
+
+    it('TC-01: ships exactly 8 templates, 6 for system-design and 2 for projects', () => {
+        const files = readdirSync(join(kitDir, 'templates')).map((file) => file.replace('.html', ''));
+
+        expect(files.sort()).toEqual(Object.keys(TEMPLATES).sort());
+        expect(Object.values(TEMPLATES).filter((standard) => standard === 'system-design')).toHaveLength(6);
+        expect(Object.values(TEMPLATES).filter((standard) => standard === 'projects')).toHaveLength(2);
+    });
+
+    it.each(Object.entries(TEMPLATES))('TC-02: a new %s page passes the structure check and still reports sample text', (template, standard) => {
+        const file = create(template, 'sample');
+        const result = checkDocs(docsDir);
+
+        expect(file).toBe(join(docsDir, standard, '01-sample', 'index.html'));
+        expect(result.issues.filter(({ kind }) => kind === 'structure')).toEqual([]);
+        expect(result.structureOk).toBe(true);
+        expect(result.ok).toBe(false);
+        expect(result.issues.map(({ code }) => code)).toContain('placeholder');
+        expect(readFileSync(file, 'utf8')).not.toMatch(/\{\{\w+\}\}/);
+    });
+
+    it('TC-03: numbers pages in order and links every page of the group from each sidebar', () => {
+        const first = create('data-pipeline', 'pipeline', 'Luồng đơn hàng');
+        const second = create('api-map', 'api', 'API & màn hình');
+
+        expect(second).toContain('02-api');
+        expect(readFileSync(first, 'utf8')).toContain('href="../02-api/index.html"');
+        expect(readFileSync(second, 'utf8')).toContain('href="../01-pipeline/index.html"');
+        expect(readFileSync(second, 'utf8')).toContain('<h1>02 · API &amp; màn hình</h1>');
+        expect(structureCodes()).toEqual([]);
+    });
+
+    it('TC-04: refuses invalid input and never overwrites an existing document', () => {
+        const file = create('audit', 'parity');
+        writeFileSync(file, 'edited by hand', 'utf8');
+
+        expect(() => create('audit', 'parity')).toThrow("Document 'system-design/01-parity' already exists");
+        expect(readFileSync(file, 'utf8')).toBe('edited by hand');
+        expect(() => create('unknown', 'x')).toThrow("Unknown template 'unknown'");
+        expect(() => create('toString', 'x')).toThrow("Unknown template 'toString'");
+        expect(() => create('audit', '../escape')).toThrow('kebab-case');
+        expect(() => create('audit', 'blank', '  ')).toThrow('title');
+    });
+
+    it('TC-05: stops before writing when a shared file was changed, until the user accepts the update', () => {
+        create('audit', 'first');
+        const css = join(docsDir, 'assets/doc-kit.css');
+        writeFileSync(css, 'body{color:red}', 'utf8');
+
+        expect(() => create('audit', 'second')).toThrow('doc-kit.css');
+        expect(existsSync(join(docsDir, 'system-design/02-second'))).toBe(false);
+        expect(readFileSync(css, 'utf8')).toBe('body{color:red}');
+        expect(structureCodes()).toEqual(['shared-drift']);
+
+        createDoc({ now, docsDir, slug: 'second', title: 'Hai', template: 'audit', project: 'Dự án A', updateShared: true });
+        expect(readFileSync(css, 'utf8')).toBe(readFileSync(join(kitDir, 'shared/doc-kit.css'), 'utf8'));
+    });
+
+    it('TC-06: keeps the shared project status when a second tracking page is added', () => {
+        create('checklist', 'check-list');
+        const data = join(docsDir, 'projects/tracker-data.js');
+        edit(data, "id: 'T-02'", "id: 'T-99'");
+        create('test-cases', 'test-cases');
+
+        expect(readFileSync(data, 'utf8')).toContain("id: 'T-99'");
+        expect(structureCodes()).toEqual([]);
+    });
+
+    it.each([
+        ['role', /<div class="role">/, '<div>'],
+        ['reading', '</span>Cách đọc</h2>', '</span>Mở đầu</h2>'],
+        ['number', '<span class="hn">2</span>', '<span class="hn">7</span>'],
+        ['source', /<p class="source">[\s\S]*?<\/p>/, ''],
+        ['title', '<h1>01 · ', '<h1>'],
+        ['heading-id', '<h2 id="layers"', '<h2'],
+        ['duplicate-id', '<h3 id="layers-map"', '<h3 id="layers"'],
+        ['table', '<div class="wrap"><table>', '<div><table>'],
+        ['diagram', / aria-label="Dữ liệu đi từ[^"]*"/, ''],
+        ['link', '</main>', '<a href="../09-missing/index.html">x</a></main>'],
+        ['link', '</main>', '<a href="#missing">x</a></main>'],
+        ['link', '</main>', '<a href="100%.html">x</a></main>'],
+        ['file', '</main>', '<img src="images/missing.png" alt="x"></main>'],
+        ['offline', '</main>', '<script src="https://cdn.example.com/x.js"></script></main>'],
+    ])('TC-07: reports a broken system-design page as %s', (code, from, to) => {
+        edit(create('data-pipeline', 'pipeline'), from, to);
+
+        expect(structureCodes()).toContain(code);
+    });
+
+    it.each([
+        ['filters', 'class="filters"', 'class="other"'],
+        ['progress', 'id="progress"', 'id="other"'],
+        ['tracker', '<script src="../tracker-data.js"></script>', ''],
+    ])('TC-08: reports a broken projects page as %s', (code, from, to) => {
+        edit(create('checklist', 'check-list'), from, to);
+
+        expect(structureCodes()).toContain(code);
+    });
+
+    it('TC-09: repairs an outdated sidebar with --fix and leaves the content unchanged', () => {
+        const file = create('api-map', 'api');
+        edit(file, '</span>Việc còn chờ</h2>', '</span>Việc chờ trả lời</h2>');
+        const mainOf = (): string => readFileSync(file, 'utf8').split('</nav>')[1];
+        const before = mainOf();
+
+        expect(structureCodes()).toEqual(['sidebar']);
+        expect(checkDocs(docsDir, { fix: true }).structureOk).toBe(true);
+        expect(readFileSync(file, 'utf8').split('</nav>')[0]).toContain('Việc chờ trả lời');
+        expect(mainOf()).toBe(before);
+    });
+
+    it('TC-10: reports a page that was not made from the kit but never rewrites it', () => {
+        const dir = join(docsDir, 'design-system/01-old');
+        const html = '<title>Cũ</title><nav>menu cũ</nav><main><h1>Cũ</h1><h2>Mở đầu</h2></main>';
+        mkdirSync(dir, { recursive: true });
+        writeFileSync(join(dir, 'index.html'), html, 'utf8');
+
+        const codes = checkDocs(docsDir, { fix: true }).issues.map(({ code }) => code);
+        expect(codes).toEqual(expect.arrayContaining(['title', 'shared', 'sidebar', 'source', 'role', 'reading']));
+        expect(readFileSync(join(dir, 'index.html'), 'utf8')).toBe(html);
+    });
+
+    it('TC-11: passes completely once all sample text is replaced', () => {
+        const file = create('checklist', 'check-list');
+        for (const target of [file, join(docsDir, 'projects/tracker-data.js')]) {
+            writeFileSync(target, readFileSync(target, 'utf8').replace(/\[\[(?:Điền|Ví dụ):[^\]]*\]\]/g, 'Nội dung thật'), 'utf8');
+        }
+
+        expect(checkDocs(docsDir)).toEqual({ ok: true, structureOk: true, checked: 1, issues: [] });
+    });
+
+    it('TC-18: completes a converted page once it carries the kit metadata', () => {
+        const kitPage = create('audit', 'new');
+        const dir = join(docsDir, 'system-design/02-old');
+        const oldPage = readFileSync(kitPage, 'utf8')
+            .replace(/<nav\b[\s\S]*?<\/nav>/, () => '<nav></nav>')
+            .replaceAll('01 · Tài liệu mẫu', '02 · Tài liệu cũ');
+        mkdirSync(dir, { recursive: true });
+        writeFileSync(join(dir, 'index.html'), oldPage, 'utf8');
+
+        expect(structureCodes()).toEqual(['sidebar', 'sidebar']);
+        expect(checkDocs(docsDir, { fix: true }).structureOk).toBe(true);
+        expect(readFileSync(kitPage, 'utf8')).toContain('href="../02-old/index.html"');
+    });
+
+    describe('compare', () => {
+        const original = [
+            '<title>Cũ</title><nav><a href="#a">Menu cũ</a></nav><main><h1>Cũ</h1>',
+            '<h2 id="a">Phần A</h2><p>Số dư <b>10</b> &amp; 20</p><table><tr><td>Lặp</td><td>Lặp</td></tr></table>',
+            '<a href="../x/index.html#k">Xem thêm</a><img src="images/a.png" alt="Ảnh"><svg><text>Nguồn</text></svg>',
+            '<template>SELECT 1</template></main><script>run()</script>',
+        ].join('\n');
+        const compare = (after: string) => {
+            const root = resolve(docsDir, '..');
+            writeFileSync(join(root, 'before.html'), original, 'utf8');
+            writeFileSync(join(root, 'after.html'), after, 'utf8');
+
+            return compareDocs(join(root, 'before.html'), join(root, 'after.html'));
+        };
+
+        it('TC-19: accepts a new frame, a new sidebar, and moved content', () => {
+            const after = original
+                .replace('<a href="#a">Menu cũ</a>', '')
+                .replace('<h1>Cũ</h1>', '<h1>01 · Cũ</h1><div class="role">Mới</div>')
+                .replace('<table>', '<div class="wrap"><table>')
+                .replace('</table>', '</table></div>');
+
+            expect(compare(after)).toEqual({ ok: true, lost: [] });
+        });
+
+        it.each([
+            ['text', '<b>10</b>', '<b>11</b>', '10'],
+            ['text', '<td>Lặp</td><td>Lặp</td>', '<td>Lặp</td>', 'Lặp'],
+            ['text', 'SELECT 1', '', 'SELECT 1'],
+            ['id', 'id="a"', 'id="b"', 'a'],
+            ['link', '../x/index.html#k', '../x/index.html', '../x/index.html#k'],
+            ['image', '<img src="images/a.png" alt="Ảnh">', '', 'images/a.png'],
+            ['table', /<\/?table>/g, '', '1 -> 0'],
+            ['diagram', /<\/?svg>/g, '', '1 -> 0'],
+            ['script', '<script>run()</script>', '', '1 -> 0'],
+        ])('TC-20: reports lost %s after replacing %s', (kind, from, to, value) => {
+            expect(compare(original.replace(from, to))).toEqual({ ok: false, lost: [{ kind, value }] });
+        });
+
+        it('TC-21: finds tracking content that moved to the shared status file', () => {
+            const after = create('checklist', 'check-list');
+            const before = join(docsDir, '../before.html');
+            edit(join(docsDir, 'projects/tracker-data.js'), '[[Ví dụ: Tạo đơn hàng]]', 'Xuất báo cáo');
+            writeFileSync(before, '<main><table><tr id="T-02"><td>Xuất báo cáo</td><td>Việc bị sót</td></tr></table></main>', 'utf8');
+
+            expect(compareDocs(before, after).lost).toEqual([
+                { kind: 'text', value: 'Việc bị sót' },
+                { kind: 'table', value: '1 -> 0' },
+            ]);
+        });
+    });
+
+    it('TC-12: rejects a folder without numbered documents', () => {
+        expect(() => checkDocs(docsDir)).toThrow('No numbered documents found');
+    });
+
+    it('TC-13: ships no customer name and loads nothing from the network', () => {
+        const files = readdirSync(kitDir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
+        const content = files.map((entry) => readFileSync(join(entry.parentPath, entry.name), 'utf8')).join('\n');
+
+        expect(files).toHaveLength(13);
+        expect(content).not.toMatch(/\b(cii|basys|treasury|coolify|idealab)\b|minh ?tr[íi]/i);
+        expect(content).not.toMatch(/(?:src|href)="(?:https?:)?\/\/|@import|url\(["']?(?:https?:)?\/\//i);
+    });
+});
+
+describe('only-one-docs tracker status', () => {
+    const { docTracker } = runInNewContext(
+        `${readFileSync(join(kitDir, 'shared/doc-tracker.js'), 'utf8')}\nglobalThis;`,
+        { structuredClone },
+    ) as { docTracker: any };
+    const build = (steps: string[], cases: object[]) => ({
+        testStep: 1,
+        tasks: [{ id: 'T-01', steps }],
+        cases: cases.map((item, index) => ({ id: `C-${index}`, task: 'T-01', required: true, agent: 'todo', tester: 'todo', ...item })),
+    });
+    const summarize = (steps: string[], cases: object[]) => {
+        const data = build(steps, cases);
+
+        return docTracker.summarize(data, data.tasks[0]);
+    };
+
+    it('TC-14: counts only required cases that a tester confirmed', () => {
+        const summary = summarize(
+            ['done', 'todo'],
+            [{ agent: 'passed', tester: 'passed' }, { agent: 'passed' }, { tester: 'passed', required: false }],
+        );
+
+        expect([summary.passed, summary.total, summary.work.text, summary.test.text]).toEqual([1, 2, 'Đang làm', 'Chưa đủ']);
+    });
+
+    it.each([
+        [['done', 'done'], [{}], 'Tick sớm', 'Chưa chạy'],
+        [['done', 'done'], [{ tester: 'passed' }], 'Xong', 'Đạt'],
+        [['done', 'na'], [], 'Xong', 'Chưa có case'],
+        [['todo', 'todo'], [{ agent: 'failed', tester: 'passed' }], 'Chưa làm', 'Có lỗi'],
+    ])('TC-15: maps steps %j and cases %j to "%s" and "%s"', (steps, cases, work, test) => {
+        const summary = summarize(steps, cases);
+
+        expect([summary.work.text, summary.test.text]).toEqual([work, test]);
+    });
+
+    it('TC-16: applies a browser change and drops it once the data file has moved on', () => {
+        const changes = { 'T-01|1': { from: 'todo', to: 'done' }, 'C-0|tester': { from: 'todo', to: 'passed' } };
+        const source = build(['done', 'todo'], [{}]);
+        const { data, applied } = docTracker.applyChanges(source, changes);
+
+        expect([data.tasks[0].steps[1], data.cases[0].tester, source.tasks[0].steps[1]]).toEqual(['done', 'passed', 'todo']);
+        expect(Object.keys(applied)).toHaveLength(2);
+
+        const later = docTracker.applyChanges(build(['done', 'na'], [{ tester: 'failed' }]), changes);
+        expect([later.data.tasks[0].steps[1], later.data.cases[0].tester]).toEqual(['na', 'failed']);
+        expect(Object.keys(later.applied)).toHaveLength(0);
+    });
+});
```

### 2. `[MODIFY]` `test/packages/doubtDrivenDevelopmentPackage.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Test đang khoá version combo ở `0.0.33`.
- **Target Symbols / AST Seams**: `combo?.version`
- **Invariants**: Giữ nguyên các assertion khác.
- **Depends On**: None.

> **Action**: Đổi version kỳ vọng sang `0.0.34`.

**Test Matrix**
- [ ] Happy Path: Combo khai báo version mới (TC-17).
- [ ] Boundary / Edge Cases: Không áp dụng, chỉ đổi giá trị đang khoá.
- [ ] Failure / Error Handling: Test đỏ khi version combo chưa tăng.

```diff
diff --git a/test/packages/doubtDrivenDevelopmentPackage.test.ts b/test/packages/doubtDrivenDevelopmentPackage.test.ts
index ecce85c..ed20271 100644
--- a/test/packages/doubtDrivenDevelopmentPackage.test.ts
+++ b/test/packages/doubtDrivenDevelopmentPackage.test.ts
@@ -24,7 +24,7 @@ describe('Doubt-Driven Development External Package Contract', () => {
         const combo = COMBOS.find((c) => c.id === 'only-one-setup');
 
         expect(combo).toBeDefined();
-        expect(combo?.version).toBe('0.0.33');
+        expect(combo?.version).toBe('0.0.34');
         expect(combo?.packages).toContain('doubt-driven-development');
     });
 
```

### 3. `[MODIFY]` `test/combo/smartOverwriteSync.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Test thứ hai đang khoá version combo ở `0.0.33`.
- **Target Symbols / AST Seams**: `combo?.version`
- **Invariants**: Giữ nguyên các assertion khác.
- **Depends On**: None.

> **Action**: Đổi version kỳ vọng và tên test sang `0.0.34`.

**Test Matrix**
- [ ] Happy Path: Combo khai báo version mới (TC-17).
- [ ] Boundary / Edge Cases: Không áp dụng, chỉ đổi giá trị đang khoá.
- [ ] Failure / Error Handling: Test đỏ khi version combo chưa tăng.

```diff
diff --git a/test/combo/smartOverwriteSync.test.ts b/test/combo/smartOverwriteSync.test.ts
index 33f0e5e..fc74146 100644
--- a/test/combo/smartOverwriteSync.test.ts
+++ b/test/combo/smartOverwriteSync.test.ts
@@ -123,11 +123,11 @@ describe('Combo Smart Overwrite & Force Sync Engine', () => {
         });
     });
 
-    it('should declare core rules in only-one-setup combo manifest and bump version to 0.0.33', () => {
+    it('should declare core rules in only-one-setup combo manifest and bump version to 0.0.34', () => {
         const combo = COMBOS.find((c) => c.id === 'only-one-setup');
 
         expect(combo).toBeDefined();
-        expect(combo?.version).toBe('0.0.33');
+        expect(combo?.version).toBe('0.0.34');
         expect(combo?.rules).toBeDefined();
         expect(combo?.rules).toContain('context-and-tools');
         expect(combo?.rules).toContain('execution-terminal');
```

### 4. `[NEW]` `assets/agents/skills/only-one-docs/scripts/docs-kit.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Repo chưa có công cụ tạo hoặc kiểm tra tài liệu HTML.
- **Target Symbols / AST Seams**: `createDoc`, `checkDocs`, `compareDocs`, `TEMPLATES`, `renderSidebar`
- **Invariants**: Chỉ dùng module của Node.js. Không ghi gì khi đầu vào sai, tài liệu đã có hoặc file chung bị sửa.
- **Depends On**: ### 1.

> **Action**: Thêm lệnh `new`, `check` và `compare`.

**Ponytail**
- [x] Tái sử dụng: Cách đọc cờ lệnh và cách chạy trực tiếp theo `note-store.ts`.
- [x] Decision: Đọc HTML bằng biểu thức chính quy, vì trang do chính bộ mẫu sinh ra.
- [x] Rejected alternative: Thêm thư viện đọc HTML. Bản skill đã cài không có `node_modules`.

```diff
diff --git b/assets/agents/skills/only-one-docs/scripts/docs-kit.ts b/assets/agents/skills/only-one-docs/scripts/docs-kit.ts
new file mode 100644
index 0000000..8e9048b
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/scripts/docs-kit.ts
@@ -0,0 +1,541 @@
+import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
+import { dirname, join, relative, resolve } from 'node:path';
+import { fileURLToPath } from 'node:url';
+
+// This script runs from any project, so it must import only Node.js built-ins.
+
+export type DocStandard = 'system-design' | 'projects';
+export type IssueKind = 'structure' | 'content';
+
+export const TEMPLATES: Record<string, DocStandard> = {
+    'data-pipeline': 'system-design',
+    'api-map': 'system-design',
+    'data-guide': 'system-design',
+    'business-guide': 'system-design',
+    'step-guide': 'system-design',
+    audit: 'system-design',
+    checklist: 'projects',
+    'test-cases': 'projects',
+};
+
+export interface CreateDocInput {
+    template: string;
+    slug: string;
+    title: string;
+    project: string;
+    docsDir: string;
+    updateShared?: boolean;
+    now?: Date;
+}
+
+export interface CreateDocResult {
+    path: string;
+    standard: DocStandard;
+    number: string;
+}
+
+export interface CheckOptions {
+    fix?: boolean;
+    updateShared?: boolean;
+}
+
+export interface DocIssue {
+    file: string;
+    kind: IssueKind;
+    code: string;
+    message: string;
+}
+
+export interface CheckResult {
+    ok: boolean;
+    structureOk: boolean;
+    checked: number;
+    issues: DocIssue[];
+}
+
+export interface LostItem {
+    kind: 'text' | 'id' | 'link' | 'image' | 'table' | 'diagram' | 'script';
+    value: string;
+}
+
+export interface CompareResult {
+    ok: boolean;
+    lost: LostItem[];
+}
+
+interface Heading {
+    level: number;
+    id: string;
+    number: string;
+    label: string;
+    note: string;
+}
+
+interface Tag {
+    name: string;
+    attrs: Record<string, string>;
+    inWrap: boolean;
+}
+
+interface Doc {
+    dir: string;
+    file: string;
+    number: string;
+    title: string;
+    project: string;
+    template: string;
+    standard: DocStandard;
+    html: string;
+    markup: string;
+    headings: Heading[];
+    tags: Tag[];
+}
+
+const KIT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../assets');
+const SHARED_FILES = ['doc-kit.css', 'doc-sidebar.js', 'doc-tracker.js'];
+const TRACKER_FILE = 'tracker-data.js';
+const STANDARD_LABEL: Record<DocStandard, string> = { 'system-design': 'system design', projects: 'projects' };
+const DOC_DIR = /^(\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)$/;
+const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
+const NAV = /<nav\b[\s\S]*?<\/nav>/i;
+const PLACEHOLDER = /\[\[(?:Điền|Ví dụ):[^\]]*\]\]/g;
+const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
+
+const read = (file: string): string => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
+const stripTags = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
+const escapeHtml = (value: string): string =>
+    value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
+const unescapeHtml = (value: string): string =>
+    value.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
+
+/** Keeps a malformed escape as written, so one bad link never stops the whole check. */
+const decode = (value: string): string => {
+    try {
+        return decodeURIComponent(value);
+    } catch {
+        return value;
+    }
+};
+
+/** Drops comments and the text inside script, style, and template tags, so code never counts as page markup. */
+const readMarkup = (html: string): string =>
+    html.replace(/<!--[\s\S]*?-->/g, '').replace(/(<(script|style|template)\b[^>]*>)[\s\S]*?(<\/\2>)/gi, '$1$3');
+
+function readAttrs(source: string): Record<string, string> {
+    const attrs: Record<string, string> = {};
+    for (const [, name, double, single, bare] of source.matchAll(/([:@\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
+        attrs[name.toLowerCase()] = unescapeHtml(double ?? single ?? bare ?? '');
+    }
+    return attrs;
+}
+
+function readTags(markup: string): Tag[] {
+    const tags: Tag[] = [];
+    const stack: Tag[] = [];
+    for (const [, closing, rawName, rawAttrs] of markup.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g)) {
+        const name = rawName.toLowerCase();
+        if (closing) {
+            const at = stack.map((tag) => tag.name).lastIndexOf(name);
+            if (at !== -1) stack.splice(at);
+            continue;
+        }
+        const attrs = readAttrs(rawAttrs);
+        const parent = stack.at(-1);
+        const inWrap = Boolean(parent?.inWrap) || hasClass(attrs, 'wrap');
+        const tag = { name, attrs, inWrap };
+        tags.push(tag);
+        if (!VOID_TAGS.has(name) && !rawAttrs.trimEnd().endsWith('/')) stack.push(tag);
+    }
+    return tags;
+}
+
+function hasClass(attrs: Record<string, string>, name: string): boolean {
+    return (attrs.class ?? '').split(/\s+/).includes(name);
+}
+
+function readHeadings(markup: string): Heading[] {
+    const main = markup.slice(Math.max(markup.search(/<main\b/i), 0));
+    return [...main.matchAll(/<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi)].map(([, level, rawAttrs, inner]) => {
+        const attrs = readAttrs(rawAttrs);
+        const badge = inner.match(/<span class="(?:hn|gno)">([\s\S]*?)<\/span>/);
+        return {
+            level: Number(level),
+            id: attrs.id ?? '',
+            number: badge ? stripTags(badge[1]) : '',
+            label: stripTags(badge ? inner.replace(badge[0], () => '') : inner),
+            note: attrs['data-note'] ?? '',
+        };
+    });
+}
+
+function readDoc(groupDir: string, group: string, dir: string): Doc {
+    const file = join(groupDir, dir, 'index.html');
+    const html = read(file);
+    const markup = readMarkup(html);
+    const tags = readTags(markup);
+    const metaOf = (name: string): string => tags.find((tag) => tag.name === 'meta' && tag.attrs.name === name)?.attrs.content ?? '';
+    const template = metaOf('doc-template');
+    const heading = stripTags(markup.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '');
+    return {
+        dir,
+        file,
+        html,
+        markup,
+        tags,
+        template,
+        number: dir.slice(0, 2),
+        title: heading.replace(/^\d{2} · /, ''),
+        project: metaOf('doc-project'),
+        standard: TEMPLATES[template] ?? (group === 'projects' ? 'projects' : 'system-design'),
+        headings: readHeadings(markup),
+    };
+}
+
+function listDocDirs(groupDir: string): string[] {
+    if (!existsSync(groupDir)) return [];
+    return readdirSync(groupDir, { withFileTypes: true })
+        .filter((entry) => entry.isDirectory() && DOC_DIR.test(entry.name))
+        .map((entry) => entry.name)
+        .sort();
+}
+
+const readGroup = (docsDir: string, group: string): Doc[] =>
+    listDocDirs(join(docsDir, group))
+        .filter((dir) => existsSync(join(docsDir, group, dir, 'index.html')))
+        .map((dir) => readDoc(join(docsDir, group), group, dir));
+
+function renderSidebar(doc: Doc, siblings: Doc[]): string {
+    const docs = siblings.map((item) => {
+        const isCurrent = item.dir === doc.dir;
+        const target = isCurrent ? 'class="on" href="#top"' : `href="../${item.dir}/index.html"`;
+        return `<a ${target} data-template="${escapeHtml(item.template)}"><span class="nc">${item.number}</span>${item.title}</a>`;
+    });
+    const groups: string[] = [];
+    doc.headings.forEach((heading, index) => {
+        if (heading.level !== 2) return;
+        const rest = doc.headings.slice(index + 1);
+        const end = rest.findIndex((item) => item.level === 2);
+        const items = (end === -1 ? rest : rest.slice(0, end)).map(
+            (item) => `<a href="#${item.id}"><span class="nc">${item.number}</span>${item.label}</a>`,
+        );
+        const head = `<a class="nh" href="#${heading.id}"><span class="nn">${heading.number}</span>${heading.label}</a>`;
+        const note = heading.note ? `<div class="nsub">${escapeHtml(heading.note)}</div>` : '';
+        groups.push(`<div class="ng">${head}${note}<div class="nl">${items.join('')}</div></div>`);
+    });
+    return [
+        '<nav aria-label="Mục lục">',
+        `<div class="nt">${doc.number} · ${doc.title}<small>${escapeHtml(doc.project)} · ${STANDARD_LABEL[doc.standard]}</small></div>`,
+        '<input id="q" type="search" aria-label="Tìm trong mục lục" placeholder="Tìm mục…">',
+        `<div class="ng docs">${docs.join('')}</div>`,
+        '<div id="toc">',
+        ...groups,
+        '</div>',
+        '<p id="nav-empty" class="mut" role="status" hidden>Không có mục phù hợp</p>',
+        '</nav>',
+    ].join('\n');
+}
+
+/** Rewrites the sidebar of every page made from the kit. Other pages keep their own markup. */
+function syncSidebars(docsDir: string, group: string): void {
+    const docs = readGroup(docsDir, group);
+    for (const doc of docs.filter((item) => item.template in TEMPLATES)) {
+        const next = doc.html.replace(NAV, () => renderSidebar(doc, docs));
+        if (next !== doc.html) writeFileSync(doc.file, next, 'utf8');
+    }
+}
+
+function findSharedDrift(docsDir: string): string[] {
+    return SHARED_FILES.filter((name) => {
+        const target = join(docsDir, 'assets', name);
+        return existsSync(target) && read(target) !== read(join(KIT_DIR, 'shared', name));
+    });
+}
+
+function writeShared(docsDir: string): void {
+    mkdirSync(join(docsDir, 'assets'), { recursive: true });
+    for (const name of SHARED_FILES) {
+        writeFileSync(join(docsDir, 'assets', name), read(join(KIT_DIR, 'shared', name)), 'utf8');
+    }
+}
+
+export function createDoc(input: CreateDocInput): CreateDocResult {
+    const title = input.title.trim();
+    const project = input.project.trim();
+    const standard = Object.hasOwn(TEMPLATES, input.template) ? TEMPLATES[input.template] : undefined;
+    if (!standard) throw new Error(`Unknown template '${input.template}'. Use: ${Object.keys(TEMPLATES).join(', ')}`);
+    if (!SLUG.test(input.slug)) throw new Error('The slug must be kebab-case, for example order-pipeline');
+    if (!title || !project) throw new Error('Both a title and a project name are required');
+
+    const groupDir = join(input.docsDir, standard);
+    const dirs = listDocDirs(groupDir);
+    const existing = dirs.find((dir) => dir.slice(3) === input.slug);
+    if (existing) throw new Error(`Document '${standard}/${existing}' already exists`);
+    const next = Number(dirs.at(-1)?.slice(0, 2) ?? 0) + 1;
+    if (next > 99) throw new Error(`Group '${standard}' already uses number 99`);
+
+    const drift = findSharedDrift(input.docsDir);
+    if (drift.length > 0 && !input.updateShared) {
+        throw new Error(`Shared files differ from the kit: ${drift.join(', ')}. Review them, then add --update-shared to replace them`);
+    }
+
+    const number = String(next).padStart(2, '0');
+    const [year, month, day] = (input.now ?? new Date()).toISOString().slice(0, 10).split('-');
+    const scripts = [
+        ...(standard === 'projects' ? [`../${TRACKER_FILE}`, '../../assets/doc-tracker.js'] : []),
+        '../../assets/doc-sidebar.js',
+    ];
+    const values: Record<string, string> = {
+        number,
+        title: escapeHtml(title),
+        project: escapeHtml(project),
+        template: input.template,
+        date: `${day}/${month}/${year}`,
+        scripts: scripts.map((src) => `<script src="${src}"></script>`).join('\n'),
+    };
+    const fill = (text: string): string => text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match);
+    values.body = fill(read(join(KIT_DIR, 'templates', `${input.template}.html`)).trim());
+
+    const dir = join(groupDir, `${number}-${input.slug}`);
+    writeShared(input.docsDir);
+    mkdirSync(dir, { recursive: true });
+    writeFileSync(join(dir, 'index.html'), fill(read(join(KIT_DIR, 'page.html'))), 'utf8');
+    if (standard === 'projects' && !existsSync(join(groupDir, TRACKER_FILE))) {
+        writeFileSync(join(groupDir, TRACKER_FILE), read(join(KIT_DIR, TRACKER_FILE)), 'utf8');
+    }
+    syncSidebars(input.docsDir, standard);
+    return { path: join(dir, 'index.html'), standard, number };
+}
+
+function readTargetIds(file: string): Set<string> {
+    const ids = readTags(readMarkup(read(file))).flatMap((tag) => (tag.attrs.id ? [tag.attrs.id] : []));
+    const tracker = join(dirname(file), '..', TRACKER_FILE);
+    if (existsSync(tracker)) {
+        ids.push(...[...read(tracker).matchAll(/\bid:\s*['"]([^'"]+)['"]/g)].map(([, id]) => id));
+    }
+    return new Set(ids);
+}
+
+function findLinkIssues(doc: Doc): Array<[string, string]> {
+    const issues: Array<[string, string]> = [];
+    for (const { name, attrs } of doc.tags) {
+        const isLink = name === 'a';
+        const target = isLink || name === 'link' ? attrs.href : attrs.src;
+        if (!target || /^(?:data|mailto|tel):/i.test(target)) continue;
+        if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(target)) {
+            if (!isLink) issues.push(['offline', `File tải từ mạng: ${target}`]);
+            continue;
+        }
+        const [path, hash = ''] = target.split('#');
+        const resolved = path ? resolve(dirname(doc.file), decode(path.split('?')[0])) : doc.file;
+        if (!existsSync(resolved)) {
+            issues.push([isLink ? 'link' : 'file', `Không tìm thấy: ${target}`]);
+        } else if (hash && resolved.endsWith('.html') && !readTargetIds(resolved).has(decode(hash))) {
+            issues.push(['link', `Không có mục đích đến: ${target}`]);
+        }
+    }
+    return issues;
+}
+
+function findNumberIssues(doc: Doc): string[] {
+    const issues: string[] = [];
+    let section = 0;
+    let item = 0;
+    for (const heading of doc.headings) {
+        if (heading.level === 2) {
+            section += 1;
+            item = 0;
+        } else {
+            item += 1;
+        }
+        const expected = heading.level === 2 ? String(section) : `${section}.${item}`;
+        if (heading.number !== expected) issues.push(`"${heading.label}" phải mang số ${expected}`);
+    }
+    return issues;
+}
+
+function findStandardIssues(doc: Doc): Array<[string, string]> {
+    const has = (name: string): boolean => doc.tags.some((tag) => hasClass(tag.attrs, name));
+    const issues: Array<[string, string]> = [];
+    if (doc.standard === 'projects') {
+        if (!has('filters')) issues.push(['filters', 'Thiếu bộ lọc']);
+        if (!doc.tags.some((tag) => tag.attrs.id === 'progress')) issues.push(['progress', 'Thiếu tổng quan tiến độ']);
+        if (!doc.tags.some((tag) => tag.name === 'script' && tag.attrs.src === `../${TRACKER_FILE}`)) {
+            issues.push(['tracker', `Trang chưa đọc trạng thái từ ${TRACKER_FILE}`]);
+        }
+        return issues;
+    }
+    if (!has('role')) issues.push(['role', 'Thiếu khung vai trò: Trả lời câu hỏi, Dành cho, Không có ở đây']);
+    if (doc.headings[0]?.label !== 'Cách đọc') issues.push(['reading', 'Mục đầu tiên phải là "Cách đọc"']);
+    issues.push(...findNumberIssues(doc).map((message): [string, string] => ['number', message]));
+    return issues;
+}
+
+function findStructureIssues(doc: Doc, siblings: Doc[]): Array<[string, string]> {
+    const issues: Array<[string, string]> = [];
+    const prefix = `${doc.number} · `;
+    const h1 = stripTags(doc.markup.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '');
+    const title = stripTags(doc.markup.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '');
+    const source = stripTags(doc.markup.match(/<p class="source">([\s\S]*?)<\/p>/i)?.[1] ?? '');
+    const usesFile = (name: string): boolean => doc.tags.some((tag) => (tag.attrs.href ?? tag.attrs.src ?? '').endsWith(`assets/${name}`));
+
+    if (!h1.startsWith(prefix) || !title.startsWith(prefix)) issues.push(['title', `Tiêu đề phải bắt đầu bằng "${prefix}"`]);
+    if (!usesFile('doc-kit.css') || !usesFile('doc-sidebar.js')) issues.push(['shared', 'Trang chưa dùng giao diện hoặc sidebar chung']);
+    if (doc.html.match(NAV)?.[0] !== renderSidebar(doc, siblings)) issues.push(['sidebar', 'Sidebar thiếu hoặc đã cũ']);
+    if (!/Nguồn|\d{2}\/\d{2}\/\d{4}/.test(source)) issues.push(['source', 'Thiếu dòng nguồn hoặc ngày cập nhật']);
+    if (doc.headings.some((heading) => !heading.id)) issues.push(['heading-id', 'Có tiêu đề mục chưa có id']);
+
+    const ids = doc.tags.flatMap((tag) => (tag.attrs.id ? [tag.attrs.id] : []));
+    const repeated = new Set(ids.filter((id, index) => ids.indexOf(id) !== index));
+    if (repeated.size > 0) issues.push(['duplicate-id', `Trùng id: ${[...repeated].join(', ')}`]);
+
+    const looseTables = doc.tags.filter((tag) => tag.name === 'table' && !tag.inWrap).length;
+    if (looseTables > 0) issues.push(['table', `${looseTables} bảng chưa có khung cuộn ngang`]);
+    const mutedDiagrams = doc.tags.filter(
+        ({ name, attrs }) => name === 'svg' && !attrs['aria-label'] && attrs['aria-hidden'] !== 'true',
+    ).length;
+    if (mutedDiagrams > 0) issues.push(['diagram', `${mutedDiagrams} sơ đồ chưa có aria-label`]);
+
+    return [...issues, ...findStandardIssues(doc), ...findLinkIssues(doc)];
+}
+
+function findPlaceholders(file: string): DocIssue[] {
+    const found = read(file).match(PLACEHOLDER) ?? [];
+    if (found.length === 0) return [];
+    return [{ file, kind: 'content', code: 'placeholder', message: `Còn ${found.length} chữ mẫu, ví dụ ${found[0]}` }];
+}
+
+export function checkDocs(docsDir: string, options: CheckOptions = {}): CheckResult {
+    const groups = existsSync(docsDir)
+        ? readdirSync(docsDir, { withFileTypes: true }).filter((entry) => entry.isDirectory() && entry.name !== 'assets')
+        : [];
+    const names = groups.map((entry) => entry.name).filter((name) => readGroup(docsDir, name).length > 0);
+    if (names.length === 0) throw new Error(`No numbered documents found in ${docsDir}`);
+
+    if (options.updateShared) writeShared(docsDir);
+    if (options.fix) names.forEach((name) => syncSidebars(docsDir, name));
+
+    const issues: DocIssue[] = findSharedDrift(docsDir).map((name) => ({
+        file: join(docsDir, 'assets', name),
+        kind: 'structure',
+        code: 'shared-drift',
+        message: 'File dùng chung khác bản chuẩn',
+    }));
+    let checked = 0;
+    for (const name of names) {
+        const docs = readGroup(docsDir, name);
+        checked += docs.length;
+        for (const doc of docs) {
+            issues.push(
+                ...findStructureIssues(doc, docs).map(([code, message]): DocIssue => ({ file: doc.file, kind: 'structure', code, message })),
+                ...findPlaceholders(doc.file),
+            );
+        }
+        const tracker = join(docsDir, name, TRACKER_FILE);
+        if (existsSync(tracker)) issues.push(...findPlaceholders(tracker));
+    }
+    return {
+        ok: issues.length === 0,
+        structureOk: issues.every((issue) => issue.kind !== 'structure'),
+        checked,
+        issues: issues.map((issue) => ({ ...issue, file: relative(docsDir, issue.file).replace(/\\/g, '/') })),
+    };
+}
+
+/** Keeps template tags, because some pages store code samples there. */
+function readContent(file: string): string {
+    const html = read(file).replace(/<!--[\s\S]*?-->/g, '');
+    const start = html.search(/<main\b/i);
+    const end = html.search(/<\/main>/i);
+    return start === -1 ? html : html.slice(start, end === -1 ? undefined : end);
+}
+
+const dropCode = (html: string): string => html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
+const normalize = (text: string): string => unescapeHtml(text).replace(/\s+/g, ' ').trim();
+const countInlineScripts = (file: string): number => [...read(file).matchAll(/<script(?![^>]*\bsrc=)[^>]*>/gi)].length;
+
+/** Lists what the original page had and the new page does not. Text is compared piece by piece, in any order. */
+export function compareDocs(beforeFile: string, afterFile: string): CompareResult {
+    const before = dropCode(readContent(beforeFile));
+    const after = dropCode(readContent(afterFile));
+    const beforeTags = readTags(before);
+    const afterTags = readTags(after);
+    const tracker = join(dirname(afterFile), '..', TRACKER_FILE);
+    const usesTracker = read(afterFile).includes(`../${TRACKER_FILE}`) && existsSync(tracker);
+    const afterText = normalize(`${after.replace(/<[^>]+>/g, ' ')} ${usesTracker ? read(tracker) : ''}`);
+    const lost: LostItem[] = [];
+
+    const pieces = new Map<string, number>();
+    for (const piece of before.split(/<[^>]+>/).map(normalize)) {
+        if (piece) pieces.set(piece, (pieces.get(piece) ?? 0) + 1);
+    }
+    for (const [piece, count] of pieces) {
+        if (afterText.split(piece).length - 1 < count) lost.push({ kind: 'text', value: piece });
+    }
+
+    const valuesOf = (tags: Tag[], name: string, attr: string): Set<string> =>
+        new Set(tags.flatMap((tag) => ((name === '*' || tag.name === name) && tag.attrs[attr] ? [tag.attrs[attr]] : [])));
+    const addMissing = (kind: LostItem['kind'], name: string, attr: string, kept: Set<string>): void => {
+        for (const value of valuesOf(beforeTags, name, attr)) {
+            if (!kept.has(value)) lost.push({ kind, value });
+        }
+    };
+    const afterIds = usesTracker ? readTargetIds(afterFile) : valuesOf(afterTags, '*', 'id');
+    addMissing('id', '*', 'id', afterIds);
+    addMissing('link', 'a', 'href', valuesOf(afterTags, 'a', 'href'));
+    addMissing('image', 'img', 'src', valuesOf(afterTags, 'img', 'src'));
+
+    const countOf = (tags: Tag[], name: string): number => tags.filter((tag) => tag.name === name).length;
+    const totals: Array<[LostItem['kind'], number, number]> = [
+        ['table', countOf(beforeTags, 'table'), countOf(afterTags, 'table')],
+        ['diagram', countOf(beforeTags, 'svg'), countOf(afterTags, 'svg')],
+        ['script', countInlineScripts(beforeFile), countInlineScripts(afterFile)],
+    ];
+    for (const [kind, had, has] of totals) {
+        if (has < had) lost.push({ kind, value: `${had} -> ${has}` });
+    }
+    return { ok: lost.length === 0, lost };
+}
+
+function main(args: string[]): unknown {
+    const flag = (name: string): string | undefined => {
+        const at = args.indexOf(`--${name}`);
+        const value = at === -1 ? undefined : args[at + 1];
+        return value?.startsWith('--') ? undefined : value;
+    };
+    const docsDir = resolve(flag('docs') ?? 'docs');
+    const updateShared = args.includes('--update-shared');
+
+    if (args[0] === 'new') {
+        return createDoc({
+            docsDir,
+            updateShared,
+            template: flag('template') ?? '',
+            slug: flag('slug') ?? '',
+            title: flag('title') ?? '',
+            project: flag('project') ?? '',
+        });
+    }
+    if (args[0] === 'check') {
+        const result = checkDocs(docsDir, { updateShared, fix: args.includes('--fix') });
+        if (!result.ok) process.exitCode = 1;
+        return result;
+    }
+    if (args[0] === 'compare') {
+        const before = flag('before');
+        const after = flag('after');
+        if (!before || !after) throw new Error('Usage: docs-kit.ts compare --before <saved page> --after <new page>');
+        const result = compareDocs(resolve(before), resolve(after));
+        if (!result.ok) process.exitCode = 1;
+        return result;
+    }
+    throw new Error('Usage: docs-kit.ts new|check|compare. Example: new --template audit --slug ui --title "<title>" --project "<name>"');
+}
+
+if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
+    try {
+        console.log(JSON.stringify(main(process.argv.slice(2)), null, 2));
+    } catch (error) {
+        console.error(error instanceof Error ? error.message : String(error));
+        process.exit(1);
+    }
+}
```

### 5. `[NEW]` `assets/agents/skills/only-one-docs/assets/page.html`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Cả 8 mẫu dùng chung một khung trang.
- **Target Symbols / AST Seams**: `{{number}}`, `{{title}}`, `{{project}}`, `{{template}}`, `{{body}}`, `{{scripts}}`
- **Invariants**: Khung giữ một thẻ `<nav>` để script thay bằng sidebar.
- **Depends On**: ### 1.

> **Action**: Thêm khung trang chung.

```diff
diff --git b/assets/agents/skills/only-one-docs/assets/page.html b/assets/agents/skills/only-one-docs/assets/page.html
new file mode 100644
index 0000000..8baeb2e
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/assets/page.html
@@ -0,0 +1,19 @@
+<!doctype html>
+<html lang="vi">
+<head>
+<meta charset="utf-8">
+<meta name="viewport" content="width=device-width,initial-scale=1">
+<meta name="doc-template" content="{{template}}">
+<meta name="doc-project" content="{{project}}">
+<title>{{number}} · {{title}} | {{project}}</title>
+<link rel="stylesheet" href="../../assets/doc-kit.css">
+</head>
+<body>
+<nav aria-label="Mục lục"></nav>
+<main id="top">
+<h1>{{number}} · {{title}}</h1>
+{{body}}
+</main>
+{{scripts}}
+</body>
+</html>
```

### 6. `[NEW]` `assets/agents/skills/only-one-docs/assets/shared/doc-kit.css`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Giao diện dựa trên lớp chung của tài liệu tham khảo, chỉ giữ phần 8 mẫu cần.
- **Target Symbols / AST Seams**: Sidebar, nội dung chung, `system-design`, `projects`
- **Invariants**: Tên file khác `doc.css`, để không đè tài liệu đang có ở dự án khác.
- **Depends On**: ### 1.

> **Action**: Thêm giao diện chung cho hai chuẩn.

```diff
diff --git b/assets/agents/skills/only-one-docs/assets/shared/doc-kit.css b/assets/agents/skills/only-one-docs/assets/shared/doc-kit.css
new file mode 100644
index 0000000..4fe4693
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/assets/shared/doc-kit.css
@@ -0,0 +1,109 @@
+/* Giao diện chung của mọi tài liệu. CSS riêng của một trang nằm trong thẻ <style> của trang đó. */
+:root{--bd:#d0d7de;--mut:#59636e;--fg:#1f2328;--bg2:#f6f8fa;--blue:#0969da;--nav:320px}
+*{box-sizing:border-box}
+[hidden]{display:none!important}
+[id]{scroll-margin-top:16px}
+body{margin:0;font:14px/1.55 system-ui,sans-serif;color:var(--fg);background:#fff}
+a{color:var(--blue)}
+:focus-visible{outline:2px solid var(--blue);outline-offset:1px}
+
+/* 1. Sidebar: giống nhau ở cả hai chuẩn. */
+nav{position:fixed;inset:0 auto 0 0;width:var(--nav);overflow:auto;border-right:1px solid var(--bd);background:var(--bg2);padding:14px 12px 40px;font-size:13px;line-height:1.4}
+nav .nt{font-weight:700;font-size:15px;padding:0 2px 10px}
+nav .nt small{display:block;font-weight:400;color:var(--mut);font-size:12px}
+nav input{width:100%;padding:6px 8px;border:1px solid var(--bd);border-radius:6px;margin:0 0 12px;font:inherit}
+nav .ng{border:1px solid var(--bd);border-radius:8px;background:#fff;margin:0 0 12px;overflow:hidden}
+nav a{display:flex;align-items:baseline;gap:7px;padding:5px 10px;color:var(--fg);text-decoration:none}
+nav a.nh{font-weight:700;padding:8px 10px;align-items:center;background:#eaeef2}
+nav .nn{flex:none;width:20px;height:20px;border-radius:50%;background:var(--fg);color:#fff;font-size:11px;display:inline-flex;align-items:center;justify-content:center}
+nav .nsub{color:var(--mut);font-size:11.5px;padding:0 10px 8px 37px;background:#eaeef2}
+nav .nl:not(:empty){border-top:1px solid var(--bd);padding:4px 0}
+nav .nc{flex:none;min-width:30px;font-size:11.5px;font-weight:600;color:var(--mut)}
+nav .nl small{flex:none;margin-left:auto;font-size:11px;color:var(--mut)}
+nav a:hover{background:#ddf4ff}
+nav a.active,nav .docs a.on{background:#ddf4ff;box-shadow:inset 3px 0 0 var(--blue);font-weight:600}
+.sd{flex:none;width:7px;height:7px;border-radius:50%;position:relative;top:-1px}
+.sd-ok{background:#1a7f37}.sd-mid{background:#d4a72c}.sd-bad{background:#cf222e}.sd-none{background:#afb8c1}
+
+/* 2. Nội dung chung. */
+main{margin-left:var(--nav);padding:16px 28px 80px;max-width:1700px}
+h1{margin:0 0 4px}
+h2{border-bottom:2px solid var(--fg);padding-bottom:4px;margin-top:40px}
+h3{margin-top:26px}
+.hn{display:inline-flex;width:26px;height:26px;border-radius:50%;background:var(--fg);color:#fff;font-size:14px;align-items:center;justify-content:center;margin-right:10px;vertical-align:2px}
+.gno{color:var(--blue);margin-right:10px}
+.mut,.source{color:var(--mut)}
+.wrap{overflow-x:auto;margin:8px 0}
+table{width:100%;border-collapse:collapse;font-size:13px}
+th,td{border:1px solid var(--bd);padding:6px 8px;vertical-align:top;text-align:left;overflow-wrap:break-word}
+thead th{background:var(--bg2);white-space:nowrap}
+code{background:#eff1f3;padding:1px 4px;border-radius:4px;font-size:12px}
+pre{background:var(--bg2);border:1px solid var(--bd);border-radius:6px;padding:10px 12px;overflow:auto;font-size:12.5px}
+pre code{background:none;padding:0}
+.kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:14px 0}
+.kpi div{border:1px solid var(--bd);border-radius:8px;padding:10px 14px;background:var(--bg2);color:var(--mut)}
+.kpi b{display:block;font-size:24px;color:var(--fg)}
+.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;margin:8px 0}
+.card{border:1px solid var(--bd);border-radius:8px;padding:8px 10px}
+.card>b:first-child{display:block}
+.qcard{border:1px solid var(--bd);border-radius:10px;padding:4px 16px 12px;margin:18px 0;box-shadow:0 1px 2px rgba(0,0,0,.04)}
+.qcard h4{font-size:16px;margin:12px 0 10px;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
+.scode{min-width:34px;text-align:center;font-size:12px;font-weight:700;color:#0550ae;background:#ddf4ff;border-radius:5px;padding:2px 7px}
+.pills{margin-left:auto;display:flex;gap:5px;flex-wrap:wrap}
+.pill{display:inline-block;font-size:11px;font-weight:700;border-radius:10px;padding:1px 8px;white-space:nowrap}
+.p-ok{background:#dafbe1;color:#116329}.p-no{background:#ffebe9;color:#a40e26}.p-w{background:#fff8c5;color:#7d4e00}.p-mut{background:#eaeef2;color:#424a53}
+.note,.tip,.done,.danger{padding:8px 12px;border-radius:4px;margin:10px 0;border-left:4px solid #d4a72c;background:#fff8c5}
+.tip{border-color:var(--blue);background:#ddf4ff}.done{border-color:#1a7f37;background:#dafbe1}.danger{border-color:#cf222e;background:#ffebe9}
+figure{margin:14px 0;border:1px solid var(--bd);border-radius:10px;padding:14px;overflow-x:auto}
+figure svg{display:block;width:100%;min-width:640px;max-width:1100px;height:auto;margin:0 auto;font-family:system-ui,sans-serif}
+figure img{display:block;max-width:100%;height:auto}
+figcaption{text-align:center;color:var(--mut);font-size:12.5px;margin-top:10px}
+.fix{border:1px solid var(--bd);border-radius:8px;margin:8px 0}
+.fix>summary{cursor:pointer;padding:9px 14px;font-weight:600}
+.fix[open]>summary{background:var(--bg2);border-bottom:1px solid var(--bd)}
+.fix>div{padding:4px 14px 12px}
+dl{display:grid;grid-template-columns:150px 1fr;gap:4px 12px}
+dt{font-weight:600;color:var(--mut)}dd{margin:0}
+
+/* 3. Chuẩn system-design. */
+.role{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid var(--bd);border-radius:8px;margin:12px 0;overflow:hidden}
+.role>div{padding:9px 14px;border-left:1px solid var(--bd)}
+.role>div:first-child{border-left:0;background:#ddf4ff}
+.role>div>b{display:block;font-size:11.5px;color:var(--mut)}
+.verb{font-size:10px;font-weight:800;color:#fff;border-radius:3px;padding:2px 5px}
+.verb-get{background:#0969da}.verb-post{background:#116329}.verb-put{background:#7d4e00}.verb-delete{background:#a40e26}
+.flow3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:10px 0}
+.flow3>div{border:1px solid var(--bd);border-radius:8px;padding:8px 12px;background:var(--bg2)}
+.flow3>div>b{display:block}
+.lead{font-size:15px}
+.st>li{margin:9px 0}
+svg .box{fill:var(--bg2);stroke:#8c959f;stroke-width:1.5}
+svg .line{fill:none;stroke:var(--mut);stroke-width:1.8}
+svg text{font-size:14px;fill:var(--fg);text-anchor:middle}
+
+/* 4. Chuẩn projects. */
+.part{border:0;background:var(--fg);color:#fff;padding:10px 16px;border-radius:8px}
+.part small{display:block;font-weight:400;font-size:13px}
+.filters{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:end;margin:14px 0}
+.filters label{display:grid;gap:3px;font-size:12px;color:var(--mut)}
+.filters .chk{display:flex;align-items:center;gap:6px;color:var(--fg);padding:6px 0}
+.ctl{font:inherit;font-size:13px;max-width:100%;padding:5px 9px;border:1px solid var(--bd);border-radius:6px;background:#fff;color:var(--fg)}
+button.ctl,select.ctl{cursor:pointer}
+.pending textarea{display:block;width:100%;margin-top:8px;font-family:ui-monospace,monospace}
+.x{text-align:center}.x input{width:18px;height:18px}
+.early{display:block;color:#7d4e00}
+
+@media(max-width:900px){
+nav{position:static;width:auto;max-height:45vh;border-right:0;border-bottom:1px solid var(--bd)}
+main{margin-left:0;padding:16px}
+.role,.flow3{grid-template-columns:1fr}
+.role>div{border-left:0;border-top:1px solid var(--bd)}
+.kpi{grid-template-columns:repeat(2,1fr)}
+}
+@media print{
+nav,.filters,.pending{display:none}
+main{margin:0;padding:0;max-width:none}
+.part{background:none;color:var(--fg);border:1px solid var(--fg)}
+.wrap,figure{overflow:visible}
+tr,.qcard{break-inside:avoid}
+}
```

### 7. `[NEW]` `assets/agents/skills/only-one-docs/assets/shared/doc-sidebar.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Tài liệu tham khảo có hai script menu khác nhau cho hai nhóm.
- **Target Symbols / AST Seams**: `filterMenu`, `markCurrent`, `openTarget`
- **Invariants**: Trang vẫn đọc được khi tắt script. Chạy được từ `file://`.
- **Depends On**: ### 1.

> **Action**: Thêm một script sidebar dùng cho cả hai chuẩn.

**Ponytail**
- [x] Tái sử dụng: Gộp hành vi tìm, tô mục và mở phần gập của hai script tham khảo.
- [x] Decision: Mục lục nằm sẵn trong HTML. Script chỉ lọc và tô mục.
- [x] Rejected alternative: Dựng mục lục bằng script. Mục lục sẽ mất khi tắt script.

```diff
diff --git b/assets/agents/skills/only-one-docs/assets/shared/doc-sidebar.js b/assets/agents/skills/only-one-docs/assets/shared/doc-sidebar.js
new file mode 100644
index 0000000..5943763
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/assets/shared/doc-sidebar.js
@@ -0,0 +1,127 @@
+/**
+ * Sidebar dùng chung cho mọi tài liệu: tìm mục, tô mục đang đọc, mở phần đang gập khi nhảy tới.
+ * Danh sách tài liệu và mục lục nằm sẵn trong HTML, nên trang vẫn dùng được khi trình duyệt tắt script.
+ * File này chạy bằng thẻ <script> thường để mở được trực tiếp từ máy (file://).
+ */
+(() => {
+    const nav = document.querySelector('nav');
+    const search = document.getElementById('q');
+    const empty = document.getElementById('nav-empty');
+
+    if (!nav || !search || !empty) {
+        return;
+    }
+
+    /** Mục người đọc vừa chọn. Giữ nguyên cho tới khi họ cuộn đi chỗ khác. */
+    let picked = null;
+
+    const idOf = (link) => decodeURIComponent(link.getAttribute('href').slice(1));
+
+    /** Đọc lại mỗi lần dùng, vì trang theo dõi dựng thêm mục sau khi tải và khi lọc. */
+    const readSections = () =>
+        [...nav.querySelectorAll('#toc a[href^="#"]')]
+            .map((link) => ({ link, target: document.getElementById(idOf(link)) }))
+            .filter(({ target }) => target && target.getClientRects().length > 0);
+
+    const findCurrent = (sections) => {
+        if (picked && Math.abs(scrollY - picked.y) > 4) {
+            picked = null;
+        }
+
+        const chosen = picked && sections.find(({ link }) => idOf(link) === picked.id);
+        const isAtEnd = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
+        const passed = sections.filter(({ target }) => target.getBoundingClientRect().top < 120);
+
+        return chosen || (isAtEnd ? sections.at(-1) : passed.at(-1)) || sections[0];
+    };
+
+    const markCurrent = () => {
+        const current = findCurrent(readSections())?.link;
+
+        if (current?.classList.contains('active') && current.hasAttribute('aria-current')) {
+            return;
+        }
+
+        for (const link of nav.querySelectorAll('#toc a')) {
+            link.classList.remove('active');
+            link.removeAttribute('aria-current');
+        }
+
+        if (!current) {
+            return;
+        }
+
+        current.classList.add('active');
+        current.setAttribute('aria-current', 'true');
+        current.closest('.ng')?.querySelector('a.nh')?.classList.add('active');
+
+        const box = current.getBoundingClientRect();
+        const frame = nav.getBoundingClientRect();
+
+        if (box.top < frame.top || box.bottom > frame.bottom) {
+            nav.scrollBy({ top: box.top - frame.top - frame.height / 3 });
+        }
+    };
+
+    /** Ô tìm chỉ lọc sidebar, không đổi nội dung chính. */
+    const filterMenu = () => {
+        const text = search.value.trim().toLowerCase();
+        const isHit = (link) => link.textContent.toLowerCase().includes(text);
+        const groups = [...nav.querySelectorAll('#toc .ng')];
+
+        for (const group of groups) {
+            const isGroupHit = isHit(group.querySelector('a.nh'));
+            const items = [...group.querySelectorAll('.nl a')];
+            items.forEach((link) => (link.hidden = !isGroupHit && !isHit(link)));
+            group.hidden = !isGroupHit && items.every((link) => link.hidden);
+        }
+
+        empty.hidden = groups.some((group) => !group.hidden);
+    };
+
+    const openTarget = (id) => {
+        // Trang theo dõi nghe sự kiện này để bỏ lọc khi mục được chọn đang bị ẩn.
+        document.dispatchEvent(new CustomEvent('sidebar:open', { detail: id }));
+
+        for (let node = document.getElementById(id); node; node = node.parentElement) {
+            if (node.tagName === 'DETAILS') {
+                node.open = true;
+            }
+        }
+    };
+
+    const pick = (id) =>
+        requestAnimationFrame(() => {
+            picked = { id, y: scrollY };
+            markCurrent();
+        });
+
+    const openHash = () => {
+        const id = decodeURIComponent(location.hash.slice(1));
+
+        if (id) {
+            openTarget(id);
+            document.getElementById(id)?.scrollIntoView();
+            pick(id);
+        }
+    };
+
+    search.addEventListener('input', filterMenu);
+    addEventListener('scroll', markCurrent, { passive: true });
+    addEventListener('hashchange', openHash);
+    document.addEventListener('sidebar:refresh', () => {
+        filterMenu();
+        markCurrent();
+    });
+    document.addEventListener('click', (event) => {
+        const link = event.target.closest('a[href^="#"]');
+
+        if (link) {
+            openTarget(idOf(link));
+            pick(idOf(link));
+        }
+    });
+
+    openHash();
+    markCurrent();
+})();
```

### 8. `[NEW]` `assets/agents/skills/only-one-docs/assets/shared/doc-tracker.js`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Checklist và test case phải ra cùng một con số từ cùng một file.
- **Target Symbols / AST Seams**: `docTracker.summarize`, `docTracker.applyChanges`, `render`
- **Invariants**: Dựng nội dung bằng DOM, không dùng `innerHTML`. Chỉ tester xác nhận mới tính là đạt.
- **Depends On**: ### 1.

> **Action**: Thêm phần dựng bảng, bộ lọc và thay đổi chờ ghi.

**Ponytail**
- [x] Tái sử dụng: Quy tắc đếm case bắt buộc theo tài liệu test case tham khảo.
- [x] Decision: Một script cho hai kiểu xem, để hai trang luôn đếm giống nhau.
- [x] Rejected alternative: Hai script riêng. Số liệu dễ lệch khi chỉ sửa một bên.

```diff
diff --git b/assets/agents/skills/only-one-docs/assets/shared/doc-tracker.js b/assets/agents/skills/only-one-docs/assets/shared/doc-tracker.js
new file mode 100644
index 0000000..b646926
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/assets/shared/doc-tracker.js
@@ -0,0 +1,326 @@
+/**
+ * Bảng theo dõi dùng chung cho checklist và test case. Cả hai trang đọc cùng file ../tracker-data.js.
+ * Thay đổi trên trang chỉ nằm trong trình duyệt. Bấm "Sao chép thay đổi" rồi cập nhật file dữ liệu.
+ * File này chạy bằng thẻ <script> thường để mở được trực tiếp từ máy (file://).
+ */
+(() => {
+    const isStepDone = (value) => value === 'done' || value === 'na';
+    const isFailed = (item) => item.agent === 'failed' || item.tester === 'failed';
+
+    /** Chỉ case bắt buộc đã được tester xác nhận mới tính là đạt. */
+    const summarize = (data, task) => {
+        const cases = data.cases.filter((item) => item.task === task.id);
+        const required = cases.filter((item) => item.required);
+        const passed = required.filter((item) => item.tester === 'passed' && !isFailed(item)).length;
+        const total = required.length;
+        const isTicked = task.steps[data.testStep] === 'done';
+        const isStarted = task.steps.includes('done');
+        const isFinished = task.steps.every(isStepDone);
+        const isEarly = isTicked && passed < total;
+
+        let work = { color: 'none', text: 'Chưa làm' };
+        if (isEarly) {
+            work = { color: 'mid', text: 'Tick sớm' };
+        } else if (isFinished) {
+            work = { color: 'ok', text: 'Xong' };
+        } else if (isStarted) {
+            work = { color: 'mid', text: 'Đang làm' };
+        }
+
+        let test = { color: 'none', text: total === 0 ? 'Chưa có case' : 'Chưa chạy' };
+        if (required.some(isFailed)) {
+            test = { color: 'bad', text: 'Có lỗi' };
+        } else if (total > 0 && passed === total) {
+            test = { color: 'ok', text: 'Đạt' };
+        } else if (cases.some((item) => item.agent !== 'todo' || item.tester !== 'todo')) {
+            test = { color: 'mid', text: 'Chưa đủ' };
+        }
+
+        return { cases, passed, total, isEarly, work, test };
+    };
+
+    /** Thay đổi cũ tự mất khi file dữ liệu đã có giá trị khác với lúc người dùng sửa. */
+    const applyChanges = (source, changes) => {
+        const data = structuredClone(source);
+        const applied = {};
+
+        for (const [key, change] of Object.entries(changes)) {
+            const [id, field] = key.split('|');
+            const task = data.tasks.find((item) => item.id === id);
+            const owner = field === 'tester' ? data.cases.find((item) => item.id === id) : task?.steps;
+
+            if (owner && owner[field] === change.from && change.from !== change.to) {
+                owner[field] = change.to;
+                applied[key] = change;
+            }
+        }
+
+        return { data, applied };
+    };
+
+    globalThis.docTracker = { summarize, applyChanges };
+
+    const root = globalThis.document?.getElementById('tracker');
+
+    if (!root) {
+        return;
+    }
+
+    const el = (tag, props = {}, ...children) => {
+        const { attrs = {}, ...rest } = props;
+        const node = Object.assign(document.createElement(tag), rest);
+        Object.entries(attrs).forEach(([name, value]) => node.setAttribute(name, value));
+        node.append(...children);
+        return node;
+    };
+
+    const source = globalThis.TRACKER;
+
+    if (!source || !['milestones', 'steps', 'tasks', 'cases'].every((name) => Array.isArray(source[name]))) {
+        root.append(el('p', { className: 'danger', textContent: 'Không đọc được tracker-data.js. Kiểm tra file có tồn tại và đúng cú pháp.' }));
+        return;
+    }
+
+    const isCaseView = root.dataset.view === 'cases';
+    const milestoneFilter = document.getElementById('f-milestone');
+    const statusFilter = document.getElementById('f-status');
+    const hideFilter = document.getElementById('f-hide');
+    const progress = document.getElementById('progress');
+    const toc = document.getElementById('toc');
+    const storeKey = `doc-tracker:${new URL('..', location.href).pathname}`;
+    const testStates = { todo: 'Chưa chạy', passed: 'Đạt', failed: 'Lỗi', blocked: 'Không chạy được', na: 'Không áp dụng' };
+    const testColors = { passed: 'p-ok', failed: 'p-no', blocked: 'p-w' };
+    const letterOf = (index) => String.fromCharCode(65 + index);
+
+    const readStore = () => {
+        try {
+            return JSON.parse(localStorage.getItem(storeKey)) ?? {};
+        } catch {
+            return {};
+        }
+    };
+
+    let { data, applied } = applyChanges(source, readStore());
+
+    const save = () => {
+        try {
+            localStorage.setItem(storeKey, JSON.stringify(applied));
+        } catch {
+            // Trình duyệt chặn lưu trữ: thay đổi vẫn giữ tới khi đóng trang.
+        }
+    };
+
+    const change = (id, field, to) => {
+        const key = `${id}|${field}`;
+        const owner = field === 'tester' ? source.cases.find((item) => item.id === id) : source.tasks.find((item) => item.id === id).steps;
+        ({ data, applied } = applyChanges(source, { ...applied, [key]: { from: owner[field], to } }));
+        save();
+        render();
+        document.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus();
+    };
+
+    const stateOf = (task) => {
+        const summary = summarize(data, task);
+        return { ...summary, main: isCaseView ? summary.test : summary.work };
+    };
+
+    const linkToPeer = (template, id, text) => {
+        const page = document.querySelector(`nav .docs a[data-template="${template}"]`)?.getAttribute('href');
+        return page ? el('a', { href: `${page}#${id}`, textContent: text }) : text;
+    };
+
+    const renderStep = (task, value, index) => {
+        if (value === 'na') {
+            return el('td', { className: 'x', textContent: '—' });
+        }
+
+        const box = el('input', {
+            type: 'checkbox',
+            checked: value === 'done',
+            onchange: () => change(task.id, String(index), box.checked ? 'done' : 'todo'),
+            attrs: { 'aria-label': `${data.steps[index]}: ${task.name}`, 'data-key': `${task.id}|${index}` },
+        });
+        return el('td', { className: 'x' }, box);
+    };
+
+    const renderRow = (task) => {
+        const { passed, total, isEarly, main } = stateOf(task);
+        const result = el('td', {}, linkToPeer('test-cases', task.id, `${passed}/${total} đạt`));
+
+        if (isEarly) {
+            result.append(el('small', { className: 'early', textContent: 'Đã tick nhưng còn case chưa được xác nhận' }));
+        }
+
+        return el(
+            'tr',
+            { id: task.id },
+            el('td', { textContent: task.id }),
+            el('td', { textContent: task.name }),
+            ...task.steps.map((value, index) => renderStep(task, value, index)),
+            result,
+            el('td', { textContent: main.text }),
+        );
+    };
+
+    const renderTable = (tasks) => {
+        const columns = ['Mã', 'Việc', ...data.steps, 'Case bắt buộc', 'Trạng thái'];
+        const head = el('tr', {}, ...columns.map((name) => el('th', { textContent: name, scope: 'col' })));
+        const table = el('table', {}, el('thead', {}, head), el('tbody', {}, ...tasks.map(renderRow)));
+        return [el('div', { className: 'wrap' }, table)];
+    };
+
+    const renderCase = (item) => {
+        const pill = (value, who) =>
+            el('span', { className: `pill ${testColors[value] ?? 'p-mut'}`, textContent: `${who}: ${testStates[value] ?? value}` });
+        const select = el(
+            'select',
+            { className: 'ctl', attrs: { 'data-key': `${item.id}|tester` } },
+            ...['todo', 'passed', 'failed', 'blocked'].map((value) => el('option', { value, textContent: testStates[value] })),
+        );
+        select.value = item.tester;
+        select.onchange = () => change(item.id, 'tester', select.value);
+
+        const facts = [
+            ['Mức', `${item.level} · ${item.required ? 'bắt buộc' : 'không bắt buộc'}`],
+            ['Điều kiện trước', item.precondition],
+            ['Kết quả mong đợi', item.expected],
+            ['Bằng chứng', item.evidence || 'Chưa có'],
+        ].flatMap(([name, value]) => [el('dt', { textContent: name }), el('dd', { textContent: value })]);
+
+        return el(
+            'details',
+            { className: 'fix', id: item.id, open: openCases.has(item.id) },
+            el('summary', {}, `${item.id} · ${item.title} `, pill(item.agent, 'Agent'), ' ', pill(item.tester, 'Tester')),
+            el(
+                'div',
+                {},
+                el('dl', {}, ...facts),
+                el('b', { textContent: 'Các bước' }),
+                el('ol', {}, ...item.steps.map((step) => el('li', { textContent: step }))),
+                el('label', {}, 'Tester kết luận ', select),
+            ),
+        );
+    };
+
+    const renderCards = (tasks) =>
+        tasks.map((task) => {
+            const { cases, passed, total, main } = stateOf(task);
+            const color = { ok: 'p-ok', bad: 'p-no', mid: 'p-w', none: 'p-mut' }[main.color];
+            const pills = el('span', { className: 'pills' }, el('span', { className: `pill ${color}`, textContent: `${main.text} ${passed}/${total}` }));
+            const title = el('h4', {}, el('span', { className: 'scode', textContent: task.id }), linkToPeer('checklist', task.id, task.name), pills);
+            const body = cases.length > 0 ? cases.map(renderCase) : [el('p', { className: 'mut', textContent: 'Chưa có case cho việc này.' })];
+            return el('section', { className: 'qcard', id: task.id }, title, ...body);
+        });
+
+    const isShown = (task) => {
+        const { main } = stateOf(task);
+        const isMilestone = !milestoneFilter.value || task.milestone === milestoneFilter.value;
+        const isStatus = !statusFilter.value || main.text === statusFilter.value;
+        return isMilestone && isStatus && !(hideFilter.checked && main.color === 'ok');
+    };
+
+    const renderProgress = () => {
+        const states = data.tasks.map(stateOf);
+        const count = (test) => states.filter(test).length;
+        const sum = (name) => states.reduce((total, state) => total + state[name], 0);
+        const boxes = [
+            [`${count(({ main }) => main.color === 'ok')}/${states.length}`, isCaseView ? 'việc đạt đủ case' : 'việc đã xong'],
+            [`${sum('passed')}/${sum('total')}`, 'case bắt buộc đạt'],
+            [count(({ test }) => test.color === 'bad'), 'việc có case lỗi'],
+            [count(({ isEarly }) => isEarly), 'việc tick sớm'],
+        ];
+        progress.replaceChildren(...boxes.map(([value, label]) => el('div', {}, el('b', { textContent: value }), label)));
+    };
+
+    const renderToc = () => {
+        toc.querySelectorAll('.ng[data-milestone]').forEach((node) => node.remove());
+
+        data.milestones.forEach((milestone, index) => {
+            const links = data.tasks
+                .filter((task) => task.milestone === milestone.id)
+                .map((task) => {
+                    const { main } = stateOf(task);
+                    const dot = el('span', { className: `sd sd-${main.color}`, attrs: { 'aria-hidden': 'true' } });
+                    const code = el('span', { className: 'nc', textContent: task.id });
+                    return el('a', { href: `#${task.id}` }, dot, code, `${task.name} `, el('small', { textContent: main.text }));
+                });
+            const badge = el('span', { className: 'nn', textContent: letterOf(index) });
+            const head = el('a', { className: 'nh', href: `#${milestone.id}` }, badge, milestone.name);
+            toc.append(el('div', { className: 'ng', attrs: { 'data-milestone': '' } }, head, el('div', { className: 'nl' }, ...links)));
+        });
+    };
+
+    const renderPending = () => {
+        const total = Object.keys(applied).length;
+
+        if (total === 0) {
+            return [];
+        }
+
+        const list = Object.entries(applied).map(([key, { from, to }]) => {
+            const [id, field] = key.split('|');
+            return { id, field: field === 'tester' ? field : `steps[${field}]`, from, to };
+        });
+        const output = el('textarea', { className: 'ctl', readOnly: true, rows: 4, value: JSON.stringify(list, null, 2) });
+        output.setAttribute('aria-label', 'Thay đổi chưa ghi vào file');
+        const copy = el('button', { className: 'ctl', type: 'button', textContent: 'Sao chép thay đổi' });
+        copy.onclick = async () => {
+            try {
+                await navigator.clipboard.writeText(output.value);
+                copy.textContent = 'Đã sao chép';
+            } catch {
+                output.select();
+                copy.textContent = 'Nhấn Ctrl+C hoặc Cmd+C để chép';
+            }
+        };
+        const undo = el('button', { className: 'ctl', type: 'button', textContent: 'Bỏ thay đổi' });
+        undo.onclick = () => {
+            ({ data, applied } = applyChanges(source, {}));
+            save();
+            render();
+        };
+        return [el('div', { className: 'note pending' }, el('b', { textContent: `${total} thay đổi chưa ghi vào file. ` }), copy, ' ', undo, output)];
+    };
+
+    /** Giữ các case đang mở khi trang dựng lại sau mỗi thay đổi. */
+    let openCases = new Set();
+
+    function render() {
+        openCases = new Set([...root.querySelectorAll('details[open]')].map((node) => node.id));
+
+        const sections = data.milestones.flatMap((milestone, index) => {
+            const tasks = data.tasks.filter((task) => task.milestone === milestone.id && isShown(task));
+            const due = milestone.due ? el('small', { textContent: `Hạn ${milestone.due}` }) : '';
+            const title = el('h2', { className: 'part', id: milestone.id }, `${letterOf(index)}. ${milestone.name}`, due);
+            return tasks.length > 0 ? [title, ...(isCaseView ? renderCards(tasks) : renderTable(tasks))] : [];
+        });
+        const message = data.tasks.length === 0 ? 'Chưa có việc nào. Thêm việc đầu tiên vào mảng tasks trong tracker-data.js.' : 'Không có việc phù hợp với bộ lọc.';
+
+        root.replaceChildren(...renderPending(), ...(sections.length > 0 ? sections : [el('p', { className: 'note', textContent: message })]));
+        renderProgress();
+        renderToc();
+        document.dispatchEvent(new CustomEvent('sidebar:refresh'));
+    }
+
+    const clearFilters = () => {
+        milestoneFilter.value = '';
+        statusFilter.value = '';
+        hideFilter.checked = false;
+        render();
+    };
+
+    const statuses = isCaseView ? ['Chưa có case', 'Chưa chạy', 'Chưa đủ', 'Có lỗi', 'Đạt'] : ['Chưa làm', 'Đang làm', 'Tick sớm', 'Xong'];
+    milestoneFilter.append(...data.milestones.map(({ id, name }) => el('option', { value: id, textContent: name })));
+    statusFilter.append(...statuses.map((name) => el('option', { value: name, textContent: name })));
+    [milestoneFilter, statusFilter, hideFilter].forEach((control) => control.addEventListener('change', render));
+    document.getElementById('f-clear').addEventListener('click', clearFilters);
+    document.addEventListener('sidebar:open', ({ detail: id }) => {
+        const isKnown = [data.milestones, data.tasks, data.cases].some((items) => items.some((item) => item.id === id));
+
+        if (isKnown && !document.getElementById(id)) {
+            clearFilters();
+        }
+    });
+
+    render();
+})();
```

### 9. `[NEW]` `assets/agents/skills/only-one-docs/assets/tracker-data.js`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Trạng thái phải tách khỏi trang HTML.
- **Target Symbols / AST Seams**: `globalThis.TRACKER`
- **Invariants**: Dữ liệu mẫu là số giả và bị lệnh kiểm tra phát hiện.
- **Depends On**: ### 1.

> **Action**: Thêm file trạng thái mẫu.

```diff
diff --git b/assets/agents/skills/only-one-docs/assets/tracker-data.js b/assets/agents/skills/only-one-docs/assets/tracker-data.js
new file mode 100644
index 0000000..9b4d564
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/assets/tracker-data.js
@@ -0,0 +1,36 @@
+/**
+ * Trạng thái dùng chung cho checklist và test case. Đây là nguồn duy nhất, sửa ở đây rồi tải lại trang.
+ * - Mã milestone, task và case không được trùng nhau. Không dùng lại mã đã xoá.
+ * - task.steps theo đúng thứ tự của steps: 'todo', 'done' hoặc 'na' (không áp dụng).
+ * - testStep: vị trí của bước kiểm thử trong steps, tính từ 0.
+ * - case.agent và case.tester: 'todo', 'passed', 'failed' hoặc 'blocked'. case.agent nhận thêm 'na' khi chỉ người chạy được.
+ * - Agent chỉ ghi case.tester khi chép đúng kết quả tester đã gửi.
+ * - KHÔNG ghi mật khẩu, token hoặc dữ liệu thật của khách hàng.
+ */
+globalThis.TRACKER = {
+    milestones: [
+        { id: 'm1', name: '[[Ví dụ: Mốc 1]]', due: '[[Điền: dd/mm/yyyy]]' },
+        { id: 'm2', name: '[[Ví dụ: Mốc 2]]', due: '[[Điền: dd/mm/yyyy]]' },
+    ],
+    steps: ['Thiết kế', 'Code', 'Kiểm thử'],
+    testStep: 2,
+    tasks: [
+        { id: 'T-01', milestone: 'm1', name: '[[Ví dụ: Đăng nhập]]', steps: ['done', 'done', 'todo'] },
+        { id: 'T-02', milestone: 'm2', name: '[[Ví dụ: Tạo đơn hàng]]', steps: ['todo', 'todo', 'todo'] },
+    ],
+    cases: [
+        {
+            id: 'T-01-01',
+            task: 'T-01',
+            level: 1,
+            required: true,
+            title: '[[Ví dụ: Đăng nhập sai mật khẩu]]',
+            precondition: '[[Ví dụ: Có một tài khoản test đang hoạt động]]',
+            steps: ['[[Ví dụ: Nhập đúng email và sai mật khẩu]]', '[[Ví dụ: Bấm Đăng nhập]]'],
+            expected: '[[Ví dụ: Trang báo sai thông tin và không tạo phiên]]',
+            agent: 'todo',
+            tester: 'todo',
+            evidence: '',
+        },
+    ],
+};
```

### 10. `[NEW]` `assets/agents/skills/only-one-docs/assets/templates/data-pipeline.html`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Mẫu giải thích dữ liệu đi từ nguồn tới nơi dùng.
- **Target Symbols / AST Seams**: Nội dung trong `<main>`, sau `<h1>`.
- **Invariants**: Mọi chữ mẫu nằm trong `[[Điền: ]]` hoặc `[[Ví dụ: ]]`. Không có tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm mẫu `data-pipeline` đạt chuẩn ngay khi vừa tạo.

```diff
diff --git b/assets/agents/skills/only-one-docs/assets/templates/data-pipeline.html b/assets/agents/skills/only-one-docs/assets/templates/data-pipeline.html
new file mode 100644
index 0000000..3ecc585
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/assets/templates/data-pipeline.html
@@ -0,0 +1,65 @@
+<div class="role"><div><b>Trả lời câu hỏi</b>Dữ liệu chạy từ nguồn tới nơi dùng thế nào, lỗi thì xử lý ra sao?</div><div><b>Dành cho</b>Dev Backend, người vận hành pipeline</div><div><b>Không có ở đây</b>[[Điền: nội dung nằm ở tài liệu khác]]</div></div>
+<p class="source">Nguồn: [[Điền: file, commit hoặc tài liệu đã đọc]] · Cập nhật {{date}}</p>
+
+<h2 id="read" data-note="Lộ trình đọc, ký hiệu"><span class="hn">1</span>Cách đọc</h2>
+<h3 id="read-path"><span class="gno">1.1</span>Bắt đầu từ đâu</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Bạn cần</th><th scope="col">Đọc</th></tr></thead>
+<tbody>
+<tr><td>Hiểu toàn cảnh</td><td><a href="#layers">Tầng và nguồn</a></td></tr>
+<tr><td>Xử lý một lượt chạy lỗi</td><td><a href="#run-errors">Lỗi và chạy lại</a></td></tr>
+</tbody></table></div>
+<h3 id="read-sign"><span class="gno">1.2</span>Ký hiệu</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Ký hiệu</th><th scope="col">Nghĩa</th></tr></thead>
+<tbody>
+<tr><td><span class="pill p-ok">Tự động</span></td><td>Chạy theo lịch, không cần thao tác</td></tr>
+<tr><td><span class="pill p-w">Thủ công</span></td><td>Cần người bấm hoặc nạp file</td></tr>
+</tbody></table></div>
+
+<h2 id="layers" data-note="Dữ liệu đi qua những đâu"><span class="hn">2</span>Tầng và nguồn</h2>
+<h3 id="layers-map"><span class="gno">2.1</span>Toàn cảnh</h3>
+<figure><svg viewBox="0 0 1020 100" role="img" aria-label="Dữ liệu đi từ nguồn, qua lưu thô và chuẩn hoá, tới nơi dùng">
+<rect class="box" x="10" y="20" width="220" height="60" rx="8"/><text x="120" y="55">[[Ví dụ: Nguồn]]</text>
+<rect class="box" x="270" y="20" width="220" height="60" rx="8"/><text x="380" y="55">[[Ví dụ: Lưu thô]]</text>
+<path class="line" d="M230 50H264m-7 -5l7 5l-7 5"/>
+<rect class="box" x="530" y="20" width="220" height="60" rx="8"/><text x="640" y="55">[[Ví dụ: Chuẩn hoá]]</text>
+<path class="line" d="M490 50H524m-7 -5l7 5l-7 5"/>
+<rect class="box" x="790" y="20" width="220" height="60" rx="8"/><text x="900" y="55">[[Ví dụ: Nơi dùng]]</text>
+<path class="line" d="M750 50H784m-7 -5l7 5l-7 5"/>
+</svg><figcaption>Mỗi tầng chỉ đọc tầng ngay trước nó.</figcaption></figure>
+<h3 id="layers-source"><span class="gno">2.2</span>Nguồn dữ liệu</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Nguồn</th><th scope="col">Gồm</th><th scope="col">Cách nạp</th><th scope="col">Tần suất</th></tr></thead>
+<tbody>
+<tr><td>[[Ví dụ: Hệ thống bán hàng]]</td><td>[[Ví dụ: Đơn hàng, khách hàng]]</td><td><span class="pill p-ok">Tự động</span></td><td>[[Ví dụ: Mỗi giờ]]</td></tr>
+</tbody></table></div>
+
+<h2 id="run" data-note="Kích hoạt, thứ tự, lỗi"><span class="hn">3</span>Luồng xử lý</h2>
+<h3 id="run-trigger"><span class="gno">3.1</span>Kích hoạt</h3>
+<p>[[Điền: sự kiện hoặc lịch làm pipeline bắt đầu]]</p>
+<h3 id="run-order"><span class="gno">3.2</span>Thứ tự các bước</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Bước</th><th scope="col">Đọc</th><th scope="col">Ghi</th><th scope="col">Khi lỗi</th></tr></thead>
+<tbody>
+<tr><td>[[Ví dụ: Chuẩn hoá đơn hàng]]</td><td>[[Ví dụ: raw.orders]]</td><td>[[Ví dụ: core.orders]]</td><td>[[Ví dụ: Dừng lượt chạy, giữ số liệu cũ]]</td></tr>
+</tbody></table></div>
+<h3 id="run-errors"><span class="gno">3.3</span>Lỗi và chạy lại</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Dấu hiệu</th><th scope="col">Nguyên nhân</th><th scope="col">Cách xử lý</th></tr></thead>
+<tbody>
+<tr><td>[[Ví dụ: Lượt chạy dừng ở bước 1]]</td><td>[[Ví dụ: Nguồn không phản hồi]]</td><td>[[Ví dụ: Kiểm tra kết nối rồi chạy lại]]</td></tr>
+</tbody></table></div>
+
+<h2 id="tables" data-note="Từ bảng nào sang bảng nào"><span class="hn">4</span>Bảng và phép chuyển đổi</h2>
+<h3 id="tables-map"><span class="gno">4.1</span>Từng phép chuyển</h3>
+<details class="fix"><summary>[[Ví dụ: raw.orders → core.orders]]</summary><div><p>[[Điền: quy tắc lọc, gộp và tính]]</p>
+<pre><code>[[Điền: câu lệnh hoặc hàm thật trong mã nguồn]]</code></pre></div></details>
+
+<h2 id="annex" data-note="Thuật ngữ, thay đổi"><span class="hn">5</span>Phụ lục</h2>
+<h3 id="annex-log"><span class="gno">5.1</span>Lịch sử thay đổi</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Ngày</th><th scope="col">Thay đổi</th></tr></thead>
+<tbody>
+<tr><td>{{date}}</td><td>Tạo tài liệu</td></tr>
+</tbody></table></div>
```

### 11. `[NEW]` `assets/agents/skills/only-one-docs/assets/templates/api-map.html`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Mẫu nối màn hình với API và dữ liệu.
- **Target Symbols / AST Seams**: Nội dung trong `<main>`, sau `<h1>`.
- **Invariants**: Mọi chữ mẫu nằm trong `[[Điền: ]]` hoặc `[[Ví dụ: ]]`. Không có tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm mẫu `api-map` đạt chuẩn ngay khi vừa tạo.

```diff
diff --git b/assets/agents/skills/only-one-docs/assets/templates/api-map.html b/assets/agents/skills/only-one-docs/assets/templates/api-map.html
new file mode 100644
index 0000000..a024301
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/assets/templates/api-map.html
@@ -0,0 +1,51 @@
+<div class="role"><div><b>Trả lời câu hỏi</b>Mỗi màn hình gọi API nào, API tính gì, đã có chưa?</div><div><b>Dành cho</b>Dev Backend và Frontend khi làm một màn hình</div><div><b>Không có ở đây</b>[[Điền: nội dung nằm ở tài liệu khác]]</div></div>
+<p class="source">Nguồn: [[Điền: file, commit hoặc tài liệu đã đọc]] · Cập nhật {{date}}</p>
+
+<h2 id="read" data-note="Số tổng, ký hiệu, quy tắc"><span class="hn">1</span>Cách đọc</h2>
+<h3 id="read-total"><span class="gno">1.1</span>Số tổng</h3>
+<div class="kpi"><div><b>[[Điền: số]]</b>màn hình</div><div><b>[[Điền: số]]</b>endpoint</div><div><b>[[Điền: số]]</b>đã có trong code</div><div><b>[[Điền: số]]</b>còn phải làm</div></div>
+<h3 id="read-sign"><span class="gno">1.2</span>Ký hiệu</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Ký hiệu</th><th scope="col">Nghĩa</th></tr></thead>
+<tbody>
+<tr><td><span class="pill p-ok">Đã có</span></td><td>Endpoint có trong mã nguồn</td></tr>
+<tr><td><span class="pill p-no">Chưa có</span></td><td>Endpoint chưa viết</td></tr>
+<tr><td><span class="pill p-w">Thiếu dữ liệu</span></td><td>Có endpoint nhưng chưa đủ dữ liệu</td></tr>
+</tbody></table></div>
+<h3 id="read-rules"><span class="gno">1.3</span>Quy tắc chung</h3>
+<ul><li>[[Điền: quy tắc xác thực]]</li><li>[[Điền: định dạng lỗi]]</li><li>[[Điền: phân trang]]</li></ul>
+
+<h2 id="screens" data-note="Mỗi thẻ là một màn"><span class="hn">2</span>Các màn hình</h2>
+<h3 id="screens-orders"><span class="gno">2.1</span>[[Ví dụ: Đơn hàng]]</h3>
+<section class="qcard" id="screen-order-list"><h4><span class="scode">2.1.1</span>[[Ví dụ: Danh sách đơn hàng]]<span class="pills"><span class="pill p-ok">API 1/2</span></span></h4>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Khối trên màn</th><th scope="col">Endpoint</th><th scope="col">Trả về, cách tính</th><th scope="col">Đọc từ</th><th scope="col">Tình trạng</th></tr></thead>
+<tbody>
+<tr><td>[[Ví dụ: Bảng đơn hàng]]</td><td><span class="verb verb-get">GET</span> <code>[[Ví dụ: /orders]]</code></td><td>[[Ví dụ: Danh sách đơn, mới nhất trước]]</td><td>[[Ví dụ: core.orders]]</td><td><span class="pill p-ok">Đã có</span></td></tr>
+<tr><td>[[Ví dụ: Nút Huỷ đơn]]</td><td><span class="verb verb-post">POST</span> <code>[[Ví dụ: /orders/:id/cancel]]</code></td><td>[[Ví dụ: Đơn sau khi huỷ]]</td><td>[[Ví dụ: core.orders]]</td><td><span class="pill p-no">Chưa có</span></td></tr>
+</tbody></table></div>
+</section>
+
+<h2 id="matrix" data-note="Màn nào đọc bảng nào"><span class="hn">3</span>Màn hình × dữ liệu</h2>
+<h3 id="matrix-table"><span class="gno">3.1</span>Ma trận</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Màn hình</th><th scope="col">[[Ví dụ: core.orders]]</th><th scope="col">[[Ví dụ: core.customers]]</th></tr></thead>
+<tbody>
+<tr><td>[[Ví dụ: Danh sách đơn hàng]]</td><td>Đọc, ghi</td><td>Đọc</td></tr>
+</tbody></table></div>
+
+<h2 id="todo" data-note="Phần thiếu và người trả lời"><span class="hn">4</span>Việc còn chờ</h2>
+<h3 id="todo-list"><span class="gno">4.1</span>Danh sách</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Việc</th><th scope="col">Chờ ai</th><th scope="col">Ảnh hưởng</th></tr></thead>
+<tbody>
+<tr><td>[[Điền: việc còn thiếu]]</td><td>[[Điền: người hoặc nhóm]]</td><td>[[Điền: màn hoặc API bị chặn]]</td></tr>
+</tbody></table></div>
+
+<h2 id="annex" data-note="Thay đổi"><span class="hn">5</span>Phụ lục</h2>
+<h3 id="annex-log"><span class="gno">5.1</span>Lịch sử thay đổi</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Ngày</th><th scope="col">Thay đổi</th></tr></thead>
+<tbody>
+<tr><td>{{date}}</td><td>Tạo tài liệu</td></tr>
+</tbody></table></div>
```

### 12. `[NEW]` `assets/agents/skills/only-one-docs/assets/templates/data-guide.html`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Mẫu giải thích ý nghĩa và nguồn của con số.
- **Target Symbols / AST Seams**: Nội dung trong `<main>`, sau `<h1>`.
- **Invariants**: Mọi chữ mẫu nằm trong `[[Điền: ]]` hoặc `[[Ví dụ: ]]`. Không có tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm mẫu `data-guide` đạt chuẩn ngay khi vừa tạo.

```diff
diff --git b/assets/agents/skills/only-one-docs/assets/templates/data-guide.html b/assets/agents/skills/only-one-docs/assets/templates/data-guide.html
new file mode 100644
index 0000000..7842cbf
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/assets/templates/data-guide.html
@@ -0,0 +1,39 @@
+<div class="role"><div><b>Trả lời câu hỏi</b>Con số nghĩa là gì, lấy từ nguồn nào, nguồn nào được ưu tiên?</div><div><b>Dành cho</b>Dev mới vào dự án, người cần giải thích một con số</div><div><b>Không có ở đây</b>[[Điền: nội dung nằm ở tài liệu khác]]</div></div>
+<p class="source">Nguồn: [[Điền: file, commit hoặc tài liệu đã đọc]] · Cập nhật {{date}}</p>
+
+<h2 id="read" data-note="Lộ trình đọc, ký hiệu"><span class="hn">1</span>Cách đọc</h2>
+<h3 id="read-path"><span class="gno">1.1</span>Bắt đầu từ đâu</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Bạn cần</th><th scope="col">Đọc</th></tr></thead>
+<tbody>
+<tr><td>Hiểu khái niệm trước</td><td><a href="#business">Nghiệp vụ</a></td></tr>
+<tr><td>Giải thích một con số</td><td><a href="#metrics">Từ màn hình về dữ liệu</a></td></tr>
+<tr><td>Tra một cột</td><td><a href="#dictionary">Từ điển bảng</a></td></tr>
+</tbody></table></div>
+
+<h2 id="business" data-note="Khái niệm cần biết"><span class="hn">2</span>Nghiệp vụ</h2>
+<h3 id="business-terms"><span class="gno">2.1</span>Khái niệm</h3>
+<div class="cards"><div class="card"><b>[[Ví dụ: Đơn hoàn tất]]</b>[[Ví dụ: Đơn đã giao và đã thu tiền]]</div><div class="card"><b>[[Ví dụ: Doanh thu thuần]]</b>[[Ví dụ: Tổng tiền hàng trừ hoàn trả]]</div></div>
+<h3 id="business-example"><span class="gno">2.2</span>Ví dụ bằng số giả</h3>
+<p>[[Điền: một ví dụ nhỏ, đi từ dữ liệu vào tới con số cuối]]</p>
+
+<h2 id="dictionary" data-note="Từng bảng, từng cột"><span class="hn">3</span>Từ điển bảng</h2>
+<h3 id="dictionary-orders"><span class="gno">3.1</span>[[Ví dụ: core.orders]]</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Cột</th><th scope="col">Kiểu</th><th scope="col">Ý nghĩa</th><th scope="col">Lưu ý</th></tr></thead>
+<tbody>
+<tr><td>[[Ví dụ: status]]</td><td>[[Ví dụ: text]]</td><td>[[Ví dụ: Trạng thái hiện tại của đơn]]</td><td>[[Ví dụ: Chỉ nhận bốn giá trị]]</td></tr>
+</tbody></table></div>
+
+<h2 id="metrics" data-note="Truy ngược một con số"><span class="hn">4</span>Từ màn hình về dữ liệu</h2>
+<h3 id="metrics-revenue"><span class="gno">4.1</span>[[Ví dụ: Doanh thu thuần]]</h3>
+<div class="flow3"><div><b>Nguồn ghi gì</b>[[Ví dụ: Ưu tiên 1: hệ thống bán hàng]]<br>[[Ví dụ: Ưu tiên 2: file nhập tay]]</div><div><b>Hệ thống tính gì</b>[[Ví dụ: Tổng tiền hàng trừ tiền hoàn trả]]</div><div><b>Màn hình hiện gì</b>[[Ví dụ: Thẻ Doanh thu trên trang Tổng quan]]</div></div>
+<p class="note"><b>Dễ nhầm:</b> [[Điền: điều người đọc hay hiểu sai về con số này]]</p>
+
+<h2 id="annex" data-note="Câu hỏi mở, thay đổi"><span class="hn">5</span>Phụ lục</h2>
+<h3 id="annex-ask"><span class="gno">5.1</span>Câu cần hỏi</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Câu hỏi</th><th scope="col">Hỏi ai</th><th scope="col">Trả lời</th></tr></thead>
+<tbody>
+<tr><td>[[Điền: điều chưa rõ]]</td><td>[[Điền: người trả lời]]</td><td>Chưa xác định</td></tr>
+</tbody></table></div>
```

### 13. `[NEW]` `assets/agents/skills/only-one-docs/assets/templates/business-guide.html`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Mẫu giải thích nghiệp vụ cho người mới.
- **Target Symbols / AST Seams**: Nội dung trong `<main>`, sau `<h1>`.
- **Invariants**: Mọi chữ mẫu nằm trong `[[Điền: ]]` hoặc `[[Ví dụ: ]]`. Không có tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm mẫu `business-guide` đạt chuẩn ngay khi vừa tạo.

```diff
diff --git b/assets/agents/skills/only-one-docs/assets/templates/business-guide.html b/assets/agents/skills/only-one-docs/assets/templates/business-guide.html
new file mode 100644
index 0000000..7107d27
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/assets/templates/business-guide.html
@@ -0,0 +1,34 @@
+<div class="role"><div><b>Trả lời câu hỏi</b>Màn hình này giúp người dùng quyết định việc gì?</div><div><b>Dành cho</b>Người chưa biết nghiệp vụ, dev mới, tester</div><div><b>Không có ở đây</b>[[Điền: nội dung nằm ở tài liệu khác]]</div></div>
+<p class="source">Nguồn: [[Điền: file, commit hoặc tài liệu đã đọc]] · Cập nhật {{date}}</p>
+
+<h2 id="read" data-note="Nền chung cho mọi màn"><span class="hn">1</span>Cách đọc</h2>
+<p class="lead">[[Điền: một câu chuyện đời thường giống với nghiệp vụ này]]</p>
+<h3 id="read-words"><span class="gno">1.1</span>Từ dùng ở mọi màn</h3>
+<div class="cards"><div class="card"><b>[[Ví dụ: Tồn kho]]</b>[[Ví dụ: Số hàng còn trong kho]]</div><div class="card"><b>[[Ví dụ: Giữ hàng]]</b>[[Ví dụ: Hàng đã có người đặt, chưa giao]]</div></div>
+<h3 id="read-map"><span class="gno">1.2</span>Màn nào nối màn nào</h3>
+<figure><svg viewBox="0 0 760 100" role="img" aria-label="Người dùng đi từ đặt hàng, qua giữ hàng, tới giao hàng">
+<rect class="box" x="10" y="20" width="220" height="60" rx="8"/><text x="120" y="55">[[Ví dụ: Đặt hàng]]</text>
+<rect class="box" x="270" y="20" width="220" height="60" rx="8"/><text x="380" y="55">[[Ví dụ: Giữ hàng]]</text>
+<path class="line" d="M230 50H264m-7 -5l7 5l-7 5"/>
+<rect class="box" x="530" y="20" width="220" height="60" rx="8"/><text x="640" y="55">[[Ví dụ: Giao hàng]]</text>
+<path class="line" d="M490 50H524m-7 -5l7 5l-7 5"/>
+</svg><figcaption>Mũi tên là thứ tự công việc của người dùng.</figcaption></figure>
+
+<h2 id="screens" data-note="Mỗi màn một câu hỏi"><span class="hn">2</span>Các màn hình</h2>
+<h3 id="screens-stock"><span class="gno">2.1</span>[[Ví dụ: Màn Tồn kho]]</h3>
+<section class="qcard" id="screen-stock"><h4>[[Ví dụ: Còn đủ hàng để bán không?]]</h4>
+<p><b>Nhìn màn trong 1 phút:</b> [[Điền: nhìn chỗ nào trước, số nào quan trọng nhất]]</p>
+<p><b>Điều cần hiểu:</b> [[Điền: một ý nghiệp vụ mà màn hình không tự giải thích]]</p>
+<p><b>Hệ thống còn thiếu gì:</b> [[Điền: phần chưa có, hoặc ghi Không có]]</p>
+<div class="tip"><b>Tự kiểm tra:</b> [[Điền: một thao tác và con số phải ra]]</div>
+</section>
+
+<h2 id="lookup" data-note="Không cần đọc lần đầu"><span class="hn">3</span>Tra cứu khi cần</h2>
+<h3 id="lookup-rules"><span class="gno">3.1</span>Quy tắc luôn phải đúng</h3>
+<ul><li>[[Điền: quy tắc nghiệp vụ]]</li></ul>
+<h3 id="lookup-edge"><span class="gno">3.2</span>Tình huống dễ sai</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Tình huống</th><th scope="col">Kết quả đúng</th><th scope="col">Vì sao</th></tr></thead>
+<tbody>
+<tr><td>[[Ví dụ: Đặt hàng khi vừa hết tồn kho]]</td><td>[[Ví dụ: Hệ thống từ chối đơn]]</td><td>[[Ví dụ: Không bán hàng không có]]</td></tr>
+</tbody></table></div>
```

### 14. `[NEW]` `assets/agents/skills/only-one-docs/assets/templates/step-guide.html`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Mẫu hướng dẫn thao tác và xử lý sự cố.
- **Target Symbols / AST Seams**: Nội dung trong `<main>`, sau `<h1>`.
- **Invariants**: Mọi chữ mẫu nằm trong `[[Điền: ]]` hoặc `[[Ví dụ: ]]`. Không có tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm mẫu `step-guide` đạt chuẩn ngay khi vừa tạo.

```diff
diff --git b/assets/agents/skills/only-one-docs/assets/templates/step-guide.html b/assets/agents/skills/only-one-docs/assets/templates/step-guide.html
new file mode 100644
index 0000000..b12ffd5
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/assets/templates/step-guide.html
@@ -0,0 +1,38 @@
+<div class="role"><div><b>Trả lời câu hỏi</b>[[Điền: người đọc làm xong được việc gì]]</div><div><b>Dành cho</b>[[Điền: ai làm được, cần quyền gì]]</div><div><b>Không có ở đây</b>[[Điền: nội dung nằm ở tài liệu khác]]</div></div>
+<p class="source">Nguồn: [[Điền: file, commit hoặc tài liệu đã đọc]] · Cập nhật {{date}}</p>
+
+<h2 id="read" data-note="Chuẩn bị, các từ hay gặp"><span class="hn">1</span>Cách đọc</h2>
+<h3 id="read-ready"><span class="gno">1.1</span>Cần có trước khi bắt đầu</h3>
+<ul><li>[[Điền: tài khoản, quyền hoặc công cụ]]</li></ul>
+<h3 id="read-map"><span class="gno">1.2</span>Toàn cảnh</h3>
+<figure><svg viewBox="0 0 760 100" role="img" aria-label="Công việc đi từ chuẩn bị, qua thực hiện, tới kiểm tra">
+<rect class="box" x="10" y="20" width="220" height="60" rx="8"/><text x="120" y="55">[[Ví dụ: Chuẩn bị]]</text>
+<rect class="box" x="270" y="20" width="220" height="60" rx="8"/><text x="380" y="55">[[Ví dụ: Thực hiện]]</text>
+<path class="line" d="M230 50H264m-7 -5l7 5l-7 5"/>
+<rect class="box" x="530" y="20" width="220" height="60" rx="8"/><text x="640" y="55">[[Ví dụ: Kiểm tra]]</text>
+<path class="line" d="M490 50H524m-7 -5l7 5l-7 5"/>
+</svg><figcaption>Làm theo thứ tự từ trái sang phải.</figcaption></figure>
+<h3 id="read-words"><span class="gno">1.3</span>Các từ hay gặp</h3>
+<dl><dt>[[Ví dụ: Bản dựng]]</dt><dd>[[Ví dụ: Gói code đã sẵn sàng để chạy]]</dd></dl>
+
+<h2 id="setup" data-note="Chỉ làm một lần, theo thứ tự"><span class="hn">2</span>Làm lần đầu</h2>
+<h3 id="setup-first"><span class="gno">2.1</span>[[Ví dụ: Tạo môi trường]]</h3>
+<p class="mut">Mục tiêu: [[Điền: kết quả của bước này]]</p>
+<ol class="st"><li>[[Điền: một thao tác, ghi rõ tên nút hoặc lệnh]]</li><li>[[Điền: thao tác tiếp theo]]</li></ol>
+<p class="done"><b>Xong khi:</b> [[Điền: dấu hiệu nhìn thấy được]]</p>
+
+<h2 id="daily" data-note="Các thao tác lặp lại"><span class="hn">3</span>Việc hằng ngày</h2>
+<h3 id="daily-update"><span class="gno">3.1</span>[[Ví dụ: Cập nhật bản mới]]</h3>
+<ol class="st"><li>[[Điền: thao tác]]</li></ol>
+<p class="done"><b>Xong khi:</b> [[Điền: dấu hiệu nhìn thấy được]]</p>
+<h3 id="daily-rollback"><span class="gno">3.2</span>Quay về bản trước</h3>
+<p class="danger"><b>Trước khi làm:</b> [[Điền: dữ liệu nào có thể mất]]</p>
+<ol class="st"><li>[[Điền: thao tác]]</li></ol>
+
+<h2 id="trouble" data-note="Chọn đúng triệu chứng"><span class="hn">4</span>Xử lý sự cố</h2>
+<h3 id="trouble-list"><span class="gno">4.1</span>Triệu chứng</h3>
+<details class="fix"><summary>[[Ví dụ: Trang báo lỗi 502]]</summary><div><p><b>Vì sao:</b> [[Điền: nguyên nhân]]</p><ol><li>[[Điền: cách sửa]]</li></ol></div></details>
+
+<h2 id="refs" data-note="Nguồn chính thức"><span class="hn">5</span>Tài liệu tham khảo</h2>
+<h3 id="refs-list"><span class="gno">5.1</span>Danh sách</h3>
+<ul><li>[[Điền: tên và link tài liệu chính thức]]</li></ul>
```

### 15. `[NEW]` `assets/agents/skills/only-one-docs/assets/templates/audit.html`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Mẫu đối soát bản đang chạy với bản chuẩn.
- **Target Symbols / AST Seams**: Nội dung trong `<main>`, sau `<h1>`.
- **Invariants**: Mọi chữ mẫu nằm trong `[[Điền: ]]` hoặc `[[Ví dụ: ]]`. Không có tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm mẫu `audit` đạt chuẩn ngay khi vừa tạo.

```diff
diff --git b/assets/agents/skills/only-one-docs/assets/templates/audit.html b/assets/agents/skills/only-one-docs/assets/templates/audit.html
new file mode 100644
index 0000000..ae18155
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/assets/templates/audit.html
@@ -0,0 +1,42 @@
+<div class="role"><div><b>Trả lời câu hỏi</b>Bản đang chạy khác bản chuẩn ở đâu, khác biệt nào cần sửa?</div><div><b>Dành cho</b>Dev, designer, người duyệt</div><div><b>Không có ở đây</b>[[Điền: phạm vi không đối soát]]</div></div>
+<p class="source">Nguồn: [[Điền: file, commit hoặc tài liệu đã đọc]] · Cập nhật {{date}}</p>
+
+<h2 id="read" data-note="Số tổng, nhãn, phạm vi"><span class="hn">1</span>Cách đọc</h2>
+<h3 id="read-total"><span class="gno">1.1</span>Số tổng</h3>
+<div class="kpi"><div><b>[[Điền: số]]</b>khu vực đã so</div><div><b>[[Điền: số]]</b>lỗi còn mở</div><div><b>[[Điền: số]]</b>đã sửa</div><div><b>[[Điền: số]]</b>cố ý khác</div></div>
+<h3 id="read-sign"><span class="gno">1.2</span>Nhãn và mức độ</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Nhãn</th><th scope="col">Nghĩa</th></tr></thead>
+<tbody>
+<tr><td><span class="pill p-no">Lỗi</span></td><td>Khác bản chuẩn và cần sửa</td></tr>
+<tr><td><span class="pill p-ok">Đã sửa</span></td><td>Đã khớp bản chuẩn</td></tr>
+<tr><td><span class="pill p-w">Cố ý khác</span></td><td>Đã có người duyệt khác biệt</td></tr>
+<tr><td><span class="pill p-mut">Chưa rà</span></td><td>Chưa có kết luận</td></tr>
+<tr><td>Cao, vừa, thấp</td><td>Sai luồng chính; lệch cấu trúc; chi tiết nhỏ</td></tr>
+</tbody></table></div>
+<h3 id="read-scope"><span class="gno">1.3</span>Phạm vi và cách so</h3>
+<p>[[Điền: bản chuẩn, bản đang chạy, môi trường và cách so]]</p>
+
+<h2 id="areas" data-note="Mỗi thẻ là một khu vực"><span class="hn">2</span>Theo khu vực</h2>
+<h3 id="areas-main"><span class="gno">2.1</span>[[Ví dụ: Trang Tổng quan]]</h3>
+<section class="qcard" id="area-overview"><h4>[[Ví dụ: Khối số liệu]]<span class="pills"><span class="pill p-no">Lỗi 1</span></span></h4>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Chỗ khác</th><th scope="col">Bản chuẩn</th><th scope="col">Bản đang chạy</th><th scope="col">Nhãn</th><th scope="col">Mức độ</th><th scope="col">Bằng chứng</th></tr></thead>
+<tbody>
+<tr><td>[[Ví dụ: Tiêu đề cột]]</td><td>[[Ví dụ: Ghi ngày cụ thể]]</td><td>[[Ví dụ: Ghi Kỳ này]]</td><td><span class="pill p-no">Lỗi</span></td><td>Thấp</td><td>[[Điền: ảnh hoặc file và dòng]]</td></tr>
+</tbody></table></div>
+</section>
+
+<h2 id="summary" data-note="Độ phủ, việc cần làm"><span class="hn">3</span>Tổng hợp</h2>
+<h3 id="summary-matrix"><span class="gno">3.1</span>Độ phủ</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Khu vực</th><th scope="col">Đã so</th><th scope="col">Lỗi mở</th><th scope="col">Cố ý khác</th></tr></thead>
+<tbody>
+<tr><td>[[Ví dụ: Trang Tổng quan]]</td><td>Có</td><td>1</td><td>0</td></tr>
+</tbody></table></div>
+<h3 id="summary-todo"><span class="gno">3.2</span>Việc cần làm</h3>
+<div class="wrap"><table>
+<thead><tr><th scope="col">Ưu tiên</th><th scope="col">Việc</th><th scope="col">Khu vực</th></tr></thead>
+<tbody>
+<tr><td>[[Điền: 1, 2, 3]]</td><td>[[Điền: việc cần sửa]]</td><td>[[Ví dụ: Trang Tổng quan]]</td></tr>
+</tbody></table></div>
```

### 16. `[NEW]` `assets/agents/skills/only-one-docs/assets/templates/checklist.html`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Mẫu theo dõi việc qua từng bước.
- **Target Symbols / AST Seams**: Nội dung trong `<main>`, sau `<h1>`.
- **Invariants**: Mọi chữ mẫu nằm trong `[[Điền: ]]` hoặc `[[Ví dụ: ]]`. Không có tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm mẫu `checklist` đạt chuẩn ngay khi vừa tạo.

```diff
diff --git b/assets/agents/skills/only-one-docs/assets/templates/checklist.html b/assets/agents/skills/only-one-docs/assets/templates/checklist.html
new file mode 100644
index 0000000..80bb720
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/assets/templates/checklist.html
@@ -0,0 +1,15 @@
+<p class="source">Nguồn: [[Điền: kế hoạch hoặc danh sách việc]] · Cập nhật {{date}}</p>
+<p>[[Điền: phạm vi của danh sách việc]]</p>
+<div id="progress" class="kpi" aria-live="polite"></div>
+
+<h2 id="rules" data-note="Cách tick, cách cập nhật"><span class="hn">i</span>Quy ước</h2>
+<ul><li>Mỗi việc đi qua các bước theo thứ tự cột. Dấu — là bước không áp dụng.</li><li>Chỉ tick bước kiểm thử khi tester đã xác nhận mọi case bắt buộc.</li><li>Thay đổi trên trang chỉ nằm trong trình duyệt. Bấm <b>Sao chép thay đổi</b> và gửi cho người cập nhật file.</li></ul>
+
+<div class="filters">
+<label>Mốc<select class="ctl" id="f-milestone"><option value="">Tất cả mốc</option></select></label>
+<label>Trạng thái<select class="ctl" id="f-status"><option value="">Tất cả trạng thái</option></select></label>
+<label class="chk"><input type="checkbox" id="f-hide"> Ẩn việc xong</label>
+<button class="ctl" type="button" id="f-clear">Bỏ lọc</button>
+</div>
+<div id="tracker" data-view="checklist"></div>
+<noscript><p class="note">Bảng cần JavaScript. Khi tắt script, đọc trạng thái trong <code>../tracker-data.js</code>.</p></noscript>
```

### 17. `[NEW]` `assets/agents/skills/only-one-docs/assets/templates/test-cases.html`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Mẫu theo dõi test case và kết luận của tester.
- **Target Symbols / AST Seams**: Nội dung trong `<main>`, sau `<h1>`.
- **Invariants**: Mọi chữ mẫu nằm trong `[[Điền: ]]` hoặc `[[Ví dụ: ]]`. Không có tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm mẫu `test-cases` đạt chuẩn ngay khi vừa tạo.

```diff
diff --git b/assets/agents/skills/only-one-docs/assets/templates/test-cases.html b/assets/agents/skills/only-one-docs/assets/templates/test-cases.html
new file mode 100644
index 0000000..8f9a343
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/assets/templates/test-cases.html
@@ -0,0 +1,15 @@
+<p class="source">Nguồn: [[Điền: kế hoạch hoặc danh sách việc]] · Cập nhật {{date}}</p>
+<p>[[Điền: phạm vi của bộ test case]]</p>
+<div id="progress" class="kpi" aria-live="polite"></div>
+
+<h2 id="rules" data-note="Mức, người kết luận"><span class="hn">i</span>Quy ước</h2>
+<ul><li><b>Mức 1</b> là chạy đúng luồng và đúng lỗi. <b>Mức 2</b> là số liệu khớp đáp án đã duyệt.</li><li>Agent chạy trước và ghi bằng chứng. Tester kết luận.</li><li>Một việc đạt khi tester đã xác nhận mọi case bắt buộc.</li><li>Không sửa kết quả mong đợi để case đạt.</li></ul>
+
+<div class="filters">
+<label>Mốc<select class="ctl" id="f-milestone"><option value="">Tất cả mốc</option></select></label>
+<label>Trạng thái<select class="ctl" id="f-status"><option value="">Tất cả trạng thái</option></select></label>
+<label class="chk"><input type="checkbox" id="f-hide"> Ẩn việc xong</label>
+<button class="ctl" type="button" id="f-clear">Bỏ lọc</button>
+</div>
+<div id="tracker" data-view="cases"></div>
+<noscript><p class="note">Bảng cần JavaScript. Khi tắt script, đọc trạng thái trong <code>../tracker-data.js</code>.</p></noscript>
```

### 18. `[NEW]` `assets/agents/skills/only-one-docs/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Agent cần quy trình tạo, kiểm tra và sửa tài liệu.
- **Target Symbols / AST Seams**: `Templates`, `Step-by-Step Protocol`, `Guardrails`
- **Invariants**: Đạt `lint-skill.ts` và có quy tắc trả lời tiếng Việt.
- **Depends On**: ### 4.

> **Action**: Thêm hướng dẫn chính của skill.

```diff
diff --git b/assets/agents/skills/only-one-docs/SKILL.md b/assets/agents/skills/only-one-docs/SKILL.md
new file mode 100644
index 0000000..613b05e
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/SKILL.md
@@ -0,0 +1,99 @@
+---
+name: only-one-docs
+description: Use when creating a project document as an offline HTML page from a ready template (data pipeline, API map, data guide, business guide, step guide, audit, checklist, test cases), or when checking and fixing existing docs against the system-design and projects standards.
+---
+
+# Only-One Docs (Standard Document Kit)
+
+## Overview
+
+This skill creates HTML documents that open directly from disk, without a server or a network. All documents share one sidebar. Two standards define the page content: `system-design` for reading, and `projects` for tracking.
+
+## Input
+
+```text
+/only-one-docs <what the document must explain>
+/only-one-docs check [docs folder]
+/only-one-docs fix <document or docs folder>
+```
+
+## Role
+
+- **Persona**: Technical writer who reports only what the sources prove.
+- **Allowed**: Read source code and documents. Create and edit files in the docs folder.
+- **Forbidden**: Edit source code, tests, or configs. Publish documents to an external service.
+
+## Available Scripts
+
+- **`scripts/docs-kit.ts`**: Creates pages, checks them, and finds content lost during a conversion. It needs only Node.js and `tsx`.
+  ```bash
+  npx tsx assets/agents/skills/only-one-docs/scripts/docs-kit.ts new --template <template> --slug <slug> --title "<title>" --project "<project>" [--docs docs]
+  npx tsx assets/agents/skills/only-one-docs/scripts/docs-kit.ts check [--docs docs] [--fix] [--update-shared]
+  npx tsx assets/agents/skills/only-one-docs/scripts/docs-kit.ts compare --before <saved page> --after <new page>
+  ```
+
+## Templates
+
+| Template | Standard | Use when the reader asks |
+| :--- | :--- | :--- |
+| `data-pipeline` | `system-design` | How does data move from the source to its destination? |
+| `api-map` | `system-design` | Which API does each screen call, and does it exist? |
+| `data-guide` | `system-design` | What does this number mean, and where does it come from? |
+| `business-guide` | `system-design` | What decision does this screen support? |
+| `step-guide` | `system-design` | How do I do this task or fix this failure? |
+| `audit` | `system-design` | Where does the current version differ from the reference? |
+| `checklist` | `projects` | Which work is done? |
+| `test-cases` | `projects` | Which cases passed, and who confirmed them? |
+
+## Select the Flow
+
+| Request | Flow |
+| :--- | :--- |
+| Create a document | Follow the protocol below |
+| `check` | Run `check`, then show one table: `Tài liệu \| Thiếu gì \| Cách sửa`. Change nothing |
+| `fix` | Read [references/fix-existing.md](references/fix-existing.md) and follow it |
+
+After a `check` with structure issues, offer the `fix` flow in one sentence.
+
+## Step-by-Step Protocol
+
+### Step 1 — Choose the Template
+
+1. Before the first reply, read and activate `i-have-adhd`.
+2. Propose one template, the title, the slug, and the project name. Ask the user to confirm them.
+3. If no template fits, say so and name the closest one. Do not invent a ninth layout.
+4. Read only the reference of the chosen standard:
+   - [references/system-design.md](references/system-design.md)
+   - [references/projects.md](references/projects.md)
+
+### Step 2 — Create the Page
+
+1. Run `new` once. The script selects the next number and adds the page to each sidebar in the group.
+2. If the script reports changed shared files, show the difference to the user. Add `--update-shared` only after approval.
+
+### Step 3 — Write the Content
+
+1. Read the real sources first. Replace each `[[Điền: ...]]` and `[[Ví dụ: ...]]` marker.
+2. Write `Chưa xác định` when a source does not give the answer. Never guess a number.
+3. Remove a section that does not apply, then renumber the remaining headings.
+4. Do not edit the `<nav>` block. The script builds it from the headings.
+
+### Step 4 — Check
+
+1. Run `check --fix`. It rebuilds sidebars and reports all other problems.
+2. Correct each issue, then run the command again until `ok` is `true`.
+3. Open the page in a browser when a browser tool is available. Test the search box and one sidebar link.
+
+### Step 5 — Report
+
+Reply in Vietnamese with the page link, the sources used, and each `Chưa xác định` item. Ask the user to review the content.
+
+## Guardrails
+
+- **NEVER_DO**: Put passwords, tokens, or real customer data in a document.
+- **NEVER_DO**: Overwrite an existing document or a changed shared file without approval.
+- **NEVER_DO**: Convert an existing document before the user approves the proposal and a copy exists.
+- **NEVER_DO**: Record a tester result that a tester did not send.
+- **MUST_DO**: Keep images in the folder of the document that uses them.
+- **MUST_DO**: State the sources and the update date at the top of each page.
+- **Mandatory Vietnamese Output**: Write documents and replies in Vietnamese, unless the user selects another language. Keep symbols, paths, and commands in English.
```

### 19. `[NEW]` `assets/agents/skills/only-one-docs/references/system-design.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Chuẩn cho tài liệu để đọc, chỉ nạp khi cần.
- **Target Symbols / AST Seams**: `Required Structure`, `Building Blocks`
- **Invariants**: Khớp với các tiêu chí mà `checkDocs` kiểm tra.
- **Depends On**: ### 4.

> **Action**: Thêm chuẩn `system-design`.

```diff
diff --git b/assets/agents/skills/only-one-docs/references/system-design.md b/assets/agents/skills/only-one-docs/references/system-design.md
new file mode 100644
index 0000000..25d6ae6
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/references/system-design.md
@@ -0,0 +1,36 @@
+# Standard: system-design
+
+Use this standard for documents that people read to understand a system or to follow a procedure.
+
+## Required Structure
+
+| Part | Rule |
+| :--- | :--- |
+| Folder | `docs/system-design/NN-<slug>/index.html`, with images in the same folder |
+| Title | `NN · <title>` in both `<title>` and `<h1>` |
+| Role box | `.role` with three cells: Trả lời câu hỏi, Dành cho, Không có ở đây |
+| Source line | `<p class="source">` with the sources and the date |
+| First section | `Cách đọc` |
+| Headings | `h2` uses `<span class="hn">1</span>`; `h3` uses `<span class="gno">1.1</span>`; each has an `id` |
+| Sidebar note | Optional `data-note` on `h2`, at most six words |
+| Table | Inside `<div class="wrap">` |
+| Diagram | Inline `<svg role="img" aria-label="...">` inside `<figure>` |
+
+## Building Blocks
+
+| Block | Class | Use for |
+| :--- | :--- | :--- |
+| Card with a code | `.qcard` + `.scode` | One screen, area, or step |
+| Status label | `.pill` + `.p-ok`, `.p-w`, `.p-no`, `.p-mut` | A state; always include text |
+| HTTP method | `.verb` + `.verb-get`, `.verb-post`, `.verb-put`, `.verb-delete` | An endpoint |
+| Collapsed detail | `<details class="fix">` | SQL, a symptom, or optional depth |
+| Three columns | `.flow3` | Source, calculation, and display |
+| Message | `.note`, `.tip`, `.done`, `.danger` | Common mistake, self-check, finish signal, data loss |
+
+## Content Rules
+
+- Answer one main question in each document. Link to another document for a different question.
+- Put page-specific CSS in one `<style>` element in that page. Do not edit the shared CSS for one page.
+- Escape `<`, `>`, and `&` in code samples.
+- Use small invented numbers in examples, and identify them as invented.
+- Give evidence for each audit finding: an image, or a file and line.
```

### 20. `[NEW]` `assets/agents/skills/only-one-docs/references/projects.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Chuẩn cho trang theo dõi, chỉ nạp khi cần.
- **Target Symbols / AST Seams**: `Status File`, `Status Rules`
- **Invariants**: Khớp với cách `doc-tracker.js` tính trạng thái.
- **Depends On**: ### 8.

> **Action**: Thêm chuẩn `projects`.

```diff
diff --git b/assets/agents/skills/only-one-docs/references/projects.md b/assets/agents/skills/only-one-docs/references/projects.md
new file mode 100644
index 0000000..5fedbeb
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/references/projects.md
@@ -0,0 +1,43 @@
+# Standard: projects
+
+Use this standard for pages that people use to track work. The checklist and the test cases read one status file.
+
+## Required Structure
+
+| Part | Rule |
+| :--- | :--- |
+| Folder | `docs/projects/NN-<slug>/index.html` |
+| Title | `NN · <title>` in both `<title>` and `<h1>` |
+| Source line | `<p class="source">` with the sources and the date |
+| Opening | Progress totals, then `Quy ước` |
+| Filters | Milestone, status, hide finished work, and clear |
+| Groups | Milestones `A`, `B`, `C`, built from the status file |
+
+## Status File
+
+`docs/projects/tracker-data.js` is the only place for status. Edit this file, not the HTML.
+
+| Field | Rule |
+| :--- | :--- |
+| `id` | Unique across milestones, tasks, and cases; never reuse a deleted id |
+| `tasks[].steps` | Same order as `steps`: `todo`, `done`, or `na` |
+| `testStep` | Index of the test step, from 0 |
+| `cases[].level` | 1: correct flow and errors. 2: numbers match an approved answer |
+| `cases[].agent` | `todo`, `passed`, `failed`, `blocked`, or `na` when only a person can run it |
+| `cases[].tester` | `todo`, `passed`, `failed`, or `blocked` |
+| `cases[].evidence` | Image path, command result, or response with secrets removed |
+
+## Status Rules
+
+- A task passes when a tester confirmed each required case and no run failed.
+- A ticked test step with unconfirmed required cases shows `Tick sớm`.
+- An agent never changes `expected` to make a case pass.
+- After a code change, set the affected `agent` and `tester` values to `todo`.
+
+## Apply Changes from the Page
+
+Changes on the page stay in that browser. The user selects `Sao chép thay đổi` and sends the JSON.
+
+1. Find each `id` and `field` in the status file.
+2. Compare the current value with `from`. If they differ, ask the user before you write.
+3. Write `to`, then ask the user to reload the page.
```

### 21. `[NEW]` `assets/agents/skills/only-one-docs/references/fix-existing.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Tài liệu cũ cần quy trình chuyển sang chuẩn mà không mất nội dung.
- **Target Symbols / AST Seams**: `Propose and Stop`, `Save the Original`, `Verify`
- **Invariants**: Không sửa trước khi người dùng duyệt và có bản sao.
- **Depends On**: ### 4.

> **Action**: Thêm luồng sửa tài liệu đang có.

```diff
diff --git b/assets/agents/skills/only-one-docs/references/fix-existing.md b/assets/agents/skills/only-one-docs/references/fix-existing.md
new file mode 100644
index 0000000..41f7e38
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/references/fix-existing.md
@@ -0,0 +1,54 @@
+# Fix an Existing Document
+
+Use this flow for a page that does not meet its standard. The goal is a new frame around the same content.
+
+## 1. Inspect
+
+1. Run `check` on the docs folder. Do not add `--fix` yet.
+2. Read the page and its local CSS, scripts, and data files.
+3. Select the standard by purpose: `system-design` for reading, `projects` for tracking.
+
+## 2. Propose and Stop
+
+Show this report in Vietnamese, one row for each document:
+
+`Tài liệu | Chuẩn và mẫu | Phần thiếu | Sẽ đổi | Cần bạn cung cấp`
+
+- List each missing fact, such as the reader or the source. Do not invent it.
+- State any behavior that the new page will not keep, such as saved ticks or copy buttons.
+- STOP and wait for explicit approval. The user can approve some documents and reject others.
+
+## 3. Save the Original
+
+1. Copy the page and its data files to a temporary folder outside the docs folder.
+2. Give the user the full path of this copy. The docs folder may not be in Git.
+3. Keep the copy until the user accepts the result.
+
+## 4. Convert One Document at a Time
+
+1. Keep the folder name, each content `id`, and each link target. Other pages may point to them.
+2. Add `doc-template` and `doc-project` meta tags. Copy the frame from `assets/page.html`.
+3. Link `doc-kit.css` and `doc-sidebar.js`. Remove only the old sidebar script.
+4. Move the old CSS rules that the content still needs into one `<style>` element in the page.
+5. Leave an empty `<nav></nav>`. The script fills it from the headings.
+6. Add the missing parts of the standard. Do not rewrite sentences that are already correct.
+7. If the shared files do not exist, run `check --update-shared`. If they exist and differ, ask first.
+8. Leave the old shared CSS and scripts in place while another page uses them.
+
+For a `projects` page, also do these steps:
+
+1. Ask the user for ticks that exist only in the browser. The file does not contain them.
+2. Move each task and case to `tracker-data.js` with its original id. Copy each tester result exactly.
+3. Report the number of tasks and cases before and after. The numbers must match.
+4. If `tracker-data.js` already exists, add only missing records. Ask about each conflicting record.
+
+## 5. Verify
+
+1. Run `check --fix`, then correct the remaining issues of this document.
+2. Run `compare` with the saved copy as `--before` and the new page as `--after`.
+3. Restore each item under `lost`, or explain why it changed. A new heading number is a valid reason.
+4. Open the page in a browser when a browser tool is available. Compare it with the saved copy.
+
+## 6. Report
+
+Reply in Vietnamese with the issues fixed, the issues left, each accepted loss, and the path of the saved copy.
```

### 22. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Danh mục skill là nguồn duy nhất khi cài.
- **Target Symbols / AST Seams**: `SKILLS`
- **Invariants**: Tên khớp thư mục và `name` trong `SKILL.md`.
- **Depends On**: ### 18.

> **Action**: Đăng ký skill `only-one-docs`.

```diff
diff --git a/assets/agents/skills/index.ts b/assets/agents/skills/index.ts
index 5bc6c50..159671f 100644
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -379,6 +379,14 @@ export const SKILLS: SkillManifest[] = [
         description: 'Save skill bugs, improvements, ESLint rule ideas, and trending skills from any project for /only-one-evolve.',
         sourceType: 'local',
     },
+    {
+        name: 'only-one-docs',
+        version: '0.0.1',
+        description:
+            'Create, check, and fix offline HTML documents from 8 ready templates under two standards (system-design, projects) with one shared sidebar.',
+        sourceType: 'local',
+        requiredSkills: ['i-have-adhd'],
+    },
     {
         name: 'only-one-flash',
         version: '0.0.4',
```

### 23. `[MODIFY]` `assets/agents/combos/index.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Combo `only-one-setup` cài mọi skill dùng chung.
- **Target Symbols / AST Seams**: `COMBOS`
- **Invariants**: Chỉ tăng version của combo này.
- **Depends On**: ### 2, ### 3, ### 22.

> **Action**: Thêm skill vào combo và tăng version.

```diff
diff --git a/assets/agents/combos/index.ts b/assets/agents/combos/index.ts
index b31000b..1e123b5 100644
--- a/assets/agents/combos/index.ts
+++ b/assets/agents/combos/index.ts
@@ -26,7 +26,7 @@ export const COMBOS: ComboManifest[] = [
     },
     {
         id: 'only-one-setup',
-        version: '0.0.33',
+        version: '0.0.34',
         name: 'Only One Universal Setup',
         description:
             'Stack-agnostic end-to-end SDLC and MCP toolkit: Ideation, dual-layer planning, quality gates, security, testing, review, and PR automation',
@@ -87,6 +87,7 @@ export const COMBOS: ComboManifest[] = [
             'only-one-conflict',
             'only-one-clean',
             'only-one-note',
+            'only-one-docs',
             'only-one-pr-git',
             'only-one-publish',
             'only-one-setup',
```

### 24. `[MODIFY]` `assets/agents/skills/README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Test parity yêu cầu mỗi skill có một dòng trong bảng.
- **Target Symbols / AST Seams**: Mục `2.2 Bảo trì tri thức`
- **Invariants**: Không ghi version trong README.
- **Depends On**: ### 22.

> **Action**: Thêm một dòng cho skill mới.

```diff
diff --git a/assets/agents/skills/README.md b/assets/agents/skills/README.md
index 6dd8cc9..8f4f5a1 100644
--- a/assets/agents/skills/README.md
+++ b/assets/agents/skills/README.md
@@ -48,6 +48,7 @@ assets/agents/skills/
 | :--- | :--- |
 | [`only-one-clean`](only-one-clean/SKILL.md) | Gộp tài liệu task đã xong vào archives và dọn task cũ |
 | [`only-one-note`](only-one-note/SKILL.md) | Lưu ý tưởng hoặc lỗi skill vào `~/.only-one/notes` |
+| [`only-one-docs`](only-one-docs/SKILL.md) | Tạo, kiểm tra và sửa tài liệu HTML theo 8 mẫu, hai chuẩn và một sidebar chung |
 
 ### 2.3 Cài đặt và kiểm tra môi trường
 
```

### 25. `[MODIFY]` `README.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: README gốc liệt kê các skill người dùng gọi được.
- **Target Symbols / AST Seams**: `Agent-First Skills`
- **Invariants**: Chỉ thêm một dòng.
- **Depends On**: ### 22.

> **Action**: Giới thiệu `/only-one-docs`.

```diff
diff --git a/README.md b/README.md
index 474c232..52a960a 100644
--- a/README.md
+++ b/README.md
@@ -38,6 +38,7 @@ After bootstrapping once with `only-one setup`, manage your workspace directly i
 - **`/only-one-doctor`**: Run read-only health & security audits (redacted secret scan, skills drift, 15 hooks, archive lint) and apply approved fixes.
 - **SDLC Workflow Skills**: `/only-one-idea`, `/only-one-plan`, `/only-one-apply`, `/only-one-debug`, `/only-one-review`, `/only-one-flash`, `/only-one-clean`, `/only-one-pr-git`, `/only-one-publish`.
 - **`/only-one-note`**: Save a skill bug, improvement, ESLint rule idea, or trending skill from any project to `~/.only-one/notes/`.
+- **`/only-one-docs`**: Create an offline HTML document from 8 ready templates, or check and fix existing documents against the `system-design` and `projects` standards.
 - **`/only-one-evolve`** *(this repository only, not installed by `setup`)*: Review those notes against the `only-one-cli` source and apply the upgrades you select.
 
 ## Public CLI Commands (5 Commands)
```
