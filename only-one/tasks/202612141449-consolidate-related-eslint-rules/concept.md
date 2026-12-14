---
slug: consolidate-related-eslint-rules
created_at: 2026-12-14T07:49:03.145Z
status: concept
---

# Concept: Gộp các ESLint rules liên quan (30 -> 22)

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Catalog ESLint rules phân phối hiện có **30 rules** thuộc 5 nhóm (`global`: 8, `nextjs`: 7, `nestjs`: 13, `design-system`: 1, `i18n`: 1), tất cả đều ở mức `error`.
- **Symptom & Defect**: Nhiều rule nhỏ có cùng chủ đề và chung phạm vi file (như `async-safety` với `no-direct-return-await`, các rule type trong Next.js, các rule controller và member ordering trong NestJS) đang bị tách rời.
- **Root Cause**: Các rule được bổ sung và tổng hợp từ nhiều repo nguồn theo từng check đơn lẻ, chưa gom lại theo cohesive concern.
- **Impact / Blast Radius**: Tăng số lượng rule phải bật/tắt, cấu hình và bảo trì; khó quản lý danh sách rule ở mức tổng quan trong các preset và consumer projects.

### Goal (Target Technical Outcomes)
- **Core Goal**: Gộp các rule có quan hệ chặt chẽ theo **Phương án A (Cohesive Consolidation)**, giảm từ **30 rules → 22 rules** (-8 rules), đồng thời cho phép bật/tắt từng sub-check qua `options`.
- **Acceptance Criteria**:
  - Gộp **14 rule cũ** thành **6 rule gộp** đúng chủ đề; giữ nguyên **16 rule độc lập** còn lại.
  - Giữ nguyên **5 nhóm** (`global`: 6, `nextjs`: 5, `nestjs`: 9, `design-system`: 1, `i18n`: 1).
  - Tất cả sub-check trong rule gộp mặc định **`true`**; người dùng tắt riêng từng check bằng cờ boolean `false` trong `options`.
  - Giữ `defaultSeverity: "error"` cho **22/22 rules**.
  - Áp dụng **Breaking clean-cut**: xóa bỏ các rule ID cũ đã bị gộp, không giữ alias deprecated.
  - Mỗi rule vẫn là **1 module ESM độc lập** (standalone, không phụ thuộc shared helper ngoài) để bảo toàn cơ chế đồng bộ từng rule.
  - Bảo toàn autofix hiện có (như `interface-member-ordering`) và các option tùy biến của rule nguồn (như metadata keys của custom REST decorator).

## 2. Scope Boundaries
- **In-Scope**:
  - Gộp 6 cụm rule:
    1. `global/async-safety` ← `global/async-safety` + `global/no-direct-return-await` (options: `requireAwaitAsync`, `noDirectReturnAwait`).
    2. `global/directory-conventions` ← `global/constants-structure` + `global/require-barrel-index` (options: `constantsStructure`, `requireBarrelIndex`).
    3. `nextjs/type-conventions` ← `nextjs/props-must-be-type-alias` + `nextjs/no-nested-inline-object-type` + `nextjs/no-domain-types-in-tsx` (options: `propsMustBeTypeAlias`, `noNestedInlineObjectType`, `noDomainTypesInTsx`).
    4. `nestjs/controller-response` ← `nestjs/controller-dto-response` + `nestjs/controller-standard-response` (options: `requireDtoResponse`, `noManualEnvelope`).
    5. `nestjs/controller-structure` ← `nestjs/controller-endpoint-ordering` + `nestjs/controller-rest-api-decorator` (options: `endpointOrdering`, `requireRestApiDecorator`).
    6. `nestjs/class-member-ordering` ← `nestjs/constructor-di-ordering` + `nestjs/entity-column-ordering` + `nestjs/service-method-ordering` (options: `constructorDiOrdering`, `entityColumnOrdering`, `serviceMethodOrdering`).
  - Cập nhật catalog manifest, entrypoint export, presets và bộ test tương ứng cho bộ 22 rules mới.
