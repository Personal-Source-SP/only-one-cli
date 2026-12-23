# Only-One ESLint Global Ignore Profiles (`assets/devenv/linter/ignores`)

Thư mục này quản lý tập trung các **global ignore patterns** cho ESLint v9 Flat Config, tách khỏi `src/core/linter/sync.ts`.
Mỗi module xuất duy nhất một object `{ ignores: [...] }` (không kèm `files` hoặc `rules`) để giữ hiệu lực toàn cục.

| Profile ID | Version | Phạm vi áp dụng | Patterns mặc định |
| :--- | :--- | :--- | :--- |
| `ignores/global` | `1.0.0` | Luôn bật cho mọi dự án (`always: true`) | `dist/**`, `node_modules/**`, `.agents/**`, `only-one/**`, `docs/**`, `**/*.html`, `**/*.js`, `**/*.mjs`, `eslint-rules/**` |
| `ignores/reactjs` | `1.0.0` | `reactjs-spa`, `nextjs-app` | `build/**`, `storybook-static/**`, `.vite/**` |
| `ignores/nextjs` | `1.0.0` | `nextjs-app` | `.next/**`, `out/**`, `next-env.d.ts`, `.vercel/**` |
| `ignores/nestjs` | `1.0.0` | `nestjs-api` | `coverage/**`, `migrations/**`, `prisma/generated/**` |

## Tùy chỉnh riêng theo dự án

Không sửa trực tiếp các file trong `eslint-rules/only-one-rule/ignores/` vì CLI sẽ phát hiện drift và ghi đè khi đồng bộ lại.
Đặt các pattern riêng của dự án trong `eslint-rules/custom/custom.config.mjs`:

```js
export default [
    {
        ignores: ['src/generated/**'],
    },
];
```
