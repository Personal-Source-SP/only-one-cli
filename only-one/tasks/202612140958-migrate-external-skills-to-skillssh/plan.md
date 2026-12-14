---
status: done
slug: migrate-external-skills-to-skillssh
created_at: 2026-12-14T03:00:00.000Z
started_at: 2026-12-14
completed_at: 2026-12-14
pr_url: ~
branch: ~
---

# Plan: Chuyển c4-diagrams và gherkin-authoring sang nguồn skills.sh

## Section 1. Directory Structure Changes

```text
assets/agents/skills/
├── [MODIFY] index.ts                       # Chuyển c4-diagrams và gherkin-authoring sang skills.sh (v0.0.2)
├── c4-diagrams/
│   ├── [DELETE] SKILL.md                   # Gỡ bản sao cục bộ đã có trên intent-driven-dev/skills
│   └── [DELETE] templates.md               # Gỡ tài liệu mẫu cục bộ đi kèm c4-diagrams
└── gherkin-authoring/
    └── [DELETE] SKILL.md                   # Gỡ bản sao cục bộ đã có trên intent-driven-dev/skills

test/
├── core/
│   └── [MODIFY] skill-registry.test.ts     # Bổ sung test hợp đồng cho 2 skill nguồn intent-driven-dev/skills
└── commands/
    ├── [MODIFY] global-commands.test.ts    # Đổi fixture local offline từ c4-diagrams sang sparring-partner
    └── skill/
        └── [MODIFY] skill.test.ts          # Đổi fixture interactive local từ c4-diagrams sang sparring-partner
```

### Patterns to Mirror (Chuẩn tham chiếu từ Codebase)
| Hạng mục | Nguồn mẫu (`path:line`) | Quy ước cần bám theo |
| :--- | :--- | :--- |
| Khai báo `skills.sh` manifest | `assets/agents/skills/index.ts:16-30` | Khai báo đủ `version`, `source`, `sourceType: 'skills.sh'`, `skillPath` khớp thư mục upstream |
| Kiểm thử remote vs local | `test/core/skill-registry.test.ts:44-53` | Kiểm tra `toMatchObject` nguồn `skills.sh` và `existsSync(join(skillsDir, name))` bằng `false` |
| Kiểm thử tên khớp `skillPath` | `test/core/skill-registry.test.ts:106-117` | Tên thư mục kế cuối trong `skillPath` (`pathParts[length - 2]`) phải khớp 100% `manifest.name` |

## Section 2. Story Board (User Journey & Feature Scenarios)

### Story 1: Đồng bộ c4-diagrams và gherkin-authoring qua skills.sh [MODIFY]
- **User Story**: As a `only-one-cli` maintainer, I want `c4-diagrams` and `gherkin-authoring` sourced from `intent-driven-dev/skills` via `skills.sh` so that users receive upstream updates without bloating local repository assets.
- **Before**: Hai skill `c4-diagrams` và `gherkin-authoring` có `sourceType: 'local'` ở version `0.0.1` và sao chép từ bản tĩnh trong `assets/agents/skills/`.
- **After**: Hai skill khai báo `sourceType: 'skills.sh'`, `source: 'intent-driven-dev/skills'`, `version: '0.0.2'`, `skillPath: '.agents/skills/<name>/SKILL.md'`, xóa sạch thư mục cục bộ và giữ nguyên tên trong mọi `requiredSkills`.
- **Key Scenarios**:
  - *Scenario 1 (Happy Path)*: Khi chạy đồng bộ hoặc cài đặt `c4-diagrams` / `gherkin-authoring`, CLI định tuyến sang `installSkillViaSkillsCli` với nguồn `intent-driven-dev/skills` và ghi lockfile version `0.0.2`.
  - *Scenario 2 (Boundary / Edge Cases)*: Máy người dùng đang có bản `0.0.1` trong `installed.json` sẽ nhận diện drift phiên bản (`0.0.1` -> `0.0.2`) và kích hoạt cập nhật sang nguồn `skills.sh`.
  - *Scenario 3 (Failure / Error Handling)*: Các bài test cài local offline (`global-commands.test.ts`, `skill.test.ts`) dùng fixture `sparring-partner` nên không bị lỗi gọi mạng khi chạy test suite.

