export const nextjsPresetMeta = {
    id: 'presets/nextjs',
    group: 'nextjs',
    version: '1.0.0',
    requiredPlugins: [
        'eslint-config-next',
        'eslint-plugin-react-compiler',
        'eslint-plugin-no-relative-import-paths',
        'eslint-plugin-simple-import-sort',
        'eslint-plugin-perfectionist',
    ],
    description: 'Next.js & React Compiler rules, alias import paths, FE import groups, and JSX prop sorting (100% error)',
};

export const nextjsCoreRules = {
    'react-compiler/react-compiler': 'error',
    'react/no-multi-comp': ['error', { ignoreStateless: false }],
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

export const perfectionistRules = {
    'perfectionist/sort-jsx-props': [
        'error',
        {
            type: 'line-length',
            order: 'asc',
            customGroups: [{ groupName: 'handler', elementNamePattern: '^on[A-Z]' }],
            groups: ['unknown', 'handler'],
        },
    ],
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
    groups: { nextjsCore: nextjsCoreRules, nextjsImports: nextjsImportsRules, perfectionist: perfectionistRules },
    rules: { ...nextjsCoreRules, ...nextjsImportsRules, ...perfectionistRules },
    scopedConfigs: nextjsScopedConfigs,
};

export default nextjsPreset;
