const LODASH_UTIL_PATTERN =
    '^(debounce|throttle|cloneDeep|deepClone|groupBy|keyBy|isEqual|deepEqual|uniqBy|pick|omit|isEmpty|deepMerge)$';
const LODASH_UTIL_MESSAGE =
    "Không tự viết lại hàm tiện ích đã có sẵn trong lodash (debounce, throttle, cloneDeep, groupBy, keyBy, isEqual, uniqBy, pick, omit, isEmpty, deepMerge). Hãy import từ 'lodash'.";

export const globalPresetMeta = {
    id: 'presets/global',
    group: 'global',
    version: '1.0.0',
    requiredPlugins: [
        '@eslint/js',
        'typescript-eslint',
        'eslint-plugin-simple-import-sort',
        'eslint-plugin-import',
        'eslint-config-prettier',
    ],
    description: 'TypeScript strictness, code quality, lodash guard, and import organization (100% error)',
};

export const typescriptStyleRules = {
    'no-empty': ['error', { allowEmptyCatch: true }],
    '@typescript-eslint/no-unused-vars': [
        'error',
        {
            argsIgnorePattern: '^_',
            varsIgnorePattern: '^_',
            caughtErrorsIgnorePattern: '^_',
        },
    ],
    '@typescript-eslint/no-unused-expressions': [
        'error',
        {
            allowShortCircuit: true,
            allowTernary: true,
        },
    ],
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/consistent-type-imports': [
        'error',
        {
            prefer: 'type-imports',
            disallowTypeAnnotations: false,
            fixStyle: 'separate-type-imports',
        },
    ],
    '@typescript-eslint/naming-convention': [
        'error',
        {
            selector: 'interface',
            format: ['PascalCase'],
            custom: {
                regex: '^I[A-Z]',
                match: true,
            },
        },
    ],
    '@typescript-eslint/no-non-null-assertion': 'error',
    '@typescript-eslint/no-namespace': 'error',
};

export const codeQualityRules = {
    eqeqeq: ['error', 'always'],
    'no-nested-ternary': 'error',
    'max-depth': ['error', 3],
    'max-lines': [
        'error',
        {
            max: 500,
            skipBlankLines: true,
            skipComments: true,
        },
    ],
    'no-restricted-syntax': [
        'error',
        {
            selector: `FunctionDeclaration[id.name=/${LODASH_UTIL_PATTERN}/]`,
            message: LODASH_UTIL_MESSAGE,
        },
        {
            selector: `VariableDeclarator[id.name=/${LODASH_UTIL_PATTERN}/] > ArrowFunctionExpression`,
            message: LODASH_UTIL_MESSAGE,
        },
        {
            selector: `VariableDeclarator[id.name=/${LODASH_UTIL_PATTERN}/] > FunctionExpression`,
            message: LODASH_UTIL_MESSAGE,
        },
    ],
};

export const importsRules = {
    'import/first': 'error',
    'import/newline-after-import': 'error',
    'import/no-duplicates': 'error',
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

export const globalPreset = {
    meta: globalPresetMeta,
    groups: { typescriptStyle: typescriptStyleRules, codeQuality: codeQualityRules, imports: importsRules },
    rules: { ...typescriptStyleRules, ...codeQualityRules, ...importsRules },
};

export default globalPreset;
