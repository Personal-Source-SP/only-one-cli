---
slug: linter-stack-presets-and-import-only-eslint-config
created_at: 2026-12-17T17:00:32.312Z
status: concept
---

# Concept: Linter Stack Presets & Import-Only ESLint Config

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Khi quản trị bộ quy tắc ESLint v9 qua kho linter chuẩn của `only-one-cli` cho nhiều dự án (Node/CLI, NestJS BE, Next.js FE).
- **Symptom & Defect**:
  - Thư mục `presets/` trong kho linter chuẩn chỉ chứa 1 tệp cũ gắn nhãn `custom/*`, không có bộ quy tắc built-in và ecosystem.
  - Các quy tắc built-in (`padding-line-between-statements`, `naming-convention`, `simple-import-sort`, `max-lines`, `max-depth`, `no-floating-promises`, `perfectionist`, `react-compiler`) nằm rải rác và lặp lại thủ công trong các tệp cấu hình gốc (`eslint.config.mjs` / `eslint.config.js`).
  - Tệp `eslint.config.mjs` ở gốc dự án phình to (100–300 dòng), trộn lẫn quy tắc chuẩn chung với quy tắc nghiệp vụ đặc thù.
- **Root Cause**: Kho linter mới chuẩn hóa tầng Custom AST Rules (`rules/` theo 6 nhóm stack) nhưng chưa tổ chức tầng Built-in & Ecosystem Presets (`presets/` theo stack) và chưa tách lớp cho tệp `eslint.config.mjs`.
- **Impact / Blast Radius**: Người dùng khó kiểm soát quy tắc nào dùng chung hay riêng theo stack; dễ lệch chuẩn giữa các repo; nâng cấp linter dễ xung đột với rule nghiệp vụ riêng.

