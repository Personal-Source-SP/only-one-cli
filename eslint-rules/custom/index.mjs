// Project-specific ESLint overrides for only-one-cli (never overwritten by only-one CLI sync).
export default [
    {
        ignores: ['coverage/**', 'assets/**', 'scripts/**', 'test/**', '*.config.js', '*.config.mjs'],
    },
    {
        files: ['src/**/*.ts', 'test/**/*.ts'],
        rules: {
            'no-control-regex': 'off',
            'only-one/architectural-boundaries': [
                'error',
                {
                    allowTypeImports: true,
                    boundaries: [{ layer: '/src/core/', cannotImportFrom: ['/src/commands/', '/src/cli/', '@/commands', '@/cli'] }],
                },
            ],
        },
    },
];
