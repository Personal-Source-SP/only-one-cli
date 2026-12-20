import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { stripFencedCodeBlocks } from '../../only-one-apply/scripts/check-scope-alignment.js';

const INACTIVE_STATUSES = new Set(['done', 'fixed', 'archived', 'cancelled']);
const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'add', 'fix', 'update', 'task', 'plan', 'concept']);
const TASK_BLOCK_REGEX = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;
const TOPIC_JACCARD_THRESHOLD = 0.5;

export type OverlapSuggestion = 'merge' | 'sequence' | 'continue';

export interface TaskSummary {
    folder: string;
    slug: string;
    status: string;
    files: string[];
    tokens: string[];
}

export interface FileOverlap {
    file: string;
    tasks: string[];
}

export interface TopicOverlap {
    tasks: [string, string];
    similarity: number;
    sharedTokens: string[];
}

export interface OverlapCheckResult {
    hasOverlap: boolean;
    checkedTasks: number;
    fileOverlaps: FileOverlap[];
    topicOverlaps: TopicOverlap[];
    suggestions: OverlapSuggestion[];
}

function normalizePath(rawPath: string): string {
    return rawPath.trim().replace(/\\/g, '/').replace(/^\.\//, '');
}

export function parseStatus(content: string): string {
    const match = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
    if (!match) return 'concept';
    const statusMatch = match[1].match(/^status:\s*([^\r\n#]+)/m);
    return statusMatch ? statusMatch[1].trim().toLowerCase() : 'planned';
}

export function parseSlug(folder: string, content: string): string {
    const match = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
    if (match) {
        const slugMatch = match[1].match(/^slug:\s*([^\r\n#]+)/m);
        if (slugMatch) return slugMatch[1].trim().toLowerCase();
    }
    return folder.replace(/^\d{12}-/, '').toLowerCase();
}

function tokenize(text: string): string[] {
    const raw = text
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
    return [...new Set(raw)];
}

export function extractPlannedFiles(planContent: string): string[] {
    const clean = stripFencedCodeBlocks(planContent);
    const files = new Set<string>();
    for (const match of clean.matchAll(TASK_BLOCK_REGEX)) {
        files.add(normalizePath(match[2]));
    }
    return [...files];
}

export function checkTaskOverlaps(tasksDir = join(process.cwd(), 'only-one/tasks')): OverlapCheckResult {
    if (!existsSync(tasksDir)) {
        return { hasOverlap: false, checkedTasks: 0, fileOverlaps: [], topicOverlaps: [], suggestions: [] };
    }

    const entries = readdirSync(tasksDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort();

    const activeTasks: TaskSummary[] = [];
    for (const folder of entries) {
        const planPath = join(tasksDir, folder, 'plan.md');
        const debugPath = join(tasksDir, folder, 'debug.md');
        const conceptPath = join(tasksDir, folder, 'concept.md');
        const execDocPath = existsSync(planPath) ? planPath : existsSync(debugPath) ? debugPath : null;
        if (!execDocPath && !existsSync(conceptPath)) continue;

        const primaryContent = readFileSync(execDocPath ?? conceptPath, 'utf8');
        const status = parseStatus(primaryContent);
        if (INACTIVE_STATUSES.has(status)) continue;

        const slug = parseSlug(folder, primaryContent);
        const files = execDocPath ? extractPlannedFiles(primaryContent) : [];
        const tokens = tokenize(slug);
        activeTasks.push({ folder, slug, status, files, tokens });
    }

    const fileMap = new Map<string, string[]>();
    for (const task of activeTasks) {
        for (const file of task.files) {
            const list = fileMap.get(file) ?? [];
            list.push(task.folder);
            fileMap.set(file, list);
        }
    }

    const fileOverlaps: FileOverlap[] = [...fileMap.entries()]
        .filter(([, tasks]) => tasks.length >= 2)
        .map(([file, tasks]) => ({ file, tasks: tasks.sort() }))
        .sort((a, b) => a.file.localeCompare(b.file));

    const topicOverlaps: TopicOverlap[] = [];
    for (let i = 0; i < activeTasks.length; i++) {
        for (let j = i + 1; j < activeTasks.length; j++) {
            const a = activeTasks[i];
            const b = activeTasks[j];
            if (a.tokens.length === 0 || b.tokens.length === 0) continue;

            const setB = new Set(b.tokens);
            const sharedTokens = a.tokens.filter((t) => setB.has(t)).sort();
            const unionSize = new Set([...a.tokens, ...b.tokens]).size;
            const similarity = Number((sharedTokens.length / unionSize).toFixed(2));
            if (similarity >= TOPIC_JACCARD_THRESHOLD) {
                topicOverlaps.push({ tasks: [a.folder, b.folder], similarity, sharedTokens });
            }
        }
    }

    const hasOverlap = fileOverlaps.length > 0 || topicOverlaps.length > 0;
    return {
        hasOverlap,
        checkedTasks: activeTasks.length,
        fileOverlaps,
        topicOverlaps,
        suggestions: hasOverlap ? ['merge', 'sequence', 'continue'] : [],
    };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    const args = process.argv.slice(2);
    const strict = args.includes('--strict');
    const dirArg = args.find((arg) => !arg.startsWith('--'));
    const result = checkTaskOverlaps(dirArg ? resolve(dirArg) : undefined);
    console.log(JSON.stringify(result, null, 2));
    if (strict && result.hasOverlap) process.exit(1);
}
