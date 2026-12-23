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
    file: string;
    version: string;
    files: string[];
    ruleName: string;
    group: LinterGroup;
    exportName: string;
    description: string;
    needsTypeScriptParser: boolean;
    defaultSeverity: LinterSeverity;
}

export interface LinterPresetManifest {
    id: string;
    file: string;
    version: string;
    group: LinterGroup;
    description: string;
    requiredPlugins: string[];
}

export interface LinterPresetSyncItem extends LinterPresetManifest {
    action: 'ADD' | 'UPDATE' | 'DELETE' | 'KEEP';
    contentChanged?: boolean;
    installedVersion?: string;
}

export interface LinterIgnoreManifest {
    id: string;
    file: string;
    version: string;
    always?: boolean;
    description: string;
    group: LinterGroup | 'global';
}

export interface LinterIgnoreSyncItem extends LinterIgnoreManifest {
    action: 'ADD' | 'UPDATE' | 'DELETE' | 'KEEP';
    contentChanged?: boolean;
    installedVersion?: string;
}

export interface LinterManifest {
    pluginName: string;
    schemaVersion: number;
    groups: LinterGroup[];
    rules: LinterRuleManifest[];
    presets?: LinterPresetManifest[];
    ignores?: LinterIgnoreManifest[];
}

export interface DetectedStackInfo {
    hasEslint: boolean;
    stacks: LinterGroup[];
    hasTypeScript: boolean;
    hasTypeScriptParser: boolean;
    eslintVersion?: string;
    eslintWarning?: string;
    parserWarning?: string;
    eslintConfigFile?: string;
}

export interface LinterSyncItem {
    id: string;
    group: LinterGroup;
    description: string;
    severity: LinterSeverity;
    action: 'ADD' | 'UPDATE' | 'DELETE' | 'KEEP';
    latestVersion?: string;
    installedVersion?: string;
}

export interface LinterSyncOptions {
    prune?: boolean;
    targetDir?: string;
    stacks?: LinterGroup[];
    severity?: LinterSeverity;
}

export interface UntrackedLocalRule {
    basename: string;
    relativePath: string;
    inCustomDir: boolean;
}

export interface MissingPresetPlugin {
    file: string;
    missing: string[];
    preset: LinterGroup;
}

export interface LinterSyncProposal {
    targetDir: string;
    projectDir: string;
    hasEslint: boolean;
    items: LinterSyncItem[];
    hasCustomConfig: boolean;
    hasTypeScriptParser: boolean;
    detectedStacks: LinterGroup[];
    selectedStacks: LinterGroup[];
    presetItems: LinterPresetSyncItem[];
    ignoreItems: LinterIgnoreSyncItem[];
    untrackedLocalRules: UntrackedLocalRule[];
    missingPresetPlugins: MissingPresetPlugin[];
    eslintVersion?: string;
    eslintWarning?: string;
    parserWarning?: string;
    eslintConfigFile?: string;
}

export interface LinterSyncResult {
    configPath: string;
    prunedIds: string[];
    copiedFiles: string[];
    customConfigPath: string;
    proposal: LinterSyncProposal;
    customConfigCreated: boolean;
}

const CUSTOM_DIR_NAME = 'custom';
const CUSTOM_CONFIG_FILENAME = 'custom.config.mjs';
const ONLY_ONE_DIR_NAME = 'only-one-rule';
const IGNORES_DIR_NAME = 'ignores';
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
): Promise<{ hasCustomConfig: boolean; untrackedLocalRules: UntrackedLocalRule[] }> {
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
            if (relFromTarget === `${ONLY_ONE_DIR_NAME}/only-one.config.mjs`) continue;

            if (relFromTarget === `${ONLY_ONE_DIR_NAME}/${PRESETS_DIR_NAME}/index.js`) continue;

            if (relFromTarget === `${ONLY_ONE_DIR_NAME}/${IGNORES_DIR_NAME}/index.js`) continue;

            if (relFromTarget === `${CUSTOM_DIR_NAME}/${CUSTOM_CONFIG_FILENAME}`) {
                hasCustomConfig = true;
                continue;
            }

            if (managedRelPaths.has(relFromProject)) continue;

            untrackedLocalRules.push({
                basename: entry.name,
                relativePath: relFromProject,
                inCustomDir: relFromTarget.startsWith(`${CUSTOM_DIR_NAME}/`),
            });
        }
    }

    await walk(rootDir);
    untrackedLocalRules.sort((a, b) => a.relativePath.localeCompare(b.relativePath));

    return { hasCustomConfig, untrackedLocalRules };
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
        const pkg: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> } = JSON.parse(pkgRaw);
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
    return { stacks, hasEslint, eslintVersion, eslintWarning, hasTypeScript, parserWarning, eslintConfigFile, hasTypeScriptParser };
}

