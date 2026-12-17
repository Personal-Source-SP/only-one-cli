---
slug: upgrade-eslint-setup-and-rule-skills
created_at: 2026-12-17T17:44:45.000Z
status: concept
---

# Concept: Upgrade ESLint Setup & Rule Authoring Skills

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Sau khi chuẩn hóa kho linter theo cấu trúc `presets/` (rule dạng config theo stack) và `rules/` (custom AST rules theo stack) cùng layout đích `eslint-rules/{presets, rules, custom}` và `eslint.config.mjs` chỉ làm nhiệm vụ `import`, 2 skill `only-one-eslint-setup` và `only-one-eslint-rule` vẫn theo quy trình cũ.
- **Symptom & Defect**:
  - `only-one-eslint-setup` vẫn hỏi chọn mức `<warn|error>`, đổ đồng bộ theo kiểu cũ, chưa lọc sâu theo cấu trúc thư mục thực tế của `src/` nên dễ đề xuất thừa rule không phù hợp repo đích, và chưa yêu cầu chứng minh các dòng `'off'`/`'warn'` khi chuyển đổi `eslint.config.*` cũ.
  - `only-one-eslint-rule` luôn mặc định tạo **Custom AST Rule** cho mọi yêu cầu, thiếu bước ưu tiên cấu hình built-in/ecosystem (**Config-First**), vẫn để `<error|warn>`, và còn ghi sai bước đăng ký custom rule vào `presets/index.js`.
- **Root Cause**: Hai skill chưa được cập nhật đồng bộ với kiến trúc linter 3 thư mục (`presets/`, `rules/`, `custom/`), chuẩn mức 100% `'error'`, và nguyên tắc gộp SSOT / xóa rule thừa.
- **Impact / Blast Radius**: Agent chạy `/only-one-eslint-setup` dễ nạp thừa rule gây nhiễu cho dự án đích; agent chạy `/only-one-eslint-rule` dễ viết custom AST rule dư thừa cho những việc vốn chỉ cần 3 dòng rule config.

### Goal (Target Technical Outcomes)
- **Core Goal**: Nâng cấp đồng bộ cả `only-one-eslint-setup` và `only-one-eslint-rule` theo cú pháp và kiến trúc linter mới: setup gọn đúng bộ rule cần thiết nhất cho source đích, và chỉ tạo custom AST rule khi rule config không đáp ứng được.
- **Acceptance Criteria**:
  - **AC-1 (`only-one-eslint-setup` — Lọc sâu theo Stack + `package.json` + cấu trúc `src/`)**: Trước khi đề xuất, agent quét cả `package.json` (stack, plugin ngoài của `presets/`, gói opt-in như `react-compiler`, `i18next`/`next-intl`) lẫn cấu trúc thư mục `src/` thực tế (ví dụ: Next.js có App Router `src/app/` hay không; NestJS có `dtos/requests` và custom decorator hay không; có `_tests/` hay không) để **chỉ đề xuất bộ preset và rule khớp sát nhất với source hiện tại**, ẩn/loại bỏ các rule không phù hợp kèm lý do ngắn gọn.
  - **AC-2 (`only-one-eslint-setup` — Layout 3 thư mục & Import-Only Config)**: Hướng dẫn đồng bộ đúng 3 thư mục ngang hàng `eslint-rules/{presets, rules, custom}` (bảo vệ bất biến `custom/`), báo rõ `missingPresetPlugins`, và chuyển đổi `eslint.config.mjs` về dạng chỉ làm nhiệm vụ `import` + ghép mảng.
  - **AC-3 (`only-one-eslint-setup` — Kiểm toán `'off'`/`'warn'` & Xóa rule thừa)**: Khóa chuẩn **100% mức `'error'`** (bỏ câu hỏi chọn `warn` hay `error`); với mọi rule đang `'off'`/`'warn'` trong `eslint.config.*` cũ, bắt buộc chứng minh lý do kỹ thuật hoặc nâng lên `'error'`; đề xuất xóa hẳn rule địa phương trùng lặp hoặc không dùng.
  - **AC-4 (`only-one-eslint-rule` — Config-First Decision Gate)**: Thêm cổng quyết định bắt buộc trước khi thiết kế rule:
    - **Nhánh 1 (Rule Config)**: Nếu yêu cầu giải quyết được bằng rule có sẵn của ESLint core hoặc ecosystem (`no-restricted-imports`, `no-restricted-syntax`, `@typescript-eslint/*`, `max-lines`, `max-depth`, `simple-import-sort/*`, `perfectionist/*`...) → đề xuất set trực tiếp vào `presets/<stack>.js` (CLI) hoặc `eslint-rules/custom/index.mjs` (project), mức `'error'`, **không viết custom AST rule**.
    - **Nhánh 2 (Custom AST Rule)**: Chỉ khi rule config không đủ khả năng phân tích ngữ nghĩa AST hoặc autofix đặc thù → đánh giá nâng cấp/gộp SSOT vào custom rule hiện có trước, rồi mới đề xuất tạo mới tại `rules/<group>/` (CLI) hoặc `eslint-rules/custom/` (project).
  - **AC-5 (`only-one-eslint-rule` — Cú pháp mới, SSOT & Zero Dead Rules)**: Khóa mức **`'error'`**; sửa quy trình đăng ký tách bạch hoàn toàn `presets/` (chỉ config rules) và `rules/` (chỉ custom AST rules + `manifest.json` + `index.js`); bắt buộc đề xuất **xóa rule cũ** khi gộp SSOT hoặc thay thế.
  - **AC-6 (Kiểm soát chất lượng Skill & Semver)**: Bump version cho cả 2 skill trong manifest theo `CORE-004`, đảm bảo pass `lint-skill.ts` và có test hợp đồng xác minh đầy đủ các cổng quyết định mới.

