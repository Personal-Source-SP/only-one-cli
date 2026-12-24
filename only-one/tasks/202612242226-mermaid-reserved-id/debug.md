---
status: fixed
slug: mermaid-reserved-id
created_at: 2026-12-24T22:26:50+07:00
started_at: 2026-12-24 22:26:50
completed_at: 2026-12-24
reproduction_test: npx vitest run test/core/hook/task-doc-validator.test.ts
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Debug: Sơ đồ Mermaid vỡ khi dùng từ khoá làm ID

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Mặc định; đổi nếu cần)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR tiếng Việt
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **Thực tế**: `concept.md` đôi khi hiện `Parse error on line 2 ... Expecting 'SPACE', got 'SQS'` thay cho sơ đồ.
- **Kỳ vọng**: Hook `pre:validate-task-doc` chặn sơ đồ lỗi trước khi ghi file.
- **Phạm vi ảnh hưởng**: `concept.md`, `plan.md`, `debug.md` và `review.md`, vì cả bốn dùng chung validator.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: Đặt ID node là từ khoá Mermaid, ví dụ `style["Bộ giao diện chung"] --> ui["Đối soát UI"]`.
- **Red Test**: 7 ca `rejects ...` trong nhóm `reserved keywords used as IDs`.
- **Lệnh chạy**: `npx vitest run test/core/hook/task-doc-validator.test.ts`.
- **Kết quả Red**: 7 failed, 14 passed trên bản sao repo chưa vá.

### Evidence (Bằng chứng thực nghiệm)
- **File gốc của ảnh**: `cii-tms-fe/only-one/tasks/202612242223-unify-docs-layout/concept.md` dùng `style[...]`.
- **Khớp thông báo**: Parser Mermaid 10.9.8 và 11.17.2 đều trả về đúng lỗi trong ảnh.
- **Quét thực tế**: Parser thật tìm thấy 3 sơ đồ lỗi trong 184 sơ đồ; validator bỏ lọt 2.
- **Cả 2 sơ đồ lọt có cùng cơ chế**: `style` trong flowchart, và `Box` trong sequence diagram của `atlas-support-agent`.
- **Vị trí lỗi**: `validateMermaidBlocks` trong `assets/agents/hooks/lib/task-doc-validator.mjs`.

### Root Cause (Nguyên nhân gốc rễ)
- **Nguyên nhân cơ học**: Mermaid đọc `style` là đầu câu lệnh định dạng, nên chờ dấu cách thay vì `[`.
- **Lỗ hổng 1**: `validateMermaidBlocks` kiểm tra nhãn, dấu nháy và subgraph, nhưng không kiểm tra ID.
- **Lỗ hổng 2**: Luật Mermaid trong `only-one-idea/SKILL.md` không cấm dùng từ khoá làm ID.
- **Vì sao chỉ thỉnh thoảng**: Agent tự đặt ID theo nội dung. Lỗi chỉ xảy ra khi ID trùng từ khoá.

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- **Do tiếng Việt trong nhãn**: Bác bỏ. Các node khác có nhãn tiếng Việt vẫn hợp lệ.
- **Do phiên bản Mermaid**: Bác bỏ. Bản 10 và 11 từ chối cùng một danh sách từ khoá.

### Fix Constraints (Ràng buộc khi vá lỗi)
- Giữ hợp lệ các câu lệnh thật: `style A fill`, `class A hot`, `end`, `loop`, `participant`.
- Giữ hợp lệ từ khoá nằm trong nhãn và ID dài hơn như `styleNode`.
- Không thêm phụ thuộc: hook chạy độc lập, không có `node_modules`.
- Không sửa tài liệu ở repo khác trong task này.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    participant Agent as only-one-idea
    participant Hook as pre-validate-task-doc
    participant Preview as Mermaid Preview
    Agent->>Hook: Ghi concept.md có ID là style
    Hook-->>Agent: Cho phép vì không kiểm tra ID
    Agent->>Preview: Mở concept.md
    Preview--xAgent: Parse error, chờ SPACE nhưng gặp SQS
