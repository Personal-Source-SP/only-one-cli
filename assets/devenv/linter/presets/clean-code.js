const LODASH_UTIL_PATTERN = '^(debounce|throttle|cloneDeep|deepClone|groupBy|keyBy|isEqual|deepEqual|uniqBy|pick|omit|isEmpty|deepMerge)$';
const LODASH_UTIL_MESSAGE =
    "Không tự viết lại hàm tiện ích đã có sẵn trong lodash (debounce, throttle, cloneDeep, groupBy, keyBy, isEqual, uniqBy, pick, omit, isEmpty, deepMerge). Hãy import từ 'lodash'.";

export const cleanCodePresetMeta = {
    id: 'presets/clean-code',
    group: 'clean-code',
    version: '1.6.0',
    requiredPlugins: ['@eslint/js', 'eslint-plugin-sonarjs', 'eslint-config-prettier'],
    description:
        'Clean Code, readability control-flow, variable safety, SOLID limits, func-style expression, sonarjs smells, lodash guard, no await in ternary, and no inline fn in return object (100% error)',
};

export const cleanCodeRules = {
    eqeqeq: ['error', 'always'],
    'func-style': ['error', 'expression'],
    'no-empty': ['error', { allowEmptyCatch: true }],
    'no-else-return': 'error',
    curly: 'error',
    'no-lonely-if': 'error',
    'no-unneeded-ternary': 'error',
    'no-useless-return': 'error',
    'prefer-const': 'error',
    'object-shorthand': 'error',
    'no-param-reassign': ['error', { props: false }],
    'no-nested-ternary': 'error',
    'max-depth': ['error', 3],
    'max-nested-callbacks': ['error', 3],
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
        {
            selector: 'ConditionalExpression > AwaitExpression',
            message: "Không dùng 'await' bên trong ternary (? :). Hãy tách thành if/else.",
        },
        {
            selector: 'ReturnStatement > ObjectExpression > Property > ArrowFunctionExpression',
            message: 'Không khai báo arrow function inline trong object return. Hãy tách thành hàm có tên trước khi return.',
        },
        {
            selector: 'ReturnStatement > ObjectExpression > Property > FunctionExpression',
            message: 'Không khai báo function inline trong object return. Hãy tách thành hàm có tên trước khi return.',
        },
        {
            selector: ':function[params.length>3]:not(MethodDefinition[kind="constructor"] > FunctionExpression)',
            message: 'Hàm/method có quá nhiều tham số (tối đa 3, không tính constructor). Hãy gom vào object/interface.',
        },
    ],
};

export const sonarjsRules = {
    'sonarjs/no-identical-functions': 'error',
    'sonarjs/no-collapsible-if': 'error',
    'sonarjs/no-duplicated-branches': 'error',
    'sonarjs/no-small-switch': 'error',
    'sonarjs/prefer-single-boolean-return': 'error',
    'sonarjs/no-inverted-boolean-check': 'error',
    'sonarjs/no-redundant-boolean': 'error',
    'sonarjs/prefer-immediate-return': 'error',
    'sonarjs/no-nested-template-literals': 'error',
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
            'max-statements': ['error', 25],
        },
    },
];

export const cleanCodePreset = {
    meta: cleanCodePresetMeta,
    groups: { cleanCode: cleanCodeRules, sonarjs: sonarjsRules },
    rules: { ...cleanCodeRules, ...sonarjsRules },
    scopedConfigs: cleanCodeScopedConfigs,
};

export default cleanCodePreset;