## 2. Scope Boundaries
- **In-Scope**:
  - Viết lại quy trình, bảng đề xuất Tiếng Việt và guardrails của `only-one-eslint-setup/SKILL.md`.
  - Viết lại quy trình, Config-First Decision Gate, bảng đề xuất Tiếng Việt và guardrails của `only-one-eslint-rule/SKILL.md` (và kiểm tra tương thích với `assets/rule-template.js`).
  - Bump version 2 skill trong manifest và bổ sung/cập nhật bài test hợp đồng cho 2 skill.
- **Explicit Out-of-Scope**:
  - Không thay đổi logic đồng bộ trong `src/core/linter/sync.ts` hay các file trong `assets/devenv/linter/` (đã nằm trong plan riêng `202612180000-linter-stack-presets-and-import-only-eslint-config`).
  - Không thay đổi các skill khác ngoài `only-one-eslint-setup` và `only-one-eslint-rule`.

## 3. Proposed Solution & Core Mechanism

### Selected Option: Dual-Gate Skill Architecture (Đề xuất đã chốt)
- **Cho `only-one-eslint-setup` — Deep Context Filtering (Option 2 đã chọn)**:
  - Kết hợp dữ liệu từ CLI (`--dry-run --json`) với bước khảo sát nhanh cây thư mục `src/` và `eslint.config.*` cũ để tạo đề xuất **tối giản, sát thực tế nhất**: chỉ bật preset/rule mà source thật sự dùng, giải trình từng rule `'off'`/`'warn'` cũ, xóa rule trùng/thừa, và giữ nguyên `eslint-rules/custom/`.
  - *Trade-off*: Tốn thêm 1 bước đọc nhanh cấu trúc `src/` ở Step 1, đổi lại giảm triệt để false-positive và rác rule khi setup cho repo mới/cũ.
- **Cho `only-one-eslint-rule` — Config-First + SSOT Decision Tree**:
  - Mọi yêu cầu đi qua 3 tầng lọc theo thứ tự: **1. Rule Config có làm được không?** → **2. Custom Rule hiện có nâng cấp/gộp SSOT được không?** → **3. Tạo Custom AST Rule mới**.
  - Báo cáo đề xuất Tiếng Việt hiển thị rõ **Loại giải pháp (`Rule Config` hay `Custom AST Rule`)**, **Thư mục/Tệp đích**, **Rule cũ sẽ xóa (nếu gộp SSOT)**, **Mức độ (`error`)**, và ví dụ **Trước / Sau** trước khi chờ xác nhận.