```

### Directory Structure Changes
```text
.
├── test/core/hook/
│   └── [MODIFY] task-doc-validator.test.ts   # Red test và ca chống báo nhầm
└── assets/agents/
    ├── hooks/
    │   ├── [MODIFY] hooks.metadata.json      # 1.3.2 lên 1.3.3
    │   └── lib/
    │       └── [MODIFY] task-doc-validator.mjs # Chặn từ khoá làm ID
    └── skills/
        ├── [MODIFY] index.ts                 # only-one-idea 0.0.17
        └── only-one-idea/
            └── [MODIFY] SKILL.md             # Thêm luật đặt ID
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: Chặn sơ đồ dùng từ khoá làm ID [BUGFIX]
- **User Story**: Là người đọc `concept.md`, tôi muốn sơ đồ luôn hiển thị được.
- **Actual Defect Scenario**: Agent ghi `style["..."]`, hook cho qua, bản xem trước báo `Parse error`.
  - *Test*: TC-01, TC-02
  - *Serving Files*:
    - `[MODIFY]` `test/core/hook/task-doc-validator.test.ts`
    - `[MODIFY]` `assets/agents/hooks/lib/task-doc-validator.mjs`
- **Expected Acceptance Scenario**: Hook từ chối và gợi ý tên mới, ví dụ `styleNode`. Agent sửa rồi ghi lại.
  - *Test*: TC-03, TC-04
  - *Serving Files*:
    - `[MODIFY]` `assets/agents/skills/only-one-idea/SKILL.md`

```mermaid
flowchart LR
    draft["Agent ghi sơ đồ"] --> gate{"ID là từ khoá?"}
    gate -->|"Có"| deny["Hook từ chối, gợi ý styleNode"]
    deny --> draft
    gate -->|"Không"| saved["Ghi file"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | Flowchart dùng từ khoá làm ID | `TC-01`, Task 1, 2 | 🟢 100% Phủ |
| **`DEF-2`** | Sequence diagram dùng từ khoá làm ID | `TC-02`, Task 1, 2 | 🟢 100% Phủ |
| **`INV-1`** | Câu lệnh, nhãn và ID dài hơn vẫn hợp lệ | `TC-03`, `TC-04`, Task 1, 2 | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `DEF-1` | Story 1 | `rejects %s in a flowchart` (4 ca) | `style[...]`, `end[...]`, `--> class`, `graph-db[...]` | Lỗi chứa `Reserved keyword "<từ khoá>"` | Unit | `[x]` |
| `TC-02` | `DEF-2` | Story 1 | `rejects %s in a sequence diagram` (3 ca) | `CLI->>Box`, `Box-->>User`, `A->>+loop` | Lỗi chứa `Reserved keyword "<từ khoá>"` | Unit | `[x]` |
| `TC-03` | `INV-1` | Story 1 | `accepts flowchart keywords in statements, labels, and longer IDs` | `style`, `class`, `end`, `click` dùng đúng cú pháp | `errors` rỗng | Unit | `[x]` |
| `TC-04` | `INV-1` | Story 1 | `accepts sequence keywords in statements, messages, and longer IDs` | `loop`, `end`, `Note over`, `BoxNode` | `errors` rỗng | Unit | `[x]` |

### Automated Test Execution Commands
- `npx vitest run test/core/hook/task-doc-validator.test.ts` — kỳ vọng 21 passed.
- `npx vitest run test/core/hook test/core/assets test/skills test/core/skill-registry.test.ts test/core/skill-sdlc-scripts.test.ts` — kỳ vọng 240 passed; 8 lỗi có sẵn từ trước không đổi.
- `npx eslint test/core/hook/task-doc-validator.test.ts assets/agents/skills/index.ts`
- `npx prettier --check test/core/hook/task-doc-validator.test.ts assets/agents/hooks/lib/task-doc-validator.mjs assets/agents/skills/index.ts`

### Kết quả sau khi apply
- **Bằng chứng**: [evidence.md](evidence.md)
- **Test mục tiêu**: 7 ca Red trước khi vá, 21/21 passed sau khi vá.
- **Toàn bộ test**: 668 passed, 15 failed, 4 skipped; cả 15 ca đều có sẵn từ trước.
- **Hook trên file thật**: Từ chối `concept.md` của `cii-tms-fe`, cho qua khi đổi `style` thành `styleNode`.

### Kết quả thử bản vá trên bản sao repo
- **Test**: Chạy bộ test liên quan: 240 passed, 8 failed. Trước khi vá: 231 passed, cùng 8 ca failed.
- **So với parser thật**: 712 tổ hợp từ khoá và cú pháp, 0 ca bỏ lọt, 5 ca chặt hơn parser.
- **5 ca chặt hơn**: ID `click-x`, `href-x`, `call-x`, và `title` làm người gửi. Đổi tên ID là đủ.
- **Tài liệu thật**: Quét 221 file, chỉ báo thêm đúng 2 file đang vỡ.

## Section 4. File Changes

### 1. `[MODIFY]` `test/core/hook/task-doc-validator.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Bộ test hiện tại không có ca nào về ID trùng từ khoá.
- **Target Symbols / AST Seams**: `describe('reserved keywords used as IDs')`.
- **Invariants**: Giữ nguyên mọi ca test đang có.

