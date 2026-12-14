---
status: done
slug: deterministic-eslint-governance
created_at: 2026-12-14T02:25:00.000Z
started_at: 2026-12-14
completed_at: 2026-12-14
pr_url: ~
branch: ~
---

# Plan: Deterministic ESLint Governance & Prose-to-Linter Architecture

## Section 1. Directory Structure Changes

```text
assets/devenv/linter/
├── [NEW]    manifest.json                                    # Registry SSOT quản lý stack, version, globs, parser
├── [MODIFY] index.js                                         # Export plugin từ các thư mục nhóm stack
├── [MODIFY] presets/index.js                                 # Thêm preset global, nextjs, nestjs, design-system, i18n
└── rules/
    ├── [DELETE] architectural-boundaries.js                  # Chuyển vào rules/global/
    ├── [DELETE] async-safety.js                              # Chuyển vào rules/global/
    ├── [DELETE] interface-member-ordering.js                 # Chuyển vào rules/global/
    ├── [DELETE] page-file-isolation.js                       # Chuyển vào rules/nextjs/
    ├── [DELETE] react-hooks-order.js                         # Chuyển vào rules/nextjs/
    ├── [DELETE] strict-design-tokens.js                      # Chuyển vào rules/design-system/
    ├── [DELETE] strict-i18n.js                               # Chuyển vào rules/i18n/
    ├── global/
    │   ├── [NEW] architectural-boundaries.js                 # Rule ranh giới tầng (di dời từ rules/)
    │   ├── [NEW] async-safety.js                             # Rule an toàn async (di dời từ rules/)
    │   ├── [NEW] interface-member-ordering.js                # Rule thứ tự thuộc tính interface (di dời từ rules/)
    │   ├── [NEW] no-trivial-assertions.js                    # Chặn toBeDefined/toBeTruthy/toBe(true) (từ anti-tautology)
    │   └── [NEW] no-direct-return-await.js                   # Chặn return await trực tiếp (từ Next/Nest skills)
    ├── nextjs/
    │   ├── [NEW] page-file-isolation.js                      # Rule tách biệt page.tsx (di dời từ rules/)
    │   ├── [NEW] react-hooks-order.js                        # Rule thứ tự React hooks (di dời từ rules/)
    │   ├── [NEW] props-must-be-type-alias.js                 # Bắt buộc *Props dùng type alias, cấm inline object props
    │   ├── [NEW] no-raw-fetch-in-ui.js                       # Chặn fetch/axios thô trong UI .tsx
    │   ├── [NEW] no-nested-inline-object-type.js             # Chặn object type lồng vô danh trong types/
    │   ├── [NEW] no-domain-types-in-tsx.js                   # Chặn khai báo domain type/interface ngoài *Props trong .tsx
    │   └── [NEW] no-server-import-in-client.js               # Chặn import module server/node trong file 'use client'
    ├── nestjs/
    │   ├── [NEW] no-db-in-controller.js                      # Chặn EntityManager/Repository trong *.controller.ts
    │   ├── [NEW] no-http-in-service.js                       # Chặn HTTP/Swagger decorators trong *.service.ts
    │   ├── [NEW] no-types-in-service.js                      # Chặn khai báo interface/type trong *.service.ts
    │   ├── [NEW] no-db-coupling-in-dto.js                    # Chặn import entity/ORM trong *.dto.ts
    │   ├── [NEW] no-hardcoded-exception-string.js            # Chặn chuỗi cứng trong throw new *Exception(...)
    │   └── [NEW] no-entity-in-shared.js                      # Chặn import modules/app.module/InjectRepository trong shared/
    ├── design-system/
    │   └── [NEW] strict-design-tokens.js                     # Rule cấm hex màu cứng (di dời từ rules/)
    └── i18n/
        └── [NEW] strict-i18n.js                              # Rule cấm chữ cứng trong JSX (di dời từ rules/)

src/
├── core/
│   ├── assets/
│   │   └── [MODIFY] types.ts                                 # Thêm 'linter' vào AssetType
│   └── linter/
│       └── [NEW]    sync.ts                                  # Engine detect stack, inspect ADD/UPDATE/DELETE, copy nhóm rule
└── commands/
    └── setup/
        └── [MODIFY] command.ts                               # Thêm --linter [stacks] và --severity <warn|error>

assets/agents/
├── rules/
│   ├── [MODIFY] 02-typescript-architecture.md                # Cắt câu lặp tsconfig/ESLint (noImplicitAny/any)
│   └── [MODIFY] index.ts                                     # Bump version typescript-architecture
├── combos/
│   └── [MODIFY] index.ts                                     # Thêm only-one-eslint-setup vào only-one-setup (0.0.25)
└── skills/
    ├── [MODIFY] index.ts                                     # Đăng ký only-one-eslint-setup, bump clean/evolve/dev skills
    ├── only-one-eslint-setup/
    │   └── [NEW]    SKILL.md                                 # Admin skill Proposal-First nạp ESLint v9 theo nhóm stack
    ├── only-one-clean/
    │   ├── [NEW]    assets/eslint-rule-proposal-template.md  # Template mẫu đề xuất ESLint rule mới cho user xác nhận
    │   ├── [MODIFY] SKILL.md                                 # Gắn cổng Kim tự tháp ngược + template đề xuất rule mới
    │   └── [MODIFY] scripts/auto-archive.ts                  # Lint only-one/rules/*.md và stage cải tiến eslint/linter
    ├── only-one-evolve/
    │   ├── [MODIFY] SKILL.md                                 # Gắn 3-Tier Inverse Pyramid Gate + luồng lưu rule từ dự án về nguồn gốc
    │   └── [MODIFY] scripts/scaffold-linter-rule.ts          # Hỗ trợ --stack, --from <rule-file> (harvest) và --register vào manifest.json
    ├── anti-tautology-testing/
    │   └── [MODIFY] SKILL.md                                 # Nén luật matcher đã chuyển sang global/no-trivial-assertions
    ├── only-one-nestjs-development/
    │   └── [MODIFY] SKILL.md                                 # Gắn bảng [ENFORCED BY ESLINT] và cắt mục lặp Reuse-First
    ├── only-one-nextjs-development/
    │   └── [MODIFY] SKILL.md                                 # Gắn bảng [ENFORCED BY ESLINT] cho các rule đã chuyển
    ├── only-one-debug/
    │   ├── [NEW]    assets/debug-template.md                 # Tách 140 dòng khung mẫu debug.md khỏi SKILL.md
    │   └── [MODIFY] SKILL.md                                 # Trỏ sang assets/debug-template.md, xóa Role lặp
    ├── only-one-plan/
    │   └── [MODIFY] SKILL.md                                 # Trỏ sang assets/plan-template.md, xóa Role lặp
    ├── only-one-idea/
    │   └── [MODIFY] SKILL.md                                 # Trỏ sang assets/concept-template.md & c4-diagrams
    ├── only-one-apply/
    │   └── [MODIFY] SKILL.md                                 # Xóa đoạn lặp đầu file và câu nhắc Prettier
    ├── only-one-review/
    │   └── [MODIFY] SKILL.md                                 # Xóa 2 dòng mâu thuẫn OCR cũ và khung lặp validate-review
    ├── only-one-flash/
    │   └── [MODIFY] SKILL.md                                 # Xóa Role lặp và câu nhắc ESLint/Prettier
    ├── only-one-conflict/
    │   └── [MODIFY] SKILL.md                                 # Xóa chữ lặp logic scan-conflicts.ts và Role lặp
    ├── only-one-pr-git/
    │   └── [MODIFY] SKILL.md                                 # Xóa chữ lặp logic check-git-status.ts và Role lặp
    └── task-lifecycle-resolution/
        └── [DELETE] SKILL.md                                 # Xóa skill thừa (100% trùng only-one-clean)

test/
├── core/linter/
│   ├── [NEW] sync.test.ts                                    # Test detect stack, inspect, copy theo nhóm, prune, lockfile
│   └── [NEW] grouped-rules.test.ts                           # RuleTester ESLint v9 cho các rule mới (global/nextjs/nestjs)
└── commands/setup/
    └── [NEW] linter.test.ts                                  # Test CLI only-one setup --linter --dry-run/--yes --json
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Lockfile SSOT | `src/core/assets/lockfile.ts:25-121` | Tái sử dụng `readInstalledLockfile`, `recordInstalledAssetsBatch`, `removeInstalledAsset` (không tạo lockfile mới). |
| Package Root Resolution | `src/core/runtime/package-root.ts:5-25` | Dùng `resolvePackageRoot(import.meta.url)` rồi nối `assets/devenv/linter` (không dùng alias `@assets/eslint-rules/` chưa map trong `postbuild-paths.cjs`). |
| Setup CLI Facade | `src/commands/setup/command.ts:38-174` | Thêm mode mới vào `resolveMode`, hỗ trợ `--dry-run`, `--yes`, `--json` không hỏi interactive. |
| Admin Skill Proposal Gate | `assets/agents/skills/only-one-agent-setup/SKILL.md:1-56` | Bắt buộc chạy `--dry-run --json`, in bảng `[ADD]`/`[UPDATE]`/`[DELETE]`, chờ user duyệt mới chạy `--yes --json`. |
| ESLint v9 Rule Testing | `test/core/linter/architectural-boundaries.test.ts:1-40` | Dùng `RuleTester` của `eslint` (v9 Flat Config) kiểm thử cả `valid` và `invalid` cases. |

---

## Section 2. Story Board (User Journey & Feature Scenarios)

### Kết quả Kiểm kê Toàn bộ 27 Skills + 3 Rules (Lauren Tan Audit Matrix)
| Nhóm phân loại | Danh sách Assets | Hành động triển khai |
| :--- | :--- | :--- |
| **`[MOVE-TO-ESLINT]` (Chuyển sang ESLint v9)** | `anti-tautology-testing`, `only-one-nestjs-development`, `only-one-nextjs-development` | Trích 13 AST rules mới vào `global/`, `nextjs/`, `nestjs/`; nén dòng trùng trong `SKILL.md` thành `[ENFORCED BY ESLINT]`. |
| **`[TRIM-REDUNDANT]` (Nâng cấp & cắt chữ lặp)** | `rules/02-typescript-architecture.md`, `only-one-clean`, `only-one-evolve`, `only-one-debug`, `only-one-plan`, `only-one-idea`, `only-one-apply`, `only-one-review`, `only-one-flash`, `only-one-conflict`, `only-one-pr-git`, `task-lifecycle-resolution` | Cắt câu lặp `tsconfig`/ESLint/Prettier/script/template; sửa mâu thuẫn OCR trong `only-one-review`; tách `debug-template.md`; xóa hẳn `task-lifecycle-resolution` và gộp vào `only-one-clean`. |
| **`[KEEP-JUDGMENT]` (Giữ nguyên Markdown)** | `rules/01`, `rules/03`, `api-tester`, `browser-tester`, `c4-diagrams`, `codebase-scout`, `gherkin-authoring`, `karpathy-ste100-discipline`, `only-one-agent-setup`, `only-one-do`, `only-one-doctor`, `only-one-ide-setup`, `only-one-publish`, `sparring-partner`, `terminal-runner` | Giữ nguyên vì chứa quy trình phối hợp, ranh giới phán đoán nghiệp vụ hoặc hợp đồng worker không thể kiểm tra bằng AST. |

### Story 1: Nạp ESLint v9 theo nhóm Stack qua `/only-one-eslint-setup` `[NEW]`
- **User Story**: Là developer, tôi muốn chạy `/only-one-eslint-setup` để tự động nhận diện stack dự án và copy đúng nhóm ESLint v9 rules độc lập sau khi duyệt đề xuất.
- **Before**: Kho `assets/devenv/linter/` nằm rời rạc, không phân nhóm stack, không có lệnh cài vào repo đích.
- **After**: `only-one setup --linter --dry-run --json` tự quét `package.json`, báo cáo `[ADD]`/`[UPDATE]`/`[DELETE]` kèm kiểm tra TypeScript parser; sau khi duyệt sẽ copy từng thư mục nhóm (`global/`, `nextjs/`, `nestjs/`) cùng `only-one.config.mjs` độc lập và cập nhật `only-one/installed.json`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Repo Next.js chạy `--linter --dry-run --json` → tự phát hiện `global,nextjs`, đề xuất `[ADD]` các rule của 2 nhóm này, duyệt → copy độc lập và ghi lockfile.
  - *Scenario 2 (Boundary / Edge Cases)*: Repo đã cài v1.0.0 và có 1 rule bị gỡ khỏi manifest → báo cáo rõ `[UPDATE]` và `[DELETE]` khi dùng `--prune`.
  - *Scenario 3 (Failure / Error Handling)*: Repo TypeScript chưa cài `typescript-eslint` → báo cáo đề xuất gắn `parserWarning` rõ ràng thay vì fail ngầm khi chạy `eslint`.

```mermaid
flowchart LR
    U["User gọi /only-one-eslint-setup"] --> D["only-one setup --linter --dry-run --json"]
    D --> P["Báo cáo ADD / UPDATE / DELETE + Parser Check"]
    P -->|"User duyệt"| A["Copy nhóm thư mục rules/ và sinh only-one.config.mjs"]
    A --> L["Cập nhật only-one/installed.json và chạy npx eslint"]
