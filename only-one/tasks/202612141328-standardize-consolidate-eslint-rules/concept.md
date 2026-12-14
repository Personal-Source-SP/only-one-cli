---
slug: standardize-consolidate-eslint-rules
created_at: 2026-12-14T06:28:49.703Z
status: concept
---

# Concept: Chuẩn hoá và tổng hợp danh sách ESLint rules

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Các custom ESLint rules đang phân tán ở ba nơi: bộ asset phân phối hiện tại, repo frontend Next.js (`project-management`), và repo backend NestJS (`cii-tms-be`).
- **Symptom & Defect**: Danh mục chuẩn hiện chỉ có 20 rules, thiếu nhiều rule cấu trúc backend NestJS và chưa đồng nhất format module hoặc mức severity.
- **Root Cause**: Hai repo nguồn phát triển độc lập bằng chuẩn khác nhau (ESM và CommonJS), kèm helper nội bộ và các convention đặc thù từng dự án.
- **Impact / Blast Radius**: Khi cài đặt ESLint cho dự án mới hoặc cập nhật chuẩn team, kỹ sư phải sao chép thủ công, dễ lệch chuẩn hoặc vướng rule đặc thù không phù hợp.

### Goal (Target Technical Outcomes)
- **Core Goal**: Chuẩn hoá và tổng hợp toàn bộ custom AST rules dùng chung từ hai repo nguồn vào bộ asset phân phối chuẩn, nâng tổng quy mô từ **20 → 30 rules**.
- **Acceptance Criteria**:
  - Giữ tương thích ngược (backward-compatible) cho toàn bộ 20 rule ID hiện có.
  - Mọi rule đều ở định dạng **ESM độc lập (standalone self-contained)**, không phụ thuộc module helper bên ngoài để hỗ trợ cài lẻ từng rule.
  - Áp dụng `defaultSeverity: "error"` cho toàn bộ **30/30 rules** (hard-gate mặc định); dự án không áp dụng convention riêng sẽ chủ động tắt hoặc hạ mức trong cấu hình ESLint của dự án đó.
  - Tham số hoá các convention phụ thuộc dự án qua `options` (ví dụ: response wrapper name, giới hạn tham số, thư mục ngoại lệ).
  - Loại bỏ hoàn toàn các rule đặc thù dự án hoặc gắn cứng thư viện riêng (`bank-driver-layout`, `require-automap-decorator`).
  - Đồng bộ nhất quán registry, index, và presets của bộ asset phân phối.

## 2. Scope Boundaries
- **In-Scope**:
  - Cập nhật duy nhất bộ asset phân phối ESLint chuẩn của `only-one-cli`.
  - Chỉ tổng hợp và chuẩn hoá **custom AST rules** (từ hai nguồn `project-management` và `cii-tms-be`).
  - Hợp nhất/nâng cấp các rule trùng ý tưởng vào các ID cũ hiện có.
  - Bổ sung 10 rule mới dùng chung vào nhóm `global` (3 rules) và `nestjs` (7 rules).
  - Đồng bộ metadata manifest, plugin index, và nhóm presets tương ứng.
- **Explicit Out-of-Scope**:
  - Không chỉnh sửa bộ `eslint-rules` local phục vụ chính repo `only-one-cli`.
  - Không tổng hợp các preset built-in hoặc plugin cấu hình sẵn (`project-rules` và các preset built-in của `cii-tms-be`).
  - Không đưa các rule đặc thù nghiệp vụ (`bank-driver-layout`, `require-automap-decorator`) vào danh mục chuẩn.
  - Không thêm shared helper module bắt buộc kèm theo khi phân phối từng rule (giữ mô hình standalone).
  - Không thêm sub-preset mới tách biệt cho ordering trong đợt này.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**: Áp dụng **Phương án 1 (Standalone self-contained)**. Mỗi rule là một đơn vị kiểm tra ESM độc lập, tự chứa helper AST ngắn cần thiết, mặc định `defaultSeverity: "error"` (hard-gate), khai báo `options` cấu hình và đăng ký atomic trong manifest để công cụ setup có thể chọn lọc cài từng rule mà không gãy import.
- **Phân loại & Hợp nhất danh mục (20 → 30 rules)**:

