export const globalIgnoresMeta = {
    id: 'ignores/global',
    group: 'global',
    version: '1.0.0',
    always: true,
    description: 'Baseline global ESLint ignore patterns applied to every project',
};

export const globalIgnores = {
    ignores: [
        'dist/**',
        'node_modules/**',
        '.agents/**',
        'only-one/**',
        'docs/**',
        '**/*.html',
        '**/*.js',
        '**/*.mjs',
        'eslint-rules/**',
    ],
};

export default globalIgnores;
