import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import yaml from 'js-yaml';

export interface ArchiveTaskSummary {
    slug: string;
    status: 'archived' | 'skipped';
    improvementsStaged: boolean;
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
            const fmMatch = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
            if (!fmMatch) continue;
            try {
                const fm = (yaml.load(fmMatch[1]) || {}) as { references?: string[] };
                for (const ref of fm.references || []) {
                    if (typeof ref === 'string' && !existsSync(join(baseDir, ref))) {
                        brokenLinks.push(`${file} -> ${ref}`);
                    }
                }
            } catch {
                // Ignore malformed optional frontmatter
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
        const content = readFileSync(filePath, 'utf8');
        const fmMatch = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
        if (!fmMatch) continue;
        try {
            const fm = (yaml.load(fmMatch[1]) || {}) as { created_at?: string | Date; started_at?: string | Date };
            const rawDate = fm.created_at || fm.started_at;
            if (rawDate) {
                const parsed = new Date(rawDate).getTime();
                if (!Number.isNaN(parsed)) return parsed;
            }
        } catch {
            // Fallback to mtime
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
    const repoName = resolveRepoIdentifier(baseDir);
    const globalImprovementsDir = join(homedir(), '.only-one', 'improvements', repoName);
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

        let docPath = existsSync(planPath) ? planPath : existsSync(debugPath) ? debugPath : null;
        if (!docPath) continue;

        const content = readFileSync(docPath, 'utf8');
        const fmMatch = content.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
        if (!fmMatch) continue;

        let fm: any = {};
        try {
            fm = yaml.load(fmMatch[1]);
        } catch {
            continue;
        }

        if (fm.status !== 'done' && fm.status !== 'fixed') {
            results.push({ slug, status: 'skipped', improvementsStaged: false });
            continue;
        }

        if (dryRun) {
            results.push({ slug, status: 'archived', improvementsStaged: existsSync(join(taskPath, 'improvements.md')) });
            continue;
        }

        // 1. Stage improvements.md if present
        let staged = false;
        const improvementFile = join(taskPath, 'improvements.md');
        if (existsSync(improvementFile)) {
            const imprContent = readFileSync(improvementFile, 'utf8');
            const imprFmMatch = imprContent.match(/^---\s*[\r\n]+([\s\S]*?)[\r\n]+---/);
            let imprFm: any = {};
            if (imprFmMatch) {
                try {
                    imprFm = yaml.load(imprFmMatch[1]) || {};
                } catch {}
            }
            const targetSkills: string[] = Array.isArray(imprFm?.target_skills) ? imprFm.target_skills : [];
            const isOnlyOne = targetSkills.some((s) => typeof s === 'string' && (s.trim().startsWith('only-one-') || s.trim() === 'eslint' || s.trim().startsWith('linter')));
            if (isOnlyOne) {
                mkdirSync(globalImprovementsDir, { recursive: true });
                const targetFile = join(globalImprovementsDir, `${slug}.md`);
                const tagged = imprContent
                    .replace(/^status:\s*.*$/m, '')
                    .replace(/^---/, `---\nstatus: pending\narchived_at: ${new Date().toISOString()}`);
                writeFileSync(targetFile, tagged, 'utf8');
                staged = true;
            }
        }

        // 2. Generate archive from template if available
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

        // 3. Purge raw task directory
        rmSync(taskPath, { recursive: true, force: true });
        results.push({ slug, status: 'archived', improvementsStaged: staged });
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

function resolveRepoIdentifier(baseDir: string): string {
    try {
        const out = execSync('git config --get remote.origin.url', {
            cwd: baseDir,
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
            timeout: 2000,
        }).trim();
        if (out) {
            const last = out.split(/[\\/]/).filter(Boolean).at(-1) || '';
            const clean = last.replace(/\.git$/i, '');
            if (clean) return clean;
        }
    } catch {}
    return basename(baseDir) || 'unknown-repo';
}
