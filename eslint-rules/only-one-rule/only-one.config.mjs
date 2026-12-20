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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../..');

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
    },
};

// --- base ---
const baseConfig = [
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
    prettierRecommended,
    {
        plugins: { 'only-one': onlyOnePlugin },
    },
];

// --- typescript ---
const typescriptConfig = [
    ...tseslint.configs.recommended,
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
        rules: {
            ...(typescriptPreset.rules ?? {}),
        },
    },
    {
        files: ["**/*.{ts,tsx,js,jsx}"],
        rules: { 'only-one/member-ordering': 'error' },
    },
    {
        files: ["**/*.{ts,tsx}"],
        rules: {
            'only-one/no-inline-object-type': 'error',
            'only-one/no-type-alias': 'error',
        },
    },
    {
        files: ["src/**/*.{ts,tsx}"],
        rules: { 'only-one/no-type-assertion': 'error' },
    },
    ...(typescriptPreset.scopedConfigs ?? []),
];

// --- imports ---
const importsConfig = [
    importPlugin.flatConfigs.recommended,
    importPlugin.flatConfigs.typescript,
    {
        files: ['**/*.ts', '**/*.tsx'],
        plugins: { 'simple-import-sort': simpleImportSort },
        settings: {
            'import/resolver': {
                typescript: {
                    project: path.resolve(projectRoot, 'tsconfig.json'),
                },
            },
        },
        rules: {
            ...(importsPreset.rules ?? {}),
        },
    },
    ...(importsPreset.scopedConfigs ?? []),
];

// --- clean-code ---
const cleanCodeConfig = [
    {
        files: ['**/*.ts', '**/*.tsx'],
        plugins: { sonarjs },
        rules: {
            ...(cleanCodePreset.rules ?? {}),
        },
    },
    {
        files: ["**/*.{ts,tsx,js,jsx}"],
        rules: { 'only-one/async-safety': 'error' },
    },
    {
        files: ["src/**/*.{ts,tsx}"],
        rules: {
            'only-one/no-await-in-condition': 'error',
            'only-one/no-plain-comments': 'error',
            'only-one/statement-spacing': 'error',
        },
    },
    {
        files: ["src/**/*.{ts,tsx,js,jsx}"],
        rules: { 'only-one/prefer-includes': 'error' },
    },
    ...(cleanCodePreset.scopedConfigs ?? []),
];

// --- architecture ---
const architectureConfig = [
    {
        files: ["**/*.{ts,tsx,js,jsx}"],
        rules: { 'only-one/architectural-boundaries': 'error' },
    },
];

// --- test ---
const testConfig = [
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
];

export default [
    ...baseConfig,
    ...typescriptConfig,
    ...importsConfig,
    ...cleanCodeConfig,
    ...architectureConfig,
    ...testConfig,
];