```mermaid
flowchart LR
    A["Manifest cũ: local v0.0.1"] -->|"Chuyển sourceType và tăng v0.0.2"| B["Manifest mới: skills.sh v0.0.2"]
    B -->|"Chạy đồng bộ / cài đặt"| C["npx skills add intent-driven-dev/skills"]
    C -->|"Hoàn tất"| D["Cập nhật lockfile và giữ nguyên requiredSkills"]
```

## Section 3. Test Cases & Verification Matrix

### 3.1. Test Case Specification Matrix (Ma trận Test Case Chi tiết - Tầng Code BDD)

| Test ID | Target File | Scenario Type | Given / When / Then |
| :--- | :--- | :--- | :--- |
| TC-01 | `test/core/skill-registry.test.ts` | Happy Path | Given `SKILLS` manifest, When kiểm tra `c4-diagrams` và `gherkin-authoring`, Then cả hai có `source: 'intent-driven-dev/skills'`, `sourceType: 'skills.sh'`, `version: '0.0.2'`, `skillPath` chuẩn `.agents/skills/<name>/SKILL.md`, và không còn thư mục local. |
| TC-02 | `test/core/skill-registry.test.ts` | Boundary / Edge Cases | Given danh sách thư mục thực tế trong `assets/agents/skills/`, When đối chiếu tập `sourceType === 'local'`, Then khớp 100% không thừa bản sao cục bộ và `skillPath` khớp tên thư mục theo `CORE-009`. |
| TC-03 | `test/commands/global-commands.test.ts` | Happy Path | Given lệnh `skill --global` với fixture local `sparring-partner`, When chạy offline trên `tempHome`, Then tạo đúng `SKILL.md` cho `antigravity` và `cursor`, ghi nhận lockfile và không tạo `.gitignore`. |
| TC-04 | `test/commands/skill/skill.test.ts` | Failure / Error Handling | Given lệnh `skill` interactive chọn `cursor` và `sparring-partner`, When chạy offline trong sandbox, Then báo cáo `SKILLS SYNC REPORT` thành công mà không phụ thuộc mạng `skills.sh`. |

### 3.2. Runtime Sanity & Trial Execution Steps (Các bước Chạy thử Nghiệm thu Thực tế - Tầng Runtime BDD)

#### Trial 1: [CLI] Chạy bộ test hợp đồng registry và lệnh skill
- **Command**: `npx vitest run test/core/skill-registry.test.ts test/commands/global-commands.test.ts test/commands/skill/skill.test.ts test/core/assets/sync.test.ts`
- **Expected Exit Code**: `0`
- **Expected Output Pattern**: Toàn bộ test cases trong 4 tệp PASS (`0 failed`), xác nhận khớp `localSkills` với thư mục thực tế và `skills.sh` path invariant.

#### Trial 2: [CLI] Kiểm tra cài đặt thực tế 2 skill từ `intent-driven-dev/skills` trong thư mục tạm
- **Command**: `npx -y skills add intent-driven-dev/skills --skill c4-diagrams --skill gherkin-authoring --list`
- **Expected Exit Code**: `0`
- **Expected Output Pattern**: Liệt kê hợp lệ `c4-diagrams` và `gherkin-authoring` từ nguồn `intent-driven-dev/skills` mà không báo `No matching skills found`.

#### Trial 3: [CLI] Kiểm tra TypeScript build & lint toàn cục
- **Command**: `npm run lint`
- **Expected Exit Code**: `0`
- **Expected Output Pattern**: Không có lỗi ESLint hoặc Prettier trên các tệp đã chỉnh sửa.

## Section 4. File Changes

### Architectural Interaction Diagram

```mermaid
flowchart TD
    subgraph RegistryLayer ["Tầng Danh mục Kỹ năng"]
        M["assets/agents/skills/index.ts"]
    end

    subgraph InstallerLayer ["Tầng Cài đặt Kỹ năng"]
        I["src/core/skill/index.ts"]
        S["installSkillViaSkillsCli"]
        L["recordInstalledAssetsBatch"]
    end

    subgraph VerificationLayer ["Tầng Kiểm thử Hợp đồng"]
        T1["test/core/skill-registry.test.ts"]
        T2["test/commands/global-commands.test.ts"]
        T3["test/commands/skill/skill.test.ts"]
    end

    M -->|"sourceType = skills.sh"| I
    I --> S
    I --> L
    T1 -->|"Khóa hợp đồng CORE-009"| M
    T2 -->|"Offline local fixture"| I
    T3 -->|"Offline interactive fixture"| I
```

