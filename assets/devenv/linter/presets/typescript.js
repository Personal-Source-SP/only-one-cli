export const typescriptPresetMeta = {
    id: 'presets/typescript',
    group: 'typescript',
    version: '1.2.0',
    requiredPlugins: ['typescript-eslint'],
    description: 'TypeScript strictness, interface contract preference, shadow/array guards, naming conventions, and unused code guards (100% error)',
};

export const typescriptStyleRules = {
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
            custom: { regex: '^I[A-Z]', match: true },
        },
    ],
    '@typescript-eslint/no-non-null-assertion': 'error',
    '@typescript-eslint/no-namespace': 'error',
    '@typescript-eslint/switch-exhaustiveness-check': 'error',
    '@typescript-eslint/no-shadow': 'error',
    '@typescript-eslint/array-type': 'error',
    '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
};

export const typescriptPreset = {
    meta: typescriptPresetMeta,
    groups: { typescriptStyle: typescriptStyleRules },
    rules: { ...typescriptStyleRules },
};

export default typescriptPreset;