async function readProjectDeps(projectDir: string): Promise<Record<string, string>> {
    try {
        const pkgRaw = await fs.readFile(path.join(projectDir, 'package.json'), 'utf-8');
        const pkg: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> } = JSON.parse(pkgRaw);
        return { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
    } catch {
        return {};
    }
}

async function comparePresetFile(srcPath: string, destPath: string): Promise<'missing' | 'same' | 'modified'> {
    let destContent: string;

    try {
        destContent = await fs.readFile(destPath, 'utf-8');
    } catch {
        return 'missing';
    }

    const srcContent = await fs.readFile(srcPath, 'utf-8');
    return srcContent === destContent ? 'same' : 'modified';
}

export async function inspectLinterSync(projectDir: string, options: LinterSyncOptions = {}): Promise<LinterSyncProposal> {
    const { assetsDir, manifest } = await loadLinterManifest();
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
    const ignoreItems: LinterIgnoreSyncItem[] = [];
    const presetItems: LinterPresetSyncItem[] = [];
    const missingPresetPlugins: MissingPresetPlugin[] = [];

    for (const ignoreProfile of manifest.ignores ?? []) {
        if (!ignoreProfile.always && ignoreProfile.group !== 'global' && !selectedSet.has(ignoreProfile.group)) continue;

        activeIds.add(ignoreProfile.id);
        managedRelPaths.add(path.join(targetDir, IGNORES_DIR_NAME, ignoreProfile.file).replace(/\\/g, '/'));
        const current = installed[ignoreProfile.id];
        const srcIgnore = path.join(assetsDir, IGNORES_DIR_NAME, ignoreProfile.file);
        const destIgnore = path.join(projectDir, targetDir, ONLY_ONE_DIR_NAME, IGNORES_DIR_NAME, ignoreProfile.file);
        const fileState = await comparePresetFile(srcIgnore, destIgnore);

        if (!current) {
            ignoreItems.push({
                ...ignoreProfile,
                action: fileState === 'missing' ? 'ADD' : fileState === 'modified' ? 'UPDATE' : 'KEEP',
                ...(fileState === 'modified' ? { contentChanged: true } : {}),
            });
        } else if (current.version !== ignoreProfile.version) {
            ignoreItems.push({
                ...ignoreProfile,
                action: 'UPDATE',
                installedVersion: current.version,
                ...(fileState !== 'same' ? { contentChanged: true } : {}),
            });
        } else if (fileState !== 'same') {
            ignoreItems.push({
                ...ignoreProfile,
                action: 'UPDATE',
                contentChanged: true,
                installedVersion: current.version,
            });
        } else {
            ignoreItems.push({
                ...ignoreProfile,
                action: 'KEEP',
                installedVersion: current.version,
            });
        }
    }

    for (const preset of manifest.presets ?? []) {
        if (!selectedSet.has(preset.group)) continue;

        activeIds.add(preset.id);
        managedRelPaths.add(path.join(targetDir, PRESETS_DIR_NAME, preset.file).replace(/\\/g, '/'));
        const current = installed[preset.id];
        const srcPreset = path.join(assetsDir, PRESETS_DIR_NAME, preset.file);
        const destPreset = path.join(projectDir, targetDir, ONLY_ONE_DIR_NAME, PRESETS_DIR_NAME, preset.file);
        const fileState = await comparePresetFile(srcPreset, destPreset);

        if (!current) {
            presetItems.push({
                ...preset,
                action: fileState === 'missing' ? 'ADD' : fileState === 'modified' ? 'UPDATE' : 'KEEP',
                ...(fileState === 'modified' ? { contentChanged: true } : {}),
            });
        } else if (current.version !== preset.version) {
            presetItems.push({
                ...preset,
                action: 'UPDATE',
                installedVersion: current.version,
                ...(fileState !== 'same' ? { contentChanged: true } : {}),
            });
        } else if (fileState !== 'same') {
            presetItems.push({
                ...preset,
                action: 'UPDATE',
                contentChanged: true,
                installedVersion: current.version,
            });
        } else {
            presetItems.push({
                ...preset,
                action: 'KEEP',
                installedVersion: current.version,
            });
        }

        const missing = preset.requiredPlugins.filter((pkg) => !(pkg in projectDeps));
        if (missing.length > 0) {
            missingPresetPlugins.push({ missing, file: preset.file, preset: preset.group });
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
                severity,
                id: rule.id,
                action: 'ADD',
                group: rule.group,
                latestVersion: rule.version,
                description: rule.description,
            });
        } else if (current.version !== rule.version) {
            items.push({
                severity,
                id: rule.id,
                action: 'UPDATE',
                group: rule.group,
                latestVersion: rule.version,
                description: rule.description,
                installedVersion: current.version,
            });
        } else {
            items.push({
                severity,
                id: rule.id,
                action: 'KEEP',
                group: rule.group,
                latestVersion: rule.version,
                description: rule.description,
                installedVersion: current.version,
            });
        }
    }

    for (const [installedId, rec] of Object.entries(installed)) {
        if (isCustomRuleIdOrPath(installedId)) continue;

        if (!activeIds.has(installedId)) {
            if (installedId.startsWith(`${IGNORES_DIR_NAME}/`)) {
                const ignoreGroup = installedId.slice(`${IGNORES_DIR_NAME}/`.length) as LinterGroup | 'global';
                ignoreItems.push({
                    id: installedId,
                    action: 'DELETE',
                    group: ignoreGroup,
                    version: rec.version,
                    file: `${ignoreGroup}.js`,
                    installedVersion: rec.version,
                    description: 'Removed from active stacks or source manifest',
                });
                continue;
            }

            if (installedId.startsWith(`${PRESETS_DIR_NAME}/`)) {
                const presetGroup = installedId.slice(`${PRESETS_DIR_NAME}/`.length) as LinterGroup;
                presetItems.push({
                    id: installedId,
                    action: 'DELETE',
                    group: presetGroup,
                    version: rec.version,
                    requiredPlugins: [],
                    file: `${presetGroup}.js`,
                    installedVersion: rec.version,
                    description: 'Removed from active stacks or source manifest',
                });
                continue;
            }

            const group = (installedId.split('/')[0] ?? 'clean-code') as unknown as LinterGroup;
            items.push({
                group,
                id: installedId,
                action: 'DELETE',
                severity: 'warn',
                installedVersion: rec.version,
                description: 'Removed from active stacks or source manifest',
            });
        }
    }

    const { untrackedLocalRules, hasCustomConfig } = await scanUntrackedLocalRules(projectDir, targetDir, managedRelPaths);
    return {
        items,
        targetDir,
        projectDir,
        ignoreItems,
        presetItems,
        selectedStacks,
        hasCustomConfig,
        untrackedLocalRules,
        missingPresetPlugins,
        hasEslint: detected.hasEslint,
        detectedStacks: detected.stacks,
        eslintVersion: detected.eslintVersion,
        eslintWarning: detected.eslintWarning,
        parserWarning: detected.parserWarning,
        eslintConfigFile: detected.eslintConfigFile,
        hasTypeScriptParser: detected.hasTypeScriptParser,
    };
}

