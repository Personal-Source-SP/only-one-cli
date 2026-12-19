import { reactjsPreset } from './reactjs.js';

export const nextjsPresetMeta = {
    id: 'presets/nextjs',
    group: 'nextjs',
    version: '1.1.0',
    extends: ['reactjs'],
    requiredPlugins: [
        'eslint-config-next',
        'eslint-plugin-no-relative-import-paths',
        'eslint-plugin-simple-import-sort',
    ],
    description: 'Next.js App Router rules extending reactjs preset, alias import paths, and FE import groups (100% error)',
};

export const nextjsCoreRules = {
    'no-relative-import-paths/no-relative-import-paths': [
        'error',
        {
            allowSameFolder: true,
            rootDir: 'src',
            prefix: '@',
        },
    ],
};

export const nextjsImportsRules = {
    'simple-import-sort/imports': [
        'error',
        {
            groups: [
                ['^react', '^next', '^@?\\w'],
                [
                    '^@/',
                    '^@(components|config|constants|contexts|enums|hooks|interfaces|providers|services|stores|styles|utils)(/|$)',
                ],
                ['^\\.\\.(?!/?$)', '^\\.\\./?$', '^\\./(?=.*/)(?!/?$)', '^\\.(?!/?$)', '^\\./?$'],
                ['^.+\\.s?css$'],
            ],
        },
    ],
    'simple-import-sort/exports': 'error',
};

export const nextjsScopedConfigs = [
    {
        files: ['src/components/**/*.{ts,tsx}'],
        rules: {
            'no-restricted-syntax': [
                'error',
                {
                    selector: 'ExportDefaultDeclaration',
                    message: 'Use named exports in src/components (export const X). App routes may use default exports.',
                },
            ],
        },
    },
    {
        files: ['src/app/**/*.{ts,tsx}'],
        rules: {
            'no-relative-import-paths/no-relative-import-paths': [
                'error',
                { allowSameFolder: true, allowedDepth: 2, rootDir: 'src', prefix: '@' },
            ],
        },
    },
    {
        files: ['src/app/**/page.tsx'],
        rules: { 'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }] },
    },
];

export const nextjsPreset = {
    meta: nextjsPresetMeta,
    groups: { ...reactjsPreset.groups, nextjsCore: nextjsCoreRules, nextjsImports: nextjsImportsRules },
    rules: { ...reactjsPreset.rules, ...nextjsCoreRules, ...nextjsImportsRules },
    scopedConfigs: nextjsScopedConfigs,
};

export default nextjsPreset;