### Goal (Target Technical Outcomes)
- **Core Goal**: Chuẩn hóa kho linter (`presets/` chứa rule dạng config chia theo phân loại, `rules/` chứa custom AST rule chia theo phân loại) để setup nhanh nhất cho mọi loại dự án (Next.js FE, NestJS BE, Node/CLI) với cấu trúc đích đồng nhất `eslint-rules/{presets, rules, custom}` và tệp `eslint.config.mjs` chỉ làm nhiệm vụ `import`.
- **Acceptance Criteria**:
  - **AC-1 (Kho nguồn 2 thư mục đối xứng)**: Trong kho linter chuẩn của CLI, tách rạch ròi 2 thư mục:
    - `presets/`: Chứa toàn bộ quy tắc dạng config (built-in & ecosystem), tách tệp theo phân loại (`global.js`, `nestjs.js`, `nextjs.js`, `index.js`).
    - `rules/`: Chứa toàn bộ custom AST rules (`only-one/*`), chia theo phân loại (`global/`, `nestjs/`, `nextjs/`, `tests/`, `design-system/`, `i18n/`).
  - **AC-2 (Cấu trúc đích `eslint-rules/` đồng nhất 3 thư mục)**: Khi chạy setup linter cho bất kỳ dự án nào (Next.js, NestJS, Node/CLI), thư mục `eslint-rules/` được tạo/đồng bộ theo đúng 3 thư mục ngang hàng:
    - `eslint-rules/presets/`: Bộ config presets phù hợp stack dự án (CLI quản lý).
    - `eslint-rules/rules/`: Bộ custom AST rules phù hợp stack dự án, giữ nguyên phân loại thư mục con (CLI quản lý).
    - `eslint-rules/custom/`: Chứa rule nghiệp vụ & overrides đặc thù của dự án — **bất biến (protected), CLI không bao giờ sửa hay ghi đè** khi cài lại hoặc nâng cấp.
  - **AC-3 (Độ phủ quy tắc built-in & ecosystem trong `presets/`)**: Gom đầy đủ nhóm quy tắc chuẩn từ 3 cấu hình mẫu (Node/CLI, NestJS BE, Next.js FE) vào đúng tệp phân loại:
    - `global.js`: TypeScript style & formatting, code quality & anti-patterns (gồm `max-depth`, `max-lines`, cấm tự viết lại hàm tiện ích `lodash`), và import sorting/organization.
    - `nestjs.js`: Async & backend safety (type-checked promise safety, `no-console`, `import/no-cycle`) và NestJS compatibility (tắt rule xung đột, cấm import `Logger` trực tiếp từ `@nestjs/common`).
    - `nextjs.js`: Next.js / React core (`react-compiler`, `react/no-multi-comp`, `no-relative-import-paths`, giới hạn dòng `page.tsx`, nhóm import chuẩn FE) và `perfectionist` ordering.
  - **AC-4 (Import-only `eslint.config.mjs`)**: Tệp `eslint.config.mjs` chuẩn tại gốc dự án chỉ import và ghép mảng 3 lớp (`presets`, `rules`, `custom`), không định nghĩa rule thủ công trực tiếp ở gốc.
  - **AC-5 (Đồng bộ nhanh & kiểm tra phụ thuộc)**: Cơ chế cài đặt linter của CLI và skill `/only-one-eslint-setup` hỗ trợ setup nhanh theo stack (Next.js, NestJS, Node/CLI), đồng bộ cả `presets/` lẫn `rules/`, giữ nguyên `custom/`, và kiểm tra cảnh báo plugin ngoài còn thiếu trước khi kích hoạt.
  - **AC-6 (Gộp rule trùng, xóa rule thừa & khóa nghiêm mức `'error'`)**:
    - **Xóa sạch custom rule không còn dùng**: Khi gộp `no-blank-line-after-declaration` thành `statement-spacing`, xóa hẳn tệp `no-blank-line-after-declaration` cũ và mọi custom rule thừa không còn tham chiếu.
    - **Zero `'off'` / Zero `'warn'`**: Toàn bộ rule cấu hình trong `presets/` và `rules/` bắt buộc dùng mức **`'error'`**; không khai báo rule nào với mức `'off'` hoặc `'warn'` (rule không dùng thì không khai báo thay vì để `'off'`).
    - Hợp nhất toàn bộ 8 nhóm rule trùng/chồng chéo đã rà soát giữa CLI, BE và FE thành 1 nguồn chân lý duy nhất (SSOT):
      1. Gộp `padding-line-between-statements` và `only-one/no-blank-line-after-declaration` thành 1 custom rule duy nhất `only-one/statement-spacing` (bỏ hẳn `padding-line-between-statements` khỏi `presets/global.js`, tự nhường top-level `.tsx` và `use*.ts` cho `declaration-order`).
      2. Mở rộng `only-one/interface-member-ordering` xử lý cả `interface` lẫn `object type` (`TSTypeLiteral`) và bỏ `perfectionist/sort-interfaces`, `perfectionist/sort-object-types`.
      3. Bỏ `@typescript-eslint/no-unnecessary-type-assertion` ở `presets/nestjs.js` (giữ `only-one/no-type-assertion` cho `as T` và `@typescript-eslint/no-non-null-assertion` cho `!`).
      4. Tách vai `only-one/async-safety` (có option tắt phần check `return await` khi chạy trên NestJS đã có type-checked `@typescript-eslint/return-await`).
      5. Giữ 1 bản cấm tự viết lại hàm `lodash` (`no-restricted-syntax`) trong `presets/global.js`.
      6. Giữ 1 bản cấm `Logger` mặc định của `@nestjs/common` (`no-restricted-imports`) trong `presets/nestjs.js`.
      7. Cho `only-one/object-key-order` bỏ qua `return { ... }` cấp top-level trong `src/app/**/hooks/use*.ts` để `declaration-order` quản lý duy nhất.
      8. Thống nhất `@typescript-eslint/no-unused-vars` (`error`, bỏ qua `^_`) và `@typescript-eslint/no-unused-expressions` (`error`, cho phép short-circuit và ternary) trong `presets/global.js`.
  - **AC-7 (Áp dụng thực tế cho `only-one-cli`)**: Chuyển đổi chính thư mục `eslint-rules/` và `eslint.config.mjs` của repo `only-one-cli` sang cấu trúc 3 thư mục (`presets/`, `rules/`, `custom/`) + import-only và vượt qua toàn bộ kiểm tra lint/test/build hiện tại.