- **Explicit Out-of-Scope**:
  - Không gộp hoặc thay đổi 16 rule độc lập còn lại (bao gồm `design-system/strict-design-tokens` và `i18n/strict-i18n`).
  - Không giữ alias/wrapper deprecated cho 14 rule ID cũ.
  - Không chỉnh sửa bộ rule local của chính repo CLI.
  - Không tạo shared AST utility module dùng chung giữa các file rule.
  - Không thay đổi severity mặc định khỏi `"error"`.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**:
  - Gom logic của các rule cùng chủ đề vào một rule duy nhất với schema `options` có các cờ boolean mặc định `true` cho từng sub-check.
  - Với rule gộp bao phủ nhiều mẫu file (`global/directory-conventions`, `nextjs/type-conventions`, `nestjs/class-member-ordering`), từng sub-check tự lọc đúng loại file gốc bên trong rule.
  - Giữ ranh giới từng nhóm (`global`, `nextjs`, `nestjs`, `design-system`, `i18n`) và cơ chế đồng bộ atomic theo từng rule.
- **Consolidated Rule Catalog (22 rules)**:
  - **global (6)**: `async-safety` *(gộp)*, `directory-conventions` *(gộp mới)*, `architectural-boundaries`, `interface-member-ordering`, `no-trivial-assertions`, `max-params-interface`.
  - **nextjs (5)**: `type-conventions` *(gộp mới)*, `page-file-isolation`, `react-hooks-order`, `no-raw-fetch-in-ui`, `no-server-import-in-client`.
  - **nestjs (9)**: `controller-response` *(gộp mới)*, `controller-structure` *(gộp mới)*, `class-member-ordering` *(gộp mới)*, `no-db-in-controller`, `no-http-in-service`, `no-types-in-service`, `no-db-coupling-in-dto`, `no-hardcoded-exception-string`, `no-entity-in-shared`.
  - **design-system (1)**: `strict-design-tokens`.
  - **i18n (1)**: `strict-i18n`.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
  subgraph Global ["global (8 -> 6)"]
    G1["async-safety + no-direct-return-await"] --> GN1["global/async-safety"]
    G2["constants-structure + require-barrel-index"] --> GN2["global/directory-conventions"]
  end
  subgraph NextJS ["nextjs (7 -> 5)"]
    N1["props-must-be-type-alias + no-nested-inline-object-type + no-domain-types-in-tsx"] --> NN1["nextjs/type-conventions"]
  end
  subgraph NestJS ["nestjs (13 -> 9)"]
    S1["controller-dto-response + controller-standard-response"] --> SN1["nestjs/controller-response"]
    S2["controller-endpoint-ordering + controller-rest-api-decorator"] --> SN2["nestjs/controller-structure"]
    S3["constructor-di-ordering + entity-column-ordering + service-method-ordering"] --> SN3["nestjs/class-member-ordering"]
  end
```

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: ESLint chỉ hỗ trợ một severity duy nhất cho mỗi rule**
  - *Mặt tiêu cực / Nguy cơ*: Sau khi gộp, người dùng không thể đặt check con A là `error` và check con B là `warn` trong cùng một rule.
  - *Cơ chế phòng vệ*: Chấp nhận trade-off theo Phương án A; cung cấp cờ boolean trong `options` để tắt riêng từng sub-check khi cần ngoại lệ.
- **Rủi ro 2: Rule gộp chạy nhầm sub-check lên sai loại file**
  - *Mặt tiêu cực / Nguy cơ*: Các rule hợp nhất nhiều glob (`nextjs/type-conventions`, `nestjs/class-member-ordering`, `global/directory-conventions`) có thể báo lỗi giả (false positive) trên file không thuộc phạm vi gốc.
  - *Cơ chế phòng vệ*: Mỗi sub-check phải tự kiểm tra điều kiện đường dẫn/suffix file gốc trước khi thực thi phân tích AST.
- **Rủi ro 3: Breaking change với consumer đang cấu hình rule ID cũ**
  - *Mặt tiêu cực / Nguy cơ*: Các preset hoặc config cũ trỏ tới ID đã xóa sẽ gây lỗi cấu hình ESLint.
  - *Cơ chế phòng vệ*: Đã chốt chính sách **Breaking clean-cut**; cập nhật đồng bộ manifest, presets và ghi rõ bảng ánh xạ ID cũ → ID mới trong tài liệu chuyển đổi khi triển khai.
- **Rủi ro 4: Mất hành vi kiểm tra hoặc option cũ khi gộp AST visitor**
  - *Mặt tiêu cực / Nguy cơ*: Gộp nhiều rule có thể gây đụng độ tên `messageId`, mất option cấu hình (như metadata keys) hoặc bỏ sót visitor node.
  - *Cơ chế phòng vệ*: Tách rõ `messageId` riêng cho từng sub-check trong rule gộp, giữ nguyên các option tùy biến gốc và bao phủ đầy đủ test case bật/tắt từng sub-check.
