---
slug: strict-blueprint-skills-and-eslint-full-parity
created_at: 2026-12-19T12:53:55.000Z
status: concept
---

# Concept: Full Strict Blueprint Parity for NestJS and Next.js Skills and ESLint Enforcement

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Plan trước (`202612191736`) mới chỉ hoàn thành lớp vỏ (`SKILL.md`, hợp nhất một số rule) nhưng bỏ sót phần ruột của 2 bộ skill và chưa khóa chặt cấu trúc source bằng ESLint.
- **Symptom & Defect**:
  - **21/23 file `references/*.md` chưa đồng bộ** (9/11 file BE còn MikroORM & decorator cũ; 12/12 file FE còn `src/pages/`, `next-i18next`, `antd/es/table`, `OrderDetailDrawerProps`).
  - **Kiểm tra allowlist thư mục chưa chạy trong ESLint** (đang đẩy sang `check-structure.ts` chạy tay và file này chưa có CLI entrypoint).
  - **`nestjs/blueprint-base-classes` bị để `optIn: true`**, nên không tự bật khi setup combo `nestjs-api`.
- **Root Cause**: Lần lập kế hoạch trước cắt giảm phạm vi quá tay (chỉ vá 2 file mẫu thay vì chuẩn hóa toàn bộ 23 file và đưa kiểm tra cấu trúc vào ESLint).
- **Impact / Blast Radius**: Freelancer và AI agent đọc `references/*.md` sẽ sinh code sai kiến trúc, đặt file phẳng hoặc tạo folder lạ vượt khỏi cấu trúc chuẩn của `cii-tms-be` và `only-one-fe`.

### Goal (Target Technical Outcomes)
- **Core Goal**: Đạt đồng nhất **100% (không cắt giảm)** giữa 2 bộ skill (`only-one-nestjs-development`, `only-one-nextjs-development`), bộ ESLint rule mặc định ở mức `'error'`, và `check-structure.ts` theo chuẩn cứng của `cii-tms-be` và `only-one-fe`.
- **Acceptance Criteria**:
  - **BE (`only-one-nestjs-development`)**: Chuẩn hóa đầy đủ **11/11** file `references/*.md` và `SKILL.md` theo đúng `cii-tms-be` (TypeORM 0.3, AutoMapper, `BaseController`, `BaseService`, `AbstractEntity`, `AppException`, `@Access`, decorator REST custom, `src/shared/`).
  - **FE (`only-one-nextjs-development`)**: Chuẩn hóa đầy đủ **12/12** file `references/*.md` và `SKILL.md` theo chuẩn **`cii-tms-fe`** (14 folder `src/`, `utils/` chia 10 subfolder, `providers/{app,refine}`, `contexts/main`, `hooks/{api,common}`, `enums`, `interfaces`, `constants`, `config`, `types`, `services`, `stores`, `styles`, Next.js App Router, React 19 + React Compiler, Refine v5, Antd v5, Tailwind CSS, Zustand v5, `I<Name>Props`).
  - **FE `tests/` phân loại theo tầng**: Không đặt phẳng file test trực tiếp trong `tests/`; tổ chức thành các thư mục con theo loại thành phần và kiểm soát bằng ESLint.
  - **Danh mục Common / Shared tái sử dụng (Anti-Reinvention)**: Mô tả kỹ toàn bộ thành phần dựng sẵn của BE và FE để agent biết và tái sử dụng, tránh viết lại code trùng lặp.
  - **ESLint khóa chặt cấu trúc mặc định (`'error'`)**:
    - Bắt lỗi **allowlist thư mục & file phẳng** ngay trong ESLint (`nextjs/app-router-conventions`, `architecture/directory-conventions`, `tests/tests-folder-layout`).
    - Bỏ `optIn: true` của `nestjs/blueprint-base-classes` để tự bật với combo `nestjs-api`, ưu tiên decorator custom của dự án.
    - Khóa đúng vị trí **AutoMapper profile ở root module** (`src/modules/<feature>/<feature>.profile.ts`, cấm `profiles/`).
  - **Structure Validator CLI**: Hoàn thiện CLI entrypoint và kiểm tra sâu cấp con cho cả 2 script `check-structure.ts`.
  - **Loại bỏ 100% tàn dư cũ**: Không còn bất kỳ tham chiếu MikroORM, `src/pages/`, `next-i18next`, hoặc domain riêng trong 2 bộ skill.

