---
id: mcp-registry-and-servers
title: Kiến Trúc MCP Registry, Tích Hợp Playwright Browser & Chuẩn Hóa Danh Mục Built-in
domain: mcp
triggers:
  - "assets/agents/mcps/**"
  - "src/core/mcp/**"
archived_at: 2026-12-24T23:11:55+07:00
status: active
references:
  - only-one/archives/asset-versioning-and-sync-systems.md
affected_modules:
  - assets/agents/mcps/index.ts
  - src/core/mcp
  - test/core/mcp/registry.test.ts
  - README.md
  - BACKLOG.md
---

# Archive: Kiến Trúc MCP Registry, Tích Hợp Playwright Browser & Chuẩn Hóa Danh Mục Built-in

## 1. Problem & Core Value (Bài toán & Giá trị Cốt lõi)
- **Vấn đề (Problem)**:
  1. Thiếu MCP server chính thức cho trình duyệt web (Playwright Browser) phục vụ kiểm thử và tự động hóa. Khi chạy browser MCP không cô lập, việc dùng chung profile mặc định dễ gây lỗi xung đột khóa tiến trình `SingletonLock` với trình duyệt cá nhân của developer.
  2. Sự hiện diện của server `memory` (@modelcontextprotocol/server-memory) và các adapter timesheet cũ gây dư thừa, phân mảnh trạng thái context và không cần thiết trong quy trình làm việc hiện đại của only-one-cli.
- **Giá trị Cốt lõi (Value)**:
  - Chuẩn hóa danh mục 3 MCP servers built-in chính thức: `github`, `playwright-browser`, `postgres`.
  - Loại `fetch` và `tavily` vì package npm không tồn tại (E404).
  - Tích hợp `playwright-browser` chính thức từ Microsoft (`@playwright/mcp`) với cờ `--isolated` nhằm triệt tiêu xung đột profile lock.
  - Loại bỏ dứt điểm `memory` server và các adapter timesheet khỏi manifest, test suite, README và BACKLOG.

## 2. Key Architecture & Decisions (Kiến trúc & Quyết định Then chốt)
- **Cấu hình Độc Lập cho Browser Profile**:
  - Manifest `playwright-browser` sử dụng `--isolated`. Profile nằm trong bộ nhớ, không phụ thuộc đường dẫn của từng máy.
- **Postgres qua `@bytebase/dbhub`**:
  - `@modelcontextprotocol/server-postgres` đã ngừng bảo trì và không đọc chuỗi kết nối từ `env`.
  - `dbhub` đọc `DSN` từ `env` nhưng có thể ghi dữ liệu; cần tài khoản database chỉ đọc.
- **GitHub**: Giữ `@modelcontextprotocol/server-github`. Server chính thức cần cấu hình HTTP mà manifest chưa hỗ trợ.
- **Phiên bản package**: Dùng bản mới nhất, không ghim version.
- **Single Source of Truth**:
  - Toàn bộ danh mục MCP được khai báo duy nhất tại [assets/agents/mcps/index.ts](../../assets/agents/mcps/index.ts).
  - Tự động đồng bộ sang cấu hình các IDE thông qua `syncMcpGlobalConfig()` (hỗ trợ Antigravity IDE, Claude Desktop, Cursor, Codex).
- **Luồng Đồng Bộ & Kiểm Soát Phiên Bản**:
```mermaid
flowchart LR
    Manifest["assets/agents/mcps/index.ts\n(3 Built-in Servers)"] --> Registry["src/core/mcp/registry.ts\nreadMcpManifests()"]
    Registry --> Sync["src/core/mcp/sync.ts\nsyncMcpGlobalConfig()"]
    Registry --> Gate["src/core/assets/gate.ts\nverifyAllAssetsHaveValidVersions()"]
    Sync --> IDEs["IDE Configs (Antigravity / Claude / Cursor / Codex)"]
```

## 3. Scope & Key Changes (Phạm vi & Thay đổi Chính)
- [assets/agents/mcps/index.ts](../../assets/agents/mcps/index.ts):
  - Thêm entry `playwright-browser` (`@playwright/mcp`) với cờ `--isolated`.
  - Xoá bỏ hoàn toàn entry `memory`.
- [test/core/mcp/registry.test.ts](../../test/core/mcp/registry.test.ts):
  - Unit test khẳng định `playwright-browser` tồn tại với đúng lệnh và cờ argument.
  - Unit test khẳng định `memory` không còn nằm trong active manifests.
- [README.md](../../README.md) & [BACKLOG.md](../../BACKLOG.md): Cập nhật danh mục MCP chính thức.

## 4. Verification Evidence (Bằng chứng Nghiệm thu)
- `npm test test/core/mcp/registry.test.ts`: 3/3 tests passed.
- `npm test`: All tests passed.
- `npm run format:check`: 100% Prettier compliant.
