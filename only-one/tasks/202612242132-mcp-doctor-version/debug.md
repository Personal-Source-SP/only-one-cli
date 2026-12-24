---
status: fixed
slug: mcp-doctor-version
created_at: 2026-12-24T21:32:00+07:00
started_at: 2026-12-24 21:32:00
completed_at: 2026-12-24
reproduction_test: npx vitest run test/commands/doctor/doctor-multi-tool.test.ts test/constants/version.test.ts test/core/mcp/registry.test.ts test/core/hook/task-doc-validator.test.ts
pr_url: ~
branch: ~
apply_mode: current-branch
depends_on: []
---

# Debug: MCP mẫu hỏng, doctor bỏ sót lỗi và CLI in sai phiên bản

> **Phụ thuộc (`depends_on`)**: Không.
>
> **Chế độ Apply (`apply_mode`)**: `current-branch`
> - [x] `current-branch` — Apply trực tiếp trên nhánh hiện tại (dùng Baseline Snapshot)
> - [ ] `worktree-auto-merge` — Worktree riêng + tự động merge và dọn khi 100% test PASS
> - [ ] `worktree-no-merge` — Worktree riêng + tự động mở PR tiếng Việt + ghi `task name` + dọn worktree khi có PR URL
> - [ ] `new-branch` — Tạo nhánh `task/<slug>` ngay tại chỗ (không nhân đôi worktree)

## Section 1. Diagnosis & Directory Structure Changes

### Symptom (Triệu chứng)
- **Thực tế**: `fetch`, `tavily`, `postgres` không kết nối được. `playwright-browser` trỏ tới thư mục của máy khác. Doctor vẫn báo đạt 114/115. CLI in `1.0.3`. Validator chấp nhận cây thư mục viết sai.
- **Kỳ vọng**: MCP mẫu chạy được sau khi điền thông tin. Doctor báo đúng công cụ bị lỗi. CLI in `1.1.1`. Validator từ chối cây sai.
- **Phạm vi ảnh hưởng**: Mọi máy cài combo `only-one-setup`.

### Reproduction (Tái hiện lỗi)
- **Điều kiện kích hoạt**: Cài MCP mẫu, rồi chạy doctor với `antigravity,claude`.
- **Red Test**: 17 ca hỏng, 10 ca khóa hành vi cũ đạt.
- **Lệnh chạy**: `npx vitest run test/commands/doctor/doctor-multi-tool.test.ts test/constants/version.test.ts test/core/mcp/registry.test.ts test/core/hook/task-doc-validator.test.ts`.

### Evidence (Bằng chứng thực nghiệm)
Kết quả gửi `initialize` thật tới từng server, dùng thông tin đăng nhập giả:

| Server | Kết quả |
| :--- | :--- |
| `@modelcontextprotocol/server-fetch` | npm E404 |
| `@yikizi/tavily-mcp` | npm E404 |
| `@modelcontextprotocol/server-postgres` + `PG_CONNECTION_STRING` | Thoát mã 1: đòi URL qua tham số dòng lệnh |
| `@modelcontextprotocol/server-postgres` + URL qua tham số | Kết nối được, nhưng npm ghi "Archived and unmaintained" |
| `@bytebase/dbhub` + `DSN` | Đọc được `DSN` và thử kết nối tới địa chỉ giả (`ECONNREFUSED`) |
| `@playwright/mcp --isolated` | Kết nối được |
| `@modelcontextprotocol/server-github`, token trống | Kết nối được, nhưng npm ghi "Archived and unmaintained" |

- **Vị trí lỗi**: `assets/agents/mcps/index.ts`, `src/core/doctor/security-audit.ts`, `step-1-run-checks.ts`, `src/constants/version.ts`, `task-doc-validator.mjs`.

### Root Cause (Nguyên nhân gốc rễ)
- **MCP**: Manifest không được đối chiếu với package thật. Test lại khóa chính các giá trị sai.
- **Doctor**: Code dùng `find`, nên dừng ở công cụ đầu tiên có asset. MCP chỉ được so theo tên. Quét secret bỏ qua cấu hình MCP trong home. Danh sách hook ghi cứng 16 id, thiếu `pre:validate-task-doc`.
- **Version**: `VERSION` là hằng số ghi cứng. Không script phát hành nào cập nhật nó.
- **Cây thư mục**: Validator chỉ kiểm tra tiêu đề, không đọc nội dung cây. Mẫu `plan.md` không có ví dụ. Skill `only-one-debug` lại ghi sai vị trí của cây (Section 2).
- **Ràng buộc bị vi phạm**: Một nguồn sự thật cho phiên bản, hook và cấu hình MCP.

### Hypotheses Rejected (Giả thuyết đã bác bỏ)
- "`postgres` chỉ thiếu chuỗi kết nối": sai. Server vẫn thoát mã 1 khi đã có `PG_CONNECTION_STRING`.

### Fix Constraints (Ràng buộc khi vá lỗi)
- Không in giá trị secret. Doctor chỉ đọc file và không gọi mạng.
- `dbhub` có thể ghi dữ liệu, khác server cũ chỉ đọc. README phải yêu cầu tài khoản database chỉ đọc.
- Giữ `@modelcontextprotocol/server-github` trong bản vá này. Server chính thức cần kiểu cấu hình HTTP mà manifest chưa hỗ trợ.
- Token trong home là cảnh báo (`required: false`), vì Antigravity không có tài liệu hỗ trợ `${VAR}`.
- Không tự sửa hoặc xóa server trong cấu hình home của người dùng.
- Luật cây thư mục chấp nhận nhãn đứng trước hoặc sau tên file, vì tài liệu cũ dùng cả hai kiểu.
- Ngoài phạm vi: `.agents/AGENTS.md` (mục 9) và các số đếm hook, sub-agent cũ trong `README.md` gốc.

### Defect Call Trace / State Divergence Flow
```mermaid
sequenceDiagram
    participant User as Người dùng
    participant Doctor as Doctor
    participant Agy as Cấu hình Antigravity
    participant Claude as Cấu hình Claude
    User->>Doctor: doctor --editor antigravity,claude
    Doctor->>Agy: Đọc tên các MCP server
    Agy-->>Doctor: Đủ 5 tên
    Note over Doctor,Agy: Bỏ qua token, biến trống và đường dẫn sai
    Doctor--xClaude: Không đọc
    Doctor-->>User: Báo tất cả MCP đều đạt
```

### Directory Structure Changes
```text
only-one-cli/
├── assets/
│   └── agents/
│       ├── combos/
│       │   └── [MODIFY] index.ts                       # Bỏ fetch và tavily khỏi combo
│       ├── hooks/
│       │   ├── [MODIFY] hooks.metadata.json            # Tăng phiên bản hook
│       │   └── lib/
│       │       └── [MODIFY] task-doc-validator.mjs     # Kiểm tra cây thư mục
│       ├── mcps/
│       │   ├── [MODIFY] index.ts                       # Còn 3 MCP mẫu chạy được
│       │   └── [MODIFY] README.md                      # Cập nhật bảng và cách dùng
│       └── skills/
│           ├── [MODIFY] index.ts                       # Tăng phiên bản 3 skill
│           ├── only-one-debug/
│           │   └── [MODIFY] SKILL.md                   # Quy tắc viết cây
│           ├── only-one-doctor/
│           │   └── [MODIFY] SKILL.md                   # Thêm nhóm MCP, sửa hướng dẫn token
│           └── only-one-plan/
│               └── assets/
│                   └── [MODIFY] plan-template.md       # Thêm cây mẫu
├── only-one/
│   ├── [MODIFY] INDEX.md                               # Cập nhật danh sách MCP
│   ├── archives/
│   │   └── [MODIFY] mcp-registry-and-servers.md        # Ghi quyết định mới
│   └── rules/
│       └── [MODIFY] cli.md                             # CLI-003 dùng --isolated
├── src/
│   ├── commands/
│   │   └── doctor/
│   │       ├── [MODIFY] command.ts                     # Bỏ số hook ghi cứng
│   │       └── actions/
│   │           └── [MODIFY] step-1-run-checks.ts       # Kiểm tra từng công cụ
│   ├── constants/
│   │   └── [MODIFY] version.ts                         # Đọc phiên bản từ package.json
│   └── core/
│       └── doctor/
│           ├── [NEW]    agent-tools.ts                 # Đường dẫn asset theo công cụ
│           ├── [NEW]    mcp-health.ts                  # Kiểm tra cấu hình và token MCP
│           └── [MODIFY] security-audit.ts              # Hook, subagent, skill theo công cụ
├── test/
│   ├── commands/
│   │   ├── doctor/
│   │   │   ├── [NEW]    doctor-multi-tool.test.ts      # Red test cho doctor
│   │   │   └── [MODIFY] doctor-security-health.test.ts # Truyền công cụ và home tạm
│   │   └── setup/
│   │       └── [MODIFY] setup-multi-tool.test.ts       # Đổi server mẫu sang github
│   ├── constants/
│   │   └── [NEW]    version.test.ts                    # Red test cho version
│   └── core/
│       ├── [MODIFY] combo.test.ts                      # Khóa đúng 3 MCP
│       ├── hook/
│       │   └── [MODIFY] task-doc-validator.test.ts     # Red test cho cây thư mục
│       └── mcp/
│           └── [MODIFY] registry.test.ts               # Khóa manifest mới
├── [MODIFY] BACKLOG.md                                 # Cập nhật danh sách MCP
└── [MODIFY] README.md                                  # Đổi số lượng MCP thành 3
```

## Section 2. Defect User Story & Reproduction Scenarios

### Story 1: MCP mẫu chạy được [BUGFIX]
- **User Story**: Là người dùng, tôi cài combo và muốn mọi MCP mẫu đều chạy được.
- **Actual Defect Scenario**: Cài combo xong, 3 trong 5 server không khởi động.
  - *Test trường hợp: `TC-01`, `TC-02`*
  - *Serving Files*:
    - `[TEST]` `test/core/mcp/registry.test.ts`
    - `[MODIFY]` `assets/agents/mcps/index.ts`
- **Expected Acceptance Scenario**: Combo có 3 server. `postgres` chạy sau khi điền `DSN`. `playwright-browser` chạy ngay.
  - *Serving Files*:
    - `[MODIFY]` `assets/agents/combos/index.ts`

### Story 2: Doctor kiểm tra từng công cụ [BUGFIX]
- **User Story**: Là người dùng, tôi muốn doctor chỉ rõ công cụ nào bị lỗi.
- **Actual Defect Scenario**: Token lộ và cấu hình hỏng trong home, nhưng doctor vẫn báo đạt.
  - *Test trường hợp: `TC-03` đến `TC-07`*
  - *Serving Files*:
    - `[TEST]` `test/commands/doctor/doctor-multi-tool.test.ts`
    - `[MODIFY]` `src/core/doctor/security-audit.ts`
- **Expected Acceptance Scenario**: Mỗi lỗi ghi tên công cụ và cách sửa. Token luôn được che.
  - *Serving Files*:
    - `[NEW]` `src/core/doctor/mcp-health.ts`

### Story 3: CLI in đúng phiên bản [BUGFIX]
- **User Story**: Là người dùng, tôi chạy `only-one --version` để biết bản đang dùng.
- **Actual Defect Scenario**: CLI in `1.0.3` khi package là `1.1.1`.
  - *Test trường hợp: `TC-08`*
  - *Serving Files*:
    - `[TEST]` `test/constants/version.test.ts`
