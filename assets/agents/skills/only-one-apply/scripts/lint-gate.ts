import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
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

function findConfigDir(baseDir: string, file: string): string | null {
    const root = resolve(baseDir);
    let dir = dirname(resolve(root, file));
    while (true) {
        if (readdirSync(dir).some((entry) => ESLINT_CONFIG.test(entry))) return dir;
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

export function runLintGate(baseDir: string, changedFiles: string[]): LintGateResult {
    const filesByConfig = new Map<string, string[]>();
    for (const file of changedFiles) {
        if (!LINTABLE_FILE.test(file) || !existsSync(resolve(baseDir, file))) continue;
        const configDir = findConfigDir(baseDir, file);
        if (configDir) filesByConfig.set(configDir, [...(filesByConfig.get(configDir) ?? []), file]);
    }

    const files = [...filesByConfig.values()].flat();
    if (files.length === 0) return { status: 'SKIPPED', files, output: '' };

    const failures: string[] = [];
    for (const [configDir, group] of filesByConfig) {
        try {
            const eslintPackage = createRequire(join(configDir, 'package.json')).resolve('eslint/package.json');
            const targets = group.map((file) => relative(configDir, resolve(baseDir, file)));
            const run = spawnSync(process.execPath, [join(dirname(eslintPackage), 'bin/eslint.js'), ...targets], {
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
