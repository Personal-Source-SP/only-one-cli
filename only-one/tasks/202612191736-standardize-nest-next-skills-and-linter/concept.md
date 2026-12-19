---
slug: standardize-nest-next-skills-and-linter
created_at: 2026-12-19T10:36:29.543Z
status: concept
---

# Concept: Standardize NestJS and Next.js Skills with Strict Blueprint and Consolidated Linter

## 1. Problem & Goal

### Problem (Current Bottlenecks & Deficiencies)
- **Context & Trigger**: Các đội freelancer dùng AI agent để phát triển repo BE và FE theo chuẩn `cii-tms-be` và `only-one-fe`.
- **Symptom & Defect**: 2 bộ skill hiện tại thiếu cây thư mục chuẩn hóa và thiếu kiểm tra cấu trúc tự động. Ngoài ra, bộ ESLint custom rule đang bị phân mảnh thành nhiều rule nhỏ trùng lặp logic.
- **Root Cause**:
  - Skill docs còn mô tả chung chung, lẫn giả định cũ (chưa tách rõ domain riêng, thiếu ranh giới tầng FE/BE).
  - ESLint chỉ kiểm tra ở mức từng file, chưa có lớp kiểm tra cấp độ repo (thiếu file bắt buộc, thiếu barrel export, thư mục sai chuẩn).
  - Nhiều ESLint rule nhỏ tách rời dù chia sẻ cùng logic AST hoặc cùng phạm vi kiểm soát.
- **Impact / Blast Radius**: Freelancer và AI agent dễ tạo folder lạ, đặt sai tên file hoặc phá vỡ ranh giới kiến trúc, làm tăng chi phí review và bảo trì.

### Goal (Target Technical Outcomes)
- **Core Goal**: Chuẩn hóa 2 skill `only-one-nestjs-development` và `only-one-nextjs-development` theo mô hình **Strict Blueprint** của 2 repo mẫu, kết hợp validator cấu trúc và bộ ESLint hợp nhất.
- **Acceptance Criteria**:
  - Khóa cứng cây thư mục, naming convention, layer boundary và stack chuẩn của `cii-tms-be` (giữ **AutoMapper**) và `only-one-fe`.
  - Loại bỏ toàn bộ tên domain riêng; chỉ dùng placeholder và ví dụ trung lập.
  - Bổ sung cơ chế **Hard-Stop Gate** trong skill và **Structure Validator script** (read-only) kiểm tra lỗi cấp độ repo.
  - Áp dụng thứ tự ưu tiên cưỡng chế: **ESLint Plugin Rule (`'error'`) → ESLint Custom Rule (`'error'`, hợp nhất & mở rộng) → Structure Validator (cấp độ repo) → Skill Docs (chỉ cho phần không thể kiểm tra tự động)**.
  - Gom các ESLint rule nhỏ có cùng logic/phạm vi thành rule hợp nhất có cấu hình rõ ràng, giữ 100% severity `'error'`.
  - Có kiểm thử **parity** để giữ đồng nhất giữa skill docs, validator và bộ linter.

## 2. Scope Boundaries
- **In-Scope**:
  - Chuẩn hóa **Strict Blueprint** cho skill BE (NestJS 11, TypeORM, class-validator, AutoMapper, Winston, Jest) và FE (Next.js App Router, React, Refine, Ant Design, Tailwind, Zustand, next-intl, Axios).
  - Loại bỏ toàn bộ thuật ngữ, schema và module đặc thù của 2 repo mẫu khỏi tài liệu skill.
  - **Nguyên tắc phân vai**: ESLint rule là lớp kiểm soát ưu tiên số 1; tài liệu skill **không lặp lại** các ràng buộc ESLint đã bắt được mà chỉ dẫn chiếu và tập trung vào phần **rule không thể xử lý** (kiến trúc, thiết kế reuse-first, quy trình, trade-off).
  - Bổ sung **Structure Validator script** (read-only) kiểm tra cây thư mục, file bắt buộc, naming và barrel export ở cấp độ repo cho BE và FE.
  - Rà soát và **hợp nhất** các ESLint custom rule phân mảnh có chung logic.
  - **Ưu tiên bổ sung plugin/config rule có sẵn** của hệ sinh thái ESLint (set `'error'`) cho mọi ràng buộc mà plugin hỗ trợ được.
  - **Xây dựng thêm custom rule mới** cho các quy chuẩn triển khai mới thuộc Strict Blueprint chưa được plugin hoặc rule hiện có bao phủ.
  - Bổ sung cơ chế **parity verification** đảm bảo skill docs, validator và linter không trôi lệch.
- **Explicit Out-of-Scope**:
  - Không chỉnh sửa mã nguồn của 2 repo mẫu bên ngoài (`cii-tms-be` và `only-one-fe`).
  - Không viết **Scaffold script** tự sinh code/module/page (chỉ giữ mức Docs + Validator + Linter).
  - Không gộp cứng 1 file JSON schema chung bắt skill, validator và linter phụ thuộc chặt lẫn nhau (giữ kiến trúc **Option B — Decoupled Parity**).
  - Không đưa tên nghiệp vụ riêng hoặc cấu trúc multi-schema cố định của `cii-tms-be` thành chuẩn bắt buộc.

