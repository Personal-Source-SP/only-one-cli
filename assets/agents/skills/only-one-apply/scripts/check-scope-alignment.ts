import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface ScopeAlignmentResult {
    aligned: boolean;
    plannedFiles: string[];
    unexpectedFiles: string[];
    missingFiles: string[];
}

const normalizePath = (p: string): string => p.replace(/\\/g, '/').replace(/^\.\//, '').trim();

export function checkScopeAlignment(planContent: string, actualChangedFiles: string[]): ScopeAlignmentResult {
    const taskBlockRegex = /^### \d+\.\s*`?\[(NEW|MODIFY|DELETE|RENAME)\]`?\s*`?([^`\r\n]+)`?/gm;
    const plannedSet = new Set<string>();
    for (const match of planContent.matchAll(taskBlockRegex)) {
        plannedSet.add(normalizePath(match[2]));
    }

    const actualSet = new Set(
        actualChangedFiles
            .map(normalizePath)
            .filter((p) => Boolean(p) && !p.startsWith('only-one/tasks/')),
    );

    const plannedFiles = [...plannedSet];
    const unexpectedFiles = [...actualSet].filter((file) => !plannedSet.has(file));
    const missingFiles = plannedFiles.filter((file) => !actualSet.has(file));

    return {
        aligned: unexpectedFiles.length === 0 && missingFiles.length === 0,
        plannedFiles,
        unexpectedFiles,
        missingFiles,
    };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    const planPath = process.argv[2];
    if (!planPath || !existsSync(planPath)) {
        console.error('Usage: npx tsx check-scope-alignment.ts <path-to-plan.md>');
        process.exit(1);
    }
    const rawDiff = execFileSync('git', ['status', '--porcelain', '-uall'], { encoding: 'utf8' });
    const changed = rawDiff
        .split(/\r?\n/)
        .map((line) => line.slice(3).trim())
        .filter(Boolean);
    const result = checkScopeAlignment(readFileSync(planPath, 'utf8'), changed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.aligned) process.exit(1);
}
