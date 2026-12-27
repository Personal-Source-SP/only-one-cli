---
status: done
slug: docs-writing-guides
created_at: 2026-12-27T10:00:00.000Z
started_at: ~
completed_at: 2026-12-27
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Plan: Hướng dẫn viết và mức tối thiểu cho tài liệu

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
├── assets/agents/skills/
│   ├── [MODIFY] index.ts
│   └── only-one-docs/
│       ├── [MODIFY] SKILL.md
│       ├── references/
│       │   ├── [NEW] writing-rules.md
│       │   ├── [NEW] guide-data-pipeline.md
│       │   ├── [NEW] guide-api-map.md
│       │   ├── [NEW] guide-data-guide.md
│       │   ├── [NEW] guide-business-guide.md
│       │   ├── [NEW] guide-step-guide.md
│       │   ├── [NEW] guide-audit.md
│       │   ├── [NEW] guide-checklist.md
│       │   ├── [NEW] guide-test-cases.md
│       │   ├── [MODIFY] system-design.md
│       │   ├── [MODIFY] projects.md
│       │   └── [MODIFY] fix-existing.md
│       ├── scripts/
│       │   └── [MODIFY] docs-kit.ts
│       └── assets/
│           ├── [MODIFY] tracker-data.js
│           ├── shared/
│           │   └── [MODIFY] doc-kit.css
│           └── templates/
│               └── [MODIFY] business-guide.html
└── test/skills/
    └── [MODIFY] docs-kit.test.ts
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Hàm tìm lỗi | `assets/agents/skills/only-one-docs/scripts/docs-kit.ts:364` | Trả về cặp mã và câu tiếng Việt |
| Test làm hỏng trang | `test/skills/docs-kit.test.ts:121` | Tạo trang mẫu, sửa một chỗ, so mã báo ra |
| File hướng dẫn | `assets/agents/skills/only-one-docs/references/fix-existing.md:1` | Câu lệnh ngắn, đánh số, không có frontmatter |

### Quyết định kỹ thuật
| Chủ đề | Quyết định | Lý do |
| :--- | :--- | :--- |
| Cảnh báo | Trường `warnings` riêng, không tính vào `ok` và mã thoát | Tài liệu đang đạt vẫn đạt |
| Nhận ra phần của một màn | Dựa vào class của mẫu, như `.story` và `.mock` | Cùng class cho giao diện và kiểm tra, không thêm ký hiệu riêng |
| Đọc file trạng thái | Chạy trong `node:vm` với context rỗng, tối đa 1 giây, chỉ nhận lại JSON | File là script; đọc bằng biểu thức chính quy dễ sai |
| Duyệt trước khi viết | Gộp duyệt mẫu và duyệt danh sách vào một lần | Không tăng số lần người dùng phải dừng |
| Combo và README | Không đổi | Danh sách skill và mô tả ngắn vẫn đúng |

## Section 2. Story Board (User Journey & Feature Scenarios)

```mermaid
flowchart LR
    skill["SKILL.md"] --> rules["writing-rules.md"]
    skill --> guide["Một file guide"]
    guide --> page["Trang tài liệu"]
    rules --> page
    page --> kit["docs-kit.ts check"]
    state["tracker-data.js"] --> kit
    kit --> warn["warnings"]
    warn --> skill
```

### Story 1: Viết theo hướng dẫn của mẫu [NEW]
- **User Story**: Là người dùng, tôi muốn agent biết phải viết gì và sâu tới đâu cho từng loại tài liệu.
- **Before**: Agent chỉ biết khung trang và tự đoán độ sâu.
- **After**: Agent đọc một hướng dẫn, đưa danh sách nội dung để duyệt, rồi mới viết.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given đã chọn mẫu, When agent bắt đầu, Then agent chỉ đọc quy tắc chung, một chuẩn và một hướng dẫn.
    - *Serving Files*:
      - `[TEST]` `test/skills/docs-kit.test.ts`
      - `[MODIFY]` `SKILL.md`
      - `[NEW]` `writing-rules.md`, 8 file `guide-*.md`
  - *Scenario 2 (Edge Case)*: Given nguồn không có câu trả lời, When viết, Then trang ghi "Chưa xác định", không vẽ hình suy đoán.
    - *Serving Files*:
      - `[NEW]` `writing-rules.md`

```mermaid
flowchart LR
    A["Chọn mẫu"] --> B["Đọc quy tắc và hướng dẫn"]
    B --> C["Đọc nguồn"]
    C --> D{"Duyệt danh sách?"}
    D -->|"Sửa"| C
    D -->|"Duyệt"| E["Tạo trang và viết"]
```

### Story 2: Tài liệu nghiệp vụ cho người mới [MODIFY]
- **User Story**: Là người chưa biết nghiệp vụ, tôi muốn nhìn hình và ví dụ để hiểu từng màn.
- **Before**: Mẫu có ba dòng chữ và một câu tự kiểm tra cho mỗi màn.
- **After**: Mẫu có chuyện đời thường, hình màn đánh số, thẻ ý có hình và danh sách tự kiểm tra.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given trang vừa tạo, When kiểm tra, Then không có cảnh báo.
    - *Serving Files*:
      - `[TEST]` `test/skills/docs-kit.test.ts`
      - `[MODIFY]` `business-guide.html`, `doc-kit.css`
  - *Scenario 2 (Failure)*: Given một màn thiếu hình hoặc thiếu phần, When kiểm tra, Then cảnh báo nêu tên màn và phần thiếu.
    - *Serving Files*:
      - `[MODIFY]` `docs-kit.ts`

```mermaid
flowchart LR
    A["Câu hỏi và chuyện đời thường"] --> B["Hình màn đánh số"]
    B --> C["Thẻ ý có hình"]
    C --> D["Phần còn thiếu"]
    D --> E["Tự kiểm tra"]
```

### Story 3: Checklist và test case viết đủ [MODIFY]
- **User Story**: Là tester, tôi muốn làm được từng case mà không cần đọc code.
- **Before**: Case thiếu thao tác hoặc bằng chứng vẫn qua bước kiểm tra.
- **After**: Hướng dẫn nêu cách viết, và bước kiểm tra chỉ ra phần bị bỏ trống.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Given mỗi việc cần test có case đủ phần, When kiểm tra, Then không có cảnh báo.
    - *Serving Files*:
      - `[TEST]` `test/skills/docs-kit.test.ts`
      - `[MODIFY]` `tracker-data.js`
      - `[NEW]` `guide-checklist.md`, `guide-test-cases.md`
  - *Scenario 2 (Failure)*: Given file trạng thái lỗi cú pháp, When kiểm tra, Then có một cảnh báo và lệnh vẫn chạy hết.
    - *Serving Files*:
      - `[MODIFY]` `docs-kit.ts`

```mermaid
flowchart LR
    A["tracker-data.js"] --> B{"Đọc được?"}
    B -->|"Không"| C["Cảnh báo tracker-data"]
    B -->|"Có"| D["Xét từng việc và case"]
    D --> E["Cảnh báo phần thiếu"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
Mã `AC-1` tới `AC-8` theo thứ tự tiêu chí nghiệm thu trong `concept.md`. `TC-01` tới `TC-21` đã có và phải tiếp tục đạt.

| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-11` | `AC-7` | Story 3 | `passes completely once all sample text is replaced` | Thay hết chữ mẫu | `ok: true`, `warnings: []` | Integration | `[x]` |
| `TC-22` | `AC-3` | Story 2 | `a new %s page has no warning` | Từng mẫu trong 8 mẫu | `warnings` rỗng | Integration | `[x]` |
| `TC-23` | `AC-4` | Story 2 (Failure) | `reports a business screen without "%s"` | 7 kiểu bỏ một phần | Nêu đúng màn và phần thiếu | Unit | `[x]` |
| `TC-24` | `AC-4` | Story 2 (Edge) | `asks for a picture only when no idea...` | Bỏ hình của một ý, rồi cả hai ý | Chỉ báo khi không còn hình nào | Unit | `[x]` |
| `TC-25` | `AC-4` | Story 2 (Edge) | `checks every screen on its own...` | Thêm màn thiếu phần; trang không có màn | Chỉ báo màn thiếu; báo chưa có màn | Unit | `[x]` |
| `TC-26` | `AC-6` | Story 3 (Failure) | `warns once about the shared status file...` | 6 kiểu sửa, có cả hai trang | Đúng một cảnh báo, đúng mã | Integration | `[x]` |
| `TC-27` | `AC-6` | Story 3 (Edge) | `needs no case for a task that skips its test step` | Bước test là `na` | Không cảnh báo | Unit | `[x]` |
| `TC-28` | `AC-6` | Story 3 (Failure) | `reports an unreadable status file...` | Sai cú pháp, gọi `process`, lặp vô hạn, file rỗng | Một cảnh báo `tracker-data` | Integration | `[x]` |
| `TC-29` | `AC-7` | Story 2 | `keeps a finished page passing...` | Trang xong, thiếu một phần | `ok: true`, một cảnh báo | Integration | `[x]` |
| `TC-30` | `AC-1` | Story 1 | `ships a writing guide for %s` | Từng mẫu trong 8 mẫu | Có đủ 4 mục của hướng dẫn | Unit | `[x]` |