## 2. Scope Boundaries
- **In-Scope**:
  - **Chuẩn cứng BE Module (`src/modules/<feature>/`)**:
    - File root: `<feature>.module.ts`, `<feature>.profile.ts` (đặt ở root module, **cấm** thư mục `profiles/`).
    - **8 subfolder allowlist** (tùy chọn có/không, **cấm** tạo folder lạ): `constants/`, `controllers/`, `dtos/`, `entities/`, `enums/`, `helpers/`, `interfaces/`, `services/`.
    - Subfolder cấp con: `constants/{common,errors,pagination}/` và `dtos/{requests,responses}/`.
    - **`_tests/` allowlist**: Chỉ cho phép bên trong `services/`, `helpers/` và các folder nghiệp vụ được cấu hình thêm (cấm đặt trong `controllers/`, `dtos/`, `entities/`, `enums/`, `constants/`, `interfaces/`).
    - **Base class & Decorator**: Bật mặc định `nestjs/blueprint-base-classes` (`'error'`); ưu tiên dùng decorator custom của dự án (`@Access`, custom HTTP decorators), chỉ dùng decorator mặc định khi dự án chưa xây dựng.
  - **Chuẩn cứng FE App Router Route (`src/app/**`)**:
    - **Cấm tuyệt đối đặt file phẳng cạnh `page.tsx`** (chỉ giữ file đặc biệt của Next.js: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `global-error.tsx`, `not-found.tsx`, `template.tsx`, `default.tsx`, `route.ts`).
    - **7 subfolder allowlist** (tùy chọn có/không, **cấm** tạo folder khác ngoài các route con): `enums/`, `types/`, `hooks/`, `components/`, `constants/`, `contexts/`, `utils/`.
    - Mỗi subfolder bắt buộc có `index.ts` chỉ làm nhiệm vụ re-export.
  - **Chuẩn cứng Top-Level `src/`**:
    - **BE**: 11 folder nền (`common`, `constant`, `database`, `decorators`, `exceptions`, `filters`, `guards`, `interceptors`, `interfaces`, `shared`, `types`) + `migrations/` (loại khỏi common catalog) + `modules/` (lấy cả `browserless`, `import-data`, các module hạ tầng `auth`, `audit-log`, `user`, `setting`, `notification`, `queue`, `schedule`, `seed`, `websocket`, `worker`, `bull-board`; loại trừ module nghiệp vụ riêng như `bank-crawler`, `asset-deposit`, `data-pipeline`).
    - **FE** (`cii-tms-fe`): 14 folder (`app`, `components`, `config`, `constants`, `contexts/main`, `enums`, `hooks/{api,common}`, `interfaces`, `providers/{app,refine}`, `services`, `stores`, `styles`, `types`, `utils/{api,auth,data,form,format,logger,navigation,notification,server,theme}`); **cấm** `src/pages/`.
  - **Chuẩn cứng FE `tests/` (không đặt phẳng)**:
    - Cấm đặt trực tiếp file `*.test.*` / `*.spec.*` phẳng ngay dưới thư mục gốc `tests/` (hoặc `__tests__/`).
    - Bắt buộc phân loại theo tầng thành phần: `components/`, `hooks/`, `utils/`, `services/`, `stores/`, `pages/`, `e2e/`.
    - Kiểm soát tự động bằng ESLint (`tests/tests-folder-layout`) và `check-structure.ts`.
  - **Bản đồ sở hữu & Common Catalog ("Sửa đúng chỗ, cấm đặt chỗ khác")**:
    - **BE**: Bao phủ **tất cả folder trong `src/`** (trừ `migrations/` và module nghiệp vụ riêng): `common/`, `constant/`, `database/`, `decorators/`, `exceptions/`, `filters/`, `guards/`, `interceptors/`, `interfaces/`, `shared/`, `types/`, cộng thêm các module hạ tầng trong `src/modules/` (bao gồm **`browserless`**, **`import-data`**).
    - **FE**: Không liệt kê chi tiết `components/` vào common catalog; khóa bản đồ vị trí chỉnh sửa chuẩn (`config/`, `constants/`, `enums/`, `interfaces/`, `types/`, `hooks/{api,common}/`, `services/`, `providers/{app,refine}/`, `contexts/main/`, `stores/`, `styles/`, `utils/{api,auth,data,form,format,logger,navigation,notification,server,theme}/`).
    - Bắt buộc agent đối chiếu bản đồ này trước khi tạo/sửa file, **không tự đặt code vào thư mục khác**.
    - **Quyền sửa `common/` / `shared/`**: Vẫn được phép sửa/mở rộng khi yêu cầu hệ thống thực sự cần (ưu tiên tái sử dụng và mở rộng tương thích ngược tại đúng chỗ, tuyệt đối không copy-paste sang feature folder).
  - **Hoàn thiện 100% tài liệu skill**: Viết lại/cập nhật đủ **11/11** file BE + **12/12** file FE + 2 file `SKILL.md` (dẫn chiếu ESLint rule thay vì lặp lại prose).
  - **Hoàn thiện 2 validator `check-structure.ts`**: Thêm CLI entrypoint và kiểm tra sâu cấp con (`constants/`, `dtos/`, `_tests/`, 7 folder FE, `index.ts`).
  - **Cập nhật bộ test & parity**: Bổ sung test chứng minh ESLint bắt mọi vi phạm allowlist, AutoMapper root placement, `_tests/` allowlist, FE 7 subfolder, và không còn tàn dư MikroORM/`next-i18next`/`src/pages/`.
