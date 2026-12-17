---
slug: upgrade-eslint-linter-standard-from-fe-be
created_at: 2026-12-17T10:45:33.661Z
status: concept
---

# Concept: Upgrade ESLint Linter Standard from FE and BE Reference Repos

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Hai dự án chuẩn thực tế (FE Next.js và BE NestJS) đã bổ sung và tinh chỉnh nhiều ESLint rules mới, khiến kho linter chuẩn của `only-one-cli` bị lạc hậu và xung đột khi áp dụng chéo.
- **Symptom & Defect**:
  - `async-safety` cấm mọi `return await`, gây xung đột trực diện với quy tắc bắt buộc `return await` trong `try/catch` ở BE.
  - `react-hooks-order` xung đột với `declaration-order` nên dự án FE buộc phải tắt rule của CLI.
  - `interface-member-ordering` xung đột với thứ tự `data trước → handler/method sau` nên dự án FE phải tắt rule của CLI.
  - Ba cơ chế khác nhau đang kiểm tra chồng chéo inline object type và type alias giữa CLI, FE và BE.
  - Hai rule NestJS (`class-member-ordering`, `no-entity-in-shared`) tại BE đã có cải tiến quan trọng nhưng chưa đồng bộ ngược về CLI.
  - Các rule mới ở FE/BE bị lệch format: thiếu named export, tách nhiều file phụ thuộc nhau, hoặc dùng CommonJS kèm helper nội bộ.
- **Root Cause**: Thiếu một quy trình hợp nhất chuẩn hóa, chưa có chuẩn **1 file ESM standalone / 1 rule**, và chưa có thư mục unit tests tập trung để kiểm chứng mọi rule trong kho linter.
- **Impact / Blast Radius**: Khi sync linter sang dự án mới, dev gặp lỗi xung đột rule, phải viết nhiều override thủ công, và không tận dụng được bộ rule chất lượng cao đã kiểm chứng ở FE/BE.

### Goal (Target Technical Outcomes)
- **Core Goal**: Hợp nhất, giải quyết triệt để mọi xung đột, và chuẩn hóa 100% ESLint rules từ 2 dự án mẫu FE/BE về kho chuẩn của `only-one-cli` theo mô hình **Option 1: Standalone 100% ESM**.
- **Acceptance Criteria**:
  - Giải quyết hoàn toàn 5 nhóm xung đột và trùng lặp giữa CLI, FE và BE mà không cần tắt rule mặc định bằng workaround.
  - 100% rule trong kho chuẩn tuân thủ định dạng **ESM standalone** (1 file tự chứa hoàn toàn, có cả named export và default export, không import helper nội bộ).
  - Toàn bộ rule mới và rule nâng cấp được khai báo đồng bộ trong manifest, plugin entry và presets theo đúng 6 nhóm (`global`, `nextjs`, `nestjs`, `tests`, `design-system`, `i18n`, cùng preset opt-in cho React Compiler).
  - Thay thế hoàn toàn `react-hooks-order` bằng `declaration-order` (tự chứa trong 1 file).
  - Gộp `no-top-level-declarations` và `no-types-in-service` thành **1 rule NestJS thống nhất**.
  - Gộp `props-convention` vào `nextjs/type-conventions` và tách `no-inline-object-type`, `no-type-alias` lên nhóm `global`.
  - Xây dựng một thư mục unit tests chuyên biệt trong dự án để kiểm thử tự động (valid/invalid/autofix) cho toàn bộ các rule mới và rule nâng cấp.
  - Tạo tài liệu `README.md` ngay trong kho linter liệt kê đầy đủ toàn bộ rule theo từng nhóm (phạm vi, mô tả, ví dụ Case cũ ❌ và Case mới ✅).
  - Loại bỏ hoàn toàn các rule đặc thù nghiệp vụ của dự án nguồn khỏi kho chuẩn.

