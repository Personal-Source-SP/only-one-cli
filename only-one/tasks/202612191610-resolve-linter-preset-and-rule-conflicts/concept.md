---
slug: resolve-linter-preset-and-rule-conflicts
created_at: 2026-12-19T09:10:30.000Z
status: concept
---

# Concept: Resolve Linter Preset and Custom Rule Duplicates and Conflicts

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Khi kết hợp nhiều preset trong `presets/` với custom rules trong `rules/` trên ESLint v9 Flat Config.
- **Symptom & Defect**:
  - `rules/clean-code/max-params-interface.js` trùng 100% với `max-params: ['error', 3]` ở `presets/clean-code.js` (báo 2 lỗi cho cùng 1 hàm).
  - `rules/clean-code/async-safety.js` trùng kiểm tra `return await` với `@typescript-eslint/return-await` ở `presets/nestjs.js`.
  - `simple-import-sort/exports` lặp ở cả `presets/imports.js` và `presets/nextjs.js`.
  - `no-restricted-syntax` cấm `export default` trong `presets/nextjs.js` **ghi đè mất** lodash guard của `presets/clean-code.js` bên trong `src/components/`.
  - `no-restricted-imports` ở `presets/nestjs.js` và `presets/design-system.js` dùng chung key, có nguy cơ ghi đè nhau trong monorepo.
  - `rules/reactjs/no-manual-memo.js` dễ bật nhầm trên dự án chưa kích hoạt React Compiler.
- **Root Cause**: Flat Config không tự gộp các key trùng (`no-restricted-syntax`, `no-restricted-imports`, `simple-import-sort/*`), và một số custom rule cũ chưa được loại bỏ sau khi bổ sung built-in/ecosystem preset.
- **Impact / Blast Radius**: Mất hiệu lực âm thầm của rule bảo vệ (lodash guard, Logger guard, Antd deep-import guard) và gây báo lỗi kép khó hiểu cho lập trình viên.

### Goal (Target Technical Outcomes)
- **Core Goal**: Đảm bảo 100% không còn rule trùng lặp hoặc ghi đè âm thầm giữa `presets/` và `rules/`, theo nguyên tắc **Config-First SSOT** và **phạm vi `files` tách biệt**.
- **Acceptance Criteria**:
  - **Xóa** `rules/clean-code/max-params-interface.js` (giữ duy nhất `max-params: ['error', 3]` trong `presets/clean-code.js`).
  - **Thu gọn** `rules/clean-code/async-safety.js`: bỏ kiểm tra `return await`, chỉ giữ kiểm tra `*Async` phải được `await` (giao `return await` cho `@typescript-eslint/return-await`).
  - **Xóa** `simple-import-sort/exports` lặp khỏi `presets/nextjs.js` (giữ duy nhất ở `presets/imports.js`).
  - **1A — `simple-import-sort/imports`**: giữ tách biệt có chủ đích (`imports.js` cho BE/CLI; `nextjs.js` override rõ cho FE NextJS).
  - **2B — `no-restricted-syntax`**: chuyển lệnh cấm `export default` trong `src/components/` từ `presets/nextjs.js` sang custom rule riêng `rules/nextjs/no-default-export-in-components.js`, bảo toàn nguyên vẹn lodash guard của `presets/clean-code.js`.
  - **3B — `no-restricted-imports`**: tách phạm vi `files` không chồng lấn bằng `scopedConfigs` (`nestjs.js` chỉ áp file BE `.ts`; `design-system.js` chỉ áp file UI `.tsx/.jsx`).
  - **4B — `no-manual-memo`**: giữ `rules/reactjs/no-manual-memo.js` ở trạng thái **opt-in** (không kích hoạt mặc định).
  - Đồng bộ `manifest.json`, `index.js`, `combos.json`, `presets/README.md`, `rules/README.md` và unit test kiểm chứng chống ghi đè.