- **Expected Acceptance Scenario**: Phiên bản luôn khớp `package.json`.
  - *Serving Files*:
    - `[MODIFY]` `src/constants/version.ts`

### Story 4: Cây thư mục luôn đọc được [BUGFIX]
- **User Story**: Là người dùng, tôi muốn cây thư mục trong `plan.md` và `debug.md` luôn đúng mẫu.
- **Actual Defect Scenario**: Nhãn nằm giữa đường dẫn, nhiều file chung một dòng, nhưng validator vẫn báo hợp lệ.
  - *Test trường hợp: `TC-09`*
  - *Serving Files*:
    - `[TEST]` `test/core/hook/task-doc-validator.test.ts`
- **Expected Acceptance Scenario**: Validator từ chối cây sai và chỉ rõ dòng lỗi.
  - *Serving Files*:
    - `[MODIFY]` `assets/agents/hooks/lib/task-doc-validator.mjs`

## Section 3. Test Cases & Verification Matrix

### 3.1. Defect & Invariant Traceability Matrix
| Tiêu chí Lỗi / Invariant | Mô tả Tái hiện / Ràng buộc | Test Cases / Tasks Đáp ứng | Trạng thái |
| :--- | :--- | :--- | :---: |
| **`DEF-1`** | MCP mẫu không khởi động được | `TC-01`, `TC-02`, Task 1, 2, 3, 7, 8 | 🟢 100% Phủ |
| **`DEF-2`** | Doctor bỏ sót lỗi MCP và token | `TC-03`, `TC-04`, `TC-05`, Task 5, 12, 13 | 🟢 100% Phủ |
| **`DEF-3`** | Doctor bỏ sót công cụ thiếu asset, skill lệch bản, hook thiếu | `TC-06`, `TC-07`, Task 5, 6, 10, 11, 13 | 🟢 100% Phủ |
| **`DEF-4`** | CLI in sai phiên bản | `TC-08`, Task 4, 9 | 🟢 100% Phủ |
| **`DEF-5`** | Validator bỏ qua cây thư mục sai | `TC-09`, Task 23, 24, 25, 26, 27 | 🟢 100% Phủ |

### 3.2. Test Case Specification Matrix
| Test ID | Defect Ref | Story / Module | Tên Test Case (`it / test`) | Điều kiện / Dữ liệu đầu vào | Kết quả kỳ vọng (Assertions) | Loại test | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `DEF-1` | Story 1 | `it('excludes servers whose npm package does not exist')` | Manifest thật | Đúng 3 id | Unit | `[x]` |
| `TC-02` | `DEF-1` | Story 1 | `it('reads the postgres connection string ...')`, `it('registers playwright-browser ...')` | Manifest thật | `DSN` và `--isolated` | Unit | `[x]` |
| `TC-03` | `DEF-2` | Story 2 | `it('passes MCP checks ...')`, `it('reports an MCP server ...')` | Hai cấu hình đủ, hoặc Claude thiếu `github` | 6 mục đạt, hoặc chỉ Claude lỗi | Integration | `[x]` |
| `TC-04` | `DEF-2` | Story 2 | `it('reports empty credentials ...')`, `it('reports a malformed MCP config ...')` | Biến trống, đường dẫn chết, package cũ, JSON hỏng | Mỗi lỗi một mục | Integration | `[x]` |
| `TC-05` | `DEF-2` | Story 2 | `it('finds a plaintext token ...')` | Token giả trong home | 1 cảnh báo, không lộ token | Integration | `[x]` |
| `TC-06` | `DEF-3` | Story 2 | `it('names the tool ...')`, `it('reports a global skill ...')` | Claude thiếu asset; skill bản `0.0.0` | Ghi tên Claude; báo lệch bản | Integration | `[x]` |
| `TC-07` | `DEF-3` | Story 2 | `it('compares the hooks ...')` | Claude thiếu 1 hook | Báo đúng id bị thiếu | Integration | `[x]` |
| `TC-08` | `DEF-4` | Story 3 | `it('matches the version in package.json')` | `package.json` thật | `VERSION` khớp | Unit | `[x]` |
| `TC-09` | `DEF-5` | Story 4 | `describe('directory tree')` | 2 cây đúng, 4 cây sai | Nhận cây đúng, báo rõ lỗi của cây sai | Unit | `[x]` |

### Automated Test Execution Commands
- Bằng chứng: [evidence.md](evidence.md)
- `npx vitest run test/core/hook/task-doc-validator.test.ts test/core/skill-sdlc-scripts.test.ts test/skills/validate-debug.test.ts test/skills/validateDebugWaves.test.ts test/skills/validatePlanTestingSections.test.ts test/skills/validatePlanWaves.test.ts test/skills/plan-and-debug-contracts.test.ts`
- `npx vitest run test/commands/doctor test/constants test/core/mcp test/core/combo.test.ts test/core/assets/readme-parity.test.ts test/commands/setup/setup-multi-tool.test.ts`
- `npx tsx src/index.ts --version` (kỳ vọng `1.1.1`)
- `npx tsx src/index.ts doctor --editor antigravity,claude --security --json` (kỳ vọng báo token GitHub và các MCP còn lỗi, token được che)

Lỗi có sẵn trước bản vá: ca `excludes removed 5 redundant skills ...` trong `doctor-security-health.test.ts`.

## Section 4. File Changes

### 1. `[MODIFY]` `test/core/mcp/registry.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Test hiện khóa đường dẫn `/Users/Tester/...` và đủ 5 server, nên bảo vệ chính cấu hình hỏng.
- **Target Symbols / AST Seams**: `describe(MCP Registry)`.
- **Invariants**: Vẫn loại `memory`, `clockify` và `zodinet-timesheet`.

> **Action**: Khóa 3 server, `--isolated` và biến `DSN`.

**Test checklist**
- [ ] Đã tái sử dụng fixture/helper hiện có.
- [ ] Không lặp lại thiết lập dư thừa.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- [ ] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Sửa test có sẵn vì cùng hợp đồng.
- **Rejected alternative**: Gọi npm thật trong test: chậm và phụ thuộc mạng.

```diff
--- a/test/core/mcp/registry.test.ts
+++ b/test/core/mcp/registry.test.ts
@@ -6,3 +6,3 @@
 describe('MCP Registry & Predefined Manifests', () => {
-    it('registers playwright-browser with required command and user-data-dir argument', async () => {
+    it('registers playwright-browser with an isolated profile and no machine-specific path', async () => {
         const { manifests, warnings } = await readMcpManifests();
@@ -13,9 +13,18 @@
         expect(playwright?.server.command).toBe('npx');
-        expect(playwright?.server.args).toEqual([
-            '-y',
-            '@playwright/mcp',
-            '--user-data-dir=/Users/Tester/Library/Application Support/Google/Chrome/Default',
-        ]);
+        expect(playwright?.server.args).toEqual(['-y', '@playwright/mcp', '--isolated']);
     });
 
+    it('reads the postgres connection string from an env key that the server supports', async () => {
+        const { manifests } = await readMcpManifests();
+        const postgres = manifests.find((m) => m.id === 'postgres');
+
+        expect(postgres?.server).toEqual({ command: 'npx', args: ['-y', '@bytebase/dbhub'], env: { DSN: '' } });
+    });
+
+    it('excludes servers whose npm package does not exist', async () => {
+        const { manifests } = await readMcpManifests();
+
+        expect(manifests.map((m) => m.id).sort()).toEqual(['github', 'playwright-browser', 'postgres']);
+    });
+
     it('ensures playwright-browser has a valid decimal version in assets manifest', () => {
@@ -23,3 +32,3 @@
         expect(entry).toBeDefined();
-        expect(entry?.version).toBe('0.0.1');
+        expect(entry?.version).toBe('0.0.2');
     });
@@ -36,3 +45,2 @@
         expect(manifests.find((m) => m.id === 'zodinet-timesheet')).toBeUndefined();
-        expect(manifests).toHaveLength(5);
     });
```

### 2. `[MODIFY]` `test/core/combo.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Test hiện chờ combo cài cả `fetch` và `tavily`.
- **Target Symbols / AST Seams**: `it(only-one-setup resolves ...)`.
- **Invariants**: Danh sách skill của combo giữ nguyên.

> **Action**: Khóa đúng 3 MCP bằng `toEqual`.

**Test checklist**
- [ ] Đã tái sử dụng fixture/helper hiện có.
- [ ] Không lặp lại thiết lập dư thừa.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- [ ] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: `toEqual` phát hiện server thừa; `arrayContaining` thì không.
- **Rejected alternative**: Giữ `arrayContaining`: không chặn được `tavily` quay lại.

```diff
--- a/test/core/combo.test.ts
+++ b/test/core/combo.test.ts
@@ -163,3 +163,3 @@
 
-    it('only-one-setup resolves all SDLC skills, agent-first setup/doctor skills, and 5 core MCP tools', () => {
+    it('only-one-setup resolves all SDLC skills, agent-first setup/doctor skills, and 3 core MCP tools', () => {
         const combo = COMBOS.find(({ id }) => id === 'only-one-setup');
@@ -170,3 +170,3 @@
         const plan = buildComboDependencyPlan(combo, productionRegistries);
-        expect(plan.mcps).toEqual(expect.arrayContaining(['fetch', 'tavily', 'github', 'postgres', 'playwright-browser']));
+        expect(plan.mcps).toEqual(['github', 'postgres', 'playwright-browser']);
         expect(plan.skills).toEqual(
```

### 3. `[MODIFY]` `test/commands/setup/setup-multi-tool.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Test dùng `fetch` làm mẫu, mà `fetch` sẽ bị xóa.
- **Target Symbols / AST Seams**: Các ca `--mcp`.
- **Invariants**: Vẫn kiểm tra cài cho nhiều công cụ và từ chối công cụ lạ.

> **Action**: Đổi server mẫu sang `github`.

**Test checklist**
- [ ] Đã tái sử dụng fixture/helper hiện có.
- [ ] Không lặp lại thiết lập dư thừa.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- [ ] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Chỉ đổi dữ liệu mẫu.
- **Rejected alternative**: Thêm server giả vào manifest: dư thừa.

```diff
--- a/test/commands/setup/setup-multi-tool.test.ts
+++ b/test/commands/setup/setup-multi-tool.test.ts
@@ -74,6 +74,6 @@
     it('configures an MCP server for every tool', async () => {
-        await runSetup('--mcp', 'fetch', '--tool', 'claude,cursor');
+        await runSetup('--mcp', 'github', '--tool', 'claude,cursor');
 
-        expect(await readFile(join(tempHome, '.claude.json'), 'utf-8')).toContain('"fetch"');
-        expect(await readFile(join(tempHome, '.cursor', 'mcp.json'), 'utf-8')).toContain('"fetch"');
+        expect(await readFile(join(tempHome, '.claude.json'), 'utf-8')).toContain('"github"');
+        expect(await readFile(join(tempHome, '.cursor', 'mcp.json'), 'utf-8')).toContain('"github"');
     });
@@ -84,3 +84,3 @@
         ['--rule', 'execution-terminal'],
-        ['--mcp', 'fetch'],
+        ['--mcp', 'github'],
     ])('rejects an unknown tool after a valid one for %s before writing files', async (flag, id) => {
```

