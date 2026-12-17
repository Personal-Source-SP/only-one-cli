export const nestjsPresetMeta = {
    id: 'presets/nestjs',
    group: 'nestjs',
    version: '1.0.0',
    requiredPlugins: ['@typescript-eslint/eslint-plugin', '@typescript-eslint/parser', 'eslint-plugin-import'],
    description: 'Type-checked async/promise safety, cycle detection, and NestJS logger guard (100% error)',
};

export const asyncSafetyRules = {
    '@typescript-eslint/no-floating-promises': 'error',
    '@typescript-eslint/no-misused-promises': 'error',
    '@typescript-eslint/await-thenable': 'error',
    '@typescript-eslint/return-await': ['error', 'in-try-catch'],
    '@typescript-eslint/only-throw-error': 'error',
    'no-console': 'error',
    'import/no-cycle': 'error',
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

export const nestjsPreset = {
    meta: nestjsPresetMeta,
    groups: { asyncSafety: asyncSafetyRules, nestjsCompat: nestjsCompatRules },
    rules: { ...asyncSafetyRules, ...nestjsCompatRules },
};

export default nestjsPreset;