## 2. Scope Boundaries
- **In-Scope**:
  - Xóa `rules/clean-code/max-params-interface.js` và gỡ khỏi manifest/index/README/test.
  - Thu gọn `rules/clean-code/async-safety.js` (xóa nhánh check `return await` và bỏ patch `noDirectReturnAwait: false` trong `sync.ts`).
  - Cập nhật `presets/nextjs.js`: bỏ `simple-import-sort/exports` lặp và bỏ block `no-restricted-syntax` trong `src/components/`.
  - Thêm custom rule `rules/nextjs/no-default-export-in-components.js` thay thế.
  - Cập nhật `presets/nestjs.js` và `presets/design-system.js`: chuyển `no-restricted-imports` vào `scopedConfigs` với `files` tách biệt (`**/*.{service,controller,module,strategy,processor,gateway,resolver}.ts` vs `**/*.{tsx,jsx}`).
  - Đánh dấu `optIn: true` cho `reactjs/no-manual-memo` trong `manifest.json` và `combos.json`.
  - Thêm unit test phát hiện sớm conflict `no-restricted-syntax` / `no-restricted-imports` / `simple-import-sort/exports` giữa các preset.
- **Explicit Out-of-Scope**:
  - Không thêm helper `mergePresetConfigs(...)` (đã chọn 3B tách `files`).
  - Không thay đổi cấu trúc 8 presets / 9 rule groups.
  - Không chỉnh sửa `assets/README.md`.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**: Mỗi mối quan tâm chỉ tồn tại ở **1 SSOT duy nhất**; các rule `no-restricted-*` không bao giờ chia sẻ cùng phạm vi `files` giữa 2 preset khác nhau.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    subgraph Duplicates ["Trùng lặp (Đã xóa/thu gọn)"]
        D1["max-params-interface"] -->|"DELETE -> SSOT"| P1["presets/clean-code: max-params"]
        D2["async-safety (return await)"] -->|"NARROW -> SSOT"| P2["presets/nestjs: @ts/return-await"]
        D3["nextjs: simple-import-sort/exports"] -->|"DELETE -> SSOT"| P3["presets/imports: exports"]
    end

    subgraph Conflicts ["Mâu thuẫn (Chốt 1A, 2B, 3B, 4B)"]
        C1["1A: simple-import-sort/imports"] -->|"Tách rõ"| O1["imports.js (BE/CLI) / nextjs.js (FE override)"]
        C2["2B: export default in components"] -->|"Chuyển custom rule"| O2["rules/nextjs/no-default-export-in-components.js"]
        C3["3B: no-restricted-imports"] -->|"Tách files"| O3["nestjs (*.service..ts) / design-system (*.tsx,jsx)"]
        C4["4B: no-manual-memo"] -->|"optIn: true"| O4["Chỉ bật khi repo bật React Compiler"]
    end
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Đổi hành vi test hiện có của `async-safety` và `max-params-interface`**
  - *Mặt tiêu cực / Nguy cơ*: Các test cũ import `max-params-interface` hoặc kỳ vọng `async-safety` báo lỗi `return await` sẽ fail.
  - *Cơ chế phòng vệ*: Cập nhật đồng bộ test suite (bỏ test `max-params-interface`, sửa test `async-safety` chỉ kiểm tra `*Async` thiếu `await`).
- **Rủi ro 2: Tách `files` của `no-restricted-imports` bỏ sót file dùng `Logger` hoặc `antd`**
  - *Mặt tiêu cực / Nguy cơ*: Một file `.ts` thuần trong FE import `antd/lib/*` hoặc file `*.helper.ts` trong BE import `Logger` có thể lọt qua nếu glob quá hẹp.
  - *Cơ chế phòng vệ*: Đặt glob bao phủ toàn bộ đuôi file đặc trưng (`*.{service,controller,module,strategy,processor,gateway,resolver,helper}.ts` cho NestJS và `**/*.{tsx,jsx}` cho Antd UI) kèm ghi chú rõ trong `presets/README.md`.
- **Rủi ro 3: Xuất hiện conflict mới khi thêm preset về sau**
  - *Mặt tiêu cực / Nguy cơ*: Tái phát tình trạng ghi đè `no-restricted-*` trong tương lai.
  - *Cơ chế phòng vệ*: Bổ sung unit test tự động kiểm tra giao thoa `no-restricted-syntax` và `no-restricted-imports` giữa toàn bộ preset trong `presets-and-ssot.test.ts`.
