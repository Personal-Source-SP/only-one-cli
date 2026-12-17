import fs from 'node:fs/promises';
import path from 'node:path';

import { readInstalledLockfile, recordInstalledAssetsBatch, removeInstalledAsset } from '@/core/assets/lockfile.js';
import { resolvePackageRoot } from '@/core/runtime/package-root.js';

export type LinterGroup = 'global' | 'nextjs' | 'nestjs' | 'tests' | 'design-system' | 'i18n';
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

export interface LinterManifest {
    schemaVersion: number;
    pluginName: string;
    groups: LinterGroup[];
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
}

export interface LinterSyncResult {
    proposal: LinterSyncProposal;
    copiedFiles: string[];
    prunedIds: string[];
    configPath: string;
}

async function loadLinterManifest(): Promise<{ assetsDir: string; manifest: LinterManifest }> {
    const packageRoot = resolvePackageRoot(import.meta.url);
    const assetsDir = path.join(packageRoot, 'assets', 'devenv', 'linter');
    const raw = await fs.readFile(path.join(assetsDir, 'manifest.json'), 'utf-8');

    return { assetsDir, manifest: JSON.parse(raw) as LinterManifest };
}

export async function detectProjectStacks(projectDir: string): Promise<DetectedStackInfo> {
    const stacks: LinterGroup[] = ['global'];
    let deps: Record<string, string> = {};

    try {
        const pkgRaw = await fs.readFile(path.join(projectDir, 'package.json'), 'utf-8');
        const pkg = JSON.parse(pkgRaw) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
        deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
    } catch {
        // Fallback to global stack when package.json is absent
    }

    if ('next' in deps || 'react' in deps) stacks.push('nextjs');

    if ('@nestjs/core' in deps || '@nestjs/common' in deps) stacks.push('nestjs');

    if ('vitest' in deps || 'jest' in deps || '@jest/globals' in deps || 'mocha' in deps || '@playwright/test' in deps) {
        stacks.push('tests');
    }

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

export async function inspectLinterSync(projectDir: string, options: LinterSyncOptions = {}): Promise<LinterSyncProposal> {
    const { manifest } = await loadLinterManifest();
    const detected = await detectProjectStacks(projectDir);
    const selectedStacks = options.stacks && options.stacks.length > 0 ? options.stacks : detected.stacks;
    const selectedSet = new Set<LinterGroup>(selectedStacks);
    const lockfile = await readInstalledLockfile(projectDir);
    const installed = lockfile.installed.linter ?? {};
    const targetDir = options.targetDir ?? 'eslint-rules';

    const items: LinterSyncItem[] = [];
    const activeIds = new Set<string>();

    for (const rule of manifest.rules) {
        if (!selectedSet.has(rule.group)) continue;

        activeIds.add(rule.id);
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
        if (!activeIds.has(installedId)) {
            const group = (installedId.split('/')[0] ?? 'global') as LinterGroup;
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
    };
}

function generateStandaloneConfig(pluginName: string, rules: Array<{ manifest: LinterRuleManifest; severity: LinterSeverity }>): string {
    const imports = rules.map((r) => `import ${r.manifest.exportName} from './${r.manifest.file}';`).join('\n');
    const pluginEntries = rules.map((r) => `            '${r.manifest.ruleName}': ${r.manifest.exportName},`).join('\n');
    const ruleConfigs = rules
        .map(
            (r) =>
                `    {\n        files: ${JSON.stringify(r.manifest.files)},\n        rules: { '${pluginName}/${r.manifest.ruleName}': '${r.severity}' },\n    },`,
        )
        .join('\n');

    return `${imports}\n\nexport const onlyOnePlugin = {\n    rules: {\n${pluginEntries}\n    },\n};\n\nexport default [\n    {\n        plugins: { '${pluginName}': onlyOnePlugin },\n    },\n${ruleConfigs}\n];\n`;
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
        const destFile = path.join(destRoot, rule.file);
        await fs.mkdir(path.dirname(destFile), { recursive: true });
        await fs.copyFile(srcFile, destFile);
        const relFile = path.join(proposal.targetDir, rule.file).replace(/\\/g, '/');
        copiedFiles.push(relFile);
        lockEntries.push({ type: 'linter', id: rule.id, version: rule.version, files: [relFile] });
    }

    const configPath = path.join(destRoot, 'only-one.config.mjs');
    await fs.writeFile(configPath, generateStandaloneConfig(manifest.pluginName, activeRules), 'utf-8');
    await recordInstalledAssetsBatch(projectDir, lockEntries, false);

    const prunedIds: string[] = [];

    if (options.prune) {
        const lockfile = await readInstalledLockfile(projectDir);

        for (const item of proposal.items) {
            if (item.action !== 'DELETE') continue;

            const rec = lockfile.installed.linter?.[item.id];

            for (const f of rec?.files ?? []) {
                await fs.rm(path.join(projectDir, f), { force: true });
            }

            await removeInstalledAsset(projectDir, 'linter', item.id, false);
            prunedIds.push(item.id);
        }
    }

    return { proposal, copiedFiles, prunedIds, configPath };
}