### 4. `[NEW]` `test/constants/version.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: CLI in `1.0.3` trong khi `package.json` là `1.1.1`.
- **Target Symbols / AST Seams**: `describe(CLI version)`.
- **Invariants**: So với `package.json`, không ghi cứng số.

> **Action**: Thêm test so khớp phiên bản.

**Test checklist**
- [ ] Đã tái sử dụng fixture/helper hiện có.
- [ ] Không lặp lại thiết lập dư thừa.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- [ ] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Chưa có test nào cho `VERSION`.
- **Rejected alternative**: Snapshot output CLI: dễ vỡ khi tăng phiên bản.

```diff
--- /dev/null
+++ b/test/constants/version.test.ts
@@ -0,0 +1,14 @@
+import { readFileSync } from 'node:fs';
+import { resolve } from 'node:path';
+
+import { describe, expect, it } from 'vitest';
+
+import { VERSION } from '@/constants/index.js';
+
+describe('CLI version', () => {
+    it('matches the version in package.json', () => {
+        const packageJson: { version: string } = JSON.parse(readFileSync(resolve(process.cwd(), 'package.json'), 'utf-8'));
+
+        expect(VERSION).toBe(packageJson.version);
+    });
+});
```

### 5. `[NEW]` `test/commands/doctor/doctor-multi-tool.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có test nào chạy doctor cho hai công cụ cùng lúc.
- **Target Symbols / AST Seams**: `describe(doctor checks every selected tool)`.
- **Invariants**: Chỉ dùng thư mục tạm, không đọc home thật.

> **Action**: Thêm 8 ca tái hiện các điểm mù của doctor.

**Test checklist**
- [ ] Đã tái sử dụng fixture/helper hiện có.
- [ ] Không lặp lại thiết lập dư thừa.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- [ ] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Dùng cách mock `homedir` của `doctor.test.ts`.
- **Rejected alternative**: Gộp vào `doctor.test.ts`: file đó không có fixture đa công cụ.

```diff
--- /dev/null
+++ b/test/commands/doctor/doctor-multi-tool.test.ts
@@ -0,0 +1,166 @@
+import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
+import { tmpdir } from 'node:os';
+import { dirname, join } from 'node:path';
+
+import hooksMetadata from '@assets/agents/hooks/hooks.metadata.json' with { type: 'json' };
+import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
+
+import { runDoctorChecksStep } from '@/commands/doctor/actions/index.js';
+
+const mockHomedir = vi.hoisted(() => ({ value: '' }));
+
+vi.mock('node:os', async (importOriginal) => {
+    const actual = await importOriginal<typeof import('node:os')>();
+
+    return { ...actual, homedir: () => mockHomedir.value || actual.homedir() };
+});
+
+vi.mock('node:child_process', async (importOriginal) => {
+    const actual = await importOriginal<typeof import('node:child_process')>();
+
+    return { ...actual, execFileSync: vi.fn(() => '1.0.0') };
+});
+
+const FAKE_TOKEN = ['ghp', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8'].join('_');
+const HEALTHY_SERVERS = {
+    github: { command: 'npx', args: ['-y', '@modelcontextprotocol/server-github'], env: { GITHUB_PERSONAL_ACCESS_TOKEN: '${GITHUB_PAT}' } },
+    postgres: { command: 'npx', args: ['-y', '@bytebase/dbhub'], env: { DSN: '${PG_DSN}' } },
+    'playwright-browser': { command: 'npx', args: ['-y', '@playwright/mcp', '--isolated'] },
+};
+
+describe('doctor checks every selected tool', () => {
+    let root: string;
+    let home: string;
+    let cwd: string;
+
+    const write = (relativePath: string, content: unknown): void => {
+        const filePath = join(home, relativePath);
+        mkdirSync(dirname(filePath), { recursive: true });
+        writeFileSync(filePath, typeof content === 'string' ? content : JSON.stringify(content), 'utf-8');
+    };
+    const writeMcps = (antigravity: unknown, claude: unknown): void => {
+        write('.gemini/config/mcp_config.json', { mcpServers: antigravity });
+        write('.claude.json', { mcpServers: claude });
+    };
+    const runDoctor = () => runDoctorChecksStep({ cwd, targetEditorId: 'antigravity,claude' });
+
+    beforeEach(() => {
+        root = mkdtempSync(join(tmpdir(), 'only-one-doctor-multi-'));
+        home = join(root, 'home');
+        cwd = join(root, 'project');
+        mkdirSync(home);
+        mkdirSync(cwd);
+        mockHomedir.value = home;
+    });
+
+    afterEach(() => {
+        mockHomedir.value = '';
+        rmSync(root, { force: true, recursive: true });
+    });
+
+    it('passes MCP checks when every tool has a complete config', async () => {
+        writeMcps(HEALTHY_SERVERS, HEALTHY_SERVERS);
+
+        const checks = (await runDoctor()).filter((c) => c.category === 'MCP Servers');
+
+        expect(checks).toHaveLength(6);
+        expect(checks.filter((c) => !c.ok)).toEqual([]);
+    });
+
+    it('reports an MCP server that only the second tool is missing', async () => {
+        const { github: _github, ...withoutGithub } = HEALTHY_SERVERS;
+        writeMcps(HEALTHY_SERVERS, withoutGithub);
+
+        const checks = await runDoctor();
+
+        expect(checks.find((c) => c.name === 'MCP: github (Antigravity)')?.ok).toBe(true);
+        expect(checks.find((c) => c.name === 'MCP: github (Claude)')).toMatchObject({ ok: false, detail: 'Not configured' });
+    });
+
+    it('reports empty credentials, dead paths and retired packages', async () => {
+        writeMcps(
+            {
+                ...HEALTHY_SERVERS,
+                postgres: { ...HEALTHY_SERVERS.postgres, env: { DSN: '' } },
+                'playwright-browser': {
+                    command: 'npx',
+                    args: ['-y', '@playwright/mcp', `--user-data-dir=${join(root, 'gone', 'Default')}`],
+                },
+                tavily: { command: 'npx', args: ['-y', '@yikizi/tavily-mcp'] },
+            },
+            HEALTHY_SERVERS,
+        );
+
+        const failed = (await runDoctor()).filter((c) => c.category === 'MCP Servers' && !c.ok);
+        const details = Object.fromEntries(failed.map((c) => [c.name, c.detail]));
+
+        expect(Object.keys(details)).toHaveLength(3);
+        expect(details['MCP: postgres (Antigravity)']).toContain('DSN');
+        expect(details['MCP: playwright-browser (Antigravity)']).toContain('--user-data-dir');
+        expect(details['MCP: tavily (Antigravity)']).toContain('@yikizi/tavily-mcp');
+    });
+
+    it('reports a malformed MCP config instead of hiding it', async () => {
+        writeMcps(HEALTHY_SERVERS, HEALTHY_SERVERS);
+        write('.claude.json', '{ broken');
+
+        const checks = await runDoctor();
+
+        expect(checks.find((c) => c.name === 'MCP config (Claude)')?.ok).toBe(false);
+    });
+
+    it('finds a plaintext token in a home MCP config and redacts it', async () => {
+        writeMcps(
+            { ...HEALTHY_SERVERS, github: { ...HEALTHY_SERVERS.github, env: { GITHUB_PERSONAL_ACCESS_TOKEN: FAKE_TOKEN } } },
+            HEALTHY_SERVERS,
+        );
+
+        const checks = await runDoctor();
+        const leaks = checks.filter((c) => c.category === 'Security Audit' && !c.ok);
+
+        expect(leaks).toHaveLength(1);
+        expect(leaks[0]).toMatchObject({ required: false });
+        expect(leaks[0].detail).toContain('mcp_config.json (github)');
+        expect(JSON.stringify(checks)).not.toContain(FAKE_TOKEN);
+    });
+
+    it('names the tool that is missing a skill, a rule or a subagent', async () => {
+        write('.gemini/config/skills/only-one-apply/SKILL.md', '---\nname: only-one-apply\n---\n');
+        write('.gemini/config/rules/03-execution-terminal.md', '# Rule');
+
+        const checks = await runDoctor();
+
+        expect(checks.find((c) => c.name === 'skill: only-one-apply')).toMatchObject({ ok: false, detail: 'Missing in Claude' });
+        expect(checks.find((c) => c.name === 'rule: execution-terminal')).toMatchObject({ ok: false, detail: 'Missing in Claude' });
+        expect(checks.filter((c) => c.category === 'Sub-agents Health').map((c) => c.name)).toEqual([
+            expect.stringContaining('(Antigravity)'),
+            expect.stringContaining('(Claude)'),
+        ]);
+    });
+
+    it('reports a global skill whose installed version is not the CLI version', async () => {
+        write('.claude/skills/only-one-apply/SKILL.md', '---\nname: only-one-apply\n---\n');
+        write('.only-one/installed.json', { schemaVersion: 1, installed: { skills: { 'only-one-apply': { version: '0.0.0' } } } });
+
+        const drift = (await runDoctor()).find((c) => c.name === 'skill: only-one-apply (global)');
+
+        expect(drift?.ok).toBe(false);
+        expect(drift?.detail).toContain('0.0.0');
+    });
+
+    it('compares the hooks of every tool with the packaged hook list', async () => {
+        const hookFiles = ['pre-tool-dispatcher.mjs', 'post-stop-dispatcher.mjs', 'lib/session-memory.mjs'];
+
+        for (const hooksDir of ['.gemini/config/hooks', '.claude/hooks']) {
+            for (const file of hookFiles) write(`${hooksDir}/${file}`, '');
+        }
+
+        write('.gemini/config/hooks/hooks.metadata.json', hooksMetadata);
+        write('.claude/hooks/hooks.metadata.json', { hooks: hooksMetadata.hooks.filter(({ id }) => id !== 'pre:validate-task-doc') });
+
+        const checks = (await runDoctor()).filter((c) => c.name.startsWith('hooks: canonical hook IDs'));
+
+        expect(checks.find((c) => c.name.includes('Antigravity'))?.ok).toBe(true);
+        expect(checks.find((c) => c.name.includes('Claude'))).toMatchObject({ ok: false, detail: 'Missing IDs: pre:validate-task-doc' });
+    });
+});
```

### 6. `[MODIFY]` `test/commands/doctor/doctor-security-health.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Các hàm health check sẽ nhận danh sách công cụ. Import `@src/index.js` cũng đang vi phạm ESLint.
- **Target Symbols / AST Seams**: Lời gọi `run*HealthChecks`.
- **Invariants**: Mọi assertion cũ giữ nguyên.

> **Action**: Truyền công cụ và home tạm; sửa import.

**Test checklist**
- [ ] Đã tái sử dụng fixture/helper hiện có.
- [ ] Không lặp lại thiết lập dư thừa.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- [ ] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Sửa lời gọi, không viết lại ca test.
- **Rejected alternative**: Giữ chữ ký cũ: hàm tiếp tục bỏ sót công cụ.