function toCamelVar(group: string): string {
    return group.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
}

function groupRulesByFiles(
    pluginName: string,
    rules: Array<{ severity: LinterSeverity; manifest: LinterRuleManifest }>,
): Array<{ filesKey: string; entries: string[] }> {
    const grouped = new Map<string, string[]>();

    for (const r of rules) {
        const key = JSON.stringify(r.manifest.files);
        const list = grouped.get(key) ?? [];
        list.push(`'${pluginName}/${r.manifest.ruleName}': '${r.severity}'`);
        grouped.set(key, list);
    }

    return Array.from(grouped.entries()).map(([filesKey, entries]) => ({ filesKey, entries }));
}

function formatGroupedRuleBlocks(pluginName: string, rules: Array<{ severity: LinterSeverity; manifest: LinterRuleManifest }>): string[] {
    return groupRulesByFiles(pluginName, rules).map(({ filesKey, entries }) => {
        if (entries.length === 1) {
            return `    {\n        files: ${filesKey},\n        rules: { ${entries[0]} },\n    },`;
        }

        const inner = entries.map((e) => `            ${e},`).join('\n');
        return `    {\n        files: ${filesKey},\n        rules: {\n${inner}\n        },\n    },`;
    });
}

function generateStandaloneConfig(
    pluginName: string,
    ignores: LinterIgnoreManifest[],
    presets: LinterPresetManifest[],
    rules: Array<{ severity: LinterSeverity; manifest: LinterRuleManifest }>,
): string {
    const presetByGroup = new Map<string, LinterPresetManifest>(presets.map((p) => [p.group, p]));
    const rulesByGroup = new Map<string, Array<{ severity: LinterSeverity; manifest: LinterRuleManifest }>>();

    for (const r of rules) {
        const group = r.manifest.file.includes('/') ? r.manifest.file.split('/')[0] : 'architecture';
        const list = rulesByGroup.get(group) ?? [];
        list.push(r);
        rulesByGroup.set(group, list);
    }

    const extraPluginImports: string[] = [];

    if (presetByGroup.has('clean-code')) extraPluginImports.push("import sonarjs from 'eslint-plugin-sonarjs';");

    if (presetByGroup.has('reactjs') || presetByGroup.has('nextjs')) {
        extraPluginImports.push(
            "import reactPlugin from 'eslint-plugin-react';",
            "import reactCompiler from 'eslint-plugin-react-compiler';",
            "import reactHooks from 'eslint-plugin-react-hooks';",
        );
    }

    if (presetByGroup.has('nextjs')) {
        extraPluginImports.push("import noRelativeImportPaths from 'eslint-plugin-no-relative-import-paths';");
    }

    if (presetByGroup.has('jest')) extraPluginImports.push("import jestPlugin from 'eslint-plugin-jest';");

    if (presetByGroup.has('design-system')) extraPluginImports.push("import tailwindcss from 'eslint-plugin-tailwindcss';");

    const ignoreImportLines = ignores.map((ig) => {
        const varName = `${toCamelVar(ig.group)}Ignores`;
        return `import ${varName} from './${IGNORES_DIR_NAME}/${ig.file}';`;
    });
    const ignoreSpreadLines = ignores.map((ig) => `    ${toCamelVar(ig.group)}Ignores,`);

    const presetImportLines = presets.map((p) => {
        const varName = `${toCamelVar(p.group)}Preset`;
        return `import ${varName} from './${PRESETS_DIR_NAME}/${p.file}';`;
    });
    const ruleImports = rules.map((r) => `import ${r.manifest.exportName} from './${RULES_DIR_NAME}/${r.manifest.file}';`).join('\n');
    const pluginEntries = rules.map((r) => `            '${r.manifest.ruleName}': ${r.manifest.exportName},`).join('\n');

    const domainPlugins: Record<string, string[]> = {
        'clean-code': presetByGroup.has('clean-code') ? ['sonarjs'] : [],
        reactjs: presetByGroup.has('reactjs') ? ['react: reactPlugin', "'react-hooks': reactHooks", "'react-compiler': reactCompiler"] : [],
        jest: presetByGroup.has('jest') ? ['jest: jestPlugin'] : [],
        'design-system': presetByGroup.has('design-system') ? ['tailwindcss'] : [],
    };

    const orderedGroups = Array.from(new Set(['typescript', 'imports', ...presets.map((p) => p.group), ...rulesByGroup.keys()]));
    const domainSections: string[] = [];
    const exportedDomainVars: string[] = ['baseConfig'];

    for (const group of orderedGroups) {
        const preset = presetByGroup.get(group);
        const groupRules = rulesByGroup.get(group) ?? [];
        if (!preset && groupRules.length === 0 && group !== 'typescript' && group !== 'imports') continue;

        const varName = `${toCamelVar(group)}Config`;
        const presetVar = `${toCamelVar(group)}Preset`;
        exportedDomainVars.push(varName);

        const lines: string[] = [`// --- ${group} ---`, `const ${varName} = [`];

        if (group === 'typescript') {
            lines.push(
                '    ...tseslint.configs.recommended,',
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
                ...(preset ? ['        rules: {', `            ...(${presetVar}.rules ?? {}),`, '        },'] : []),
                '    },',
            );
        } else if (group === 'imports') {
            const importPlugins = ["'simple-import-sort': simpleImportSort"];

            if (presetByGroup.has('nextjs')) importPlugins.push("'no-relative-import-paths': noRelativeImportPaths");

            lines.push(
                '    importPlugin.flatConfigs.recommended,',
                '    importPlugin.flatConfigs.typescript,',
                '    {',
                "        files: ['**/*.ts', '**/*.tsx'],",
                `        plugins: { ${importPlugins.join(', ')} },`,
                '        settings: {',
                "            'import/resolver': {",
                '                typescript: {',
                "                    project: path.resolve(projectRoot, 'tsconfig.json'),",
                '                },',
                '            },',
                '        },',
                ...(preset ? ['        rules: {', `            ...(${presetVar}.rules ?? {}),`, '        },'] : []),
                '    },',
            );
        } else if (preset) {
            const pluginsList = domainPlugins[group] ?? [];
            lines.push('    {', "        files: ['**/*.ts', '**/*.tsx'],");

            if (pluginsList.length > 0) lines.push(`        plugins: { ${pluginsList.join(', ')} },`);

            lines.push('        rules: {', `            ...(${presetVar}.rules ?? {}),`, '        },', '    },');
        }

        lines.push(...formatGroupedRuleBlocks(pluginName, groupRules));

        if (preset) lines.push(`    ...(${presetVar}.scopedConfigs ?? []),`);

        lines.push('];', '');
        domainSections.push(lines.join('\n'));
    }

    exportedDomainVars.push('testConfig');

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
        ...ignoreImportLines,
        ...presetImportLines,
        ruleImports,
        '',
        'const __dirname = path.dirname(fileURLToPath(import.meta.url));',
        "const projectRoot = path.resolve(__dirname, '../..');",
        '',
        'export const onlyOnePlugin = {',
        '    rules: {',
        pluginEntries,
        '    },',
        '};',
        '',
        '// --- base ---',
        'const baseConfig = [',
        ...ignoreSpreadLines,
        '    {',
        '        linterOptions: {',
        '            noInlineConfig: true,',
        '        },',
        '    },',
        '    js.configs.recommended,',
        '    prettierRecommended,',
        '    {',
        `        plugins: { '${pluginName}': onlyOnePlugin },`,
        '    },',
        '];',
        '',
        ...domainSections,
        '// --- test ---',
        'const testConfig = [',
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
        '];',
        '',
        'export default [',
        ...exportedDomainVars.map((v) => `    ...${v},`),
        '];',
        '',
    ].join('\n');
}