## 2. Scope Boundaries
- **In-Scope**:
  - **Giải quyết xung đột và nâng cấp rule hiện có**:
    - Nâng cấp `global/async-safety`: cho phép `return await` bên trong khối `try/catch`.
    - Nâng cấp `global/interface-member-ordering`: hỗ trợ nhóm dữ liệu trước, handler/method sau (tương thích cả FE và BE).
    - Đồng bộ cải tiến từ BE cho `nestjs/class-member-ordering` (6 nhóm `public/protected/private`, hỗ trợ `#private`, autofix an toàn) và `nestjs/no-entity-in-shared` (mở ngoại lệ cho `modules/*/constants/`).
  - **Hợp nhất và gom rule mới về nhóm `global` (+7 rules)**:
    - Gom 5 rule từ BE: `no-await-in-condition`, `no-blank-line-after-declaration`, `no-plain-comments`, `no-type-assertion`, `object-key-order`.
    - Chuẩn hóa 2 rule chung từ FE và BE: `no-inline-object-type`, `no-type-alias`.
  - **Hợp nhất và gom rule mới về nhóm `nestjs` (+1 rule mới, +1 rule gộp)**:
    - Gộp `no-top-level-declarations` vào `no-types-in-service` thành 1 rule thống nhất (cấm khai báo `type`, `interface`, biến, `enum` ở cấp file trong service/controller/helper/processor/strategy).
    - Chuẩn hóa `dto-layout` từ BE sang ESM standalone có cấu hình `options`.
  - **Tạo thêm tầng folder nhóm `tests` (2 rules)**:
    - Di chuyển `no-trivial-assertions` từ `global` sang `tests`.
    - Chuẩn hóa `tests-folder-layout` từ BE sang ESM standalone trong nhóm `tests` (hỗ trợ cấu hình `options` danh sách thư mục cha được phép chứa `_tests/`).
  - **Hợp nhất và gom rule mới về nhóm `nextjs` (thay 1, gộp 1, thêm 7)**:
    - Thay thế hoàn toàn `react-hooks-order` bằng `declaration-order` (gom 4 file thành 1 file ESM standalone).
    - Gộp `props-convention` vào `type-conventions` (bỏ phần kiểm tra trùng với `global/no-inline-object-type`).
    - Chuẩn hóa 7 rule từ FE sang ESM standalone: `app-colocation`, `app-parts`, `barrel-imports` (có option cấu hình alias), `jsx-spacing`, `no-manual-memo` (đặt trong preset opt-in React Compiler), `no-wrapper-page`, `types-per-entity`.
  - **Đồng bộ hệ thống metadata, tài liệu và kiểm thử**:
    - Cập nhật manifest, plugin entry, presets và hướng dẫn cấu hình tương thích (như `padding-line-between-statements`).
    - Tạo tệp `README.md` trong kho linter mô tả toàn bộ 38 rule theo từng folder nhóm (kèm phạm vi, mô tả, Case cũ ❌ và Case mới ✅).
    - Tạo thư mục unit tests chuyên biệt chứa bộ test chuẩn hóa từ BE và test kiểm chứng cho các rule FE/gộp/nâng cấp.
- **Explicit Out-of-Scope**:
  - Không gom các rule đặc thù dự án nguồn: `bank-driver-layout` (nghiệp vụ ngân hàng) và `require-automap-decorator` (phụ thuộc thư viện `@automapper`).
  - Không sửa mã nguồn của 2 repo tham chiếu FE và BE trong phạm vi task này (việc sync ngược sang FE/BE sẽ thực hiện sau bằng lệnh setup linter).
  - Không thay đổi kiến trúc sync/copy của CLI sang mô hình shared helper (`_shared/`).
  - Không thêm phụ thuộc npm runtime bắt buộc như `eslint-plugin-perfectionist` vào kho rule standalone.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism**: Áp dụng kiến trúc **Standalone-First Normalization (Option 1)**. Mọi rule thu thập từ FE và BE đều đi qua 4 bước lọc: (1) Loại bỏ rule đặc thù nghiệp vụ, (2) Khử xung đột và gộp rule trùng trách nhiệm, (3) Đóng gói lại thành đúng 1 file ESM tự chứa không phụ thuộc file nội bộ, và (4) Khóa hành vi bằng bộ unit tests tập trung và cập nhật manifest/presets làm nguồn sự thật duy nhất (SSOT).
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart TD
    subgraph Sources ["Nguồn Rule Đầu Vào"]
        FE["Kho FE Next.js (11 project rules)"]
        BE["Kho BE NestJS (5 global + 5 custom + 2 upgraded)"]
        CLI["Kho Linter CLI Hiện Tại (22 rules)"]
    end

    subgraph Normalize ["Pipeline Chuẩn Hóa (Option 1)"]
        Filter["Lọc bỏ rule đặc thù dự án"]
        Resolve["Khử xung đột và gộp rule trùng"]
        Pack["Đóng gói 1 file ESM standalone / rule"]
    end

    subgraph Standard ["Kho Linter Chuẩn SSOT"]
        Groups["Nhóm: global, nextjs, nestjs, tests, design-system, i18n"]
        Meta["Manifest, Plugin Entry và Presets"]
        Tests["Thư mục Unit Tests Tập Trung"]
    end

    FE --> Filter
    BE --> Filter
    CLI --> Resolve
    Filter --> Resolve
    Resolve --> Pack
    Pack --> Groups
    Groups --> Meta
    Groups --> Tests