`AC-2`, `AC-5` và `AC-8` thuộc về nội dung hướng dẫn. Trial 3 kiểm tra các tiêu chí này.

### 3.2. Runtime Sanity & Trial Execution Steps
Tạo mọi tài liệu thử trong một thư mục tạm ngoài repo. Thay `<tmp>` bằng thư mục đó.

#### Trial 1: [CLI] Cảnh báo không đổi mã thoát
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-docs/scripts/docs-kit.ts new --template business-guide --slug business --title "Nghiệp vụ kho" --project "Dự án A" --docs <tmp>/docs`
- Thay hết chữ mẫu, xoá phần `.story`, rồi chạy `check --fix --docs <tmp>/docs`.
- **Kết quả kỳ vọng**: Thoát mã `0`, `"ok": true`, và `warnings` có một mục cho màn đó.

#### Trial 2: [WEB] Giao diện một màn nghiệp vụ
- **Given** trang của Trial 1 với nội dung thật ngắn.
- **When** chụp ở 1440px, 800px và chế độ in.
- **Then** hình màn nằm cạnh phần giải nghĩa ở 1440px, xếp dọc ở 800px.
- Chữ trong hình không tràn, số trong hình khớp số trong danh sách, thẻ ý không bị cắt khi in.

#### Trial 3: [CLI] Viết thử theo hướng dẫn
- **Given** một mô tả giả về màn Tồn kho, đặt trong `<tmp>`.
- **When** làm theo `SKILL.md`, chỉ đọc các file mà Step 1 yêu cầu.
- **Then** có một bảng danh sách trước khi viết. Trang có đủ 6 phần của màn và mỗi thuật ngữ có giải thích.
- Lặp lại với một việc và hai case của `projects`. Mỗi case nêu rõ màn, nút, giá trị và kết quả nhìn thấy được.
- Ghi rõ trong `evidence.md` rằng độ dễ hiểu vẫn cần người dùng đánh giá.

### Automated Test Execution Commands
- `npx prettier --write assets/agents/skills/only-one-docs/scripts/docs-kit.ts assets/agents/skills/only-one-docs/assets/tracker-data.js test/skills/docs-kit.test.ts`
- `npx vitest run test/skills/docs-kit.test.ts test/skills/lint-skill-contracts.test.ts test/core/skill-registry.test.ts test/core/assets`
- `npx tsc -p tsconfig.json --noEmit`
- `npx eslint assets/agents/skills/only-one-docs/scripts/docs-kit.ts assets/agents/skills/only-one-docs/assets/tracker-data.js test/skills/docs-kit.test.ts assets/agents/skills/index.ts`
- `npx prettier --check assets/agents/skills/only-one-docs/scripts/docs-kit.ts assets/agents/skills/only-one-docs/assets/tracker-data.js test/skills/docs-kit.test.ts assets/agents/skills/index.ts`
- `npx vitest run`

## Section 4. File Changes

### 1. `[MODIFY]` `test/skills/docs-kit.test.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Test hiện khoá cấu trúc trang, chưa khoá độ đủ của nội dung.
- **Target Symbols / AST Seams**: `describe('content warnings')`, `TC-11`, `TC-30`
- **Invariants**: Chỉ ghi trong thư mục tạm. Giữ nguyên các case cũ khác.
- **Depends On**: None.

> **Action**: Thêm test cho cảnh báo và file hướng dẫn trước khi sửa script.

**Test Matrix**
- [ ] Happy Path: Mẫu mới không có cảnh báo, trang xong vẫn đạt, đủ 8 hướng dẫn (TC-11, 22, 29, 30).
- [ ] Boundary / Edge Cases: Một ý không có hình, nhiều màn, việc không cần test (TC-24, 25, 27).
- [ ] Failure / Error Handling: Màn thiếu phần, case thiếu phần, file trạng thái không đọc được (TC-23, 26, 28).

```diff
diff --git a/test/skills/docs-kit.test.ts b/test/skills/docs-kit.test.ts
index 57ab224..c63bea0 100644
--- a/test/skills/docs-kit.test.ts
+++ b/test/skills/docs-kit.test.ts
@@ -163,7 +163,7 @@ describe('only-one-docs kit', () => {
             writeFileSync(target, readFileSync(target, 'utf8').replace(/\[\[(?:Điền|Ví dụ):[^\]]*\]\]/g, 'Nội dung thật'), 'utf8');
         }
 
-        expect(checkDocs(docsDir)).toEqual({ ok: true, structureOk: true, checked: 1, issues: [] });
+        expect(checkDocs(docsDir)).toEqual({ ok: true, structureOk: true, checked: 1, issues: [], warnings: [] });
     });
 
     it('TC-18: completes a converted page once it carries the kit metadata', () => {
@@ -180,6 +180,106 @@ describe('only-one-docs kit', () => {
         expect(readFileSync(kitPage, 'utf8')).toContain('href="../02-old/index.html"');
     });
 
+    describe('content warnings', () => {
+        const warningsOf = (): string[] => checkDocs(docsDir).warnings.map(({ code, message }) => `${code}: ${message}`);
+
+        it.each(Object.keys(TEMPLATES))('TC-22: a new %s page has no warning', (template) => {
+            create(template, 'sample');
+
+            expect(checkDocs(docsDir).warnings).toEqual([]);
+        });
+
+        it.each([
+            ['câu hỏi của màn', /<h4>[\s\S]*?<\/h4>/, ''],
+            ['chuyện đời thường', 'class="story"', ''],
+            ['hình màn có đánh số', 'class="mock"', ''],
+            ['hình màn có đánh số', /<div class="cards"><div class="card"><b>\[\[Ví dụ: 100[\s\S]*?<\/div><\/div>/, ''],
+            ['điều cần hiểu', /<div class="ideas">[\s\S]*?<\/article>\n<\/div>/, ''],
+            ['hệ thống còn thiếu gì', 'class="gaps"', ''],
+            ['tự kiểm tra', 'class="checks"', ''],
+        ])('TC-23: reports a business screen without "%s"', (label, from, to) => {
+            edit(create('business-guide', 'business'), from, to);
+
+            expect(warningsOf()).toEqual([`screen: Màn "screen-stock" thiếu: ${label}`]);
+            expect(checkDocs(docsDir).structureOk).toBe(true);
+        });
+
+        it('TC-24: asks for a picture only when no idea of the screen has one', () => {
+            const file = create('business-guide', 'business');
+            const picture = /(?<=<\/h5>\n)<figure><svg[\s\S]*?<\/figure>/;
+            edit(file, picture, '');
+            expect(warningsOf()).toEqual([]);
+
+            edit(file, picture, '');
+            expect(warningsOf()).toEqual(['screen: Màn "screen-stock" thiếu: hình cho điều cần hiểu']);
+        });
+
+        it('TC-25: checks every screen on its own and reports a guide without screens', () => {
+            const file = create('business-guide', 'business');
+            edit(file, '</section>', '</section><section class="qcard" id="screen-empty"><h4>Màn hai</h4></section>');
+            expect(warningsOf()).toEqual([
+                'screen: Màn "screen-empty" thiếu: chuyện đời thường, hình màn có đánh số, điều cần hiểu, hệ thống còn thiếu gì, tự kiểm tra',
+            ]);
+
+            writeFileSync(file, readFileSync(file, 'utf8').replaceAll('class="qcard"', 'class="other"'), 'utf8');
+            expect(warningsOf()).toEqual(['screen: Chưa có màn nào, mỗi màn là một <section class="qcard">']);
+        });
+
+        it.each([
+            ["task: 'T-02'", "task: 'T-01'", 'missing-case: Việc T-02 cần test nhưng chưa có case bắt buộc'],
+            [
+                /task: 'T-02',\s+level: 2,\s+required: true/,
+                "task: 'T-02', required: false",
+                'missing-case: Việc T-02 cần test nhưng chưa có case bắt buộc',
+            ],
+            [/steps: \['\[\[Ví dụ: Nhập đúng email và sai[\s\S]*?\],\n/, "steps: [' '],\n", 'case-steps: Case T-01-01 thiếu thao tác'],
+            ['[[Ví dụ: Trang báo sai thông tin và không tạo phiên]]', '', 'case-expected: Case T-01-01 thiếu kết quả mong đợi'],
+            ["agent: 'todo'", "agent: 'passed'", 'case-evidence: Case T-01-01 ghi đạt nhưng không có bằng chứng'],
+            [/tester: 'todo',\n/, "tester: 'passed',\n", 'case-evidence: Case T-01-01 ghi đạt nhưng không có bằng chứng'],
+        ])('TC-26: warns once about the shared status file after replacing %s', (from, to, expected) => {
+            create('checklist', 'check-list');
+            create('test-cases', 'test-cases');
+            edit(join(docsDir, 'projects/tracker-data.js'), from, to);
+
+            expect(warningsOf()).toEqual([expected]);
+        });
+
+        it('TC-27: needs no case for a task that skips its test step', () => {
+            create('checklist', 'check-list');
+            const data = join(docsDir, 'projects/tracker-data.js');
+            edit(data, "steps: ['todo', 'todo', 'todo']", "steps: ['todo', 'todo', 'na']");
+            edit(data, "task: 'T-02'", "task: 'T-01'");
+
+            expect(warningsOf()).toEqual([]);
+        });
+
+        it.each(['globalThis.TRACKER = {', 'globalThis.TRACKER = { tasks: [], cases: process.argv };', 'while (true) {}', ''])(
+            'TC-28: reports an unreadable status file and never lets it reach Node.js: %s',
+            (source) => {
+                create('checklist', 'check-list');
+                writeFileSync(join(docsDir, 'projects/tracker-data.js'), source, 'utf8');
+
+                expect(warningsOf()).toEqual(['tracker-data: Không đọc được danh sách việc và case']);
+            },
+        );
+
+        it('TC-29: keeps a finished page passing when only a warning is left', () => {
+            const file = create('business-guide', 'business');
+            edit(file, 'class="story"', '');
+            writeFileSync(file, readFileSync(file, 'utf8').replace(/\[\[(?:Điền|Ví dụ):[^\]]*\]\]/g, 'Nội dung thật'), 'utf8');
+            const result = checkDocs(docsDir);
+
+            expect([result.ok, result.issues, result.warnings.length]).toEqual([true, [], 1]);
+            expect(result.warnings[0].file).toBe('system-design/01-business/index.html');
+        });
+    });
+
+    it.each(Object.keys(TEMPLATES))('TC-30: ships a writing guide for %s', (template) => {
+        const guide = readFileSync(join(kitDir, `../references/guide-${template}.md`), 'utf8');
+
+        expect(guide.match(/^## .+$/gm)).toEqual(['## Sources', '## Steps', '## Minimum', '## Done When']);
+    });
+
     describe('compare', () => {
         const original = [
             '<title>Cũ</title><nav><a href="#a">Menu cũ</a></nav><main><h1>Cũ</h1>',
```