### 1. `[MODIFY]` `test/core/skill-registry.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Tệp kiểm thử hợp đồng registry hiện chưa xác minh riêng nguồn `intent-driven-dev/skills` cho `c4-diagrams` và `gherkin-authoring`.
- **Target Symbols / AST Seams**: `describe('skill registry integrity')`.
- **Invariants**: Không phá vỡ các test hiện có cho `mattpocock/skills`, `i-have-adhd` và quy tắc `CORE-009`.

> **Action**: Bổ sung test case xác nhận `c4-diagrams` và `gherkin-authoring` dùng `skills.sh` và không còn thư mục local.

**Test checklist**
- [ ] Tái sử dụng `SKILLS`, `skillsDir`, `existsSync` sẵn có trong tệp.
- [ ] Không nhân bản thiết lập môi trường dư thừa.
- [ ] Chỉ kiểm chứng hành vi mới của hai skill được chuyển nguồn.
- [ ] Dùng đúng toolchain `vitest` hiện hành.
- **Decision**: Thêm một `it(...)` độc lập theo đúng mẫu kiểm thử `i-have-adhd` để khẳng định version, nguồn và việc xóa bản local.
- **Rejected alternative**: Gộp vào test `mattpocock/skills` vì khác kho nguồn và làm mờ nguyên nhân lỗi khi fail.

```diff
@@ line 54 @@
         expect(existsSync(join(skillsDir, 'i-have-adhd'))).toBe(false);
     });
 
+    it('registers c4-diagrams and gherkin-authoring from intent-driven-dev/skills without local copies', () => {
+        const migratedSkills = [
+            { name: 'c4-diagrams', skillPath: '.agents/skills/c4-diagrams/SKILL.md' },
+            { name: 'gherkin-authoring', skillPath: '.agents/skills/gherkin-authoring/SKILL.md' },
+        ];
+
+        for (const expected of migratedSkills) {
+            const skill = SKILLS.find(({ name }) => name === expected.name);
+
+            expect(skill).toMatchObject({
+                version: '0.0.2',
+                source: 'intent-driven-dev/skills',
+                sourceType: 'skills.sh',
+                skillPath: expected.skillPath,
+            });
+            expect(existsSync(join(skillsDir, expected.name))).toBe(false);
+        }
+    });
+
     it('requires local SKILL.md with frontmatter name matching each local manifest', () => {
```

### 2. `[MODIFY]` `test/commands/global-commands.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Hai bài test cài global offline đang dùng `c4-diagrams` làm mẫu skill local nên sẽ gọi mạng khi chuyển nguồn.
- **Target Symbols / AST Seams**: `installs skills globally into simulated user home directory`, `installs skills globally into specific IDE directory`.
- **Invariants**: Bảo toàn 100% khẳng định về đường dẫn cài đặt, lockfile và không chạm `.gitignore`.

> **Action**: Đổi fixture skill local trong hai bài test cài đặt global từ `c4-diagrams` sang `sparring-partner`.

**Test checklist**
- [ ] Tái sử dụng toàn bộ `tempHome`, `createSkillCommand` và assertions hiện có.
- [ ] Không thêm mock mạng phức tạp cho bài test bản chất là kiểm tra đích cài đặt local.
- [ ] Chỉ đổi tên fixture sang local skill ổn định `sparring-partner`.
- [ ] Chạy đồng nhất với `vitest`.
- **Decision**: Dùng `sparring-partner` (local skill dài hạn) giúp unit test chạy nhanh, hoàn toàn offline và không flaky.
- **Rejected alternative**: Mock `installSkillViaSkillsCli` vì làm sai mục đích kiểm thử luồng cài local skill của `global-commands.test.ts`.