```diff
--- a/test/commands/doctor/doctor-security-health.test.ts
+++ b/test/commands/doctor/doctor-security-health.test.ts
@@ -7,5 +7,5 @@
 import { VS_LIBRARY } from '@assets/vs/index.js';
-import { createProgram } from '@src/index.js';
 import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
 
+import { resolveAgentTools } from '@/core/doctor/agent-tools.js';
 import {
@@ -17,2 +17,3 @@
 } from '@/core/doctor/security-audit.js';
+import { createProgram } from '@/index.js';
 
@@ -64,3 +65,3 @@
 
-        const skillChecks = await runSkillsHealthChecks(tempDir);
+        const skillChecks = await runSkillsHealthChecks(tempDir, tempDir);
         const ideaCheck = skillChecks.find((c) => c.name === 'skill: only-one-idea');
@@ -72,3 +73,3 @@
 
-        const hookChecks = await runHooksHealthChecks(tempDir);
+        const hookChecks = await runHooksHealthChecks(tempDir, resolveAgentTools(['antigravity']), tempDir);
         expect(hookChecks.some((c) => c.category === 'Hooks Health')).toBe(true);
@@ -108,3 +109,3 @@
 
-        const checks = await runSubagentsHealthChecks(tempDir, fakeHome);
+        const checks = await runSubagentsHealthChecks(tempDir, resolveAgentTools(['antigravity']), fakeHome);
         expect(checks).toHaveLength(1);
```

### 7. `[MODIFY]` `assets/agents/mcps/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 1.
- **Context**: Manifest chứa 2 package không tồn tại, 1 đường dẫn của máy khác và 1 biến không được đọc.
- **Target Symbols / AST Seams**: `MCPS`.
- **Invariants**: Mọi giá trị `env` để trống; `github` không đổi.

> **Action**: Xóa `fetch`, `tavily`; sửa `playwright-browser`, `postgres`.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: `--isolated` và `DSN` đều có sẵn trong package.
- **Rejected alternative**: Tự dò profile Chrome theo hệ điều hành: phức tạp và vẫn dễ bị khóa profile.

```diff
--- a/assets/agents/mcps/index.ts
+++ b/assets/agents/mcps/index.ts
@@ -4,10 +4,2 @@
     {
-        id: 'fetch',
-        version: '0.0.1',
-        server: {
-            command: 'npx',
-            args: ['-y', '@modelcontextprotocol/server-fetch'],
-        },
-    },
-    {
         id: 'github',
@@ -24,10 +16,6 @@
         id: 'playwright-browser',
-        version: '0.0.1',
+        version: '0.0.2',
         server: {
             command: 'npx',
-            args: [
-                '-y',
-                '@playwright/mcp',
-                '--user-data-dir=/Users/Tester/Library/Application Support/Google/Chrome/Default',
-            ],
+            args: ['-y', '@playwright/mcp', '--isolated'],
         },
@@ -36,8 +24,8 @@
         id: 'postgres',
-        version: '0.0.1',
+        version: '0.0.2',
         server: {
             command: 'npx',
-            args: ['-y', '@modelcontextprotocol/server-postgres'],
+            args: ['-y', '@bytebase/dbhub'],
             env: {
-                PG_CONNECTION_STRING: '',
+                DSN: '',
             },
@@ -45,13 +33,2 @@
     },
-    {
-        id: 'tavily',
-        version: '0.0.1',
-        server: {
-            command: 'npx',
-            args: ['-y', '@yikizi/tavily-mcp'],
-            env: {
-                TAVILY_API_KEY: '',
-            },
-        },
-    },
 ];
```

### 8. `[MODIFY]` `assets/agents/combos/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 2., ### 7.
- **Context**: Combo trỏ tới 2 server sẽ bị xóa.
- **Target Symbols / AST Seams**: `COMBOS[only-one-setup].mcps`.
- **Invariants**: Các asset khác của combo giữ nguyên.

> **Action**: Bỏ 2 id và tăng phiên bản.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Sửa đúng một mảng.
- **Rejected alternative**: Không có.

```diff
--- a/assets/agents/combos/index.ts
+++ b/assets/agents/combos/index.ts
@@ -28,3 +28,3 @@
         id: 'only-one-setup',
-        version: '0.0.30',
+        version: '0.0.31',
         name: 'Only One Universal Setup',
@@ -34,3 +34,3 @@
         supportedAgents: ['antigravity', 'cursor', 'claude', 'codex'],
-        mcps: ['fetch', 'tavily', 'github', 'postgres', 'playwright-browser'],
+        mcps: ['github', 'postgres', 'playwright-browser'],
         packages: ['doubt-driven-development'],
```

### 9. `[MODIFY]` `src/constants/version.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 4.
- **Context**: `VERSION` ghi cứng và không script nào cập nhật nó.
- **Target Symbols / AST Seams**: `VERSION`.
- **Invariants**: Vẫn export `VERSION: string`.

> **Action**: Đọc phiên bản từ `package.json`.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng lại `resolvePackageRoot`.
- **Rejected alternative**: Sửa số thành `1.1.1`: sẽ lệch lại ở lần phát hành sau.

```diff
--- a/src/constants/version.ts
+++ b/src/constants/version.ts
@@ -1 +1,8 @@
-export const VERSION = '1.0.3';
+import { readFileSync } from 'node:fs';
+import { join } from 'node:path';
+
+import { resolvePackageRoot } from '@/core/runtime/package-root.js';
+
+const packageJson: { version: string } = JSON.parse(readFileSync(join(resolvePackageRoot(import.meta.url), 'package.json'), 'utf-8'));
+
+export const VERSION = packageJson.version;
```

### 10. `[NEW]` `src/core/doctor/agent-tools.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 5.
- **Context**: Doctor coi một công cụ có asset là đủ cho mọi công cụ.
- **Target Symbols / AST Seams**: `resolveAgentTools`, `locateAsset`.
- **Invariants**: Bản trong `.agents` của dự án vẫn dùng chung cho mọi công cụ.

> **Action**: Tạo bảng đường dẫn và hàm định vị theo công cụ.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng chung cho skill, rule, hook và subagent.
- **Rejected alternative**: Lặp danh sách thư mục ở từng check như hiện tại.

```diff
--- /dev/null
+++ b/src/core/doctor/agent-tools.ts
@@ -0,0 +1,38 @@
+import { existsSync } from 'node:fs';
+import { join } from 'node:path';
+
+export interface AgentTool {
+    id: string;
+    name: string;
+    homePath: string;
+    projectHooksPath: string;
+}
+
+export interface AssetLocation {
+    detail: string;
+    exists: boolean;
+}
+
+const AGENT_TOOLS: readonly AgentTool[] = [
+    { id: 'antigravity', name: 'Antigravity', homePath: join('.gemini', 'config'), projectHooksPath: join('.gemini', 'hooks') },
+    { id: 'claude', name: 'Claude', homePath: '.claude', projectHooksPath: join('.claude', 'hooks') },
+    { id: 'cursor', name: 'Cursor', homePath: '.cursor', projectHooksPath: join('.cursor', 'hooks') },
+];
+
+export const resolveAgentTools = (selectedIds: string[]): AgentTool[] =>
+    AGENT_TOOLS.filter((tool) => selectedIds.includes('all') || selectedIds.includes(tool.id));
+
+/**
+ * Describes where an asset is installed. A project copy serves every tool; otherwise each tool needs its own copy.
+ */
+export const locateAsset = (cwd: string, homeDir: string, tools: AgentTool[], assetPath: string): AssetLocation => {
+    if (existsSync(join(cwd, '.agents', assetPath))) return { exists: true, detail: 'Present in .agents' };
+
+    const missingNames = tools.filter((tool) => !existsSync(join(homeDir, tool.homePath, assetPath))).map((tool) => tool.name);
+
+    if (tools.length === 0) return { exists: false, detail: 'Missing' };
+
+    if (missingNames.length > 0) return { exists: false, detail: `Missing in ${missingNames.join(', ')}` };
+
+    return { exists: true, detail: `Present in ${tools.map((tool) => tool.name).join(', ')}` };
+};
```

### 11. `[MODIFY]` `src/core/doctor/security-audit.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 5., ### 6., ### 10.
- **Context**: Danh sách hook ghi cứng thiếu `pre:validate-task-doc`; hook và subagent chỉ cần có ở một công cụ.
- **Target Symbols / AST Seams**: `runHooksHealthChecks`, `runSubagentsHealthChecks`, `runSkillsHealthChecks`, `findSecrets`.
- **Invariants**: Không in giá trị secret; quét file dự án giữ nguyên hành vi.

> **Action**: Kiểm tra từng công cụ và đọc danh sách hook từ metadata.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng lại `resolvePackageRoot` và lockfile.
- **Rejected alternative**: Thêm hook thứ 17 vào mảng ghi cứng: sẽ lệch lần nữa.