| Nhóm hành động | Quy tắc nguồn | Đích chuẩn hoá trong danh mục | Severity mặc định |
| :--- | :--- | :--- | :--- |
| **Loại bỏ (2)** | `bank-driver-layout`, `require-automap-decorator` | Không đưa vào chuẩn | — |
| **Hợp nhất/Nâng cấp** | `interface-member-ordering` (cả 2 nguồn) | `global/interface-member-ordering` | `error` |
| **Hợp nhất/Nâng cấp** | `enforce-import-boundary` | `global/architectural-boundaries` | `error` |
| **Hợp nhất/Nâng cấp** | `no-interface-in-service-controller` | `nestjs/no-types-in-service` | `error` |
| **Hợp nhất/Nâng cấp** | `no-inline-app-exception` | `nestjs/no-hardcoded-exception-string` | `error` |
| **Đối chiếu đồng bộ** | 5 rule frontend từ `project-management` | Giữ ID hiện tại (`async-safety`, `page-file-isolation`, `react-hooks-order`, `strict-design-tokens`, `strict-i18n`) | `error` |
| **Chuẩn hoá rule hiện có khác** | Các rule còn lại trong bộ 20 hiện tại | Giữ nguyên ID hiện tại | `error` |
| **Thêm mới — `global` (3)** | `max-params-interface`, `constants-structure`, `require-barrel-index` | `global/*` | `error` |
| **Thêm mới — `nestjs` (7)** | `constructor-di-ordering`, `entity-column-ordering`, `service-method-ordering`, `controller-dto-response`, `controller-endpoint-ordering`, `controller-rest-api-decorator`, `controller-standard-response` | `nestjs/*` | `error` |

- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    PM["project-management (7 custom rules)"] --> Merge["Chuẩn hoá và Hợp nhất (ESM, options, severity)"]
    TMS["cii-tms-be (16 custom rules, loại 2)"] --> Merge
    Current["Bộ asset hiện tại (20 rules)"] --> Merge
    Merge --> Global["Nhóm global (8 rules)"]
    Merge --> NextJS["Nhóm nextjs (7 rules)"]
    Merge --> NestJS["Nhóm nestjs (13 rules)"]
    Merge --> Cross["Nhóm design-system và i18n (2 rules)"]
    Global --> Registry["Manifest, Index và Presets (30 rules)"]
    NextJS --> Registry
    NestJS --> Registry
    Cross --> Registry
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Hard-gate `"error"` trên các rule phụ thuộc convention dự án hoặc repo cũ**
  - *Mặt tiêu cực / Nguy cơ*: Báo lỗi chặn CI/build sai (false positive) khi áp dụng lên repo NestJS/Next.js có wrapper response, mã lỗi, hoặc quy ước khác; gây ma sát lớn khi onboard codebase cũ.
  - *Cơ chế phòng vệ*: Cung cấp `options` cấu hình trung lập (ví dụ: response wrapper name, `maxParams`, thư mục ngoại lệ); ghi chú rõ để dự án khác chủ động override xuống `"warn"`/`"off"` trong cấu hình ESLint riêng (PM đã chấp nhận trade-off hard-gate toàn bộ).
- **Rủi ro 2: Gãy tương thích ngược hoặc lỗi import khi cài lẻ từng rule**
  - *Mặt tiêu cực / Nguy cơ*: Dự án đang dùng ID cũ bị lỗi cấu hình; hoặc cài đơn lẻ một rule mới bị crash do thiếu helper chung.
  - *Cơ chế phòng vệ*: Giữ nguyên toàn bộ 20 ID hiện có và inline mọi helper AST ngắn vào từng rule (mô hình standalone self-contained).
- **Rủi ro 3: Lệch đồng bộ giữa rule thực tế, manifest, presets, và skill setup**
  - *Mặt tiêu cực / Nguy cơ*: Danh sách rule trong CLI/skill không khớp số lượng hoặc metadata thực tế, gây lỗi khi setup.
  - *Cơ chế phòng vệ*: Trong bước lập kế hoạch và kiểm thử, đối chiếu chéo đầy đủ số lượng rule, `exportName`, `files` glob, và parser requirement cho cả 30 rules.