## 2. Scope Boundaries
- **In-Scope**:
  - Tái cấu trúc thư mục `presets/` trong kho linter chuẩn của `only-one-cli` thành các tệp theo phân loại stack (`global.js`, `nestjs.js`, `nextjs.js`) cùng tệp tổng hợp `index.js`, loại bỏ map `custom/*` cũ.
  - Gộp và chỉnh sửa đúng 4 custom rules liên quan đến triệt tiêu xung đột SSOT (`statement-spacing` thay thế `no-blank-line-after-declaration`, mở rộng `interface-member-ordering`, bỏ qua hook return trong `object-key-order`, thêm option tắt trùng `return-await` trong `async-safety`) kèm unit tests đầy đủ.
  - Thiết kế cơ chế khai báo metadata cho presets (nhóm stack, mô tả, danh sách plugin ngoài bắt buộc) để CLI và `/only-one-eslint-setup` quản lý minh bạch.
  - Cập nhật cơ chế đồng bộ linter của CLI và quy trình `/only-one-eslint-setup` để đồng bộ `presets/` và `rules/` vào `eslint-rules/{presets, rules}`, bảo vệ bất biến `eslint-rules/custom/`, và đề xuất mẫu `eslint.config.mjs` import-only.
  - Áp dụng cấu trúc mới trực tiếp cho `eslint-rules/` và `eslint.config.mjs` của repo `only-one-cli` và cập nhật bộ test xác minh hợp đồng linter.
- **Explicit Out-of-Scope**:
  - Không chỉnh sửa trực tiếp tệp cấu hình trong 2 repo ngoài (`cii-tms-be` và `cii-tms-fe`) trong đợt này; 2 repo đó chỉ đóng vai trò nguồn đối chiếu và sẽ đồng bộ sau qua `/only-one-eslint-setup`.
  - Không thay đổi logic AST của 34 custom rules còn lại ngoài 4 rule thuộc diện gộp SSOT nêu trên.
  - Không tự động cài đặt gói npm plugin ngoài vào `package.json` của dự án đích khi chưa có xác nhận người dùng.

## 3. Proposed Solution & Core Mechanism

### Selected Option: 3-Layer Import Assembly (Đề xuất đã chốt)
So sánh 3 phương án kiến trúc cho `eslint.config.mjs`:
- **Option 1 — 3-Layer Import Assembly (Đã chọn)**: Đóng gói cấu hình trong thư mục `eslint-rules/` thành 3 lớp độc lập (Lớp 1: Stack Presets do CLI quản lý; Lớp 2: Only-One Custom AST Rules do CLI quản lý; Lớp 3: Project Custom & Overrides do dự án quản lý). Tệp `eslint.config.mjs` chỉ import và ghép mảng 3 lớp này.
  - *Ưu điểm*: Rất gọn (~10–15 dòng), phân ranh giới tuyệt đối giữa chuẩn CLI và nghiệp vụ dự án, nâng cấp CLI không ghi đè override riêng.
  - *Trade-off*: Mọi tùy biến cục bộ của dự án phải đặt trong lớp `custom/` thay vì sửa trực tiếp vào lớp presets.
- **Option 2 — Modular Config Fragments (Loại)**: Import 8–12 mảnh cấu hình lẻ trực tiếp ở `eslint.config.mjs`; khó kiểm soát thứ tự `prettier` và làm tệp gốc vẫn rườm rà.
- **Option 3 — Single Factory Wrapper (Loại)**: Ẩn cấu trúc Flat Config sau 1 hàm cấu hình duy nhất; kém minh bạch khi gỡ lỗi hoặc gắn thêm plugin đặc thù.

### Core Mechanism
- **Hai kho rõ vai trò trong bộ linter chuẩn**:
  - `rules/`: Chứa hoàn toàn Custom AST Rules tự viết (`only-one/*`), không phụ thuộc plugin ngoài.
  - `presets/`: Chứa toàn bộ cấu hình bật/tắt Built-in & Ecosystem Rules, tách 1 tệp cho mỗi phân loại stack (`global.js`, `nestjs.js`, `nextjs.js`) và `index.js` tổng hợp kèm metadata plugin yêu cầu.
- **Khóa thứ tự Flat Config**: Luồng ghép mảng tuân thủ thứ tự cố định: Base/Ignores → Stack Presets → Only-One Custom Rules → Project Custom & Overrides → Prettier tương thích (hoặc đặt đúng vị trí để không vô hiệu hóa rule spacing có chủ đích).
- **Kiểm tra phụ thuộc minh bạch**: Mỗi preset khai báo danh sách plugin ngoài yêu cầu; khi đồng bộ, công cụ đối chiếu với `package.json` của dự án để chỉ bật preset đủ điều kiện hoặc báo rõ gói cần cài thêm.