```diff
--- a/src/core/doctor/security-audit.ts
+++ b/src/core/doctor/security-audit.ts
@@ -9,24 +9,12 @@
 import { readInstalledLockfile } from '@/core/assets/lockfile.js';
+import { resolvePackageRoot } from '@/core/runtime/package-root.js';
 
 import { lintArchiveGraph } from '../../../assets/agents/skills/only-one-clean/scripts/auto-archive.js';
+import type { AgentTool } from './agent-tools.js';
 import type { CheckResult } from './checks.js';
 
-const EXPECTED_HOOK_IDS = [
-    'pre:no-secrets',
-    'pre:protect-configs',
-    'pre:block-heavy-planning',
-    'pre:pre-commit-quality',
-    'pre:destructive-shell',
-    'pre:ide-buffer-shield',
-    'pre:gateguard-read-before-edit',
-    'pre:doc-file-warning',
-    'pre:mcp-health-check',
-    'post:session-state-tracker',
-    'post:mcp-failure-tracker',
-    'stop:batch-format-typecheck',
-    'stop:check-console-log',
-    'pre:strategic-compact',
-    'precompact:save-checkpoint',
-    'session:start-hydrate',
-];
+export interface SecretMatch {
+    label: string;
+    redacted: string;
+}
 
@@ -46,3 +34,13 @@
 
-export async function runSkillsHealthChecks(cwd: string): Promise<CheckResult[]> {
+export function findSecrets(text: string): SecretMatch[] {
+    if (PLACEHOLDER_RE.test(text)) return [];
+
+    return SECRET_PATTERNS.flatMap(({ label, regex }) => {
+        regex.lastIndex = 0;
+        const match = regex.exec(text);
+        return match ? [{ label, redacted: redactToken(match[0]) }] : [];
+    });
+}
+
+export async function runSkillsHealthChecks(cwd: string, homeDir: string = homedir()): Promise<CheckResult[]> {
     const results: CheckResult[] = [];
@@ -91,15 +89,8 @@
 
-    return results;
-}
+    const globalLock = await readInstalledLockfile(homeDir, true);
 
-export async function runHooksHealthChecks(cwd: string): Promise<CheckResult[]> {
-    const results: CheckResult[] = [];
-    const candidates = [
-        join(cwd, '.gemini', 'hooks'),
-        join(cwd, '.claude', 'hooks'),
-        join(homedir(), '.gemini', 'config', 'hooks'),
-        join(homedir(), '.claude', 'hooks'),
-    ];
-    const activeHooksDir = candidates.find((dir) => existsSync(join(dir, 'hooks.metadata.json')));
-    if (!activeHooksDir) {
+    for (const skill of SKILLS) {
+        const installedVersion = globalLock.installed.skills?.[skill.name]?.version;
+        if (!installedVersion || installedVersion === skill.version) continue;
+
         results.push({
@@ -107,44 +98,71 @@
             required: false,
-            category: 'Hooks Health',
-            name: 'hooks: runtime engine',
-            detail: 'Not installed in workspace or global IDE config',
-            remediation: 'Run only-one setup --combo only-one-setup --global',
+            category: 'Agent Skills',
+            name: `skill: ${skill.name} (global)`,
+            remediation: 'Run only-one setup --update --global to sync latest skill versions',
+            detail: `Version drift (installed ${installedVersion} vs registry ${skill.version})`,
         });
-
-        return results;
     }
 
-    const requiredFiles = ['pre-tool-dispatcher.mjs', 'post-stop-dispatcher.mjs', 'lib/session-memory.mjs', 'hooks.metadata.json'];
-    const missingFiles = requiredFiles.filter((f) => !existsSync(join(activeHooksDir, f)));
-    results.push({
-        required: false,
-        category: 'Hooks Health',
-        ok: missingFiles.length === 0,
-        name: 'hooks: core dispatchers',
-        remediation: missingFiles.length === 0 ? undefined : 'Run only-one setup --combo only-one-setup --force',
-        detail: missingFiles.length === 0 ? `All 4 runtime files present in ${activeHooksDir}` : `Missing: ${missingFiles.join(', ')}`,
-    });
+    return results;
+}
 
-    try {
-        const raw = await readFile(join(activeHooksDir, 'hooks.metadata.json'), 'utf-8');
-        const meta: { hooks?: Array<{ id: string }> } = JSON.parse(raw);
-        const presentIds = new Set((meta.hooks ?? []).map((h) => h.id));
-        const missingIds = EXPECTED_HOOK_IDS.filter((id) => !presentIds.has(id));
-        results.push({
-            required: false,
-            category: 'Hooks Health',
-            ok: missingIds.length === 0,
-            name: 'hooks: 16 canonical hook IDs',
-            remediation: missingIds.length === 0 ? undefined : 'Run only-one setup --update --force to refresh hooks',
-            detail: missingIds.length === 0 ? '16/16 canonical hooks registered' : `Missing IDs: ${missingIds.join(', ')}`,
-        });
-    } catch {
+async function readHookIds(hooksDir: string): Promise<string[]> {
+    const meta: { hooks?: Array<{ id: string }> } = JSON.parse(await readFile(join(hooksDir, 'hooks.metadata.json'), 'utf-8'));
+    return (meta.hooks ?? []).map((hook) => hook.id);
+}
+
+export async function runHooksHealthChecks(cwd: string, tools: AgentTool[], homeDir: string = homedir()): Promise<CheckResult[]> {
+    const results: CheckResult[] = [];
+    const expectedIds = await readHookIds(join(resolvePackageRoot(import.meta.url), 'assets', 'agents', 'hooks'));
+
+    for (const tool of tools) {
+        const candidates = [join(cwd, tool.projectHooksPath), join(homeDir, tool.homePath, 'hooks')];
+        const activeHooksDir = candidates.find((dir) => existsSync(join(dir, 'hooks.metadata.json')));
+        if (!activeHooksDir) {
+            results.push({
+                ok: false,
+                required: false,
+                category: 'Hooks Health',
+                name: `hooks: runtime engine (${tool.name})`,
+                detail: 'Not installed in workspace or global IDE config',
+                remediation: `Run only-one setup --combo only-one-setup --tool ${tool.id} --global`,
+            });
+            continue;
+        }
+
+        const requiredFiles = ['pre-tool-dispatcher.mjs', 'post-stop-dispatcher.mjs', 'lib/session-memory.mjs', 'hooks.metadata.json'];
+        const missingFiles = requiredFiles.filter((f) => !existsSync(join(activeHooksDir, f)));
         results.push({
-            ok: false,
             required: false,
             category: 'Hooks Health',
-            name: 'hooks: metadata JSON',
-            detail: 'Malformed hooks.metadata.json',
-            remediation: 'Run only-one setup --combo only-one-setup --force',
+            ok: missingFiles.length === 0,
+            name: `hooks: core dispatchers (${tool.name})`,
+            remediation: missingFiles.length === 0 ? undefined : 'Run only-one setup --combo only-one-setup --force',
+            detail: missingFiles.length === 0 ? `All 4 runtime files present in ${activeHooksDir}` : `Missing: ${missingFiles.join(', ')}`,
         });
+
+        try {
+            const presentIds = new Set(await readHookIds(activeHooksDir));
+            const missingIds = expectedIds.filter((id) => !presentIds.has(id));
+            results.push({
+                required: false,
+                category: 'Hooks Health',
+                ok: missingIds.length === 0,
+                name: `hooks: canonical hook IDs (${tool.name})`,
+                remediation: missingIds.length === 0 ? undefined : 'Run only-one setup --update --force to refresh hooks',
+                detail:
+                    missingIds.length === 0
+                        ? `${expectedIds.length}/${expectedIds.length} canonical hooks registered`
+                        : `Missing IDs: ${missingIds.join(', ')}`,
+            });
+        } catch {
+            results.push({
+                ok: false,
+                required: false,
+                category: 'Hooks Health',
+                name: `hooks: metadata JSON (${tool.name})`,
+                detail: 'Malformed hooks.metadata.json',
+                remediation: 'Run only-one setup --combo only-one-setup --force',
+            });
+        }
     }
@@ -154,14 +172,12 @@
 
-export async function runSubagentsHealthChecks(cwd: string, homeDir: string = homedir()): Promise<CheckResult[]> {
-    const dirs = [
-        join(cwd, '.agents', 'agents'),
-        join(cwd, '.agents', 'subagents'),
-        join(homeDir, '.gemini', 'config', 'agents'),
-        join(homeDir, '.gemini', 'config', 'subagents'),
-        join(homeDir, '.claude', 'agents'),
-        join(homeDir, '.cursor', 'agents'),
-    ];
-    const missing = SUBAGENTS.filter((s) => !dirs.some((d) => existsSync(join(d, s.sourceFile))));
-    return [
-        {
+export async function runSubagentsHealthChecks(cwd: string, tools: AgentTool[], homeDir: string = homedir()): Promise<CheckResult[]> {
+    return tools.map((tool) => {
+        const dirs = [
+            join(cwd, '.agents', 'agents'),
+            join(cwd, '.agents', 'subagents'),
+            join(homeDir, tool.homePath, 'agents'),
+            join(homeDir, tool.homePath, 'subagents'),
+        ];
+        const missing = SUBAGENTS.filter((s) => !dirs.some((d) => existsSync(join(d, s.sourceFile))));
+        return {
             required: false,
@@ -169,8 +185,8 @@
             category: 'Sub-agents Health',
-            name: `subagents: ${SUBAGENTS.length} canonical agents`,
-            remediation: missing.length === 0 ? undefined : 'Run only-one setup --combo only-one-setup --global',
+            name: `subagents: ${SUBAGENTS.length} canonical agents (${tool.name})`,
+            remediation: missing.length === 0 ? undefined : `Run only-one setup --combo only-one-setup --tool ${tool.id} --global`,
             detail:
                 missing.length === 0 ? `All ${SUBAGENTS.length} subagents available` : `Missing: ${missing.map((m) => m.id).join(', ')}`,
-        },
-    ];
+        };
+    });
 }
@@ -224,10 +240,3 @@
         for (let i = 0; i < lines.length; i += 1) {
-            const line = lines[i];
-            if (PLACEHOLDER_RE.test(line)) continue;
-
-            for (const pattern of SECRET_PATTERNS) {
-                pattern.regex.lastIndex = 0;
-                const match = pattern.regex.exec(line);
-                if (!match) continue;
-
+            for (const { label, redacted } of findSecrets(lines[i])) {
                 leaksFound += 1;
@@ -237,4 +246,4 @@
                     category: 'Security Audit',
-                    name: `secret-scan: ${pattern.label}`,
-                    detail: `Potential leak (${redactToken(match[0])}) at ${filePath}:${i + 1}`,
+                    name: `secret-scan: ${label}`,
+                    detail: `Potential leak (${redacted}) at ${filePath}:${i + 1}`,
                     remediation: 'Replace plaintext secret with an environment variable reference (e.g. ${ENV_VAR})',
```

### 12. `[NEW]` `src/core/doctor/mcp-health.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 5., ### 7., ### 11.
- **Context**: Doctor chỉ xem tên server của công cụ đầu tiên và không quét token trong home.
- **Target Symbols / AST Seams**: `runMcpHealthChecks`.
- **Invariants**: Chỉ đọc file; không gọi mạng; không in giá trị `env`.

> **Action**: Kiểm tra cấu hình và secret MCP theo từng công cụ.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Dùng lại adapter, `getMcpCredentialKeys` và `findSecrets`.
- **Rejected alternative**: Chạy thử từng server: chậm và cần thông tin đăng nhập.

