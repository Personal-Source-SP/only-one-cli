import path from 'node:path';
import { fileURLToPath } from 'node:url';
import js from '@eslint/js';
import tsParser from '@typescript-eslint/parser';
import importPlugin from 'eslint-plugin-import';
import prettierRecommended from 'eslint-plugin-prettier/recommended';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import sonarjs from 'eslint-plugin-sonarjs';
import tseslint from 'typescript-eslint';
import typescriptPreset from './presets/typescript.js';
import cleanCodePreset from './presets/clean-code.js';
import importsPreset from './presets/imports.js';
import architecturalBoundariesRule from './rules/architecture/architectural-boundaries.js';
import memberOrderingRule from './rules/typescript/member-ordering.js';
import noInlineObjectTypeRule from './rules/typescript/no-inline-object-type.js';
import noTypeAliasRule from './rules/typescript/no-type-alias.js';
import noTypeAssertionRule from './rules/typescript/no-type-assertion.js';
import asyncSafetyRule from './rules/clean-code/async-safety.js';
import noAwaitInConditionRule from './rules/clean-code/no-await-in-condition.js';
import noPlainCommentsRule from './rules/clean-code/no-plain-comments.js';
import statementSpacingRule from './rules/clean-code/statement-spacing.js';
import preferIncludesRule from './rules/clean-code/prefer-includes.js';
import noTrivialAssertionsRule from './rules/tests/no-trivial-assertions.js';
import testsFolderLayoutRule from './rules/tests/tests-folder-layout.js';
import userStoryStructureRule from './rules/tests/user-story-structure.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

export const onlyOnePlugin = {
    rules: {
            'architectural-boundaries': architecturalBoundariesRule,
            'member-ordering': memberOrderingRule,
            'no-inline-object-type': noInlineObjectTypeRule,
            'no-type-alias': noTypeAliasRule,
            'no-type-assertion': noTypeAssertionRule,
            'async-safety': asyncSafetyRule,
            'no-await-in-condition': noAwaitInConditionRule,
            'no-plain-comments': noPlainCommentsRule,
            'statement-spacing': statementSpacingRule,
            'prefer-includes': preferIncludesRule,
            'no-trivial-assertions': noTrivialAssertionsRule,
            'tests-folder-layout': testsFolderLayoutRule,
            'user-story-structure': userStoryStructureRule,
    },
};

export default [
    {
        ignores: [
            'dist/**',
            'node_modules/**',
            '.agents/**',
            'docs/**',
            '**/*.html',
            '**/*.js',
            '**/*.mjs',
            'eslint-rules/**',
        ],
    },
    {
        linterOptions: {
            noInlineConfig: true,
        },
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    importPlugin.flatConfigs.recommended,
    importPlugin.flatConfigs.typescript,
    prettierRecommended,
    {
        files: ['**/*.ts', '**/*.tsx'],
        languageOptions: {
            parser: tsParser,
            parserOptions: {
                project: ['./tsconfig.json'],
                tsconfigRootDir: projectRoot,
                ecmaVersion: 2022,
                sourceType: 'module',
            },
            globals: {
                process: 'readonly',
                __dirname: 'readonly',
                __filename: 'readonly',
                Buffer: 'readonly',
                console: 'readonly',
                module: 'readonly',
                require: 'readonly',
                setTimeout: 'readonly',
                clearTimeout: 'readonly',
                setInterval: 'readonly',
                clearInterval: 'readonly',
                describe: 'readonly',
                it: 'readonly',
                test: 'readonly',
                expect: 'readonly',
                beforeEach: 'readonly',
                afterEach: 'readonly',
                beforeAll: 'readonly',
                afterAll: 'readonly',
                jest: 'readonly',
            },
        },
        plugins: {
            'simple-import-sort': simpleImportSort,
            sonarjs,
        },
        settings: {
            'import/resolver': {
                typescript: {
                    project: path.resolve(projectRoot, 'tsconfig.json'),
                },
            },
        },
        rules: {
            ...(typescriptPreset.rules ?? {}),
            ...(cleanCodePreset.rules ?? {}),
            ...(importsPreset.rules ?? {}),
        },
    },
    {
        files: ['test/**/*.{ts,tsx}'],
        languageOptions: {
            parser: tsParser,
            parserOptions: {
                project: false,
                ecmaVersion: 2022,
                sourceType: 'module',
            },
        },
        rules: {
            '@typescript-eslint/switch-exhaustiveness-check': 'off',
        },
    },
    ...(typescriptPreset.scopedConfigs ?? []),
    ...(cleanCodePreset.scopedConfigs ?? []),
    ...(importsPreset.scopedConfigs ?? []),
    {
        plugins: { 'only-one': onlyOnePlugin },
    },
    {
        files: ["**/*.{ts,tsx,js,jsx}"],
        rules: { 'only-one/architectural-boundaries': 'error' },
    },
    {
        files: ["**/*.{ts,tsx,js,jsx}"],
        rules: { 'only-one/member-ordering': 'error' },
    },
    {
        files: ["**/*.{ts,tsx}"],
        rules: { 'only-one/no-inline-object-type': 'error' },
    },
    {
        files: ["**/*.{ts,tsx}"],
        rules: { 'only-one/no-type-alias': 'error' },
    },
    {
        files: ["src/**/*.{ts,tsx}"],
        rules: { 'only-one/no-type-assertion': 'error' },
    },
    {
        files: ["**/*.{ts,tsx,js,jsx}"],
        rules: { 'only-one/async-safety': 'error' },
    },
    {
        files: ["src/**/*.{ts,tsx}"],
        rules: { 'only-one/no-await-in-condition': 'error' },
    },
    {
        files: ["src/**/*.{ts,tsx}"],
        rules: { 'only-one/no-plain-comments': 'error' },
    },
    {
        files: ["src/**/*.{ts,tsx}"],
        rules: { 'only-one/statement-spacing': 'error' },
    },
    {
        files: ["src/**/*.{ts,tsx,js,jsx}"],
        rules: { 'only-one/prefer-includes': 'error' },
    },
    {
        files: ["**/*.{test,spec}.{ts,tsx,js,jsx}"],
        rules: { 'only-one/no-trivial-assertions': 'error' },
    },
    {
        files: ["**/_tests/**/*.{ts,tsx}","**/tests/**/*.{ts,tsx}","**/__tests__/**/*.{ts,tsx}"],
        rules: { 'only-one/tests-folder-layout': 'error' },
    },
    {
        files: ["**/*.{test,spec}.{ts,tsx,js,jsx}"],
        rules: { 'only-one/user-story-structure': 'error' },
    },
];