## 3. Proposed Solution & Core Mechanism
- **Core Mechanism** (**Option B — Decoupled Parity**):
  - **Thứ tự ưu tiên cưỡng chế (Enforcement-First)**:
    1. **ESLint Plugin/Config Rule (`'error'`)**: Chặn tự động mọi quy chuẩn có plugin hỗ trợ.
    2. **ESLint Custom Rule (`'error'`)**: Viết thêm rule cho phần Strict Blueprint còn thiếu và gom các rule nhỏ chung logic thành rule hợp nhất.
    3. **Structure Validator (Read-Only)**: Bắt các lỗi cấp độ repo mà ESLint không xử lý được (folder ngoài blueprint, thiếu file bắt buộc, thiếu barrel export, sai hậu tố tên file).
    4. **Skill Strict Blueprint (`SKILL.md` + `references/*.md`)**: Chỉ mô tả phần **rule & validator không thể xử lý** (quyết định kiến trúc, reuse-first, design trade-offs, hướng dẫn tạo mới và Hard-Stop Gate khi lệch chuẩn); dẫn chiếu trực tiếp tới rule thay vì viết lặp lại.
  - **Cơ chế giữ đồng nhất**: Mỗi lớp chạy độc lập được (freelancer chưa nâng cấp ESLint vẫn được Lớp 1 và Lớp 2 bảo vệ); bộ parity test trong repo chịu trách nhiệm phát hiện lệch pha giữa tài liệu skill và bộ linter.
- **Conceptual Flow / Domain Model**:
```mermaid
flowchart LR
    Agent["Freelancer / AI Agent"] --> Layer1["Lớp 1: Skill Strict Blueprint (Docs và Hard-Stop Gate)"]
    Layer1 --> Edit["Tạo hoặc sửa code theo khung chuẩn"]
    Edit --> Layer2["Lớp 2: Structure Validator (Read-Only cấp độ repo)"]
    Layer2 -->|"Lệch cây thư mục hoặc thiếu file"| Block["Dừng và báo vị trí sai chuẩn"]
    Layer2 -->|"Đạt cấu trúc"| Layer3["Lớp 3: Consolidated ESLint Linter (Cấp độ file và AST)"]
    Layer3 -->|"Vi phạm boundary hoặc convention"| Block
    Layer3 -->|"Đạt 100% error"| Pass["Hoàn thành task"]
```
- **Decision Matrix (Đã chốt với PM)**:
  - **Mức độ khóa chuẩn**: Strict Blueprint (giữ **AutoMapper** cho BE).
  - **Phạm vi domain**: Loại bỏ toàn bộ domain riêng, dùng placeholder trung lập.
  - **Cơ chế bảo vệ**: Docs + Validator script + Consolidated ESLint Linter.
  - **Chiến lược tích hợp**: **Option B — Decoupled Parity**.
  - **Nguyên tắc linter & skill**: ESLint ưu tiên số 1 (Plugin-First `'error'` → custom rule mới & hợp nhất); Validator xử lý cấp độ repo; Skills chỉ đảm nhận phần rule không thể xử lý.

## 4. Critical Risks & Edge Cases (Phân tích Rủi ro & Cơ chế Phòng vệ)
- **Rủi ro 1: Hợp nhất rule làm mất độ chi tiết thông báo lỗi hoặc gãy tương thích cấu hình cũ**
  - *Mặt tiêu cực / Nguy cơ*: Gom rule không cẩn thận có thể làm giảm khả năng chỉ đúng dòng lỗi hoặc khiến các dự án đang bật rule cũ bị lỗi cấu hình khi cập nhật.
  - *Cơ chế phòng vệ*: Chỉ gom các rule có cùng trách nhiệm và cùng phạm vi AST; giữ message lỗi tách biệt theo từng sub-case; cập nhật đồng bộ `manifest.json`, `combos.json`, tài liệu README và bảng ánh xạ trong skill.
- **Rủi ro 2: Skill docs, validator và linter trôi lệch dần theo thời gian**
  - *Mặt tiêu cực / Nguy cơ*: Kiến trúc Decoupled Parity có thể phát sinh mâu thuẫn giữa Allowed Tree trong docs và rule thực tế trong linter.
  - *Cơ chế phòng vệ*: Bổ sung kiểm thử tự động kiểm chứng tính nhất quán (parity) giữa tên rule được tham chiếu trong 2 skill và danh sách rule thực tế của linter.
- **Rủi ro 3: Validator quá cứng gây chặn nhầm các thư mục hợp lệ đặc thù dự án**
  - *Mặt tiêu cực / Nguy cơ*: Các dự án dùng multi-schema DB hoặc module hạ tầng riêng có thể bị validator báo sai (false positive).
  - *Cơ chế phòng vệ*: Thiết kế danh sách Allowlist rõ ràng và hỗ trợ phần mở rộng cục bộ có kiểm soát cho repo đích, thay vì hardcode tên domain cụ thể.
- **Rủi ro 4: Over-constraint làm mất tính linh hoạt với dự án chưa dùng đủ stack mẫu**
  - *Mặt tiêu cực / Nguy cơ*: Repo chưa bật một số add-on (như i18n hoặc Jest) bị báo lỗi giả.
  - *Cơ chế phòng vệ*: Tách rõ phần **Core Blueprint bắt buộc** và phần **Optional Module / Add-on** (gắn với cơ chế combos của linter).
