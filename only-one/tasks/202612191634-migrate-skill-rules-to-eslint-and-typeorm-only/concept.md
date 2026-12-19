---
slug: migrate-skill-rules-to-eslint-and-typeorm-only
created_at: 2026-12-19T09:34:07.743Z
status: concept
---

# Concept: Migrate Skill Rules to ESLint and Standardize NestJS on TypeORM

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Đối chiếu 2 skills phát triển ứng dụng (`only-one-nestjs-development`, `only-one-nextjs-development`) với bộ quy tắc ESLint chuẩn mới nhất trong `assets/devenv/linter/`.
- **Symptom & Defect**:
  - Nhiều quy ước xác định được bằng AST vẫn nằm dạng văn xuôi trong skills, tốn token và dễ bị Agent bỏ sót.
  - Cả 2 skills chứa nội dung lỗi thời (`global/*`, `max-params-interface`) và mâu thuẫn trực tiếp với bộ linter hiện hành (ví dụ: decorator `@Get`/`@Post`, `return await`, naming `I*Props`, thứ tự required/optional, deep import `antd/es/table`).
  - Bộ skill NestJS đang viết theo **MikroORM** trong khi hệ thống chỉ sử dụng **TypeORM**.
- **Root Cause**: Linter chuẩn đã nâng cấp qua nhiều đợt nhưng 2 skills chưa được đồng bộ, và chưa tách rõ ranh giới *"ép bằng ESLint"* vs *"hướng dẫn phán đoán trong Skill"*.
- **Impact / Blast Radius**: Agent đọc skill sẽ sinh code vi phạm ESLint hoặc viết code sai ORM (MikroORM thay vì TypeORM).

### Goal (Target Technical Outcomes)
- **Core Goal**: Chốt `assets/devenv/linter/` làm SSOT duy nhất, bổ sung **4 hạng mục rule gọn sạch** (2 preset + 1 rule mới + 1 rule hợp nhất tổng quát), xóa toàn bộ hướng dẫn lỗi thời/trùng lặp và xóa sạch **MikroORM** khỏi NestJS skill (chỉ giữ **TypeORM**).
- **Acceptance Criteria**:
  - **AC-1**: Bổ sung 2 nhóm **Config Preset** vào linter chuẩn (`@typescript-eslint/switch-exhaustiveness-check`, `react/jsx-key`, `react/no-array-index-key`).
  - **AC-2**: Bổ sung 1 custom rule NestJS mới (`enum-conventions`) và hợp nhất toàn bộ việc sắp xếp thành **1 rule SSOT tổng quát duy nhất** (`typescript/member-ordering` — **thay thế và xóa** `typescript/interface-member-ordering`, `clean-code/object-key-order`, và `perfectionist/sort-jsx-props` trong `presets/reactjs.js`, đồng thời **không** tạo riêng `nestjs/dto-property-ordering`). Rule áp dụng thống nhất cho `interface`, `type` object (`TSTypeLiteral`), `class`/DTO properties (`ClassBody`), object literal `{}` (`ObjectExpression` khi khai báo biến, `return`, truyền tham số), và JSX props (`JSXOpeningElement`) theo thứ tự: **biến → function**, **required → optional → handler**, **ngắn → dài** (tính cả `| null`, `| undefined`), **không chèn dòng trống** giữa các nhóm, **có autofix**.
  - **AC-3**: Cả 2 skills cập nhật header/tham chiếu đúng taxonomy linter hiện tại (bỏ `global/*`, `max-params-interface`; ghi chú `no-manual-memo` là `optIn: true`; trỏ `combos.json`).
  - **AC-4**: Xóa các phần mô tả lặp đã được linter ép và sửa toàn bộ ví dụ mâu thuẫn trong 2 skills cho khớp linter mới nhất.
  - **AC-5**: Xóa sạch **MikroORM** khỏi `only-one-nestjs-development` (`mikro-orm.md`, `mikro-orm-migration.md`, import/guard `@mikro-orm/*`), chuẩn hóa sang **TypeORM**.

## 2. Scope Boundaries
- **In-Scope**:
  - **4 hạng mục rule chuyển/bổ sung vào `assets/devenv/linter/`** (tất cả ở mức `'error'`):
    | # | Loại & Đích đến | Hành vi kiểm tra cụ thể |
    | :---: | :--- | :--- |
    | 1 | Config Preset (`presets/typescript.js`) | Bật `@typescript-eslint/switch-exhaustiveness-check: 'error'`, bắt buộc `switch` xử lý đủ mọi nhánh enum/union. |
    | 2 | Config Preset (`presets/reactjs.js`) | Bật `react/jsx-key: 'error'` và `react/no-array-index-key: 'error'`, bắt buộc `key` ổn định trong `.map()`. |
    | 3 | Custom AST (`rules/nestjs/enum-conventions.js`) | Trong `*.enum.ts`, chỉ cho phép `enum` với giá trị chuỗi literal tường minh; cấm export logic/biến khác. |
    | 4 | Custom AST tổng quát (`rules/typescript/member-ordering.js`, **thay thế** `interface-member-ordering.js`, `object-key-order.js`, `perfectionist/sort-jsx-props`) | **1 rule SSOT duy nhất** cho mọi hoạt động sắp xếp: `interface`, `type` object, `class`/DTO properties, object literal `{}` (khai báo biến, `return`, đối số), và JSX props của component. Thứ tự: **biến → function**, **required → optional → handler**, **ngắn → dài** (tính cả `| null`, `| undefined`), **không chèn dòng trống giữa các nhóm**, **autofix**. |
  - Dọn gọn `only-one-nestjs-development` (xóa trùng lặp, sửa mâu thuẫn, xóa sạch MikroORM, chốt TypeORM).
  - Dọn gọn `only-one-nextjs-development` (xóa trùng lặp, sửa mâu thuẫn theo `I*Props`, required trước optional, import `'antd'`, subfolder `constants/`).
  - Cập nhật `manifest.json`, `index.js`, `presets/README.md`, `rules/README.md`, tăng version 2 skills trong `assets/agents/skills/index.ts`, và bổ sung unit tests cho rule mới.