```diff
@@ line 63 @@
         const cmd = createSkillCommand(deps as ProgramDeps);
-        await cmd.parseAsync(['node', 'test', tempHome, 'c4-diagrams', '--tool', 'antigravity', '--global']);
+        await cmd.parseAsync(['node', 'test', tempHome, 'sparring-partner', '--tool', 'antigravity', '--global']);
 
-        const skillDest = join(tempHome, '.gemini/config/skills/c4-diagrams/SKILL.md');
+        const skillDest = join(tempHome, '.gemini/config/skills/sparring-partner/SKILL.md');
         expect(existsSync(skillDest)).toBe(true);
         expect(existsSync(join(tempHome, '.gemini/config/skills.json'))).toBe(false);
         expect(existsSync(join(tempHome, '.agents'))).toBe(false);
 
         const lockPath = resolveInstalledLockfilePath(tempHome, true);
         expect(existsSync(lockPath)).toBe(true);
 
         const lock = await readInstalledLockfile(tempHome, true);
-        expect(lock.installed.skills?.['c4-diagrams']).toBeDefined();
+        expect(lock.installed.skills?.['sparring-partner']).toBeDefined();
 
         // Must never touch gitignore in homedir
         expect(existsSync(join(tempHome, '.gitignore'))).toBe(false);
@@ line 147 @@
         const cmd = createSkillCommand(deps as ProgramDeps);
-        await cmd.parseAsync(['node', 'test', tempHome, 'c4-diagrams', '--tool', 'cursor', '--global']);
+        await cmd.parseAsync(['node', 'test', tempHome, 'sparring-partner', '--tool', 'cursor', '--global']);
 
-        const skillDest = join(tempHome, '.cursor/skills/c4-diagrams/SKILL.md');
+        const skillDest = join(tempHome, '.cursor/skills/sparring-partner/SKILL.md');
         expect(existsSync(skillDest)).toBe(true);
         expect(existsSync(join(tempHome, '.gitignore'))).toBe(false);
```

### 3. `[MODIFY]` `test/commands/skill/skill.test.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `1 (Track QA)`
- **Depends On**: None.
- **Context**: Bài test tương tác chọn skill đang chọn `c4-diagrams` và kỳ vọng sao chép tệp local vào `.cursor/skills/`.
- **Target Symbols / AST Seams**: `runs skill command interactively selecting IDE and skill`.
- **Invariants**: Giữ nguyên kiểm chứng giao diện checkbox, báo cáo `SKILLS SYNC REPORT` và sự tồn tại của `SKILL.md`.

> **Action**: Đổi giá trị mock chọn skill trong test tương tác từ `c4-diagrams` sang `sparring-partner`.

**Test checklist**
- [ ] Tái sử dụng `createProgram`, `checkboxMock` và thư mục tạm sẵn có.
- [ ] Không thêm phụ thuộc mạng hay mock mới.
- [ ] Chỉ cập nhật tên fixture skill local trong assertions.
- [ ] Tuân thủ toolchain `vitest`.
- **Decision**: Chuyển fixture sang `sparring-partner` để kiểm chứng đúng đường dẫn sao chép local của lệnh `skill`.
- **Rejected alternative**: Chặn lệnh `npx skills` trong test vì gây dư thừa setup không cần thiết cho bài test interactive UI.

```diff
@@ line 47 @@
             const checkboxMock = vi
                 .fn()
                 .mockResolvedValueOnce(['cursor']) // First call: IDE selection
-                .mockResolvedValueOnce(['c4-diagrams']); // Second call: Skill selection
+                .mockResolvedValueOnce(['sparring-partner']); // Second call: Skill selection
 
             const program = createProgram({
@@ line 64 @@
             const output = writes.join('\n');
             expect(output).toContain('SKILLS SYNC REPORT');
-            expect(output).toContain('c4-diagrams');
+            expect(output).toContain('sparring-partner');
 
-            const skillPath = join(cwd, '.cursor', 'skills', 'c4-diagrams');
+            const skillPath = join(cwd, '.cursor', 'skills', 'sparring-partner');
             expect(existsSync(join(skillPath, 'SKILL.md'))).toBe(true);
```

### 4. `[MODIFY]` `assets/agents/skills/index.ts`

