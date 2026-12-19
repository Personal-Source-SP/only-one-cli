export const nestjsPresetMeta = {
    id: 'presets/nestjs',
    group: 'nestjs',
    version: '1.2.0',
    requiredPlugins: ['@typescript-eslint/eslint-plugin', '@typescript-eslint/parser'],
    description: 'Type-checked async/promise safety and NestJS logger guard (100% error)',
};

export const asyncSafetyRules = {
    '@typescript-eslint/no-floating-promises': 'error',
    '@typescript-eslint/no-misused-promises': 'error',
    '@typescript-eslint/await-thenable': 'error',
    '@typescript-eslint/return-await': ['error', 'in-try-catch'],
    '@typescript-eslint/only-throw-error': 'error',
    'no-console': 'error',
};

export const nestjsCompatRules = {
    'no-restricted-imports': [
        'error',
        {
            paths: [
                {
                    name: '@nestjs/common',
                    importNames: ['Logger'],
                    message: 'Không dùng Logger mặc định của @nestjs/common. Hãy inject LoggerService của dự án.',
                },
            ],
        },
    ],
};

export const nestjsScopedConfigs = [
    {
        files: ['**/*.{service,controller,module,strategy,processor,gateway,resolver,helper}.ts'],
        rules: nestjsCompatRules,
    },
];

export const nestjsPreset = {
    meta: nestjsPresetMeta,
    groups: { asyncSafety: asyncSafetyRules },
    rules: { ...asyncSafetyRules },
    scopedConfigs: nestjsScopedConfigs,
};

export default nestjsPreset;