- **Explicit Out-of-Scope**:
  - Không chỉnh sửa mã nguồn 2 repo mẫu bên ngoài (`cii-tms-be`, `only-one-fe`).
  - Không giữ tên nghiệp vụ riêng (`bank-crawler`, `asset-deposit`, `scraping`, `google/keep`) trong tài liệu skill.
  - Không tự cắt giảm số lượng file `references/*.md` khi chuyển sang `/only-one-plan`.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism** (**Enforcement-First Full Parity**):
  1. **ESLint Rules (`'error'`, bật mặc định)**: Đưa toàn bộ kiểm tra có thể bắt theo file/AST vào ESLint (`nextjs/app-router-conventions`, `architecture/directory-conventions`, `tests/tests-folder-layout`, `nestjs/profile-conventions`, `nestjs/blueprint-base-classes`).
  2. **Structure Validator CLI (`check-structure.ts`)**: Chạy read-only cho các lỗi cấp độ repo mà ESLint không thấy (folder rỗng, thiếu file bắt buộc `<feature>.module.ts`, thiếu `index.ts` trong folder chưa có file `.ts` được lint).
  3. **Full Skill References (`23/23` files)**: Đồng bộ tuyệt đối với 2 repo mẫu, dùng ví dụ trung lập (`user`, `order`, `product`), tách rõ phần rule đã khóa và phần thiết kế kiến trúc mà ESLint không thay thế được.
- **Conceptual Flow**:
```mermaid
flowchart LR
    Code["Freelancer / AI Agent"] --> Eslint["Lớp 1: ESLint Strict Blueprint (mặc định error)"]
    Eslint -->|"Sai folder, file phẳng, base class, AutoMapper"| Stop["Chặn ngay khi lint hoặc commit"]
    Eslint -->|"Đạt ESLint"| Cli["Lớp 2: check-structure.ts CLI (cấp độ repo)"]
    Cli -->|"Thiếu module.ts, thiếu index.ts, folder lạ"| Stop
    Cli -->|"Đạt cấu trúc"| Skills["Lớp 3: 23/23 Reference Docs chuẩn mẫu"]
```