### Conceptual Flow / Domain Model
```mermaid
flowchart LR
    subgraph LinterStore ["Kho chuẩn CLI (devenv linter)"]
        PresetsStore["presets/ (global.js, nestjs.js, nextjs.js, index.js)"]
        RulesStore["rules/ theo stack (38 custom AST rules)"]
    end

    subgraph SyncGate ["Cơ chế đồng bộ CLI và only-one-eslint-setup"]
        Detect["Nhận diện stack và kiểm tra plugin ngoài"]
        Report["Báo cáo nhóm preset và plugin còn thiếu"]
    end

    subgraph ProjectRules ["Thư mục eslint-rules/ tại Project (3 thư mục ngang hàng)"]
        L1["eslint-rules/presets/ (Config presets theo stack - CLI quản lý)"]
        L2["eslint-rules/rules/ (Custom AST rules theo stack - CLI quản lý)"]
        L3["eslint-rules/custom/ (Rule nghiệp vụ riêng - KHÔNG sửa)"]
    end

    Entry["eslint.config.mjs (Chỉ import và ghép mảng)"]

    PresetsStore --> Detect
    RulesStore --> Detect
    Detect --> Report
    Report --> L1
    Report --> L2
    L1 --> Entry
    L2 --> Entry
    L3 --> Entry
```

### Bảng phân loại chi tiết toàn bộ rule không phải custom trong `presets/`

#### 1. `presets/global.js` (Dùng chung cho mọi repo TypeScript/Node/BE/FE — 100% mức `error`)
| Nhóm rule | Danh sách rule chính xác (mọi rule đều ở mức `error`, không có `off`/`warn`) | Nguồn gốc | Plugin ngoài yêu cầu |
| :--- | :--- | :--- | :--- |
| **`typescript-style`** | `no-empty` (`error`, allowEmptyCatch), `@typescript-eslint/no-unused-vars` (`error`, bỏ qua `^_`), `@typescript-eslint/no-unused-expressions` (`error`, allowShortCircuit/Ternary), `@typescript-eslint/no-explicit-any` (`error`), `@typescript-eslint/consistent-type-imports` (`error`, separate-type-imports), `@typescript-eslint/naming-convention` (`error`, `interface` PascalCase `^I[A-Z]`), `@typescript-eslint/no-non-null-assertion` (`error`), `@typescript-eslint/no-namespace` (`error`), `no-undef` (`error`, typeof cho `**/*.d.ts`) *(không khai báo `padding-line-between-statements`, `no-control-regex`, `no-unused-vars`)* | `only-one-cli`, `cii-tms-be`, `cii-tms-fe` | `@eslint/js`, `typescript-eslint` |
| **`code-quality`** | `eqeqeq` (`error`, always), `no-nested-ternary` (`error`), `max-depth` (`error`, tối đa 3), `max-lines` (`error`, 500 dòng, bỏ qua dòng trống và comment), `no-restricted-syntax` (`error`, cấm tự viết lại 13 hàm tiện ích `lodash`: `debounce`, `throttle`, `cloneDeep`, `deepClone`, `groupBy`, `keyBy`, `isEqual`, `deepEqual`, `uniqBy`, `pick`, `omit`, `isEmpty`, `deepMerge`) | `only-one-cli`, `cii-tms-be` | ESLint core |
| **`imports`** | `import/first` (`error`), `import/newline-after-import` (`error`), `import/no-duplicates` (`error`), `simple-import-sort/imports` (`error`, nhóm Node builtin → external → `@/` → relative), `simple-import-sort/exports` (`error`) | `only-one-cli`, `cii-tms-be` | `eslint-plugin-simple-import-sort`, `eslint-plugin-import` |
| **`formatting`** | Tích hợp `eslint-config-prettier` (tắt rule format xung đột) và tùy chọn `prettier/prettier` (`error`, semi, singleQuote, trailingComma all, printWidth 100, tabWidth 4) | `only-one-cli`, `cii-tms-be`, `cii-tms-fe` | `eslint-config-prettier`, `eslint-plugin-prettier` (tùy chọn) |