### 2. `[MODIFY]` `assets/agents/skills/only-one-docs/scripts/docs-kit.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: `checkDocs` chỉ trả về lỗi cấu trúc và chữ mẫu.
- **Target Symbols / AST Seams**: `CheckResult.warnings`, `findScreenWarnings`, `readTracker`, `findTrackerWarnings`, `isInside`
- **Invariants**: Chỉ dùng module của Node.js. Cảnh báo không đổi `ok`, `structureOk` hoặc mã thoát.
- **Depends On**: ### 1.

> **Action**: Thêm cảnh báo cho màn nghiệp vụ và file trạng thái.

**Ponytail**
- [x] Tái sử dụng: `readTags`, `hasClass` và `readDoc` đang có trong script.
- [x] Decision: Thêm `parent` vào `Tag` để biết phần nào thuộc màn nào.
- [x] Rejected alternative: Cắt HTML bằng biểu thức chính quy. Cách này sai khi có thẻ `section` lồng nhau.

```diff
diff --git a/assets/agents/skills/only-one-docs/scripts/docs-kit.ts b/assets/agents/skills/only-one-docs/scripts/docs-kit.ts
index 4bae989..4828ddd 100644
--- a/assets/agents/skills/only-one-docs/scripts/docs-kit.ts
+++ b/assets/agents/skills/only-one-docs/scripts/docs-kit.ts
@@ -1,6 +1,7 @@
 import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
 import { dirname, join, relative, resolve } from 'node:path';
 import { fileURLToPath } from 'node:url';
+import { runInNewContext } from 'node:vm';
 
 // This script runs from any project, so it must import only Node.js built-ins.
 
@@ -46,11 +47,19 @@ export interface DocIssue {
     message: string;
 }
 
+/** A gap in the content. It never fails the check, because a short page can be correct. */
+export interface DocWarning {
+    file: string;
+    code: string;
+    message: string;
+}
+
 export interface CheckResult {
     ok: boolean;
     structureOk: boolean;
     checked: number;
     issues: DocIssue[];
+    warnings: DocWarning[];
 }
 
 export interface LostItem {
@@ -75,6 +84,7 @@ interface Tag {
     name: string;
     attrs: Record<string, string>;
     inWrap: boolean;
+    parent?: Tag;
 }
 
 interface Doc {
@@ -150,7 +160,7 @@ function readTags(markup: string): Tag[] {
         const attrs = readAttrs(rawAttrs);
         const parent = stack.at(-1);
         const inWrap = Boolean(parent?.inWrap) || hasClass(attrs, 'wrap');
-        const tag = { name, attrs, inWrap };
+        const tag: Tag = { name, attrs, inWrap, parent };
         tags.push(tag);
         if (!VOID_TAGS.has(name) && !rawAttrs.trimEnd().endsWith('/')) stack.push(tag);
     }
@@ -161,6 +171,13 @@ function hasClass(attrs: Record<string, string>, name: string): boolean {
     return (attrs.class ?? '').split(/\s+/).includes(name);
 }
 
+function isInside(tag: Tag, outer: Tag): boolean {
+    for (let parent = tag.parent; parent; parent = parent.parent) {
+        if (parent === outer) return true;
+    }
+    return false;
+}
+
 function readHeadings(markup: string): Heading[] {
     const main = markup.slice(Math.max(markup.search(/<main\b/i), 0));
     return [...main.matchAll(/<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi)].map(([, level, rawAttrs, inner]) => {
@@ -412,6 +429,74 @@ function findPlaceholders(file: string): DocIssue[] {
     return [{ file, kind: 'content', code: 'placeholder', message: `Còn ${found.length} chữ mẫu, ví dụ ${found[0]}` }];
 }
 
+/** Each screen of a business guide must let a newcomer see it, understand it, and test it. */
+function findScreenWarnings(doc: Doc): Array<[string, string]> {
+    const screens = doc.tags.filter((tag) => tag.name === 'section' && hasClass(tag.attrs, 'qcard'));
+    if (screens.length === 0) return [['screen', 'Chưa có màn nào, mỗi màn là một <section class="qcard">']];
+
+    const inside = (outer: Tag): Tag[] => doc.tags.filter((tag) => isInside(tag, outer));
+    const isPicture = (tag: Tag): boolean => tag.name === 'svg' || tag.name === 'img';
+    return screens.flatMap((screen): Array<[string, string]> => {
+        const tags = inside(screen);
+        const partsOf = (name: string): Tag[] => tags.filter((tag) => hasClass(tag.attrs, name));
+        const ideas = partsOf('idea');
+        const hasMock = partsOf('mock').some((mock) => inside(mock).some((tag) => hasClass(tag.attrs, 'num') || isPicture(tag)));
+        const hasIdeaPicture = ideas.some((idea) => inside(idea).some(isPicture));
+        const parts: Array<[boolean, string]> = [
+            [tags.some((tag) => tag.name === 'h4'), 'câu hỏi của màn'],
+            [partsOf('story').length > 0, 'chuyện đời thường'],
+            [hasMock, 'hình màn có đánh số'],
+            [ideas.length > 0, 'điều cần hiểu'],
+            [ideas.length === 0 || hasIdeaPicture, 'hình cho điều cần hiểu'],
+            [partsOf('gaps').length > 0, 'hệ thống còn thiếu gì'],
+            [partsOf('checks').length > 0, 'tự kiểm tra'],
+        ];
+        const missing = parts.filter(([isPresent]) => !isPresent).map(([, label]) => label);
+        return missing.length > 0 ? [['screen', `Màn "${screen.attrs.id ?? 'chưa có id'}" thiếu: ${missing.join(', ')}`]] : [];
+    });
+}
+
+const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
+const hasText = (value: unknown): boolean => typeof value === 'string' && value.trim() !== '';
+
+/** The status file is a script, so it runs in an empty context and only JSON text comes back. */
+function readTracker(file: string): Record<string, unknown> | undefined {
+    try {
+        const json: unknown = runInNewContext(`${read(file)}\n;JSON.stringify(globalThis.TRACKER)`, Object.create(null), {
+            timeout: 1000,
+            contextCodeGeneration: { strings: false, wasm: false },
+        });
+        const data: unknown = JSON.parse(String(json));
+        return isRecord(data) && Array.isArray(data.tasks) && Array.isArray(data.cases) ? data : undefined;
+    } catch {
+        return undefined;
+    }
+}
+
+function findTrackerWarnings(file: string): Array<[string, string]> {
+    const data = readTracker(file);
+    if (!data) return [['tracker-data', 'Không đọc được danh sách việc và case']];
+
+    const listOf = (value: unknown): Array<Record<string, unknown>> => (Array.isArray(value) ? value.filter(isRecord) : []);
+    const cases = listOf(data.cases);
+    const warnings: Array<[string, string]> = [];
+    for (const task of listOf(data.tasks)) {
+        const testStatus: unknown = Array.isArray(task.steps) ? task.steps[Number(data.testStep)] : undefined;
+        const needsTest = typeof testStatus === 'string' && testStatus !== 'na';
+        if (needsTest && !cases.some((item) => item.task === task.id && item.required)) {
+            warnings.push(['missing-case', `Việc ${task.id} cần test nhưng chưa có case bắt buộc`]);
+        }
+    }
+    for (const item of cases) {
+        if (!Array.isArray(item.steps) || !item.steps.some(hasText)) warnings.push(['case-steps', `Case ${item.id} thiếu thao tác`]);
+        if (!hasText(item.expected)) warnings.push(['case-expected', `Case ${item.id} thiếu kết quả mong đợi`]);
+        if ([item.agent, item.tester].includes('passed') && !hasText(item.evidence)) {
+            warnings.push(['case-evidence', `Case ${item.id} ghi đạt nhưng không có bằng chứng`]);
+        }
+    }
+    return warnings;
+}
+
 export function checkDocs(docsDir: string, options: CheckOptions = {}): CheckResult {
     const groups = existsSync(docsDir)
         ? readdirSync(docsDir, { withFileTypes: true }).filter((entry) => entry.isDirectory() && entry.name !== 'assets')
@@ -428,6 +513,10 @@ export function checkDocs(docsDir: string, options: CheckOptions = {}): CheckRes
         code: 'shared-drift',
         message: 'File dùng chung khác bản chuẩn',
     }));
+    const warnings: DocWarning[] = [];
+    const warn = (file: string, found: Array<[string, string]>): void => {
+        warnings.push(...found.map(([code, message]) => ({ file, code, message })));
+    };
     let checked = 0;
     for (const name of names) {
         const docs = readGroup(docsDir, name);
@@ -439,15 +528,21 @@ export function checkDocs(docsDir: string, options: CheckOptions = {}): CheckRes
                 ),
                 ...findPlaceholders(doc.file),
             );
+            if (doc.template === 'business-guide') warn(doc.file, findScreenWarnings(doc));
         }
         const tracker = join(docsDir, name, TRACKER_FILE);
-        if (existsSync(tracker)) issues.push(...findPlaceholders(tracker));
+        if (existsSync(tracker)) {
+            issues.push(...findPlaceholders(tracker));
+            warn(tracker, findTrackerWarnings(tracker));
+        }
     }
+    const toRelative = (file: string): string => relative(docsDir, file).replace(/\\/g, '/');
     return {
         ok: issues.length === 0,
         structureOk: issues.every((issue) => issue.kind !== 'structure'),
         checked,
-        issues: issues.map((issue) => ({ ...issue, file: relative(docsDir, issue.file).replace(/\\/g, '/') })),
+        issues: issues.map((issue) => ({ ...issue, file: toRelative(issue.file) })),
+        warnings: warnings.map((warning) => ({ ...warning, file: toRelative(warning.file) })),
     };
 }
 
```

