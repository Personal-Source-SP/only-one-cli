---
slug: comprehensive-linter-stack-and-clean-code-upgrade
created_at: 2026-12-19T07:25:51.442Z
status: concept
---

# Concept: Comprehensive Linter Stack Presets, Semantic Rules, Test and Design System Upgrade

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Khi triển khai chuẩn ESLint từ kho linter dùng chung sang các dự án FE (ReactJS, NextJS), BE (NestJS), TypeScript, Test (Jest) và Design System (Antd, TailwindCSS).
- **Symptom & Defect**:
  - Tên `global` trong `presets/` và `rules/` quá chung chung, gây hiểu lầm về trách nhiệm từng rule.
  - Chưa tách biệt phần dùng chung cho ReactJS thuần với phần đặc thù NextJS.
  - Thiếu preset riêng cho TypeScript, Imports, Clean Code/SOLID (`sonarjs` và built-in rules), Jest và Design System (Antd, TailwindCSS).
  - Thiếu rule kiểm soát cấu trúc test theo User Story và rule cấu hình chặn component Antd thô để đi qua wrapper nội bộ.
- **Root Cause**: Bộ linter hiện tại gom lẫn TypeScript style, code quality và import sorting vào `global`, đồng thời ưu tiên bổ sung rule theo từng dự án rời rạc thay vì phân rã theo mô-đun trách nhiệm chuẩn Clean Code + SOLID.
- **Impact / Blast Radius**: Dự án ReactJS thuần bị dính rule NextJS; repo Vitest khó tái sử dụng rule test chung; thiếu cổng chặn sớm lỗi Clean Code, thiết kế test và Design System ở mức `"error"`.

