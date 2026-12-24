import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { createRequire } from 'node:module';

export interface LintGateResult {
    status: 'PASS' | 'FAIL' | 'SKIPPED';
    files: string[];
    output: string;
}

const LINTABLE_FILE = /\.[cm]?[jt]sx?$/;
const INDEX_FILE = /^index\.[jt]sx?$/;
const ESLINT_CONFIG = /^(eslint\.config\.[cm]?[jt]s|\.eslintrc(\..+)?)$/;
const PRETTIER_CONFIG = /^(prettier\.config\.[cm]?[jt]s|\.prettierrc(\..+)?)$/;

type ConfigMatcher = (dir: string, entry: string) => boolean;

const isEslintConfig: ConfigMatcher = (_dir, entry) => ESLINT_CONFIG.test(entry);
const isPrettierConfig: ConfigMatcher = (dir, entry) =>
    PRETTIER_CONFIG.test(entry) || (entry === 'package.json' && 'prettier' in JSON.parse(readFileSync(join(dir, entry), 'utf8')));

function findConfigDir(baseDir: string, file: string, isConfig: ConfigMatcher): string | null {
    const root = resolve(baseDir);
    let dir = dirname(resolve(root, file));
    while (true) {
        if (readdirSync(dir).some((entry) => isConfig(dir, entry))) return dir;
        const parent = dirname(dir);
        if (dir === root || parent === dir) return null;
        dir = parent;
    }
}

function existsInHead(baseDir: string, file: string): boolean {
    try {
        execFileSync('git', ['cat-file', '-e', `HEAD:./${file}`], { cwd: baseDir, stdio: 'ignore' });
        return true;
    } catch {
        return false;
    }
}

export function isLintCompanion(baseDir: string, file: string, plannedFiles: string[]): boolean {
    return (
        INDEX_FILE.test(basename(file)) &&
        plannedFiles.some((planned) => dirname(planned) === dirname(file)) &&
        !existsInHead(baseDir, file)
    );
}

function resolveBin(configDir: string, tool: string): string {
    const packagePath = createRequire(join(configDir, 'package.json')).resolve(`${tool}/package.json`);
    const { bin } = JSON.parse(readFileSync(packagePath, 'utf8')) as { bin: string | Record<string, string> };
    return join(dirname(packagePath), typeof bin === 'string' ? bin : bin[tool]);
}

function runToolGate(baseDir: string, changedFiles: string[], tool: string, flags: string[], isConfig: ConfigMatcher): LintGateResult {
    const filesByConfig = new Map<string, string[]>();
    for (const file of changedFiles) {
        if (!LINTABLE_FILE.test(file) || !existsSync(resolve(baseDir, file))) continue;
        const configDir = findConfigDir(baseDir, file, isConfig);
        if (configDir) filesByConfig.set(configDir, [...(filesByConfig.get(configDir) ?? []), file]);
    }

    const files = [...filesByConfig.values()].flat();
    if (files.length === 0) return { status: 'SKIPPED', files, output: '' };

    const failures: string[] = [];
    for (const [configDir, group] of filesByConfig) {
        try {
            const targets = group.map((file) => relative(configDir, resolve(baseDir, file)));
            const run = spawnSync(process.execPath, [resolveBin(configDir, tool), ...flags, ...targets], {
                cwd: configDir,
                encoding: 'utf8',
            });
            if (run.status !== 0) failures.push(`${run.stdout ?? ''}${run.stderr ?? ''}${run.error?.message ?? ''}`.trim());
        } catch (error) {
            failures.push(error instanceof Error ? error.message : String(error));
        }
    }
    return { status: failures.length === 0 ? 'PASS' : 'FAIL', files, output: failures.join('\n') };
}

export const runLintGate = (baseDir: string, changedFiles: string[]): LintGateResult =>
    runToolGate(baseDir, changedFiles, 'eslint', [], isEslintConfig);

export const runFormatGate = (baseDir: string, changedFiles: string[]): LintGateResult =>
    runToolGate(baseDir, changedFiles, 'prettier', ['--check'], isPrettierConfig);
