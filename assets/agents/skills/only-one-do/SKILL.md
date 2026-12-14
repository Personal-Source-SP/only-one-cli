---
name: only-one-do
description: Unified SDLC entry router using deterministic Size Classifier (trivial, small, standard, large) to select Fast Lane or Full 2-Gate SDLC Lane.
---

# Only-One Do (Unified SDLC Entry Router)

## Overview

Định tuyến yêu cầu phát triển hoặc sửa lỗi vào làn nhanh (`/only-one-flash`), làn chẩn đoán lỗi (`/only-one-debug`), hoặc làn đầy đủ (`/only-one-idea` → `/only-one-plan` → `/only-one-apply` → `/only-one-review` → `/only-one-pr-git`) dựa trên loại tác vụ và mức độ rủi ro.

## Input

```text
/only-one-do <mô tả tính năng, lỗi, stack trace hoặc refactor>
```

## Available Scripts

- **`scripts/classify-size.ts`**: Phân loại 2 trục (`intent` + 4 tier quy mô + tie-breaker bảo mật).
  ```bash
  npx tsx assets/agents/skills/only-one-do/scripts/classify-size.ts --intent feature|bugfix|refactor --files <N> [--known-cause|--unknown-cause] [--contract] [--ambiguity none|low|medium|high] [--security] [--public-api]
  ```

## Role

### Assigned Persona & Authority
- **Assigned Persona**: **SDLC Triage Router**.
- **Core Mindset**: Chọn đúng quy trình tối thiểu an toàn cho cả feature lẫn bugfix theo bán kính tác động.

## Step-by-Step Protocol

### Step 0 — Classify Intent & Size
1. Xác định `intent` (`feature`, `bugfix`, `refactor`) và 4 tín hiệu: số file dự kiến, thay đổi API/DB, độ mơ hồ / rõ nguyên nhân (`rootCauseKnown`), và yếu tố bảo mật.
2. Chạy `scripts/classify-size.ts` và công bố 1 dòng kết quả định tuyến để người dùng có thể ghi đè.

| Intent & Tier | Dấu hiệu chính | Làn thực thi | Human Gates |
| :--- | :--- | :--- | :---: |
| `feature` / `bugfix` (`trivial`/`small`) | 1 file, đã rõ nguyên nhân, không đổi API/DB, không bảo mật | `/only-one-flash` | 1 (In-chat) |
| `bugfix` (RCA / rủi ro cao) | Nguyên nhân chưa chứng minh HOẶC > 1 file / chạm bảo mật | `/only-one-debug` → `/only-one-apply` → `/only-one-review` → `/only-one-pr-git` | 2 |
| `feature` (`standard`) | 2–5 file HOẶC chạm bảo mật/public API | `/only-one-plan` → `/only-one-apply` → `/only-one-review` → `/only-one-pr-git` | 2 |
| `feature` (`large`) | > 5 file HOẶC nhiều câu hỏi mở | `/only-one-idea` → `/only-one-plan` → `/only-one-apply` → `/only-one-review` → `/only-one-pr-git` | 2 |

### Step 1 — Delegate
1. Chuyển giao ngay cho skill mục tiêu tương ứng.
2. Không sửa mã nguồn trực tiếp trong bước định tuyến.

## Guardrails

- 🛑 Mọi bug chưa chứng minh nguyên nhân gốc rễ bắt buộc đi qua `/only-one-debug` (Red Test Loop).
- 🛑 Mọi thay đổi chạm auth, token, SQL, secret hoặc public API bắt buộc tối thiểu tier `standard`.
- 🛑 Không viết mã nguồn trước khi người dùng duyệt kế hoạch/patch blueprint ở Gate 1.
- 🛑 Giữ nguyên quyền gọi trực tiếp mọi lệnh lẻ `only-one-*` của người dùng.
- 🛑 Mọi báo cáo phân loại và bàn giao trên khung chat bắt buộc hiển thị bằng Tiếng Việt.
