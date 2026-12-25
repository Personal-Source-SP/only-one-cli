import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export interface ScopeAlignmentResult {
    aligned: boolean;
    plannedFiles: string[];
    unexpectedFiles: string[];
    missingFiles: string[];
}

export interface GitChanges {
    files: string[];
    /** Maps each rename source to its destination. */
    renames: Record<string, string>;
}

export interface BaselineSnapshot {
    createdAt: string;
    files: Record<string, string>;
}

const TASK_BLOCK_REGEX = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;

const normalizePath = (p: string): string => p.replace(/\\/g, '/').replace(/^\.\//, '').trim();

export function stripFencedCodeBlocks(content: string): string {
    const lines = content.split(/\r?\n/);
    const output: string[] = [];
    let activeFence: { indent: string; marker: string } | null = null;
    for (const line of lines) {
        const fenceMatch = line.match(/^(\s*)(`{3,}|~{3,})/);
        if (fenceMatch) {
            const [indent, marker] = [fenceMatch[1], fenceMatch[2][0]];
            if (!activeFence) {
                activeFence = { indent, marker };
                continue;
            }
            // A diff context line prefixes its own fence with a space, so it must not close the outer fence.
            if (activeFence.marker === marker && activeFence.indent === indent) {
                activeFence = null;
                continue;
            }
        }
        if (!activeFence) output.push(line);
    }
    return output.join('\n');
}

export function readGitChanges(cwd: string): GitChanges {
    // -z keeps paths unquoted and puts a rename source in its own entry after the destination.
    const args = ['status', '--porcelain', '-z', '--renames', '-uall'];
    const entries = execFileSync('git', args, { cwd, encoding: 'utf8' }).split('\0').filter(Boolean);
    const files: string[] = [];
    const renames: Record<string, string> = {};
    for (let i = 0; i < entries.length; i++) {
        const file = entries[i].slice(3);
        files.push(file);
        if (entries[i].slice(0, 2).includes('R')) {
            const source = entries[++i];
            files.push(source);
            renames[source] = file;
        }
    }
    return { files, renames };
}

/** Adds planned files hidden by .gitignore, which git status never lists. */
export function readScopeChanges(cwd: string, planContent: string): GitChanges {
    const { files, renames } = readGitChanges(cwd);
    const blocks = [...stripFencedCodeBlocks(planContent).matchAll(TASK_BLOCK_REGEX)];
    // A finished block leaves its file on disk, except [DELETE].
    const finished = blocks
        .map(([, action, path]) => ({ action, file: normalizePath(path) }))
        .filter(({ action, file }) => existsSync(join(cwd, file)) === (action !== 'DELETE'))
        .map(({ file }) => file);
    const ignored = spawnSync('git', ['check-ignore', '-z', '--stdin'], { cwd, encoding: 'utf8', input: finished.join('\0') });
    return { files: [...new Set([...files, ...(ignored.stdout ?? '').split('\0').filter(Boolean)])], renames };
}

function hashFile(baseDir: string, relPath: string): string {
    const abs = join(baseDir, relPath);
    if (!existsSync(abs)) return 'DELETED';
    try {
        return createHash('sha256').update(readFileSync(abs)).digest('hex');
    } catch {
        return 'UNREADABLE';
    }
}

function baselinePath(baseDir: string, taskKey: string): string {
    const key = createHash('sha256')
        .update(`${resolve(baseDir)}::${taskKey}`)
        .digest('hex')
        .slice(0, 16);
    const dir = join(tmpdir(), 'only-one-baselines');
    mkdirSync(dir, { recursive: true });
    return join(dir, `${key}.json`);
}

export function captureBaselineSnapshot(baseDir: string, taskKey: string, changedFiles: string[]): BaselineSnapshot {
    const files: Record<string, string> = {};
    for (const raw of changedFiles) {
        const norm = normalizePath(raw);
        if (norm) files[norm] = hashFile(baseDir, norm);
    }
    const snapshot: BaselineSnapshot = { createdAt: new Date().toISOString(), files };
    writeFileSync(baselinePath(baseDir, taskKey), JSON.stringify(snapshot, null, 2), 'utf8');
    return snapshot;
}

export function readBaselineCreatedAt(baseDir: string, taskKey: string): string | undefined {
    try {
        return (JSON.parse(readFileSync(baselinePath(baseDir, taskKey), 'utf8')) as BaselineSnapshot).createdAt;
    } catch {
        return undefined;
    }
}

export function computeSessionDelta(baseDir: string, taskKey: string, currentChangedFiles: string[]): string[] {
    const file = baselinePath(baseDir, taskKey);
    if (!existsSync(file)) return currentChangedFiles;
    try {
        const parsed = JSON.parse(readFileSync(file, 'utf8')) as BaselineSnapshot;
        const baseFiles = parsed.files || {};
        return currentChangedFiles.filter((raw) => {
            const norm = normalizePath(raw);
            if (!norm) return false;
            if (!(norm in baseFiles)) return true;
            return hashFile(baseDir, norm) !== baseFiles[norm];
        });
    } catch {
        return currentChangedFiles;
    }
}

export function clearBaselineSnapshot(baseDir: string, taskKey: string): void {
    const file = baselinePath(baseDir, taskKey);
    if (existsSync(file)) rmSync(file, { force: true });
}

export function checkScopeAlignment(
    planContent: string,
    actualChangedFiles: string[],
    renames: Record<string, string> = {},
): ScopeAlignmentResult {
    const cleanContent = stripFencedCodeBlocks(planContent);
    const plannedSet = new Set<string>();
    const renameTargets = new Set<string>();
    for (const match of cleanContent.matchAll(TASK_BLOCK_REGEX)) {
        plannedSet.add(normalizePath(match[2]));
        if (match[1] === 'RENAME') renameTargets.add(normalizePath(match[2]));
    }

    const actualSet = new Set(actualChangedFiles.map(normalizePath).filter((p) => Boolean(p) && !p.startsWith('only-one/tasks/')));

    const plannedFiles = [...plannedSet];
    const unexpectedFiles = [...actualSet].filter((file) => !plannedSet.has(file) && !renameTargets.has(renames[file]));
    const missingFiles = plannedFiles.filter((file) => !actualSet.has(file));

    return {
        aligned: unexpectedFiles.length === 0 && missingFiles.length === 0,
        plannedFiles,
        unexpectedFiles,
        missingFiles,
    };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    const args = process.argv.slice(2);
    const capIdx = args.indexOf('--capture-baseline');
    if (capIdx !== -1 && args[capIdx + 1]) {
        const taskDir = join(process.cwd(), 'only-one/tasks', args[capIdx + 1]);
        const taskDoc = ['plan.md', 'debug.md'].map((name) => join(taskDir, name)).find((file) => existsSync(file));
        const { files } = readScopeChanges(process.cwd(), taskDoc ? readFileSync(taskDoc, 'utf8') : '');
        const snap = captureBaselineSnapshot(process.cwd(), args[capIdx + 1], files);
        console.log(JSON.stringify({ captured: Object.keys(snap.files).length, createdAt: snap.createdAt }, null, 2));
        process.exit(0);
    }

    const planPath = args[0];
    if (!planPath || !existsSync(planPath)) {
        console.error('Usage: npx tsx check-scope-alignment.ts <path-to-plan.md> [--baseline <taskKey>] | --capture-baseline <taskKey>');
        process.exit(1);
    }
    const planContent = readFileSync(planPath, 'utf8');
    const { files: changed, renames } = readScopeChanges(process.cwd(), planContent);
    const baseIdx = args.indexOf('--baseline');
    const effectiveChanged = baseIdx !== -1 && args[baseIdx + 1] ? computeSessionDelta(process.cwd(), args[baseIdx + 1], changed) : changed;
    const result = checkScopeAlignment(planContent, effectiveChanged, renames);
    console.log(JSON.stringify(result, null, 2));
    if (!result.aligned) process.exit(1);
}