- **Explicit Out-of-Scope**:
  - **Không** thêm bất kỳ rule nào gắn MikroORM (`entity-conventions`, `migration-conventions`).
  - **Không** tạo rule riêng `nestjs/dto-property-ordering`, **xóa** `typescript/interface-member-ordering.js`, `clean-code/object-key-order.js`, và gỡ `perfectionist/sort-jsx-props` (cùng `eslint-plugin-perfectionist`) khỏi `presets/reactjs.js` để đảm bảo **chỉ còn 1 rule sắp xếp duy nhất**.
  - **Không** thêm các rule có rủi ro false-positive trung bình–cao đợt này (`return-by-variable`, `no-raw-html-elements`, `icon-button-a11y`, `no-unnecessary-use-client`).
  - **Không** hạ hay thay đổi mức `error` của các rule hiện hành trong `assets/devenv/linter/`.
  - **Không** xóa các hướng dẫn đòi hỏi phán đoán kiến trúc/nghiệp vụ trong skills (reuse-first audit, transaction/bounded context, RSC vs Client boundary, cache/PPR, runtime dev loop, UX/WCAG, PR review theo domain).

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**:
  1. **Linter làm SSOT (Enforcement Layer)**: Mọi luật cú pháp, sắp xếp, naming và ranh giới tĩnh do ESLint v9 ép 100% `'error'`.
  2. **Skills tinh gọn (Judgment Layer)**: Chỉ giữ tư duy kiến trúc, quy trình reuse-first, thiết kế **TypeORM** và các quyết định đòi hỏi ngữ cảnh nghiệp vụ.
  3. **Zero MikroORM**: Gỡ hoàn toàn 2 tài liệu `mikro-orm.md`, `mikro-orm-migration.md` và mọi tham chiếu `@mikro-orm/*`, thống nhất dùng TypeORM.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart TD
    subgraph Skills ["2 Skills (Truoc don dep)"]
        NE["only-one-nestjs-development (MikroORM + rule cu)"]
        NX["only-one-nextjs-development (rule lap + mau thuan)"]
    end

    subgraph Split ["Phan loai SSOT"]
        A["4 hang muc rule SSOT (Low FP)"]
        B["Xoa trung lap + xoa MikroORM"]
        C["Giu lai phan doan kien truc (TypeORM + UX + Reuse)"]
    end

    subgraph Target ["Ket qua"]
        L["assets/devenv/linter/ (SSOT 100% error)"]
        S["2 Skills gon nhe (khong mau thuan)"]
    end

    NE --> A
    NE --> B
    NE --> C
    NX --> A
    NX --> B
    NX --> C
    A --> L
    B --> S
    C --> S
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: `typescript/member-ordering` bao phủ nhiều node AST dễ xung đột với `nestjs/class-member-ordering`, `declaration-order`, hoặc `perfectionist/sort-jsx-props`**
  - *Mặt tiêu cực / Nguy cơ*: Hai rule cùng autofix trên 1 node sẽ gây vòng lặp hoặc ghi đè lẫn nhau.
  - *Cơ chế phòng vệ*: Gỡ hẳn `perfectionist/sort-jsx-props` khỏi `presets/reactjs.js`; xóa `interface-member-ordering.js` & `object-key-order.js`; bỏ qua `return {}` ở page hooks `src/app/**/hooks/use*.ts` (nhường `declaration-order`); với `ClassBody` chỉ xếp property DTO/class thường (nhường DI/cột Entity/thứ tự method `.service`/`.controller`/`.entity` cho `nestjs/class-member-ordering`).
- **Rủi ro 2: Đổi tên và gộp 3 rule thành `typescript/member-ordering` gây gãy tham chiếu cũ**
  - *Mặt tiêu cực / Nguy cơ*: `eslint-rules/custom/index.mjs`, `manifest.json`, `index.js`, `presets/reactjs.js`, `rules/README.md`, `presets/README.md` và unit tests còn trỏ ID cũ.
  - *Cơ chế phòng vệ*: Cập nhật đồng bộ toàn bộ tham chiếu bằng exact-symbol grep trong `/only-one-plan` và kiểm chứng bằng `RuleTester` không oscillation.
- **Rủi ro 3: Xóa MikroORM làm gãy link nội bộ trong `only-one-nestjs-development`**
  - *Mặt tiêu cực / Nguy cơ*: `SKILL.md` hoặc các file `references/*.md` khác còn link chết tới `mikro-orm.md` hoặc `mikro-orm-migration.md`.
  - *Cơ chế phòng vệ*: Rà soát toàn bộ tham chiếu `mikro-orm` bằng exact-symbol grep và chạy `lint-skill.ts` / unit tests kiểm tra contract sau khi xóa.