export async function applyLinterSync(projectDir: string, options: LinterSyncOptions = {}): Promise<LinterSyncResult> {
    const { assetsDir, manifest } = await loadLinterManifest();
    const proposal = await inspectLinterSync(projectDir, options);
    const destRoot = path.join(projectDir, proposal.targetDir);
    const onlyOneRoot = path.join(destRoot, ONLY_ONE_DIR_NAME);
    await fs.mkdir(onlyOneRoot, { recursive: true });

    const ruleById = new Map(manifest.rules.map((r) => [r.id, r]));
    const copiedFiles: string[] = [];
    const lockEntries: Array<{ id: string; type: 'linter'; files: string[]; version: string }> = [];
    const activeRules: Array<{ severity: LinterSeverity; manifest: LinterRuleManifest }> = [];

    for (const item of proposal.items) {
        if (item.action === 'DELETE') continue;

        const rule = ruleById.get(item.id);
        if (!rule) continue;

        activeRules.push({ manifest: rule, severity: item.severity });

        const srcFile = path.join(assetsDir, 'rules', rule.file);
        const destFile = path.join(onlyOneRoot, RULES_DIR_NAME, rule.file);
        await fs.mkdir(path.dirname(destFile), { recursive: true });
        await fs.copyFile(srcFile, destFile);
        const relFile = path.join(proposal.targetDir, ONLY_ONE_DIR_NAME, RULES_DIR_NAME, rule.file).replace(/\\/g, '/');
        copiedFiles.push(relFile);
        lockEntries.push({ id: rule.id, type: 'linter', files: [relFile], version: rule.version });
    }

    const activeIgnores = proposal.ignoreItems.filter((i) => i.action !== 'DELETE');
    if (activeIgnores.length > 0) {
        const ignoresDestDir = path.join(onlyOneRoot, IGNORES_DIR_NAME);
        await fs.mkdir(ignoresDestDir, { recursive: true });

        for (const ignoreProfile of activeIgnores) {
            const srcIgnore = path.join(assetsDir, IGNORES_DIR_NAME, ignoreProfile.file);
            const destIgnore = path.join(ignoresDestDir, ignoreProfile.file);
            await fs.copyFile(srcIgnore, destIgnore);
            const relIgnoreFile = path
                .join(proposal.targetDir, ONLY_ONE_DIR_NAME, IGNORES_DIR_NAME, ignoreProfile.file)
                .replace(/\\/g, '/');
            copiedFiles.push(relIgnoreFile);
            lockEntries.push({ id: ignoreProfile.id, type: 'linter', files: [relIgnoreFile], version: ignoreProfile.version });
        }

        await fs.copyFile(path.join(assetsDir, IGNORES_DIR_NAME, 'index.js'), path.join(ignoresDestDir, 'index.js'));
        copiedFiles.push(path.join(proposal.targetDir, ONLY_ONE_DIR_NAME, IGNORES_DIR_NAME, 'index.js').replace(/\\/g, '/'));
    }

    const activePresets = proposal.presetItems.filter((p) => p.action !== 'DELETE');
    if (activePresets.length > 0) {
        const presetsDestDir = path.join(onlyOneRoot, PRESETS_DIR_NAME);
        await fs.mkdir(presetsDestDir, { recursive: true });

        for (const preset of activePresets) {
            const srcPreset = path.join(assetsDir, PRESETS_DIR_NAME, preset.file);
            const destPreset = path.join(presetsDestDir, preset.file);
            await fs.copyFile(srcPreset, destPreset);
            const relPresetFile = path.join(proposal.targetDir, ONLY_ONE_DIR_NAME, PRESETS_DIR_NAME, preset.file).replace(/\\/g, '/');
            copiedFiles.push(relPresetFile);
            lockEntries.push({ id: preset.id, type: 'linter', files: [relPresetFile], version: preset.version });
        }

        await fs.copyFile(path.join(assetsDir, PRESETS_DIR_NAME, 'index.js'), path.join(presetsDestDir, 'index.js'));
        copiedFiles.push(path.join(proposal.targetDir, ONLY_ONE_DIR_NAME, PRESETS_DIR_NAME, 'index.js').replace(/\\/g, '/'));
    }

    const configPath = path.join(onlyOneRoot, 'only-one.config.mjs');
    await fs.writeFile(configPath, generateStandaloneConfig(manifest.pluginName, activeIgnores, activePresets, activeRules), 'utf-8');
    await recordInstalledAssetsBatch(projectDir, lockEntries, false);

    const customDir = path.join(destRoot, CUSTOM_DIR_NAME);
    const customConfigPath = path.join(customDir, CUSTOM_CONFIG_FILENAME);
    let customConfigCreated = false;

    try {
        await fs.access(customConfigPath);
    } catch {
        await fs.mkdir(path.join(customDir, RULES_DIR_NAME), { recursive: true });
        await fs.mkdir(path.join(customDir, PRESETS_DIR_NAME), { recursive: true });
        await fs.writeFile(customConfigPath, generateEmptyCustomConfig(), 'utf-8');
        customConfigCreated = true;
    }

    const prunedIds: string[] = [];

    if (options.prune) {
        const lockfile = await readInstalledLockfile(projectDir);

        for (const item of [...proposal.items, ...proposal.ignoreItems, ...proposal.presetItems]) {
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

    return { proposal, prunedIds, configPath, copiedFiles, customConfigPath, customConfigCreated };
}