```diff
--- /dev/null
+++ b/src/core/doctor/mcp-health.ts
@@ -0,0 +1,126 @@
+import { existsSync } from 'node:fs';
+import { readFile } from 'node:fs/promises';
+import { dirname, isAbsolute, join } from 'node:path';
+
+import { MCPS } from '@assets/mcps/index.js';
+
+import { findMcpIdeAdapter, type McpIdeAdapter, mcpIdeAdapters } from '@/core/mcp/index.js';
+import { getMcpCredentialKeys } from '@/core/mcp/merge.js';
+import { isRecord } from '@/utils/index.js';
+
+import type { CheckResult } from './checks.js';
+import { findSecrets } from './security-audit.js';
+
+const RETIRED_PACKAGES = ['@modelcontextprotocol/server-fetch', '@modelcontextprotocol/server-postgres', '@yikizi/tavily-mcp'];
+const USER_DATA_DIR_FLAG = '--user-data-dir=';
+
+function collectStrings(value: unknown): string[] {
+    if (typeof value === 'string') return [value];
+
+    if (Array.isArray(value)) return value.flatMap(collectStrings);
+
+    return isRecord(value) ? Object.values(value).flatMap(collectStrings) : [];
+}
+
+function findServerIssues(server: unknown, credentialKeys: string[]): string[] {
+    const config = isRecord(server) ? server : {};
+    const env = isRecord(config.env) ? config.env : {};
+    const args = collectStrings(config.args);
+    const issues = credentialKeys.filter((key) => !env[key]).map((key) => `Empty credential: ${key}`);
+
+    for (const arg of args) {
+        if (RETIRED_PACKAGES.includes(arg)) issues.push(`Retired package: ${arg}`);
+
+        const profilePath = arg.startsWith(USER_DATA_DIR_FLAG) ? arg.slice(USER_DATA_DIR_FLAG.length) : '';
+        if (isAbsolute(profilePath) && !existsSync(dirname(profilePath))) issues.push(`Path of ${USER_DATA_DIR_FLAG} does not exist`);
+    }
+
+    return issues;
+}
+
+async function readProjectServers(cwd: string): Promise<Record<string, unknown>> {
+    try {
+        const parsed: unknown = JSON.parse(await readFile(join(cwd, 'mcp.json'), 'utf-8'));
+        return isRecord(parsed) && isRecord(parsed.mcpServers) ? parsed.mcpServers : {};
+    } catch {
+        return {};
+    }
+}
+
+function checkServers(adapter: McpIdeAdapter, servers: Record<string, unknown>): CheckResult[] {
+    const results: CheckResult[] = [];
+    const manifests = new Map(MCPS.map((manifest) => [manifest.id, manifest]));
+
+    for (const id of new Set([...manifests.keys(), ...Object.keys(servers)])) {
+        const manifest = manifests.get(id);
+        const isConfigured = id in servers;
+        const issues = isConfigured ? findServerIssues(servers[id], manifest ? getMcpCredentialKeys(manifest) : []) : ['Not configured'];
+        if (!manifest && issues.length === 0) continue;
+
+        results.push({
+            required: false,
+            ok: issues.length === 0,
+            category: 'MCP Servers',
+            name: `MCP: ${id} (${adapter.name})`,
+            detail: issues.length === 0 ? 'Configured' : issues.join('; '),
+            remediation:
+                issues.length === 0
+                    ? undefined
+                    : isConfigured
+                      ? `Edit or remove '${id}' in the ${adapter.name} MCP config`
+                      : `Run only-one setup --mcp ${id} --tool ${adapter.id}`,
+        });
+    }
+
+    return results;
+}
+
+function checkServerSecrets(configPath: string, servers: Record<string, unknown>): CheckResult[] {
+    return Object.entries(servers).flatMap(([id, server]) =>
+        collectStrings(server)
+            .flatMap(findSecrets)
+            .map(({ label, redacted }) => ({
+                ok: false,
+                required: false,
+                category: 'Security Audit',
+                name: `secret-scan: ${label}`,
+                detail: `Potential leak (${redacted}) at ${configPath} (${id})`,
+                remediation: 'Rotate the token, limit its permissions, and use an environment variable where the tool supports it',
+            })),
+    );
+}
+
+export async function runMcpHealthChecks(
+    cwd: string,
+    selectedIds: string[],
+    homeDir: string,
+    includeSecrets: boolean,
+): Promise<CheckResult[]> {
+    const results: CheckResult[] = [];
+    const selected = selectedIds.includes('all')
+        ? [...mcpIdeAdapters]
+        : selectedIds.map(findMcpIdeAdapter).filter((adapter): adapter is McpIdeAdapter => Boolean(adapter));
+
+    for (const adapter of selected) {
+        try {
+            const configPath = adapter.getConfigPath(homeDir, process.platform);
+            const config = existsSync(configPath) ? adapter.codec.parse(await readFile(configPath, 'utf-8'), configPath) : {};
+            const homeServers = adapter.getMcpServers(config);
+            const servers = Object.keys(homeServers).length > 0 ? homeServers : await readProjectServers(cwd);
+            results.push(...checkServers(adapter, servers));
+
+            if (includeSecrets) results.push(...checkServerSecrets(configPath, homeServers));
+        } catch {
+            results.push({
+                ok: false,
+                required: false,
+                category: 'MCP Servers',
+                name: `MCP config (${adapter.name})`,
+                detail: 'Cannot read or parse the MCP config',
+                remediation: `Fix the ${adapter.name} MCP config syntax`,
+            });
+        }
+    }
+
+    return results;
+}
```

### 13. `[MODIFY]` `src/commands/doctor/actions/step-1-run-checks.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 5., ### 10., ### 11., ### 12.
- **Context**: Bước này dùng `find` và `primaryMcpTarget`, nên dừng ở công cụ đầu tiên.
- **Target Symbols / AST Seams**: `runDoctorChecksStep`.
- **Invariants**: Check `.agents/AGENTS.md`, môi trường và extension giữ nguyên.

> **Action**: Gọi các hàm kiểm tra theo công cụ.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Thay logic nội tuyến bằng hàm dùng chung.
- **Rejected alternative**: Thêm vòng lặp thứ hai vào file: lặp logic.

```diff
--- a/src/commands/doctor/actions/step-1-run-checks.ts
+++ b/src/commands/doctor/actions/step-1-run-checks.ts
@@ -6,3 +6,2 @@
 
-import { MCPS } from '@assets/mcps/index.js';
 import { RULES } from '@assets/rules/index.js';
@@ -11,3 +10,5 @@
 
+import { locateAsset, resolveAgentTools } from '@/core/doctor/agent-tools.js';
 import { checkGit, checkNode, type CheckResult } from '@/core/doctor/checks.js';
+import { runMcpHealthChecks } from '@/core/doctor/mcp-health.js';
 import {
@@ -20,3 +21,2 @@
 import type { RunDoctorOptions } from '@/core/doctor/types.js';
-import { findMcpIdeAdapter } from '@/core/mcp/index.js';
 import { getAllowedVsSettingsTargets } from '@/core/target-selection/index.js';
@@ -219,58 +219,10 @@
 
-    let configuredMcps: string[] = [];
-    const primaryMcpTarget = checkAllEditors
-        ? 'antigravity'
-        : selectedEditorIds.find((id) => Boolean(findMcpIdeAdapter(id))) || 'antigravity';
-    const mcpAdapter = findMcpIdeAdapter(primaryMcpTarget);
-    let mcpServersObj: Record<string, unknown> = {};
+    const agentTools = resolveAgentTools(selectedEditorIds);
 
-    if (mcpAdapter) {
-        try {
-            const globalMcpPath = mcpAdapter.getConfigPath(homedir(), process.platform);
-            if (existsSync(globalMcpPath)) {
-                const parsed = mcpAdapter.codec.parse(await readFile(globalMcpPath, 'utf-8'), globalMcpPath);
-                mcpServersObj = mcpAdapter.getMcpServers(parsed);
-            }
-        } catch {
-            // Failed reading global MCP config
-        }
-    }
-
-    if (Object.keys(mcpServersObj).length === 0) {
-        try {
-            const localMcpPath = join(cwd, 'mcp.json');
-            const content = JSON.parse(await readFile(localMcpPath, 'utf-8'));
-            mcpServersObj = content.mcpServers || {};
-        } catch {
-            // No local mcp.json
-        }
-    }
-
-    configuredMcps = Object.keys(mcpServersObj).map((k) => k.toLowerCase());
-
-    for (const mcpManifest of MCPS) {
-        const isConfigured = configuredMcps.includes(mcpManifest.id.toLowerCase());
-        results.push({
-            required: false,
-            ok: isConfigured,
-            category: 'MCP Servers',
-            name: `MCP: ${mcpManifest.id}`,
-            detail: isConfigured ? 'Configured in IDE/Workspace' : 'Not configured',
-            remediation: isConfigured ? undefined : `Configure MCP server '${mcpManifest.id}' via only-one`,
-        });
-    }
+    results.push(...(await runMcpHealthChecks(cwd, selectedEditorIds, home, options.security !== false)));
 
-    const skillLocations = [
-        { label: '.agents/skills', dir: join(cwd, '.agents', 'skills') },
-        ...(checkAllEditors || selectedSet.has('antigravity')
-            ? [{ label: '~/.gemini/config/skills', dir: join(home, '.gemini', 'config', 'skills') }]
-            : []),
-        ...(checkAllEditors || selectedSet.has('claude') ? [{ label: '~/.claude/skills', dir: join(home, '.claude', 'skills') }] : []),
-        ...(checkAllEditors || selectedSet.has('cursor') ? [{ label: '~/.cursor/skills', dir: join(home, '.cursor', 'skills') }] : []),
-    ];
-
     for (const skill of SKILLS) {
-        const matchedLoc = skillLocations.find((loc) => existsSync(join(loc.dir, skill.name, 'SKILL.md')));
-        const exists = Boolean(matchedLoc);
+        const { exists, detail } = locateAsset(cwd, home, agentTools, join('skills', skill.name, 'SKILL.md'));
         results.push({
+            detail,
             ok: exists,
@@ -279,3 +231,2 @@
             name: `skill: ${skill.name}`,
-            detail: matchedLoc ? matchedLoc.label : 'Missing',
             remediation: exists ? undefined : `Sync skill '${skill.name}' via only-one setup --skill ${skill.name}`,
@@ -305,15 +256,6 @@
 
-    const ruleLocations = [
-        { label: '.agents/rules', dir: join(cwd, '.agents', 'rules') },
-        ...(checkAllEditors || selectedSet.has('antigravity')
-            ? [{ label: '~/.gemini/config/rules', dir: join(home, '.gemini', 'config', 'rules') }]
-            : []),
-        ...(checkAllEditors || selectedSet.has('claude') ? [{ label: '~/.claude/rules', dir: join(home, '.claude', 'rules') }] : []),
-        ...(checkAllEditors || selectedSet.has('cursor') ? [{ label: '~/.cursor/rules', dir: join(home, '.cursor', 'rules') }] : []),
-    ];
-
     for (const ruleManifest of RULES) {
-        const matchedLoc = ruleLocations.find((loc) => existsSync(join(loc.dir, ruleManifest.sourceFile)));
-        const exists = Boolean(matchedLoc);
+        const { exists, detail } = locateAsset(cwd, home, agentTools, join('rules', ruleManifest.sourceFile));
         results.push({
+            detail,
             ok: exists,
@@ -322,3 +264,2 @@
             name: `rule: ${ruleManifest.id}`,
-            detail: matchedLoc ? `${matchedLoc.label}/${ruleManifest.sourceFile}` : 'Missing',
             remediation: exists ? undefined : `Install rule '${ruleManifest.id}' via only-one setup --rule ${ruleManifest.id}`,
@@ -355,5 +296,5 @@
 
-    results.push(...(await runSkillsHealthChecks(cwd)));
-    results.push(...(await runHooksHealthChecks(cwd)));
-    results.push(...(await runSubagentsHealthChecks(cwd)));
+    results.push(...(await runSkillsHealthChecks(cwd, home)));
+    results.push(...(await runHooksHealthChecks(cwd, agentTools, home)));
+    results.push(...(await runSubagentsHealthChecks(cwd, agentTools, home)));
     results.push(...runArchiveLintChecks(cwd));
```

### 14. `[MODIFY]` `src/commands/doctor/command.ts`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 11.
- **Context**: Phần help ghi `15 hooks`, sai với thực tế.
- **Target Symbols / AST Seams**: `addHelpText`.
- **Invariants**: Các option không đổi.

> **Action**: Bỏ con số ghi cứng.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Không ghi số thì không lệch.
- **Rejected alternative**: Đổi thành 17: sẽ lệch lại.

```diff
--- a/src/commands/doctor/command.ts
+++ b/src/commands/doctor/command.ts
@@ -23,3 +23,3 @@
                 `${COLORS.cli.header('Notes:')}\n` +
-                `  - ${COLORS.dim('Checks environment, IDE settings, MCP, skills drift, 15 hooks, subagents, archive lint, and plaintext secrets.')}`,
+                `  - ${COLORS.dim('Checks environment, IDE settings, MCP, skills drift, hooks, subagents, archive lint, and plaintext secrets.')}`,
         )
```

### 15. `[MODIFY]` `assets/agents/skills/only-one-doctor/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 12.
- **Context**: Skill ghi 15 hook và khuyên dùng `${ENV_VAR}` cho mọi công cụ.
- **Target Symbols / AST Seams**: Step 1, Step 2.
- **Invariants**: Cổng duyệt đề xuất giữ nguyên.

> **Action**: Thêm nhóm MCP và sửa hướng dẫn token.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Sửa đúng 3 dòng.
- **Rejected alternative**: Viết lại skill: ngoài phạm vi.