### 3. `[MODIFY]` `assets/agents/skills/only-one-docs/assets/shared/doc-kit.css`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Giao diện chung chưa có hình màn đánh số và thẻ ý.
- **Target Symbols / AST Seams**: `.look`, `.mock`, `.num`, `.legend`, `.ideas`, `.idea`, `.checks`
- **Invariants**: Chỉ thêm class mới, không đổi class cũ. Dự án đã có file này phải duyệt `--update-shared`.
- **Depends On**: ### 1.

> **Action**: Thêm giao diện cho một màn nghiệp vụ.

```diff
diff --git a/assets/agents/skills/only-one-docs/assets/shared/doc-kit.css b/assets/agents/skills/only-one-docs/assets/shared/doc-kit.css
index 4fe4693..0c47787 100644
--- a/assets/agents/skills/only-one-docs/assets/shared/doc-kit.css
+++ b/assets/agents/skills/only-one-docs/assets/shared/doc-kit.css
@@ -80,6 +80,24 @@ dt{font-weight:600;color:var(--mut)}dd{margin:0}
 svg .box{fill:var(--bg2);stroke:#8c959f;stroke-width:1.5}
 svg .line{fill:none;stroke:var(--mut);stroke-width:1.8}
 svg text{font-size:14px;fill:var(--fg);text-anchor:middle}
+svg .hit{fill:#ddf4ff;stroke:var(--blue);stroke-width:1.5}
+.story{color:var(--mut);font-size:15px}
+.num{display:inline-flex;width:20px;height:20px;border-radius:50%;background:var(--blue);color:#fff;font-size:12px;font-weight:700;align-items:center;justify-content:center}
+.look{display:grid;grid-template-columns:3fr 2fr;gap:16px;align-items:start}
+.mock{margin:0;background:var(--bg2)}
+.mock .card{background:#fff}
+.mock .card>b{font-size:22px}
+.legend{margin:0;padding-left:22px}
+.legend>li{margin:0 0 8px}
+.legend>li::marker{font-weight:700;color:var(--blue)}
+.legend b{display:block}
+.ideas{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;margin:8px 0}
+.idea{border:1px solid var(--bd);border-radius:10px;padding:10px 14px;break-inside:avoid}
+.idea h5{font-size:14px;margin:0 0 6px}
+.idea figure{border:0;padding:0;margin:0}
+.idea svg{min-width:0}
+.idea p{margin:6px 0 0}
+.checks{list-style:"☐  ";padding-left:22px}
 
 /* 4. Chuẩn projects. */
 .part{border:0;background:var(--fg);color:#fff;padding:10px 16px;border-radius:8px}
@@ -96,7 +114,7 @@ button.ctl,select.ctl{cursor:pointer}
 @media(max-width:900px){
 nav{position:static;width:auto;max-height:45vh;border-right:0;border-bottom:1px solid var(--bd)}
 main{margin-left:0;padding:16px}
-.role,.flow3{grid-template-columns:1fr}
+.role,.flow3,.look{grid-template-columns:1fr}
 .role>div{border-left:0;border-top:1px solid var(--bd)}
 .kpi{grid-template-columns:repeat(2,1fr)}
 }
```

### 4. `[MODIFY]` `assets/agents/skills/only-one-docs/assets/templates/business-guide.html`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Mẫu chỉ có vài dòng chữ cho mỗi màn.
- **Target Symbols / AST Seams**: `section.qcard`, mục `1.3`
- **Invariants**: Mọi chữ và số ví dụ nằm trong `[[Ví dụ: ]]` hoặc `[[Điền: ]]`.
- **Depends On**: ### 1, ### 2, ### 3.

> **Action**: Thay phần chữ bằng một màn ví dụ đầy đủ với dữ liệu giả.