### Decision Matrix (Đã chốt 100% với PM)
| Hạng mục | Quyết định đã chốt |
| :--- | :--- |
| Phạm vi | Làm trọn vẹn 100% (ESLint + `check-structure.ts` + 23/23 file `references/*.md`) |
| AutoMapper Profile BE | Đặt ở root module: `src/modules/<feature>/<feature>.profile.ts` (cấm `profiles/`) |
| Module BE Allowlist | 8 folder: `constants`, `controllers`, `dtos`, `entities`, `enums`, `helpers`, `interfaces`, `services` |
| `_tests/` BE Allowlist | Chỉ cho phép trong `services/`, `helpers/` và folder nghiệp vụ cấu hình riêng |
| Base Class & Decorator BE | Bỏ `optIn: true` cho `nestjs/blueprint-base-classes`; ưu tiên decorator custom của dự án |
| Route FE Colocation | Cấm tuyệt đối file phẳng cạnh `page.tsx`; chỉ 7 folder: `enums`, `types`, `hooks`, `components`, `constants`, `contexts`, `utils` (+ route con), mỗi folder có `index.ts` |
| Tests FE Layout | Cấm đặt phẳng file test dưới `tests/`; bắt buộc phân loại theo subfolder (`components`, `hooks`, `utils`, `services`, `stores`, `pages`, `e2e`) |
| Common / Placement Map | BE: toàn bộ `src/` + `modules/` hạ tầng (gồm `browserless`, `import-data`; trừ `migrations/` và nghiệp vụ riêng). FE (`cii-tms-fe`): bỏ `components/` khỏi catalog, khóa bản đồ sửa đúng chỗ (`config`, `constants`, `enums`, `interfaces`, `types`, `hooks/{api,common}`, `services`, `providers/{app,refine}`, `contexts/main`, `stores`, `styles`, `utils/*`) |

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Bỏ sót hoặc làm hời hợt một số file trong 23 file `references/*.md`**
  - *Mặt tiêu cực / Nguy cơ*: Agent tiếp tục sinh code sai chuẩn khi mở đúng file chưa được cập nhật.
  - *Cơ chế phòng vệ*: Bổ sung test quét tự động cấm các từ khóa drift cũ (`@mikro-orm`, `@Property`, `new Collection`, `EntityManager`, `next-i18next`, `src/pages/`, `antd/es/`) trên toàn bộ 23 file `references/*.md`.
- **Rủi ro 2: Bật mặc định `nestjs/blueprint-base-classes` gây lỗi trên dự án không dùng tên base class mặc định**
  - *Mặt tiêu cực / Nguy cơ*: Repo có tên custom khác (`CoreController`, `MyAuth`) bị báo sai khi chạy `only-one-eslint-setup`.
  - *Cơ chế phòng vệ*: Giữ schema cấu hình linh hoạt (`controllerBase`, `serviceBase`, `entityBase`, `accessDecorators`) trong rule để repo đích ghi đè khi cần.
- **Rủi ro 3: Chặn nhầm thư mục nghiệp vụ hợp lệ trong BE module (`drivers/`, `transitions/`)**
  - *Mặt tiêu cực / Nguy cơ*: Các module đặc thù như crawler hoặc state machine bị báo lỗi folder lạ.
  - *Cơ chế phòng vệ*: Allowlist hỗ trợ danh sách mở rộng cấu hình (`extraModuleDirs` / `extraTestDirs`) ở cấp project mà không nới lỏng allowlist mặc định.
- **Rủi ro 4: FE route folder con (nested routes) bị nhận nhầm là folder sai chuẩn**
  - *Mặt tiêu cực / Nguy cơ*: ESLint/Validator báo lỗi trên route con như `src/app/(root)/setting/users/`.
  - *Cơ chế phòng vệ*: Coi mọi subfolder chứa `page.tsx`, `layout.tsx`, hoặc `route.ts` là route con hợp lệ (bên cạnh 7 subfolder allowlist).
