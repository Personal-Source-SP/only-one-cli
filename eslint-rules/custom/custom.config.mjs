// Project-specific business ESLint rules (managed by this repository, never overwritten by only-one CLI).
export const customPlugin = {
    rules: {},
};

export default [
    {
        plugins: { 'project-custom': customPlugin },
    },
    {
        files: ['**/*.{ts,tsx,js,jsx}'],
        rules: {
            // Only keep auto-fixable rules active for only-one-cli
            '@typescript-eslint/naming-convention': 'off',
            '@typescript-eslint/no-unused-vars': 'off',
            '@typescript-eslint/no-explicit-any': 'off',
            '@typescript-eslint/no-non-null-assertion': 'off',
            'only-one/no-inline-object-type': 'off',
            'only-one/no-plain-comments': 'off',
            'only-one/member-ordering': 'off',
            'only-one/no-type-assertion': 'off',
            'only-one/no-await-in-condition': 'off',
            'sonarjs/cognitive-complexity': 'off',
            'sonarjs/no-duplicate-string': 'off',
            'import/no-named-as-default-member': 'off',
            'import/export': 'off',
            'no-nested-ternary': 'off',
            'no-restricted-syntax': 'off',
            complexity: 'off',
            'max-lines-per-function': 'off',
            'max-params': 'off',
            'max-depth': 'off',
            'max-lines': 'off',
            eqeqeq: 'off',
        },
    },
];
