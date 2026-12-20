import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { extractPlannedFiles, type FileOverlap, parseSlug, parseStatus } from '../../only-one-plan/scripts/check-task-overlaps.js';

const ACTIVE_PLAN_STATUSES = new Set(['planned', 'planning', 'in-progress']);
const TARGET_APPLY_MODE = 'worktree-no-merge';

export interface BlockedTaskItem {
    folder: string;
    waitingFor: string[];
}

export interface WorktreePrTaskItem {
    folder: string;
    slug: string;
    status: string;
    applyMode: string;
    planPath: string;
    dependsOn: string[];
    files: string[];
}

export interface WorktreePrTaskScanResult {
    total: number;
    tasks: WorktreePrTaskItem[];
    blockedTasks: BlockedTaskItem[];
    overlappingPairs: FileOverlap[];
    safeParallelBatches: string[][];
}

function parseApplyMode(content: string): string {
    const match = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
    if (!match) return 'current-branch';
    const modeMatch = match[1].match(/^apply_mode:\s*([^\r\n#]+)/m);
    return modeMatch ? modeMatch[1].trim().toLowerCase() : 'current-branch';
}

function parseDependsOn(content: string): string[] {
    const match = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
    if (!match) return [];
    const inlineMatch = match[1].match(/^depends_on:\s*\[([^\]]*)\]/m);
    if (!inlineMatch) return [];
    return inlineMatch[1]
        .split(',')
        .map((item) =>
            item
                .trim()
                .replace(/^['"]|['"]$/g, '')
                .toLowerCase(),
        )
        .filter(Boolean);
}

function buildDisjointBatches(tasks: WorktreePrTaskItem[]): string[][] {
    const batches: Array<{ folders: string[]; usedFiles: Set<string> }> = [];

    for (const task of tasks) {
        const targetBatch = batches.find((batch) => task.files.every((file) => !batch.usedFiles.has(file)));
        if (targetBatch) {
            targetBatch.folders.push(task.folder);
            for (const file of task.files) targetBatch.usedFiles.add(file);
        } else {
            batches.push({ folders: [task.folder], usedFiles: new Set(task.files) });
        }
    }

    return batches.map((batch) => batch.folders);
}

export function listWorktreePrTasks(tasksDir = join(process.cwd(), 'only-one/tasks')): WorktreePrTaskScanResult {
    if (!existsSync(tasksDir)) {
        return { total: 0, tasks: [], blockedTasks: [], overlappingPairs: [], safeParallelBatches: [] };
    }

    const entries = readdirSync(tasksDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort();

    const statusBySlug = new Map<string, string>();
    const tasks: WorktreePrTaskItem[] = [];
    for (const folder of entries) {
        const planPath = join(tasksDir, folder, 'plan.md');
        const debugPath = join(tasksDir, folder, 'debug.md');
        const docFile = existsSync(planPath) ? 'plan.md' : existsSync(debugPath) ? 'debug.md' : null;
        if (!docFile) continue;

        const content = readFileSync(join(tasksDir, folder, docFile), 'utf8');
        const status = parseStatus(content);
        const slug = parseSlug(folder, content);
        statusBySlug.set(slug, status);
        statusBySlug.set(folder.toLowerCase(), status);

        const applyMode = parseApplyMode(content);
        if (!ACTIVE_PLAN_STATUSES.has(status) || applyMode !== TARGET_APPLY_MODE) continue;

        tasks.push({
            folder,
            slug,
            status,
            applyMode,
            planPath: `only-one/tasks/${folder}/${docFile}`,
            dependsOn: parseDependsOn(content),
            files: extractPlannedFiles(content),
        });
    }

    const blockedTasks: BlockedTaskItem[] = [];
    const readyTasks: WorktreePrTaskItem[] = [];
    for (const task of tasks) {
        const waitingFor = task.dependsOn.filter((dep) => {
            const depStatus = statusBySlug.get(dep);
            return depStatus !== 'done' && depStatus !== 'fixed';
        });
        if (waitingFor.length > 0) {
            blockedTasks.push({ folder: task.folder, waitingFor });
        } else {
            readyTasks.push(task);
        }
    }

    const fileMap = new Map<string, string[]>();
    for (const task of readyTasks) {
        for (const file of task.files) {
            const list = fileMap.get(file) ?? [];
            list.push(task.folder);
            fileMap.set(file, list);
        }
    }

    const overlappingPairs: FileOverlap[] = [...fileMap.entries()]
        .filter(([, list]) => list.length >= 2)
        .map(([file, list]) => ({ file, tasks: list.sort() }))
        .sort((a, b) => a.file.localeCompare(b.file));

    return {
        total: tasks.length,
        tasks,
        blockedTasks,
        overlappingPairs,
        safeParallelBatches: buildDisjointBatches(readyTasks),
    };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    const dirArg = process.argv[2];
    const result = listWorktreePrTasks(dirArg ? resolve(dirArg) : undefined);
    console.log(JSON.stringify(result, null, 2));
}