#### 2. `presets/nestjs.js` (Đặc thù Backend / NestJS — 100% mức `error`)
| Nhóm rule | Danh sách rule chính xác (mọi rule đều ở mức `error`, không có `off`/`warn`) | Nguồn gốc | Plugin ngoài yêu cầu |
| :--- | :--- | :--- | :--- |
| **`async-safety`** | `@typescript-eslint/no-floating-promises` (`error`), `@typescript-eslint/no-misused-promises` (`error`), `@typescript-eslint/await-thenable` (`error`), `@typescript-eslint/return-await` (`error`, `in-try-catch`), `@typescript-eslint/only-throw-error` (`error`), `no-console` (`error`), `import/no-cycle` (`error`) *(đã bỏ `no-unnecessary-type-assertion` vì trùng với `only-one/no-type-assertion` + `no-non-null-assertion`)* | `cii-tms-be` | `@typescript-eslint` (type-checked), `eslint-plugin-import` |
| **`nestjs-compat`** | `no-restricted-imports` (`error`, cấm import `Logger` trực tiếp từ `@nestjs/common`) *(không khai báo bất kỳ rule `off` nào)* | `cii-tms-be` | ESLint core |

#### 3. `presets/nextjs.js` (Đặc thù Frontend / Next.js — 100% mức `error`)
| Nhóm rule | Danh sách rule chính xác (mọi rule đều ở mức `error`, không có `off`/`warn`) | Nguồn gốc | Plugin ngoài yêu cầu |
| :--- | :--- | :--- | :--- |
| **`nextjs-core`** | `react-compiler/react-compiler` (`error`), `react/no-multi-comp` (`error`), `no-relative-import-paths/no-relative-import-paths` (`error`, `rootDir: src`, `prefix: @`, `allowSameFolder: true`; `allowedDepth: 2` cho `src/app/**`), `no-restricted-syntax` (`error`, cấm `ExportDefaultDeclaration` trong `src/components/**`), `max-lines` (`error`, 300 dòng cho `src/app/**/page.tsx`) | `cii-tms-fe` | `eslint-config-next`, `eslint-plugin-react-compiler`, `eslint-plugin-no-relative-import-paths` |
| **`nextjs-imports`** | `simple-import-sort/imports` (`error`, nhóm FE: `react`/`next`/external → `@/` và alias nội bộ → relative → `.css`/`.scss`), `simple-import-sort/exports` (`error`) | `cii-tms-fe` | `eslint-plugin-simple-import-sort` |
| **`perfectionist`** | `perfectionist/sort-jsx-props` (`error`, theo độ dài + gom handler `^on[A-Z]` cuối) *(đã bỏ `sort-interfaces` và `sort-object-types` vì gộp SSOT vào `only-one/interface-member-ordering`)* | `cii-tms-fe` | `eslint-plugin-perfectionist` |

#### 4. Bảng gộp rule SSOT & Triệt tiêu xung đột (8 mục đã chốt)
| # | Nhóm logic | Rule cũ bị gộp / xóa | Rule SSOT duy nhất (`error`) | Kết quả đạt được |
| :--- | :--- | :--- | :--- | :--- |
| **1** | Dòng trống giữa câu lệnh | Xóa `only-one/no-blank-line-after-declaration`; bỏ `padding-line-between-statements` | `only-one/statement-spacing` | Tự cách dòng trước `return`/control blocks và sau block nhiều dòng; tự liền dòng khi `const/let` trước `if`/`return`/method dùng biến và `logger.*()` trước `throw`; tự nhường top-level `.tsx` & `use*.ts` cho `declaration-order`. |
| **2** | Sắp xếp member `interface` & `object type` | Bỏ `perfectionist/sort-interfaces` & `perfectionist/sort-object-types` | `only-one/interface-member-ordering` | Một chuẩn duy nhất cho cả `interface` và `TSTypeLiteral` (data → handler, ngắn → dài tính cả `\| null`/`\| undefined`), không phải tắt tay rule ở FE. |
| **3** | Cấm ép kiểu `as T` & `!` | Bỏ `@typescript-eslint/no-unnecessary-type-assertion` | `only-one/no-type-assertion` + `@typescript-eslint/no-non-null-assertion` | Báo đúng 1 lỗi `error` cho `as T` và 1 lỗi `error` cho `!`, không trùng đôi. |
| **4** | An toàn `async` & `return await` | Bỏ phần check `return await` trùng trong `only-one/async-safety` khi chạy BE | `only-one/async-safety` (`*Async`) + `@typescript-eslint/return-await` (BE) | Không báo 2 lỗi trùng trên cùng 1 dòng `return await` ở NestJS. |
| **5** | Cấm tự viết lại hàm `lodash` | Xóa `project-custom/no-custom-lodash-utils` (BE) | `no-restricted-syntax` trong `presets/global.js` | Một nguồn duy nhất tại `presets/global.js`, bỏ tệp custom trùng ở BE. |
| **6** | Cấm `Logger` mặc định NestJS | Xóa `project-custom/no-nestjs-default-logger` (BE) | `no-restricted-imports` trong `presets/nestjs.js` | Một nguồn duy nhất tại `presets/nestjs.js`, bỏ tệp custom trùng ở BE. |
| **7** | Sắp xếp key của Object | Loại trừ vùng giao nhau của `only-one/object-key-order` trong `use*.ts` | `only-one/object-key-order` + `only-one/declaration-order` (tách phạm vi) | `object-key-order` bỏ qua `return { ... }` top-level trong `src/app/**/hooks/use*.ts`, không xung đột với `declaration-order`. |
| **8** | Biến & biểu thức không dùng | Bỏ mọi override `off`/`warn` lệch nhau giữa CLI, BE, FE | Bộ chuẩn `error` trong `presets/global.js` | Thống nhất `@typescript-eslint/no-unused-vars: error` (`^_`) và `@typescript-eslint/no-unused-expressions: error` (short-circuit/ternary), không dùng `off`/`warn`. |

