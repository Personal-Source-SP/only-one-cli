const LODASH_UTIL_PATTERN =
    '^(debounce|throttle|cloneDeep|deepClone|groupBy|keyBy|isEqual|deepEqual|uniqBy|pick|omit|isEmpty|deepMerge)$';
const LODASH_UTIL_MESSAGE =
    "Không tự viết lại hàm tiện ích đã có sẵn trong lodash (debounce, throttle, cloneDeep, groupBy, keyBy, isEqual, uniqBy, pick, omit, isEmpty, deepMerge). Hãy import từ 'lodash'.";

export const cleanCodePresetMeta = {
    id: 'presets/clean-code',
    group: 'clean-code',
    version: '1.0.0',
    requiredPlugins: ['@eslint/js', 'eslint-plugin-sonarjs', 'eslint-config-prettier'],
    description: 'Clean Code, SOLID built-in limits, sonarjs smells, and lodash guard (100% error)',
};

export const cleanCodeRules = {
    eqeqeq: ['error', 'always'],
    'no-empty': ['error', { allowEmptyCatch: true }],
    'no-nested-ternary': 'error',
    'max-depth': ['error', 3],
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

export const solidRules = {
    'max-params': ['error', 3],
    'class-methods-use-this': 'error',
};

export const sonarjsRules = {
    'sonarjs/no-identical-functions': 'error',
    'sonarjs/no-collapsible-if': 'error',
    'sonarjs/no-duplicated-branches': 'error',
    'sonarjs/no-small-switch': 'error',
    'sonarjs/prefer-single-boolean-return': 'error',
};

export const cleanCodeScopedConfigs = [
    {
        files: ['src/**/*.{ts,tsx,js,jsx}'],
        ignores: ['**/*.{test,spec}.{ts,tsx,js,jsx}', '**/constants/**/*.{ts,tsx,js,jsx}'],
        rules: {
            complexity: ['error', 15],
            'sonarjs/cognitive-complexity': ['error', 15],
            'sonarjs/no-duplicate-string': ['error', { threshold: 5 }],
            'max-lines': ['error', { max: 500, skipBlankLines: true, skipComments: true }],
            'max-lines-per-function': ['error', { max: 120, skipBlankLines: true, skipComments: true }],
        },
    },
];

export const cleanCodePreset = {
    meta: cleanCodePresetMeta,
    groups: { cleanCode: cleanCodeRules, solid: solidRules, sonarjs: sonarjsRules },
    rules: { ...cleanCodeRules, ...solidRules, ...sonarjsRules },
    scopedConfigs: cleanCodeScopedConfigs,
};

export default cleanCodePreset;
