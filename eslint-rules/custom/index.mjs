import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import tseslint from 'typescript-eslint';

import customRulesPlugin from '../../assets/devenv/linter/index.js';
import { cleanCodeRules, cleanCodeScopedConfigs } from '../../assets/devenv/linter/presets/clean-code.js';
import { importsRules } from '../../assets/devenv/linter/presets/imports.js';
import { typescriptStyleRules } from '../../assets/devenv/linter/presets/typescript.js';

export default tseslint.config(
    {
        ignores: [
            'dist/**',
            'coverage/**',
            'node_modules/**',
            '.agents/**',
            'assets/**',
            'scripts/**',
            'eslint-rules/**',
            '*.config.js',
            '*.config.mjs',
        ],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        files: ['src/**/*.ts', 'test/**/*.ts'],
        plugins: {
            'only-one': customRulesPlugin,
            'simple-import-sort': simpleImportSort,
        },
        rules: {
            'no-empty': cleanCodeRules['no-empty'],
            'no-control-regex': 'off',
            '@typescript-eslint/no-unused-expressions': typescriptStyleRules['@typescript-eslint/no-unused-expressions'],
            '@typescript-eslint/no-unused-vars': ['warn', typescriptStyleRules['@typescript-eslint/no-unused-vars'][1]],
            '@typescript-eslint/no-explicit-any': 'warn',
            '@typescript-eslint/consistent-type-imports': typescriptStyleRules['@typescript-eslint/consistent-type-imports'],
            'simple-import-sort/imports': importsRules['simple-import-sort/imports'],
            'simple-import-sort/exports': importsRules['simple-import-sort/exports'],
            'max-lines': ['warn', cleanCodeScopedConfigs[0].rules['max-lines'][1]],
            'only-one/async-safety': ['error', { noDirectReturnAwait: false }],
            'only-one/interface-member-ordering': 'warn',
            'only-one/architectural-boundaries': [
                'error',
                {
                    allowTypeImports: true,
                    boundaries: [{ layer: '/src/core/', cannotImportFrom: ['/src/commands/', '/src/cli/', '@/commands', '@/cli'] }],
                },
            ],
        },
    },
    eslintConfigPrettier,
);
