import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

export interface GitPreflightResult {
    branch: string;
    baseBranch: string;
    isClean: boolean;
    uncommittedFiles: string[];
    aheadCommits: number;
    unpushedCommits: number;
    readyForPr: boolean;
}

export function checkGitReadiness(cwd = process.cwd(), baseBranch = 'main'): GitPreflightResult {
    try {
        const branch = execSync('git rev-parse --abbrev-ref HEAD', { cwd, encoding: 'utf8' }).trim();
        const statusOut = execSync('git status --porcelain', { cwd, encoding: 'utf8' }).trim();
        const uncommittedFiles = statusOut ? statusOut.split('\n').map((l) => l.trim()) : [];

        let aheadCommits = 0;
        try {
            const baseCountOut = execSync(`git rev-list --count "${baseBranch}..HEAD"`, { cwd, encoding: 'utf8' }).trim();
            aheadCommits = parseInt(baseCountOut, 10) || 0;
        } catch {
            aheadCommits = 0;
        }

        let unpushedCommits = 0;
        try {
            const aheadOut = execSync(`git rev-list --count @{u}..HEAD`, { cwd, encoding: 'utf8' }).trim();
            unpushedCommits = parseInt(aheadOut, 10) || 0;
        } catch {
            unpushedCommits = 0;
        }

        return {
            branch,
            baseBranch,
            isClean: uncommittedFiles.length === 0,
            uncommittedFiles,
            aheadCommits,
            unpushedCommits,
            readyForPr:
                branch !== baseBranch && branch !== 'main' && branch !== 'master' && uncommittedFiles.length === 0 && aheadCommits > 0,
        };
    } catch {
        return {
            branch: 'unknown',
            baseBranch,
            isClean: false,
            uncommittedFiles: [],
            aheadCommits: 0,
            unpushedCommits: 0,
            readyForPr: false,
        };
    }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    const args = process.argv.slice(2);
    const cwdIdx = args.indexOf('--cwd');
    const baseIdx = args.indexOf('--base');
    const cwd = cwdIdx !== -1 && args[cwdIdx + 1] ? resolve(args[cwdIdx + 1]) : process.cwd();
    const baseBranch = baseIdx !== -1 && args[baseIdx + 1] ? args[baseIdx + 1] : 'main';

    const result = checkGitReadiness(cwd, baseBranch);
    console.log(JSON.stringify(result, null, 2));
    if (!result.readyForPr) process.exit(1);
}
