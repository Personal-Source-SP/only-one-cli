export const importsPresetMeta = {
    id: 'presets/imports',
    group: 'imports',
    version: '1.0.0',
    requiredPlugins: ['eslint-plugin-simple-import-sort', 'eslint-plugin-import'],
    description: 'Import organization, duplicate prevention, and circular dependency guard (100% error)',
};

export const importsRules = {
    'import/first': 'error',
    'import/newline-after-import': 'error',
    'import/no-duplicates': 'error',
    'import/no-cycle': 'error',
    'simple-import-sort/imports': [
        'error',
        {
            groups: [
                ['^(node:)?(child_process|crypto|events|fs|http|https|os|path|process|stream|util)', '^node:'],
                ['^@?\\w'],
                ['^@/'],
                ['^\\.\\.(?!/?$)', '^\\.\\./?$', '^\\./(?=.*/)(?!/?$)', '^\\.(?!/?$)', '^\\./?$'],
            ],
        },
    ],
    'simple-import-sort/exports': 'error',
};

export const importsPreset = {
    meta: importsPresetMeta,
    groups: { imports: importsRules },
    rules: { ...importsRules },
};

export default importsPreset;
