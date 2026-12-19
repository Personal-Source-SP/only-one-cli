import fs from 'node:fs/promises';
import path from 'node:path';

import { readInstalledLockfile, recordInstalledAssetsBatch, removeInstalledAsset } from '@/core/assets/lockfile.js';
import { resolvePackageRoot } from '@/core/runtime/package-root.js';

export type LinterGroup =
    | 'architecture'
    | 'typescript'
    | 'clean-code'
    | 'imports'
    | 'reactjs'
    | 'nextjs'
    | 'nestjs'
    | 'tests'
    | 'jest'
    | 'design-system'
    | 'i18n';
export type LinterSeverity = 'warn' | 'error';

export interface LinterRuleManifest {
    id: string;
    ruleName: string;
    group: LinterGroup;
    file: string;
    exportName: string;
    version: string;
    files: string[];
    needsTypeScriptParser: boolean;
    defaultSeverity: LinterSeverity;
    description: string;
}

export interface LinterPresetManifest {
    id: string;
    group: LinterGroup;
    file: string;
    version: string;
    requiredPlugins: string[];
    description: string;
}

export interface LinterManifest {
    schemaVersion: number;
    pluginName: string;
    groups: LinterGroup[];
    presets?: LinterPresetManifest[];
    rules: LinterRuleManifest[];
}

export interface DetectedStackInfo {
    stacks: LinterGroup[];
    hasEslint: boolean;
    eslintVersion?: string;
    eslintWarning?: string;
    hasTypeScript: boolean;
    hasTypeScriptParser: boolean;
    eslintConfigFile?: string;
    parserWarning?: string;
}

export interface LinterSyncItem {
    id: string;
    group: LinterGroup;
    action: 'ADD' | 'UPDATE' | 'DELETE' | 'KEEP';
    installedVersion?: string;
    latestVersion?: string;
    severity: LinterSeverity;
    description: string;
}

export interface LinterSyncOptions {
    stacks?: LinterGroup[];
    severity?: LinterSeverity;
    targetDir?: string;
    prune?: boolean;
}

export interface UntrackedLocalRule {
    relativePath: string;
    inCustomDir: boolean;
    basename: string;
}

export interface MissingPresetPlugin {
    preset: LinterGroup;
    file: string;
    missing: string[];
}

export interface LinterSyncProposal {
    projectDir: string;
    targetDir: string;
    detectedStacks: LinterGroup[];
    selectedStacks: LinterGroup[];
    hasEslint: boolean;
    eslintVersion?: string;
    eslintWarning?: string;
    hasTypeScriptParser: boolean;
    eslintConfigFile?: string;
    parserWarning?: string;
    items: LinterSyncItem[];
    presetItems: LinterPresetManifest[];
    missingPresetPlugins: MissingPresetPlugin[];
    untrackedLocalRules: UntrackedLocalRule[];
    hasCustomConfig: boolean;
}

export interface LinterSyncResult {
    proposal: LinterSyncProposal;
    copiedFiles: string[];
    prunedIds: string[];
    configPath: string;
    customConfigPath: string;
    customConfigCreated: boolean;
}

const CUSTOM_DIR_NAME = 'custom';
const CUSTOM_CONFIG_FILENAME = 'index.mjs';
const PRESETS_DIR_NAME = 'presets';
const RULES_DIR_NAME = 'rules';