- **Status**: `[x]`
- **Task Type**: `code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: Task 1, Task 2, Task 3.
- **Context**: Danh mục `SKILLS` đang khai báo `c4-diagrams` và `gherkin-authoring` là `sourceType: 'local'` ở version `0.0.1`.
- **Target Symbols / AST Seams**: `SKILLS` entries `'c4-diagrams'` và `'gherkin-authoring'`.
- **Invariants**: Giữ nguyên trường `name`, `description` và tuân thủ `CORE-009` (`skillPath` khớp tên thư mục upstream).

> **Action**: Cập nhật `c4-diagrams` và `gherkin-authoring` sang nguồn `skills.sh` từ `intent-driven-dev/skills` ở version `0.0.2`.

**Ponytail checklist**
- [ ] Bắt buộc theo đúng tiêu chí nghiệm thu.
- [ ] Đã rà soát cấu trúc manifest chuẩn và xác minh cây thư mục upstream trên GitHub.
- [ ] Không tạo logic trùng lặp hoặc thay đổi `requiredSkills` của các skill khác.
- [ ] Diff tối thiểu, đảm bảo an toàn và kích hoạt đồng bộ lại qua lockfile.
- **Decision**: Tăng version lên `0.0.2` và khai báo chính xác `.agents/skills/<name>/SKILL.md` theo cây thư mục thực tế của `intent-driven-dev/skills`.
- **Rejected alternative**: Giữ nguyên `version: '0.0.1'` sẽ khiến máy đã cài bản local bỏ qua bước cập nhật sang `skills.sh`.

```diff
@@ line 148 @@
     {
         name: 'c4-diagrams',
-        version: '0.0.1',
+        version: '0.0.2',
         description: 'Architecture diagrams in C4/Mermaid.',
-        sourceType: 'local',
+        source: 'intent-driven-dev/skills',
+        sourceType: 'skills.sh',
+        skillPath: '.agents/skills/c4-diagrams/SKILL.md',
     },
     {
         name: 'gherkin-authoring',
-        version: '0.0.1',
+        version: '0.0.2',
         description: 'Draft BDD Gherkin acceptance scenarios for success metrics verification.',
-        sourceType: 'local',
+        source: 'intent-driven-dev/skills',
+        sourceType: 'skills.sh',
+        skillPath: '.agents/skills/gherkin-authoring/SKILL.md',
     },
```

### 5. `[DELETE]` `assets/agents/skills/c4-diagrams/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: Task 1.
- **Context**: Bản sao cục bộ của `c4-diagrams` không còn cần thiết sau khi chuyển nguồn sang `intent-driven-dev/skills`.
- **Target Symbols / AST Seams**: `assets/agents/skills/c4-diagrams/SKILL.md`.
- **Invariants**: Không còn tham chiếu đường dẫn tệp cục bộ nào trong `src/` hoặc `test/` sau khi hoàn tất Wave 1.

> **Action**: Xóa tệp bản sao cục bộ `assets/agents/skills/c4-diagrams/SKILL.md`.

**Ponytail checklist**
- [ ] Bắt buộc theo đúng tiêu chí nghiệm thu và kiểm thử đồng bộ `shippedLocalSkillNames`.
- [ ] Đã rà soát toàn bộ tham chiếu trong `src/`, `test/`, `assets/agents/combos/`.
- [ ] Không để lại tệp mồ côi trong thư mục `assets/agents/skills/c4-diagrams/`.
- [ ] Thao tác xóa tối thiểu, an toàn tuyệt đối.
- **Decision**: Xóa bản local để khớp với khẳng định `localSkills === shippedLocalSkillNames` trong `skill-registry.test.ts`.
- **Rejected alternative**: Giữ lại bản local song song với `skills.sh` sẽ làm fail `skill-registry.test.ts` và gây lệch SSOT.

*Lý do xóa*: Chuyển `c4-diagrams` sang tải trực tiếp từ `intent-driven-dev/skills` trên `skills.sh`; đã xác minh 0 tham chiếu đường dẫn cục bộ còn sót lại sau Wave 1.

```diff
--- a/assets/agents/skills/c4-diagrams/SKILL.md
+++ /dev/null
@@ -1,67 +0,0 @@
- (Deleted entire file; moved to intent-driven-dev/skills/.agents/skills/c4-diagrams/SKILL.md)
```