```diff
--- a/assets/agents/skills/only-one-doctor/SKILL.md
+++ b/assets/agents/skills/only-one-doctor/SKILL.md
@@ -2,3 +2,3 @@
 name: only-one-doctor
-description: Agent-First health and security audit skill checking skills drift, 15 hooks, subagents, archive graph lint, and plaintext secrets with a mandatory remediation approval gate.
+description: Agent-First health and security audit skill checking skills drift, hooks, MCP servers, subagents, archive graph lint, and plaintext secrets with a mandatory remediation approval gate.
 ---
@@ -30,3 +30,4 @@
 - **Agent Skills**: Missing `SKILL.md`, invalid frontmatter, version drift.
-- **Hooks Health**: Missing dispatchers, `lib/session-memory.mjs`, or missing canonical Hook IDs (15 total).
+- **Hooks Health**: Missing dispatchers, `lib/session-memory.mjs`, or missing canonical Hook IDs.
+- **MCP Servers**: Missing server, empty credential, dead `--user-data-dir` path, retired package, or unreadable config, per tool.
 - **Sub-agents Health**: Missing canonical subagent definitions.
@@ -60,3 +61,3 @@
 
-- Plaintext secret leaks require manual rotation + `${ENV_VAR}` replacement (never auto-delete credentials).
+- Plaintext secret leaks require manual rotation (never auto-delete credentials). Claude reads `${ENV_VAR}` in MCP configs. Antigravity does not document it, so propose a least-privilege, short-lived token there.
 
```

### 16. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 15., ### 26., ### 27.
- **Context**: Nội dung 3 skill đổi nên phiên bản phải tăng.
- **Target Symbols / AST Seams**: `SKILLS`: `only-one-plan`, `only-one-debug`, `only-one-doctor`.
- **Invariants**: Các skill khác giữ nguyên.

> **Action**: Tăng phiên bản của 3 skill.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Theo quy ước tăng phiên bản.
- **Rejected alternative**: Không có.

```diff
--- a/assets/agents/skills/index.ts
+++ b/assets/agents/skills/index.ts
@@ -317,3 +317,3 @@
         name: 'only-one-plan',
-        version: '0.0.20',
+        version: '0.0.21',
         description:
@@ -341,3 +341,3 @@
         name: 'only-one-debug',
-        version: '0.0.16',
+        version: '0.0.17',
         description:
@@ -429,5 +429,5 @@
         name: 'only-one-doctor',
-        version: '0.0.1',
+        version: '0.0.2',
         description:
-            'Agent-First health and security auditor checking skills drift, 15 hooks, subagents, archive lint, and redacted secret leaks.',
+            'Agent-First health and security auditor checking skills drift, hooks, MCP servers, subagents, archive lint, and redacted secret leaks.',
         sourceType: 'local',
```

### 17. `[MODIFY]` `assets/agents/mcps/README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 7.
- **Context**: README liệt kê 5 server và hướng dẫn sửa đường dẫn mẫu.
- **Target Symbols / AST Seams**: Mục 2 và mục 3.
- **Invariants**: `readme-parity.test.ts` vẫn đạt.

> **Action**: Cập nhật bảng, cách dùng và lưu ý quyền.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Sửa README có sẵn.
- **Rejected alternative**: Không có.

````diff
--- a/assets/agents/mcps/README.md
+++ b/assets/agents/mcps/README.md
@@ -21,10 +21,11 @@
 | :--- | :--- | :--- |
-| `fetch` | Tải nội dung trang web | Không |
 | `github` | Làm việc với repo, issue và Pull Request | `GITHUB_PERSONAL_ACCESS_TOKEN` |
 | `playwright-browser` | Điều khiển trình duyệt để kiểm tra giao diện | Không |
-| `postgres` | Truy vấn cơ sở dữ liệu PostgreSQL | `PG_CONNECTION_STRING` |
-| `tavily` | Tìm kiếm web | `TAVILY_API_KEY` |
+| `postgres` | Truy vấn cơ sở dữ liệu PostgreSQL | `DSN` |
 
 - Giá trị biến môi trường trong manifest phải để trống.
-- `playwright-browser` có đường dẫn `--user-data-dir` mẫu. Hãy sửa lại theo máy của bạn sau khi cài.
+- `playwright-browser` dùng `--isolated`: profile nằm trong bộ nhớ, không giữ đăng nhập sau khi đóng trình duyệt.
+- Muốn giữ đăng nhập: thay `--isolated` bằng `--user-data-dir=<thư mục riêng>`. Không trỏ vào profile Chrome đang dùng.
+- `postgres` dùng `@bytebase/dbhub`. Server này có thể ghi dữ liệu, nên hãy điền tài khoản chỉ có quyền đọc.
+- `github`: dùng fine-grained token, chỉ cấp repo và quyền cần thiết, có ngày hết hạn.
 
@@ -36,6 +37,6 @@
 # Xem trước, không ghi file
-only-one setup --mcp fetch,github --tool claude --dry-run --json
+only-one setup --mcp postgres,github --tool claude --dry-run --json
 
 # Cài thật
-only-one setup --mcp fetch,github --tool claude --yes
+only-one setup --mcp postgres,github --tool claude --yes
 ```
````

### 18. `[MODIFY]` `only-one/INDEX.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 7.
- **Context**: INDEX ghi 5 MCP.
- **Target Symbols / AST Seams**: Dòng `mcp-registry-and-servers`.
- **Invariants**: Dung lượng tối đa 2560 byte.

> **Action**: Cập nhật danh sách.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Sửa một dòng.
- **Rejected alternative**: Không có.

```diff
--- a/only-one/INDEX.md
+++ b/only-one/INDEX.md
@@ -17,3 +17,3 @@
 | `vs-environment-and-sync-systems` | VS | Atomic VS Code/Cursor/Antigravity settings & `--prune` extension sync, rollback | [vs-environment-and-sync-systems.md](archives/vs-environment-and-sync-systems.md) |
-| `mcp-registry-and-servers` | MCP | 5 built-in MCPs (`fetch`, `github`, `playwright-browser`, `postgres`, `tavily`) | [mcp-registry-and-servers.md](archives/mcp-registry-and-servers.md) |
+| `mcp-registry-and-servers` | MCP | 3 built-in MCPs (`github`, `playwright-browser` `--isolated`, `postgres` via `dbhub`) | [mcp-registry-and-servers.md](archives/mcp-registry-and-servers.md) |
 | `refactor-dev-skills-standards` | Skills | `skills.sh` parity (`c4-diagrams`, `gherkin-authoring`, 6 ECC skills), Next/Nest ESLint | [refactor-dev-skills-standards.md](archives/refactor-dev-skills-standards.md) |
```

### 19. `[MODIFY]` `only-one/archives/mcp-registry-and-servers.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 7.
- **Context**: Archive ghi các quyết định đã thay đổi.
- **Target Symbols / AST Seams**: Mục 1, 2, 3.
- **Invariants**: Giữ nguyên liên kết và frontmatter.

> **Action**: Ghi quyết định mới kèm lý do.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Sửa tại chỗ để chỉ có một nguồn.
- **Rejected alternative**: Tạo archive mới: trùng nội dung.

```diff
--- a/only-one/archives/mcp-registry-and-servers.md
+++ b/only-one/archives/mcp-registry-and-servers.md
@@ -26,4 +26,5 @@
 - **Giá trị Cốt lõi (Value)**:
-  - Chuẩn hóa danh mục 5 MCP servers built-in chính thức: `fetch`, `github`, `playwright-browser`, `postgres`, `tavily`.
-  - Tích hợp `playwright-browser` chính thức từ Microsoft (`@playwright/mcp`) với cấu hình cờ `--user-data-dir` độc lập nhằm triệt tiêu xung đột profile lock.
+  - Chuẩn hóa danh mục 3 MCP servers built-in chính thức: `github`, `playwright-browser`, `postgres`.
+  - Loại `fetch` và `tavily` vì package npm không tồn tại (E404).
+  - Tích hợp `playwright-browser` chính thức từ Microsoft (`@playwright/mcp`) với cờ `--isolated` nhằm triệt tiêu xung đột profile lock.
   - Loại bỏ dứt điểm `memory` server và các adapter timesheet khỏi manifest, test suite, README và BACKLOG.
@@ -32,3 +33,6 @@
 - **Cấu hình Độc Lập cho Browser Profile**:
-  - Manifest `playwright-browser` sử dụng `--user-data-dir=/Users/Tester/Library/Application Support/Google/Chrome/Default` (hoặc tương đương) đảm bảo phiên duyệt web chạy trong môi trường hoàn toàn cô lập.
+  - Manifest `playwright-browser` sử dụng `--isolated`. Profile nằm trong bộ nhớ, không phụ thuộc đường dẫn của từng máy.
+- **Postgres qua `@bytebase/dbhub`**:
+  - `@modelcontextprotocol/server-postgres` đã ngừng bảo trì và không đọc chuỗi kết nối từ `env`.
+  - `dbhub` đọc `DSN` từ `env` nhưng có thể ghi dữ liệu; cần tài khoản database chỉ đọc.
 - **Single Source of Truth**:
@@ -39,3 +43,3 @@
 flowchart LR
-    Manifest["assets/agents/mcps/index.ts\n(5 Built-in Servers)"] --> Registry["src/core/mcp/registry.ts\nreadMcpManifests()"]
+    Manifest["assets/agents/mcps/index.ts\n(3 Built-in Servers)"] --> Registry["src/core/mcp/registry.ts\nreadMcpManifests()"]
     Registry --> Sync["src/core/mcp/sync.ts\nsyncMcpGlobalConfig()"]
@@ -47,3 +51,3 @@
 - [assets/agents/mcps/index.ts](file:///d:/Sources/PERSONAL/only-one-cli/assets/agents/mcps/index.ts):
-  - Thêm entry `playwright-browser` (`@playwright/mcp`) với cờ `--user-data-dir`.
+  - Thêm entry `playwright-browser` (`@playwright/mcp`) với cờ `--isolated`.
   - Xoá bỏ hoàn toàn entry `memory`.
```

### 20. `[MODIFY]` `only-one/rules/cli.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 7.
- **Context**: `CLI-003` bắt buộc `--user-data-dir`, trái với bản vá.
- **Target Symbols / AST Seams**: `CLI-003`.
- **Invariants**: Mục tiêu tránh `SingletonLock` giữ nguyên.

> **Action**: Đổi quy tắc sang `--isolated`.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Sửa một dòng.
- **Rejected alternative**: Để nguyên: lần sau agent sẽ thêm lại đường dẫn.

```diff
--- a/only-one/rules/cli.md
+++ b/only-one/rules/cli.md
@@ -2,3 +2,3 @@
 domain: cli
-version: 1.9.0
+version: 1.9.1
 triggers:
@@ -18,3 +18,3 @@
 ### CLI-003: Isolated Browser Profile for MCP
-- **MUST_DO**: Launch Playwright MCP with an isolated `--user-data-dir` to avoid `SingletonLock` contention.
+- **MUST_DO**: Launch Playwright MCP with `--isolated` (never a machine-specific profile path) to avoid `SingletonLock` contention.
 
```

### 21. `[MODIFY]` `README.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 7.
- **Context**: README gốc ghi 5 MCP.
- **Target Symbols / AST Seams**: Dòng `only-one-setup`.
- **Invariants**: Phần còn lại giữ nguyên.