```

- **Danh sách Folder & Rule Đích (Target Rules Catalog — 38 rules)**:

| Folder nhóm | Số lượng | Danh sách Rule & Trạng thái |
| :--- | :---: | :--- |
| **`global/`** | **12** | - **Giữ nguyên (3)**: `architectural-boundaries`, `directory-conventions`, `max-params-interface`<br>- **Nâng cấp khử conflict (2)**: `async-safety` *(hỗ trợ `try/catch`)*, `interface-member-ordering` *(hỗ trợ `data → handler`)*<br>- **Thêm mới từ BE (5)**: `no-await-in-condition`, `no-blank-line-after-declaration`, `no-plain-comments`, `no-type-assertion`, `object-key-order`<br>- **Thêm mới gộp FE + BE (2)**: `no-inline-object-type`, `no-type-alias` |
| **`nestjs/`** | **10** | - **Giữ nguyên (6)**: `controller-response`, `controller-structure`, `no-db-coupling-in-dto`, `no-db-in-controller`, `no-hardcoded-exception-string`, `no-http-in-service`<br>- **Nâng cấp từ BE (2)**: `class-member-ordering`, `no-entity-in-shared`<br>- **Gộp (1)**: `no-types-in-service` *(gộp thêm `no-top-level-declarations`)*<br>- **Thêm mới từ BE (1)**: `dto-layout` |
| **`nextjs/`** | **12** | - **Giữ nguyên (3)**: `no-raw-fetch-in-ui`, `no-server-import-in-client`, `page-file-isolation`<br>- **Gộp & căn chỉnh (1)**: `type-conventions` *(gộp `props-convention`, bỏ phần trùng `global/no-inline-object-type`)*<br>- **Thay thế hoàn toàn (1)**: `declaration-order` *(thay `react-hooks-order`)*<br>- **Thêm mới từ FE (7)**: `app-colocation`, `app-parts`, `barrel-imports`, `jsx-spacing`, `no-manual-memo` *(opt-in React Compiler)*, `no-wrapper-page`, `types-per-entity` |
| **`tests/`** | **2** | - **Di chuyển từ `global/` (1)**: `no-trivial-assertions`<br>- **Thêm mới từ BE (1)**: `tests-folder-layout` *(cấu hình hóa danh sách thư mục cho phép qua `options`)* |
| **`design-system/`** | **1** | - **Giữ nguyên (1)**: `strict-design-tokens` |
| **`i18n/`** | **1** | - **Giữ nguyên (1)**: `strict-i18n` |
| **Tài liệu & Kiểm thử** | **—** | - **Thêm mới**: `README.md` (bảng tra cứu 38 rules kèm Case cũ ❌ / Case mới ✅) + thư mục unit tests tập trung |

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Đứt gãy tương thích ngược khi thay `react-hooks-order` và đổi tên/gộp rule**
  - *Mặt tiêu cực / Nguy cơ*: Các dự án cũ hoặc test hiện có trong `only-one-cli` đang tham chiếu `react-hooks-order` hoặc đếm cứng số lượng 22 rules có thể bị lỗi khi cập nhật.
  - *Cơ chế phòng vệ*: Kiểm tra toàn bộ preset, manifest, tài liệu và bộ test hiện hữu trong bước lập kế hoạch để cập nhật đồng bộ; cung cấp hướng dẫn ánh xạ rõ ràng cho các dự án cũ khi nâng cấp qua `/only-one-eslint-setup`.
- **Rủi ro 2: Quy tắc cứng của dự án nguồn gây báo lỗi giả (false positive) ở dự án khác**
  - *Mặt tiêu cực / Nguy cơ*: Các rule như `barrel-imports`, `tests-folder-layout`, `dto-layout` hay `no-manual-memo` có giả định về danh sách alias, thư mục con hoặc React Compiler; nếu ép cứng sẽ gây ồn ở các repo khác.
  - *Cơ chế phòng vệ*: Tham số hóa toàn bộ danh sách alias và tên thư mục qua ESLint rule `options` với giá trị mặc định hợp lý; đặt `no-manual-memo` ở nhóm opt-in (React Compiler) thay vì bật cứng cho mọi dự án Next.js.
- **Rủi ro 3: Xung đột ngầm giữa rule mới với formatter/ESLint core rules**
  - *Mặt tiêu cực / Nguy cơ*: `no-blank-line-after-declaration` có thể đánh nhau với `padding-line-between-statements`, hoặc autofix của `declaration-order` và `interface-member-ordering` có thể lặp vô hạn khi chạy kèm Prettier.
  - *Cơ chế phòng vệ*: Viết test kiểm chứng autofix idempotent (chạy fix 1 lần ra kết quả sạch) trong thư mục unit tests mới và ghi rõ cấu hình tương thích trong preset/tài liệu.
- **Rủi ro 4: File `declaration-order` dài khi gom 4 file thành 1 file standalone**
  - *Mặt tiêu cực / Nguy cơ*: Khó đọc và dễ sót logic khi hợp nhất component order, hook order và helper chung vào cùng một file.
  - *Cơ chế phòng vệ*: Chia rõ các vùng nội bộ (Shared Helpers → Hook Order → Component Order → Rule Export) trong file và khóa toàn bộ case bằng bộ unit tests cho cả Component lẫn Page Hook.
