import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, relative, sep } from 'node:path';

// Matches only script references; other source paths must stay valid inside the only-one-cli repo.
const SOURCE_SCRIPT_PREFIX_RE = /assets\/agents\/skills\/(?=[\w-]+\/scripts\/)/g;

/**
 * Formats the installed skills root directory relative to project root (local)
 * or home directory with `~/` (global) using POSIX forward slashes.
 */
export function formatSkillsRootForIde(toolSkillsDir: string, projectDir: string, isGlobal = false): string {
    const baseDir = isGlobal ? homedir() : projectDir;
    const rel = relative(baseDir, toolSkillsDir);
    if (rel && !rel.startsWith('..')) {
        const posixRel = rel.split(sep).join('/');
        return isGlobal ? `~/${posixRel}` : posixRel;
    }

    return toolSkillsDir.split(sep).join('/');
}

/**
 * Rewrites `assets/agents/skills/` script references in SKILL.md content
 * to point to the target IDE's own installed skills directory.
 */
export function rewriteSkillScriptPaths(content: string, skillsRoot: string): string {
    const normalized = skillsRoot.split(sep).join('/').replace(/\/+$/, '');
    return content.replace(SOURCE_SCRIPT_PREFIX_RE, `${normalized}/`);
}

/**
 * Rewrites `assets/agents/skills/` script references in an installed `SKILL.md` file in place.
 */
export async function rewriteInstalledSkillMd(skillDestDir: string, skillsRoot: string): Promise<boolean> {
    const skillMdPath = join(skillDestDir, 'SKILL.md');
    if (!existsSync(skillMdPath)) return false;

    const original = await readFile(skillMdPath, 'utf-8');
    const updated = rewriteSkillScriptPaths(original, skillsRoot);
    if (updated === original) return false;

    await writeFile(skillMdPath, updated, 'utf-8');

    return true;
}
