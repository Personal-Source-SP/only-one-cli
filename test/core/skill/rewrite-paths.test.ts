import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { formatSkillsRootForIde, rewriteInstalledSkillMd, rewriteSkillScriptPaths } from '@/core/skill/rewrite-paths.js';

const tempDirs: string[] = [];

afterEach(async () => {
    while (tempDirs.length > 0) {
        const dir = tempDirs.pop();

        if (dir) await rm(dir, { force: true, recursive: true });
    }
});

describe('rewrite-paths', () => {
    it('formats project-local and global IDE skills root paths', () => {
        expect(formatSkillsRootForIde('/repo/.claude/skills', '/repo', false)).toBe('.claude/skills');
        expect(formatSkillsRootForIde('/repo/.cursor/skills', '/repo', false)).toBe('.cursor/skills');
        expect(formatSkillsRootForIde(join(homedir(), '.gemini/config/skills'), homedir(), true)).toBe('~/.gemini/config/skills');
        expect(formatSkillsRootForIde(join(homedir(), '.claude/skills'), homedir(), true)).toBe('~/.claude/skills');
    });

    it('rewrites assets/agents/skills/ script references to target IDE folder', () => {
        const input = [
            'npx tsx assets/agents/skills/only-one-idea/scripts/scaffold-concept.ts <slug>',
            'npx tsx assets/agents/skills/only-one-plan/scripts/validate-plan.ts plan.md',
            'Keep unrelated path src/core/skill/index.ts intact.',
        ].join('\n');

        const result = rewriteSkillScriptPaths(input, '~/.claude/skills/');
        expect(result).toContain('npx tsx ~/.claude/skills/only-one-idea/scripts/scaffold-concept.ts <slug>');
        expect(result).toContain('npx tsx ~/.claude/skills/only-one-plan/scripts/validate-plan.ts plan.md');
        expect(result).toContain('src/core/skill/index.ts');
        expect(result).not.toContain('assets/agents/skills/');
    });

    it('TC-01: keeps source paths that are not skill scripts', () => {
        const input = 'Compare `assets/agents/skills/` and check that `assets/agents/skills/index.ts` exists.';

        expect(rewriteSkillScriptPaths(input, '~/.claude/skills')).toBe(input);
    });

    it('TC-02: keeps the source comparison of the agents setup flow after install', async () => {
        const content = await readFile('assets/agents/skills/only-one-setup/references/agent-setup.md', 'utf-8');

        const result = rewriteSkillScriptPaths(content, '~/.claude/skills');
        expect(result).toContain('every file under `assets/agents/skills/`');
        expect(result).not.toContain('npx tsx assets/agents/skills/');
    });

    it('keeps setup references free of script paths that the installer does not rewrite', async () => {
        const dir = 'assets/agents/skills/only-one-setup/references';
        const files = await readdir(dir);
        expect(files.sort()).toEqual(['agent-setup.md', 'eslint-setup.md', 'herdr-setup.md', 'ide-setup.md']);

        for (const file of files) {
            const content = await readFile(join(dir, file), 'utf-8');
            expect(rewriteSkillScriptPaths(content, '~/.claude/skills')).toBe(content);
        }
    });

    it('updates installed SKILL.md on disk and skips when unchanged', async () => {
        const dir = await mkdtemp(join(tmpdir(), 'only-one-rewrite-'));
        tempDirs.push(dir);
        const skillMd = join(dir, 'SKILL.md');
        await writeFile(skillMd, 'npx tsx assets/agents/skills/only-one-plan/scripts/validate-plan.ts plan.md\n', 'utf-8');

        const changed = await rewriteInstalledSkillMd(dir, '.cursor/skills');
        expect(changed).toBe(true);
        const updated = await readFile(skillMd, 'utf-8');
        expect(updated).toBe('npx tsx .cursor/skills/only-one-plan/scripts/validate-plan.ts plan.md\n');

        const secondPass = await rewriteInstalledSkillMd(dir, '.cursor/skills');
        expect(secondPass).toBe(false);
    });
});