```diff
diff --git a/assets/agents/skills/only-one-docs/assets/templates/business-guide.html b/assets/agents/skills/only-one-docs/assets/templates/business-guide.html
index 7107d27..5cd7124 100644
--- a/assets/agents/skills/only-one-docs/assets/templates/business-guide.html
+++ b/assets/agents/skills/only-one-docs/assets/templates/business-guide.html
@@ -6,21 +6,52 @@
 <h3 id="read-words"><span class="gno">1.1</span>Từ dùng ở mọi màn</h3>
 <div class="cards"><div class="card"><b>[[Ví dụ: Tồn kho]]</b>[[Ví dụ: Số hàng còn trong kho]]</div><div class="card"><b>[[Ví dụ: Giữ hàng]]</b>[[Ví dụ: Hàng đã có người đặt, chưa giao]]</div></div>
 <h3 id="read-map"><span class="gno">1.2</span>Màn nào nối màn nào</h3>
-<figure><svg viewBox="0 0 760 100" role="img" aria-label="Người dùng đi từ đặt hàng, qua giữ hàng, tới giao hàng">
+<figure><svg viewBox="0 0 760 100" role="img" aria-label="[[Ví dụ: Người dùng đi từ đặt hàng, qua giữ hàng, tới giao hàng]]">
 <rect class="box" x="10" y="20" width="220" height="60" rx="8"/><text x="120" y="55">[[Ví dụ: Đặt hàng]]</text>
 <rect class="box" x="270" y="20" width="220" height="60" rx="8"/><text x="380" y="55">[[Ví dụ: Giữ hàng]]</text>
 <path class="line" d="M230 50H264m-7 -5l7 5l-7 5"/>
 <rect class="box" x="530" y="20" width="220" height="60" rx="8"/><text x="640" y="55">[[Ví dụ: Giao hàng]]</text>
 <path class="line" d="M490 50H524m-7 -5l7 5l-7 5"/>
 </svg><figcaption>Mũi tên là thứ tự công việc của người dùng.</figcaption></figure>
+<h3 id="read-how"><span class="gno">1.3</span>Mỗi màn đọc theo thứ tự nào</h3>
+<p><b>Nhìn màn</b> trước để biết màn trông thế nào, rồi đọc <b>Điều cần hiểu</b>, cuối cùng làm <b>Tự kiểm tra</b>. Mọi con số trong hình là số giả.</p>
 
 <h2 id="screens" data-note="Mỗi màn một câu hỏi"><span class="hn">2</span>Các màn hình</h2>
 <h3 id="screens-stock"><span class="gno">2.1</span>[[Ví dụ: Màn Tồn kho]]</h3>
 <section class="qcard" id="screen-stock"><h4>[[Ví dụ: Còn đủ hàng để bán không?]]</h4>
-<p><b>Nhìn màn trong 1 phút:</b> [[Điền: nhìn chỗ nào trước, số nào quan trọng nhất]]</p>
-<p><b>Điều cần hiểu:</b> [[Điền: một ý nghiệp vụ mà màn hình không tự giải thích]]</p>
-<p><b>Hệ thống còn thiếu gì:</b> [[Điền: phần chưa có, hoặc ghi Không có]]</p>
-<div class="tip"><b>Tự kiểm tra:</b> [[Điền: một thao tác và con số phải ra]]</div>
+<p class="story">[[Ví dụ: Như tủ lạnh ở nhà: xem còn gì trước khi hứa nấu món nào]]</p>
+
+<h5>Nhìn màn trong 1 phút</h5>
+<div class="look">
+<figure class="mock"><b>[[Ví dụ: Tồn kho]]</b>
+<div class="cards"><div class="card"><b>[[Ví dụ: 100]]</b>[[Ví dụ: Còn trong kho]] <span class="num">1</span></div><div class="card"><b>[[Ví dụ: 70]]</b>[[Ví dụ: Có thể bán]] <span class="num">2</span></div></div>
+<figcaption>Hình minh hoạ, số giả</figcaption></figure>
+<ol class="legend"><li><b>[[Ví dụ: Còn trong kho]]</b>[[Ví dụ: Số hàng đang nằm ở kho]]</li><li><b>[[Ví dụ: Có thể bán]]</b>[[Ví dụ: Đã trừ hàng khách đặt]]</li></ol>
+</div>
+
+<h5>Điều cần hiểu</h5>
+<div class="ideas">
+<article class="idea"><h5><span class="num">1</span> [[Ví dụ: Có hàng chưa chắc bán được]]</h5>
+<figure><svg viewBox="0 0 300 70" role="img" aria-label="[[Ví dụ: 100 món trong kho gồm 70 món có thể bán và 30 món đã có người đặt]]">
+<rect class="hit" x="5" y="10" width="203" height="50"/><text x="106" y="40">[[Ví dụ: Bán được 70]]</text>
+<rect class="box" x="208" y="10" width="87" height="50"/><text x="251" y="40">[[Ví dụ: Đã đặt 30]]</text>
+</svg></figure>
+<p>[[Ví dụ: 30 món đã có người đặt, nên chỉ hứa bán thêm được 70 món]]</p>
+<p class="mut">Trên màn ghi: [[Ví dụ: Có thể bán]]</p></article>
+<article class="idea"><h5><span class="num">2</span> [[Ví dụ: Hàng đang về chưa được tính]]</h5>
+<figure><svg viewBox="0 0 300 70" role="img" aria-label="[[Ví dụ: Hàng trên xe chưa vào kho]]">
+<rect class="box" x="5" y="10" width="115" height="50" rx="8"/><text x="62" y="40">[[Ví dụ: Trên xe]]</text>
+<path class="line" d="M120 35H174m-7 -5l7 5l-7 5"/>
+<rect class="hit" x="180" y="10" width="115" height="50" rx="8"/><text x="237" y="40">[[Ví dụ: Trong kho]]</text>
+</svg></figure>
+<p>[[Ví dụ: Hàng chỉ được cộng vào số tồn sau khi thủ kho nhận]]</p>
+<p class="mut">Trên màn ghi: [[Ví dụ: Còn trong kho]]</p></article>
+</div>
+
+<p class="gaps"><b>Hệ thống còn thiếu gì:</b> [[Điền: phần chưa có, hoặc ghi Không có]]</p>
+
+<h5>Tự kiểm tra</h5>
+<ul class="checks"><li>[[Ví dụ: Có thể bán cộng đã đặt phải bằng còn trong kho]]</li><li>[[Ví dụ: Đặt thử 1 món, số có thể bán giảm 1]]</li></ul>
 </section>
 
 <h2 id="lookup" data-note="Không cần đọc lần đầu"><span class="hn">3</span>Tra cứu khi cần</h2>
```

### 5. `[MODIFY]` `assets/agents/skills/only-one-docs/assets/tracker-data.js`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Dữ liệu mẫu có một case lỗi, và việc `T-02` chưa có case.
- **Target Symbols / AST Seams**: `TRACKER.cases`
- **Invariants**: Không thêm trường mới. Giữ mã việc và mã case đang có.
- **Depends On**: ### 1.

> **Action**: Thêm một case đúng và một case so số liệu.

```diff
diff --git a/assets/agents/skills/only-one-docs/assets/tracker-data.js b/assets/agents/skills/only-one-docs/assets/tracker-data.js
index 9b4d564..76ee946 100644
--- a/assets/agents/skills/only-one-docs/assets/tracker-data.js
+++ b/assets/agents/skills/only-one-docs/assets/tracker-data.js
@@ -32,5 +32,31 @@ globalThis.TRACKER = {
             tester: 'todo',
             evidence: '',
         },
+        {
+            id: 'T-01-02',
+            task: 'T-01',
+            level: 1,
+            required: true,
+            title: '[[Ví dụ: Đăng nhập đúng]]',
+            precondition: '[[Ví dụ: Có một tài khoản test đang hoạt động]]',
+            steps: ['[[Ví dụ: Nhập đúng email và mật khẩu]]', '[[Ví dụ: Bấm Đăng nhập]]'],
+            expected: '[[Ví dụ: Trang Tổng quan mở ra và hiện tên tài khoản]]',
+            agent: 'todo',
+            tester: 'todo',
+            evidence: '',
+        },
+        {
+            id: 'T-02-01',
+            task: 'T-02',
+            level: 2,
+            required: true,
+            title: '[[Ví dụ: Tổng tiền của đơn có hai món]]',
+            precondition: '[[Ví dụ: Kho có hai món giá 100.000 và 200.000 đồng]]',
+            steps: ['[[Ví dụ: Mở màn Tạo đơn]]', '[[Ví dụ: Chọn mỗi món một cái]]', '[[Ví dụ: Bấm Lưu]]'],
+            expected: '[[Ví dụ: Tổng tiền là 300.000 đồng. Đáp án: bảng tính mẫu, kế toán đã duyệt]]',
+            agent: 'todo',
+            tester: 'todo',
+            evidence: '',
+        },
     ],
 };
```

### 6. `[NEW]` `assets/agents/skills/only-one-docs/references/writing-rules.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Skill chưa nói cách viết cho người mới và khi nào dùng hình.
- **Target Symbols / AST Seams**: `Write for a Newcomer`, `Choose the Form`
- **Invariants**: Áp dụng cho cả hai chuẩn, nên không lặp lại mức riêng của từng mẫu.
- **Depends On**: ### 1.

> **Action**: Thêm quy tắc viết chung.

```diff
diff --git b/assets/agents/skills/only-one-docs/references/writing-rules.md b/assets/agents/skills/only-one-docs/references/writing-rules.md
new file mode 100644
index 0000000..621a7dd
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/references/writing-rules.md
@@ -0,0 +1,40 @@
+# Writing Rules
+
+These rules apply to every template. The guide of the template sets the minimum for each part.
+
+## Write for a Newcomer
+
+- Name the reader before you write. A business guide is for a person who does not know the business.
+- Explain each term where it first appears, in everyday words. Do not explain a term with another new term.
+- Start a difficult idea with an everyday story, then connect it to the system.
+- State where the story differs from the system if that difference changes the conclusion.
+- Give one idea in each paragraph. Keep a sentence to 25 words or fewer.
+- Use small invented numbers that a reader can add in their head. Identify them as `số giả`.
+- Put SQL, code, and rare cases in `<details class="fix">` or in another document.
+
+| Avoid | Write |
+| :--- | :--- |
+| `Available là on-hand trừ allocated.` | `Có thể bán là số hàng còn lại sau khi trừ hàng khách đã đặt. Ví dụ: 100 − 30 = 70.` |
+| `Hệ thống xử lý dữ liệu tối ưu.` | `Mỗi giờ, hệ thống lấy đơn mới từ kho và cộng vào báo cáo.` |
+
+## Choose the Form
+
+| Content | Preferred form |
+| :--- | :--- |
+| Order, flow, or relation | Inline SVG diagram |
+| Parts of a total, increase, or decrease | SVG blocks with numbers |
+| A position on a screen | A redrawn screen with numbered marks |
+| Proof of what runs now | Screenshot with real data hidden |
+| Many rows to look up | Table |
+| One simple fact | One sentence, no picture |
+
+- For the `system-design` standard, use a picture before text when the content fits the first three rows.
+- For the `projects` standard, use an image only as evidence or to show a control that is hard to find.
+- Show one idea in each picture. Put its conclusion directly below it.
+- Describe the meaning in `aria-label` or `alt`, not the shapes.
+- Never draw a picture only to remove a warning. Never draw what the sources do not prove.
+
+## Record What Is Unknown
+
+- Give each idea, number, and rule a source before you write it.
+- Write `Chưa xác định` and name the person who can answer.
```

### 7. `[NEW]` `assets/agents/skills/only-one-docs/references/guide-data-pipeline.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Agent cần biết cách lần theo dữ liệu qua từng bước.
- **Target Symbols / AST Seams**: `Sources`, `Steps`, `Minimum`, `Done When`
- **Invariants**: Giữ đúng 4 mục để test nhận ra. Không nêu tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm hướng dẫn cho mẫu `data-pipeline`.