```

### Story 2: Cổng Kim tự tháp ngược trong `/only-one-clean` và `/only-one-evolve` `[MODIFY]`
- **User Story**: Là kỹ sư bảo trì hệ thống, tôi muốn `/only-one-clean` và `/only-one-evolve` phân tách quy tắc code sang ESLint rule thay vì nhồi vào file Markdown.
- **Before**: Mọi bài học sau task đều ghi vào `only-one/rules/*.md` hoặc `SKILL.md`; `scaffold-linter-rule.ts` trỏ sai thư mục `eslint-rules/rules/`.
- **After**: Hai skill ép kiểm tra khả năng bắt bằng AST/Type trước; `scaffold-linter-rule.ts --stack <global|nextjs|nestjs>` sinh rule đúng nhóm thư mục; `auto-archive.ts --lint` kiểm soát kích thước `only-one/rules/*.md`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Bài học có tính chất cú pháp (VD: cấm `return await`) → định tuyến thành đề xuất ESLint rule nhóm `global` và nén dòng MD.
  - *Scenario 2 (Boundary / Edge Cases)*: Bài học mang tính nghiệp vụ thuần (VD: quy trình duyệt PR) → ghi ngắn gọn STE-100 vào `only-one/rules/<domain>.md`.
  - *Scenario 3 (Failure / Error Handling)*: File `only-one/rules/<domain>.md` vượt ngưỡng 4 KB → `auto-archive.ts --lint` báo `valid: false` và liệt kê file quá khổ.

```mermaid
flowchart LR
    I["Bài học từ Task hoặc Improvements"] --> G{"Kiểm tra bằng AST hoặc Type được?"}
    G -->|"Có"| E["scaffold-linter-rule.ts --stack global/nextjs/nestjs"]
    E --> C["Nén hoặc xóa chữ trùng trong Markdown"]
    G -->|"Không (Nghiệp vụ)"| M["Ghi súc tích vào rules hoặc SKILL.md"]
```

---

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix (Tầng Code BDD)
| Test ID | Nhóm | Given (Bối cảnh) | When (Hành động) | Then (Kết quả kiểm chứng được) |
| :--- | :--- | :--- | :--- | :--- |
| TC-01 | Happy Path (`sync.ts`) | Repo tạm có `package.json` chứa `next` và `typescript-eslint` | Gọi `detectProjectStacks(tmpDir)` | Trả về `stacks: ['global', 'nextjs']`, `hasTypeScriptParser: true`, `parserWarning: undefined`. |
| TC-02 | Happy Path (`sync.ts`) | Repo tạm có `package.json` chứa `@nestjs/core` và chưa cài linter | Gọi `inspectLinterSync(tmpDir)` rồi `applyLinterSync(tmpDir, { severity: 'warn' })` | `inspect` trả toàn bộ rules thuộc `global` + `nestjs` trạng thái `add`; `apply` copy đúng 2 thư mục con `eslint-rules/global/`, `eslint-rules/nestjs/`, sinh `only-one.config.mjs` với mức `warn`, và ghi `installed.linter` vào `only-one/installed.json`. |
| TC-03 | Boundary (`sync.ts`) | Repo đã cài rule cũ không còn trong manifest | Gọi `applyLinterSync(tmpDir, { prune: true })` | Xóa file rule mồ côi trên đĩa và gỡ key khỏi `installed.linter` trong `only-one/installed.json`. |
| TC-04 | Failure/Warning (`sync.ts`) | Repo có `typescript` nhưng thiếu `@typescript-eslint/parser` và `typescript-eslint` | Gọi `inspectLinterSync(tmpDir)` | Trả về `hasTypeScriptParser: false` kèm chuỗi `parserWarning` hướng dẫn cài parser. |
| TC-05 | Happy + Invalid (`grouped-rules.test.ts`) | 13 ESLint v9 AST rules mới (`global/`, `nextjs/`, `nestjs/`) | Chạy ESLint `RuleTester` với bộ mẫu hợp lệ và vi phạm | 100% mẫu hợp lệ qua (0 lỗi), 100% mẫu vi phạm báo đúng `messageId` kỳ vọng. |
| TC-06 | CLI (`setup --linter`) | Chạy `createSetupCommand` với `--linter global,nestjs --dry-run --json` | Thực thi `parseAsync` | In JSON hợp lệ gồm `mode: "linter"`, `detectedStacks`, `actions` (`add`/`update`/`delete`), không ghi file nào xuống đĩa. |
| TC-07 | Script (`scaffold-linter-rule.ts`) | Gọi `scaffoldLinterRule({ ruleSlug: 'demo-rule', description: 'Demo', astNode: 'CallExpression', stack: 'nestjs' })` | Thực thi hàm với `targetDir` tạm | Tạo file tại `<targetDir>/nestjs/demo-rule.js` với export pure ESM hợp lệ. |

### 3.2. Runtime Sanity & Trial Execution Steps (Tầng Runtime BDD)

#### Trial 1: [CLI] Kiểm thử dry-run JSON trên repo thật
- Lệnh: `npx tsx src/index.ts setup --linter --dry-run --json`
- Kỳ vọng: Exit code `0`, stdout là JSON hợp lệ có `"mode": "linter"`, `"detectedStacks"` chứa `"global"`, và mảng `"items"` gắn thẻ `"action": "ADD"`.

#### Trial 2: [CLI] Kiểm thử nạp độc lập vào thư mục tạm
- Lệnh: Tạo thư mục tạm có `package.json` mẫu (`next` / `@nestjs/core`), chạy `npx tsx src/index.ts setup <tmpDir> --linter global,nestjs --severity warn --yes --json`
- Kỳ vọng: Exit code `0`, tạo `<tmpDir>/eslint-rules/global/*.js`, `<tmpDir>/eslint-rules/nestjs/*.js`, `<tmpDir>/eslint-rules/only-one.config.mjs`, và `<tmpDir>/only-one/installed.json` có key `"linter"`.

#### Trial 3: [CLI] Kiểm thử script `auto-archive.ts --lint` và `scaffold-linter-rule.ts --help`
- Lệnh: `npx tsx assets/agents/skills/only-one-clean/scripts/auto-archive.ts --lint` và `npx tsx assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.ts --help`
- Kỳ vọng: Exit code `0`, `--lint` trả `"valid": true` kèm kiểm tra `only-one/rules/*.md`; `--help` hiển thị cờ `--stack`.

#### Trial 4: [CLI] Chạy bộ test tự động và lint
- Lệnh: `npx vitest run test/core/linter/sync.test.ts test/core/linter/grouped-rules.test.ts test/commands/setup/linter.test.ts` và `npm run lint`
- Kỳ vọng: 100% test pass, `npm run lint` 0 error.

---

## Section 4. File Changes

### Architectural Interaction Diagram

```mermaid
sequenceDiagram
    participant Agent as "Skill /only-one-eslint-setup"
    participant Setup as "src/commands/setup/command.ts"
    participant Core as "src/core/linter/sync.ts"
    participant Assets as "assets/devenv/linter/manifest.json"
    participant Lock as "src/core/assets/lockfile.ts"

    Agent->>Setup: only-one setup --linter --dry-run --json
    Setup->>Core: inspectLinterSync(projectDir, options)
    Core->>Assets: Đọc manifest.json qua resolvePackageRoot
    Core->>Lock: readInstalledLockfile(projectDir)
    Core-->>Setup: LinterSyncProposal (ADD/UPDATE/DELETE + parserWarning)
    Setup-->>Agent: JSON Proposal
    Note over Agent: Chờ User duyệt Proposal
    Agent->>Setup: only-one setup --linter global,nextjs --yes --json
    Setup->>Core: applyLinterSync(projectDir, options)
    Core->>Lock: recordInstalledAssetsBatch / removeInstalledAsset
    Core-->>Setup: LinterSyncResult (files copied + config path)
```

---

### 1. `[NEW]` `test/core/linter/sync.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có bài kiểm thử cho engine phát hiện stack và đồng bộ thư mục ESLint v9.
- **Target Symbols / AST Seams**: `detectProjectStacks`, `inspectLinterSync`, `applyLinterSync`.
- **Invariants**: Kiểm chứng kết quả trên thư mục tạm độc lập và dọn sạch sau mỗi test.

> **Action**: Viết unit test bao phủ detect stack, inspect, copy nhóm thư mục, cảnh báo parser và prune.

**Test checklist**
- [ ] Tái sử dụng `node:fs/promises` + `os.tmpdir()` giống các test trong `test/core/assets/sync.test.ts`.
- [ ] Không lặp lại setup thừa; mỗi case tạo fixture tối thiểu.
- [ ] Kiểm thử hành vi quan sát được (files sinh ra, JSON lockfile, cảnh báo parser), không kiểm thử chi tiết nội bộ.
- [ ] Dùng Vitest hiện hành của dự án.
- **Decision**: Tạo file test riêng dưới `test/core/linter/` để tách biệt với test rule AST.
- **Rejected alternative**: Gộp vào `test/core/assets/sync.test.ts` làm file quá dài và trộn lẫn 2 domain khác nhau.

```diff
+import fs from 'node:fs/promises';
+import os from 'node:os';
+import path from 'node:path';
+
+import { afterEach, describe, expect, it } from 'vitest';
+
+import { readInstalledLockfile } from '@/core/assets/lockfile.js';
+import { applyLinterSync, detectProjectStacks, inspectLinterSync } from '@/core/linter/sync.js';
+
+const tempDirs: string[] = [];
+
+async function createTempProject(pkg: Record<string, unknown>): Promise<string> {
+    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'only-one-linter-'));
+    tempDirs.push(dir);
+    await fs.writeFile(path.join(dir, 'package.json'), JSON.stringify(pkg, null, 2), 'utf-8');
+    return dir;
+}
+
+afterEach(async () => {
+    while (tempDirs.length > 0) {
+        const dir = tempDirs.pop();
+        if (dir) await fs.rm(dir, { recursive: true, force: true });
+    }
+});
+
+describe('Linter Sync Engine', () => {
+    it('detects global + nextjs stacks and TypeScript parser availability', async () => {
+        const dir = await createTempProject({
+            dependencies: { next: '^15.0.0', react: '^19.0.0' },
+            devDependencies: { typescript: '^5.0.0', 'typescript-eslint': '^8.0.0' },
+        });
+
+        const detected = await detectProjectStacks(dir);
+        expect(detected.stacks).toEqual(['global', 'nextjs']);
+        expect(detected.hasTypeScriptParser).toBe(true);
+        expect(detected.parserWarning).toBeUndefined();
+    });
+
+    it('emits eslintWarning and parserWarning when eslint or typescript-eslint is missing', async () => {
+        const dir = await createTempProject({
+            dependencies: { '@nestjs/core': '^11.0.0' },
+            devDependencies: { typescript: '^5.0.0', eslint: '^8.57.0' },
+        });
+
+        const proposal = await inspectLinterSync(dir);
+        expect(proposal.detectedStacks).toEqual(['global', 'nestjs']);
+        expect(proposal.hasEslint).toBe(true);
+        expect(proposal.eslintVersion).toBe('^8.57.0');
+        expect(proposal.eslintWarning).toContain('ESLint v9');
+        expect(proposal.hasTypeScriptParser).toBe(false);
+        expect(proposal.parserWarning).toContain('typescript-eslint');
+    });
+
+    it('copies grouped stack folders, writes standalone config, and records lockfile', async () => {
+        const dir = await createTempProject({
+            dependencies: { '@nestjs/core': '^11.0.0' },
+            devDependencies: { 'typescript-eslint': '^8.0.0' },
+        });
+
+        const result = await applyLinterSync(dir, { stacks: ['global', 'nestjs'], severity: 'warn' });
+        expect(result.copiedFiles.some((f) => f.includes('global/no-direct-return-await.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('nestjs/no-db-in-controller.js'))).toBe(true);
+        expect(result.copiedFiles.some((f) => f.includes('nextjs/'))).toBe(false);
+
+        const configContent = await fs.readFile(path.join(dir, 'eslint-rules', 'only-one.config.mjs'), 'utf-8');
+        expect(configContent).toContain("'only-one/no-db-in-controller': 'warn'");
+
+        const lockfile = await readInstalledLockfile(dir);
+        expect(lockfile.installed.linter?.['nestjs/no-db-in-controller']?.version).toBe('1.0.0');
+    });
+
+    it('prunes orphaned linter rules from disk and lockfile when prune is enabled', async () => {
+        const dir = await createTempProject({ dependencies: { '@nestjs/core': '^11.0.0' } });
+        await applyLinterSync(dir, { stacks: ['global', 'nestjs'], severity: 'warn' });
+
+        // Simulate obsolete rule no longer selected when switching to global-only with prune
+        const res = await applyLinterSync(dir, { stacks: ['global'], prune: true });
+        expect(res.prunedIds).toContain('nestjs/no-db-in-controller');
+
+        const lockfile = await readInstalledLockfile(dir);
+        expect(lockfile.installed.linter?.['nestjs/no-db-in-controller']).toBeUndefined();
+    });
+});
```

---

### 2. `[NEW]` `test/core/linter/grouped-rules.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Cần kiểm chứng 13 ESLint v9 AST rules mới không có false-positive trước khi nén prose.
- **Target Symbols / AST Seams**: `RuleTester` chạy các rule trong `assets/devenv/linter/rules/{global,nextjs,nestjs}/`.
- **Invariants**: Mọi rule phải chạy được với ESLint v9 `RuleTester` và `typescript-eslint` parser có sẵn.

> **Action**: Tạo bộ test `RuleTester` cho toàn bộ 13 custom ESLint rules mới.

**Test checklist**
- [ ] Dùng `RuleTester` từ `eslint` và parser từ `typescript-eslint` đã có trong `devDependencies`.
- [ ] Mỗi rule có ít nhất 1 `valid` case và 1 `invalid` case khớp đúng `messageId`.
- [ ] Không kiểm tra trivial assertion; xác nhận AST match thực tế.
- **Decision**: Tập trung test 13 rule mới trong 1 suite để chạy nhanh và dễ bảo trì.
- **Rejected alternative**: Tạo 13 file test riêng lẻ gây loãng thư mục test.

```diff
+import { RuleTester } from 'eslint';
+import tsParser from '@typescript-eslint/parser';
+import { describe, it } from 'vitest';
+
+import { noDirectReturnAwaitRule } from '../../../assets/devenv/linter/rules/global/no-direct-return-await.js';
+import { noTrivialAssertionsRule } from '../../../assets/devenv/linter/rules/global/no-trivial-assertions.js';
+import { noDbCouplingInDtoRule } from '../../../assets/devenv/linter/rules/nestjs/no-db-coupling-in-dto.js';
+import { noDbInControllerRule } from '../../../assets/devenv/linter/rules/nestjs/no-db-in-controller.js';
+import { noEntityInSharedRule } from '../../../assets/devenv/linter/rules/nestjs/no-entity-in-shared.js';
+import { noHardcodedExceptionStringRule } from '../../../assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js';
+import { noHttpInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-http-in-service.js';
+import { noTypesInServiceRule } from '../../../assets/devenv/linter/rules/nestjs/no-types-in-service.js';
+import { noDomainTypesInTsxRule } from '../../../assets/devenv/linter/rules/nextjs/no-domain-types-in-tsx.js';
+import { noNestedInlineObjectTypeRule } from '../../../assets/devenv/linter/rules/nextjs/no-nested-inline-object-type.js';
+import { noRawFetchInUiRule } from '../../../assets/devenv/linter/rules/nextjs/no-raw-fetch-in-ui.js';
+import { noServerImportInClientRule } from '../../../assets/devenv/linter/rules/nextjs/no-server-import-in-client.js';
+import { propsMustBeTypeAliasRule } from '../../../assets/devenv/linter/rules/nextjs/props-must-be-type-alias.js';
+
+const tsRuleTester = new RuleTester({
+    languageOptions: {
+        ecmaVersion: 2022,
+        sourceType: 'module',
+        parser: tsParser,
+        parserOptions: { ecmaFeatures: { jsx: true } },
+    },
+});
+
+describe('Grouped ESLint v9 Custom Rules', () => {
+    it('validates global/no-trivial-assertions', () => {
+        tsRuleTester.run('no-trivial-assertions', noTrivialAssertionsRule, {
+            valid: [{ code: 'expect(user.id).toBe("u-1");', filename: 'user.test.ts' }],
+            invalid: [
+                { code: 'expect(res).toBeDefined();', filename: 'user.test.ts', errors: [{ messageId: 'trivialAssertion' }] },
+                { code: 'expect(ok).toBe(true);', filename: 'user.spec.ts', errors: [{ messageId: 'trivialAssertion' }] },
+            ],
+        });
+    });
+
+    it('validates global/no-direct-return-await', () => {
+        tsRuleTester.run('no-direct-return-await', noDirectReturnAwaitRule, {
+            valid: [{ code: 'async function f() { const res = await load(); return res; }' }],
+            invalid: [{ code: 'async function f() { return await load(); }', errors: [{ messageId: 'directReturnAwait' }] }],
+        });
+    });
+
+    it('validates nestjs rules', () => {
+        tsRuleTester.run('no-db-in-controller', noDbInControllerRule, {
+            valid: [{ code: 'import { UserService } from "./user.service";', filename: 'user.controller.ts' }],
+            invalid: [
+                {
+                    code: 'import { EntityManager } from "@mikro-orm/core";',
+                    filename: 'user.controller.ts',
+                    errors: [{ messageId: 'noDbInController' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('no-http-in-service', noHttpInServiceRule, {
+            valid: [{ code: 'import { Injectable } from "@nestjs/common";', filename: 'user.service.ts' }],
+            invalid: [
+                {
+                    code: 'import { Body } from "@nestjs/common";',
+                    filename: 'user.service.ts',
+                    errors: [{ messageId: 'noHttpInService' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('no-types-in-service', noTypesInServiceRule, {
+            valid: [{ code: 'export class UserService {}', filename: 'user.service.ts' }],
+            invalid: [
+                {
+                    code: 'export interface LocalDto { id: string; }',
+                    filename: 'user.service.ts',
+                    errors: [{ messageId: 'noTypesInService' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('no-db-coupling-in-dto', noDbCouplingInDtoRule, {
+            valid: [{ code: 'import { IsString } from "class-validator";', filename: 'dtos/create-user.dto.ts' }],
+            invalid: [
+                {
+                    code: 'import { User } from "../entities/user.entity";',
+                    filename: 'dtos/create-user.dto.ts',
+                    errors: [{ messageId: 'noDbCouplingInDto' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('no-hardcoded-exception-string', noHardcodedExceptionStringRule, {
+            valid: [{ code: 'throw new NotFoundException(AppError.USER_NOT_FOUND);', filename: 'user.service.ts' }],
+            invalid: [
+                {
+                    code: 'throw new NotFoundException("User not found");',
+                    filename: 'user.service.ts',
+                    errors: [{ messageId: 'hardcodedException' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('no-entity-in-shared', noEntityInSharedRule, {
+            valid: [{ code: 'export const formatDate = (d: Date) => d.toISOString();', filename: 'src/shared/date.ts' }],
+            invalid: [
+                {
+                    code: 'import { UserService } from "../modules/user/user.service";',
+                    filename: 'src/shared/helper.ts',
+                    errors: [{ messageId: 'noEntityInShared' }],
+                },
+            ],
+        });
+    });
+
+    it('validates nextjs rules', () => {
+        tsRuleTester.run('props-must-be-type-alias', propsMustBeTypeAliasRule, {
+            valid: [{ code: 'type CardProps = { title: string };', filename: 'Card.tsx' }],
+            invalid: [
+                {
+                    code: 'interface CardProps { title: string; }',
+                    filename: 'Card.tsx',
+                    errors: [{ messageId: 'useTypeAlias' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('no-raw-fetch-in-ui', noRawFetchInUiRule, {
+            valid: [{ code: 'const { data } = useUsers();', filename: 'components/UserList.tsx' }],
+            invalid: [
+                {
+                    code: 'async function load() { return fetch("/api/users"); }',
+                    filename: 'components/UserList.tsx',
+                    errors: [{ messageId: 'noRawFetchInUi' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('no-nested-inline-object-type', noNestedInlineObjectTypeRule, {
+            valid: [{ code: 'export type User = { profile: UserProfile };', filename: 'src/types/user.ts' }],
+            invalid: [
+                {
+                    code: 'export interface User { profile: { name: string }; }',
+                    filename: 'src/types/user.ts',
+                    errors: [{ messageId: 'noNestedInlineObject' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('no-domain-types-in-tsx', noDomainTypesInTsxRule, {
+            valid: [{ code: 'type ButtonProps = { label: string };', filename: 'Button.tsx' }],
+            invalid: [
+                {
+                    code: 'interface OrderRecord { id: string; }',
+                    filename: 'OrderCard.tsx',
+                    errors: [{ messageId: 'noDomainTypesInTsx' }],
+                },
+            ],
+        });
+
+        tsRuleTester.run('no-server-import-in-client', noServerImportInClientRule, {
+            valid: [{ code: '"use client";\nimport { useState } from "react";', filename: 'Widget.tsx' }],
+            invalid: [
+                {
+                    code: '"use client";\nimport fs from "node:fs";',
+                    filename: 'Widget.tsx',
+                    errors: [{ messageId: 'noServerImportInClient' }],
+                },
+            ],
+        });
+    });
+});
```

---

### 3. `[NEW]` `test/commands/setup/linter.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có bài kiểm thử CLI cho nhánh `only-one setup --linter`.
- **Target Symbols / AST Seams**: `createSetupCommand`.
- **Invariants**: Chế độ `--dry-run --json` không sửa file; chế độ `--yes --json` ghi file và trả JSON thành công.

> **Action**: Tạo integration test CLI cho `only-one setup --linter --dry-run --json` và `--yes --json`.

**Test checklist**
- [ ] Tái sử dụng `createSetupCommand` với `ProgramDeps` mock `stdout`/`stderr`.
- [ ] Xác nhận `--dry-run` không tạo thư mục `eslint-rules/`.
- [ ] Xác nhận `--yes --json` tạo đúng file và in `{ ok: true }`.
- **Decision**: Đặt tại `test/commands/setup/linter.test.ts` theo cấu trúc lệnh hiện có.
- **Rejected alternative**: Chạy child process `tsx` cho unit test sẽ chậm và dễ flaky trên Windows.

```diff
+import fs from 'node:fs/promises';
+import os from 'node:os';
+import path from 'node:path';
+
+import { afterEach, describe, expect, it } from 'vitest';
+
+import type { ProgramDeps } from '@/cli/deps.js';
+import { createSetupCommand } from '@/commands/setup/command.js';
+
+const tempDirs: string[] = [];
+
+afterEach(async () => {
+    while (tempDirs.length > 0) {
+        const dir = tempDirs.pop();
+        if (dir) await fs.rm(dir, { recursive: true, force: true });
+    }
+});
+
+describe('only-one setup --linter', () => {
+    it('outputs JSON proposal in --dry-run mode without writing files', async () => {
+        const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'only-one-setup-linter-'));
+        tempDirs.push(dir);
+        await fs.writeFile(path.join(dir, 'package.json'), JSON.stringify({ dependencies: { next: '15.0.0' } }), 'utf-8');
+
+        const outputs: string[] = [];
+        const deps: ProgramDeps = {
+            cwd: dir,
+            stdout: (msg) => outputs.push(msg),
+            stderr: () => {},
+        };
+
+        await createSetupCommand(deps).parseAsync(['node', 'setup', dir, '--linter', '--dry-run', '--json']);
+
+        const parsed = JSON.parse(outputs[0] ?? '{}');
+        expect(parsed.mode).toBe('linter');
+        expect(parsed.dryRun).toBe(true);
+        expect(parsed.detectedStacks).toEqual(['global', 'nextjs']);
+        await expect(fs.access(path.join(dir, 'eslint-rules'))).rejects.toThrow();
+    });
+
+    it('applies selected stacks in --yes --json mode', async () => {
+        const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'only-one-setup-linter-'));
+        tempDirs.push(dir);
+        await fs.writeFile(path.join(dir, 'package.json'), JSON.stringify({ dependencies: { '@nestjs/core': '11.0.0' } }), 'utf-8');
+
+        const outputs: string[] = [];
+        const deps: ProgramDeps = {
+            cwd: dir,
+            stdout: (msg) => outputs.push(msg),
+            stderr: () => {},
+        };
+
+        await createSetupCommand(deps).parseAsync(['node', 'setup', dir, '--linter', 'global,nestjs', '--severity', 'warn', '--yes', '--json']);
+
+        const parsed = JSON.parse(outputs[outputs.length - 1] ?? '{}');
+        expect(parsed.ok).toBe(true);
+        await expect(fs.access(path.join(dir, 'eslint-rules', 'only-one.config.mjs'))).resolves.toBeUndefined();
+    });
+});
```

---

### 4. `[MODIFY]` `src/core/assets/types.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: Task 1.
- **Context**: `AssetType` chưa có khóa `'linter'` để ghi nhận version rule ESLint vào `installed.json`.
- **Target Symbols / AST Seams**: `AssetType`.
- **Invariants**: Giữ nguyên toàn bộ khóa cũ trong `AssetType` để tương thích ngược lockfile v1.

> **Action**: Thêm `'linter'` vào union type `AssetType`.

**Ponytail checklist**
- [ ] Bắt buộc theo tiêu chí nghiệm thu SSOT lockfile (`CORE-003`).
- [ ] Tái sử dụng trực tiếp schema `OnlyOneInstalledState` hiện có.
- [ ] Không tạo lockfile mới.
- [ ] Diff 1 dòng tối thiểu.
- **Decision**: Mở rộng `AssetType` thay vì tạo cơ chế lưu trạng thái riêng.
- **Rejected alternative**: Tạo `.only-one/linter.json` sẽ vi phạm luật `CORE-003`.

```diff
@@ line 1 @@
-export type AssetType = 'skills' | 'rules' | 'mcps' | 'packages' | 'configs' | 'combos' | 'git' | 'vs' | 'subagents';
+export type AssetType = 'skills' | 'rules' | 'mcps' | 'packages' | 'configs' | 'combos' | 'git' | 'vs' | 'subagents' | 'linter';
```

---

### 5. `[NEW]` `assets/devenv/linter/rules/global/` & Di dời 7 Rule Hiện Có + Thêm 13 Rule Mới

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: Task 2.
- **Context**: 7 rule hiện có đang nằm phẳng trong `rules/`, thiếu phân nhóm stack và thiếu 13 rule mới từ audit.
- **Target Symbols / AST Seams**: `assets/devenv/linter/rules/{global,nextjs,nestjs,design-system,i18n}/*.js`.
- **Invariants**: Mọi rule là pure ESM, zero external imports, export cả named rule và default export.

> **Action**: Di dời 7 rule cũ vào đúng thư mục nhóm và tạo mới 13 rule AST cho `global`, `nextjs`, `nestjs`.

**Ponytail checklist**
- [ ] Di dời nguyên vẹn logic 7 rule cũ sang `global/`, `nextjs/`, `design-system/`, `i18n/` và xóa bản cũ ở `rules/*.js`.
- [ ] Mỗi rule mới nhắm đúng 1 AST invariant có độ chính xác cao, không có external dependency.
- [ ] Khớp hoàn toàn `messageId` với `test/core/linter/grouped-rules.test.ts`.
- **Decision**: Nhóm thư mục trực tiếp theo stack để copy độc lập và dễ đọc.
- **Rejected alternative**: Giữ phẳng toàn bộ 20 file trong `rules/` gây khó nhận diện rule nào thuộc stack nào.

```diff
--- a/assets/devenv/linter/rules/global/no-trivial-assertions.js
+++ b/assets/devenv/linter/rules/global/no-trivial-assertions.js
+const TRIVIAL_MATCHERS = new Set(['toBeDefined', 'toBeTruthy', 'toBeFalsy']);
+
+export const noTrivialAssertionsRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow vacuous assertions like toBeDefined, toBeTruthy, or toBe(true)' },
+        schema: [],
+        messages: {
+            trivialAssertion: 'Avoid trivial assertion "{{matcher}}". Assert a specific concrete value instead.',
+        },
+    },
+    create(context) {
+        return {
+            CallExpression(node) {
+                if (node.callee.type !== 'MemberExpression' || node.callee.property.type !== 'Identifier') return;
+                const name = node.callee.property.name;
+                if (TRIVIAL_MATCHERS.has(name)) {
+                    context.report({ node, messageId: 'trivialAssertion', data: { matcher: name } });
+                    return;
+                }
+                if (name === 'toBe' && node.arguments.length === 1 && node.arguments[0].type === 'Literal' && node.arguments[0].value === true) {
+                    context.report({ node, messageId: 'trivialAssertion', data: { matcher: 'toBe(true)' } });
+                    return;
+                }
+                if (
+                    name === 'toBeNull' &&
+                    node.callee.object.type === 'MemberExpression' &&
+                    node.callee.object.property.type === 'Identifier' &&
+                    node.callee.object.property.name === 'not'
+                ) {
+                    context.report({ node, messageId: 'trivialAssertion', data: { matcher: 'not.toBeNull()' } });
+                }
+            },
+        };
+    },
+};
+export default noTrivialAssertionsRule;

--- a/assets/devenv/linter/rules/global/no-direct-return-await.js
+++ b/assets/devenv/linter/rules/global/no-direct-return-await.js
+export const noDirectReturnAwaitRule = {
+    meta: {
+        type: 'suggestion',
+        docs: { description: 'Assign awaited value to a variable before returning for cleaner stack traces' },
+        schema: [],
+        messages: {
+            directReturnAwait: 'Assign awaited result to a const variable before returning instead of direct "return await".',
+        },
+    },
+    create(context) {
+        return {
+            ReturnStatement(node) {
+                if (node.argument && node.argument.type === 'AwaitExpression') {
+                    context.report({ node, messageId: 'directReturnAwait' });
+                }
+            },
+        };
+    },
+};
+export default noDirectReturnAwaitRule;

--- a/assets/devenv/linter/rules/nestjs/no-db-in-controller.js
+++ b/assets/devenv/linter/rules/nestjs/no-db-in-controller.js
+const FORBIDDEN_DB_SPECIFIERS = new Set(['EntityManager', 'EntityRepository', 'InjectRepository', 'Repository']);
+const FORBIDDEN_DB_SOURCES = /(@mikro-orm\/|typeorm|[/\\]entities(?:[/\\]|$))/;
+
+export const noDbInControllerRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow direct ORM or database imports in NestJS controllers' },
+        schema: [],
+        messages: {
+            noDbInController: 'Controllers must not import ORM/database modules directly. Delegate to a Service.',
+        },
+    },
+    create(context) {
+        const filename = context.filename.replace(/\\/g, '/');
+        if (!filename.endsWith('.controller.ts')) return {};
+        return {
+            ImportDeclaration(node) {
+                if (FORBIDDEN_DB_SOURCES.test(node.source.value)) {
+                    context.report({ node, messageId: 'noDbInController' });
+                    return;
+                }
+                for (const spec of node.specifiers) {
+                    if (spec.type === 'ImportSpecifier' && FORBIDDEN_DB_SPECIFIERS.has(spec.imported.name)) {
+                        context.report({ node: spec, messageId: 'noDbInController' });
+                    }
+                }
+            },
+        };
+    },
+};
+export default noDbInControllerRule;

--- a/assets/devenv/linter/rules/nestjs/no-http-in-service.js
+++ b/assets/devenv/linter/rules/nestjs/no-http-in-service.js
+const FORBIDDEN_HTTP_IMPORTS = new Set([
+    'Body', 'Query', 'Param', 'Headers', 'Req', 'Res',
+    'ApiTags', 'ApiOperation', 'ApiResponse', 'ApiResponseDto', 'ResponseDto',
+]);
+
+export const noHttpInServiceRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow HTTP transport and Swagger decorators inside NestJS services' },
+        schema: [],
+        messages: {
+            noHttpInService: 'Services must remain transport-agnostic. Remove HTTP/Swagger import "{{name}}".',
+        },
+    },
+    create(context) {
+        const filename = context.filename.replace(/\\/g, '/');
+        if (!filename.endsWith('.service.ts')) return {};
+        return {
+            ImportDeclaration(node) {
+                for (const spec of node.specifiers) {
+                    if (spec.type === 'ImportSpecifier' && FORBIDDEN_HTTP_IMPORTS.has(spec.imported.name)) {
+                        context.report({ node: spec, messageId: 'noHttpInService', data: { name: spec.imported.name } });
+                    }
+                }
+            },
+        };
+    },
+};
+export default noHttpInServiceRule;

--- a/assets/devenv/linter/rules/nestjs/no-types-in-service.js
+++ b/assets/devenv/linter/rules/nestjs/no-types-in-service.js
+export const noTypesInServiceRule = {
+    meta: {
+        type: 'suggestion',
+        docs: { description: 'Disallow top-level interface/type declarations inside NestJS service files' },
+        schema: [],
+        messages: {
+            noTypesInService: 'Move domain interface/type declarations out of *.service.ts into dedicated types/ or dtos/ files.',
+        },
+    },
+    create(context) {
+        const filename = context.filename.replace(/\\/g, '/');
+        if (!filename.endsWith('.service.ts')) return {};
+        return {
+            'Program > TSInterfaceDeclaration, Program > ExportNamedDeclaration > TSInterfaceDeclaration'(node) {
+                context.report({ node, messageId: 'noTypesInService' });
+            },
+            'Program > TSTypeAliasDeclaration, Program > ExportNamedDeclaration > TSTypeAliasDeclaration'(node) {
+                context.report({ node, messageId: 'noTypesInService' });
+            },
+        };
+    },
+};
+export default noTypesInServiceRule;

--- a/assets/devenv/linter/rules/nestjs/no-db-coupling-in-dto.js
+++ b/assets/devenv/linter/rules/nestjs/no-db-coupling-in-dto.js
+const FORBIDDEN_DTO_IMPORTS = /(@mikro-orm\/|typeorm|[/\\](?:entities|repositories|services)(?:[/\\]|$))/;
+
+export const noDbCouplingInDtoRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow importing ORM, entities, repositories, or services inside DTOs' },
+        schema: [],
+        messages: {
+            noDbCouplingInDto: 'DTOs must stay decoupled from entities, repositories, services, and ORM packages.',
+        },
+    },
+    create(context) {
+        const filename = context.filename.replace(/\\/g, '/');
+        if (!filename.endsWith('.dto.ts') && !filename.includes('/dtos/')) return {};
+        return {
+            ImportDeclaration(node) {
+                if (FORBIDDEN_DTO_IMPORTS.test(node.source.value)) {
+                    context.report({ node, messageId: 'noDbCouplingInDto' });
+                }
+            },
+        };
+    },
+};
+export default noDbCouplingInDtoRule;

--- a/assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js
+++ b/assets/devenv/linter/rules/nestjs/no-hardcoded-exception-string.js
+export const noHardcodedExceptionStringRule = {
+    meta: {
+        type: 'suggestion',
+        docs: { description: 'Disallow raw hardcoded strings inside NestJS *Exception constructors' },
+        schema: [],
+        messages: {
+            hardcodedException: 'Use a centralized error code constant instead of a hardcoded exception string.',
+        },
+    },
+    create(context) {
+        return {
+            ThrowStatement(node) {
+                const arg = node.argument;
+                if (!arg || arg.type !== 'NewExpression' || arg.callee.type !== 'Identifier') return;
+                if (!arg.callee.name.endsWith('Exception')) return;
+                const firstArg = arg.arguments[0];
+                if (!firstArg) return;
+                if ((firstArg.type === 'Literal' && typeof firstArg.value === 'string') || firstArg.type === 'TemplateLiteral') {
+                    context.report({ node: firstArg, messageId: 'hardcodedException' });
+                }
+            },
+        };
+    },
+};
+export default noHardcodedExceptionStringRule;

--- a/assets/devenv/linter/rules/nestjs/no-entity-in-shared.js
+++ b/assets/devenv/linter/rules/nestjs/no-entity-in-shared.js
+const FORBIDDEN_SHARED_IMPORTS = /([/\\]modules[/\\]|app\.module)/;
+
+export const noEntityInSharedRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow importing feature modules or InjectRepository inside shared/' },
+        schema: [],
+        messages: {
+            noEntityInShared: 'Shared modules must not depend on feature modules, app.module, or InjectRepository.',
+        },
+    },
+    create(context) {
+        const filename = context.filename.replace(/\\/g, '/');
+        if (!filename.includes('/shared/')) return {};
+        return {
+            ImportDeclaration(node) {
+                if (FORBIDDEN_SHARED_IMPORTS.test(node.source.value)) {
+                    context.report({ node, messageId: 'noEntityInShared' });
+                }
+            },
+            Decorator(node) {
+                if (node.expression.type === 'CallExpression' && node.expression.callee.name === 'InjectRepository') {
+                    context.report({ node, messageId: 'noEntityInShared' });
+                }
+            },
+        };
+    },
+};
+export default noEntityInSharedRule;

--- a/assets/devenv/linter/rules/nextjs/props-must-be-type-alias.js
+++ b/assets/devenv/linter/rules/nextjs/props-must-be-type-alias.js
+export const propsMustBeTypeAliasRule = {
+    meta: {
+        type: 'suggestion',
+        docs: { description: 'Require React component *Props to use type aliases instead of interfaces' },
+        schema: [],
+        messages: {
+            useTypeAlias: 'Declare "{{name}}" as a type alias (type {{name}} = ...) instead of an interface.',
+        },
+    },
+    create(context) {
+        return {
+            TSInterfaceDeclaration(node) {
+                if (node.id && node.id.name.endsWith('Props')) {
+                    context.report({ node, messageId: 'useTypeAlias', data: { name: node.id.name } });
+                }
+            },
+        };
+    },
+};
+export default propsMustBeTypeAliasRule;

--- a/assets/devenv/linter/rules/nextjs/no-raw-fetch-in-ui.js
+++ b/assets/devenv/linter/rules/nextjs/no-raw-fetch-in-ui.js
+export const noRawFetchInUiRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow raw fetch() or axios calls directly inside UI .tsx components' },
+        schema: [],
+        messages: {
+            noRawFetchInUi: 'Do not call raw fetch/axios inside UI components. Use a dedicated data hook or service.',
+        },
+    },
+    create(context) {
+        const filename = context.filename.replace(/\\/g, '/');
+        if (!filename.endsWith('.tsx') || /[/\\](hooks|services)[/\\]/.test(filename)) return {};
+        return {
+            ImportDeclaration(node) {
+                if (node.source.value === 'axios') {
+                    context.report({ node, messageId: 'noRawFetchInUi' });
+                }
+            },
+            CallExpression(node) {
+                if (node.callee.type === 'Identifier' && node.callee.name === 'fetch') {
+                    context.report({ node, messageId: 'noRawFetchInUi' });
+                } else if (
+                    node.callee.type === 'MemberExpression' &&
+                    node.callee.object.type === 'Identifier' &&
+                    node.callee.object.name === 'axios'
+                ) {
+                    context.report({ node, messageId: 'noRawFetchInUi' });
+                }
+            },
+        };
+    },
+};
+export default noRawFetchInUiRule;

--- a/assets/devenv/linter/rules/nextjs/no-nested-inline-object-type.js
+++ b/assets/devenv/linter/rules/nextjs/no-nested-inline-object-type.js
+function hasTypeLiteral(node) {
+    if (!node) return false;
+    if (node.type === 'TSTypeLiteral') return true;
+    if (node.type === 'TSArrayType') return hasTypeLiteral(node.elementType);
+    if (node.type === 'TSUnionType' || node.type === 'TSIntersectionType') {
+        return node.types.some((t) => hasTypeLiteral(t));
+    }
+    return false;
+}
+
+export const noNestedInlineObjectTypeRule = {
+    meta: {
+        type: 'suggestion',
+        docs: { description: 'Disallow anonymous inline object types nested inside domain type properties' },
+        schema: [],
+        messages: {
+            noNestedInlineObject: 'Extract nested inline object type into a named type or interface.',
+        },
+    },
+    create(context) {
+        const filename = context.filename.replace(/\\/g, '/');
+        if (!filename.includes('/types/')) return {};
+        return {
+            TSPropertySignature(node) {
+                if (node.typeAnnotation && hasTypeLiteral(node.typeAnnotation.typeAnnotation)) {
+                    context.report({ node, messageId: 'noNestedInlineObject' });
+                }
+            },
+        };
+    },
+};
+export default noNestedInlineObjectTypeRule;

--- a/assets/devenv/linter/rules/nextjs/no-domain-types-in-tsx.js
+++ b/assets/devenv/linter/rules/nextjs/no-domain-types-in-tsx.js
+export const noDomainTypesInTsxRule = {
+    meta: {
+        type: 'suggestion',
+        docs: { description: 'Disallow declaring non-Props domain interfaces or types inside .tsx component files' },
+        schema: [],
+        messages: {
+            noDomainTypesInTsx: 'Move domain type "{{name}}" out of .tsx file into a dedicated types/ module.',
+        },
+    },
+    create(context) {
+        const filename = context.filename.replace(/\\/g, '/');
+        if (!filename.endsWith('.tsx')) return {};
+        const check = (node) => {
+            if (node.id && !node.id.name.endsWith('Props')) {
+                context.report({ node, messageId: 'noDomainTypesInTsx', data: { name: node.id.name } });
+            }
+        };
+        return {
+            'Program > TSInterfaceDeclaration, Program > ExportNamedDeclaration > TSInterfaceDeclaration': check,
+            'Program > TSTypeAliasDeclaration, Program > ExportNamedDeclaration > TSTypeAliasDeclaration': check,
+        };
+    },
+};
+export default noDomainTypesInTsxRule;

--- a/assets/devenv/linter/rules/nextjs/no-server-import-in-client.js
+++ b/assets/devenv/linter/rules/nextjs/no-server-import-in-client.js
+const SERVER_ONLY_PATTERN = /^(?:node:)?(?:fs|path|child_process|crypto|net|tls)(?:\/|$)|^(?:server-only|prisma|@mikro-orm|typeorm|pg|mysql2|ioredis)(?:\/|$)|[/\\]server[/\\]/;
+
+export const noServerImportInClientRule = {
+    meta: {
+        type: 'problem',
+        docs: { description: 'Disallow importing Node/server-only modules inside "use client" files' },
+        schema: [],
+        messages: {
+            noServerImportInClient: 'Cannot import server-only module "{{source}}" inside a "use client" file.',
+        },
+    },
+    create(context) {
+        let isClientFile = false;
+        return {
+            Program(node) {
+                const first = node.body[0];
+                if (
+                    first &&
+                    first.type === 'ExpressionStatement' &&
+                    first.expression.type === 'Literal' &&
+                    first.expression.value === 'use client'
+                ) {
+                    isClientFile = true;
+                }
+            },
+            ImportDeclaration(node) {
+                if (isClientFile && SERVER_ONLY_PATTERN.test(node.source.value)) {
+                    context.report({ node, messageId: 'noServerImportInClient', data: { source: node.source.value } });
+                }
+            },
+        };
+    },
+};
+export default noServerImportInClientRule;
```

---

### 6. `[NEW]` `assets/devenv/linter/manifest.json` & `[MODIFY]` `assets/devenv/linter/index.js` + `presets/index.js`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `3 (Track Dev)`
- **Depends On**: Task 5.
- **Context**: Chưa có manifest khai báo nhóm thư mục, stack, glob, parser và version cho từng rule ESLint.
- **Target Symbols / AST Seams**: `manifest.json`, `customRulesPlugin`, `presets`.
- **Invariants**: Mọi file trong `manifest.json` phải tồn tại tương ứng trong `assets/devenv/linter/rules/<group>/<rule>.js`.

> **Action**: Tạo `manifest.json` SSOT và cập nhật `index.js`, `presets/index.js` trỏ tới các thư mục nhóm mới.

**Ponytail checklist**
- [ ] Bắt buộc để `src/core/linter/sync.ts` đọc metadata không cần import động JS.
- [ ] Gồm đủ 20 rules chia thành 5 nhóm (`global`, `nextjs`, `nestjs`, `design-system`, `i18n`).
- [ ] Đánh dấu chính xác `needsTypeScriptParser` cho các rule đọc `TS*` AST nodes.
- **Decision**: Dùng JSON thuần cho `manifest.json` để cả Node runtime và script đều đọc tức thì.
- **Rejected alternative**: Export TypeScript object sẽ phát sinh vấn đề biên dịch ESM/postbuild.

```diff
--- a/assets/devenv/linter/manifest.json
+++ b/assets/devenv/linter/manifest.json
+{
+  "schemaVersion": 1,
+  "pluginName": "only-one",
+  "groups": ["global", "nextjs", "nestjs", "design-system", "i18n"],
+  "rules": [
+    { "id": "global/architectural-boundaries", "ruleName": "architectural-boundaries", "group": "global", "file": "global/architectural-boundaries.js", "exportName": "architecturalBoundariesRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Enforce inward architectural layer boundaries" },
+    { "id": "global/async-safety", "ruleName": "async-safety", "group": "global", "file": "global/async-safety.js", "exportName": "asyncSafetyRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Require awaiting or returning *Async calls" },
+    { "id": "global/interface-member-ordering", "ruleName": "interface-member-ordering", "group": "global", "file": "global/interface-member-ordering.js", "exportName": "interfaceMemberOrderingRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": true, "defaultSeverity": "warn", "description": "Enforce alphabetical interface member ordering" },
+    { "id": "global/no-trivial-assertions", "ruleName": "no-trivial-assertions", "group": "global", "file": "global/no-trivial-assertions.js", "exportName": "noTrivialAssertionsRule", "version": "1.0.0", "files": ["**/*.{test,spec}.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "warn", "description": "Disallow trivial test assertions like toBeDefined/toBeTruthy" },
+    { "id": "global/no-direct-return-await", "ruleName": "no-direct-return-await", "group": "global", "file": "global/no-direct-return-await.js", "exportName": "noDirectReturnAwaitRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "warn", "description": "Assign awaited result before returning" },
+    { "id": "nextjs/page-file-isolation", "ruleName": "page-file-isolation", "group": "nextjs", "file": "nextjs/page-file-isolation.js", "exportName": "pageFileIsolationRule", "version": "1.0.0", "files": ["**/page.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Restrict extra named exports in Next.js page files" },
+    { "id": "nextjs/react-hooks-order", "ruleName": "react-hooks-order", "group": "nextjs", "file": "nextjs/react-hooks-order.js", "exportName": "reactHooksOrderRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "warn", "description": "Enforce React hook ordering (state -> ref -> memo -> effect)" },
+    { "id": "nextjs/props-must-be-type-alias", "ruleName": "props-must-be-type-alias", "group": "nextjs", "file": "nextjs/props-must-be-type-alias.js", "exportName": "propsMustBeTypeAliasRule", "version": "1.0.0", "files": ["**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "warn", "description": "Require *Props declarations to use type aliases" },
+    { "id": "nextjs/no-raw-fetch-in-ui", "ruleName": "no-raw-fetch-in-ui", "group": "nextjs", "file": "nextjs/no-raw-fetch-in-ui.js", "exportName": "noRawFetchInUiRule", "version": "1.0.0", "files": ["**/*.tsx"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow raw fetch/axios inside UI .tsx components" },
+    { "id": "nextjs/no-nested-inline-object-type", "ruleName": "no-nested-inline-object-type", "group": "nextjs", "file": "nextjs/no-nested-inline-object-type.js", "exportName": "noNestedInlineObjectTypeRule", "version": "1.0.0", "files": ["**/types/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "warn", "description": "Disallow anonymous inline object types in types/" },
+    { "id": "nextjs/no-domain-types-in-tsx", "ruleName": "no-domain-types-in-tsx", "group": "nextjs", "file": "nextjs/no-domain-types-in-tsx.js", "exportName": "noDomainTypesInTsxRule", "version": "1.0.0", "files": ["**/*.tsx"], "needsTypeScriptParser": true, "defaultSeverity": "warn", "description": "Disallow non-Props domain types inside .tsx files" },
+    { "id": "nextjs/no-server-import-in-client", "ruleName": "no-server-import-in-client", "group": "nextjs", "file": "nextjs/no-server-import-in-client.js", "exportName": "noServerImportInClientRule", "version": "1.0.0", "files": ["**/*.{ts,tsx}"], "needsTypeScriptParser": false, "defaultSeverity": "error", "description": "Disallow server-only imports in use client files" },
+    { "id": "nestjs/no-db-in-controller", "ruleName": "no-db-in-controller", "group": "nestjs", "file": "nestjs/no-db-in-controller.js", "exportName": "noDbInControllerRule", "version": "1.0.0", "files": ["**/*.controller.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow ORM/database imports in NestJS controllers" },
+    { "id": "nestjs/no-http-in-service", "ruleName": "no-http-in-service", "group": "nestjs", "file": "nestjs/no-http-in-service.js", "exportName": "noHttpInServiceRule", "version": "1.0.0", "files": ["**/*.service.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow HTTP/Swagger decorators in NestJS services" },
+    { "id": "nestjs/no-types-in-service", "ruleName": "no-types-in-service", "group": "nestjs", "file": "nestjs/no-types-in-service.js", "exportName": "noTypesInServiceRule", "version": "1.0.0", "files": ["**/*.service.ts"], "needsTypeScriptParser": true, "defaultSeverity": "warn", "description": "Disallow top-level types/interfaces in NestJS services" },
+    { "id": "nestjs/no-db-coupling-in-dto", "ruleName": "no-db-coupling-in-dto", "group": "nestjs", "file": "nestjs/no-db-coupling-in-dto.js", "exportName": "noDbCouplingInDtoRule", "version": "1.0.0", "files": ["**/*.dto.ts", "**/dtos/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow entity/ORM imports in NestJS DTOs" },
+    { "id": "nestjs/no-hardcoded-exception-string", "ruleName": "no-hardcoded-exception-string", "group": "nestjs", "file": "nestjs/no-hardcoded-exception-string.js", "exportName": "noHardcodedExceptionStringRule", "version": "1.0.0", "files": ["**/*.{service,controller}.ts"], "needsTypeScriptParser": true, "defaultSeverity": "warn", "description": "Disallow hardcoded strings in *Exception constructors" },
+    { "id": "nestjs/no-entity-in-shared", "ruleName": "no-entity-in-shared", "group": "nestjs", "file": "nestjs/no-entity-in-shared.js", "exportName": "noEntityInSharedRule", "version": "1.0.0", "files": ["**/shared/**/*.ts"], "needsTypeScriptParser": true, "defaultSeverity": "error", "description": "Disallow feature module or repository imports in shared/" },
+    { "id": "design-system/strict-design-tokens", "ruleName": "strict-design-tokens", "group": "design-system", "file": "design-system/strict-design-tokens.js", "exportName": "strictDesignTokensRule", "version": "1.0.0", "files": ["**/*.{ts,tsx,js,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "warn", "description": "Disallow raw hex color literals" },
+    { "id": "i18n/strict-i18n", "ruleName": "strict-i18n", "group": "i18n", "file": "i18n/strict-i18n.js", "exportName": "strictI18nRule", "version": "1.0.0", "files": ["**/*.{tsx,jsx}"], "needsTypeScriptParser": false, "defaultSeverity": "warn", "description": "Disallow hardcoded user-facing JSX text" }
+  ]
+}
```

---

### 7. `[NEW]` `src/core/linter/sync.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `4 (Track Dev)`
- **Depends On**: Task 1, Task 4, Task 6.
- **Context**: Chưa có headless engine phát hiện stack, lập proposal và copy nhóm ESLint v9 độc lập.
- **Target Symbols / AST Seams**: `detectProjectStacks`, `inspectLinterSync`, `applyLinterSync`.
- **Invariants**: Tuân thủ `CORE-008` (không import `src/commands/` hoặc `src/cli/`) và `CORE-003` (dùng `only-one/installed.json`).

> **Action**: Xây dựng engine detect stack, inspect `[ADD]`/`[UPDATE]`/`[DELETE]`, copy thư mục nhóm và sinh `only-one.config.mjs`.

**Ponytail checklist**
- [ ] Tái sử dụng `resolvePackageRoot`, `readInstalledLockfile`, `recordInstalledAssetsBatch`, `removeInstalledAsset`.
- [ ] Sinh `only-one.config.mjs` pure ESM tự nạp đúng nhóm đã copy, không cần sửa đè `eslint.config.*` gốc.
- [ ] Phát hiện thiếu TypeScript parser và trả về `parserWarning` rõ ràng.
- **Decision**: Đặt logic tại `src/core/linter/sync.ts` để tách rời CLI và dễ unit test.
- **Rejected alternative**: Viết trực tiếp trong `src/commands/setup/command.ts` sẽ vi phạm `CORE-008`.

```diff
+import fs from 'node:fs/promises';
+import path from 'node:path';
+
+import { readInstalledLockfile, recordInstalledAssetsBatch, removeInstalledAsset } from '@/core/assets/lockfile.js';
+import { resolvePackageRoot } from '@/core/runtime/package-root.js';
+
+export type LinterGroup = 'global' | 'nextjs' | 'nestjs' | 'design-system' | 'i18n';
+export type LinterSeverity = 'warn' | 'error';
+
+export interface LinterRuleManifest {
+    id: string;
+    ruleName: string;
+    group: LinterGroup;
+    file: string;
+    exportName: string;
+    version: string;
+    files: string[];
+    needsTypeScriptParser: boolean;
+    defaultSeverity: LinterSeverity;
+    description: string;
+}
+
+export interface LinterManifest {
+    schemaVersion: number;
+    pluginName: string;
+    groups: LinterGroup[];
+    rules: LinterRuleManifest[];
+}
+
+export interface DetectedStackInfo {
+    stacks: LinterGroup[];
+    hasEslint: boolean;
+    eslintVersion?: string;
+    eslintWarning?: string;
+    hasTypeScript: boolean;
+    hasTypeScriptParser: boolean;
+    eslintConfigFile?: string;
+    parserWarning?: string;
+}
+
+export interface LinterSyncItem {
+    id: string;
+    group: LinterGroup;
+    action: 'ADD' | 'UPDATE' | 'DELETE' | 'KEEP';
+    installedVersion?: string;
+    latestVersion?: string;
+    severity: LinterSeverity;
+    description: string;
+}
+
+export interface LinterSyncOptions {
+    stacks?: LinterGroup[];
+    severity?: LinterSeverity;
+    targetDir?: string;
+    prune?: boolean;
+}
+
+export interface LinterSyncProposal {
+    projectDir: string;
+    targetDir: string;
+    detectedStacks: LinterGroup[];
+    selectedStacks: LinterGroup[];
+    hasEslint: boolean;
+    eslintVersion?: string;
+    eslintWarning?: string;
+    hasTypeScriptParser: boolean;
+    eslintConfigFile?: string;
+    parserWarning?: string;
+    items: LinterSyncItem[];
+}
+
+export interface LinterSyncResult {
+    proposal: LinterSyncProposal;
+    copiedFiles: string[];
+    prunedIds: string[];
+    configPath: string;
+}
+
+async function loadLinterManifest(): Promise<{ assetsDir: string; manifest: LinterManifest }> {
+    const packageRoot = resolvePackageRoot(import.meta.url);
+    const assetsDir = path.join(packageRoot, 'assets', 'devenv', 'linter');
+    const raw = await fs.readFile(path.join(assetsDir, 'manifest.json'), 'utf-8');
+    return { assetsDir, manifest: JSON.parse(raw) as LinterManifest };
+}
+
+export async function detectProjectStacks(projectDir: string): Promise<DetectedStackInfo> {
+    const stacks: LinterGroup[] = ['global'];
+    let deps: Record<string, string> = {};
+    try {
+        const pkgRaw = await fs.readFile(path.join(projectDir, 'package.json'), 'utf-8');
+        const pkg = JSON.parse(pkgRaw) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
+        deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
+    } catch {
+        // Fallback to global stack when package.json is absent
+    }
+
+    if ('next' in deps || 'react' in deps) stacks.push('nextjs');
+    if ('@nestjs/core' in deps || '@nestjs/common' in deps) stacks.push('nestjs');
+
+    const eslintVersion = deps.eslint;
+    const hasEslint = Boolean(eslintVersion);
+    const eslintMajor = eslintVersion ? Number.parseInt(eslintVersion.replace(/^[^\d]*/, ''), 10) : 0;
+    const eslintWarning = !hasEslint
+        ? 'ESLint is not installed in package.json. Install ESLint v9+: npm i -D eslint@^9 typescript-eslint'
+        : Number.isFinite(eslintMajor) && eslintMajor > 0 && eslintMajor < 9
+          ? `Detected eslint ${eslintVersion} (< v9). Upgrade to ESLint v9+ Flat Config to use only-one linter rules.`
+          : undefined;
+
+    const hasTypeScript = 'typescript' in deps;
+    const hasTypeScriptParser = 'typescript-eslint' in deps || '@typescript-eslint/parser' in deps;
+
+    let eslintConfigFile: string | undefined;
+    for (const candidate of ['eslint.config.mjs', 'eslint.config.js', 'eslint.config.ts', 'eslint.config.cjs']) {
+        try {
+            await fs.access(path.join(projectDir, candidate));
+            eslintConfigFile = candidate;
+            break;
+        } catch {
+            // Continue searching
+        }
+    }
+
+    const parserWarning =
+        hasTypeScript && !hasTypeScriptParser
+            ? 'Detected TypeScript without "typescript-eslint" or "@typescript-eslint/parser". Install typescript-eslint for TS AST rules.'
+            : undefined;
+
+    return { stacks, hasEslint, eslintVersion, eslintWarning, hasTypeScript, hasTypeScriptParser, eslintConfigFile, parserWarning };
+}
+
+export async function inspectLinterSync(projectDir: string, options: LinterSyncOptions = {}): Promise<LinterSyncProposal> {
+    const { manifest } = await loadLinterManifest();
+    const detected = await detectProjectStacks(projectDir);
+    const selectedStacks = options.stacks && options.stacks.length > 0 ? options.stacks : detected.stacks;
+    const selectedSet = new Set<LinterGroup>(selectedStacks);
+    const lockfile = await readInstalledLockfile(projectDir);
+    const installed = lockfile.installed.linter ?? {};
+    const targetDir = options.targetDir ?? 'eslint-rules';
+
+    const items: LinterSyncItem[] = [];
+    const activeIds = new Set<string>();
+
+    for (const rule of manifest.rules) {
+        if (!selectedSet.has(rule.group)) continue;
+        activeIds.add(rule.id);
+        const current = installed[rule.id];
+        const severity = options.severity ?? rule.defaultSeverity;
+        if (!current) {
+            items.push({ id: rule.id, group: rule.group, action: 'ADD', latestVersion: rule.version, severity, description: rule.description });
+        } else if (current.version !== rule.version) {
+            items.push({
+                id: rule.id,
+                group: rule.group,
+                action: 'UPDATE',
+                installedVersion: current.version,
+                latestVersion: rule.version,
+                severity,
+                description: rule.description,
+            });
+        } else {
+            items.push({
+                id: rule.id,
+                group: rule.group,
+                action: 'KEEP',
+                installedVersion: current.version,
+                latestVersion: rule.version,
+                severity,
+                description: rule.description,
+            });
+        }
+    }
+
+    for (const [installedId, rec] of Object.entries(installed)) {
+        if (!activeIds.has(installedId)) {
+            const group = (installedId.split('/')[0] ?? 'global') as LinterGroup;
+            items.push({
+                id: installedId,
+                group,
+                action: 'DELETE',
+                installedVersion: rec.version,
+                severity: 'warn',
+                description: 'Removed from active stacks or source manifest',
+            });
+        }
+    }
+
+    return {
+        projectDir,
+        targetDir,
+        detectedStacks: detected.stacks,
+        selectedStacks,
+        hasEslint: detected.hasEslint,
+        eslintVersion: detected.eslintVersion,
+        eslintWarning: detected.eslintWarning,
+        hasTypeScriptParser: detected.hasTypeScriptParser,
+        eslintConfigFile: detected.eslintConfigFile,
+        parserWarning: detected.parserWarning,
+        items,
+    };
+}
+
+function generateStandaloneConfig(pluginName: string, rules: Array<{ manifest: LinterRuleManifest; severity: LinterSeverity }>): string {
+    const imports = rules.map((r) => `import ${r.manifest.exportName} from './${r.manifest.file}';`).join('\n');
+    const pluginEntries = rules.map((r) => `            '${r.manifest.ruleName}': ${r.manifest.exportName},`).join('\n');
+    const ruleConfigs = rules
+        .map(
+            (r) =>
+                `    {\n        files: ${JSON.stringify(r.manifest.files)},\n        rules: { '${pluginName}/${r.manifest.ruleName}': '${r.severity}' },\n    },`,
+        )
+        .join('\n');
+
+    return `${imports}\n\nexport const onlyOnePlugin = {\n    rules: {\n${pluginEntries}\n    },\n};\n\nexport default [\n    {\n        plugins: { '${pluginName}': onlyOnePlugin },\n    },\n${ruleConfigs}\n];\n`;
+}
+
+export async function applyLinterSync(projectDir: string, options: LinterSyncOptions = {}): Promise<LinterSyncResult> {
+    const { assetsDir, manifest } = await loadLinterManifest();
+    const proposal = await inspectLinterSync(projectDir, options);
+    const destRoot = path.join(projectDir, proposal.targetDir);
+    await fs.mkdir(destRoot, { recursive: true });
+
+    const ruleById = new Map(manifest.rules.map((r) => [r.id, r]));
+    const copiedFiles: string[] = [];
+    const lockEntries: Array<{ type: 'linter'; id: string; version: string; files: string[] }> = [];
+    const activeRules: Array<{ manifest: LinterRuleManifest; severity: LinterSeverity }> = [];
+
+    for (const item of proposal.items) {
+        if (item.action === 'DELETE') continue;
+        const rule = ruleById.get(item.id);
+        if (!rule) continue;
+        activeRules.push({ manifest: rule, severity: item.severity });
+
+        const srcFile = path.join(assetsDir, 'rules', rule.file);
+        const destFile = path.join(destRoot, rule.file);
+        await fs.mkdir(path.dirname(destFile), { recursive: true });
+        await fs.copyFile(srcFile, destFile);
+        const relFile = path.join(proposal.targetDir, rule.file).replace(/\\/g, '/');
+        copiedFiles.push(relFile);
+        lockEntries.push({ type: 'linter', id: rule.id, version: rule.version, files: [relFile] });
+    }
+
+    const configPath = path.join(destRoot, 'only-one.config.mjs');
+    await fs.writeFile(configPath, generateStandaloneConfig(manifest.pluginName, activeRules), 'utf-8');
+    await recordInstalledAssetsBatch(projectDir, lockEntries, false);
+
+    const prunedIds: string[] = [];
+    if (options.prune) {
+        const lockfile = await readInstalledLockfile(projectDir);
+        for (const item of proposal.items) {
+            if (item.action !== 'DELETE') continue;
+            const rec = lockfile.installed.linter?.[item.id];
+            for (const f of rec?.files ?? []) {
+                await fs.rm(path.join(projectDir, f), { force: true });
+            }
+            await removeInstalledAsset(projectDir, 'linter', item.id, false);
+            prunedIds.push(item.id);
+        }
+    }
+
+    return { proposal, copiedFiles, prunedIds, configPath };
+}
```

---

### 8. `[MODIFY]` `src/commands/setup/command.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `5 (Track Dev)`
- **Depends On**: Task 3, Task 7.
- **Context**: `only-one setup` chưa hỗ trợ cờ `--linter` và `--severity` để nạp ESLint v9 theo nhóm stack.
- **Target Symbols / AST Seams**: `SetupCommandOptions`, `resolveMode`, `createSetupCommand`.
- **Invariants**: Giữ nguyên 5 public commands (`CLI-014`); không hỏi interactive khi có `--yes` hoặc `--json`.

> **Action**: Bổ sung cờ `--linter [stacks]` và `--severity <warn|error>` nối vào `inspectLinterSync` và `applyLinterSync`.

**Ponytail checklist**
- [ ] Tái sử dụng `splitCsv` và luồng `--dry-run`/`--json` sẵn có trong `command.ts`.
- [ ] Khi `mode === 'linter'` + `--dry-run`, trả full proposal từ `inspectLinterSync` (có `detectedStacks`, `items`, `parserWarning`).
- [ ] Không thay đổi hành vi của các mode khác (`combo`, `skill`, `rule`, `update`, ...).
- **Decision**: Mở rộng facade `only-one setup` thay vì thêm public command thứ 6.
- **Rejected alternative**: Tạo `only-one linter` vi phạm `CLI-014`.

```diff
@@ line 10 @@
 import { createUpdateCommand } from '@/commands/update/command.js';
 import { COLORS } from '@/constants/index.js';
+import { applyLinterSync, inspectLinterSync, type LinterGroup, type LinterSeverity } from '@/core/linter/sync.js';
 
 export interface SetupCommandOptions {
     combo?: string;
     skill?: string;
     rule?: string;
     mcp?: string;
     package?: string;
     configs?: string;
+    linter?: string | boolean;
+    severity?: LinterSeverity;
     update?: boolean;
     prune?: boolean;
@@ line 49 @@
     if (options.package) return { mode: 'package', targets: splitCsv(options.package) };
 
     if (options.configs) return { mode: 'configs', targets: splitCsv(options.configs) };
+
+    if (options.linter) {
+        const targets = typeof options.linter === 'string' ? splitCsv(options.linter) : [];
+        return { mode: 'linter', targets };
+    }
 
     return { mode: 'init', targets: [] };
@@ line 65 @@
         .option('--configs <names>', 'Comma-separated configuration template names to copy')
+        .option('--linter [stacks]', 'Sync standalone ESLint v9 rules by stack group (auto or global,nextjs,nestjs,design-system,i18n)')
+        .option('--severity <level>', 'Override ESLint rule severity (warn or error)')
         .option('--update', 'Refresh already-installed skills, rules, hooks, and combos', false)
@@ line 88 @@
         .action(async (pathArg: string | undefined, options: SetupCommandOptions) => {
             const { mode, targets } = resolveMode(options);
             const tools = splitCsv(options.tool);
             const scope = options.global ? 'global' : 'project';
+            const targetPath = pathArg ?? deps.cwd ?? process.cwd();
+
+            if (mode === 'linter') {
+                const linterOpts = {
+                    stacks: targets.length > 0 ? (targets as LinterGroup[]) : undefined,
+                    severity: options.severity,
+                    prune: Boolean(options.prune),
+                };
+                if (options.dryRun) {
+                    const linterProposal = await inspectLinterSync(targetPath, linterOpts);
+                    if (options.json) {
+                        deps.stdout(JSON.stringify({ dryRun: true, mode: 'linter', ...linterProposal }, null, 2));
+                    } else {
+                        deps.stdout(
+                            `[DRY-RUN] mode=linter stacks=${linterProposal.selectedStacks.join(',')} items=${linterProposal.items.length}`,
+                        );
+                    }
+                    return;
+                }
+                const result = await applyLinterSync(targetPath, linterOpts);
+                if (options.json) {
+                    deps.stdout(JSON.stringify({ ok: true, mode: 'linter', ...result }, null, 2));
+                } else {
+                    deps.stdout(`Synced ${result.copiedFiles.length} ESLint v9 rules to ${result.configPath}`);
+                }
+                return;
+            }
```

---

### 9. `[NEW]` `assets/agents/skills/only-one-eslint-setup/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `6 (Track Doc)`
- **Depends On**: Task 8.
- **Context**: Cần admin skill riêng áp dụng Proposal-First Approval Gate để nạp ESLint v9 theo stack.
- **Target Symbols / AST Seams**: `only-one-eslint-setup/SKILL.md`.
- **Invariants**: Tuân thủ `CORE-013` (bắt buộc preview `--dry-run --json` và chờ user duyệt) và ASD-STE100.

> **Action**: Tạo skill `/only-one-eslint-setup` hướng dẫn quét stack, trình bày bảng `[ADD]`/`[UPDATE]`/`[DELETE]` và nối Flat Config.

**Ponytail checklist**
- [ ] Bám sát mẫu gọn của `only-one-agent-setup/SKILL.md` và `only-one-ide-setup/SKILL.md`.
- [ ] Bắt buộc kiểm tra `parserWarning` và hỏi mức `warn` vs `error` trước khi áp dụng.
- [ ] Không sửa `eslint.config.*` gốc khi chưa hiển thị diff 1 dòng và được duyệt.
- **Decision**: Tách skill riêng theo yêu cầu PM để tách biệt cài Agent, cài IDE và cài ESLint.
- **Rejected alternative**: Gộp vào `only-one-ide-setup` làm lẫn lộn config máy cá nhân với config repo.

```diff
+---
+name: only-one-eslint-setup
+description: Agent-First ESLint v9 setup skill syncing standalone stack-grouped rules (global, nextjs, nestjs) with a mandatory proposal approval gate.
+---
+
+# Only-One ESLint Setup (Deterministic Linter Governance Skill)
+
+## Mandatory Output Skill
+Before the first user-visible response, read and activate `i-have-adhd`. Keep it active throughout this workflow.
+
+## Core Invariant: Proposal-First Approval Gate
+NEVER copy ESLint rules or edit `eslint.config.*` before presenting a `[ADD]`/`[UPDATE]`/`[DELETE]` proposal and receiving explicit user approval.
+
+## Step-by-Step Protocol
+
+### Step 1 — Inspect Environment, Stack & Preview Changes (Read-Only)
+1. Run:
+   ```bash
+   only-one setup --linter --dry-run --json
+   ```
+2. Read `detectedStacks`, `hasEslint`, `eslintVersion`, `eslintWarning`, `hasTypeScriptParser`, `parserWarning`, `eslintConfigFile`, and `items`.
+
+### Step 2 — Present Proposal Report Table & Wait for Approval
+Display a concise Markdown table listing EVERY rule with its functional description so the user can review before installing:
+| Action | Rule ID | Group | Severity | Chức năng (Description) |
+| :--- | :--- | :--- | :--- | :--- |
+| `[ADD]` / `[UPDATE]` / `[DELETE]` / `[KEEP]` | `<group>/<rule>` | `<group>` | `<warn\|error>` | `<description>` |
+- Highlight `eslintWarning` if ESLint is missing or `< v9` (propose `npm i -D eslint@^9 typescript-eslint`).
+- Highlight `parserWarning` if TypeScript parser is missing.
+- Ask user to confirm stacks, severity (`warn` recommended for legacy repos, `error` for greenfield), and `--prune` if `[DELETE]` items exist.
+- Stop and wait for explicit approval.
+
+### Step 3 — Apply Approved Sync & Wire Flat Config
+1. Run the approved command:
+   ```bash
+   only-one setup --linter <stacks> --severity <warn|error> [--prune] --yes --json
+   ```
+2. If the project's `eslint.config.*` does not yet spread `./eslint-rules/only-one.config.mjs`, show a 1-line import/spread diff and apply only after confirmation.
+3. Verify with `npx eslint` on a targeted sample and report results concisely.
+
+## Guardrails
+- Support ESLint v9+ Flat Config only; never generate legacy `.eslintrc.*` files.
+- Never overwrite existing `eslint.config.*` destructively.
+- Always track installed rules in `only-one/installed.json`.
```

---

### 10. `[MODIFY]` `assets/agents/skills/only-one-clean/SKILL.md` & `scripts/auto-archive.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `6 (Track Doc)`
- **Depends On**: Task 6.
- **Context**: `/only-one-clean` chưa tách bài học cú pháp sang đề xuất ESLint và `--lint` chưa kiểm tra `only-one/rules/*.md`.
- **Target Symbols / AST Seams**: `only-one-clean/SKILL.md` (Step 0.1, Step 1.3, Guardrails), `auto-archive.ts` (`lintArchiveGraph`, `runAutoArchive`).
- **Invariants**: Giữ phẳng `only-one/rules/` và `only-one/archives/`; giữ `INDEX.md <= 2.5 KB` và `rules/*.md <= 4 KB`.

> **Action**: Gắn cổng Kim tự tháp ngược vào `only-one-clean` và mở rộng `auto-archive.ts` lint `only-one/rules/*.md` + stage cải tiến `eslint`.

**Ponytail checklist**
- [ ] Chỉnh tối thiểu đúng 3 điểm neo trong `SKILL.md` và 2 hàm trong `auto-archive.ts`.
- [ ] Không phá vỡ định dạng JSON output hiện có của `--lint`.
- **Decision**: Mở rộng `lintArchiveGraph` hiện có thay vì viết script lint mới.
- **Rejected alternative**: Tạo script thứ hai tách rời sẽ khiến người dùng quên chạy khi clean.

```diff
--- a/assets/agents/skills/only-one-clean/SKILL.md
+++ b/assets/agents/skills/only-one-clean/SKILL.md
@@ line 74 @@
        1. **Extract User Feedback & Distill Negative Rules (`context-engineering`)**:
           - Read `plan.md` or `debug.md` (and `concept.md` if present).
           - Extract any negative constraints, rules, anti-patterns, lessons learned (Section 5), or user warnings communicated during the task.
+          - **Inverse Pyramid Gate**: If a constraint is enforceable via AST/Type/ESLint (syntax, imports, naming, layer coupling), DO NOT append prose to `only-one/rules/<domain>.md`. Present a proposal using `assets/eslint-rule-proposal-template.md` (Rule ID, Stack Group, Chức năng, Ví dụ Vi phạm vs Hợp lệ) for user confirmation, then stage it in `improvements.md` with `target_skills: [eslint]` for `/only-one-evolve`.
+          - Write to `only-one/rules/<domain>.md` ONLY for business domain rules, workflows, or architectural trade-offs that machines cannot check.
           - Determine target domain (`core`, `workflow`, `cli`, `tui`, `stack`) and append atomic rule to `only-one/rules/<domain>.md`:

--- a/assets/agents/skills/only-one-clean/assets/eslint-rule-proposal-template.md
+++ b/assets/agents/skills/only-one-clean/assets/eslint-rule-proposal-template.md
+## Đề xuất ESLint Rule mới (Chờ xác nhận)
+
+- **Rule ID**: `<stack>/<kebab-case-rule>` (VD: `nestjs/no-db-in-controller`)
+- **Target Stack Group**: `global` | `nextjs` | `nestjs` | `design-system` | `i18n`
+- **Default Severity**: `warn` | `error`
+- **Target Files Glob**: `["**/*.ts"]`
+- **Chức năng (Description)**: <Mô tả ngắn gọn 1 câu rule chặn lỗi gì>
+- **AST Node mục tiêu**: `<ImportDeclaration | CallExpression | TSInterfaceDeclaration | ...>`
+- **Ví dụ Vi phạm (Invalid)**: `<1–3 dòng code minh họa lỗi>`
+- **Ví dụ Hợp lệ (Valid)**: `<1–3 dòng code đúng chuẩn>`
+- **Lý do chuyển khỏi Markdown**: <Tránh nhắc lại bằng chữ; ép tự động bằng ESLint v9>
@@ line 153 @@
-   - **Hook/Linter Rule Compaction**: In `only-one/rules/<domain>.md`, compress rules already enforced automatically by hooks or linters to a single line tagged `[ENFORCED BY HOOK/LINTER]` so prompt tokens focus on rules only humans/AI can judge.
+   - **Hook/Linter Rule Compaction**: Audit `only-one/rules/<domain>.md`; delete or compress any rule now enforced by ESLint or Hooks to 1 line `[ENFORCED BY ESLINT/HOOK]` so Markdown retains only business/architectural judgment.
@@ line 219 @@
 - Keep `only-one/archives/` and `only-one/rules/` flat (no nested domain subfolders); enforce size budgets via `--lint`.
+- **Inverse Pyramid Invariant**: Never store AST-enforceable coding style rules as prose in `only-one/rules/*.md`; route them to ESLint rule proposals.

--- a/assets/agents/skills/only-one-clean/scripts/auto-archive.ts
+++ b/assets/agents/skills/only-one-clean/scripts/auto-archive.ts
@@ line 23 @@
 export const INDEX_MAX_BYTES = 2560;
 export const ARCHIVE_MAX_BYTES = 10240;
+export const RULES_MAX_BYTES = 4096;
@@ line 66 @@
         if (stat.size > ARCHIVE_MAX_BYTES) {
             oversizedFiles.push(`${rel} (${stat.size}B > ${ARCHIVE_MAX_BYTES}B)`);
         }
     }
+    const rulesDir = path.join(onlyOneDir, 'rules');
+    if (fs.existsSync(rulesDir)) {
+        for (const file of fs.readdirSync(rulesDir).filter((f) => f.endsWith('.md'))) {
+            const rel = `only-one/rules/${file}`;
+            const stat = fs.statSync(path.join(rulesDir, file));
+            if (stat.size > RULES_MAX_BYTES) {
+                oversizedFiles.push(`${rel} (${stat.size}B > ${RULES_MAX_BYTES}B)`);
+            }
+        }
+    }
@@ line 168 @@
-            const targetsOnlyOne = targets.some((s) => s.startsWith('only-one-'));
+            const targetsOnlyOne = targets.some((s) => s.startsWith('only-one-') || s === 'eslint' || s.startsWith('linter'));
```

---

### 11. `[MODIFY]` `assets/agents/skills/only-one-evolve/SKILL.md` & `scripts/scaffold-linter-rule.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `6 (Track Doc)`
- **Depends On**: Task 6.
- **Context**: `only-one-evolve` và `scaffold-linter-rule.ts` đang trỏ sai đường dẫn `eslint-rules/rules/` và thiếu cổng Kim tự tháp ngược.
- **Target Symbols / AST Seams**: `only-one-evolve/SKILL.md` (Step 2, Guardrails), `scaffoldLinterRule`.
- **Invariants**: `scaffold-linter-rule.ts` sinh file pure ESM đúng thư mục `assets/devenv/linter/rules/<stack>/`.

> **Action**: Nâng cấp `scaffold-linter-rule.ts` nhận `--stack` và gắn 3-Tier Inverse Pyramid Gate vào `only-one-evolve/SKILL.md`.

**Ponytail checklist**
- [ ] Giữ tương thích ngược cho `ScaffoldOptions.targetDir` khi test hoặc gọi tùy biến.
- [ ] Ép ưu tiên `Tier 1 (ESLint/Hook) > Tier 2 (Script) > Tier 3 (Markdown <= 20 words)`.
- **Decision**: Sửa trực tiếp `scaffold-linter-rule.ts` sẵn có thay vì viết script mới.
- **Rejected alternative**: Bỏ qua script cũ sẽ để lại dead script trỏ sai thư mục.

```diff
--- a/assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.ts
+++ b/assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.ts
@@ line 4 @@
 export interface ScaffoldOptions {
     ruleSlug: string;
     description: string;
     astNode: string; // e.g. 'ImportDeclaration', 'CallExpression'
+    stack?: 'global' | 'nextjs' | 'nestjs' | 'design-system' | 'i18n';
+    fromFile?: string; // Optional path to harvest an existing project-local rule back into source assets
+    registerManifest?: boolean; // Automatically register entry in assets/devenv/linter/manifest.json
     targetDir?: string;
 }
@@ line 41 @@
 export async function scaffoldLinterRule(options: ScaffoldOptions): Promise<string> {
-    const root = options.targetDir || path.join(process.cwd(), 'eslint-rules', 'rules');
+    const stack = options.stack || 'global';
+    const baseDir = options.targetDir || path.join(process.cwd(), 'assets', 'devenv', 'linter', 'rules');
+    const root = path.join(baseDir, stack);
     await fs.mkdir(root, { recursive: true });
     const rulePath = path.join(root, `${options.ruleSlug}.js`);
-    const content = generateRuleTemplate(options.ruleSlug, options.description, options.astNode);
+    const content = options.fromFile
+        ? await fs.readFile(options.fromFile, 'utf-8')
+        : generateRuleTemplate(options.ruleSlug, options.description, options.astNode);
     await fs.writeFile(rulePath, content, 'utf-8');
+    if (options.registerManifest) {
+        const manifestPath = path.join(path.dirname(baseDir), 'manifest.json');
+        const raw = await fs.readFile(manifestPath, 'utf-8');
+        const manifest = JSON.parse(raw) as { rules: Array<Record<string, unknown>> };
+        const id = `${stack}/${options.ruleSlug}`;
+        if (!manifest.rules.some((r) => r.id === id)) {
+            const exportName = options.ruleSlug.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()) + 'Rule';
+            manifest.rules.push({
+                id,
+                ruleName: options.ruleSlug,
+                group: stack,
+                file: `${stack}/${options.ruleSlug}.js`,
+                exportName,
+                version: '1.0.0',
+                files: ['**/*.{ts,tsx,js,jsx}'],
+                needsTypeScriptParser: false,
+                defaultSeverity: 'warn',
+                description: options.description,
+            });
+            await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf-8');
+        }
+    }
     return rulePath;
 }
 
 if (process.argv[1] && process.argv[1].endsWith('scaffold-linter-rule.ts')) {
     if (process.argv.includes('--help') || process.argv.includes('-h')) {
-        console.log('Usage: npx tsx scaffold-linter-rule.ts <rule-slug> "<description>" <ASTNode>');
+        console.log('Usage: npx tsx scaffold-linter-rule.ts <rule-slug> "<description>" <ASTNode> [--stack global|nextjs|nestjs|design-system|i18n] [--from <project-rule.js>] [--register]');
         process.exit(0);
     }
+    const stackIdx = process.argv.indexOf('--stack');
+    const stack = (stackIdx !== -1 ? process.argv[stackIdx + 1] : 'global') as ScaffoldOptions['stack'];
+    const fromIdx = process.argv.indexOf('--from');
+    const fromFile = fromIdx !== -1 ? process.argv[fromIdx + 1] : undefined;
+    const registerManifest = process.argv.includes('--register');
     const slug = process.argv[2] || 'no-recurrent-error';
     const desc = process.argv[3] || 'Auto-generated rule for recurrent mistake';
     const node = process.argv[4] || 'ImportDeclaration';
-    scaffoldLinterRule({ ruleSlug: slug, description: desc, astNode: node }).then((p) => {
+    scaffoldLinterRule({ ruleSlug: slug, description: desc, astNode: node, stack, fromFile, registerManifest }).then((p) => {
         console.log(`Generated rule scaffold at: ${p}`);
     });
 }

--- a/assets/agents/skills/only-one-evolve/SKILL.md
+++ b/assets/agents/skills/only-one-evolve/SKILL.md
@@ line 33 @@
-- **`scripts/scaffold-linter-rule.ts`**: Tự động sinh mã ESLint AST rule khi phát hiện lỗi lặp lại có tính chất cú pháp.
+- **`scripts/scaffold-linter-rule.ts`**: Sinh hoặc thu thập (harvest) ESLint v9 AST rule từ dự án về kho nguồn `assets/devenv/linter/rules/<stack>/` và đăng ký vào `manifest.json`.
   ```bash
-  npx tsx assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.ts <rule-slug> "<description>" <ASTNode>
+  npx tsx assets/agents/skills/only-one-evolve/scripts/scaffold-linter-rule.ts <rule-slug> "<description>" <ASTNode> --stack <global|nextjs|nestjs> [--from <project-rule.js>] --register
   ```
@@ line 50 @@
-- Khi phát hiện lỗi lặp lại (>= 2 lần) có thể chặn bằng AST, đề xuất sinh rule ESLint trong `eslint-rules/rules/`.
+- Áp dụng Kim tự tháp ngược (`ESLint/Hook > Script > Markdown`): lỗi lặp lại có thể chặn bằng AST phải đề xuất sinh hoặc lưu ngược (harvest) ESLint rule về kho nguồn `assets/devenv/linter/rules/<stack>/` + `manifest.json` thay vì thêm chữ vào `SKILL.md`.
@@ line 90 @@
 1. For each target skill group in the JSON output:
    - Deduplicate identical failure patterns reported across multiple tasks.
+   - **3-Tier Inverse Pyramid Gate & Upstream Rule Harvesting**:
+     - **Tier 1 (AST/Syntax/Import/Type)**: Route to `scripts/scaffold-linter-rule.ts --stack <global|nextjs|nestjs> --register`. If a project already authored a local rule in `<project>/eslint-rules/<stack>/*.js`, propose harvesting it back into `assets/devenv/linter/rules/<stack>/` via `--from <path> --register` so the central rule library evolves across projects. Do NOT add prose to `SKILL.md`.
+     - **Tier 2 (Deterministic Workflow Check)**: Patch the skill's `scripts/*.ts` validator instead of adding prose reminders.
+     - **Tier 3 (Pure Business/Process Judgment)**: Draft <= 20-word STE-100 bullet in `SKILL.md`.
@@ line 145 @@
 - **🛑 Strict Scope Isolation**: Do NOT touch application source code in `src/` or `test/`.
+- **🛑 Mandatory Inverse Pyramid Gate**: Reject prose additions to `SKILL.md` whenever an ESLint rule or deterministic script can enforce the invariant.
```

---

### 12. `[MODIFY]` Lauren Tan Prose Trims & Registry Bumps (`02-typescript-architecture.md`, `anti-tautology-testing`, `only-one-nestjs-development`, `only-one-nextjs-development`, `skills/index.ts`, `rules/index.ts`, `combos/index.ts`)

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `7 (Track Doc)`
- **Depends On**: Task 5, Task 9, Task 10, Task 11.
- **Context**: Sau khi đã có 13 ESLint rules mới và skill `/only-one-eslint-setup`, cần nén chữ trùng lặp và đồng bộ manifest/combo.
- **Target Symbols / AST Seams**: `02-typescript-architecture.md`, `anti-tautology-testing/SKILL.md`, `only-one-nestjs-development/SKILL.md`, `only-one-nextjs-development/SKILL.md`, `skills/index.ts`, `rules/index.ts`, `combos/index.ts`.
- **Invariants**: Tuân thủ nguyên tắc "chuyển đổi trước, xóa chữ sau" và `CORE-004` (bump semver khi sửa asset).

> **Action**: Nén các mục đã có ESLint rule thay thế và đăng ký `only-one-eslint-setup` vào manifests và combo `only-one-setup`.

**Ponytail checklist**
- [ ] Chỉ xóa/nén các điều khoản đã có ESLint rule hoặc `tsconfig` tương ứng.
- [ ] Giữ 100% ngữ cảnh phán đoán kiến trúc và nghiệp vụ.
- [ ] Bump semver hợp lệ cho mọi skill/rule/combo có chỉnh sửa.
- **Decision**: Gom bước trim prose + đăng ký manifest vào Wave 3 cuối cùng sau khi toàn bộ ESLint rules pass test.
- **Rejected alternative**: Xóa prose ở Wave 1 trước khi có ESLint rule sẽ vi phạm nguyên tắc an toàn chuyển đổi.

```diff
--- a/assets/agents/rules/02-typescript-architecture.md
+++ b/assets/agents/rules/02-typescript-architecture.md
@@ line 14 @@
 ## 2. TypeScript & Runtime Safety
-- Maintain strict TypeScript (`noImplicitAny`); avoid undocumented `any`, prefer explicit types or narrowed `unknown`.
+- Prefer narrowed `unknown` over `any` at untrusted boundaries *(strict `noImplicitAny`/`no-explicit-any` enforced by `tsconfig`/ESLint)*.
 - Use named interfaces/type aliases for public boundaries and validate untrusted runtime input.

--- a/assets/agents/skills/anti-tautology-testing/SKILL.md
+++ b/assets/agents/skills/anti-tautology-testing/SKILL.md
@@ line 21 @@
-## Banned Assertions
-- NEVER assert solely `toBeDefined()`, `toBeTruthy()`, `toBeFalsy()`, `toBe(true)`, or `not.toBeNull()` as the primary proof of behavior.
+## Deterministic Enforcement
+- `[ENFORCED BY ESLINT: global/no-trivial-assertions]`: Trivial matchers (`toBeDefined`, `toBeTruthy`, `toBeFalsy`, `toBe(true)`, `not.toBeNull`) are blocked automatically by the `global` ESLint group.

--- a/assets/agents/skills/only-one-nestjs-development/SKILL.md
+++ b/assets/agents/skills/only-one-nestjs-development/SKILL.md
@@ line 10 @@
+## Deterministic ESLint Enforcement (`nestjs` & `global` groups)
+- `[ENFORCED BY ESLINT]`: `no-db-in-controller`, `no-http-in-service`, `no-types-in-service`, `no-db-coupling-in-dto`, `no-hardcoded-exception-string`, `no-entity-in-shared`, `no-direct-return-await`. Run `/only-one-eslint-setup` to enable them; keep Markdown focused on domain logic and architecture trade-offs.

--- a/assets/agents/skills/only-one-nextjs-development/SKILL.md
+++ b/assets/agents/skills/only-one-nextjs-development/SKILL.md
@@ line 10 @@
+## Deterministic ESLint Enforcement (`nextjs` & `global` groups)
+- `[ENFORCED BY ESLINT]`: `page-file-isolation`, `react-hooks-order`, `props-must-be-type-alias`, `no-raw-fetch-in-ui`, `no-nested-inline-object-type`, `no-domain-types-in-tsx`, `no-server-import-in-client`, `no-direct-return-await`. Run `/only-one-eslint-setup` to enable them; keep Markdown focused on UX/state trade-offs.

--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ line 355 @@
     {
         name: 'only-one-clean',
-        version: '0.0.9',
+        version: '0.1.0',
@@ line 362 @@
     {
         name: 'only-one-evolve',
-        version: '0.0.3',
+        version: '0.0.4',
@@ line 397 @@
     {
         name: 'only-one-doctor',
         version: '0.0.1',
         description: 'Agent-First health and security auditor checking skills drift, 15 hooks, subagents, archive lint, and redacted secret leaks.',
         sourceType: 'local',
         requiredSkills: ['i-have-adhd'],
     },
+    {
+        name: 'only-one-eslint-setup',
+        version: '0.0.1',
+        description: 'Agent-First ESLint v9 setup skill syncing standalone stack-grouped rules (global, nextjs, nestjs) with a mandatory proposal approval gate.',
+        sourceType: 'local',
+        requiredSkills: ['i-have-adhd'],
+    },
 ];

--- a/assets/agents/combos/index.ts
+++ b/assets/agents/combos/index.ts
@@ line 28 @@
     {
         id: 'only-one-setup',
-        version: '0.0.24',
+        version: '0.0.25',
@@ line 65 @@
             'anti-tautology-testing',
-            'task-lifecycle-resolution',
             'only-one-do',
@@ line 80 @@
             'only-one-agent-setup',
             'only-one-ide-setup',
+            'only-one-eslint-setup',
             'only-one-doctor',
         ],
```

---

### 13. `[DELETE]` `assets/agents/skills/task-lifecycle-resolution/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `7 (Track Doc)`
- **Depends On**: Task 10.
- **Context**: Toàn bộ 18 dòng của `task-lifecycle-resolution` bị trùng 100% với `only-one-clean` và chứa đường dẫn cũ `only-one/rules.md`.
- **Target Symbols / AST Seams**: `task-lifecycle-resolution/SKILL.md`, `skills/index.ts:291`, `only-one-clean/SKILL.md:56,66`.
- **Invariants**: Không còn tham chiếu chết tới `task-lifecycle-resolution` trong `skills/index.ts`, `combos/index.ts`, hay `only-one-clean/SKILL.md`.

> **Action**: Xóa thư mục `task-lifecycle-resolution` và gỡ toàn bộ 3 tham chiếu còn lại.

**Ponytail checklist**
- [ ] Đã kiểm tra toàn bộ repo: chỉ còn 3 điểm tham chiếu (`combos/index.ts`, `skills/index.ts`, `only-one-clean/SKILL.md`).
- [ ] Không ảnh hưởng tới bất kỳ file `src/` hay `test/` nào.
- **Decision**: Xóa hẳn thay vì giữ file rỗng trỏ sai đường dẫn.
- **Rejected alternative**: Giữ lại làm alias sẽ tiếp tục tốn token nạp skill thừa.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ line 290 @@
-    {
-        name: 'task-lifecycle-resolution',
-        version: '0.0.2',
-        description: 'Resolve and auto-archive completed tasks before running clean and maintenance workflows.',
-        sourceType: 'local',
-    },
--- a/assets/agents/skills/only-one-clean/SKILL.md
+++ b/assets/agents/skills/only-one-clean/SKILL.md
@@ line 56 @@
-| **`task-lifecycle-resolution`** | Step 0 (Pre-clean task auto-archive) | Scans `only-one/tasks/` for completed tasks (`plan.md` with `status: done` or `debug.md` with `status: fixed`) and triggers the auto-archiving protocol before clean. |
@@ line 66 @@
-### Step 0 — Pre-Clean Auto-Archive (`task-lifecycle-resolution` & `context-engineering`)
+### Step 0 — Pre-Clean Auto-Archive (`auto-archive.ts` & `context-engineering`)
```

---

### 14. `[MODIFY]` Rút gọn 8 Skills SDLC & Tách `debug-template.md` (`only-one-debug`, `only-one-plan`, `only-one-idea`, `only-one-apply`, `only-one-review`, `only-one-flash`, `only-one-conflict`, `only-one-pr-git`)

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `7 (Track Doc)`
- **Depends On**: Task 10, Task 11.
- **Context**: 8 skills SDLC chứa văn bản lặp Role, lặp khung template đã có file riêng, lặp ESLint/Prettier và 2 dòng mâu thuẫn OCR cũ.
- **Target Symbols / AST Seams**: `only-one-debug/assets/debug-template.md`, 8 file `SKILL.md` và version tương ứng trong `assets/agents/skills/index.ts`.
- **Invariants**: Bảo toàn 100% gates, scripts, hợp đồng 4 section và tiêu chuẩn `lint-skill.ts` (`0` lỗi sau khi cắt).

> **Action**: Tách `debug-template.md`, xóa văn bản lặp Role/template/linter, sửa mâu thuẫn OCR trong `only-one-review` và bump semver.

**Ponytail checklist**
- [ ] Không xóa bất kỳ Hard Gate, Guardrail hay script command nào.
- [ ] Thay khung mẫu inline bằng 1 dòng trỏ tới `assets/<name>-template.md` đã tồn tại.
- [ ] Chạy `lint-skill.ts --all` sau khi sửa để xác nhận zero bloat và frontmatter hợp lệ.
- **Decision**: Cắt đúng các đoạn trùng lặp đã được kiểm kê bằng line anchor, giữ nguyên cấu trúc từng skill.
- **Rejected alternative**: Viết lại toàn bộ 8 skills từ đầu sẽ dễ làm mất các invariant đã kiểm chứng.

```diff
--- a/assets/agents/skills/only-one-review/SKILL.md
+++ b/assets/agents/skills/only-one-review/SKILL.md
@@ line 52 @@
-You are a Senior Engineer normalizing Open CodeReview output into independently executable review findings. OCR is sole finding discovery authority.
-
-## Purpose
-
-Run one requested OCR mode, preserve every OCR finding, investigate each claim, and create one timestamped `only-one/tasks/<YYYYMMDD-HHmmss>-code-review/review.md`. Review never modifies source files.
+## Purpose
+
+Execute hybrid multi-dimensional review with skeptic verification and produce `only-one/tasks/YYYYMMDDHHmm-code-review/review.md`. Review never modifies source files.

--- a/assets/agents/skills/only-one-flash/SKILL.md
+++ b/assets/agents/skills/only-one-flash/SKILL.md
@@ line 149 @@
 2. **Strict Quality Invariants**:
     - 100% compliance with loaded `only-one/rules/<domain>.md` and framework skills.
-    - No dead code, orphan imports, temporary console logs, or speculative abstractions.
-    - Preserve exact existing repository formatting and conventions.
+    - No speculative abstractions *(unused imports, console logs, and formatting are enforced by ESLint/Prettier)*.

--- a/assets/agents/skills/only-one-debug/SKILL.md
+++ b/assets/agents/skills/only-one-debug/SKILL.md
@@ line 144 @@
-*(140 lines of inline debug.md template moved to assets/debug-template.md)*
+Use the canonical 4-section template in `assets/debug-template.md` and verify output with `scripts/validate-debug.ts`.

--- a/assets/agents/skills/only-one-plan/SKILL.md
+++ b/assets/agents/skills/only-one-plan/SKILL.md
@@ line 167 @@
-*(82 lines of inline plan.md template duplicated from assets/plan-template.md)*
+Use the canonical 4-section template in `assets/plan-template.md` and verify output with `scripts/validate-plan.ts`.

--- a/assets/agents/skills/only-one-idea/SKILL.md
+++ b/assets/agents/skills/only-one-idea/SKILL.md
@@ line 139 @@
-*(36 lines of inline concept.md template duplicated from assets/concept-template.md)*
+Use `scripts/scaffold-concept.ts` (backed by `assets/concept-template.md`) to generate `concept.md`. Follow `c4-diagrams` for Mermaid syntax rules.

--- a/assets/agents/skills/only-one-apply/SKILL.md
+++ b/assets/agents/skills/only-one-apply/SKILL.md
@@ line 18 @@
-*(Duplicate quick-start lines repeating Step 1 and Prettier/editorconfig formatting reminders removed; keep Step 1–4 and all hard gates intact.)*
+*(Deduplicated against Step 1; formatting delegated to ESLint/Prettier.)*

--- a/assets/agents/skills/only-one-conflict/SKILL.md
+++ b/assets/agents/skills/only-one-conflict/SKILL.md
@@ line 39 @@
-*(Duplicate Role summary & manual scan prose repeating scripts/scan-conflicts.ts removed.)*
+*(Delegated directly to scripts/scan-conflicts.ts.)*

--- a/assets/agents/skills/only-one-pr-git/SKILL.md
+++ b/assets/agents/skills/only-one-pr-git/SKILL.md
@@ line 43 @@
-*(Duplicate Role summary & manual git status prose repeating scripts/check-git-status.ts removed.)*
+*(Delegated directly to scripts/check-git-status.ts.)*
```
