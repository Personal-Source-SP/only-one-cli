import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export interface ArchiveTaskSummary {
    slug: string;
    status: 'archived' | 'skipped';
}

export interface OversizedDocEntry {
    file: string;
    bytes: number;
    limitBytes: number;
}

export interface ArchiveGraphLintReport {
    valid: boolean;
    orphanArchives: string[];
    brokenLinks: string[];
    oversizedFiles: OversizedDocEntry[];
}

// This script runs from any project, so it must import only Node.js built-ins.
function readFrontmatter(content: string): string | null {
    return content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/)?.[1] ?? null;
}

const unquote = (value: string): string => value.trim().replace(/^(['"])(.*)\1$/, '$2');

function readField(frontmatter: string, key: string): string {
    return unquote(frontmatter.match(new RegExp(`^${key}:[ \\t]*([^\\r\\n]*)`, 'm'))?.[1] ?? '');
}

function readList(frontmatter: string, key: string): string[] {
    const inline = readField(frontmatter, key).match(/^\[(.*)\]$/);
    const block = frontmatter.match(new RegExp(`^${key}:[ \\t]*((?:\\r?\\n[ \\t]*-[ \\t]+[^\\r\\n]+)+)`, 'm'));
    const items = inline ? inline[1].split(',') : (block?.[1].split(/\r?\n/).map((line) => line.replace(/^\s*-\s+/, '')) ?? []);
    return items.map(unquote).filter(Boolean);
}

export const INDEX_MAX_BYTES = 2560;
export const ARCHIVE_MAX_BYTES = 10240;
export const RULES_MAX_BYTES = 4096;

export function lintArchiveGraph(baseDir = process.cwd()): ArchiveGraphLintReport {
    const indexPath = join(baseDir, 'only-one', 'INDEX.md');
    const archivesDir = join(baseDir, 'only-one', 'archives');
    const indexContent = existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : '';
    const orphanArchives: string[] = [];
    const brokenLinks: string[] = [];
    const oversizedFiles: OversizedDocEntry[] = [];

    if (indexContent) {
        const indexBytes = Buffer.byteLength(indexContent, 'utf8');
        if (indexBytes > INDEX_MAX_BYTES) {
            oversizedFiles.push({ file: 'only-one/INDEX.md', bytes: indexBytes, limitBytes: INDEX_MAX_BYTES });
        }
    }

    if (existsSync(archivesDir)) {
        for (const file of readdirSync(archivesDir).filter((f) => f.endsWith('.md'))) {
            if (indexContent && !indexContent.includes(file)) {
                orphanArchives.push(file);
            }
            const content = readFileSync(join(archivesDir, file), 'utf8');
            const fileBytes = Buffer.byteLength(content, 'utf8');
            if (fileBytes > ARCHIVE_MAX_BYTES) {
                oversizedFiles.push({ file: `only-one/archives/${file}`, bytes: fileBytes, limitBytes: ARCHIVE_MAX_BYTES });
            }
            for (const ref of readList(readFrontmatter(content) ?? '', 'references')) {
                if (!existsSync(join(baseDir, ref))) brokenLinks.push(`${file} -> ${ref}`);
            }
        }
    }

    const rulesDir = join(baseDir, 'only-one', 'rules');
    if (existsSync(rulesDir)) {
        for (const file of readdirSync(rulesDir).filter((f) => f.endsWith('.md'))) {
            const content = readFileSync(join(rulesDir, file), 'utf8');
            const fileBytes = Buffer.byteLength(content, 'utf8');
            if (fileBytes > RULES_MAX_BYTES) {
                oversizedFiles.push({ file: `only-one/rules/${file}`, bytes: fileBytes, limitBytes: RULES_MAX_BYTES });
            }
        }
    }

    return {
        valid: orphanArchives.length === 0 && brokenLinks.length === 0 && oversizedFiles.length === 0,
        orphanArchives,
        brokenLinks,
        oversizedFiles,
    };
}

function extractFolderTimestampMs(tasksDir: string, folderName: string): number {
    const prefixMatch = folderName.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})-/);
    if (prefixMatch) {
        const [, y, mo, d, h, mi] = prefixMatch;
        return Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi));
    }

    for (const candidate of ['plan.md', 'debug.md', 'concept.md']) {
        const filePath = join(tasksDir, folderName, candidate);
        if (!existsSync(filePath)) continue;
        const frontmatter = readFrontmatter(readFileSync(filePath, 'utf8')) ?? '';
        for (const key of ['created_at', 'started_at']) {
            const parsed = Date.parse(readField(frontmatter, key));
            if (!Number.isNaN(parsed)) return parsed;
        }
    }

    try {
        return statSync(join(tasksDir, folderName)).mtimeMs;
    } catch {
        return 0;
    }
}