```diff
diff --git b/assets/agents/skills/only-one-docs/references/guide-data-pipeline.md b/assets/agents/skills/only-one-docs/references/guide-data-pipeline.md
new file mode 100644
index 0000000..f50f185
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/references/guide-data-pipeline.md
@@ -0,0 +1,36 @@
+# Guide: data-pipeline
+
+Read this guide only when you write or fix a data pipeline.
+
+## Sources
+
+- Jobs, schedulers, queue consumers, and their configuration.
+- SQL, migrations, and table definitions.
+- Logs or runbooks for known failures.
+
+## Steps
+
+1. Find the trigger, then follow one record from the source to the last reader.
+2. List each step with its input, output, and code location.
+3. Draw the overview first. Use one box for each layer and an arrow for each move.
+4. Describe each step in the order in which it runs.
+5. For each step, find what happens on failure and whether a second run is safe.
+6. Put the real SQL or function in a collapsed block, below a sentence that explains it.
+
+## Minimum
+
+| Part | Minimum |
+| :--- | :--- |
+| Overview | One diagram with every source and every destination |
+| Source | Data, connection method, and frequency |
+| Step | Input, output, and behavior on failure |
+| Transformation | One sentence in plain words, then the real code |
+| Failure | Symptom, cause, and how to run again |
+
+Add a diagram for a step that splits, joins, or repeats.
+
+## Done When
+
+- A new developer can name every table that one record passes through.
+- An operator can find what to do after a failed run.
+- Each table and function name exists in the source code.
```

### 8. `[NEW]` `assets/agents/skills/only-one-docs/references/guide-api-map.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Agent cần biết cách nối màn hình với API.
- **Target Symbols / AST Seams**: `Sources`, `Steps`, `Minimum`, `Done When`
- **Invariants**: Giữ đúng 4 mục để test nhận ra. Không nêu tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm hướng dẫn cho mẫu `api-map`.

```diff
diff --git b/assets/agents/skills/only-one-docs/references/guide-api-map.md b/assets/agents/skills/only-one-docs/references/guide-api-map.md
new file mode 100644
index 0000000..91914ec
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/references/guide-api-map.md
@@ -0,0 +1,35 @@
+# Guide: api-map
+
+Read this guide only when you write or fix a API map.
+
+## Sources
+
+- The list of screens and routes in the frontend.
+- API calls in the frontend, and controllers in the backend.
+- The design or a running environment for each screen.
+
+## Steps
+
+1. List every screen from the menu or the router. Count them before you write.
+2. Trace each area and button to the endpoint that it calls.
+3. Compare each endpoint with the backend code to set its status.
+4. Put a picture of the screen before its table. Number the areas in both.
+5. Fill the screen and data matrix from the backend queries.
+6. Recalculate the totals after the last screen.
+
+## Minimum
+
+| Part | Minimum |
+| :--- | :--- |
+| Screen | One screenshot or redrawn screen, unless the screen does not exist yet |
+| Row | Area, method and path, result, tables, and status |
+| Missing endpoint | Status `Chưa có` and one row in `Việc còn chờ` |
+| Totals | Match the number of rows in the page |
+
+Use `images/` in the document folder for screenshots. Hide real customer data first.
+
+## Done When
+
+- Every screen in the menu has one card.
+- Every status comes from code, not from a plan.
+- The totals, the cards, and the matrix agree.
```

### 9. `[NEW]` `assets/agents/skills/only-one-docs/references/guide-data-guide.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Agent cần biết cách giải thích một con số.
- **Target Symbols / AST Seams**: `Sources`, `Steps`, `Minimum`, `Done When`
- **Invariants**: Giữ đúng 4 mục để test nhận ra. Không nêu tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm hướng dẫn cho mẫu `data-guide`.

```diff
diff --git b/assets/agents/skills/only-one-docs/references/guide-data-guide.md b/assets/agents/skills/only-one-docs/references/guide-data-guide.md
new file mode 100644
index 0000000..4f00efa
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/references/guide-data-guide.md
@@ -0,0 +1,35 @@
+# Guide: data-guide
+
+Read this guide only when you write or fix a data guide.
+
+## Sources
+
+- Table definitions, constraints, and enum values.
+- Queries or functions that calculate each number.
+- Business documents and people who approve a definition.
+
+## Steps
+
+1. List the numbers that the reader must explain, then find the tables behind them.
+2. Explain the business terms before any table.
+3. Work through one example with invented numbers, from the input to the result.
+4. Describe each table: what one row means, then each important column.
+5. Trace each number from the screen back to its source with `.flow3`.
+6. When two sources disagree, state which one has priority and why.
+
+## Minimum
+
+| Part | Minimum |
+| :--- | :--- |
+| Term | One sentence in everyday words |
+| Table | Meaning of one row, columns, and known limits |
+| Number | Source, formula, display, and one common mistake |
+| Example | One calculation that the reader can repeat |
+
+Tables are the main form here. Add a picture for a formula with several parts.
+
+## Done When
+
+- A reader can calculate one number by hand and get the same result.
+- Each number has one source with a stated priority.
+- Each open question names the person who can answer.
```

### 10. `[NEW]` `assets/agents/skills/only-one-docs/references/guide-business-guide.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Agent cần biết cách giải thích một màn cho người mới.
- **Target Symbols / AST Seams**: `Sources`, `Steps`, `Minimum`, `Done When`
- **Invariants**: Giữ đúng 4 mục để test nhận ra. Không nêu tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm hướng dẫn cho mẫu `business-guide`.

```diff
diff --git b/assets/agents/skills/only-one-docs/references/guide-business-guide.md b/assets/agents/skills/only-one-docs/references/guide-business-guide.md
new file mode 100644
index 0000000..eac0529
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/references/guide-business-guide.md
@@ -0,0 +1,45 @@
+# Guide: business-guide
+
+Read this guide only when you write or fix a business guide.
+
+## Sources
+
+- The design or the running screen, for labels and layout.
+- Requirements, business rules, and answers from the business owner.
+- The code, only to find what the system does not do yet.
+
+## Steps
+
+1. List every screen and write the question that it answers for the user.
+2. Select the terms that all screens use. Explain them in the first section.
+3. Draw how the screens feed each other.
+4. For each screen, list the ideas that the screen does not explain by itself.
+5. Mark the difficult ideas: a total with parts, a flow, an exclusion, or two numbers that differ.
+6. Write one `<section class="qcard" id="screen-...">` for each screen, in the order below.
+7. Draw a picture for each difficult idea. Write its conclusion below it.
+
+## Minimum
+
+Keep these classes. The `check` command uses them to find a missing part.
+
+| Part | Markup | Minimum | Usual |
+| :--- | :--- | :--- | :--- |
+| Question | `<h4>` | 1 sentence | 1 |
+| Everyday story | `.story` | 1 sentence | 1 |
+| The screen in one minute | `.look` with `.mock` and `.legend` | 1 numbered screen | 1 |
+| Ideas to understand | `.ideas` with one `.idea` for each idea | 1, with a picture for a difficult idea | 3 to 6 |
+| What the system lacks | `.gaps` | 1 sentence, or `Không có` | 1 |
+| Self-check | `.checks` | 1 test | 2 to 4 |
+
+- Redraw the screen with invented numbers. Keep its real labels, and mark 2 to 4 places with `.num`.
+- Give the `.legend` items the same order as the marks.
+- End each idea with `Trên màn ghi:` and the exact label on the screen.
+- Write a self-check that gives a result, such as a sum that must match.
+- For a screen that is not built, write `Chưa có`, draw it from the design, and name that source.
+
+## Done When
+
+- A person who does not know the business can say which decision each screen supports.
+- Each term on a redrawn screen has an explanation.
+- Each idea has a source, and each difficult idea has a picture.
+- `check` gives no warning, or the report explains each one.
```

### 11. `[NEW]` `assets/agents/skills/only-one-docs/references/guide-step-guide.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Agent cần biết cách viết thao tác làm theo được.
- **Target Symbols / AST Seams**: `Sources`, `Steps`, `Minimum`, `Done When`
- **Invariants**: Giữ đúng 4 mục để test nhận ra. Không nêu tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm hướng dẫn cho mẫu `step-guide`.

```diff
diff --git b/assets/agents/skills/only-one-docs/references/guide-step-guide.md b/assets/agents/skills/only-one-docs/references/guide-step-guide.md
new file mode 100644
index 0000000..c8fff33
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/references/guide-step-guide.md
@@ -0,0 +1,35 @@
+# Guide: step-guide
+
+Read this guide only when you write or fix a step guide.
+
+## Sources
+
+- Official documentation of the tool, with its version.
+- Scripts and configuration in the repository.
+- A real run of the procedure, or notes from the person who did it.
+
+## Steps
+
+1. State the result that the reader gets at the end.
+2. List the accounts, permissions, and tools that the reader needs first.
+3. Write one action in each step, with the exact button name or command.
+4. After each task, describe the sign of success that the reader can see.
+5. Put a warning before an action that can lose data, never after it.
+6. List known failures by the symptom that the reader sees.
+
+## Minimum
+
+| Part | Minimum |
+| :--- | :--- |
+| Task | Goal, steps, and `Xong khi` |
+| Hard-to-find control | One screenshot with the place marked |
+| Risky action | What can be lost, and how to go back |
+| Failure | Symptom, cause, and correction |
+
+Never show a password, a token, or a private address in a command or a screenshot.
+
+## Done When
+
+- A person who has never done the task can finish it without help.
+- Each command was run, or the text says `Chưa chạy thử`.
+- Each task ends with a visible sign of success.
```

