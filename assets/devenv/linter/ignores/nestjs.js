export const nestjsIgnoresMeta = {
    id: 'ignores/nestjs',
    group: 'nestjs',
    version: '1.0.0',
    description: 'Global ESLint ignore patterns for NestJS backend artifacts, coverage, and generated code',
};

export const nestjsIgnores = {
    ignores: ['coverage/**', 'migrations/**', 'prisma/generated/**'],
};

export default nestjsIgnores;
