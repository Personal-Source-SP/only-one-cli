## Đề xuất ESLint Rule mới (Chờ xác nhận)

- **Rule ID**: `<stack>/<kebab-case-rule>` (VD: `nestjs/no-db-in-controller`)
- **Target Stack Group**: `global` | `nextjs` | `nestjs` | `tests` | `design-system` | `i18n` | `custom`
- **Default Severity**: `warn` | `error`
- **Target Files Glob**: `["**/*.ts"]`
- **Chức năng (Description)**: <Mô tả ngắn gọn 1 câu rule chặn lỗi gì>
- **AST Node mục tiêu**: `<ImportDeclaration | CallExpression | TSInterfaceDeclaration | ...>`
- **Ví dụ Vi phạm (Invalid)**: `<1–3 dòng code minh họa lỗi>`
- **Ví dụ Hợp lệ (Valid)**: `<1–3 dòng code đúng chuẩn>`
- **Lý do chuyển khỏi Markdown**: <Tránh nhắc lại bằng chữ; ép tự động bằng ESLint v9>
