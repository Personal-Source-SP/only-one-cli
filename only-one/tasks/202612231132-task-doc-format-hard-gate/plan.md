---
status: done
slug: task-doc-format-hard-gate
created_at: 2026-12-23T04:33:17.000Z
started_at: ~
completed_at: 2026-12-23
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Plan: Hard Gate Validator for Task Docs and Mermaid Diagrams

> **Phụ thuộc (`depends_on`)**: Không
>
> **Chế độ Apply (`apply_mode`)**: `current-branch` *(Gợi ý mặc định)*
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + giữ nguyên nhánh để review / mở PR
> - [ ] `new-branch` — Tạo nhánh `task/task-doc-format-hard-gate` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Directory Structure Changes

```text
assets/agents/hooks/
├── hooks.metadata.json                        [MODIFY]
├── pre-tool-dispatcher.mjs                    [MODIFY]
└── lib/
    └── task-doc-validator.mjs                 [NEW]
assets/agents/skills/
├── only-one-idea/scripts/
│   └── validate-concept.ts                    [NEW]
├── only-one-plan/scripts/
│   └── validate-plan.ts                       [MODIFY]
├── only-one-debug/scripts/
│   └── validate-debug.ts                      [MODIFY]
└── only-one-review/scripts/
    └── validate-review.ts                     [MODIFY]
test/core/hook/
└── task-doc-validator.test.ts                 [NEW]
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Zero-dep Hook ESM | `assets/agents/hooks/pre-tool-dispatcher.mjs:55` | Thuần Node.js ESM (`node:fs`, `node:path`), trả `{ decision: 'deny', blockedBy, reason, warnings }` |
| Hook metadata registry | `assets/agents/hooks/hooks.metadata.json:5` | Khai báo `id`, `event`, `profile`, `mode` |
| Validator CLI interface | `assets/agents/skills/only-one-plan/scripts/validate-plan.ts:192` | Nhận đường dẫn qua `process.argv[2]`, in JSON `{ valid, errors, warnings }`, exit `1` khi lỗi |
| Hook test convention | `test/core/hook/installer.test.ts:1` | Vitest suite đặt trong `test/core/hook/` |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Shared Zero-Dep Validator Engine cho 4 Task Docs và Mermaid [NEW]
- **User Story**: As a maintainer, I want one zero-dependency validator engine for `concept.md`, `plan.md`, `debug.md`, `review.md`, and Mermaid diagrams so that both hooks and CLI scripts enforce the exact same rules without crashing on missing `js-yaml`.
- **Before**: `only-one-idea` thiếu `validate-concept.ts`; `validate-plan.ts` và `validate-debug.ts` crash vì thiếu `js-yaml`; không có kiểm tra cú pháp Mermaid tĩnh.
- **After**: `task-doc-validator.mjs` kiểm tra đủ frontmatter, sections, unified diffs, DAG waves và các lỗi Mermaid phổ biến; 4 script `validate-*.ts` đều gọi chung module này.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Tài liệu `concept.md`, `plan.md`, `debug.md`, `review.md` hợp lệ với Mermaid chuẩn đều pass (`valid: true`, `errors: []`).
    - *Serving Files*:
      - `[TEST]` `test/core/hook/task-doc-validator.test.ts`
      - `[NEW]` `assets/agents/hooks/lib/task-doc-validator.mjs`
      - `[NEW]` `assets/agents/skills/only-one-idea/scripts/validate-concept.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-plan/scripts/validate-plan.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-debug/scripts/validate-debug.ts`
      - `[MODIFY]` `assets/agents/skills/only-one-review/scripts/validate-review.ts`
  - *Scenario 2 (Mermaid Error Detection)*: Chặn fence chưa đóng, diagram không hỗ trợ, bẫy `[/` hoặc `[\`, ký tự `&`/`<`/`>` trong label, ngoặc vuông lồng nhau, label có `(`/`)` không bọc ngoặc kép.
    - *Serving Files*:
      - `[TEST]` `test/core/hook/task-doc-validator.test.ts`
      - `[NEW]` `assets/agents/hooks/lib/task-doc-validator.mjs`

```mermaid
flowchart LR
    A["Task doc markdown"] --> B["parseSimpleFrontmatter"]
    B --> C["Doc schema validator"]
    B --> D["validateMermaidBlocks"]
    C --> E["Unified validation result"]
    D --> E
```

### Story 2: Hard Gate `pre:validate-task-doc` trên `PreToolUse` [MODIFY]
- **User Story**: As a user delegating planning to AI agents, I want `pre-tool-dispatcher.mjs` to block malformed task docs before they hit disk so that broken formats and unreadable Mermaid diagrams never slip through.
- **Before**: Agent chỉ được dặn bằng chữ trong `SKILL.md` và có thể ghi `concept.md` hoặc `plan.md` sai chuẩn xuống đĩa.
- **After**: Hook `pre:validate-task-doc` (`minimal`, `fail-closed`) chặn `Write` sai schema/Mermaid, kiểm tra an toàn chunk `Edit` (không báo giả thiếu section nhưng vẫn chặn Mermaid lỗi), và bỏ qua Markdown ngoài `only-one/tasks/`.
- **Key Scenarios**:
  - *Scenario 1 (Write Deny/Allow)*: `Write` `only-one/tasks/20261223-demo/concept.md` thiếu section hoặc sai Mermaid bị `deny` kèm danh sách lỗi rõ ràng.
    - *Serving Files*:
      - `[TEST]` `test/core/hook/task-doc-validator.test.ts`
      - `[MODIFY]` `assets/agents/hooks/pre-tool-dispatcher.mjs`
      - `[MODIFY]` `assets/agents/hooks/hooks.metadata.json`
  - *Scenario 2 (Partial Edit & Non-Task Isolation)*: `Edit` chunk nhỏ trên `plan.md` không bị chặn nhầm vì thiếu frontmatter; `Write` `docs/notes.md` không bị ảnh hưởng.
    - *Serving Files*:
      - `[TEST]` `test/core/hook/task-doc-validator.test.ts`
      - `[MODIFY]` `assets/agents/hooks/pre-tool-dispatcher.mjs`

```mermaid
flowchart LR
    A["PreToolUse Write or Edit"] --> B{"Path in only-one/tasks/?"}
    B -->|"No"| C["Allow immediately"]
    B -->|"Yes"| D{"Write or Edit?"}
    D -->|"Write"| E["Full schema and Mermaid check"]
    D -->|"Edit"| F["Mermaid-only check on chunk"]
    E --> G{"Valid?"}
    F --> G
    G -->|"No"| H["Deny with exact errors"]
    G -->|"Yes"| C
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix
| Test ID | Concept Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `AC-1` | Story 1 (Happy) | `validates well-formed concept.md with valid Mermaid diagram` | Chuỗi `concept.md` đủ frontmatter (`slug`, `status`), 4 sections, 1 block `mermaid` chuẩn | `valid === true`, `errors.length === 0` | Unit | `[x]` |
| `TC-02` | `AC-2` | Story 1 (Mermaid) | `flags broken Mermaid syntax traps with line numbers` | Lần lượt test: fence chưa đóng, `gantt` không hỗ trợ, `[/text]`, raw `&`, raw `<tag>`, nested `[x]`, unquoted `A[Foo (Bar)]` | Mỗi trường hợp trả `valid === false` và `errors` mô tả đúng loại lỗi | Unit | `[x]` |
| `TC-03` | `AC-1` | Story 1 (Docs) | `validates plan.md, debug.md, and review.md without js-yaml` | Chuỗi mẫu hợp lệ và mẫu lỗi (thiếu diff, `incomplete: true` + `verdict: APPROVE`) | Đúng `valid`/`errors` mà không import `js-yaml` | Unit | `[x]` |
| `TC-04` | `AC-3` | Story 2 (Hard Gate) | `denies invalid Write to only-one/tasks/*/concept.md via evaluatePreToolUse` | Event `Write` vào `only-one/tasks/20261223-x/concept.md` có Mermaid chứa `[/trap]` | `decision === 'deny'`, `blockedBy === 'pre:validate-task-doc'` | Unit | `[x]` |
| `TC-05` | `AC-5` | Story 2 (Boundary) | `allows partial Edit chunks without full-doc false positives and still blocks bad Mermaid` | Event `Edit` vào `plan.md` với chunk văn bản thường vs chunk có Mermaid lỗi | Chunk thường → `allow`; chunk Mermaid lỗi → `deny` | Unit | `[x]` |
| `TC-06` | `AC-5` | Story 2 (Isolation) | `ignores markdown files outside only-one/tasks/` | Event `Write` vào `docs/random.md` thiếu frontmatter | `decision === 'allow'` | Unit | `[x]` |

### 3.2. Runtime Sanity & Trial Execution Steps
#### Trial 1: [CLI] Chạy `validate-plan.ts` trực tiếp (zero `js-yaml`)
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-plan/scripts/validate-plan.ts only-one/tasks/202612231132-task-doc-format-hard-gate/plan.md`
- **Kết quả kỳ vọng**: Exit code `0`, in JSON `{ "valid": true, ... }` mà không gặp lỗi `Cannot find module 'js-yaml'`.

#### Trial 2: [CLI] Chạy `validate-concept.ts` trực tiếp
- **Lệnh chạy thử**: `npx tsx assets/agents/skills/only-one-idea/scripts/validate-concept.ts only-one/tasks/202612231132-task-doc-format-hard-gate/concept.md`
- **Kết quả kỳ vọng**: Exit code `0`, in JSON `{ "valid": true, "errors": [] }`.

### Automated Test Execution Commands
- `npx vitest run test/core/hook/task-doc-validator.test.ts`
- `npx vitest run test/core/hook/`

## Section 4. File Changes

### 1. `[NEW]` `test/core/hook/task-doc-validator.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Context**: Bộ test đơn vị xác minh zero-dep validator, kiểm tra Mermaid tĩnh và Hard Gate `pre:validate-task-doc`.
- **Target Symbols / AST Seams**: `validateConceptDoc`, `validatePlanDoc`, `validateDebugDoc`, `validateReviewDoc`, `validateMermaidBlocks`, `evaluatePreToolUse`.
- **Invariants**: Kiểm thử cả chặn đúng lỗi và không chặn nhầm (`Edit` partial chunk, file ngoài `only-one/tasks/`).
- **Depends On**: None.

> **Action**: Tạo test suite bao phủ TC-01 đến TC-06.

**Test Matrix**
- [ ] Happy Path: `concept.md`, `plan.md`, `debug.md`, `review.md` chuẩn đều pass.
- [ ] Boundary / Edge Cases: `Edit` partial chunk không báo giả thiếu section; file ngoài `only-one/tasks/` được bỏ qua.
- [ ] Failure / Error Handling: Chặn đủ lỗi Mermaid phổ biến và trả `decision: 'deny'` kèm `blockedBy: 'pre:validate-task-doc'`.

```diff
diff --git a/test/core/hook/task-doc-validator.test.ts b/test/core/hook/task-doc-validator.test.ts
new file mode 100644
--- /dev/null
+++ b/test/core/hook/task-doc-validator.test.ts
@@ -0,0 +1,115 @@
+import { describe, expect, it } from 'vitest';
+
+import {
+    validateConceptDoc,
+    validateDebugDoc,
+    validateMermaidBlocks,
+    validatePlanDoc,
+    validateReviewDoc,
+} from '../../../assets/agents/hooks/lib/task-doc-validator.mjs';
+import { evaluatePreToolUse } from '../../../assets/agents/hooks/pre-tool-dispatcher.mjs';
+
+const VALID_CONCEPT = `---
+slug: demo-concept
+created_at: 2026-12-23T00:00:00Z
+status: concept
+depends_on: []
+---
+
+# Concept: Demo
+
+## 1. Problem & Goal
+- Context
+
+## 2. Scope Boundaries
+- In-Scope
+
+## 3. Proposed Solution & Core Mechanism
+\`\`\`mermaid
+flowchart LR
+    A["Input State"] -->|"Validate"| B["Output State"]
+\`\`\`
+
+## 4. Critical Risks & Edge Cases
+- Risk 1
+`;
+
+describe('Task Doc Validator & Mermaid Guard', () => {
+    it('validates well-formed concept.md with clean Mermaid diagram (TC-01)', () => {
+        const result = validateConceptDoc(VALID_CONCEPT);
+        expect(result.valid).toBe(true);
+        expect(result.errors).toEqual([]);
+    });
+
+    it('flags broken Mermaid syntax traps with specific errors (TC-02)', () => {
+        expect(validateMermaidBlocks('```mermaid\nflowchart LR\nA["Unclosed').errors[0]).toMatch(/unclosed/i);
+        expect(validateMermaidBlocks('```mermaid\ngantt\n    title Bad\n```').errors[0]).toMatch(/unsupported/i);
+        expect(validateMermaidBlocks('```mermaid\nflowchart LR\n    A[/bad/]\n```').errors[0]).toMatch(/trapezoid|\[\/|\\]/i);
+        expect(validateMermaidBlocks('```mermaid\nflowchart LR\n    A["One & Two"]\n```').errors[0]).toMatch(/&/);
+        expect(validateMermaidBlocks('```mermaid\nflowchart LR\n    A["x < 1"]\n```').errors[0]).toMatch(/<|>/);
+        expect(validateMermaidBlocks('```mermaid\nflowchart LR\n    A["Label [x]"]\n```').errors[0]).toMatch(/nested/i);
+        expect(validateMermaidBlocks('```mermaid\nflowchart LR\n    A[Label (Info)]\n```').errors[0]).toMatch(/quote/i);
+    });
+
+    it('validates plan.md, debug.md, and review.md without js-yaml (TC-03)', () => {
+        const badPlan = '---\nstatus: planned\n---\n## Section 1. Directory Structure Changes\n';
+        expect(validatePlanDoc(badPlan).valid).toBe(false);
+
+        const badDebug = '---\nstatus: debugging\n---\n## Section 1. Diagnosis\n';
+        expect(validateDebugDoc(badDebug).valid).toBe(false);
+
+        const badReview = 'incomplete: true\nverdict: APPROVE\nZero actionable findings\n';
+        expect(validateReviewDoc(badReview).errors[0]).toMatch(/fail-closed/i);
+    });
+
+    it('denies invalid Write to only-one/tasks/*/concept.md via evaluatePreToolUse (TC-04)', () => {
+        const badConcept = VALID_CONCEPT.replace('A["Input State"]', 'A[/bad/]');
+        const outcome = evaluatePreToolUse(
+            {
+                tool: 'Write',
+                filePath: 'only-one/tasks/20261223-demo/concept.md',
+                content: badConcept,
+                cwd: '/tmp/non-existent-repo',
+                ide: 'claude',
+            },
+            { env: { ONLY_ONE_HOOK_PROFILE: 'minimal' }, state: { readFiles: [], editedFiles: [] } },
+        );
+
+        expect(outcome.decision).toBe('deny');
+        expect(outcome.blockedBy).toBe('pre:validate-task-doc');
+        expect(outcome.reason).toContain('pre:validate-task-doc');
+    });
+
+    it('allows partial Edit chunks without false positives and still blocks bad Mermaid (TC-05)', () => {
+        const okEdit = evaluatePreToolUse(
+            {
+                tool: 'Edit',
+                filePath: 'only-one/tasks/20261223-demo/plan.md',
+                content: '- Updated bullet without headings',
+                cwd: '/tmp/non-existent-repo',
+                ide: 'claude',
+            },
+            { env: { ONLY_ONE_HOOK_PROFILE: 'minimal' }, state: { readFiles: [], editedFiles: [] } },
+        );
+        expect(okEdit.decision).toBe('allow');
+
+        const badEdit = evaluatePreToolUse(
+            {
+                tool: 'Edit',
+                filePath: 'only-one/tasks/20261223-demo/concept.md',
+                content: '```mermaid\nflowchart LR\n    A["One & Two"]\n```',
+                cwd: '/tmp/non-existent-repo',
+                ide: 'claude',
+            },
+            { env: { ONLY_ONE_HOOK_PROFILE: 'minimal' }, state: { readFiles: [], editedFiles: [] } },
+        );
+        expect(badEdit.decision).toBe('deny');
+        expect(badEdit.blockedBy).toBe('pre:validate-task-doc');
+    });
+
+    it('ignores markdown files outside only-one/tasks/ (TC-06)', () => {
+        const outcome = evaluatePreToolUse(
+            {
+                tool: 'Write',
+                filePath: 'docs/notes.md',
+                content: '# Plain note without frontmatter',
+                cwd: '/tmp/non-existent-repo',
+                ide: 'claude',
+            },
+            { env: { ONLY_ONE_HOOK_PROFILE: 'minimal' }, state: { readFiles: [], editedFiles: [] } },
+        );
+        expect(outcome.decision).toBe('allow');
+    });
+});
```

### 2. `[NEW]` `assets/agents/hooks/lib/task-doc-validator.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Context**: Cung cấp 1 nguồn sự thật (SSOT) zero-dependency duy nhất kiểm tra frontmatter, cấu trúc task doc và cú pháp Mermaid tĩnh.
- **Target Symbols / AST Seams**: `parseSimpleFrontmatter`, `validateMermaidBlocks`, `validateConceptDoc`, `validatePlanDoc`, `validateDebugDoc`, `validateReviewDoc`, `validateTaskDocByPath`.
- **Invariants**: Không import gói ngoài (`js-yaml`, `mermaid`); không báo giả trên Mermaid comment `%%` hoặc partial `Edit` chunk.
- **Depends On**: `test/core/hook/task-doc-validator.test.ts`.

> **Action**: Xây dựng module validator zero-dependency dùng chung cho hook và script CLI.

```diff
diff --git a/assets/agents/hooks/lib/task-doc-validator.mjs b/assets/agents/hooks/lib/task-doc-validator.mjs
new file mode 100644
--- /dev/null
+++ b/assets/agents/hooks/lib/task-doc-validator.mjs
@@ -0,0 +1,297 @@
+const SUPPORTED_MERMAID_TYPES = /^(flowchart|graph|sequenceDiagram|stateDiagram(?:-v2)?|classDiagram|erDiagram|xychart-beta)\b/;
+const TASK_DOC_PATH_REGEX = /(?:^|\/)only-one\/tasks\/[^/]+\/(concept|plan|debug|review)\.md$/i;
+const TEST_FILE_REGEX = /(\.test\.|\.spec\.|_test\.)/i;
+
+export function parseSimpleFrontmatter(raw) {
+    const data = {};
+    for (const line of String(raw || '').split(/\r?\n/)) {
+        const trimmed = line.trim();
+        if (!trimmed || trimmed.startsWith('#')) continue;
+        const match = trimmed.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
+        if (!match) continue;
+        const key = match[1];
+        let value = match[2].trim();
+        if (value === '~' || value === 'null' || value === '') {
+            data[key] = null;
+        } else if (value === 'true') {
+            data[key] = true;
+        } else if (value === 'false') {
+            data[key] = false;
+        } else if (value.startsWith('[') && value.endsWith(']')) {
+            const inner = value.slice(1, -1).trim();
+            data[key] = inner ? inner.split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')) : [];
+        } else {
+            data[key] = value.replace(/^['"]|['"]$/g, '');
+        }
+    }
+    return data;
+}
+
+function extractFrontmatter(content, label, requiredKeys, errors) {
+    const fmMatch = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
+    if (!fmMatch) {
+        errors.push(`Missing YAML frontmatter in ${label}`);
+        return null;
+    }
+    const fm = parseSimpleFrontmatter(fmMatch[1]);
+    for (const key of requiredKeys) {
+        if (fm[key] === undefined || fm[key] === null || fm[key] === '') {
+            errors.push(`Frontmatter missing ${key}`);
+        }
+    }
+    return fm;
+}
+
+export function validateMermaidBlocks(content) {
+    const errors = [];
+    const lines = String(content || '').split(/\r?\n/);
+    let inBlock = false;
+    let blockNum = 0;
+    let startLine = 0;
+    let blockLines = [];
+
+    const inspectBlock = (num, lineOffset, bodyLines) => {
+        const meaningful = bodyLines
+            .map((text, idx) => ({ text: text.trim(), raw: text, line: lineOffset + idx + 1 }))
+            .filter((item) => item.text && !item.text.startsWith('%%'));
+        if (meaningful.length === 0) {
+            errors.push(`Mermaid block #${num} (line ${lineOffset}): Empty diagram block`);
+            return;
+        }
+        if (!SUPPORTED_MERMAID_TYPES.test(meaningful[0].text)) {
+            errors.push(`Mermaid block #${num} (line ${meaningful[0].line}): Unsupported diagram type "${meaningful[0].text}"`);
+        }
+        for (const item of meaningful.slice(1)) {
+            const { text, line } = item;
+            const unescapedQuotes = text.replace(/\\"/g, '').match(/"/g);
+            if (unescapedQuotes && unescapedQuotes.length % 2 !== 0) {
+                errors.push(`Mermaid block #${num} (line ${line}): Unclosed double quote`);
+            }
+            if (/\[\//.test(text) || /\[\\/.test(text)) {
+                errors.push(`Mermaid block #${num} (line ${line}): Avoid trapezoid token "[/" or "[\\" inside node syntax`);
+            }
+            for (const qm of text.matchAll(/"([^"]*)"/g)) {
+                const label = qm[1];
+                if (label.includes('&')) {
+                    errors.push(`Mermaid block #${num} (line ${line}): Raw "&" inside label; use "and" or "và"`);
+                }
+                if (/[<>]/.test(label)) {
+                    errors.push(`Mermaid block #${num} (line ${line}): Raw "<" or ">" inside label causes HTML conflict`);
+                }
+                if (/\[[^\]]*\]/.test(label)) {
+                    errors.push(`Mermaid block #${num} (line ${line}): Nested unescaped "[...]" inside label`);
+                }
+            }
+            for (const nodeMatch of text.matchAll(/\b[A-Za-z0-9_]+\[([^\]"]+)\]/g)) {
+                const rawLabel = nodeMatch[1];
+                if (/[()&/:]/.test(rawLabel)) {
+                    errors.push(`Mermaid block #${num} (line ${line}): Unquoted node label with special chars "${rawLabel}" — wrap in double quotes`);
+                }
+            }
+            const subgraphMatch = text.match(/^subgraph\s+(.+)$/);
+            if (subgraphMatch && /\s/.test(subgraphMatch[1]) && !/^[A-Za-z0-9_]+\s+\["[^"]+"\]$/.test(subgraphMatch[1])) {
+                errors.push(`Mermaid block #${num} (line ${line}): Invalid subgraph syntax — use \`subgraph Id ["Title"]\``);
+            }
+        }
+    };
+
+    for (let i = 0; i < lines.length; i += 1) {
+        const trimmed = lines[i].trim();
+        if (!inBlock && /^```mermaid\s*$/i.test(trimmed)) {
+            inBlock = true;
+            blockNum += 1;
+            startLine = i + 1;
+            blockLines = [];
+            continue;
+        }
+        if (inBlock && /^```\s*$/.test(trimmed)) {
+            inBlock = false;
+            inspectBlock(blockNum, startLine, blockLines);
+            continue;
+        }
+        if (inBlock) blockLines.push(lines[i]);
+    }
+    if (inBlock) {
+        errors.push(`Mermaid block #${blockNum} (line ${startLine}): Unclosed \`\`\`mermaid code fence`);
+    }
+    return { valid: errors.length === 0, errors };
+}
+
+export function validateConceptDoc(content) {
+    const errors = [];
+    const warnings = [];
+    extractFrontmatter(content, 'concept.md', ['slug', 'status'], errors);
+
+    const requiredHeadings = [
+        { regex: /^## 1\.\s*Problem\b/im, label: '## 1. Problem & Goal' },
+        { regex: /^## 2\.\s*Scope Boundaries\b/im, label: '## 2. Scope Boundaries' },
+        { regex: /^## 3\.\s*Proposed Solution\b/im, label: '## 3. Proposed Solution & Core Mechanism' },
+        { regex: /^## 4\.\s*Critical Risks\b/im, label: '## 4. Critical Risks & Edge Cases' },
+    ];
+    for (const h of requiredHeadings) {
+        if (!h.regex.test(content)) errors.push(`Missing required section: ${h.label}`);
+    }
+    if (!/```mermaid/i.test(content)) {
+        warnings.push('concept.md has no Mermaid diagram in Section 3');
+    }
+    const mermaidRes = validateMermaidBlocks(content);
+    errors.push(...mermaidRes.errors);
+
+    return { valid: errors.length === 0, errors, warnings };
+}
+
+function validateTaskBlocks(sFileContent, errors, warnings, requireTaskType) {
+    const taskBlockRegex = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;
+    const taskMatches = [...sFileContent.matchAll(taskBlockRegex)];
+    if (taskMatches.length === 0) {
+        errors.push('File Changes section contains zero machine-readable file task blocks');
+        return 0;
+    }
+
+    const filesByWave = new Map();
+    taskMatches.forEach((match, idx) => {
+        const filePath = match[2].trim();
+        const startIdx = match.index;
+        const endIdx = idx + 1 < taskMatches.length ? taskMatches[idx + 1].index : sFileContent.length;
+        const singleBlock = sFileContent.slice(startIdx, endIdx);
+
+        if (!/-\s*\*\*Status\*\*:/i.test(singleBlock)) warnings.push(`Task ${idx + 1} (${filePath}): Missing Status`);
+        if (!/-\s*\*\*Depends On\*\*:/i.test(singleBlock)) warnings.push(`Task ${idx + 1} (${filePath}): Missing Depends On`);
+
+        const waveMatch = singleBlock.match(/-\s*\*\*Wave\*\*:\s*`?(\d+)/i);
+        const waveNum = waveMatch ? parseInt(waveMatch[1], 10) : 1;
+        if (!waveMatch) {
+            warnings.push(`Task ${idx + 1} (${filePath}): Missing Wave metadata (defaulting to Wave 1 sequential)`);
+        } else if (waveNum <= 0) {
+            errors.push(`Task ${idx + 1} (${filePath}): Invalid Wave number (must be >= 1)`);
+        }
+
+        const taskTypeMatch = singleBlock.match(/-\s*\*\*Task Type\*\*:\s*`?(code|non-code)`?/i);
+        if (!taskTypeMatch) {
+            if (requireTaskType) {
+                errors.push(`Task ${idx + 1} (${filePath}): Missing or invalid Task Type (must be 'code' or 'non-code')`);
+            } else {
+                warnings.push(`Task ${idx + 1} (${filePath}): Missing Task Type`);
+            }
+        } else if (taskTypeMatch[1].toLowerCase() === 'non-code' && TEST_FILE_REGEX.test(filePath)) {
+            errors.push(`Task ${idx + 1} (${filePath}): Non-code tasks must not target test files`);
+        }
+
+        if (!/```diff[\s\S]*?```/i.test(singleBlock)) {
+            errors.push(`Task ${idx + 1} (${filePath}): Missing Git Unified Diff block`);
+        }
+
+        if (!filesByWave.has(waveNum)) filesByWave.set(waveNum, new Set());
+        const waveFiles = filesByWave.get(waveNum);
+        if (waveFiles.has(filePath)) {
+            errors.push(`Task ${idx + 1} (${filePath}): Multiple tasks in Wave ${waveNum} target the same file`);
+        } else {
+            waveFiles.add(filePath);
+        }
+
+        if (TEST_FILE_REGEX.test(filePath)) {
+            const basePath = filePath.replace(/\.(test|spec)\./, '.').replace(/_test\./, '.');
+            const codeTaskIdx = taskMatches.findIndex((m) => m[2].trim() === basePath);
+            if (codeTaskIdx !== -1 && codeTaskIdx < idx) {
+                errors.push(`Task ${idx + 1} (${filePath}): Pragmatic TDD violation - test task must appear before code task '${basePath}'`);
+            }
+        }
+    });
+    return taskMatches.length;
+}
+
+export function validatePlanDoc(content) {
+    const errors = [];
+    const warnings = [];
+    extractFrontmatter(content, 'plan.md', ['slug', 'status'], errors);
+
+    const s1Index = content.search(/## Section 1\.\s*Directory Structure/i);
+    const sStoryIndex = content.search(/## Section (?:1\.5|2)\.\s*Story Board/i);
+    const sFileIndex = content.search(/## Section (?:2|3|4)\.\s*File Changes/i);
+    const sTestIndex = content.search(/## Section (?:3|4)\.\s*Test Cases/i);
+
+    if (s1Index === -1) errors.push('Missing ## Section 1. Directory Structure Changes');
+    if (sStoryIndex === -1) errors.push('Missing ## Section 2. Story Board');
+    if (sFileIndex === -1) errors.push('Missing ## Section 4 (or 2/3). File Changes');
+    if (sTestIndex === -1) errors.push('Missing ## Section 3 (or 4). Test Cases & Verification Matrix');
+
+    const sFileContent = sFileIndex !== -1
+        ? (sTestIndex > sFileIndex ? content.slice(sFileIndex, sTestIndex) : content.slice(sFileIndex))
+        : '';
+    const taskCount = sFileContent ? validateTaskBlocks(sFileContent, errors, warnings, true) : 0;
+
+    const mermaidRes = validateMermaidBlocks(content);
+    errors.push(...mermaidRes.errors);
+
+    return { valid: errors.length === 0, taskCount, errors, warnings };
+}
+
+export function validateDebugDoc(content) {
+    const errors = [];
+    const warnings = [];
+    extractFrontmatter(content, 'debug.md', ['status'], errors);
+
+    const s1Index = content.search(/## Section 1\.\s*(?:Diagnosis|Reproduction & Root Cause)/i);
+    const sFileIndex = content.search(/## Section (?:2|3|4)\.\s*(?:Patch File Task Blocks|File Changes)/i);
+    const sTestIndex = content.search(/## Section (?:3|4)\.\s*(?:Test Cases|Verification)/i);
+
+    if (s1Index === -1) errors.push('Missing ## Section 1. Diagnosis & Directory Structure Changes');
+    if (sFileIndex === -1) errors.push('Missing ## Section 4 (or 2). File Changes');
+    const s3Matches = [...content.matchAll(/^## Section 3\.\s*[^\r\n]+/gim)];
+    if (s3Matches.length > 1) errors.push('Duplicate Section 3 heading detected in debug.md');
+    else if (s3Matches.length === 0 && sTestIndex === -1) errors.push('Missing ## Section 3 (or 4). Test Cases & Verification Matrix');
+
+    const sFileContent = sFileIndex !== -1
+        ? (sTestIndex > sFileIndex ? content.slice(sFileIndex, sTestIndex) : content.slice(sFileIndex))
+        : '';
+    const taskCount = sFileContent ? validateTaskBlocks(sFileContent, errors, warnings, false) : 0;
+
+    const mermaidRes = validateMermaidBlocks(content);
+    errors.push(...mermaidRes.errors);
+
+    return { valid: errors.length === 0, taskCount, errors, warnings };
+}
+
+export function validateReviewDoc(content) {
+    const errors = [];
+    const findingMatches = [...content.matchAll(/### ((?:FINDING|REV-[A-Z]+|OCR-[A-Z]+)-\d+)\s*[:—-]\s*([^\r\n]+)/g)];
+    const statusCounts = {};
+
+    findingMatches.forEach((m) => {
+        const findingId = m[1];
+        const blockContent = content.slice(m.index);
+        const statusMatch = blockContent.match(/-\s*\*\*Status\*\*:\s*`?([A-Z_]+)`?/i);
+        const status = statusMatch ? statusMatch[1].toUpperCase() : 'UNKNOWN';
+        statusCounts[status] = (statusCounts[status] || 0) + 1;
+        if ((status === 'OPEN' || status === 'SELECTED') && !/```diff[\s\S]*?```/i.test(blockContent)) {
+            errors.push(`${findingId}: Open/Selected finding missing executable unified diff`);
+        }
+    });
+
+    if (/^incomplete:\s*true/m.test(content) && /^verdict:\s*APPROVE/m.test(content)) {
+        errors.push('Fail-closed violation: incomplete review cannot carry verdict APPROVE');
+    }
+    if (findingMatches.length === 0 && !content.includes('Zero actionable findings')) {
+        errors.push('Review document contains no structured findings');
+    }
+    const mermaidRes = validateMermaidBlocks(content);
+    errors.push(...mermaidRes.errors);
+
+    return { valid: errors.length === 0, totalFindings: findingMatches.length, statusCounts, errors };
+}
+
+export function validateTaskDocByPath(filePath, content, options = {}) {
+    const normalized = String(filePath || '').replace(/\\/g, '/');
+    const match = normalized.match(TASK_DOC_PATH_REGEX);
+    if (!match) return { checked: false, valid: true, errors: [], warnings: [] };
+
+    const kind = match[1].toLowerCase();
+    if (options.isPartialEdit) {
+        const mermaidRes = validateMermaidBlocks(content);
+        return { checked: true, kind, valid: mermaidRes.valid, errors: mermaidRes.errors, warnings: [] };
+    }
+
+    const validators = {
+        concept: validateConceptDoc,
+        plan: validatePlanDoc,
+        debug: validateDebugDoc,
+        review: validateReviewDoc,
+    };
+    const res = validators[kind](content);
+    return { checked: true, kind, ...res };
+}
```

### 3. `[MODIFY]` `assets/agents/hooks/hooks.metadata.json`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Đăng ký Hard Gate `pre:validate-task-doc` vào metadata registry của hook.
- **Target Symbols / AST Seams**: `version`, `hooks`.
- **Invariants**: `profile: "minimal"`, `mode: "fail-closed"`.
- **Depends On**: `assets/agents/hooks/lib/task-doc-validator.mjs`.

> **Action**: Nâng version lên `1.3.0` và thêm entry `pre:validate-task-doc`.

```diff
diff --git a/assets/agents/hooks/hooks.metadata.json b/assets/agents/hooks/hooks.metadata.json
--- a/assets/agents/hooks/hooks.metadata.json
+++ b/assets/agents/hooks/hooks.metadata.json
@@ -1,10 +1,11 @@
 {
-  "version": "1.2.0",
+  "version": "1.3.0",
   "managedMarkers": ["pre-tool-dispatcher.mjs", "post-stop-dispatcher.mjs"],
   "hooks": [
     { "id": "pre:no-secrets", "event": "PreToolUse", "profile": "minimal", "mode": "fail-closed" },
     { "id": "pre:protect-configs", "event": "PreToolUse", "profile": "minimal", "mode": "fail-closed" },
+    { "id": "pre:validate-task-doc", "event": "PreToolUse", "profile": "minimal", "mode": "fail-closed" },
     { "id": "pre:block-heavy-planning", "event": "PreToolUse", "profile": "minimal", "mode": "fail-closed" },
```

### 4. `[MODIFY]` `assets/agents/hooks/pre-tool-dispatcher.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Tích hợp Hard Gate kiểm tra task doc & Mermaid ngay trước khi `Write` hoặc `Edit`.
- **Target Symbols / AST Seams**: `evaluatePreToolUse`.
- **Invariants**: Chạy fail-closed trên `minimal+`; chỉ chặn file khớp `only-one/tasks/*/{concept,plan,debug,review}.md`.
- **Depends On**: `assets/agents/hooks/lib/task-doc-validator.mjs`.

> **Action**: Import `validateTaskDocByPath` và thêm gate `pre:validate-task-doc` trong `evaluatePreToolUse`.

```diff
diff --git a/assets/agents/hooks/pre-tool-dispatcher.mjs b/assets/agents/hooks/pre-tool-dispatcher.mjs
--- a/assets/agents/hooks/pre-tool-dispatcher.mjs
+++ b/assets/agents/hooks/pre-tool-dispatcher.mjs
@@ -12,6 +12,7 @@ import {
     readBoundedStdin,
 } from './lib/hook-core.mjs';
 import { saveSessionCheckpoint, shouldSuggestPlanToConceptCompact } from './lib/session-memory.mjs';
+import { validateTaskDocByPath } from './lib/task-doc-validator.mjs';
 
 const SECRET_REGEX = /(sk-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16}|postgres:\/\/[^:\s]+:[^@\s]+@|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY)/;
 const PROTECTED_CONFIG_REGEX = /(\.agents\/hooks|\.claude\/hooks|\.gemini\/(config\/)?hooks|\.claude\/settings\.json|hooks\.json|eslint\.config\.|\.prettierrc)/i;
@@ -66,6 +67,21 @@ export function evaluatePreToolUse(event, options = {}) {
         }
     }
 
+    // 2b. pre:validate-task-doc (minimal+, fail-closed)
+    if ((event.tool === 'Write' || event.tool === 'Edit') && isHookEnabled('pre:validate-task-doc', 'minimal', env)) {
+        const docCheck = validateTaskDocByPath(normFile, event.content, { isPartialEdit: event.tool === 'Edit' });
+        if (docCheck.checked && !docCheck.valid) {
+            const preview = docCheck.errors.slice(0, 5).map((err) => `- ${err}`).join('\n');
+            const extra = docCheck.errors.length > 5 ? `\n- ... (+${docCheck.errors.length - 5} lỗi khác)` : '';
+            return {
+                decision: 'deny',
+                blockedBy: 'pre:validate-task-doc',
+                reason: `🛑 [pre:validate-task-doc] Tài liệu '${basename(normFile)}' sai chuẩn hoặc lỗi Mermaid:\n${preview}${extra}`,
+                warnings,
+            };
+        }
+    }
+
     // 3. pre:block-heavy-planning (minimal+, fail-closed)
     if ((event.tool === 'Bash' || event.tool === 'PowerShell') && isHookEnabled('pre:block-heavy-planning', 'minimal', env)) {
```

### 5. `[NEW]` `assets/agents/skills/only-one-idea/scripts/validate-concept.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: `only-one-idea` hiện chưa có CLI validator cho `concept.md`.
- **Target Symbols / AST Seams**: `validateConceptDoc`.
- **Invariants**: Reuse `task-doc-validator.mjs` (zero `js-yaml`).
- **Depends On**: `assets/agents/hooks/lib/task-doc-validator.mjs`.

> **Action**: Tạo CLI wrapper `validate-concept.ts` gọi chung `validateConceptDoc`.

```diff
diff --git a/assets/agents/skills/only-one-idea/scripts/validate-concept.ts b/assets/agents/skills/only-one-idea/scripts/validate-concept.ts
new file mode 100644
--- /dev/null
+++ b/assets/agents/skills/only-one-idea/scripts/validate-concept.ts
@@ -0,0 +1,16 @@
+import { existsSync, readFileSync } from 'node:fs';
+import { resolve } from 'node:path';
+
+import { validateConceptDoc } from '../../../hooks/lib/task-doc-validator.mjs';
+
+export { validateConceptDoc };
+
+if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
+    const conceptPath = process.argv[2];
+    if (!conceptPath || !existsSync(conceptPath)) {
+        console.error('Usage: npx tsx validate-concept.ts <path-to-concept.md>');
+        process.exit(1);
+    }
+    const result = validateConceptDoc(readFileSync(conceptPath, 'utf8'));
+    console.log(JSON.stringify(result, null, 2));
+    if (!result.valid) process.exit(1);
+}
```

### 6. `[MODIFY]` `assets/agents/skills/only-one-plan/scripts/validate-plan.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Script hiện crash `Cannot find module 'js-yaml'` và chưa kiểm tra Mermaid.
- **Target Symbols / AST Seams**: `validatePlan`.
- **Invariants**: Giữ nguyên export `validatePlan` và CLI exit contract.
- **Depends On**: `assets/agents/hooks/lib/task-doc-validator.mjs`.

> **Action**: Chuyển `validate-plan.ts` sang ủy quyền cho `validatePlanDoc` từ shared engine.

```diff
diff --git a/assets/agents/skills/only-one-plan/scripts/validate-plan.ts b/assets/agents/skills/only-one-plan/scripts/validate-plan.ts
--- a/assets/agents/skills/only-one-plan/scripts/validate-plan.ts
+++ b/assets/agents/skills/only-one-plan/scripts/validate-plan.ts
@@ -1,201 +1,18 @@
 import { existsSync, readFileSync } from 'node:fs';
 import { resolve } from 'node:path';
-import yaml from 'js-yaml';
+
+import { validatePlanDoc } from '../../../hooks/lib/task-doc-validator.mjs';
 
 export interface PlanValidationResult {
     valid: boolean;
     taskCount: number;
     errors: string[];
     warnings: string[];
 }
 
 export function validatePlan(content: string): PlanValidationResult {
-    const errors: string[] = [];
-    const warnings: string[] = [];
-    // ... delegated to shared zero-dep engine
-    return { valid: errors.length === 0, taskCount: 0, errors, warnings };
+    return validatePlanDoc(content) as PlanValidationResult;
 }
 
 if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
     const planPath = process.argv[2];
     if (!planPath || !existsSync(planPath)) {
         console.error('Usage: npx tsx validate-plan.ts <path-to-plan.md>');
         process.exit(1);
     }
     const result = validatePlan(readFileSync(planPath, 'utf8'));
     console.log(JSON.stringify(result, null, 2));
     if (!result.valid) process.exit(1);
 }
```

### 7. `[MODIFY]` `assets/agents/skills/only-one-debug/scripts/validate-debug.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Script hiện phụ thuộc `js-yaml` và trùng lặp logic với `validate-plan.ts`.
- **Target Symbols / AST Seams**: `validateDebugDoc`.
- **Invariants**: Giữ nguyên export `validateDebugDoc` và CLI exit contract.
- **Depends On**: `assets/agents/hooks/lib/task-doc-validator.mjs`.

> **Action**: Ủy quyền `validate-debug.ts` cho shared zero-dep engine.

```diff
diff --git a/assets/agents/skills/only-one-debug/scripts/validate-debug.ts b/assets/agents/skills/only-one-debug/scripts/validate-debug.ts
--- a/assets/agents/skills/only-one-debug/scripts/validate-debug.ts
+++ b/assets/agents/skills/only-one-debug/scripts/validate-debug.ts
@@ -1,169 +1,18 @@
 import { existsSync, readFileSync } from 'node:fs';
 import { resolve } from 'node:path';
-import yaml from 'js-yaml';
+
+import { validateDebugDoc as sharedValidateDebugDoc } from '../../../hooks/lib/task-doc-validator.mjs';
 
 export interface DebugValidationResult {
     valid: boolean;
     taskCount: number;
     errors: string[];
     warnings: string[];
 }
 
 export function validateDebugDoc(content: string): DebugValidationResult {
-    // ... delegated to shared zero-dep engine
-    return { valid: true, taskCount: 0, errors: [], warnings: [] };
+    return sharedValidateDebugDoc(content) as DebugValidationResult;
 }
 
 if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
     const target = process.argv[2];
     if (!target || !existsSync(target)) {
         console.error('Usage: npx tsx validate-debug.ts <path-to-debug.md>');
         process.exit(1);
     }
     const result = validateDebugDoc(readFileSync(target, 'utf8'));
     console.log(JSON.stringify(result, null, 2));
     if (!result.valid) process.exit(1);
 }
```

### 8. `[MODIFY]` `assets/agents/skills/only-one-review/scripts/validate-review.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Context**: Đồng bộ `validate-review.ts` về cùng SSOT validator và bổ sung kiểm tra Mermaid.
- **Target Symbols / AST Seams**: `validateReviewDoc`.
- **Invariants**: Giữ nguyên export `validateReviewDoc` và CLI exit contract.
- **Depends On**: `assets/agents/hooks/lib/task-doc-validator.mjs`.

> **Action**: Ủy quyền `validate-review.ts` cho shared zero-dep engine.

```diff
diff --git a/assets/agents/skills/only-one-review/scripts/validate-review.ts b/assets/agents/skills/only-one-review/scripts/validate-review.ts
--- a/assets/agents/skills/only-one-review/scripts/validate-review.ts
+++ b/assets/agents/skills/only-one-review/scripts/validate-review.ts
@@ -1,55 +1,18 @@
 import { existsSync, readFileSync } from 'node:fs';
 import { resolve } from 'node:path';
+
+import { validateReviewDoc as sharedValidateReviewDoc } from '../../../hooks/lib/task-doc-validator.mjs';
 
 export interface ReviewValidationResult {
     valid: boolean;
     totalFindings: number;
     statusCounts: Record<string, number>;
     errors: string[];
 }
 
 export function validateReviewDoc(content: string): ReviewValidationResult {
-    // ... delegated to shared zero-dep engine
-    return { valid: true, totalFindings: 0, statusCounts: {}, errors: [] };
+    return sharedValidateReviewDoc(content) as ReviewValidationResult;
 }
 
 if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
     const target = process.argv[2];
     if (!target || !existsSync(target)) {
         console.error('Usage: npx tsx validate-review.ts <path-to-review.md>');
         process.exit(1);
     }
     const result = validateReviewDoc(readFileSync(target, 'utf8'));
     console.log(JSON.stringify(result, null, 2));
     if (!result.valid) process.exit(1);
 }
```