### 12. `[NEW]` `assets/agents/skills/only-one-docs/references/guide-audit.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Agent cần biết cách ghi điểm lệch có bằng chứng.
- **Target Symbols / AST Seams**: `Sources`, `Steps`, `Minimum`, `Done When`
- **Invariants**: Giữ đúng 4 mục để test nhận ra. Không nêu tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm hướng dẫn cho mẫu `audit`.

```diff
diff --git b/assets/agents/skills/only-one-docs/references/guide-audit.md b/assets/agents/skills/only-one-docs/references/guide-audit.md
new file mode 100644
index 0000000..758b4dd
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/references/guide-audit.md
@@ -0,0 +1,35 @@
+# Guide: audit
+
+Read this guide only when you write or fix a audit.
+
+## Sources
+
+- The reference: a design, a mock, or an approved version.
+- The current version: a running environment and its code.
+- Decisions that allow an intentional difference.
+
+## Steps
+
+1. Agree on the reference, the environment, and the scope.
+2. Divide the scope into areas and list them before you compare.
+3. Compare one area at a time under the same data and screen size.
+4. Record the reference, the current state, the severity, and the evidence.
+5. Separate an error from an intentional difference. Name the decision for the second.
+6. Order the work list by severity, then update the totals.
+
+## Minimum
+
+| Part | Minimum |
+| :--- | :--- |
+| Area | One card, also when nothing differs |
+| Finding | Reference, current state, severity, and evidence |
+| Evidence | An image pair, or a file and line |
+| Intentional difference | The person or document that approved it |
+
+Use an image pair for a visual difference. Use text for a difference in behavior.
+
+## Done When
+
+- Each area in the scope has a card and a row in the coverage table.
+- Another person can repeat each finding from its evidence.
+- The totals match the number of findings.
```

### 13. `[NEW]` `assets/agents/skills/only-one-docs/references/guide-checklist.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Agent cần biết cách chia việc theo kết quả.
- **Target Symbols / AST Seams**: `Sources`, `Steps`, `Minimum`, `Done When`
- **Invariants**: Giữ đúng 4 mục để test nhận ra. Không nêu tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm hướng dẫn cho mẫu `checklist`.

```diff
diff --git b/assets/agents/skills/only-one-docs/references/guide-checklist.md b/assets/agents/skills/only-one-docs/references/guide-checklist.md
new file mode 100644
index 0000000..f31f949
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/references/guide-checklist.md
@@ -0,0 +1,36 @@
+# Guide: checklist
+
+Read this guide only when you write or fix a checklist.
+
+## Sources
+
+- The approved plan, requirements, or backlog.
+- Milestones and dates that the project owner confirmed.
+- The current state from code or from the person who does the work.
+
+## Steps
+
+1. List the milestones, then the results that each milestone must deliver.
+2. Write one task for each result that a person can check.
+3. Split a task that has independent results or belongs to several milestones.
+4. Order tasks by dependency in each milestone.
+5. Select the shared steps, and set `testStep` to the test step.
+6. Set the test step to `na` only for a task that needs no test.
+7. Write the cases of each other task with the `test-cases` guide.
+
+## Minimum
+
+| Part | Minimum |
+| :--- | :--- |
+| Task name | The result, such as `Người dùng tạo được đơn hàng` |
+| Task status | A value that a person or the code confirms |
+| Task that needs a test | One case with `required: true` |
+| Scope | One sentence about what the list does not cover |
+
+Avoid names such as `Làm API` or `Sửa giao diện`. They do not say when the task is done.
+
+## Done When
+
+- Each task has one result and one milestone.
+- Each requirement in the scope has a task.
+- `check` reports no `missing-case` warning, or the report explains each one.
```

### 14. `[NEW]` `assets/agents/skills/only-one-docs/references/guide-test-cases.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Context**: Agent cần biết cách viết case cho người không biết code.
- **Target Symbols / AST Seams**: `Sources`, `Steps`, `Minimum`, `Done When`
- **Invariants**: Giữ đúng 4 mục để test nhận ra. Không nêu tên khách hàng.
- **Depends On**: ### 1.

> **Action**: Thêm hướng dẫn cho mẫu `test-cases`.

```diff
diff --git b/assets/agents/skills/only-one-docs/references/guide-test-cases.md b/assets/agents/skills/only-one-docs/references/guide-test-cases.md
new file mode 100644
index 0000000..2e4f55b
--- /dev/null
+++ b/assets/agents/skills/only-one-docs/references/guide-test-cases.md
@@ -0,0 +1,40 @@
+# Guide: test-cases
+
+Read this guide only when you write or fix a test case list.
+
+## Sources
+
+- Approved requirements and business rules.
+- Expected answers that the business owner approved.
+- The tasks in `tracker-data.js`. Use code only to find screens and limits.
+
+## Steps
+
+1. For each task, list the correct flow and the errors that a user can cause.
+2. Add a boundary case when a number, a date, or a length has a limit.
+3. Write the precondition: account, permission, and data.
+4. Write one action in each step: which screen, which button, which value.
+5. Write a result that a tester can see or measure.
+6. For a level 2 case, put the approved answer and its source in `expected`.
+7. Leave `agent` and `tester` as `todo` until a real run gives a result.
+
+## Minimum
+
+| Field | Not enough | Enough |
+| :--- | :--- | :--- |
+| `title` | `Test đăng nhập` | `Đăng nhập sai mật khẩu` |
+| `precondition` | `Đã có dữ liệu` | `Có một tài khoản test đang hoạt động` |
+| `steps` | `Thử đăng nhập` | `Nhập đúng email và sai mật khẩu`, `Bấm Đăng nhập` |
+| `expected` | `Hoạt động đúng` | `Trang báo sai thông tin, vẫn ở màn đăng nhập` |
+| `evidence` | `Đã test` | An image path, a command result, or a response with secrets removed |
+
+- Give each function one correct case and one error case.
+- Never copy a number from the running screen into `expected`. A wrong program would then pass.
+- If no approved answer exists, write `Chưa xác định` and name the person who can answer.
+
+## Done When
+
+- A tester who does not know the code can run each case.
+- Each `expected` value comes from a requirement or an approved answer.
+- Each passed case has evidence.
+- `check` gives no warning, or the report explains each one.
```

### 15. `[MODIFY]` `assets/agents/skills/only-one-docs/references/system-design.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Bảng khối dựng trang chưa có các class mới.
- **Target Symbols / AST Seams**: `Building Blocks`, `Content Rules`
- **Invariants**: Quy tắc về số giả chuyển sang quy tắc chung, không ghi hai nơi.
- **Depends On**: ### 3, ### 6.

> **Action**: Thêm khối mới và link tới quy tắc viết.

```diff
diff --git a/assets/agents/skills/only-one-docs/references/system-design.md b/assets/agents/skills/only-one-docs/references/system-design.md
index 25d6ae6..9dd87e6 100644
--- a/assets/agents/skills/only-one-docs/references/system-design.md
+++ b/assets/agents/skills/only-one-docs/references/system-design.md
@@ -25,12 +25,17 @@ Use this standard for documents that people read to understand a system or to fo
 | HTTP method | `.verb` + `.verb-get`, `.verb-post`, `.verb-put`, `.verb-delete` | An endpoint |
 | Collapsed detail | `<details class="fix">` | SQL, a symptom, or optional depth |
 | Three columns | `.flow3` | Source, calculation, and display |
+| Everyday story | `.story` | One sentence that opens a screen |
+| Redrawn screen | `.look` with `.mock`, `.num`, and `.legend` | A screen with numbered places and their meaning |
+| Idea card | `.ideas` with `.idea` | One idea, one small picture, one conclusion |
+| Self-check | `ul.checks` | Tests that the reader can do |
 | Message | `.note`, `.tip`, `.done`, `.danger` | Common mistake, self-check, finish signal, data loss |
 
 ## Content Rules
 
+Follow [writing-rules.md](writing-rules.md) for language and pictures. These rules are specific to this standard:
+
 - Answer one main question in each document. Link to another document for a different question.
 - Put page-specific CSS in one `<style>` element in that page. Do not edit the shared CSS for one page.
 - Escape `<`, `>`, and `&` in code samples.
-- Use small invented numbers in examples, and identify them as invented.
 - Give evidence for each audit finding: an image, or a file and line.
```

### 16. `[MODIFY]` `assets/agents/skills/only-one-docs/references/projects.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Chuẩn `projects` chưa giải thích các mã cảnh báo.
- **Target Symbols / AST Seams**: `Content Warnings`
- **Invariants**: Mã khớp với `findTrackerWarnings`.
- **Depends On**: ### 2.

> **Action**: Thêm bảng mã cảnh báo.