export function sortTaskFoldersChronologically(tasksDir: string, folders: string[]): string[] {
    return [...folders].sort((a, b) => extractFolderTimestampMs(tasksDir, a) - extractFolderTimestampMs(tasksDir, b));
}

export function runAutoArchive(baseDir = process.cwd(), dryRun = false): ArchiveTaskSummary[] {
    const tasksDir = join(baseDir, 'only-one/tasks');
    const archivesDir = join(baseDir, 'only-one/archives');
    const results: ArchiveTaskSummary[] = [];

    if (!existsSync(tasksDir)) return results;

    const rawTaskFolders = readdirSync(tasksDir, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => e.name);
    const taskFolders = sortTaskFoldersChronologically(tasksDir, rawTaskFolders);

    for (const slug of taskFolders) {
        const taskPath = join(tasksDir, slug);
        const planPath = join(taskPath, 'plan.md');
        const debugPath = join(taskPath, 'debug.md');

        const docPath = existsSync(planPath) ? planPath : existsSync(debugPath) ? debugPath : null;
        if (!docPath) continue;

        const frontmatter = readFrontmatter(readFileSync(docPath, 'utf8'));
        if (!frontmatter) continue;

        if (!['done', 'fixed'].includes(readField(frontmatter, 'status'))) {
            results.push({ slug, status: 'skipped' });
            continue;
        }

        if (dryRun) {
            results.push({ slug, status: 'archived' });
            continue;
        }

        // 1. Generate archive from template if available
        mkdirSync(archivesDir, { recursive: true });
        const archivePath = join(archivesDir, `${slug}.md`);
        const templatePath = resolve(dirname(import.meta.filename || ''), '../assets/archive-template.md');
        let archiveContent = '';
        const now = new Date().toISOString();

        if (existsSync(templatePath)) {
            archiveContent = readFileSync(templatePath, 'utf8')
                .replace(/\{\{slug\}\}/g, slug)
                .replace(/\{\{title\}\}/g, slug)
                .replace(/\{\{domain\}\}/g, 'workflow')
                .replace(/\{\{archived_at\}\}/g, now)
                .replace(/\{\{problem\}\}/g, `Task ${slug} completed.`)
                .replace(/\{\{approach\}\}/g, 'Auto-archived via only-one-clean.');
        } else {
            archiveContent = `---
id: ${slug}
title: ${slug}
domain: workflow
archived_at: ${now}
status: active
---

# Archive: ${slug}

Auto-archived by only-one-clean.
`;
        }

        writeFileSync(archivePath, archiveContent, 'utf8');

        // 2. Purge raw task directory
        rmSync(taskPath, { recursive: true, force: true });
        results.push({ slug, status: 'archived' });
    }

    return results;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    if (process.argv.includes('--lint')) {
        const report = lintArchiveGraph(process.cwd());
        console.log(JSON.stringify(report, null, 2));
        if (!report.valid) process.exit(1);
        process.exit(0);
    }
    const dryRun = process.argv.includes('--dry-run');
    const results = runAutoArchive(process.cwd(), dryRun);
    console.log(JSON.stringify(results, null, 2));
}