> **Action**: Đổi số lượng thành 3.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Sửa một số.
- **Rejected alternative**: Không có.

```diff
--- a/README.md
+++ b/README.md
@@ -51,3 +51,3 @@
 Predefined combos:
-- **`only-one-setup`**: Universal SDLC toolkit (all `only-one-*` skills, 15 runtime hooks, 6 sub-agents, 5 core MCPs, 2 core `always_on` rules).
+- **`only-one-setup`**: Universal SDLC toolkit (all `only-one-*` skills, 15 runtime hooks, 6 sub-agents, 3 core MCPs, 2 core `always_on` rules).
 - **`frontend-flow`**: Next.js / React skill + `typescript-architecture` rule + `browser-tester` & `codebase-scout` sub-agents.
```

### 22. `[MODIFY]` `BACKLOG.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 7.
- **Context**: BACKLOG liệt kê 2 server đã xóa.
- **Target Symbols / AST Seams**: Dòng `MCP registry`.
- **Invariants**: Các mục khác giữ nguyên.

> **Action**: Cập nhật danh sách.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Sửa một dòng.
- **Rejected alternative**: Không có.

```diff
--- a/BACKLOG.md
+++ b/BACKLOG.md
@@ -42,3 +42,3 @@
 - [x] **Pre-write validation** — Dừng trước khi ghi nếu file cấu hình hiện tại bị malformed/syntax error.
-- [x] **MCP registry** — Cung cấp sẵn manifests: `fetch`, `github`, `playwright-browser`, `postgres`, `tavily`.
+- [x] **MCP registry** — Cung cấp sẵn manifests: `github`, `playwright-browser`, `postgres`.
 
```

### 23. `[MODIFY]` `test/core/hook/task-doc-validator.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Chưa có test nào kiểm tra nội dung cây thư mục.
- **Target Symbols / AST Seams**: `describe(directory tree)`.
- **Invariants**: Chấp nhận nhãn đứng trước hoặc sau tên file.

> **Action**: Thêm 2 ca cây đúng và 4 ca cây sai.

**Test checklist**
- [ ] Đã tái sử dụng fixture/helper hiện có.
- [ ] Không lặp lại thiết lập dư thừa.
- [ ] Test chỉ bao phủ hành vi lỗi cần vá.
- [ ] Sử dụng bộ công cụ test sẵn có của dự án.
- **Decision**: Thêm vào file test sẵn có của validator.
- **Rejected alternative**: Snapshot cả tài liệu: khó thấy luật nào hỏng.

````diff
--- a/test/core/hook/task-doc-validator.test.ts
+++ b/test/core/hook/task-doc-validator.test.ts
@@ -64,2 +64,34 @@
 
+    describe('directory tree', () => {
+        const buildDebug = (tree: string): string =>
+            [
+                '---\nstatus: planning\n---',
+                '## Section 1. Diagnosis & Directory Structure Changes',
+                `### Directory Structure Changes\n\`\`\`text\n${tree}\n\`\`\``,
+                '## Section 3. Test Cases & Verification Matrix',
+                '## Section 4. File Changes',
+                '### 1. `[NEW]` `src/core/a.ts`\n- **Wave**: `1`\n```diff\n+a\n```',
+                '### 2. `[MODIFY]` `src/core/b.ts`\n- **Wave**: `1`\n```diff\n+b\n```',
+            ].join('\n\n');
+
+        it.each([
+            ['before the file name', 'src/core/\n├── [NEW]    a.ts # First, with a comma\n└── [MODIFY] b.ts'],
+            ['after the file name', 'src/core/\n├── a.ts    [NEW]\n└── b.ts    [MODIFY]'],
+        ])('accepts a tag %s', (_position, tree) => {
+            expect(validateDebugDoc(buildDebug(tree)).errors).toEqual([]);
+        });
+
+        it.each([
+            ['a tag inside a path', 'src/\n├── core/[NEW] a.ts\n└── core/[MODIFY] b.ts', 'inside a path'],
+            ['two files on one line', 'src/core/\n└── [MODIFY] a.ts, b.ts', 'own line'],
+            ['two tags on one line', 'src/core/\n└── [NEW] a.ts [MODIFY] b.ts', 'own line'],
+            ['a missing file', 'src/core/\n└── [NEW] a.ts', 'Missing file "src/core/b.ts"'],
+        ])('rejects %s', (_name, tree, message) => {
+            const result = validateDebugDoc(buildDebug(tree));
+
+            expect(result.valid).toBe(false);
+            expect(result.errors.join('\n')).toContain(message);
+        });
+    });
+
     it('denies invalid Write to only-one/tasks/*/concept.md via evaluatePreToolUse (TC-04)', () => {
````

### 24. `[MODIFY]` `assets/agents/hooks/lib/task-doc-validator.mjs`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 23.
- **Context**: Validator chỉ tìm tiêu đề, không đọc nội dung cây.
- **Target Symbols / AST Seams**: `validateDirectoryTree`, `validatePlanDoc`, `validateDebugDoc`.
- **Invariants**: Cây không có nhãn vẫn được bỏ qua như trước.

> **Action**: Thêm luật kiểm tra cây cho `plan.md` và `debug.md`.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Một hàm dùng chung; đưa regex tiêu đề task ra hằng số để dùng lại.
- **Rejected alternative**: Dựng lại toàn bộ đường dẫn từ cây: phức tạp và dễ báo sai.

```diff
--- a/assets/agents/hooks/lib/task-doc-validator.mjs
+++ b/assets/agents/hooks/lib/task-doc-validator.mjs
@@ -3,2 +3,3 @@
 const TEST_FILE_REGEX = /(\.test\.|\.spec\.|_test\.)/i;
+const TASK_BLOCK_REGEX = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;
 
@@ -145,4 +146,3 @@
 function validateTaskBlocks(sFileContent, errors, warnings, requireTaskType) {
-    const taskBlockRegex = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;
-    const taskMatches = [...sFileContent.matchAll(taskBlockRegex)];
+    const taskMatches = [...sFileContent.matchAll(TASK_BLOCK_REGEX)];
     if (taskMatches.length === 0) {
@@ -227,2 +227,27 @@
 
+function validateDirectoryTree(content, sFileContent, errors) {
+    const tree = content.match(/^##+ .*Directory Structure[^\r\n]*\s*```[a-z]*\r?\n([\s\S]*?)```/im)?.[1] ?? '';
+    const taggedLines = tree
+        .split(/\r?\n/)
+        .map((line) => line.split(/\s#/)[0].trim())
+        .filter((line) => /\[(?:NEW|MODIFY|DELETE|RENAME)\]/.test(line));
+    if (taggedLines.length === 0) return;
+
+    for (const line of taggedLines) {
+        const tagCount = line.match(/\[(?:NEW|MODIFY|DELETE|RENAME)\]/g).length;
+        if (tagCount > 1 || /[,{}]/.test(line)) {
+            errors.push(`Directory tree: Put each file on its own line - "${line}"`);
+        } else if (/\/\[(?:NEW|MODIFY|DELETE|RENAME)\]/.test(line)) {
+            errors.push(`Directory tree: Do not put the tag inside a path - "${line}"`);
+        }
+    }
+
+    for (const [, , filePath] of sFileContent.matchAll(TASK_BLOCK_REGEX)) {
+        const fileName = filePath.trim().split('/').pop();
+        if (!taggedLines.some((line) => line.includes(fileName))) {
+            errors.push(`Directory tree: Missing file "${filePath.trim()}"`);
+        }
+    }
+}
+
 export function validatePlanDoc(content) {
@@ -245,2 +270,3 @@
     const taskCount = sFileContent ? validateTaskBlocks(sFileContent, errors, warnings, true) : 0;
+    validateDirectoryTree(content, sFileContent, errors);
 
@@ -270,2 +296,3 @@
     const taskCount = sFileContent ? validateTaskBlocks(sFileContent, errors, warnings, false) : 0;
+    validateDirectoryTree(content, sFileContent, errors);
 
```

### 25. `[MODIFY]` `assets/agents/hooks/hooks.metadata.json`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 24.
- **Context**: Nội dung hook đổi nên phiên bản phải tăng.
- **Target Symbols / AST Seams**: `version`.
- **Invariants**: Danh sách 17 hook giữ nguyên.

> **Action**: Tăng `1.3.1` lên `1.3.2`.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Theo quy ước tăng phiên bản.
- **Rejected alternative**: Không có.

```diff
--- a/assets/agents/hooks/hooks.metadata.json
+++ b/assets/agents/hooks/hooks.metadata.json
@@ -1,3 +1,3 @@
 {
-  "version": "1.3.1",
+  "version": "1.3.2",
   "managedMarkers": ["pre-tool-dispatcher.mjs", "post-stop-dispatcher.mjs"],
```

### 26. `[MODIFY]` `assets/agents/skills/only-one-plan/assets/plan-template.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 24.
- **Context**: Mẫu chỉ có dòng mô tả, không có cây để làm theo.
- **Target Symbols / AST Seams**: `Section 1. Directory Structure Changes`.
- **Invariants**: Các section khác giữ nguyên.

> **Action**: Thay dòng mô tả bằng cây mẫu.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Theo kiểu cây của `debug-template.md`.
- **Rejected alternative**: Viết quy tắc dài trong `SKILL.md`: ví dụ dễ làm theo hơn.

````diff
--- a/assets/agents/skills/only-one-plan/assets/plan-template.md
+++ b/assets/agents/skills/only-one-plan/assets/plan-template.md
@@ -25,3 +25,7 @@
 ```text
-<visual tree of files to be added, modified, or deleted>
+src/
+└── path/
+    └── to/
+        ├── [NEW]    sample.test.ts # One file per line, one tag per file
+        └── [MODIFY] sample.ts      # Never put a tag inside a path
 ```
````

### 27. `[MODIFY]` `assets/agents/skills/only-one-debug/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: ### 24.
- **Context**: Skill bảo đặt cây ở Section 2, trong khi mẫu đặt ở Section 1.
- **Target Symbols / AST Seams**: `Step 4 — Build File-Centric Patch Blueprint`.
- **Invariants**: Các bước khác giữ nguyên.

> **Action**: Sửa vị trí và thêm quy tắc viết cây.

**Ponytail checklist**
- [ ] Bắt buộc theo nguyên nhân gốc đã chứng minh.
- [ ] Đã rà soát mã nguồn và phụ thuộc sẵn có.
- [ ] Không tạo logic trùng lặp hay mở rộng suy đoán.
- [ ] Diff tối thiểu đảm bảo tính đúng đắn và an toàn.
- **Decision**: Sửa đúng một dòng.
- **Rejected alternative**: Không có.

```diff
--- a/assets/agents/skills/only-one-debug/SKILL.md
+++ b/assets/agents/skills/only-one-debug/SKILL.md
@@ -124,3 +124,3 @@
 1. Update frontmatter to `status: planning`.
-2. Include an ASCII Directory Structure tree diagram at the top of Section 2 showing affected tests and source files with standard action tags (`[NEW]`, `[MODIFY]`, `[DELETE]`).
+2. Include an ASCII Directory Structure tree in Section 1. Put each file on its own line with one action tag (`[NEW]`, `[MODIFY]`, `[DELETE]`). Never put a tag inside a path. List every Section 4 file.
 3. Create ordered Section 2 task blocks for the regression test first, then production changes.
```