> **Action**: Thêm 7 ca Red và 2 ca chống báo nhầm.

**Test checklist**
- [x] Đã tái sử dụng `validateMermaidBlocks` có sẵn.
- [x] Test chỉ bao phủ hành vi lỗi cần vá.
- **Decision**: Mở rộng file test hiện có của validator.
- **Rejected alternative**: Cài `mermaid` làm devDependency; quá nặng cho một luật kiểm tra ID.

```diff
@@ -51,6 +51,59 @@ describe('Task Doc Validator & Mermaid Guard', () => {
         expect(validateMermaidBlocks('```mermaid\nflowchart LR\n    A[Label (Info)]\n```').errors[0]).toMatch(/quote/i);
     });
 
+    describe('reserved keywords used as IDs', () => {
+        const check = (...lines: string[]) => validateMermaidBlocks(['```mermaid', ...lines, '```'].join('\n'));
+
+        it.each([
+            ['a source node', 'style["Bộ giao diện chung"] --> ui["Đối soát UI"]', 'style'],
+            ['a target node', 'A["Start"] -->|"done"| end["Finish"]', 'end'],
+            ['a target without a label', 'A --> class', 'class'],
+            ['a hyphenated ID', 'A --> graph-db["Store"]', 'graph'],
+        ])('rejects %s in a flowchart', (_name, line, keyword) => {
+            expect(check('flowchart LR', line).errors.join('\n')).toContain(`Reserved keyword "${keyword}"`);
+        });
+
+        it.each([
+            ['a message target', 'CLI->>Box: Draw', 'Box'],
+            ['a message source', 'Box-->>User: Print', 'Box'],
+            ['an activated target', 'A->>+loop: Run', 'loop'],
+        ])('rejects %s in a sequence diagram', (_name, line, keyword) => {
+            expect(check('sequenceDiagram', line).errors.join('\n')).toContain(`Reserved keyword "${keyword}"`);
+        });
+
+        it('accepts flowchart keywords in statements, labels, and longer IDs', () => {
+            const result = check(
+                'flowchart LR',
+                'subgraph Core ["Core"]',
+                'direction TB',
+                'styleNode["style"] -->|"end"| endNode["the end"]',
+                'end',
+                'style styleNode fill:#fff',
+                'classDef hot fill:#f00',
+                'class endNode hot',
+                'linkStyle 0 stroke:#000',
+                'click endNode "https://example.com"',
+            );
+
+            expect(result.errors).toEqual([]);
+        });
+
+        it('accepts sequence keywords in statements, messages, and longer IDs', () => {
+            const result = check(
+                'sequenceDiagram',
+                'autonumber',
+                'participant BoxNode as Box',
+                'loop Every -> day',
+                'A->>+BoxNode: go to end',
+                'BoxNode-->>-A: box',
+                'end',
+                'Note over A,BoxNode: note',
+            );
+
+            expect(result.errors).toEqual([]);
+        });
+    });
+
     it('validates plan.md, debug.md, and review.md without js-yaml (TC-03)', () => {
         const badPlan = '---\nstatus: planned\n---\n## Section 1. Directory Structure Changes\n';
         expect(validatePlanDoc(badPlan).valid).toBe(false);
```