### Goal (Target Technical Outcomes)
- **Core Goal**: Chuẩn hóa toàn diện kho linter theo kiến trúc phân tầng rõ nghĩa (**presets / rules / custom** + config gốc chỉ import), ưu tiên tối đa plugin/rule config chuẩn cộng đồng ở mức `"error"` trước khi viết custom rule.
- **Acceptance Criteria**:
  - Loại bỏ hoàn toàn tên mơ hồ (`global`, `base`) ở cả `presets/` và `rules/`.
  - `presets/` gồm 8 module độc lập đúng phạm vi (`typescript`, `clean-code`, `imports`, `reactjs`, `nextjs`, `nestjs`, `jest`, `design-system`) và barrel `index`.
  - `rules/` gồm 9 nhóm thư mục rõ nghĩa (`architecture`, `typescript`, `clean-code`, `reactjs`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`).
  - `custom/` của dự án đích luôn bất biến (CLI tuyệt đối không ghi đè hoặc xóa).
  - File cấu hình gốc chỉ làm nhiệm vụ import từ 3 thư mục trên.
  - Toàn bộ rule trong `presets/` sử dụng mức `"error"` (không có `"warn"` hoặc `"off"` thiếu chứng minh kỹ thuật).
  - Bổ sung custom rule `user-story-structure` (quy ước `describe`/`it` theo User Story hoặc Given-When-Then và nhóm kịch bản `happy`/`edge`/`error`, có thể cấu hình).
  - Bổ sung custom rule `no-raw-ui-primitives` (chặn component Antd thô như `Form`, `Table`, `Modal`, `Drawer` theo cấu hình wrapper của từng dự án trong `custom/`).
  - Cập nhật đồng bộ cơ chế sync CLI, tài liệu danh mục rule và 2 skill thiết lập/tạo rule.

## 2. Scope Boundaries
- **In-Scope**:
  - Tái cấu trúc `presets/` (bỏ `global.js` / không dùng `base.js`) thành 8 preset theo đúng phạm vi + `index`:
    - **TypeScript**: type strictness, `consistent-type-imports`, `naming-convention`, `no-explicit-any`, `no-non-null-assertion`, `no-namespace`, `no-unused-vars`, `no-unused-expressions`.
    - **Clean Code & SOLID**: `eslint-plugin-sonarjs` kết hợp built-in (`eqeqeq`, `no-nested-ternary`, `complexity`, `max-depth`, `max-lines`, `max-lines-per-function`, `max-params`, `class-methods-use-this`, `no-empty`, lodash guard).
    - **Imports**: `simple-import-sort`, `import/first`, `import/newline-after-import`, `import/no-duplicates`, `import/no-cycle`.
    - **ReactJS**: `eslint-plugin-react`, `eslint-plugin-react-hooks`, `react/no-multi-comp`, `perfectionist/sort-jsx-props`, `react-compiler` (opt-in).
    - **NextJS**: kế thừa `reactjs`, bổ sung đặc thù App Router/RSC, `no-relative-import-paths`, FE import groups, giới hạn dòng cho `page.tsx`.
    - **NestJS**: type-checked async/promise safety, `no-console`, cấm `Logger` mặc định của `@nestjs/common`.
    - **Jest**: bộ rule chuẩn từ `eslint-plugin-jest` ở mức `"error"`.
    - **Design System**: `eslint-plugin-tailwindcss` ở mức `"error"`, chặn deep import `antd/lib/*` và `antd/es/*`.
  - Tái phân nhóm `rules/` (xóa bỏ `global/`) thành 9 nhóm:
    - **architecture**: `architectural-boundaries`, `directory-conventions`.
    - **typescript**: `interface-member-ordering`, `no-inline-object-type`, `no-type-alias`, `no-type-assertion`.
    - **clean-code**: `async-safety`, `no-await-in-condition`, `max-params-interface`, `no-plain-comments`, `object-key-order`, `statement-spacing`.
    - **reactjs**: `declaration-order`, `jsx-spacing`, `no-manual-memo`, `no-raw-fetch-in-ui`, `type-conventions`.
    - **nextjs**: `page-file-isolation`, `no-wrapper-page`, `no-server-import-in-client`, `app-colocation`, `app-parts`, `barrel-imports`, `types-per-entity`.
    - **nestjs**: giữ nguyên 10 rule chuyên biệt NestJS.
    - **tests**: `no-trivial-assertions`, `tests-folder-layout`, và thêm mới **`user-story-structure`**.
    - **design-system**: `strict-design-tokens`, và thêm mới **`no-raw-ui-primitives`**.
    - **i18n**: `strict-i18n`.
  - Cập nhật cơ chế sync CLI để nhận diện stack, lọc preset theo ngữ cảnh dự án (`package.json`, cấu trúc thư mục) và bảo vệ tuyệt đối `custom/`.
  - Cập nhật cấu hình ESLint gốc dạng import-only cho chính repo `only-one-cli` (áp dụng các preset phù hợp, không áp `jest` cho repo Vitest).
  - Cập nhật đồng bộ 2 skill `only-one-eslint-setup` và `only-one-eslint-rule` (hợp nhất và thay thế phạm vi của plan `202612180044-upgrade-eslint-setup-and-rule-skills` chưa áp dụng).
- **Explicit Out-of-Scope**:
  - Không chỉnh sửa trực tiếp các repo dự án ngoài (`cii-tms-be`, `cii-tms-fe`).
  - Không tự động cài npm packages vào dự án đích mà chưa có xác nhận người dùng.
  - Không xây dựng preset riêng cho Vitest trong đợt này (chỉ dùng chung nhóm custom rule `tests/`).
  - Không thay đổi logic AST của các custom rule hiện có ngoài việc di chuyển đúng thư mục trách nhiệm.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**: Áp dụng **Phương án 2 (Chuẩn Modular theo Stack)** với triết lý **Config-First**: mỗi preset quản lý một miền kỹ thuật duy nhất ở mức `"error"`, plugin cộng đồng được chọn lọc theo `presetMeta` và `requiredPlugins`, còn custom rule chỉ giải quyết khoảng trống mà config có sẵn không diễn đạt được.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    subgraph Root ["Project Root"]
        CFG["eslint.config.mjs (Import-only)"]
    end

    subgraph Config ["eslint-rules/"]
        subgraph Presets ["presets/ (100% error)"]
            PTS["typescript"]
            PCC["clean-code"]
            PIMP["imports"]
            PR["reactjs"]
            PNX["nextjs"]
            PNS["nestjs"]
            PJ["jest"]
            PDS["design-system"]
        end

        subgraph Rules ["rules/ (only-one AST)"]
            RA["architecture"]
            RTY["typescript"]
            RCC["clean-code"]
            RR["reactjs"]
            RNX["nextjs"]
            RNS["nestjs"]
            RT["tests"]
            RDS["design-system"]
            RI["i18n"]
        end

        subgraph Custom ["custom/ (Immutable)"]
            C1["Business rules and wrapper overrides"]
        end
    end

    CFG --> Presets
    CFG --> Rules
    CFG --> Custom
    PR -->|"extends"| PNX
```
- **Quy tắc phân tầng trách nhiệm**:
  - **Setup theo stack thực tế**: React SPA bật `typescript`, `clean-code`, `imports`, `reactjs`, `design-system`; NextJS kế thừa `reactjs` và bật thêm `nextjs`; NestJS bật `typescript`, `clean-code`, `imports`, `nestjs`; Jest chỉ bật khi dự án dùng `jest`.
  - **Custom rule dạng configurable**: `user-story-structure` nhận tùy chọn pattern tên test và danh sách nhóm kịch bản; `no-raw-ui-primitives` nhận danh sách component gốc bị cấm và tên wrapper thay thế do dự án tự khai báo trong `custom/`.
  - **Config-First Gate cho skill tạo rule**: Ưu tiên chọn rule config trong `presets/` trước, chỉ đề xuất custom rule trong `rules/` hoặc `custom/` khi plugin/built-in không hỗ trợ.

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Khác biệt cấu hình TailwindCSS v3 và v4**
  - *Mặt tiêu cực / Nguy cơ*: `eslint-plugin-tailwindcss` có thể báo lỗi tương thích hoặc sai đường dẫn stylesheet khi dự án nâng cấp Tailwind v4.
  - *Cơ chế phòng vệ*: Cô lập hoàn toàn vào preset `design-system`, khai báo `requiredPlugins` rõ ràng và chỉ kích hoạt khi phát hiện `tailwindcss` phù hợp trong `package.json`.
- **Rủi ro 2: Áp nhầm preset `jest` lên repo dùng Vitest**
  - *Mặt tiêu cực / Nguy cơ*: Rule của `eslint-plugin-jest` gây lỗi giả trên repo dùng Vitest (bao gồm chính `only-one-cli`).
  - *Cơ chế phòng vệ*: Gắn điều kiện kích hoạt `jest` theo dependency trong `presetMeta`; chỉ chia sẻ nhóm custom rule `tests/` (`no-trivial-assertions`, `tests-folder-layout`, `user-story-structure`).
- **Rủi ro 3: Xung đột cấu hình giữa `reactjs` và `nextjs`**
  - *Mặt tiêu cực / Nguy cơ*: Đăng ký trùng rule hoặc xung đột thứ tự khai báo/autofix khi dự án NextJS nạp cả hai preset.
  - *Cơ chế phòng vệ*: `nextjs` kế thừa trực tiếp từ `reactjs` theo quan hệ mở rộng một chiều, không lặp lại rule chung của React.
- **Rủi ro 4: False positive từ `sonarjs` và rule Clean Code/SOLID ở mức `"error"`**
  - *Mặt tiêu cực / Nguy cơ*: `cognitive-complexity`, `max-lines`, `max-lines-per-function` nổ lỗi hàng loạt ở file test, config hoặc file hằng số.
  - *Cơ chế phòng vệ*: Giới hạn phạm vi `files` chặt chẽ cho `src/`, loại trừ file test, file khai báo ambient và hằng số; giữ ngưỡng hợp lý theo chuẩn dự án.
- **Rủi ro 5: Regex của `user-story-structure` quá cứng với test legacy**
  - *Mặt tiêu cực / Nguy cơ*: Dự án hiện hữu bị chặn CI vì tên test cũ chưa theo chuẩn mới.
  - *Cơ chế phòng vệ*: Cung cấp `options` cấu hình pattern `describe`/`it` và danh sách nhóm kịch bản ngay trong `custom/`, kèm mặc định linh hoạt cho cả format User Story lẫn Given-When-Then.
- **Rủi ro 6: Chồng chéo phạm vi với plan cũ chưa apply**
  - *Mặt tiêu cực / Nguy cơ*: Triển khai trùng hoặc xung đột phiên bản skill với `202612180044-upgrade-eslint-setup-and-rule-skills`.
  - *Cơ chế phòng vệ*: Khi lập kế hoạch mới sẽ hợp nhất toàn bộ yêu cầu cập nhật 2 skill vào kế hoạch này và đánh dấu plan cũ là superseded.