function isCustomRuleIdOrPath(value: string): boolean {
    const normalized = value.replace(/\\/g, '/').replace(/^\.\//, '');

    return normalized.startsWith(`${CUSTOM_DIR_NAME}/`) || normalized.includes(`/${CUSTOM_DIR_NAME}/`);
}

function generateEmptyCustomConfig(): string {
    return [
        '// Project-specific business ESLint rules (managed by this repository, never overwritten by only-one CLI).',
        'export const customPlugin = {',
        '    rules: {},',
        '};',
        '',
        'export default [',
        '    {',
        "        plugins: { 'project-custom': customPlugin },",
        '    },',
        '];',
        '',
    ].join('\n');
}

async function scanUntrackedLocalRules(
    projectDir: string,
    targetDir: string,
    managedRelPaths: Set<string>,
): Promise<{ untrackedLocalRules: UntrackedLocalRule[]; hasCustomConfig: boolean }> {
    const rootDir = path.join(projectDir, targetDir);
    const untrackedLocalRules: UntrackedLocalRule[] = [];
    let hasCustomConfig = false;

    async function walk(currentDir: string): Promise<void> {
        let entries;

        try {
            entries = await fs.readdir(currentDir, { withFileTypes: true });
        } catch {
            return;
        }

        for (const entry of entries) {
            const fullPath = path.join(currentDir, entry.name);

            if (entry.isDirectory()) {
                await walk(fullPath);
                continue;
            }

            if (!/\.(?:js|mjs|cjs)$/.test(entry.name)) continue;

            const relFromProject = path.relative(projectDir, fullPath).replace(/\\/g, '/');
            const relFromTarget = path.relative(rootDir, fullPath).replace(/\\/g, '/');

            if (relFromTarget === 'only-one.config.mjs') continue;

            if (relFromTarget === `${PRESETS_DIR_NAME}/index.js`) continue;

            if (relFromTarget === `${CUSTOM_DIR_NAME}/${CUSTOM_CONFIG_FILENAME}`) {
                hasCustomConfig = true;
                continue;
            }

            if (managedRelPaths.has(relFromProject)) continue;

            untrackedLocalRules.push({
                relativePath: relFromProject,
                inCustomDir: relFromTarget.startsWith(`${CUSTOM_DIR_NAME}/`),
                basename: entry.name,
            });
        }
    }

    await walk(rootDir);
    untrackedLocalRules.sort((a, b) => a.relativePath.localeCompare(b.relativePath));

    return { untrackedLocalRules, hasCustomConfig };
}

async function loadLinterManifest(): Promise<{ assetsDir: string; manifest: LinterManifest }> {
    const packageRoot = resolvePackageRoot(import.meta.url);
    const assetsDir = path.join(packageRoot, 'assets', 'devenv', 'linter');
    const raw = await fs.readFile(path.join(assetsDir, 'manifest.json'), 'utf-8');

    return { assetsDir, manifest: JSON.parse(raw) as LinterManifest };
}

export async function detectProjectStacks(projectDir: string): Promise<DetectedStackInfo> {
    const stacks: LinterGroup[] = ['architecture', 'clean-code', 'imports'];
    let deps: Record<string, string> = {};

    try {
        const pkgRaw = await fs.readFile(path.join(projectDir, 'package.json'), 'utf-8');
        const pkg = JSON.parse(pkgRaw) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
        deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
    } catch {
        // Fallback to base semantic groups when package.json is absent
    }

    if ('typescript' in deps) stacks.push('typescript');

    if ('react' in deps || 'next' in deps) stacks.push('reactjs');

    if ('next' in deps) stacks.push('nextjs');

    if ('@nestjs/core' in deps || '@nestjs/common' in deps) stacks.push('nestjs');

    if ('vitest' in deps || 'jest' in deps || '@jest/globals' in deps || 'mocha' in deps || '@playwright/test' in deps) {
        stacks.push('tests');
    }

    if ('jest' in deps || '@jest/globals' in deps) stacks.push('jest');

    if ('antd' in deps || 'tailwindcss' in deps) stacks.push('design-system');

    const eslintVersion = deps.eslint;
    const hasEslint = Boolean(eslintVersion);
    const eslintMajor = eslintVersion ? Number.parseInt(eslintVersion.replace(/^[^\d]*/, ''), 10) : 0;
    const eslintWarning = !hasEslint
        ? 'ESLint is not installed in package.json. Install ESLint v9+: npm i -D eslint@^9 typescript-eslint'
        : Number.isFinite(eslintMajor) && eslintMajor > 0 && eslintMajor < 9
          ? `Detected eslint ${eslintVersion} (< v9). Upgrade to ESLint v9+ Flat Config to use only-one linter rules.`
          : undefined;

    const hasTypeScript = 'typescript' in deps;
    const hasTypeScriptParser = 'typescript-eslint' in deps || '@typescript-eslint/parser' in deps;

    let eslintConfigFile: string | undefined;

    for (const candidate of ['eslint.config.mjs', 'eslint.config.js', 'eslint.config.ts', 'eslint.config.cjs']) {
        try {
            await fs.access(path.join(projectDir, candidate));
            eslintConfigFile = candidate;
            break;
        } catch {
            // Continue searching
        }
    }

    const parserWarning =
        hasTypeScript && !hasTypeScriptParser
            ? 'Detected TypeScript without "typescript-eslint" or "@typescript-eslint/parser". Install typescript-eslint for TS AST rules.'
            : undefined;

    return { stacks, hasEslint, eslintVersion, eslintWarning, hasTypeScript, hasTypeScriptParser, eslintConfigFile, parserWarning };
}

async function readProjectDeps(projectDir: string): Promise<Record<string, string>> {
    try {
        const pkgRaw = await fs.readFile(path.join(projectDir, 'package.json'), 'utf-8');
        const pkg = JSON.parse(pkgRaw) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };

        return { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
    } catch {
        return {};
    }
}

export async function inspectLinterSync(projectDir: string, options: LinterSyncOptions = {}): Promise<LinterSyncProposal> {
    const { manifest } = await loadLinterManifest();
    const detected = await detectProjectStacks(projectDir);
    const selectedStacks = options.stacks && options.stacks.length > 0 ? options.stacks : detected.stacks;
    const selectedSet = new Set<LinterGroup>(selectedStacks);
    const lockfile = await readInstalledLockfile(projectDir);
    const installed = lockfile.installed.linter ?? {};
    const targetDir = options.targetDir ?? 'eslint-rules';
    const projectDeps = await readProjectDeps(projectDir);

    const items: LinterSyncItem[] = [];
    const activeIds = new Set<string>();
    const managedRelPaths = new Set<string>();
    const presetItems: LinterPresetManifest[] = [];
    const missingPresetPlugins: MissingPresetPlugin[] = [];

    for (const preset of manifest.presets ?? []) {
        if (!selectedSet.has(preset.group)) continue;

        presetItems.push(preset);
        managedRelPaths.add(path.join(targetDir, PRESETS_DIR_NAME, preset.file).replace(/\\/g, '/'));
        const missing = preset.requiredPlugins.filter((pkg) => !(pkg in projectDeps));

        if (missing.length > 0) {
            missingPresetPlugins.push({ preset: preset.group, file: preset.file, missing });
        }
    }

    for (const rule of manifest.rules) {
        if (!selectedSet.has(rule.group)) continue;

        activeIds.add(rule.id);
        managedRelPaths.add(path.join(targetDir, RULES_DIR_NAME, rule.file).replace(/\\/g, '/'));
        const current = installed[rule.id];
        const severity = options.severity ?? rule.defaultSeverity;

        if (!current) {
            items.push({
                id: rule.id,
                group: rule.group,
                action: 'ADD',
                latestVersion: rule.version,
                severity,
                description: rule.description,
            });
        } else if (current.version !== rule.version) {
            items.push({
                id: rule.id,
                group: rule.group,
                action: 'UPDATE',
                installedVersion: current.version,
                latestVersion: rule.version,
                severity,
                description: rule.description,
            });
        } else {
            items.push({
                id: rule.id,
                group: rule.group,
                action: 'KEEP',
                installedVersion: current.version,
                latestVersion: rule.version,
                severity,
                description: rule.description,
            });
        }
    }

    for (const [installedId, rec] of Object.entries(installed)) {
        if (isCustomRuleIdOrPath(installedId)) continue;

        if (!activeIds.has(installedId)) {
            const group = (installedId.split('/')[0] ?? 'clean-code') as LinterGroup;
            items.push({
                id: installedId,
                group,
                action: 'DELETE',
                installedVersion: rec.version,
                severity: 'warn',
                description: 'Removed from active stacks or source manifest',
            });
        }
    }

    const { untrackedLocalRules, hasCustomConfig } = await scanUntrackedLocalRules(projectDir, targetDir, managedRelPaths);

    return {
        projectDir,
        targetDir,
        detectedStacks: detected.stacks,
        selectedStacks,
        hasEslint: detected.hasEslint,
        eslintVersion: detected.eslintVersion,
        eslintWarning: detected.eslintWarning,
        hasTypeScriptParser: detected.hasTypeScriptParser,
        eslintConfigFile: detected.eslintConfigFile,
        parserWarning: detected.parserWarning,
        items,
        presetItems,
        missingPresetPlugins,
        untrackedLocalRules,
        hasCustomConfig,
    };
}

function generateStandaloneConfig(
    pluginName: string,
    presets: LinterPresetManifest[],
    rules: Array<{ manifest: LinterRuleManifest; severity: LinterSeverity }>,
): string {
    const presetGroups = new Set(presets.map((p) => p.group));
    const extraPluginImports: string[] = [];
    const extraPluginEntries: string[] = [];

    if (presetGroups.has('clean-code')) {
        extraPluginImports.push("import sonarjs from 'eslint-plugin-sonarjs';");
        extraPluginEntries.push('            sonarjs,');
    }

    if (presetGroups.has('reactjs') || presetGroups.has('nextjs')) {
        extraPluginImports.push("import reactPlugin from 'eslint-plugin-react';");
        extraPluginImports.push("import reactCompiler from 'eslint-plugin-react-compiler';");
        extraPluginImports.push("import reactHooks from 'eslint-plugin-react-hooks';");
        extraPluginEntries.push('            react: reactPlugin,');
        extraPluginEntries.push("            'react-hooks': reactHooks,");
        extraPluginEntries.push("            'react-compiler': reactCompiler,");
    }

    if (presetGroups.has('jest')) {
        extraPluginImports.push("import jestPlugin from 'eslint-plugin-jest';");
        extraPluginEntries.push('            jest: jestPlugin,');
    }

    if (presetGroups.has('design-system')) {
        extraPluginImports.push("import tailwindcss from 'eslint-plugin-tailwindcss';");
        extraPluginEntries.push('            tailwindcss,');
    }

    const presetImportLines = presets.map((p) => {
        const varName = `${p.group.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())}Preset`;

        return { varName, line: `import ${varName} from './${PRESETS_DIR_NAME}/${p.file}';` };
    });
    const ruleImports = rules.map((r) => `import ${r.manifest.exportName} from './${RULES_DIR_NAME}/${r.manifest.file}';`).join('\n');
    const pluginEntries = rules.map((r) => `            '${r.manifest.ruleName}': ${r.manifest.exportName},`).join('\n');
    const presetRuleSpreads = presetImportLines.map((p) => `            ...(${p.varName}.rules ?? {}),`).join('\n');
    const presetScopedSpreads = presetImportLines.map((p) => `    ...(${p.varName}.scopedConfigs ?? []),`).join('\n');
    const ruleConfigs = rules
        .map(
            (r) =>
                `    {\n        files: ${JSON.stringify(r.manifest.files)},\n        rules: { '${pluginName}/${r.manifest.ruleName}': '${r.severity}' },\n    },`,
        )
        .join('\n');

    return [
        "import path from 'node:path';",
        "import { fileURLToPath } from 'node:url';",
        '',
        "import js from '@eslint/js';",
        "import tsParser from '@typescript-eslint/parser';",
        "import importPlugin from 'eslint-plugin-import';",
        "import prettierRecommended from 'eslint-plugin-prettier/recommended';",
        "import simpleImportSort from 'eslint-plugin-simple-import-sort';",
        ...extraPluginImports,
        "import tseslint from 'typescript-eslint';",
        '',
        ...presetImportLines.map((p) => p.line),
        ruleImports,
        '',
        'const __dirname = path.dirname(fileURLToPath(import.meta.url));',
        "const projectRoot = path.resolve(__dirname, '..');",
        '',
        'export const onlyOnePlugin = {',
        '    rules: {',
        pluginEntries,
        '    },',
        '};',
        '',
        'export default [',
        '    {',
        '        ignores: [',
        "            'dist/**',",
        "            'node_modules/**',",
        "            '.agents/**',",
        "            'docs/**',",
        "            '**/*.html',",
        "            '**/*.js',",
        "            '**/*.mjs',",
        "            'eslint-rules/**',",
        '        ],',
        '    },',
        '    {',
        '        linterOptions: {',
        '            noInlineConfig: true,',
        '        },',
        '    },',
        '    js.configs.recommended,',
        '    ...tseslint.configs.recommended,',
        '    importPlugin.flatConfigs.recommended,',
        '    importPlugin.flatConfigs.typescript,',
        '    prettierRecommended,',
        '    {',
        "        files: ['**/*.ts', '**/*.tsx'],",
        '        languageOptions: {',
        '            parser: tsParser,',
        '            parserOptions: {',
        "                project: ['./tsconfig.json'],",
        '                tsconfigRootDir: projectRoot,',
        '                ecmaVersion: 2022,',
        "                sourceType: 'module',",
        '            },',
        '            globals: {',
        "                process: 'readonly',",
        "                __dirname: 'readonly',",
        "                __filename: 'readonly',",
        "                Buffer: 'readonly',",
        "                console: 'readonly',",
        "                module: 'readonly',",
        "                require: 'readonly',",
        "                setTimeout: 'readonly',",
        "                clearTimeout: 'readonly',",
        "                setInterval: 'readonly',",
        "                clearInterval: 'readonly',",
        "                describe: 'readonly',",
        "                it: 'readonly',",
        "                test: 'readonly',",
        "                expect: 'readonly',",
        "                beforeEach: 'readonly',",
        "                afterEach: 'readonly',",
        "                beforeAll: 'readonly',",
        "                afterAll: 'readonly',",
        "                jest: 'readonly',",
        '            },',
        '        },',
        '        plugins: {',
        "            'simple-import-sort': simpleImportSort,",
        ...extraPluginEntries,
        '        },',
        '        settings: {',
        "            'import/resolver': {",
        '                typescript: {',
        "                    project: path.resolve(projectRoot, 'tsconfig.json'),",
        '                },',
        '            },',
        '        },',
        '        rules: {',
        presetRuleSpreads,
        '        },',
        '    },',
        '    {',
        "        files: ['test/**/*.{ts,tsx}'],",
        '        languageOptions: {',
        '            parser: tsParser,',
        '            parserOptions: {',
        '                project: false,',
        '                ecmaVersion: 2022,',
        "                sourceType: 'module',",
        '            },',
        '        },',
        '        rules: {',
        "            '@typescript-eslint/switch-exhaustiveness-check': 'off',",
        '        },',
        '    },',
        presetScopedSpreads,
        '    {',
        `        plugins: { '${pluginName}': onlyOnePlugin },`,
        '    },',
        ruleConfigs,
        '];',
        '',
    ]
        .filter((line) => line !== '')
        .join('\n')
        .replace(/;\nexport /g, ';\n\nexport ')
        .replace(/;\nconst __dirname/g, ';\n\nconst __dirname');
}

export async function applyLinterSync(projectDir: string, options: LinterSyncOptions = {}): Promise<LinterSyncResult> {
    const { assetsDir, manifest } = await loadLinterManifest();
    const proposal = await inspectLinterSync(projectDir, options);
    const destRoot = path.join(projectDir, proposal.targetDir);
    await fs.mkdir(destRoot, { recursive: true });

    const ruleById = new Map(manifest.rules.map((r) => [r.id, r]));
    const copiedFiles: string[] = [];
    const lockEntries: Array<{ type: 'linter'; id: string; version: string; files: string[] }> = [];
    const activeRules: Array<{ manifest: LinterRuleManifest; severity: LinterSeverity }> = [];

    for (const item of proposal.items) {
        if (item.action === 'DELETE') continue;

        const rule = ruleById.get(item.id);

        if (!rule) continue;

        activeRules.push({ manifest: rule, severity: item.severity });

        const srcFile = path.join(assetsDir, 'rules', rule.file);
        const destFile = path.join(destRoot, RULES_DIR_NAME, rule.file);
        await fs.mkdir(path.dirname(destFile), { recursive: true });
        await fs.copyFile(srcFile, destFile);
        const relFile = path.join(proposal.targetDir, RULES_DIR_NAME, rule.file).replace(/\\/g, '/');
        copiedFiles.push(relFile);
        lockEntries.push({ type: 'linter', id: rule.id, version: rule.version, files: [relFile] });
    }

    if (proposal.presetItems.length > 0) {
        const presetsDestDir = path.join(destRoot, PRESETS_DIR_NAME);
        await fs.mkdir(presetsDestDir, { recursive: true });

        for (const preset of proposal.presetItems) {
            const srcPreset = path.join(assetsDir, PRESETS_DIR_NAME, preset.file);
            const destPreset = path.join(presetsDestDir, preset.file);
            await fs.copyFile(srcPreset, destPreset);
            copiedFiles.push(path.join(proposal.targetDir, PRESETS_DIR_NAME, preset.file).replace(/\\/g, '/'));
        }

        await fs.copyFile(path.join(assetsDir, PRESETS_DIR_NAME, 'index.js'), path.join(presetsDestDir, 'index.js'));
        copiedFiles.push(path.join(proposal.targetDir, PRESETS_DIR_NAME, 'index.js').replace(/\\/g, '/'));
    }

    const configPath = path.join(destRoot, 'only-one.config.mjs');
    await fs.writeFile(configPath, generateStandaloneConfig(manifest.pluginName, proposal.presetItems, activeRules), 'utf-8');
    await recordInstalledAssetsBatch(projectDir, lockEntries, false);

    const customDir = path.join(destRoot, CUSTOM_DIR_NAME);
    const customConfigPath = path.join(customDir, CUSTOM_CONFIG_FILENAME);
    let customConfigCreated = false;

    try {
        await fs.access(customConfigPath);
    } catch {
        await fs.mkdir(customDir, { recursive: true });
        await fs.writeFile(customConfigPath, generateEmptyCustomConfig(), 'utf-8');
        customConfigCreated = true;
    }

    const prunedIds: string[] = [];

    if (options.prune) {
        const lockfile = await readInstalledLockfile(projectDir);

        for (const item of proposal.items) {
            if (item.action !== 'DELETE') continue;

            if (isCustomRuleIdOrPath(item.id)) continue;

            const rec = lockfile.installed.linter?.[item.id];

            for (const f of rec?.files ?? []) {
                if (isCustomRuleIdOrPath(f)) continue;

                await fs.rm(path.join(projectDir, f), { force: true });
            }

            await removeInstalledAsset(projectDir, 'linter', item.id, false);
            prunedIds.push(item.id);
        }
    }

    return { proposal, copiedFiles, prunedIds, configPath, customConfigPath, customConfigCreated };
}