### 2. `[MODIFY]` `assets/agents/hooks/lib/task-doc-validator.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: `validateMermaidBlocks` chưa kiểm tra ID nên bỏ lọt từ khoá.
- **Target Symbols / AST Seams**: `findReservedId`, `validateMermaidBlocks`.
- **Invariants**: Không thêm phụ thuộc và không đổi các luật kiểm tra hiện có.

> **Action**: Báo lỗi khi flowchart hoặc sequence diagram dùng từ khoá làm ID, kèm gợi ý tên mới.

**Ponytail checklist**
- [x] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [x] Diff tối thiểu, dùng lại vòng lặp kiểm tra từng dòng có sẵn.
- **Decision**: Dùng danh sách từ khoá đã dò bằng parser thật.
- **Rejected alternative**: Nhúng parser `mermaid` vào hook; hook phải chạy không cần `node_modules`.

```diff
@@ -1,4 +1,17 @@
 const SUPPORTED_MERMAID_TYPES = /^(flowchart|graph|sequenceDiagram|stateDiagram(?:-v2)?|classDiagram|erDiagram|xychart-beta)\b/;
+const FLOWCHART_KEYWORDS = 'style|linkStyle|classDef|class|end|graph|flowchart|subgraph|interpolate';
+const SEQUENCE_KEYWORDS =
+    'box|loop|alt|opt|par|par_over|end|note|rect|activate|deactivate|participant|actor|else|and|critical|break|option|over|links?|title|autonumber|destroy|create|properties|details';
+// Mermaid fails to parse these keywords as IDs. Flowchart keywords are case-sensitive; sequence keywords are not.
+const RESERVED_FLOWCHART_IDS = [
+    new RegExp(`(?<![\\w-])(${FLOWCHART_KEYWORDS})(?:-[\\w-]+)?[[({]`),
+    new RegExp(`(?:[-=.]>|---|&)\\s*(${FLOWCHART_KEYWORDS}|click|href|call)(?![\\w[({])`),
+    new RegExp(`^(${FLOWCHART_KEYWORDS}|href|call)\\s*(?:--|==|-\\.|&)`),
+];
+const RESERVED_SEQUENCE_IDS = [
+    new RegExp(`^(${SEQUENCE_KEYWORDS})\\s*<{0,2}-`, 'i'),
+    new RegExp(`-(?:>{1,2}|x|\\))\\s*[+-]?\\s*(${SEQUENCE_KEYWORDS})\\s*$`, 'i'),
+];
 const TASK_DOC_PATH_REGEX = /(?:^|\/)only-one\/tasks\/[^/]+\/(concept|plan|debug|review)\.md$/i;
 const TEST_FILE_REGEX = /(\.test\.|\.spec\.|_test\.)/i;
 const TASK_BLOCK_REGEX = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;
@@ -43,6 +56,18 @@ function extractFrontmatter(content, label, requiredKeys, errors) {
     return fm;
 }
 
+function findReservedId(diagramType, text) {
+    if (/^(?:flowchart|graph)\b/.test(diagramType)) {
+        const syntax = text.replace(/"[^"]*"/g, '""').replace(/\|[^|]*\|/g, ' ');
+        return RESERVED_FLOWCHART_IDS.map((regex) => syntax.match(regex)?.[1]).find(Boolean);
+    }
+    if (diagramType.startsWith('sequenceDiagram')) {
+        const syntax = text.split(':')[0];
+        return RESERVED_SEQUENCE_IDS.map((regex) => syntax.match(regex)?.[1]).find(Boolean);
+    }
+    return undefined;
+}
+
 export function validateMermaidBlocks(content) {
     const errors = [];
     const lines = String(content || '').split(/\r?\n/);
@@ -64,6 +89,12 @@ export function validateMermaidBlocks(content) {
         }
         for (const item of meaningful.slice(1)) {
             const { text, line } = item;
+            const reservedId = findReservedId(meaningful[0].text, text);
+            if (reservedId) {
+                errors.push(
+                    `Mermaid block #${num} (line ${line}): Reserved keyword "${reservedId}" used as an ID; rename it, e.g. "${reservedId}Node"`,
+                );
+            }
             const unescapedQuotes = text.replace(/\\"/g, '').match(/"/g);
             if (unescapedQuotes && unescapedQuotes.length % 2 !== 0) {
                 errors.push(`Mermaid block #${num} (line ${line}): Unclosed double quote`);
```

### 3. `[MODIFY]` `assets/agents/hooks/hooks.metadata.json`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 2.
- **Context**: Hook đổi hành vi nên cần phiên bản mới.
- **Target Symbols / AST Seams**: `version`.
- **Invariants**: Giữ nguyên danh sách hook.

> **Action**: Nâng phiên bản lên `1.3.3`.

```diff
@@ -1,5 +1,5 @@
 {
-  "version": "1.3.2",
+  "version": "1.3.3",
   "managedMarkers": ["pre-tool-dispatcher.mjs", "post-stop-dispatcher.mjs"],
   "hooks": [
     { "id": "pre:no-secrets", "event": "PreToolUse", "profile": "minimal", "mode": "fail-closed" },
```

### 4. `[MODIFY]` `assets/agents/skills/only-one-idea/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: None.
- **Context**: Luật Mermaid của skill chưa nói về ID trùng từ khoá.
- **Target Symbols / AST Seams**: `Strict Mermaid Syntax & Quotation Invariant`.
- **Invariants**: Giữ nguyên các luật Mermaid khác.

> **Action**: Thêm một dòng cấm dùng từ khoá làm ID để agent viết đúng từ đầu.

```diff
@@ -158,6 +158,7 @@ Preserve domain-skill completeness, sources, tests, `concept.md` schema, Phase 1
 - **🛑 Strict Mermaid Syntax & Quotation Invariant**:
   - Always wrap ALL node labels and subgraph titles in double quotes: `id["Text"]`, `subgraph Plan ["Plan Title"]`.
   - Subgraph IDs must be alphanumeric without spaces: `subgraph CoreEngine ["Engine Title"]`.
+  - NEVER use a Mermaid keyword as an ID (`style`, `class`, `end`, `graph`, `Box`, `loop`); add a suffix: `styleNode["Text"]`.
   - Wrap edge labels containing special characters in double quotes: `|"edge label"|`.
   - Wrap cylinder node labels in double quotes: `db[("Database")]`.
   - Never use raw `&` in node labels; write `and` or `và`.
```

### 5. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 4.
- **Context**: `only-one-idea` đổi nội dung nên cần phiên bản mới.
- **Target Symbols / AST Seams**: `SKILLS`, mục `only-one-idea`.
- **Invariants**: Không đổi phiên bản skill khác.

> **Action**: Nâng `only-one-idea` lên `0.0.17`.

**Ponytail checklist**
- [x] Chỉ đổi một dòng phiên bản.
- **Decision**: Theo luật CORE-004, đổi nội dung asset thì nâng phiên bản.
- **Rejected alternative**: Giữ phiên bản cũ; máy đã cài sẽ không nhận ra bản mới.

```diff
@@ -307,7 +307,7 @@ export const SKILLS: SkillManifest[] = [
     },
     {
         name: 'only-one-idea',
-        version: '0.0.16',
+        version: '0.0.17',
         description:
             'Clarify business problems, define strict scope boundaries, build domain models, update CONTEXT.md & ADRs, and produce a lean concept.md specification.',
         sourceType: 'local',
```