### Conceptual Flow / Domain Model
```mermaid
flowchart TD
    subgraph SetupSkill ["Quy trình /only-one-eslint-setup"]
        S1["Quét stack, package.json, và cấu trúc src/ thực tế"]
        S2["Lọc bộ presets và rules sát nhất cho source đích"]
        S3["Kiểm toán rule off/warn cũ và rule địa phương trùng"]
        S4["Trình bảng đề xuất Tiếng Việt và chờ xác nhận"]
        S5["Đồng bộ eslint-rules/(presets, rules, custom) và eslint.config.mjs import-only"]
        S1 --> S2 --> S3 --> S4 --> S5
    end

    subgraph RuleSkill ["Quy trình /only-one-eslint-rule"]
        R1["Phân tích yêu cầu rule và quét presets/ + rules/ hiện có"]
        R2{"Rule Config giải quyết được không?"}
        R3["Đề xuất set Rule Config (presets/ hoặc custom/index.mjs) mức error"]
        R4{"Trùng miền logic với Custom Rule cũ?"}
        R5["Đề xuất nâng cấp hoặc gộp SSOT và xóa rule cũ"]
        R6["Đề xuất tạo Custom AST Rule mới (rules/ hoặc custom/)"]
        R7["Trình báo cáo Before/After và chờ xác nhận"]
        R1 --> R2
        R2 -->|"Có"| R3 --> R7
        R2 -->|"Không"| R4
        R4 -->|"Có"| R5 --> R7
        R4 -->|"Không"| R6 --> R7
    end
```

### Ma trận lọc sâu cho `/only-one-eslint-setup` (Lọc đúng source cần thiết nhất)
| Tín hiệu khảo sát từ repo đích | Ảnh hưởng tới bộ đề xuất |
| :--- | :--- |
| Stack trong `package.json` (`next`/`react`, `@nestjs/core`, `vitest`/`jest`) | Chỉ nạp đúng cặp `presets/<stack>.js` + `rules/<stack>/` tương ứng; luôn có `global`. |
| Plugin ngoài trong `package.json` | Đối chiếu `missingPresetPlugins`; báo rõ gói thiếu cần cài hoặc loại trừ phần phụ thuộc gói chưa cài. |
| Gói opt-in (`eslint-plugin-react-compiler`, `next-intl`/`i18next`, design tokens) | Chỉ bật `no-manual-memo`, `strict-i18n`, `strict-design-tokens` khi phát hiện dự án thực sự dùng. |
| Cấu trúc `src/` thực tế (`src/app/`, `dtos/requests/`, `_tests/`, custom decorators) | Loại khỏi đề xuất các rule gắn cấu trúc thư mục mà repo không áp dụng (kèm ghi chú lý do bỏ qua). |
| Rule `'off'` / `'warn'` và local rules trong `eslint.config.*` cũ | Mọi `'off'`/`'warn'` phải có chứng minh kỹ thuật, nếu không thì nâng `'error'`; rule trùng/không dùng đề xuất xóa hẳn. |

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Agent chọn sai giữa Rule Config và Custom AST Rule trong `/only-one-eslint-rule`**
  - *Mặt tiêu cực / Nguy cơ*: Viết custom AST rule rườm rà cho việc `no-restricted-imports` hoặc `no-restricted-syntax` làm được, hoặc cố nhồi logic AST phức tạp vào regex `no-restricted-syntax` dễ gãy.
  - *Cơ chế phòng vệ*: Ghi rõ tiêu chí ranh giới trong `SKILL.md` (Config cho cấm import/pattern tĩnh/giới hạn số lượng/sắp xếp plugin có sẵn; Custom AST Rule khi cần phân tích scope biến, quan hệ nhiều câu lệnh, hoặc autofix tùy biến).
- **Rủi ro 2: Lọc quá tay trong `/only-one-eslint-setup` làm bỏ sót rule bảo vệ quan trọng**
  - *Mặt tiêu cực / Nguy cơ*: Khi dự án mới khởi tạo (chưa có thư mục `src/app/` hay `dtos/`), lọc theo cấu trúc `src/` có thể bỏ nhầm rule chuẩn của stack.
  - *Cơ chế phòng vệ*: Phân biệt rõ dự án **chưa có code (greenfield)** với dự án **đã có cấu trúc ổn định (brownfield)**; luôn hiển thị mục **Rule đã lược bỏ (kèm lý do)** trong báo cáo để người dùng dễ bật lại nếu muốn.
- **Rủi ro 3: Ghi đè `eslint-rules/custom/` hoặc phá vỡ Proposal-First Gate**
  - *Mặt tiêu cực / Nguy cơ*: Agent tự ý sửa `eslint.config.mjs` hoặc xóa rule địa phương trước khi người dùng duyệt.
  - *Cơ chế phòng vệ*: Khóa cứng Proposal-First Approval Gate và bất biến bảo vệ `eslint-rules/custom/` trong cả 2 skill, kiểm chứng bằng test hợp đồng.
