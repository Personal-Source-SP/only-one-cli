import { reactjsPreset } from './reactjs.js';

export const nextjsPresetMeta = {
    id: 'presets/nextjs',
    group: 'nextjs',
    version: '1.4.0',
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
};

export const nextjsScopedConfigs = [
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
    {
        files: [
            'src/app/**/{page,layout,loading,error,global-error,not-found,forbidden,unauthorized,template,default}.tsx',
        ],
        rules: {
            'react/function-component-definition': 'off',
        },
    },
    {
        files: ['src/**/*.{ts,tsx}'],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    paths: [
                        { name: 'next-i18next', message: 'Use next-intl instead of legacy next-i18next.' },
                    ],
                },
            ],
        },
    },
];

export const nextjsPreset = {
    meta: nextjsPresetMeta,
    groups: { ...reactjsPreset.groups, nextjsCore: nextjsCoreRules, nextjsImports: nextjsImportsRules },
    rules: { ...reactjsPreset.rules, ...nextjsCoreRules, ...nextjsImportsRules },
    scopedConfigs: nextjsScopedConfigs,
};

export default nextjsPreset;