#### 5. Bảng chứng minh xử lý toàn bộ rule `'off'` và `'warn'` từ 3 repo nguồn
| Rule cũ | Nguồn | Chứng minh kỹ thuật | Quyết định cuối |
| :--- | :--- | :--- | :--- |
| `@typescript-eslint/no-unused-expressions` (`off`) | BE | Không chứng minh được lý do tắt hẳn; chỉ cần bật `allowShortCircuit` và `allowTernary`. | Nâng lên `'error'` trong `presets/global.js` |
| `@typescript-eslint/no-unused-vars` (`off`/`warn`) | FE, BE, CLI | Không chứng minh được lý do tắt/hạ mức; để lọt biến và import chết. | Nâng lên `'error'` (bỏ qua `^_`) trong `presets/global.js` |
| `@typescript-eslint/no-var-requires` (`off`) | FE | Không chứng minh được; đã đổi tên thành `no-require-imports`, ESM không dùng `require()`. | Bỏ `'off'`, giữ `'error'` mặc định |
| `no-control-regex` (`off`) | CLI | Không chứng minh được ở mức global; chỉ vài tệp strip ANSI của CLI cần xử lý riêng. | Giữ `'error'` ở global; xử lý cục bộ tại `custom/` của CLI nếu cần |
| `only-one/interface-member-ordering` (`off`) | FE | Trước tắt vì trùng `perfectionist/sort-interfaces`, nay đã gộp SSOT. | Giữ `'error'` |
| `@typescript-eslint/interface-name-prefix` & `no-unused-vars-experimental` (`off`) | BE | Đã bị xóa hoàn toàn từ `@typescript-eslint` v4+. | Xóa bỏ |
| `@typescript-eslint/explicit-function-return-type` (`off`) | BE | Mặc định vốn không bật trong `tseslint.configs.recommended`. | Không khai báo |
| `no-unused-vars` gốc JS & `import/named` (`off`) | BE, FE | Hợp lệ kỹ thuật nhưng đã được `tseslint.configs.recommended` và `importPlugin.flatConfigs.typescript` tự tắt sẵn. | Không cần viết `'off'` trong `presets/` |
| `import/no-named-as-default` & `no-named-as-default-member` (`off`) | BE | Hợp lệ kỹ thuật do hay báo giả với thư viện CJS cũ khi spread `importPlugin.flatConfigs.recommended`. | Bật đích danh 4 rule `import/*` cần dùng thay vì spread `recommended` → 0 dòng `'off'` |
| Rule source code trên `**/*.d.ts` (`off`) | FE | Hợp lệ kỹ thuật vì file ambient `*.d.ts` phải giữ đúng tên interface thư viện ngoài. | Loại trừ `**/*.d.ts` khỏi phạm vi `files`/`ignores` → 0 dòng `'off'` |
| `no-explicit-any`, `no-non-null-assertion`, `max-lines`, `import/no-cycle` (`warn`) | CLI, BE, FE | Không chứng minh được lý do để cảnh báo mềm. | Nâng 100% lên `'error'` |