### 6. `[DELETE]` `assets/agents/skills/c4-diagrams/templates.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: Task 1.
- **Context**: Tệp mẫu đi kèm bản sao cục bộ `c4-diagrams` đã có sẵn trên kho upstream `intent-driven-dev/skills`.
- **Target Symbols / AST Seams**: `assets/agents/skills/c4-diagrams/templates.md`.
- **Invariants**: Thư mục `assets/agents/skills/c4-diagrams/` phải được gỡ sạch hoàn toàn khỏi cây mã nguồn.

> **Action**: Xóa tệp mẫu cục bộ `assets/agents/skills/c4-diagrams/templates.md` và dọn thư mục rỗng `c4-diagrams/`.

**Ponytail checklist**
- [ ] Bắt buộc để `existsSync(join(skillsDir, 'c4-diagrams'))` trả về `false`.
- [ ] Đã xác nhận `intent-driven-dev/skills` chứa sẵn `.agents/skills/c4-diagrams/templates.md`.
- [ ] Không ảnh hưởng tới bất kỳ local skill nào khác.
- [ ] Thao tác xóa tối thiểu và sạch sẽ.
- **Decision**: Xóa kèm `templates.md` và thư mục chứa để dọn sạch hoàn toàn asset cục bộ của `c4-diagrams`.
- **Rejected alternative**: Chỉ xóa `SKILL.md` và để lại `templates.md` sẽ khiến thư mục `c4-diagrams/` vẫn tồn tại và fail test.

*Lý do xóa*: Tệp đi kèm `c4-diagrams` đã được quản lý trực tiếp trên upstream `intent-driven-dev/skills/.agents/skills/c4-diagrams/templates.md`.

```diff
--- a/assets/agents/skills/c4-diagrams/templates.md
+++ /dev/null
@@ -1 +0,0 @@
- (Deleted entire file; moved to intent-driven-dev/skills/.agents/skills/c4-diagrams/templates.md)
```

### 7. `[DELETE]` `assets/agents/skills/gherkin-authoring/SKILL.md`

- **Status**: `[x]`
- **Task Type**: `non-code`
- **Wave**: `2 (Track Dev)`
- **Depends On**: Task 1.
- **Context**: Bản sao cục bộ của `gherkin-authoring` không còn cần thiết sau khi chuyển nguồn sang `intent-driven-dev/skills`.
- **Target Symbols / AST Seams**: `assets/agents/skills/gherkin-authoring/SKILL.md`.
- **Invariants**: Thư mục `assets/agents/skills/gherkin-authoring/` phải được gỡ sạch hoàn toàn khỏi cây mã nguồn.

> **Action**: Xóa tệp `assets/agents/skills/gherkin-authoring/SKILL.md` và dọn thư mục rỗng `gherkin-authoring/`.

**Ponytail checklist**
- [ ] Bắt buộc theo đúng tiêu chí nghiệm thu và kiểm thử `shippedLocalSkillNames`.
- [ ] Đã xác minh 0 tham chiếu đường dẫn cục bộ trong `src/` và `test/`.
- [ ] Không ảnh hưởng tới `assets/agents/combos/index.ts` (vẫn gọi theo tên `gherkin-authoring`).
- [ ] Thao tác xóa tối thiểu và sạch sẽ.
- **Decision**: Xóa hoàn toàn bản sao local và thư mục chứa để đảm bảo SSOT trên `skills.sh`.
- **Rejected alternative**: Giữ lại bản local sẽ vi phạm kiểm thử đối chiếu `localSkills === shippedLocalSkillNames`.

*Lý do xóa*: Chuyển `gherkin-authoring` sang tải trực tiếp từ `intent-driven-dev/skills` trên `skills.sh`; đã xác minh 0 tham chiếu đường dẫn cục bộ còn sót lại.

```diff
--- a/assets/agents/skills/gherkin-authoring/SKILL.md
+++ /dev/null
@@ -1,95 +0,0 @@
- (Deleted entire file; moved to intent-driven-dev/skills/.agents/skills/gherkin-authoring/SKILL.md)
```