```diff
diff --git a/assets/agents/skills/only-one-docs/references/projects.md b/assets/agents/skills/only-one-docs/references/projects.md
index 5fedbeb..b718223 100644
--- a/assets/agents/skills/only-one-docs/references/projects.md
+++ b/assets/agents/skills/only-one-docs/references/projects.md
@@ -34,6 +34,18 @@ Use this standard for pages that people use to track work. The checklist and the
 - An agent never changes `expected` to make a case pass.
 - After a code change, set the affected `agent` and `tester` values to `todo`.
 
+## Content Warnings
+
+`check` reads the status file once for both pages. A warning does not fail the check.
+
+| Code | Meaning |
+| :--- | :--- |
+| `missing-case` | A task needs a test but has no required case |
+| `case-steps` | A case has no action |
+| `case-expected` | A case has no expected result |
+| `case-evidence` | A case passed without evidence |
+| `tracker-data` | The status file has an error or lacks `tasks` or `cases` |
+
 ## Apply Changes from the Page
 
 Changes on the page stay in that browser. The user selects `Sao chép thay đổi` and sends the JSON.
```

### 17. `[MODIFY]` `assets/agents/skills/only-one-docs/references/fix-existing.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Luồng sửa chỉ nêu phần lệch về khung.
- **Target Symbols / AST Seams**: `Propose and Stop`, `Convert One Document at a Time`
- **Invariants**: Không thêm ý hoặc hình khi người dùng chưa duyệt.
- **Depends On**: ### 2.

> **Action**: Đưa phần nội dung thiếu vào đề xuất.

```diff
diff --git a/assets/agents/skills/only-one-docs/references/fix-existing.md b/assets/agents/skills/only-one-docs/references/fix-existing.md
index 41f7e38..5d3c2a8 100644
--- a/assets/agents/skills/only-one-docs/references/fix-existing.md
+++ b/assets/agents/skills/only-one-docs/references/fix-existing.md
@@ -16,6 +16,7 @@ Show this report in Vietnamese, one row for each document:
 
 - List each missing fact, such as the reader or the source. Do not invent it.
 - State any behavior that the new page will not keep, such as saved ticks or copy buttons.
+- List the content gaps from the template guide and from `warnings`. Offer them as additions, separate from the frame.
 - STOP and wait for explicit approval. The user can approve some documents and reject others.
 
 ## 3. Save the Original
@@ -32,6 +33,7 @@ Show this report in Vietnamese, one row for each document:
 4. Move the old CSS rules that the content still needs into one `<style>` element in the page.
 5. Leave an empty `<nav></nav>`. The script fills it from the headings.
 6. Add the missing parts of the standard. Do not rewrite sentences that are already correct.
+   Add new ideas or pictures only when the user approved them.
 7. If the shared files do not exist, run `check --update-shared`. If they exist and differ, ask first.
 8. Leave the old shared CSS and scripts in place while another page uses them.
 
```

### 18. `[MODIFY]` `assets/agents/skills/only-one-docs/SKILL.md`

- **Status**: `[ ]`
- **Task Type**: `non-code`
- **Wave**: `3 (Track Dev)`
- **Context**: Quy trình chưa có bước đọc hướng dẫn và duyệt danh sách.
- **Target Symbols / AST Seams**: `Step-by-Step Protocol`, `Guardrails`
- **Invariants**: Đạt `lint-skill.ts`. Mỗi lần chỉ nạp hướng dẫn của mẫu đang dùng.
- **Depends On**: ### 2, ### 6, ### 7, ### 8, ### 9, ### 10, ### 11, ### 12, ### 13, ### 14.

> **Action**: Thêm bước đọc hướng dẫn, bước duyệt và cách xử lý cảnh báo.

```diff
diff --git a/assets/agents/skills/only-one-docs/SKILL.md b/assets/agents/skills/only-one-docs/SKILL.md
index 613b05e..428ce68 100644
--- a/assets/agents/skills/only-one-docs/SKILL.md
+++ b/assets/agents/skills/only-one-docs/SKILL.md
@@ -50,43 +50,60 @@ This skill creates HTML documents that open directly from disk, without a server
 | Request | Flow |
 | :--- | :--- |
 | Create a document | Follow the protocol below |
-| `check` | Run `check`, then show one table: `Tài liệu \| Thiếu gì \| Cách sửa`. Change nothing |
+| `check` | Run `check`, then show `issues` and `warnings` in one table: `Tài liệu \| Mức \| Thiếu gì \| Cách sửa`. Change nothing |
 | `fix` | Read [references/fix-existing.md](references/fix-existing.md) and follow it |
 
-After a `check` with structure issues, offer the `fix` flow in one sentence.
+After a `check` with structure issues or warnings, offer the `fix` flow in one sentence.
 
 ## Step-by-Step Protocol
 
-### Step 1 — Choose the Template
+### Step 1 — Choose the Template and Read Its Guide
 
 1. Before the first reply, read and activate `i-have-adhd`.
-2. Propose one template, the title, the slug, and the project name. Ask the user to confirm them.
-3. If no template fits, say so and name the closest one. Do not invent a ninth layout.
-4. Read only the reference of the chosen standard:
-   - [references/system-design.md](references/system-design.md)
-   - [references/projects.md](references/projects.md)
+2. Select one template. If none fits, say so and name the closest one. Do not invent a ninth layout.
+3. Read [references/writing-rules.md](references/writing-rules.md).
+4. Read only the reference of the chosen standard: [system-design](references/system-design.md) or [projects](references/projects.md).
+5. Read only the guide of the chosen template:
 
-### Step 2 — Create the Page
+| Standard | Guides |
+| :--- | :--- |
+| `system-design` | [data-pipeline](references/guide-data-pipeline.md), [api-map](references/guide-api-map.md), [data-guide](references/guide-data-guide.md), [business-guide](references/guide-business-guide.md), [step-guide](references/guide-step-guide.md), [audit](references/guide-audit.md) |
+| `projects` | [checklist](references/guide-checklist.md), [test-cases](references/guide-test-cases.md) |
+
+For a `checklist` with tasks that need tests, also read the `test-cases` guide.
+
+### Step 2 — Propose the Outline and Stop
+
+1. Read the real sources that the guide lists.
+2. Propose the template, title, slug, project name, and reader.
+3. Show the outline in one Vietnamese table, one row for each item:
+   - `system-design`: `Mục hoặc màn | Ý chính | Hình cần có | Nguồn`
+   - `projects`: `Mốc | Việc | Case | Nguồn`
+4. STOP and wait for approval. Change the outline when the user corrects it.
+
+### Step 3 — Create the Page
 
 1. Run `new` once. The script selects the next number and adds the page to each sidebar in the group.
 2. If the script reports changed shared files, show the difference to the user. Add `--update-shared` only after approval.
 
-### Step 3 — Write the Content
+### Step 4 — Write the Content
 
-1. Read the real sources first. Replace each `[[Điền: ...]]` and `[[Ví dụ: ...]]` marker.
+1. Follow the approved outline and the guide. Replace each `[[Điền: ...]]` and `[[Ví dụ: ...]]` marker.
 2. Write `Chưa xác định` when a source does not give the answer. Never guess a number.
 3. Remove a section that does not apply, then renumber the remaining headings.
 4. Do not edit the `<nav>` block. The script builds it from the headings.
 
-### Step 4 — Check
+### Step 5 — Check
 
 1. Run `check --fix`. It rebuilds sidebars and reports all other problems.
 2. Correct each issue, then run the command again until `ok` is `true`.
-3. Open the page in a browser when a browser tool is available. Test the search box and one sidebar link.
+3. Correct each entry in `warnings`, or keep it and give the reason in the report.
+4. Compare the page with `Done When` in the guide. The script cannot judge clarity or correctness.
+5. Open the page in a browser when a browser tool is available. Test the search box and one sidebar link.
 
-### Step 5 — Report
+### Step 6 — Report
 
-Reply in Vietnamese with the page link, the sources used, and each `Chưa xác định` item. Ask the user to review the content.
+Reply in Vietnamese with the page link, the sources used, each `Chưa xác định` item, and each remaining warning with its reason. Ask the user to review the content.
 
 ## Guardrails
 
@@ -94,6 +111,8 @@ Reply in Vietnamese with the page link, the sources used, and each `Chưa xác 
 - **NEVER_DO**: Overwrite an existing document or a changed shared file without approval.
 - **NEVER_DO**: Convert an existing document before the user approves the proposal and a copy exists.
 - **NEVER_DO**: Record a tester result that a tester did not send.
+- **NEVER_DO**: Write the content before the user approves the outline.
+- **NEVER_DO**: Add a picture only to remove a warning.
 - **MUST_DO**: Keep images in the folder of the document that uses them.
 - **MUST_DO**: State the sources and the update date at the top of each page.
 - **Mandatory Vietnamese Output**: Write documents and replies in Vietnamese, unless the user selects another language. Keep symbols, paths, and commands in English.
```

### 19. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[ ]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Nội dung skill đổi nên version phải tăng theo `CORE-004`.
- **Target Symbols / AST Seams**: `SKILLS`
- **Invariants**: Chỉ đổi version của `only-one-docs`.
- **Depends On**: ### 18.

> **Action**: Tăng version lên `0.0.2`.

```diff
diff --git a/assets/agents/skills/index.ts b/assets/agents/skills/index.ts
index 159671f..cbfa6d6 100644
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -381,7 +381,7 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-docs',
-        version: '0.0.1',
+        version: '0.0.2',
         description:
             'Create, check, and fix offline HTML documents from 8 ready templates under two standards (system-design, projects) with one shared sidebar.',
         sourceType: 'local',
```