#### 6. Loại trừ — Giữ lại tại `custom/` của từng dự án (KHÔNG đưa vào `presets/` chung)
| Dự án | Quy tắc đặc thù giữ ở `custom/` | Lý do không đưa vào kho chung |
| :--- | :--- | :--- |
| **`only-one-cli`** | Cấu hình layer `only-one/architectural-boundaries` (`/src/core/` không import `/src/commands/`, `/src/cli/`) | Phụ thuộc cấu trúc thư mục riêng của CLI |
| **`cii-tms-be`** | Ngoại lệ `bank-crawler/drivers/**/*.specs.ts`, `src/database/**/*.polyfill.ts`, danh sách `allowedFolders` của `tests-folder-layout`, đường dẫn `LoggerService` cụ thể của dự án | Phụ thuộc tên module và đường dẫn nội bộ BE |
| **`cii-tms-fe`** | Cấm import `antd` trực tiếp ngoài `custom-antd`, cấm `CSS_MODULE`, cấm `CustomForm`/`CustomTable`/`CustomModal`/`CustomDrawer`, cấm `#hex` trong `style`/`className`, `react/forbid-elements` (`RAW_HTML` trong `src/app/**`) | Phụ thuộc Design System và UI wrapper nội bộ FE |

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Thiếu plugin ngoài khi nạp preset (Dependency Drift)**
  - *Mặt tiêu cực / Nguy cơ*: Dự án đích chưa cài plugin ngoài (như `eslint-plugin-perfectionist` hoặc `eslint-plugin-import`) khiến ESLint báo lỗi crash ngay khi chạy.
  - *Cơ chế phòng vệ*: Khai báo danh sách plugin bắt buộc cho từng preset trong metadata; bộ cài đặt và `/only-one-eslint-setup` kiểm tra `package.json` trước khi kích hoạt, hiển thị danh sách gói thiếu để người dùng xác nhận hoặc bỏ qua preset đó.
- **Rủi ro 2: Xung đột thứ tự Flat Config và Prettier**
  - *Mặt tiêu cực / Nguy cơ*: Đặt `eslint-config-prettier` sai vị trí có thể xung đột với các rule định dạng hoặc làm mất hiệu lực của `only-one/statement-spacing` và `only-one/jsx-spacing`.
  - *Cơ chế phòng vệ*: Khóa thứ tự ưu tiên chuẩn giữa 3 lớp (`presets` → `rules` → `custom`), đồng thời thay thế `padding-line-between-statements` bằng `only-one/statement-spacing` và gộp `sort-interfaces`/`sort-object-types` vào `only-one/interface-member-ordering` để triệt tiêu xung đột từ gốc.
- **Rủi ro 3: Lệch chuẩn module CJS và ESM giữa các dự án**
  - *Mặt tiêu cực / Nguy cơ*: Dự án dùng `eslint.config.js` (CommonJS) nhập cấu hình ESM có thể gặp lỗi `require` hoặc sai `.default`.
  - *Cơ chế phòng vệ*: Chuẩn hóa toàn bộ tệp cấu hình và presets xuất theo chuẩn ESM (`.mjs` / ESLint v9 Flat Config) và hướng dẫn chuyển đổi rõ ràng trong `/only-one-eslint-setup`.
- **Rủi ro 4: Đứt gãy tương thích ngược trong test hiện có của `only-one-cli`**
  - *Mặt tiêu cực / Nguy cơ*: Các bài test cũ đang kiểm tra cấu trúc `presets` cũ (vốn map `custom/*`) sẽ thất bại khi thay đổi cấu trúc `presets/`.
  - *Cơ chế phòng vệ*: Cập nhật đồng bộ tệp export linter và bộ test hợp đồng để kiểm tra cấu trúc `presets/` mới theo stack, đồng thời thêm assertion bắt buộc xác minh **0 rule ở mức `'off'` hoặc `'warn'`** trong toàn bộ `presets/` và `manifest.json`.
- **Rủi ro 5: Nâng toàn bộ `'warn'` lên `'error'` làm lộ vi phạm cũ trong `only-one-cli`**
  - *Mặt tiêu cực / Nguy cơ*: Khi loại bỏ hoàn toàn `'off'`/`'warn'` (như `no-explicit-any`, `no-unused-vars`, `max-lines`) để đồng bộ mức `'error'`, các cảnh báo cũ trong `src/` hoặc `test/` của `only-one-cli` sẽ thành lỗi lint.
  - *Cơ chế phòng vệ*: Ở bước `/only-one-plan` và `/only-one-apply`, rà soát và xử lý dứt điểm mọi lỗi lint phát sinh thay vì hạ mức về `'warn'` hoặc tắt `'off'`.
