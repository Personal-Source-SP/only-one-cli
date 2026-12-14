import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ProgramDeps } from '@/cli/deps.js';
import { createComboCommand } from '@/commands/combo/command.js';
import { createRuleCommand } from '@/commands/rule/command.js';
import { createSkillCommand } from '@/commands/skill/command.js';
import { createUpdateCommand } from '@/commands/update/command.js';
import { resolveToolDestinationPaths } from '@/core/agent/tools.js';
import { readInstalledLockfile, resolveInstalledLockfilePath } from '@/core/assets/lockfile.js';

let tempHome: string;

vi.mock('node:os', async () => {
    const actual = await vi.importActual<typeof import('node:os')>('node:os');

    return {
        ...actual,
        homedir: () => tempHome,
    };
});

vi.mock('@/core/skill/remote/skills-sh-installer.js', async () => {
    const actual = await vi.importActual<typeof import('@/core/skill/remote/skills-sh-installer.js')>(
        '@/core/skill/remote/skills-sh-installer.js',
    );

    const writeMockSkills = async (projectDir: string, skillNames: string[], selectedTools: any[], isGlobal?: boolean) => {
        for (const tool of selectedTools) {
            const targetSkillDir = resolveToolDestinationPaths(tool, 'skills', projectDir, isGlobal);

            for (const skillName of skillNames) {
                const destPath = join(targetSkillDir, skillName);
                await mkdir(destPath, { recursive: true });
                await writeFile(join(destPath, 'SKILL.md'), `# ${skillName}\n`, 'utf-8');
            }
        }
    };

    return {
        ...actual,
        installSkillsBatchViaSkillsCli: vi.fn(async ({ projectDir, skillNames, selectedTools, isGlobal }: any) => {
            await writeMockSkills(projectDir, skillNames, selectedTools, isGlobal);
        }),
        installSkillViaSkillsCli: vi.fn(async ({ projectDir, skillName, selectedTools, isGlobal }: any) => {
            await writeMockSkills(projectDir, [skillName], selectedTools, isGlobal);
        }),
    };
});

describe('Global Commands Integration (--global flag)', () => {
    beforeEach(async () => {
        tempHome = await mkdtemp(join(tmpdir(), 'global-cmd-test-'));
    });

    afterEach(async () => {
        if (tempHome && existsSync(tempHome)) {
            await rm(tempHome, { recursive: true, force: true });
        }
    });

    it('installs skills globally into simulated user home directory', async () => {
        const logs: string[] = [];
        const deps: Partial<ProgramDeps> = {
            stdout: (msg) => logs.push(msg),
            cwd: tempHome,
        };

        const cmd = createSkillCommand(deps as ProgramDeps);
        await cmd.parseAsync(['node', 'test', tempHome, 'sparring-partner', '--tool', 'antigravity', '--global']);

        const skillDest = join(tempHome, '.gemini/config/skills/sparring-partner/SKILL.md');
        expect(existsSync(skillDest)).toBe(true);
        expect(existsSync(join(tempHome, '.gemini/config/skills.json'))).toBe(false);
        expect(existsSync(join(tempHome, '.agents'))).toBe(false);

        const lockPath = resolveInstalledLockfilePath(tempHome, true);
        expect(existsSync(lockPath)).toBe(true);

        const lock = await readInstalledLockfile(tempHome, true);
        expect(lock.installed.skills?.['sparring-partner']).toBeDefined();

        // Must never touch gitignore in homedir
        expect(existsSync(join(tempHome, '.gitignore'))).toBe(false);
    });

    it('installs rules globally into simulated user home directory', async () => {
        const logs: string[] = [];
        const deps: Partial<ProgramDeps> = {
            stdout: (msg) => logs.push(msg),
            cwd: tempHome,
        };

        const cmd = createRuleCommand(deps as ProgramDeps);
        await cmd.parseAsync(['node', 'test', tempHome, 'typescript-architecture', '--tool', 'antigravity', '--global']);

        const ruleDest = join(tempHome, '.gemini/config/rules/02-typescript-architecture.md');
        expect(existsSync(ruleDest)).toBe(true);

        const lock = await readInstalledLockfile(tempHome, true);
        expect(lock.installed.rules?.['typescript-architecture']).toBeDefined();
        expect(existsSync(join(tempHome, '.gitignore'))).toBe(false);
    });

    it('applies combo globally across IDE destinations and records combo entry', async () => {
        const logs: string[] = [];
        const deps: Partial<ProgramDeps> = {
            stdout: (msg) => logs.push(msg),
            cwd: tempHome,
        };

        const cmd = createComboCommand(deps as ProgramDeps);
        await cmd.parseAsync(['node', 'test', tempHome, 'only-one-setup', '--tool', 'antigravity', '--global']);

        expect(existsSync(join(tempHome, '.gemini/config/skills/only-one-pr-git/SKILL.md'))).toBe(true);
        expect(existsSync(join(tempHome, '.gemini/config/workflows'))).toBe(false);
        expect(existsSync(join(tempHome, '.gemini/config/hooks/pre-tool-dispatcher.mjs'))).toBe(true);
        expect(existsSync(join(tempHome, '.gemini/config/hooks.json'))).toBe(true);
        expect(existsSync(join(tempHome, '.agents'))).toBe(false);

        const lock = await readInstalledLockfile(tempHome, true);
        expect(lock.installed.combos?.['only-one-setup']).toBeDefined();
        expect(existsSync(join(tempHome, '.gitignore'))).toBe(false);
    });

    it('updates globally installed assets when update --global is invoked', async () => {
        const logs: string[] = [];
        const deps: Partial<ProgramDeps> = {
            stdout: (msg) => logs.push(msg),
            cwd: tempHome,
        };

        // Preinstall a skill globally
        const skillCmd = createSkillCommand(deps as ProgramDeps);
        await skillCmd.parseAsync(['node', 'test', tempHome, 'only-one-idea', '--tool', 'antigravity', '--global']);

        // Run update globally
        const updateCmd = createUpdateCommand(deps as ProgramDeps);
        await updateCmd.parseAsync(['node', 'test', '--global']);

        const output = logs.join('\n');
        expect(output).toContain('Tracked Asset Status');
        expect(output).toContain('only-one-idea');
    });

    it('installs skills globally into specific IDE directory when --tool cursor is specified', async () => {
        const logs: string[] = [];
        const deps: Partial<ProgramDeps> = {
            stdout: (msg) => logs.push(msg),
            cwd: tempHome,
        };

        const cmd = createSkillCommand(deps as ProgramDeps);
        await cmd.parseAsync(['node', 'test', tempHome, 'sparring-partner', '--tool', 'cursor', '--global']);

        const skillDest = join(tempHome, '.cursor/skills/sparring-partner/SKILL.md');
        expect(existsSync(skillDest)).toBe(true);
        expect(existsSync(join(tempHome, '.gitignore'))).toBe(false);
    });
});
