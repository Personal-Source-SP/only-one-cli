export const nextjsIgnoresMeta = {
    id: 'ignores/nextjs',
    group: 'nextjs',
    version: '1.0.0',
    description: 'Global ESLint ignore patterns for Next.js build artifacts and generated env types',
};

export const nextjsIgnores = {
    ignores: ['.next/**', 'out/**', 'next-env.d.ts', '.vercel/**'],
};

export default nextjsIgnores;
